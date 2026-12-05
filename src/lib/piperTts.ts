/**
 * Offline Browser-Based Piper TTS Engine (`hi_IN-pratham-medium`)
 *
 * - Runs `hi_IN-pratham-medium` completely offline in the browser via ONNX Runtime Web WASM
 *   + preloaded `piper_phonemize` WASM.
 * - Pre-warms the ONNX session and WASM JIT kernels in the background on startup so the first
 *   spoken sentence starts with near-zero cold-start latency.
 * - Trims VITS leading/trailing dead silence for fluent, gapless sentence-to-sentence playback.
 * - Pre-processes Romanized Hinglish and English vocabulary into 100% phonetic Devanagari script.
 */

import {
  prepareHinglishTextForPiper,
  sanitizePhonemesForHindiVits,
} from './hinglishPhonetics';

export const PIPER_VOICE_ID = 'hi_IN-pratham-medium';
export const PIPER_VOICE_LABEL = 'hi_IN-pratham-medium (Hindi)';
export const PIPER_MODEL_APPROX_BYTES = 63_516_050;

const RHASSPY_PIPER_BASE = 'https://huggingface.co/rhasspy/piper-voices/resolve/main';
const PIPER_MODEL_REL_PATH = 'hi/hi_IN/pratham/medium/hi_IN-pratham-medium.onnx';
const PIPER_MODEL_URL = `${RHASSPY_PIPER_BASE}/${PIPER_MODEL_REL_PATH}`;
const PIPER_CONFIG_URL = `${RHASSPY_PIPER_BASE}/${PIPER_MODEL_REL_PATH}.json`;

const PIPER_MODEL_FILENAME = 'hi_IN-pratham-medium.onnx';
const PIPER_CONFIG_FILENAME = 'hi_IN-pratham-medium.onnx.json';

const LOCAL_PIPER_WASM_DIR = '/piper/';
const LOCAL_PIPER_PHONEMIZE_MJS = '/piper/piper_phonemize.mjs';
const LOCAL_PIPER_PHONEMIZE_WASM = '/piper/piper_phonemize.wasm';
const LOCAL_PIPER_PHONEMIZE_DATA = '/piper/piper_phonemize.data';
const LOCAL_PIPER_CONFIG_URL = '/piper/hi_IN-pratham-medium.onnx.json';

const IDB_DB_NAME = 'jarvis_piper_tts_cache_v1';
const IDB_STORE_NAME = 'files';

export type PiperModelStatus =
  | 'uninitialized'
  | 'checking'
  | 'not_cached'
  | 'downloading'
  | 'cached'
  | 'error';

export interface PiperEngineSnapshot {
  voiceId: string;
  status: PiperModelStatus;
  progressPercent: number;
  loadedBytes: number;
  totalBytes: number;
  isSynthesizing: boolean;
  errorMessage: string | null;
}

type PiperSnapshotListener = (snapshot: PiperEngineSnapshot) => void;

let currentSnapshot: PiperEngineSnapshot = {
  voiceId: PIPER_VOICE_ID,
  status: 'uninitialized',
  progressPercent: 0,
  loadedBytes: 0,
  totalBytes: PIPER_MODEL_APPROX_BYTES,
  isSynthesizing: false,
  errorMessage: null,
};

const listeners = new Set<PiperSnapshotListener>();

function emitSnapshot(partial: Partial<PiperEngineSnapshot>): void {
  currentSnapshot = { ...currentSnapshot, ...partial };
  for (const listener of listeners) {
    try {
      listener(currentSnapshot);
    } catch {
      // ignore listener errors
    }
  }
}

export function getPiperEngineSnapshot(): PiperEngineSnapshot {
  return currentSnapshot;
}

