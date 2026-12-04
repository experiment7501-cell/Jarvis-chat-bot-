import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Camera,
  Video,
  X,
  SwitchCamera,
  Check,
  RotateCcw,
  Image as ImageIcon,
  Zap,
  ZapOff,
  AlertCircle,
  Loader2,
  MicOff,
} from 'lucide-react';
import { haptics } from '../lib/haptics';
import { formatFileSize } from '../lib/mediaAttachments';
import { getCustomApiKey } from '../lib/apiConfig';
import { EASE_OUT_EXPO, SPRING_SNAPPY } from '../lib/motion';

type CaptureMode = 'photo' | 'video';

const TRANSPARENT_VIDEO_POSTER =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

interface CapturedPreview {
  kind: 'photo' | 'video';
  file: File;
  previewUrl: string;
  durationSec?: number;
}

interface ChatCameraCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAttachFile: (file: File) => void;
  onPickFromGallery?: () => void;
}

function normalizeBaseMime(rawMime: string, fallback: string): string {
  const clean = (rawMime || '').split(';')[0].trim().toLowerCase();
  return clean || fallback;
}

function pickSupportedVideoRecorderMime(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  const candidates = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9,opus',
    'video/webm',
  ];
  for (const candidate of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(candidate)) {
        return candidate;
      }
    } catch {
      // ignore probe errors
    }
  }
  return '';
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const ChatCameraCaptureModal: React.FC<ChatCameraCaptureModalProps> = ({
  isOpen,
  onClose,
  onAttachFile,
  onPickFromGallery,
}) => {
  const [mode, setMode] = useState<CaptureMode>('photo');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [isInitializing, setIsInitializing] = useState(false);
  const [isViewfinderReady, setIsViewfinderReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [hasAudioTrack, setHasAudioTrack] = useState(true);
  const [shutterFlash, setShutterFlash] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [captured, setCaptured] = useState<CapturedPreview | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordSecondsRef = useRef(0);
  const mountedRef = useRef(true);
  const activeStartIdRef = useRef(0);
  const nativePhotoInputRef = useRef<HTMLInputElement | null>(null);
  const nativeVideoInputRef = useRef<HTMLInputElement | null>(null);

  const hasCustomKey = Boolean(getCustomApiKey());
  // Keep inline video recordings cleanly under 3 MB when no custom API key is configured
  const maxVideoSeconds = hasCustomKey ? 60 : 25;

  const clearRecordTimer = useCallback(() => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
  }, []);

  const stopStream = useCallback(() => {
    clearRecordTimer();
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') {
      try {
        rec.ondataavailable = null;
        rec.onstop = null;
        rec.stop();
      } catch {
        // ignore
      }
    }
    recorderRef.current = null;
    recordedChunksRef.current = [];

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsViewfinderReady(false);
    setIsRecording(false);
    setRecordSeconds(0);
    recordSecondsRef.current = 0;
    setTorchOn(false);
    setTorchSupported(false);
  }, [clearRecordTimer]);

  const revokeCapturedPreview = useCallback((item: CapturedPreview | null) => {
    if (item?.previewUrl?.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(item.previewUrl);
      } catch {
        // ignore
      }
    }
  }, []);

  const startCamera = useCallback(
    async (targetFacing: 'environment' | 'user', targetMode: CaptureMode) => {
      const startId = ++activeStartIdRef.current;
      stopStream();
      setIsInitializing(true);
      setIsViewfinderReady(false);
      setCameraError(null);

      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
        setIsInitializing(false);
        setCameraError(
          'Live viewfinder is unavailable in this browser. Use the device camera or gallery button below.'
        );
        return;
      }

      const wantAudio = targetMode === 'video';
      const videoConstraints: MediaTrackConstraints = {
        facingMode: { ideal: targetFacing },
        width: { ideal: targetMode === 'photo' ? 1920 : 1280 },
        height: { ideal: targetMode === 'photo' ? 1080 : 720 },
      };

      let stream: MediaStream | null = null;
      let audioGranted = wantAudio;

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: wantAudio,
        });
      } catch {
        // Fallback 1: If mic permission denied in video mode, retry video-only
        if (wantAudio) {
          audioGranted = false;
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: videoConstraints,
              audio: false,
            });
          } catch {
            // Fall through to generic constraint
          }
        }
        // Fallback 2: Minimal video constraint for webcams that reject facingMode/resolution
        if (!stream) {
          try {
            stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
            audioGranted = false;
          } catch (err) {
            if (!mountedRef.current || activeStartIdRef.current !== startId) return;
            const msg =
              err instanceof Error && err.name === 'NotAllowedError'
                ? 'Camera permission was blocked. Allow camera access or use the device camera button below.'
                : 'Could not access the camera. Check permissions or capture using your device camera below.';
            setCameraError(msg);
            setIsInitializing(false);
            return;
          }
        }
      }

      if (!mountedRef.current || activeStartIdRef.current !== startId) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      setHasAudioTrack(audioGranted && stream.getAudioTracks().length > 0);

      // Probe torch capability safely (supported mainly on Android Chrome rear cameras)
      try {
        const videoTrack = stream.getVideoTracks()[0];
        const caps = videoTrack?.getCapabilities?.() as { torch?: boolean } | undefined;
        setTorchSupported(Boolean(caps?.torch) && targetFacing === 'environment');
      } catch {
        setTorchSupported(false);
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
        if (
          mountedRef.current &&
          activeStartIdRef.current === startId &&
          videoRef.current &&
          videoRef.current.readyState >= 2 &&
          videoRef.current.videoWidth > 0
        ) {
          setIsViewfinderReady(true);
        }
      }
      setIsInitializing(false);
    },
    [stopStream]
  );

  // Lifecycle management when modal opens/closes or mode/facing changes while live
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      activeStartIdRef.current += 1;
      stopStream();
    };
  }, [stopStream]);

  useEffect(() => {
    if (!isOpen) {
      activeStartIdRef.current += 1;
      stopStream();
      setCaptured((prev) => {
        revokeCapturedPreview(prev);
        return null;
      });
      setCameraError(null);
      setMode('photo');
      return;
    }

    if (!captured) {
      void startCamera(facingMode, mode);
    }
  }, [isOpen, facingMode, mode, captured, startCamera, stopStream, revokeCapturedPreview]);

  // Escape key closes modal cleanly
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        haptics.light();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleToggleTorch = useCallback(async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || !torchSupported) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      haptics.light();
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
      setTorchOn(false);
    }
  }, [torchOn, torchSupported]);

  const handleFlipCamera = useCallback(() => {
    if (isRecording) return;
    haptics.light();
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  }, [isRecording]);

  const handleCapturePhoto = useCallback(() => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    haptics.medium();
    setShutterFlash(true);
    window.setTimeout(() => setShutterFlash(false), 160);

    const maxEdge = 1600;
    const scale = Math.min(1, maxEdge / Math.max(video.videoWidth, video.videoHeight));
    const width = Math.max(1, Math.round(video.videoWidth * scale));
    const height = Math.max(1, Math.round(video.videoHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (facingMode === 'user') {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, width, height);

    canvas.toBlob(
      (blob) => {
        if (!blob || !mountedRef.current) return;
        const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        const file = new File([blob], `photo-${stamp}.jpg`, { type: 'image/jpeg' });
        const previewUrl = URL.createObjectURL(blob);
        stopStream();
        setCaptured((prev) => {
          revokeCapturedPreview(prev);
          return { kind: 'photo', file, previewUrl };
        });
      },
      'image/jpeg',
      0.88
    );
  }, [facingMode, stopStream, revokeCapturedPreview]);

  const handleStopRecording = useCallback(() => {
    clearRecordTimer();
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') {
      haptics.medium();
      try {
        rec.stop();
      } catch {
        setIsRecording(false);
      }
    }
  }, [clearRecordTimer]);

  const handleStartRecording = useCallback(() => {
    const stream = streamRef.current;
    if (!stream || typeof MediaRecorder === 'undefined') {
      setCameraError('In-app video recording is not supported in this browser. Use Record via Device below.');
      return;
    }

    const supportedMime = pickSupportedVideoRecorderMime();
    const options: MediaRecorderOptions = {
      videoBitsPerSecond: hasCustomKey ? 1_400_000 : 720_000,
      audioBitsPerSecond: 64_000,
    };
    if (supportedMime) {
      options.mimeType = supportedMime;
    }

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, options);
    } catch {
      try {
        recorder = new MediaRecorder(stream);
      } catch {
        setCameraError('Unable to start video recorder. Use Record via Device below.');
        return;
      }
    }

    recordedChunksRef.current = [];
    recorderRef.current = recorder;
    recordSecondsRef.current = 0;
    setRecordSeconds(0);

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        recordedChunksRef.current.push(ev.data);
      }
    };

    recorder.onstop = () => {
      clearRecordTimer();
      const chunks = recordedChunksRef.current;
      recordedChunksRef.current = [];
      recorderRef.current = null;

      if (!mountedRef.current || chunks.length === 0) {
        setIsRecording(false);
        return;
      }

      const rawMime = recorder.mimeType || supportedMime || 'video/webm';
      const cleanMime = normalizeBaseMime(rawMime, 'video/webm');
      const ext = cleanMime.includes('mp4') ? 'mp4' : 'webm';
      const blob = new Blob(chunks, { type: cleanMime });
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const file = new File([blob], `video-${stamp}.${ext}`, { type: cleanMime });
      const previewUrl = URL.createObjectURL(blob);
      const finalDuration = Math.max(1, recordSecondsRef.current);

      stopStream();
      setCaptured((prev) => {
        revokeCapturedPreview(prev);
        return { kind: 'video', file, previewUrl, durationSec: finalDuration };
      });
    };

    haptics.medium();
    setIsRecording(true);
    recorder.start(250);

    recordTimerRef.current = window.setInterval(() => {
      recordSecondsRef.current += 1;
      setRecordSeconds(recordSecondsRef.current);
      if (recordSecondsRef.current >= maxVideoSeconds) {
        handleStopRecording();
      }
    }, 1000);
  }, [clearRecordTimer, handleStopRecording, hasCustomKey, maxVideoSeconds, revokeCapturedPreview, stopStream]);

  const handleShutterPress = useCallback(() => {
    if (mode === 'photo') {
      handleCapturePhoto();
    } else if (isRecording) {
      handleStopRecording();
    } else {
      handleStartRecording();
    }
  }, [mode, isRecording, handleCapturePhoto, handleStartRecording, handleStopRecording]);

  const handleRetake = useCallback(() => {
    haptics.light();
    setCaptured((prev) => {
      revokeCapturedPreview(prev);
      return null;
    });
  }, [revokeCapturedPreview]);

  const handleConfirmAttach = useCallback(() => {
    if (!captured) return;
    haptics.medium();
    const fileToAttach = captured.file;
    revokeCapturedPreview(captured);
    setCaptured(null);
    onAttachFile(fileToAttach);
    onClose();
  }, [captured, onAttachFile, onClose, revokeCapturedPreview]);

  const handleNativeInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      haptics.medium();
      onAttachFile(file);
      onClose();
    },
    [onAttachFile, onClose]
  );

  if (typeof document === 'undefined') return null;

  const progressRatio = Math.min(1, recordSeconds / maxVideoSeconds);
  const ringCircumference = 2 * Math.PI * 34;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="chat-camera-capture-modal"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
          role="dialog"
          aria-modal="true"
          aria-label="Capture photo or video for chat"
          className="fixed inset-0 z-[190] bg-[#120F0D] text-[#F4EEE6] flex flex-col select-none overflow-hidden"
        >
          {/* Hidden native OS capture fallbacks (works even when WebRTC is blocked in WebView/iframe) */}
          <input
            ref={nativePhotoInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleNativeInputChange}
            className="hidden"
            aria-hidden="true"
          />
          <input
            ref={nativeVideoInputRef}
            type="file"
            accept="video/*"
            capture="environment"
            onChange={handleNativeInputChange}
            className="hidden"
            aria-hidden="true"
          />

          {/* Top Control Bar */}
          <div className="relative z-20 shrink-0 px-4 pt-3 pb-2.5 pt-safe flex items-center justify-between bg-gradient-to-b from-black/75 via-black/40 to-transparent">
            <button
              type="button"
              onClick={() => {
                haptics.light();
                onClose();
              }}
              aria-label="Close camera"
              className="w-11 h-11 rounded-2xl bg-white/12 hover:bg-white/20 active:scale-95 border border-white/15 flex items-center justify-center text-[#F4EEE6] transition"
            >
              <X size={20} />
            </button>

            {isRecording ? (
              <div className="px-3.5 py-1.5 rounded-full bg-[#C93B3B]/90 border border-white/20 flex items-center gap-2 text-xs font-mono font-semibold tracking-wider text-white shadow-lg">
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                <span>{formatTimer(recordSeconds)}</span>
                <span className="text-white/70">/ {formatTimer(maxVideoSeconds)}</span>
              </div>
            ) : captured ? (
              <div className="px-3.5 py-1.5 rounded-full bg-white/12 border border-white/15 text-xs font-semibold text-[#F4EEE6] flex items-center gap-2">
                <span>{captured.kind === 'photo' ? 'Photo Preview' : 'Video Preview'}</span>
                <span className="text-[#C9BEB0] font-mono text-[11px]">
                  · {formatFileSize(captured.file.size)}
                </span>
              </div>
            ) : (
              <div className="px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-[#EAE2D7] flex items-center gap-1.5">
                {mode === 'photo' ? <Camera size={13} /> : <Video size={13} />}
                <span>{mode === 'photo' ? 'Capture Photo' : 'Record Video'}</span>
              </div>
            )}

            <div className="flex items-center gap-2 min-w-[44px] justify-end">
              {!captured && torchSupported && (
                <button
                  type="button"
                  onClick={() => void handleToggleTorch()}
                  aria-label={torchOn ? 'Turn flash off' : 'Turn flash on'}
                  className={`w-11 h-11 rounded-2xl border flex items-center justify-center transition active:scale-95 ${
                    torchOn
                      ? 'bg-[#F0B46B] text-[#1C1612] border-[#F0B46B]'
                      : 'bg-white/12 hover:bg-white/20 border-white/15 text-[#F4EEE6]'
                  }`}
                >
                  {torchOn ? <Zap size={18} /> : <ZapOff size={18} />}
                </button>
              )}
              {!captured && !isRecording && !cameraError && (
                <button
                  type="button"
                  onClick={handleFlipCamera}
                  aria-label="Switch camera"
                  className="w-11 h-11 rounded-2xl bg-white/12 hover:bg-white/20 active:scale-95 border border-white/15 flex items-center justify-center text-[#F4EEE6] transition"
                >
                  <SwitchCamera size={19} />
                </button>
              )}
            </div>
          </div>

          {/* Main Viewfinder / Captured Preview Stage */}
          <div className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden bg-[#0B0908]">
            {captured ? (
              <motion.div
                key="captured-preview"
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                className="w-full h-full flex items-center justify-center p-3 sm:p-6"
              >
                {captured.kind === 'photo' ? (
                  <img
                    src={captured.previewUrl}
                    alt="Captured preview"
                    className="max-w-full max-h-full object-contain rounded-3xl shadow-2xl border border-white/10"
                  />
                ) : (
                  <video
                    src={captured.previewUrl}
                    controls
                    autoPlay
                    playsInline
                    className="max-w-full max-h-full rounded-3xl shadow-2xl border border-white/10 bg-black"
                  />
                )}
              </motion.div>
            ) : cameraError ? (
              <div className="max-w-sm mx-auto px-6 text-center space-y-4">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-[#C94B30]/20 border border-[#F07A5B]/35 text-[#F07A5B] flex items-center justify-center">
                  <AlertCircle size={24} />
                </div>
                <div className="space-y-1.5">
                  <p className="text-base font-semibold text-[#F4EEE6]">Camera Viewfinder Unavailable</p>
                  <p className="text-xs leading-relaxed text-[#BEB2A4]">{cameraError}</p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      haptics.light();
                      nativePhotoInputRef.current?.click();
                    }}
                    className="min-h-[42px] px-4 rounded-2xl clay-btn-primary text-xs font-semibold flex items-center gap-2"
                  >
                    <Camera size={15} />
                    <span>Take Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      haptics.light();
                      nativeVideoInputRef.current?.click();
                    }}
                    className="min-h-[42px] px-4 rounded-2xl bg-white/12 hover:bg-white/20 border border-white/15 text-xs font-semibold text-[#F4EEE6] flex items-center gap-2"
                  >
                    <Video size={15} />
                    <span>Record Video</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => void startCamera(facingMode, mode)}
                  className="text-xs font-medium text-[#F07A5B] hover:underline pt-1"
                >
                  Retry viewfinder
                </button>
              </div>
            ) : (
              <>
                <video
                  ref={videoRef}
                  poster={TRANSPARENT_VIDEO_POSTER}
                  autoPlay
                  playsInline
                  muted
                  controls={false}
                  disablePictureInPicture
                  onLoadedData={() => {
                    if (videoRef.current && videoRef.current.videoWidth > 0) {
                      setIsViewfinderReady(true);
                    }
                  }}
                  onPlaying={() => {
                    setIsViewfinderReady(true);
                  }}
                  className={`w-full h-full object-cover pointer-events-none ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
                />

                <div
                  aria-hidden={!isInitializing && isViewfinderReady}
                  className={`absolute inset-0 bg-[#120F0D] flex flex-col items-center justify-center gap-2.5 pointer-events-none transition-opacity duration-200 ease-out ${
                    isInitializing || !isViewfinderReady ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  <Loader2 size={26} className="animate-spin text-[#F07A5B]" />
                  <span className="text-xs font-medium text-[#D4C9BC]">Starting camera...</span>
                </div>

                {mode === 'video' && !hasAudioTrack && !isInitializing && isViewfinderReady && (
                  <div className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/65 border border-white/15 text-[11px] text-[#E6DACB] flex items-center gap-1.5">
                    <MicOff size={12} className="text-[#F0B46B]" />
                    <span>Recording video without audio</span>
                  </div>
                )}

                {/* Crisp Shutter Flash Feedback */}
                <AnimatePresence>
                  {shutterFlash && (
                    <motion.div
                      initial={{ opacity: 0.85 }}
                      animate={{ opacity: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.16 }}
                      className="pointer-events-none absolute inset-0 bg-white"
                    />
                  )}
                </AnimatePresence>
              </>
            )}
          </div>

          {/* Bottom Action Dock */}
          <div className="relative z-20 shrink-0 px-5 pt-4 pb-6 pb-safe bg-gradient-to-t from-black/90 via-black/75 to-black/35">
            {captured ? (
              <div className="max-w-md mx-auto flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleRetake}
                  className="flex-1 min-h-[50px] px-4 rounded-2xl bg-white/12 hover:bg-white/18 active:scale-[0.98] border border-white/15 text-sm font-semibold text-[#F4EEE6] flex items-center justify-center gap-2 transition"
                >
                  <RotateCcw size={16} />
                  <span>Retake</span>
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAttach}
                  className="flex-1 min-h-[50px] px-5 rounded-2xl clay-btn-primary text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
                >
                  <Check size={17} strokeWidth={2.5} />
                  <span>{captured.kind === 'photo' ? 'Use Photo' : 'Use Video'}</span>
                </button>
              </div>
            ) : (
              <div className="max-w-md mx-auto space-y-4">
                {/* Mode Toggle Pill (Photo / Video) */}
                <div className="flex justify-center">
                  <div
                    role="tablist"
                    aria-label="Capture mode"
                    className="inline-flex items-center p-1 rounded-full bg-white/10 border border-white/15"
                  >
                    {(['photo', 'video'] as const).map((tab) => {
                      const active = mode === tab;
                      return (
                        <button
                          key={tab}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          disabled={isRecording}
                          onClick={() => {
                            if (mode === tab || isRecording) return;
                            haptics.light();
                            setMode(tab);
                          }}
                          className={`relative min-h-[34px] px-4 rounded-full text-xs font-semibold transition-colors disabled:opacity-50 ${
                            active ? 'text-[#1F1B18]' : 'text-[#D4C9BC] hover:text-white'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="camera-capture-mode-pill"
                              transition={SPRING_SNAPPY}
                              className="absolute inset-0 rounded-full bg-[#F6F2EA] shadow-sm"
                            />
                          )}
                          <span className="relative z-10 flex items-center gap-1.5">
                            {tab === 'photo' ? <Camera size={13} /> : <Video size={13} />}
                            <span>{tab === 'photo' ? 'Photo' : 'Video'}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Shutter Row: Gallery | Capture/Record | Device Camera Fallback */}
                <div className="flex items-center justify-between px-3">
                  <button
                    type="button"
                    disabled={isRecording}
                    onClick={() => {
                      haptics.light();
                      onClose();
                      onPickFromGallery?.();
                    }}
                    aria-label="Choose from gallery"
                    className="w-12 h-12 rounded-2xl bg-white/12 hover:bg-white/20 active:scale-95 border border-white/15 flex items-center justify-center text-[#F4EEE6] transition disabled:opacity-40"
                    title="Gallery"
                  >
                    <ImageIcon size={20} />
                  </button>

                  {/* Main Tactile Shutter / Video Record Button */}
                  <button
                    type="button"
                    disabled={isInitializing || Boolean(cameraError)}
                    onClick={handleShutterPress}
                    aria-label={
                      mode === 'photo'
                        ? 'Take photo'
                        : isRecording
                          ? 'Stop recording video'
                          : 'Start recording video'
                    }
                    className="relative w-[76px] h-[76px] rounded-full flex items-center justify-center active:scale-95 transition-transform disabled:opacity-40"
                  >
                    {/* Outer Progress Ring */}
                    <svg
                      className="absolute inset-0 w-full h-full -rotate-90"
                      viewBox="0 0 76 76"
                      aria-hidden="true"
                    >
                      <circle
                        cx="38"
                        cy="38"
                        r="34"
                        fill="none"
                        stroke="rgba(255,255,255,0.38)"
                        strokeWidth="3.5"
                      />
                      {isRecording && (
                        <circle
                          cx="38"
                          cy="38"
                          r="34"
                          fill="none"
                          stroke="#E5483A"
                          strokeWidth="4"
                          strokeLinecap="round"
                          strokeDasharray={ringCircumference}
                          strokeDashoffset={ringCircumference * (1 - progressRatio)}
                          style={{ transition: 'stroke-dashoffset 0.35s linear' }}
                        />
                      )}
                    </svg>

                    {/* Inner Tactile Button Core */}
                    {mode === 'photo' ? (
                      <span className="w-[58px] h-[58px] rounded-full bg-[#F6F2EA] shadow-inner border border-black/10" />
                    ) : isRecording ? (
                      <span className="w-7 h-7 rounded-lg bg-[#E5483A] shadow-md transition-all duration-150" />
                    ) : (
                      <span className="w-[58px] h-[58px] rounded-full bg-[#DC4C3E] border-2 border-[#F6F2EA]/80 shadow-inner transition-all duration-150" />
                    )}
                  </button>

                  {/* Right Side: Quick Native Camera App Capture (or Flip spacer) */}
                  <button
                    type="button"
                    disabled={isRecording}
                    onClick={() => {
                      haptics.light();
                      if (mode === 'video') {
                        nativeVideoInputRef.current?.click();
                      } else {
                        nativePhotoInputRef.current?.click();
                      }
                    }}
                    aria-label={mode === 'video' ? 'Record using system camera' : 'Take photo using system camera'}
                    title="System Camera"
                    className="w-12 h-12 rounded-2xl bg-white/12 hover:bg-white/20 active:scale-95 border border-white/15 flex items-center justify-center text-[#F4EEE6] transition disabled:opacity-40"
                  >
                    {mode === 'video' ? <Video size={19} /> : <Camera size={19} />}
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
