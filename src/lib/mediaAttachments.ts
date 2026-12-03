import type { ChatMediaAttachment } from '../types';

// Vercel serverless JSON body limit is 4.5 MB; base64 adds ~33% overhead,
// so 3.0 MB raw binary safely stays under ~4.0 MB JSON payload.
export const MAX_INLINE_VIDEO_BYTES = 3 * 1024 * 1024;
export const MAX_FILES_API_VIDEO_BYTES = 100 * 1024 * 1024;
export const MAX_ATTACHMENTS_PER_MESSAGE = 4;

function createAttachmentId(): string {
  return `att-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Unable to read file data.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

function stripDataUrlPrefix(dataUrl: string): string {
  const commaIdx = dataUrl.indexOf(',');
  return commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
}

/**
 * Compresses a photo client-side using Canvas (max 1280px edge, JPEG 0.78)
 * to keep multimodal requests fast and token-efficient.
 */
export async function compressImageFile(
  file: File,
  maxDimension = 1280,
  quality = 0.78
): Promise<ChatMediaAttachment> {
  const id = createAttachmentId();
  const safeName = file.name || 'photo.jpg';

  try {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Image decode failed'));
        el.src = objectUrl;
      });

      const srcW = img.naturalWidth || img.width;
      const srcH = img.naturalHeight || img.height;
      const scale = Math.min(1, maxDimension / Math.max(srcW, srcH, 1));
      const targetW = Math.max(1, Math.round(srcW * scale));
      const targetH = Math.max(1, Math.round(srcH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);
      const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
      const base64 = stripDataUrlPrefix(compressedDataUrl);
      const approxBytes = Math.round((base64.length * 3) / 4);

      return {
        id,
        kind: 'image',
        mimeType: 'image/jpeg',
        name: safeName,
        sizeBytes: approxBytes,
        previewUrl: compressedDataUrl,
        dataBase64: base64,
        uploadMode: 'inline',
      };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    // Graceful fallback if browser couldn't canvas-decode (e.g., unusual format)
    const dataUrl = await readFileAsDataUrl(file);
    const base64 = stripDataUrlPrefix(dataUrl);
    return {
      id,
      kind: 'image',
      mimeType: file.type || 'image/jpeg',
      name: safeName,
      sizeBytes: file.size,
      previewUrl: dataUrl,
      dataBase64: base64,
      uploadMode: 'inline',
    };
  }
}

export function createAttachmentFromCameraBase64(base64: string): ChatMediaAttachment {
  const clean = base64.trim();
  return {
    id: createAttachmentId(),
    kind: 'image',
    mimeType: 'image/jpeg',
    name: 'Camera snapshot.jpg',
    sizeBytes: Math.round((clean.length * 3) / 4),
    previewUrl: `data:image/jpeg;base64,${clean}`,
    dataBase64: clean,
    uploadMode: 'inline',
  };
}

export interface PrepareMediaResult {
  attachments: ChatMediaAttachment[];
  notices: string[];
  needsKeyForLargeVideo: boolean;
}

/**
 * Validates and prepares selected photos and videos for multimodal Gemini chat.
 * - Photos are compressed client-side.
 * - Videos <= 3 MB are encoded inline for instant serverless or direct send.
 * - Videos > 3 MB route via Direct Gemini Files API if a custom Gemini API key is saved;
 *   otherwise a clear 4 MB limit notice is returned so requests never fail with HTTP 413.
 */
export async function prepareMediaFiles(
  fileList: FileList | File[],
  hasCustomApiKey: boolean,
  existingCount = 0
): Promise<PrepareMediaResult> {
  const files = Array.from(fileList);
  const attachments: ChatMediaAttachment[] = [];
  const notices: string[] = [];
  let needsKeyForLargeVideo = false;

  const remainingSlots = Math.max(0, MAX_ATTACHMENTS_PER_MESSAGE - existingCount);
  if (remainingSlots === 0) {
    notices.push(`You can attach up to ${MAX_ATTACHMENTS_PER_MESSAGE} photos or videos per message.`);
    return { attachments, notices, needsKeyForLargeVideo };
  }

  const batch = files.slice(0, remainingSlots);
  if (files.length > remainingSlots) {
    notices.push(`Only the first ${remainingSlots} attachment(s) were added (max ${MAX_ATTACHMENTS_PER_MESSAGE} per message).`);
  }

  for (const file of batch) {
    const mime = (file.type || '').toLowerCase();

    if (mime.startsWith('image/')) {
      try {
        const compressed = await compressImageFile(file);
        attachments.push(compressed);
      } catch {
        notices.push(`Could not read image "${file.name}".`);
      }
      continue;
    }

    if (mime.startsWith('video/')) {
      const cleanVideoMime = (mime.split(';')[0] || 'video/mp4').trim();
      if (file.size > MAX_FILES_API_VIDEO_BYTES) {
        notices.push(
          `"${file.name}" is ${formatFileSize(file.size)}, which exceeds the 100 MB video upload limit.`
        );
        continue;
      }

      if (file.size <= MAX_INLINE_VIDEO_BYTES) {
        try {
          const dataUrl = await readFileAsDataUrl(file);
          const base64 = stripDataUrlPrefix(dataUrl);
          const previewUrl = URL.createObjectURL(file);
          attachments.push({
            id: createAttachmentId(),
            kind: 'video',
            mimeType: cleanVideoMime,
            name: file.name || 'video.mp4',
            sizeBytes: file.size,
            previewUrl,
            dataBase64: base64,
            uploadMode: 'inline',
          });
        } catch {
          notices.push(`Could not process video "${file.name}".`);
        }
        continue;
      }

      // Larger than 3 MB raw (~4 MB JSON serverless limit)
      if (hasCustomApiKey) {
        const previewUrl = URL.createObjectURL(file);
        attachments.push({
          id: createAttachmentId(),
          kind: 'video',
          mimeType: cleanVideoMime,
          name: file.name || 'video.mp4',
          sizeBytes: file.size,
          previewUrl,
          uploadMode: 'files_api',
          rawFile: file,
        });
      } else {
        needsKeyForLargeVideo = true;
        notices.push(
          `"${file.name}" (${formatFileSize(file.size)}) exceeds the 4 MB server payload limit. Trim it under 3 MB, or save your Gemini API key in Settings to upload larger videos directly via Gemini Files API.`
        );
      }
      continue;
    }

    notices.push(`Unsupported file type "${file.name}". Please choose a photo or video.`);
  }

  return { attachments, notices, needsKeyForLargeVideo };
}

export function revokeAttachmentPreview(att: ChatMediaAttachment): void {
  if (att.previewUrl && att.previewUrl.startsWith('blob:')) {
    try {
      URL.revokeObjectURL(att.previewUrl);
    } catch {
      // ignore
    }
  }
}