export function subscribePiperEngine(listener: PiperSnapshotListener): () => void {
  listeners.add(listener);
  listener(currentSnapshot);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Cleans markdown symbols (`*`, `#`, code blocks, links, tables, formatting tokens)
 * from assistant text before passing to Piper TTS or browser speechSynthesis
 * so JARVIS sounds natural and never reads raw syntax aloud.
 */
export function cleanTextForSpeech(rawText: string): string {
  if (!rawText) return '';
  return rawText
    .replace(/```[\s\S]*?```/g, ' Here is the code snippet. ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\((?:https?:\/\/|mailto:)[^)]+\)/gi, '$1')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/^\s*#{1,6}\s+/gm, '')
    .replace(/^\s*>\s+/gm, '')
    .replace(/^\s*[-*_]{3,}\s*$/gm, ' ')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/~~(.*?)~~/g, '$1')
    .replace(/^\s*[-*•+]\s+/gm, '')
    .replace(/^\s*(\d+)\.\s+/gm, '$1. ')
    .replace(/[#*_`~>|[\]\\]/g, ' ')
    .replace(/\n{2,}/g, '. ')
    .replace(/\n/g, '. ')
    .replace(/\.\s*\./g, '.')
    .replace(/\s+/g, ' ')
    .trim();
}

const ABBREV_END_RE = /\b(?:dr|mr|mrs|ms|prof|sr|jr|st|vs|etc|e\.g|i\.e|rs|no|fig|vol|approx|inc|ltd|dept|min|max|sec|hr|hrs|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\.$/i;

/**
 * Splits text into sentences without falsely breaking on decimals ("4.2", "98.6%"),
 * version strings ("v4.2"), URLs/IPs ("127.0.0.1"), or titles ("Dr. Sharma", "Mr. Khan").
 */
function splitSafeSentences(text: string): { sentences: string[]; hasTrailingIncomplete: boolean } {
  const sentences: string[] = [];
  let start = 0;
  const len = text.length;

  for (let i = 0; i < len; i += 1) {
    const ch = text[i];
    if (ch !== '.' && ch !== '!' && ch !== '?') continue;

    // Protect decimals & version numbers: digit '.' digit ("4.2", "192.168.1.5")
    if (ch === '.') {
      const prev = i > 0 ? text[i - 1] : '';
      const next = i + 1 < len ? text[i + 1] : '';
      if (prev >= '0' && prev <= '9' && next >= '0' && next <= '9') {
        continue;
      }
      // Collapse ellipsis ("...") until the final dot
      if (next === '.') {
        continue;
      }
      // Protect common abbreviations ("Dr.", "Mr.", "Rs.", "vs.")
      const candidateSoFar = text.slice(start, i + 1);
      if (ABBREV_END_RE.test(candidateSoFar)) {
        continue;
      }
    }

    // Consume any adjacent ! or ? (e.g. "?!" or "!!")
    let end = i + 1;
    while (end < len && (text[end] === '!' || text[end] === '?' || text[end] === '.')) {
      end += 1;
    }

    // Only treat as a sentence boundary if followed by whitespace or end-of-string
    if (end < len && !/\s/.test(text[end])) {
      continue;
    }

    const piece = text.slice(start, end).trim();
    if (piece) {
      sentences.push(piece);
    }
    i = end - 1;
    start = end;
  }

  const tail = text.slice(start).trim();
  if (tail) {
    sentences.push(tail);
    return { sentences, hasTrailingIncomplete: true };
  }
  return { sentences, hasTrailingIncomplete: false };
}

/**
 * Deterministically splits a single sentence into speakable clauses without ever
 * retroactively mutating earlier chunks as new text streams in.
 * - First chunk of the response (`isFirstSentence === true`): splits at an early clause break
 *   (14–80 chars) or conjunction boundary so voice playback starts almost immediately.
 * - Subsequent sentences: kept as natural whole sentences up to 220 chars.
 */
function splitSingleSentenceDeterministically(
  sentence: string,
  isFirstSentence: boolean
): string[] {
  const trimmed = sentence.trim();
  if (!trimmed) return [];

  const maxFirstLen = 96;
  const maxNormalLen = 220;

  if (isFirstSentence) {
    // Only split at a genuine substantive clause boundary (>= 26 chars) so short greetings
    // like "Ji Sir," or "Haan dada," stay naturally attached to the opening phrase.
    const earlyClause = trimmed.match(/^(.{26,105}?[,;:—])\s+(.{6,})$/);
    if (earlyClause && !/\d,$/.test(earlyClause[1])) {
      return [
        earlyClause[1].trim(),
        ...splitSingleSentenceDeterministically(earlyClause[2], false),
      ];
    }
    // Keep opening conjunction split aligned with extractCompletedStreamingSpeechChunks (>= 68 chars)
    // and never break on Hindi postpositions/particles ("to", "par", "ki").
    if (trimmed.length >= 68) {
      const conjMatch = trimmed.match(
        /^(.{36,92}?)\s+((?:aur|lekin|magar|kyunki|isliye|kintu|tahole|and|but|because|however|therefore)\s+\S.{4,})$/i
      );
      if (conjMatch) {
        return [
          conjMatch[1].trim(),
          ...splitSingleSentenceDeterministically(conjMatch[2], false),
        ];
      }
    }
    if (trimmed.length <= maxFirstLen) {
      return [trimmed];
    }
  } else if (trimmed.length <= maxNormalLen) {
    return [trimmed];
  }

  // For very long sentences (> 220 chars), split at a natural clause break between 70 and 210 chars
  const midClause = trimmed.match(/^(.{70,210}?[,;:—])\s+(.+)$/);
  if (midClause && !/\d,$/.test(midClause[1])) {
    return [
      midClause[1].trim(),
      ...splitSingleSentenceDeterministically(midClause[2], false),
    ];
  }

  // Fallback: split at word boundary near target limit
  const targetLimit = isFirstSentence ? maxFirstLen : 195;
  const words = trimmed.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let current = '';

  for (const w of words) {
    const cap = isFirstSentence && out.length === 0 ? maxFirstLen : targetLimit;
    if (current && (current + ' ' + w).length > cap) {
      out.push(current.trim());
      current = w;
    } else {
      current = current ? `${current} ${w}` : w;
    }
  }
  if (current.trim()) {
    out.push(current.trim());
  }
  return out;
}

/**
 * Splits cleaned speech text into deterministic sentence/clause chunks up to 9,000 chars
 * so the entire reply is spoken fluently from start to finish with zero cutoffs.
 */
export function splitSpeechIntoProgressiveChunks(rawText: string): string[] {
  const cleaned = cleanTextForSpeech(rawText).slice(0, 9000);
  if (!cleaned) return [];

  const normalized = cleaned.replace(/[\u0964\u0965]/g, '. ');
  const { sentences: rawSentences } = splitSafeSentences(normalized);

  const chunks: string[] = [];
  for (let idx = 0; idx < rawSentences.length; idx += 1) {
    const subChunks = splitSingleSentenceDeterministically(
      rawSentences[idx],
      chunks.length === 0
    );
    for (const sc of subChunks) {
      if (sc) chunks.push(sc);
    }
  }

  return chunks;
}

/**
 * Extracts completed, immutable speech chunks from a live streaming chat snapshot
 * so voice synthesis and audio playback start immediately on the very first finished
 * phrase/clause/sentence while the rest of the LLM response is still streaming!
 */
export function extractCompletedStreamingSpeechChunks(
  rawAccumulatedText: string
): string[] {
  if (!rawAccumulatedText || !rawAccumulatedText.trim()) return [];

  // Strip any unclosed code block at the tail so we never read raw markdown fences
  const withoutOpenCodeFence = rawAccumulatedText.replace(/```[\s\S]*$/g, '');
  const cleanedPartial = cleanTextForSpeech(withoutOpenCodeFence);
  if (!cleanedPartial) return [];

  const normalized = cleanedPartial.replace(/[\u0964\u0965]/g, '. ');
  const { sentences, hasTrailingIncomplete } = splitSafeSentences(normalized);

  const completedSentences = hasTrailingIncomplete ? sentences.slice(0, -1) : sentences;

  if (completedSentences.length === 0) {
    // Wait for a complete opening clause (>= 26 chars) before emitting Chunk #0 so short
    // greetings like "Ji Sir," stay connected with natural intonation.
    const earlyComma = normalized.match(/^(.{26,105}?[,;:—])\s+(.{6,})$/);
    if (earlyComma && !/\d,$/.test(earlyComma[1])) {
      return [earlyComma[1].trim()];
    }
    // Or on a true multi-clause conjunction when an unpunctuated opening exceeds 68 chars
    if (normalized.length >= 68) {
      const earlyConj = normalized.match(
        /^(.{36,92}?)\s+((?:aur|lekin|magar|kyunki|isliye|kintu|tahole|and|but|because|however|therefore)\s+\S.{4,})$/i
      );
      if (earlyConj) {
        return [earlyConj[1].trim()];
      }
    }
    return [];
  }

  const chunks: string[] = [];
  for (let idx = 0; idx < completedSentences.length; idx += 1) {
    const subChunks = splitSingleSentenceDeterministically(
      completedSentences[idx],
      chunks.length === 0
    );
    for (const sc of subChunks) {
      if (sc) chunks.push(sc);
    }
  }
  return chunks;
}

// ============================================================================
// Persistent Local Storage Layer (OPFS primary + IndexedDB fallback)
// ============================================================================

async function readFromOpfs(filename: string): Promise<Blob | null> {
  if (typeof navigator === 'undefined' || !navigator.storage?.getDirectory) {
    return null;
  }
  try {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle('piper', { create: true });
    const handle = await dir.getFileHandle(filename);
    const file = await handle.getFile();
    return file.size > 0 ? file : null;
  } catch {
    return null;
  }
}

async function writeToOpfs(filename: string, blob: Blob): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.storage?.getDirectory) {
    return false;
  }
  try {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle('piper', { create: true });
    const handle = await dir.getFileHandle(filename, { create: true });
    const writable = await handle.createWritable();
    await writable.write(blob);
    await writable.close();
    return true;
  } catch {
    return false;
  }
}

async function deleteFromOpfs(filename: string): Promise<void> {
  if (typeof navigator === 'undefined' || !navigator.storage?.getDirectory) {
    return;
  }
  try {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle('piper');
    await dir.removeEntry(filename);
  } catch {
    // ignore if absent
  }
}

function openPiperIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE_NAME)) {
        db.createObjectStore(IDB_STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
  });
}

async function readFromIdb(filename: string): Promise<Blob | null> {
  try {
    const db = await openPiperIdb();
    return await new Promise<Blob | null>((resolve) => {
      const tx = db.transaction(IDB_STORE_NAME, 'readonly');
      const store = tx.objectStore(IDB_STORE_NAME);
      const req = store.get(filename);
      req.onsuccess = () => {
        const res = req.result;
        if (res instanceof Blob && res.size > 0) {
          resolve(res);
        } else if (res instanceof ArrayBuffer && res.byteLength > 0) {
          resolve(new Blob([res]));
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function writeToIdb(filename: string, blob: Blob): Promise<boolean> {
  try {
    const db = await openPiperIdb();
    return await new Promise<boolean>((resolve) => {
      const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
      const store = tx.objectStore(IDB_STORE_NAME);
      const req = store.put(blob, filename);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    });
  } catch {
    return false;
  }
}

async function deleteFromIdb(filename: string): Promise<void> {
  try {
    const db = await openPiperIdb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
      const store = tx.objectStore(IDB_STORE_NAME);
      const req = store.delete(filename);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

async function readCachedFile(filename: string, minBytes = 64): Promise<Blob | null> {
  const opfsBlob = await readFromOpfs(filename);
  if (opfsBlob && opfsBlob.size >= minBytes) {
    return opfsBlob;
  }
  const idbBlob = await readFromIdb(filename);
  if (idbBlob && idbBlob.size >= minBytes) {
    return idbBlob;
  }
  return null;
}

async function writeCachedFile(filename: string, blob: Blob): Promise<void> {
  const savedOpfs = await writeToOpfs(filename, blob);
  if (!savedOpfs) {
    await writeToIdb(filename, blob);
  }
}

/**
 * Checks whether the `hi_IN-pratham-medium` ONNX model + config are already cached locally.
 * If cached, immediately warms up the ONNX Runtime session + WASM phonemizer in the background!
 */
export async function checkPiperModelCached(): Promise<boolean> {
  if (currentSnapshot.status === 'downloading') {
    return false;
  }
  if (cachedDirectEngine) {
    return true;
  }
  try {
    const [configBlob, modelBlob] = await Promise.all([
      readCachedFile(PIPER_CONFIG_FILENAME, 100),
      readCachedFile(PIPER_MODEL_FILENAME, 1_000_000),
    ]);
    const isCached = Boolean(configBlob && modelBlob);
    emitSnapshot({
      status: isCached ? 'cached' : 'not_cached',
      progressPercent: isCached ? 100 : 0,
      loadedBytes: isCached ? modelBlob!.size : 0,
      totalBytes: isCached ? modelBlob!.size : PIPER_MODEL_APPROX_BYTES,
      errorMessage: null,
    });
    if (isCached) {
      void warmupOfflinePiperEngine();
    }
    return isCached;
  } catch {
    emitSnapshot({ status: 'not_cached', progressPercent: 0 });
    return false;
  }
}

async function fetchWithProgress(
  url: string,
  onProgress?: (loaded: number, total: number) => void
): Promise<Blob> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Download failed (${res.status}) for ${url}`);
  }
  const contentLength = Number(res.headers.get('Content-Length') || 0) || PIPER_MODEL_APPROX_BYTES;
  const reader = res.body?.getReader();
  if (!reader) {
    const blob = await res.blob();
    onProgress?.(blob.size, blob.size);
    return blob;
  }

  const chunks: Uint8Array[] = [];
  let loaded = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      loaded += value.byteLength;
      onProgress?.(loaded, Math.max(contentLength, loaded));
    }
  }

  return new Blob(chunks, {
    type: res.headers.get('Content-Type') || 'application/octet-stream',
  });
}

let activeDownloadPromise: Promise<boolean> | null = null;

/**
 * Downloads and caches `hi_IN-pratham-medium` (.onnx + .onnx.json) into OPFS / IndexedDB
 * with live progress updates, then warms up the ONNX session and WASM JIT kernels.
 */
export async function downloadPiperVoiceModel(): Promise<boolean> {
  if (activeDownloadPromise) {
    return activeDownloadPromise;
  }

  activeDownloadPromise = (async () => {
    try {
      void preloadPhonemizerAssets().catch(() => {});

      const [existingConfig, existingModel] = await Promise.all([
        readCachedFile(PIPER_CONFIG_FILENAME, 100),
        readCachedFile(PIPER_MODEL_FILENAME, 1_000_000),
      ]);

      if (existingConfig && existingModel) {
        emitSnapshot({
          status: 'cached',
          progressPercent: 100,
          loadedBytes: existingModel.size,
          totalBytes: existingModel.size,
          errorMessage: null,
        });
        void warmupOfflinePiperEngine();
        return true;
      }

      emitSnapshot({
        status: 'downloading',
        progressPercent: 1,
        loadedBytes: 0,
        totalBytes: PIPER_MODEL_APPROX_BYTES,
        errorMessage: null,
      });

      if (!existingConfig) {
        let cfgRes = await fetch(LOCAL_PIPER_CONFIG_URL).catch(() => null);
        if (!cfgRes || !cfgRes.ok) {
          cfgRes = await fetch(PIPER_CONFIG_URL);
        }
        if (!cfgRes.ok) {
          throw new Error(`Could not fetch ${PIPER_VOICE_ID} config (${cfgRes.status}).`);
        }
        const cfgBlob = await cfgRes.blob();
        await writeCachedFile(PIPER_CONFIG_FILENAME, cfgBlob);
      }

      if (!existingModel) {
        const modelBlob = await fetchWithProgress(PIPER_MODEL_URL, (loaded, total) => {
          const pct = Math.min(99, Math.max(1, Math.round((loaded / total) * 100)));
          emitSnapshot({
            status: 'downloading',
            progressPercent: pct,
            loadedBytes: loaded,
            totalBytes: total,
            errorMessage: null,
          });
        });
        await writeCachedFile(PIPER_MODEL_FILENAME, modelBlob);
        emitSnapshot({
          status: 'cached',
          progressPercent: 100,
          loadedBytes: modelBlob.size,
          totalBytes: modelBlob.size,
          errorMessage: null,
        });
      }

      void warmupOfflinePiperEngine();
      return true;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to download offline Piper voice model.';
      emitSnapshot({
        status: 'error',
        errorMessage: msg,
      });
      return false;
    } finally {
      activeDownloadPromise = null;
    }
  })();

  return activeDownloadPromise;
}

/**
 * Removes the cached `hi_IN-pratham-medium` model from OPFS & IndexedDB and resets the session.
 */
export async function removeCachedPiperVoiceModel(): Promise<void> {
  cachedDirectEngine = null;
  activeEnginePromise = null;
  persistentPhonemizerPromise = null;
  hasCompletedJitWarmup = false;
  piperSentencePcmCache.clear();
  await Promise.all([
    deleteFromOpfs(PIPER_MODEL_FILENAME),
    deleteFromOpfs(PIPER_CONFIG_FILENAME),
    deleteFromIdb(PIPER_MODEL_FILENAME),
    deleteFromIdb(PIPER_CONFIG_FILENAME),
  ]);
  emitSnapshot({
    status: 'not_cached',
    progressPercent: 0,
    loadedBytes: 0,
    totalBytes: PIPER_MODEL_APPROX_BYTES,
    errorMessage: null,
  });
}

// ============================================================================
// Direct In-Memory Preloaded Phonemizer + ONNX Runtime Web VITS Engine
// ============================================================================

interface PiperModelConfig {
  audio: { sample_rate: number };
  espeak: { voice: string };
  inference: { noise_scale: number; length_scale: number; noise_w: number };
  phoneme_id_map: Record<string, number[]>;
  speaker_id_map?: Record<string, number>;
}

interface DirectPiperEngine {
  ort: any;
  ortSession: any;
  modelConfig: PiperModelConfig;
  createPiperPhonemize: any;
  phonemizeWasmBinary: ArrayBuffer;
  phonemizeDataBuffer: ArrayBuffer;
}

let cachedPhonemizeAssetsPromise: Promise<{
  createPiperPhonemize: any;
  wasmBinary: ArrayBuffer;
  dataBuffer: ArrayBuffer;
}> | null = null;

export interface PiperPcmResult {
  pcm: Float32Array;
  sampleRate: number;
}

interface WarmPhonemizerSlot {
  module: any;
  setPrintHandler: (handler: ((line: string) => void) | null) => void;
}

let cachedDirectEngine: DirectPiperEngine | null = null;
let activeEnginePromise: Promise<DirectPiperEngine> | null = null;
let hasCompletedJitWarmup = false;
let persistentPhonemizerPromise: Promise<WarmPhonemizerSlot> | null = null;

// In-memory LRU cache of pre-trimmed Float32Array PCM for 0.0ms direct AudioBuffer playback
const piperSentencePcmCache = new Map<string, PiperPcmResult>();
const PIPER_SENTENCE_CACHE_MAX = 80;

async function preloadPhonemizerAssets(): Promise<{
  createPiperPhonemize: any;
  wasmBinary: ArrayBuffer;
  dataBuffer: ArrayBuffer;
}> {
  if (cachedPhonemizeAssetsPromise) {
    return cachedPhonemizeAssetsPromise;
  }

  cachedPhonemizeAssetsPromise = (async () => {
    try {
      const [mjsRes, wasmRes, dataRes] = await Promise.all([
        fetch(LOCAL_PIPER_PHONEMIZE_MJS),
        fetch(LOCAL_PIPER_PHONEMIZE_WASM),
        fetch(LOCAL_PIPER_PHONEMIZE_DATA),
      ]);

      if (!mjsRes.ok || !wasmRes.ok || !dataRes.ok) {
        throw new Error('Failed to load local Piper phonemizer WASM assets.');
      }

      const [mjsSource, wasmBinary, dataBuffer] = await Promise.all([
        mjsRes.text(),
        wasmRes.arrayBuffer(),
        dataRes.arrayBuffer(),
      ]);

      const mjsBlob = new Blob([mjsSource], { type: 'text/javascript' });
      const mjsBlobUrl = URL.createObjectURL(mjsBlob);
      let phonemizeMod: any;
      try {
        phonemizeMod = await import(/* @vite-ignore */ mjsBlobUrl);
      } finally {
        URL.revokeObjectURL(mjsBlobUrl);
      }

      return {
        createPiperPhonemize: phonemizeMod.createPiperPhonemize,
        wasmBinary,
        dataBuffer,
      };
    } catch (err) {
      cachedPhonemizeAssetsPromise = null;
      throw err;
    }
  })();

  return cachedPhonemizeAssetsPromise;
}

/**
 * Trims excess leading and trailing VITS dead silence, normalizes vocal loudness,
 * and applies a smooth 10ms cosine fade-in / fade-out directly on Float32 PCM
 * so Web Audio can play it with ZERO WAV encode/decode overhead.
 */
function trimAndNormalizePcm(pcm: Float32Array, sampleRate: number): Float32Array {
  const totalSamples = pcm.length;
  if (totalSamples === 0) return new Float32Array(0);

  // Use a gentle threshold and 22ms onset pad so soft initial consonants (स, फ़, श, ह) never clip
  const silenceThreshold = 0.0030;
  const leadingPadSamples = Math.floor(sampleRate * 0.022);
  const trailingPadSamples = Math.floor(sampleRate * 0.042);

  let startIdx = 0;
  while (startIdx < totalSamples - 1 && Math.abs(pcm[startIdx]) < silenceThreshold) {
    startIdx += 1;
  }
  startIdx = Math.max(0, startIdx - leadingPadSamples);

  let endIdx = totalSamples - 1;
  while (endIdx > startIdx && Math.abs(pcm[endIdx]) < silenceThreshold) {
    endIdx -= 1;
  }
  endIdx = Math.min(totalSamples - 1, endIdx + trailingPadSamples);

  const numSamples = Math.max(1, endIdx - startIdx + 1);
  const fadeInSamples = Math.min(Math.floor(sampleRate * 0.006), Math.floor(numSamples / 6));
  const fadeOutSamples = Math.min(Math.floor(sampleRate * 0.010), Math.floor(numSamples / 5));

  // Steady RMS loudness normalization prevents sudden volume pumping across consecutive sentences
  let peak = 0;
  let activeSqSum = 0;
  let activeCount = 0;
  let totalSqSum = 0;
  for (let i = startIdx; i <= endIdx; i += 1) {
    const sample = pcm[i];
    const abs = Math.abs(sample);
    if (abs > peak) peak = abs;
    const sq = sample * sample;
    totalSqSum += sq;
    if (abs >= silenceThreshold) {
      activeSqSum += sq;
      activeCount += 1;
    }
  }

  const rms = activeCount > 0 ? Math.sqrt(activeSqSum / activeCount) : Math.sqrt(totalSqSum / numSamples);
  const targetRms = 0.185;
  let gain = rms > 0.01 ? targetRms / rms : 1.0;
  gain = Math.max(0.82, Math.min(1.38, gain));
  if (peak > 0 && peak * gain > 0.93) {
    gain = 0.93 / peak;
  }

  const out = new Float32Array(numSamples);
  for (let i = 0; i < numSamples; i += 1) {
    let envelope = 1;
    if (fadeInSamples > 0 && i < fadeInSamples) {
      envelope = 0.5 * (1 - Math.cos((Math.PI * i) / fadeInSamples));
    } else if (fadeOutSamples > 0 && i >= numSamples - fadeOutSamples) {
      const rem = numSamples - 1 - i;
      envelope = 0.5 * (1 - Math.cos((Math.PI * rem) / fadeOutSamples));
    }
    const sample = pcm[startIdx + i] * gain * envelope;
    out[i] = Math.max(-1, Math.min(1, sample));
  }
  return out;
}

function encodeFloat32PcmToWavBlob(pcm: Float32Array, sampleRate: number): Blob {
  const numSamples = pcm.length;
  const headerLength = 44;
  const buffer = new ArrayBuffer(headerLength + numSamples * 2);
  const view = new DataView(buffer);

  view.setUint32(0, 0x52494646, false); // "RIFF"
  view.setUint32(4, buffer.byteLength - 8, true);
  view.setUint32(8, 0x57415645, false); // "WAVE"
  view.setUint32(12, 0x666d7420, false); // "fmt "
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  view.setUint32(36, 0x64617461, false); // "data"
  view.setUint32(40, numSamples * 2, true);

  let offset = headerLength;
  for (let i = 0; i < numSamples; i += 1) {
    const clamped = Math.max(-1, Math.min(1, pcm[i]));
    view.setInt16(offset, (clamped * 32767) | 0, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

function createWarmPhonemizerSlot(engine: DirectPiperEngine): Promise<WarmPhonemizerSlot> {
  let activePrintHandler: ((line: string) => void) | null = null;
  return engine
    .createPiperPhonemize({
      noExitRuntime: true,
      wasmBinary: engine.phonemizeWasmBinary,
      getPreloadedPackage: () => engine.phonemizeDataBuffer,
      print: (data: string) => {
        if (activePrintHandler) {
          activePrintHandler(data);
        }
      },
      printErr: () => {
        // Ignore benign Emscripten / eSpeak stderr diagnostic lines
      },
      locateFile: (url: string) => {
        if (url.endsWith('.wasm')) return LOCAL_PIPER_PHONEMIZE_WASM;
        if (url.endsWith('.data')) return LOCAL_PIPER_PHONEMIZE_DATA;
        return url;
      },
    })
    .then((module: any) => ({
      module,
      setPrintHandler: (handler: ((line: string) => void) | null) => {
        activePrintHandler = handler;
      },
    }));
}

function getPersistentPhonemizer(engine: DirectPiperEngine): Promise<WarmPhonemizerSlot> {
  if (!persistentPhonemizerPromise) {
    const created = createWarmPhonemizerSlot(engine).catch((err) => {
      if (persistentPhonemizerPromise === created) {
        persistentPhonemizerPromise = null;
      }
      throw err;
    });
    persistentPhonemizerPromise = created;
  }
  return persistentPhonemizerPromise;
}

async function ensureDirectPiperEngine(): Promise<DirectPiperEngine> {
  if (cachedDirectEngine) {
    return cachedDirectEngine;
  }
  if (activeEnginePromise) {
    return activeEnginePromise;
  }

  activeEnginePromise = (async () => {
    try {
      const [configBlob, modelBlob, phonemizerAssets, ortModule] = await Promise.all([
        readCachedFile(PIPER_CONFIG_FILENAME, 100),
        readCachedFile(PIPER_MODEL_FILENAME, 1_000_000),
        preloadPhonemizerAssets(),
        import('onnxruntime-web/wasm'),
      ]);

      if (!configBlob || !modelBlob) {
        throw new Error('Piper model not yet cached');
      }

      const ort: any = (ortModule as any).default || ortModule;
      const canUseThreads =
        typeof crossOriginIsolated !== 'undefined' && crossOriginIsolated === true;

      if (ort?.env) {
        if ('allowLocalModels' in ort.env) ort.env.allowLocalModels = false;
        if (ort.env.wasm) {
          ort.env.wasm.wasmPaths = LOCAL_PIPER_WASM_DIR;
          ort.env.wasm.simd = true;
          ort.env.wasm.numThreads = canUseThreads
            ? Math.min(4, navigator.hardwareConcurrency || 2)
            : 1;
        }
      }

      const [configText, modelArrayBuffer] = await Promise.all([
        configBlob.text(),
        modelBlob.arrayBuffer(),
      ]);

      const modelConfig = JSON.parse(configText) as PiperModelConfig;
      const ortSession = await ort.InferenceSession.create(modelArrayBuffer, {
        executionProviders: ['wasm'],
        graphOptimizationLevel: 'all',
      });

      const engine: DirectPiperEngine = {
        ort,
        ortSession,
        modelConfig,
        createPiperPhonemize: phonemizerAssets.createPiperPhonemize,
        phonemizeWasmBinary: phonemizerAssets.wasmBinary,
        phonemizeDataBuffer: phonemizerAssets.dataBuffer,
      };

      cachedDirectEngine = engine;
      // Pre-instantiate the single persistent noExitRuntime eSpeak WASM slot in RAM
      void getPersistentPhonemizer(engine).catch(() => {});

      emitSnapshot({
        status: 'cached',
        progressPercent: 100,
        loadedBytes: modelBlob.size,
        totalBytes: modelBlob.size,
        errorMessage: null,
      });

      return engine;
    } catch (err) {
      activeEnginePromise = null;
      throw err;
    }
  })();

  return activeEnginePromise;
}

/**
 * Warms up the ONNX Runtime Web session, JIT-warms VITS inference, AND ensures
 * the persistent eSpeak phonemizer slot is initialized in RAM so the very first
 * chat reply starts speaking with minimal startup latency.
 */
export async function warmupOfflinePiperEngine(): Promise<boolean> {
  try {
    const engine = await ensureDirectPiperEngine();
    if (!hasCompletedJitWarmup) {
      await runSingleSentencePiperInference(engine, 'जी सर', { immediate: false });
      hasCompletedJitWarmup = true;
    }
    void getPersistentPhonemizer(engine).catch(() => {});
    return true;
  } catch {
    return false;
  }
}

// Serialize WASM inference calls so concurrent pre-warm + playback requests never collide
let inferenceQueue: Promise<unknown> = Promise.resolve();
const inFlightSentencePromises = new Map<string, Promise<PiperPcmResult | null>>();

async function runSingleSentencePiperInference(
  engine: DirectPiperEngine,
  cleanedSentence: string,
  options?: { immediate?: boolean }
): Promise<PiperPcmResult | null> {
  const cacheKey = cleanedSentence.trim();
  if (!cacheKey) return null;

  const cachedPcm = piperSentencePcmCache.get(cacheKey);
  if (cachedPcm) {
    return cachedPcm;
  }

  const existingInFlight = inFlightSentencePromises.get(cacheKey);
  if (existingInFlight) {
    return existingInFlight;
  }

  // Sub-millisecond internal Hinglish / Benglish / English -> Devanagari conversion
  // (Visible chat UI remains 100% untouched in original Hinglish / Benglish / English)
  const devanagariText = prepareHinglishTextForPiper(cacheKey);
  if (!devanagariText) return null;

  const isImmediate = Boolean(options?.immediate);

  const task = inferenceQueue.then(async (): Promise<PiperPcmResult | null> => {
    const doubleCheck = piperSentencePcmCache.get(cacheKey);
    if (doubleCheck) return doubleCheck;

    // Skip artificial timer yield on immediate Chunk #0 for ultra-fast voice start;
    // keep a tiny micro-yield on background lookahead chunks so 120fps scrolling stays silky.
    if (!isImmediate) {
      await new Promise<void>((r) => setTimeout(r, 0));
    }

    const slot = await getPersistentPhonemizer(engine);
    const collectedPhonemes: string[] = [];
    const collectedIds: number[] = [];

    slot.setPrintHandler((data: string) => {
      try {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed.phonemes)) {
          if (collectedPhonemes.length > 0) {
            collectedPhonemes.push(' ');
          }
          collectedPhonemes.push(...parsed.phonemes);
        }
        if (Array.isArray(parsed.phoneme_ids)) {
          collectedIds.push(...parsed.phoneme_ids);
        }
      } catch {
        // ignore non-JSON stdout
      }
    });

    try {
      slot.module.callMain([
        '-l',
        engine.modelConfig.espeak?.voice || 'hi',
        '--input',
        JSON.stringify([{ text: devanagariText }]),
        '--espeak_data',
        '/espeak-ng-data',
      ]);
    } catch (err) {
      // With noExitRuntime: true, normal execution returns cleanly; if an unexpected
      // runtime error occurs (beyond benign ExitStatus), reset the persistent slot so next call recovers.
      if (collectedPhonemes.length === 0 && collectedIds.length === 0) {
        persistentPhonemizerPromise = null;
        throw err;
      }
    } finally {
      slot.setPrintHandler(null);
    }

    const phonemeIds =
      collectedPhonemes.length > 0
        ? sanitizePhonemesForHindiVits(collectedPhonemes, engine.modelConfig.phoneme_id_map)
        : collectedIds;

    if (phonemeIds.length <= 2) {
      return null;
    }

    // Natural steady Hindi Pratham VITS prosody parameters:
    // noise_scale: 0.60 (warm, clear articulation close to model default 0.667)
    // length_scale: 0.97 (steady, unhurried pace for crisp Hinglish/Benglish/English pronunciation)
    // noise_w: 0.74 (natural syllable timing and pitch smoothness)
    const noiseScale = 0.60;
    const lengthScale = 0.97;
    const noiseW = 0.74;

    const feeds: Record<string, any> = {
      input: new engine.ort.Tensor(
        'int64',
        BigInt64Array.from(phonemeIds.map((id) => BigInt(id))),
        [1, phonemeIds.length]
      ),
      input_lengths: new engine.ort.Tensor(
        'int64',
        BigInt64Array.from([BigInt(phonemeIds.length)]),
        [1]
      ),
      scales: new engine.ort.Tensor(
        'float32',
        Float32Array.from([noiseScale, lengthScale, noiseW]),
        [3]
      ),
    };

    if (
      engine.modelConfig.speaker_id_map &&
      Object.keys(engine.modelConfig.speaker_id_map).length > 0
    ) {
      feeds.sid = new engine.ort.Tensor('int64', BigInt64Array.from([0n]), [1]);
    }

    const results = await engine.ortSession.run(feeds);
    const rawPcmData: Float32Array | undefined = results?.output?.data;
    if (!rawPcmData || rawPcmData.length === 0) {
      return null;
    }

    const sampleRate = engine.modelConfig.audio?.sample_rate || 22050;
    const trimmedPcm = trimAndNormalizePcm(rawPcmData, sampleRate);
    if (trimmedPcm.length === 0) return null;

    const pcmResult: PiperPcmResult = { pcm: trimmedPcm, sampleRate };

    if (piperSentencePcmCache.size >= PIPER_SENTENCE_CACHE_MAX) {
      const oldestKey = piperSentencePcmCache.keys().next().value;
      if (oldestKey) piperSentencePcmCache.delete(oldestKey);
    }
    piperSentencePcmCache.set(cacheKey, pcmResult);
    return pcmResult;
  });

  const trackedPromise = task.finally(() => {
    inFlightSentencePromises.delete(cacheKey);
  });
  inFlightSentencePromises.set(cacheKey, trackedPromise);
  inferenceQueue = trackedPromise.catch(() => {});
  return trackedPromise;
}

/**
 * Pre-warms (synthesizes into RAM PCM cache) a sentence in the background while chat is streaming
 * so that when audio playback starts, the Float32 PCM is ready in 0.0ms.
 */
export async function prewarmOfflinePiperSentence(rawSentence: string): Promise<PiperPcmResult | null> {
  const cleaned = cleanTextForSpeech(rawSentence);
  if (!cleaned) return null;
  const cached = piperSentencePcmCache.get(cleaned);
  if (cached) return cached;
  if (!cachedDirectEngine && currentSnapshot.status !== 'cached') {
    return null;
  }
  try {
    const engine = await ensureDirectPiperEngine();
    return await runSingleSentencePiperInference(engine, cleaned, { immediate: false });
  } catch {
    return null;
  }
}

/**
 * Zero-copy fast path: synthesizes cleaned speech text directly into trimmed Float32Array PCM
 * via local `hi_IN-pratham-medium` so Web Audio builds an AudioBuffer in < 0.05ms with no WAV decode!
 */
export async function synthesizeWithOfflinePiperPcm(
  rawText: string,
  options?: { awaitDownload?: boolean; immediate?: boolean }
): Promise<PiperPcmResult | null> {
  const cleaned = cleanTextForSpeech(rawText);
  if (!cleaned) return null;

  const cachedFast = piperSentencePcmCache.get(cleaned);
  if (cachedFast) return cachedFast;

  const inFlight = inFlightSentencePromises.get(cleaned);
  if (inFlight) return inFlight;

  if (!cachedDirectEngine && currentSnapshot.status !== 'cached') {
    const [configBlob, modelBlob] = await Promise.all([
      readCachedFile(PIPER_CONFIG_FILENAME, 100),
      readCachedFile(PIPER_MODEL_FILENAME, 1_000_000),
    ]);

    if (!configBlob || !modelBlob) {
      if (options?.awaitDownload) {
        const ok = await downloadPiperVoiceModel();
        if (!ok) return null;
      } else {
        void downloadPiperVoiceModel();
        return null;
      }
    }
  }

  emitSnapshot({ isSynthesizing: true });
  try {
    const engine = await ensureDirectPiperEngine();
    const pcmResult = await runSingleSentencePiperInference(engine, cleaned.slice(0, 600), {
      immediate: options?.immediate,
    });
    return pcmResult && pcmResult.pcm.length > 0 ? pcmResult : null;
  } catch (err) {
    console.warn('[PiperTTS] Sentence synthesis error:', err);
    return null;
  } finally {
    emitSnapshot({ isSynthesizing: false });
  }
}

/**
 * Backward-compatible WAV Blob synthesis helper backed by the same zero-copy PCM cache.
 */
export async function synthesizeWithOfflinePiper(
  rawText: string,
  options?: { awaitDownload?: boolean; immediate?: boolean }
): Promise<Blob | null> {
  const pcmResult = await synthesizeWithOfflinePiperPcm(rawText, options);
  if (!pcmResult || pcmResult.pcm.length === 0) return null;
  return encodeFloat32PcmToWavBlob(pcmResult.pcm, pcmResult.sampleRate);
}
