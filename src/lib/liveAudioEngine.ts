// Production-grade adaptive vocal DSP + AudioWorklet (with ScriptProcessor fallback)
// + 16kHz anti-aliased PCM input + 24kHz gapless PCM output engine with RMS noise gate,
// 520ms hang-time, 1.2s pure digital-zero VAD tail, idle packet pause, and 2.2x speaker-echo guard.

export const TARGET_INPUT_RATE = 16000;
export const OUTPUT_SAMPLE_RATE = 24000;
export const HANGOVER_MS = 520;
export const ZERO_CLAMP_TAIL_MS = 1200;
export const SPEAKER_ECHO_GATE_MULTIPLIER = 2.2;
export const SPEAKER_ECHO_TAIL_MS = 320;

export type MicNoiseFilterLevel = 'low' | 'balanced' | 'strict';

export interface MicNoiseFilterPreset {
  id: MicNoiseFilterLevel;
  label: string;
  shortLabel: string;
  description: string;
  minSpeechRms: number;
  speechSnrRatio: number;
  loudAmbientMinRms: number;
  loudAmbientSnrRatio: number;
}

export const MIC_NOISE_FILTER_PRESETS: Record<MicNoiseFilterLevel, MicNoiseFilterPreset> = {
  low: {
    id: 'low',
    label: 'Low',
    shortLabel: 'Low',
    description: 'Quiet room · picks up soft speech',
    minSpeechRms: 0.0045,
    speechSnrRatio: 1.75,
    loudAmbientMinRms: 0.011,
    loudAmbientSnrRatio: 2.25,
  },
  balanced: {
    id: 'balanced',
    label: 'Balanced (Default)',
    shortLabel: 'Balanced',
    description: 'Blocks fan hum, breathing & room static',
    minSpeechRms: 0.0085,
    speechSnrRatio: 2.15,
    loudAmbientMinRms: 0.016,
    loudAmbientSnrRatio: 2.65,
  },
  strict: {
    id: 'strict',
    label: 'Strict (Noisy Room)',
    shortLabel: 'Strict',
    description: 'Heavy fan, TV, or street noise',
    minSpeechRms: 0.0155,
    speechSnrRatio: 2.75,
    loudAmbientMinRms: 0.025,
    loudAmbientSnrRatio: 3.15,
  },
};

const MIC_NOISE_FILTER_STORAGE_KEY = 'jarvis_mic_noise_filter_v1';
type MicNoiseFilterListener = (level: MicNoiseFilterLevel) => void;
const micNoiseFilterListeners = new Set<MicNoiseFilterListener>();
let memoryMicNoiseFilter: MicNoiseFilterLevel | null = null;

export function normalizeMicNoiseFilterLevel(raw: unknown): MicNoiseFilterLevel {
  if (raw === 'low' || raw === 'balanced' || raw === 'strict') {
    return raw;
  }
  return 'balanced';
}

export function getMicNoiseFilterLevel(): MicNoiseFilterLevel {
  if (typeof window !== 'undefined') {
    try {
      const stored = window.localStorage.getItem(MIC_NOISE_FILTER_STORAGE_KEY);
      if (stored === 'low' || stored === 'balanced' || stored === 'strict') {
        memoryMicNoiseFilter = stored;
        return stored;
      }
    } catch {
      // Ignore storage restrictions
    }
  }
  return memoryMicNoiseFilter ?? 'balanced';
}

export function setMicNoiseFilterLevel(level: MicNoiseFilterLevel): MicNoiseFilterLevel {
  const normalized = normalizeMicNoiseFilterLevel(level);
  const prev = getMicNoiseFilterLevel();
  memoryMicNoiseFilter = normalized;

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MIC_NOISE_FILTER_STORAGE_KEY, normalized);
    } catch {
      // Ignore storage quota errors
    }
  }

  if (prev !== normalized) {
    micNoiseFilterListeners.forEach((listener) => {
      try {
        listener(normalized);
      } catch {
        // Isolate subscriber errors
      }
    });
  }
  return normalized;
}

export function subscribeMicNoiseFilterLevel(listener: MicNoiseFilterListener): () => void {
  micNoiseFilterListeners.add(listener);
  return () => {
    micNoiseFilterListeners.delete(listener);
  };
}

export type NoiseGatePhase = 'idle' | 'speech' | 'hangover' | 'zero_tail';

export interface AcousticTelemetry {
  snrDb: number;
  noiseFloorRms: number;
  voiceRms: number;
  isHighNoise: boolean;
  activeSpeech: boolean;
  gatePhase?: NoiseGatePhase;
  echoProtected?: boolean;
}

const DEFAULT_TELEMETRY: AcousticTelemetry = {
  snrDb: 18,
  noiseFloorRms: 0.004,
  voiceRms: 0,
  isHighNoise: false,
  activeSpeech: false,
  gatePhase: 'idle',
  echoProtected: false,
};

/**
 * Anti-aliased decimation downsampler from the hardware sample rate (commonly 44.1kHz or 48kHz)
 * to exact 16kHz. Applies a zero-phase symmetric triangular FIR pre-average over the decimation
 * ratio before linear interpolation so >8kHz noise cannot fold into the 1-4kHz speech band.
 */
export function downsampleFloat32AntiAliased(
  input: Float32Array,
  sourceRate: number,
  targetRate: number
): Float32Array {
  if (sourceRate === targetRate || sourceRate <= 0) {
    return input;
  }
  if (sourceRate < targetRate) {
    const ratio = sourceRate / targetRate;
    const newLength = Math.max(1, Math.floor(input.length / ratio));
    const result = new Float32Array(newLength);
    for (let i = 0; i < newLength; i++) {
      const pos = i * ratio;
      const index = Math.floor(pos);
      const frac = pos - index;
      const s0 = input[index] ?? 0;
      const s1 = input[Math.min(index + 1, input.length - 1)] ?? s0;
      result[i] = s0 + (s1 - s0) * frac;
    }
    return result;
  }

  const ratio = sourceRate / targetRate;
  const newLength = Math.max(1, Math.floor(input.length / ratio));
  const result = new Float32Array(newLength);
  const halfRadius = Math.max(1, Math.floor(ratio * 0.75));
  const len = input.length;

  for (let i = 0; i < newLength; i++) {
    const center = i * ratio;
    const start = Math.max(0, Math.floor(center - halfRadius));
    const end = Math.min(len - 1, Math.ceil(center + halfRadius));

    let weightedSum = 0;
    let weightTotal = 0;
    for (let j = start; j <= end; j++) {
      const dist = Math.abs(j - center);
      const weight = Math.max(0.05, 1 - dist / (halfRadius + 1));
      weightedSum += input[j] * weight;
      weightTotal += weight;
    }
    result[i] =
      weightTotal > 0 ? weightedSum / weightTotal : input[Math.min(len - 1, Math.floor(center))] ?? 0;
  }
  return result;
}

export function encodePcm16ToBase64(float32: Float32Array): string {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

const zeroChunkBase64Cache = new Map<number, string>();

/**
 * Generates a pure digital-zero Int16Array PCM chunk encoded as base64.
 * Cached by sample count for O(1) zero-allocation digital silence clamping.
 */
export function createZeroPcm16Base64(sampleCount: number): string {
  const count = Math.max(1, Math.floor(sampleCount));
  const cached = zeroChunkBase64Cache.get(count);
  if (cached) return cached;

  const bytes = new Uint8Array(count * 2); // guaranteed all 0x00
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  const encoded = btoa(binary);
  if (zeroChunkBase64Cache.size < 16) {
    zeroChunkBase64Cache.set(count, encoded);
  }
  return encoded;
}

function decodeBase64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const alignedLen = binary.length & ~1;
  if (alignedLen === 0) return new Float32Array(0);

  const bytes = new Uint8Array(alignedLen);
  for (let i = 0; i < alignedLen; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 0x8000;
  }
  return float32;
}

function getAudioContextConstructor(): typeof AudioContext {
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  );
}

function createSafeAudioContext(preferredSampleRate: number): AudioContext {
  const AudioCtx = getAudioContextConstructor();
  try {
    return new AudioCtx({ sampleRate: preferredSampleRate });
  } catch {
    return new AudioCtx();
  }
}

async function acquireEnhancedMicStream(): Promise<MediaStream> {
  // Enforce clean 16kHz mono speech capture with EC + NS + AGC and safe progressive fallback
  const enhancedConstraints = {
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      channelCount: 1,
      sampleRate: { ideal: TARGET_INPUT_RATE },
      voiceIsolation: true,
      googEchoCancellation: true,
      googEchoCancellation2: true,
      googNoiseSuppression: true,
      googNoiseSuppression2: true,
      googExperimentalNoiseSuppression: true,
      googAutoGainControl: true,
      googAutoGainControl2: true,
      googHighpassFilter: true,
      googTypingNoiseDetection: true,
    } as MediaTrackConstraints,
    video: false,
  };

  const isHardUserOrHardwareError = (err: unknown): boolean =>
    err instanceof DOMException &&
    (err.name === 'NotAllowedError' ||
      err.name === 'PermissionDeniedError' ||
      err.name === 'NotFoundError' ||
      err.name === 'DevicesNotFoundError');

  try {
    return await navigator.mediaDevices.getUserMedia(enhancedConstraints);
  } catch (err) {
    if (isHardUserOrHardwareError(err)) throw err;

    try {
      return await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
          sampleRate: TARGET_INPUT_RATE,
        },
        video: false,
      });
    } catch (err2) {
      if (isHardUserOrHardwareError(err2)) throw err2;

      return await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
        video: false,
      });
    }
  }
}

// Inline AudioWorklet processor source (loaded via Blob URL so it works reliably in both
// Desktop Chrome/Edge and Capacitor Android WebView without static asset path fragility).
const CAPTURE_WORKLET_PROCESSOR_NAME = 'jarvis-pcm-capture-processor';
const CAPTURE_WORKLET_SOURCE = `
class JarvisPcmCaptureProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const targetChunkSamples =
      (options && options.processorOptions && options.processorOptions.chunkSamples) || 1024;
    this._chunkSamples = Math.max(256, Math.min(8192, targetChunkSamples));
    this._buffer = new Float32Array(this._chunkSamples);
    this._offset = 0;
  }

  process(inputs) {
    const input = inputs && inputs[0];
    if (!input || !input[0]) return true;
    const channel = input[0];
    let readPos = 0;
    while (readPos < channel.length) {
      const copyLen = Math.min(channel.length - readPos, this._chunkSamples - this._offset);
      this._buffer.set(channel.subarray(readPos, readPos + copyLen), this._offset);
      this._offset += copyLen;
      readPos += copyLen;
      if (this._offset >= this._chunkSamples) {
        const out = this._buffer;
        this._buffer = new Float32Array(this._chunkSamples);
        this._offset = 0;
        this.port.postMessage(out, [out.buffer]);
      }
    }
    return true;
  }
}
registerProcessor('${CAPTURE_WORKLET_PROCESSOR_NAME}', JarvisPcmCaptureProcessor);
`;

export interface ProcessedFrameResult {
  output: Float32Array;
  postRms: number;
  rawRms: number;
  gatePhase: NoiseGatePhase;
  /** False during extended idle silence so noisy/redundant packets are paused cleanly. */
  shouldTransmit: boolean;
  /** True during the ~1.2s post-hangover digital silence clamping window for clean Gemini VAD end-of-turn. */
  isZeroSilence: boolean;
}

/**
 * Stateful 10ms sub-frame adaptive RMS noise gate + 520ms hang-time + 1.2s pure digital-zero
 * silence clamping + idle packet pause + 2.2x dynamic speaker-echo protection + soft limiter.
 */
export class AdaptiveVocalDspProcessor {
  private noiseFloorRms = 0.003;
  private musicFloorRms = 0.003;
  private blockMinRms = Number.POSITIVE_INFINITY;
  private blockSubFrameCount = 0;
  private currentAgcGain = 1.0;
  private prevSampleGain = 0;
  private warmupSubFrames = 0;
  private highNoiseHoldUntilMs = 0;

  // 4-state noise gate tracking
  private gatePhase: NoiseGatePhase = 'idle';
  private hangoverRemainingMs = 0;
  private zeroTailRemainingMs = 0;
  private filterLevel: MicNoiseFilterLevel;
  private lastTelemetry: AcousticTelemetry = { ...DEFAULT_TELEMETRY };

  constructor(initialFilterLevel?: MicNoiseFilterLevel) {
    this.filterLevel = initialFilterLevel ?? getMicNoiseFilterLevel();
  }

  setFilterLevel(level: MicNoiseFilterLevel): void {
    this.filterLevel = normalizeMicNoiseFilterLevel(level);
  }

  getFilterLevel(): MicNoiseFilterLevel {
    return this.filterLevel;
  }

  reset(): void {
    this.noiseFloorRms = 0.003;
    this.musicFloorRms = 0.003;
    this.blockMinRms = Number.POSITIVE_INFINITY;
    this.blockSubFrameCount = 0;
    this.currentAgcGain = 1.0;
    this.prevSampleGain = 0;
    this.warmupSubFrames = 0;
    this.highNoiseHoldUntilMs = 0;
    this.gatePhase = 'idle';
    this.hangoverRemainingMs = 0;
    this.zeroTailRemainingMs = 0;
    this.lastTelemetry = { ...DEFAULT_TELEMETRY };
  }

  getTelemetry(): AcousticTelemetry {
    return { ...this.lastTelemetry };
  }

  processFrame(
    input: Float32Array,
    sampleRate: number,
    options?: { echoProtected?: boolean }
  ): ProcessedFrameResult {
    const len = input.length;
    const output = new Float32Array(len);
    if (len === 0 || sampleRate <= 0) {
      return {
        output,
        postRms: 0,
        rawRms: 0,
        gatePhase: this.gatePhase,
        shouldTransmit: false,
        isZeroSilence: true,
      };
    }

    const echoProtected = Boolean(options?.echoProtected);
    const preset = MIC_NOISE_FILTER_PRESETS[this.filterLevel];
    const subFrameSize = Math.max(128, Math.min(len, Math.round(sampleRate * 0.01)));
    let rawSumSq = 0;
    let postSumSq = 0;
    let activeSpeechInFrame = false;
    let frameHasOpenGate = false;
    let frameVoiceRmsPeak = 0;
    let frameMaxSnrRatio = 1.0;
    const nowMs = Date.now();
    const minFloor = 0.00035;

    for (let offset = 0; offset < len; offset += subFrameSize) {
      const end = Math.min(len, offset + subFrameSize);
      const count = end - offset;
      const subFrameMs = (count / sampleRate) * 1000;

      let sumSq = 0;
      for (let i = offset; i < end; i++) {
        const s = input[i];
        sumSq += s * s;
      }
      rawSumSq += sumSq;
      const subRms = Math.sqrt(sumSq / count);

      // Rolling minimum-statistics stationary noise floor estimator (freeze upward drift during echo playback)
      if (!echoProtected) {
        if (this.warmupSubFrames < 14) {
          this.warmupSubFrames += 1;
          if (this.warmupSubFrames === 1) {
            this.noiseFloorRms = Math.max(minFloor, Math.min(0.14, subRms));
            this.musicFloorRms = this.noiseFloorRms;
          } else if (subRms < this.noiseFloorRms) {
            this.noiseFloorRms = this.noiseFloorRms * 0.55 + Math.max(minFloor, subRms) * 0.45;
          } else if (subRms < this.noiseFloorRms * 1.55) {
            this.noiseFloorRms = this.noiseFloorRms * 0.9 + subRms * 0.1;
          }
        } else if (subRms < this.noiseFloorRms) {
          this.noiseFloorRms = Math.max(minFloor, this.noiseFloorRms * 0.88 + subRms * 0.12);
        } else if (subRms < this.noiseFloorRms * 1.65) {
          this.noiseFloorRms = Math.min(0.22, this.noiseFloorRms * 0.994 + subRms * 0.006);
        }
      }

      // 500ms valley-floor ambient/fan/music detector
      if (subRms < this.blockMinRms) {
        this.blockMinRms = subRms;
      }
      this.blockSubFrameCount += 1;
      if (this.blockSubFrameCount >= 50) {
        const blockFloor = Number.isFinite(this.blockMinRms) ? this.blockMinRms : this.noiseFloorRms;
        if (!echoProtected) {
          if (blockFloor >= 0.01) {
            this.musicFloorRms = Math.min(
              0.26,
              Math.max(this.musicFloorRms * 0.55 + blockFloor * 0.45, blockFloor * 0.92)
            );
          } else {
            this.musicFloorRms = Math.max(minFloor, this.musicFloorRms * 0.78 + blockFloor * 0.22);
          }
        }
        this.blockMinRms = Number.POSITIVE_INFINITY;
        this.blockSubFrameCount = 0;
      }

      const effectiveFloor = Math.max(this.noiseFloorRms, this.musicFloorRms * 0.82);
      const snrRatio = subRms / Math.max(minFloor, effectiveFloor);
      if (snrRatio > frameMaxSnrRatio) frameMaxSnrRatio = snrRatio;

      const isLoudAmbient = effectiveFloor >= 0.016;
      const baseMinSpeechRms = isLoudAmbient ? preset.loudAmbientMinRms : preset.minSpeechRms;
      const baseTriggerRatio = isLoudAmbient ? preset.loudAmbientSnrRatio : preset.speechSnrRatio;

      // Dynamic 2.2x speaker-bleed / echo protection while JARVIS is speaking out loud
      const echoMultiplier = echoProtected ? SPEAKER_ECHO_GATE_MULTIPLIER : 1.0;
      const effectiveMinSpeechRms = baseMinSpeechRms * echoMultiplier;
      const effectiveTriggerRatio = echoProtected
        ? Math.max(baseTriggerRatio * 1.15, 2.35)
        : baseTriggerRatio;

      // Slightly easier sustain threshold once speech is already open so soft syllables stay intact
      const isCurrentlyOpen = this.gatePhase === 'speech' || this.gatePhase === 'hangover';
      const openRmsThreshold = isCurrentlyOpen
        ? effectiveMinSpeechRms * 0.82
        : effectiveMinSpeechRms;
      const openSnrThreshold = isCurrentlyOpen
        ? Math.max(1.45, effectiveTriggerRatio * 0.82)
        : effectiveTriggerRatio;

      const isSpeechDetected = subRms >= openRmsThreshold && snrRatio >= openSnrThreshold;

      if (isSpeechDetected) {
        this.gatePhase = 'speech';
        this.hangoverRemainingMs = HANGOVER_MS;
        this.zeroTailRemainingMs = ZERO_CLAMP_TAIL_MS;
        activeSpeechInFrame = true;
        frameHasOpenGate = true;
        if (subRms > frameVoiceRmsPeak) frameVoiceRmsPeak = subRms;
      } else if (this.gatePhase === 'speech' || this.gatePhase === 'hangover') {
        this.hangoverRemainingMs = Math.max(0, this.hangoverRemainingMs - subFrameMs);
        if (this.hangoverRemainingMs > 0) {
          this.gatePhase = 'hangover';
          frameHasOpenGate = true;
        } else {
          // Hang-time expired: switch cleanly into 1.2s pure digital-zero clamping
          this.gatePhase = 'zero_tail';
          this.zeroTailRemainingMs = ZERO_CLAMP_TAIL_MS;
          this.prevSampleGain = 0;
        }
      } else if (this.gatePhase === 'zero_tail') {
        this.zeroTailRemainingMs = Math.max(0, this.zeroTailRemainingMs - subFrameMs);
        if (this.zeroTailRemainingMs <= 0) {
          this.gatePhase = 'idle';
        }
      }

      if (this.gatePhase === 'speech' || this.gatePhase === 'hangover') {
        // Adaptive vocal AGC (bounded safely so room noise during hangover is never boosted)
        if (isSpeechDetected) {
          const targetVocalRms = 0.17;
          const maxSafeGain = isLoudAmbient
            ? Math.min(2.4, Math.max(1.0, 0.14 / effectiveFloor))
            : effectiveFloor >= 0.008
              ? Math.min(5.0, Math.max(1.5, 0.2 / effectiveFloor))
              : 7.5;
          const desiredGain = Math.max(1.0, Math.min(maxSafeGain, targetVocalRms / Math.max(0.001, subRms)));
          const agcAlpha = desiredGain < this.currentAgcGain ? 0.35 : 0.18;
          this.currentAgcGain += (desiredGain - this.currentAgcGain) * agcAlpha;
        } else {
          // Gently relax gain during hangover fade-out to avoid trailing floor swell
          const hangoverFactor = Math.max(0.25, this.hangoverRemainingMs / HANGOVER_MS);
          const cappedTarget = Math.min(this.currentAgcGain, 1.0 + 1.5 * hangoverFactor);
          this.currentAgcGain += (cappedTarget - this.currentAgcGain) * 0.15;
        }

        const hangoverEnvelope =
          this.gatePhase === 'hangover' && this.hangoverRemainingMs < 60
            ? Math.max(0, this.hangoverRemainingMs / 60)
            : 1.0;

        const targetSampleGain = this.currentAgcGain * hangoverEnvelope;
        const gainStep = (targetSampleGain - this.prevSampleGain) / count;
        let sampleGain = this.prevSampleGain;

        for (let i = offset; i < end; i++) {
          sampleGain += gainStep;
          let sample = input[i] * sampleGain;
          const abs = Math.abs(sample);
          if (abs > 0.78) {
            const excess = abs - 0.78;
            const limited = 0.78 + (0.14 * excess) / (0.14 + excess);
            sample = sample < 0 ? -limited : limited;
          }
          output[i] = sample;
          postSumSq += sample * sample;
        }
        this.prevSampleGain = targetSampleGain;
      } else {
        // Pure digital silence clamping: zero out every sample so static never leaks into Gemini Live
        this.currentAgcGain += (1.0 - this.currentAgcGain) * 0.08;
        this.prevSampleGain = 0;
        for (let i = offset; i < end; i++) {
          output[i] = 0;
        }
      }
    }

    const rawRms = Math.sqrt(rawSumSq / len);
    const postRms = Math.sqrt(postSumSq / len);
    const effectiveFloor = Math.max(this.noiseFloorRms, this.musicFloorRms * 0.82);
    const snrDb = 20 * Math.log10(Math.max(1, frameMaxSnrRatio));
    const heavyAmbient = effectiveFloor >= 0.018;
    const poorSpeechSnr = activeSpeechInFrame && snrDb < 9.5 && effectiveFloor >= 0.01;

    if (heavyAmbient || poorSpeechSnr) {
      this.highNoiseHoldUntilMs = nowMs + 3500;
    }

    const isZeroSilence = !frameHasOpenGate;
    // Transmit during active speech, hang-time, and the ~1.2s pure digital-zero VAD tail;
    // pause redundant packets during extended idle silence.
    const shouldTransmit = frameHasOpenGate || this.gatePhase === 'zero_tail';

    this.lastTelemetry = {
      snrDb: Number(snrDb.toFixed(1)),
      noiseFloorRms: Number(effectiveFloor.toFixed(4)),
      voiceRms: Number(frameVoiceRmsPeak.toFixed(4)),
      isHighNoise: heavyAmbient || poorSpeechSnr || nowMs < this.highNoiseHoldUntilMs,
      activeSpeech: activeSpeechInFrame || frameHasOpenGate,
      gatePhase: this.gatePhase,
      echoProtected,
    };

    return {
      output,
      postRms,
      rawRms,
      gatePhase: this.gatePhase,
      shouldTransmit,
      isZeroSilence,
    };
  }
}

export class LiveAudioEngine {
  private inputCtx: AudioContext | null = null;
  private outputCtx: AudioContext | null = null;
  private micStream: MediaStream | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private highpassNode: BiquadFilterNode | null = null;
  private mudCutNode: BiquadFilterNode | null = null;
  private presenceBoostNode: BiquadFilterNode | null = null;
  private lowpassNode: BiquadFilterNode | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private processorNode: ScriptProcessorNode | null = null;
  private silentGainNode: GainNode | null = null;
  private keepAliveTimer: number | null = null;
  private activeSources = new Set<AudioBufferSourceNode>();
  private nextStartTime = 0;
  private lastOutputEndedAtMs = 0;
  private muted = false;
  private micSuspended = false;
  private micGeneration = 0;
  private disposed = false;
  private dspProcessor = new AdaptiveVocalDspProcessor();
  private unsubscribeFilterLevel: (() => void) | null = null;
  private preRollRawFrame: Float32Array | null = null;
  private preRollSampleRate = TARGET_INPUT_RATE;
  private wasGateOpenLastFrame = false;
  private savedOnAudioChunk: ((base64Pcm16k: string) => void) | null = null;
  private savedOnInputLevel: ((level: number) => void) | undefined;
  private savedOnAcousticState: ((telemetry: AcousticTelemetry) => void) | undefined;

  constructor() {
    this.dspProcessor.setFilterLevel(getMicNoiseFilterLevel());
    this.unsubscribeFilterLevel = subscribeMicNoiseFilterLevel((level) => {
      this.dspProcessor.setFilterLevel(level);
    });
  }

  private attachAutoResume(ctx: AudioContext): void {
    ctx.onstatechange = () => {
      if (this.disposed) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    };
  }

  private startBackgroundWatchdog(): void {
    if (this.keepAliveTimer !== null || typeof window === 'undefined') return;
    this.keepAliveTimer = window.setInterval(() => {
      if (this.disposed) return;
      if (!this.micSuspended && this.inputCtx && this.inputCtx.state === 'suspended') {
        this.inputCtx.resume().catch(() => {});
      }
      if (this.outputCtx && this.outputCtx.state === 'suspended') {
        this.outputCtx.resume().catch(() => {});
      }
    }, 1500);
  }

  /**
   * Returns true while JARVIS is actively playing output audio OR within the brief
   * room-reverb decay tail right after audio stops, engaging the 2.2x echo-protection gate.
   */
  isEchoProtectionActive(): boolean {
    if (this.activeSources.size > 0) return true;
    return this.lastOutputEndedAtMs > 0 && Date.now() - this.lastOutputEndedAtMs < SPEAKER_ECHO_TAIL_MS;
  }

  ensureOutputContext(): AudioContext | null {
    if (this.disposed) return null;
    if (!this.outputCtx) {
      this.outputCtx = createSafeAudioContext(OUTPUT_SAMPLE_RATE);
      this.attachAutoResume(this.outputCtx);
    }
    if (this.outputCtx.state === 'suspended') {
      this.outputCtx.resume().catch(() => {});
    }
    return this.outputCtx;
  }

  isAudioSuspended(): boolean {
    if (this.disposed) return false;
    const outSuspended = this.outputCtx ? this.outputCtx.state === 'suspended' : false;
    const inSuspended =
      !this.micSuspended && this.inputCtx ? this.inputCtx.state === 'suspended' : false;
    return outSuspended || inSuspended;
  }

  async unlockAudio(): Promise<boolean> {
    if (this.disposed) return false;
    try {
      const out = this.ensureOutputContext();
      if (out && out.state === 'suspended') {
        await out.resume();
      }
      if (!this.micSuspended && this.inputCtx && this.inputCtx.state === 'suspended') {
        await this.inputCtx.resume();
      }
      return !this.isAudioSuspended();
    } catch {
      return false;
    }
  }

  getAcousticTelemetry(): AcousticTelemetry {
    return this.dspProcessor.getTelemetry();
  }

  private teardownMicPipelineOnly(): void {
    const nodes: Array<{ disconnect: () => void } | null> = [
      this.workletNode,
      this.processorNode,
      this.lowpassNode,
      this.presenceBoostNode,
      this.mudCutNode,
      this.highpassNode,
      this.sourceNode,
      this.silentGainNode,
    ];
    if (this.workletNode) {
      this.workletNode.port.onmessage = null;
    }
    if (this.processorNode) {
      this.processorNode.onaudioprocess = null;
    }
    for (const node of nodes) {
      try {
        node?.disconnect();
      } catch {
        // ignore
      }
    }

    this.workletNode = null;
    this.processorNode = null;
    this.lowpassNode = null;
    this.presenceBoostNode = null;
    this.mudCutNode = null;
    this.highpassNode = null;
    this.sourceNode = null;
    this.silentGainNode = null;
    this.preRollRawFrame = null;
    this.wasGateOpenLastFrame = false;

    this.micStream?.getTracks().forEach((t) => {
      try {
        t.stop();
      } catch {
        // ignore
      }
    });
    this.micStream = null;

    if (this.inputCtx) {
      this.inputCtx.onstatechange = null;
      if (this.inputCtx.state !== 'closed') {
        this.inputCtx.close().catch(() => {});
      }
      this.inputCtx = null;
    }
  }

  suspendMicCapture(): void {
    if (this.disposed) return;
    this.micGeneration += 1;
    this.micSuspended = true;
    this.teardownMicPipelineOnly();
    this.dspProcessor.reset();
    this.savedOnInputLevel?.(0);
  }

  hasMicCallback(): boolean {
    return Boolean(this.savedOnAudioChunk);
  }

  startExternalNativeMic(
    onAudioChunk: (base64Pcm16k: string) => void,
    onInputLevel?: (level: number) => void,
    onAcousticState?: (telemetry: AcousticTelemetry) => void
  ): void {
    if (this.disposed) return;
    this.savedOnAudioChunk = onAudioChunk;
    this.savedOnInputLevel = onInputLevel;
    this.savedOnAcousticState = onAcousticState;
    this.micSuspended = false;
    this.micGeneration += 1;
    this.teardownMicPipelineOnly();
    this.dspProcessor.reset();
    this.ensureOutputContext();
    this.startBackgroundWatchdog();
  }

  ingestExternalPcm16Chunk(
    base64Pcm16k: string,
    precomputedRms?: number,
    activeSpeech?: boolean
  ): void {
    if (this.disposed || this.micSuspended || !this.savedOnAudioChunk) return;
    if (this.muted) {
      this.savedOnInputLevel?.(0);
      return;
    }

    const echoProtected = this.isEchoProtectionActive();

    if (typeof precomputedRms === 'number') {
      const postRms = Math.max(0, precomputedRms);
      const preset = MIC_NOISE_FILTER_PRESETS[this.dspProcessor.getFilterLevel()];
      const effectiveMin = echoProtected
        ? preset.minSpeechRms * SPEAKER_ECHO_GATE_MULTIPLIER
        : preset.minSpeechRms;

      // Reject speaker-bleed leak from native chunks when JARVIS is speaking out loud
      if (echoProtected && postRms > 0 && postRms < effectiveMin) {
        this.savedOnInputLevel?.(0);
        return;
      }

      const isSpeech = activeSpeech ?? postRms >= effectiveMin;
      if (this.savedOnInputLevel) {
        const displayLevel = isSpeech ? Math.min(1, postRms * 3.8) : 0;
        this.savedOnInputLevel(displayLevel);
      }
      this.savedOnAudioChunk(base64Pcm16k);
      return;
    }

    const rawFloat32 = decodeBase64Pcm16ToFloat32(base64Pcm16k);
    if (rawFloat32.length === 0) return;

    const processed = this.dspProcessor.processFrame(rawFloat32, TARGET_INPUT_RATE, {
      echoProtected,
    });
    const telemetry = this.dspProcessor.getTelemetry();

    if (this.savedOnInputLevel) {
      const displayLevel = telemetry.activeSpeech ? Math.min(1, processed.postRms * 3.8) : 0;
      this.savedOnInputLevel(displayLevel);
    }

    this.savedOnAcousticState?.(telemetry);

    if (!processed.shouldTransmit) return;
    if (processed.isZeroSilence) {
      this.savedOnAudioChunk(createZeroPcm16Base64(processed.output.length));
      return;
    }
    this.savedOnAudioChunk(encodePcm16ToBase64(processed.output));
  }

  async resumeMicCapture(): Promise<void> {
    if (this.disposed || !this.micSuspended || !this.savedOnAudioChunk) return;
    this.micSuspended = false;
    await this.startMic(
      this.savedOnAudioChunk,
      this.savedOnInputLevel,
      this.savedOnAcousticState
    );
  }

  private handleCapturedRawFrame(
    rawInput: Float32Array,
    actualRate: number,
    myGen: number,
    onAudioChunk: (base64Pcm16k: string) => void,
    onInputLevel?: (level: number) => void,
    onAcousticState?: (telemetry: AcousticTelemetry) => void
  ): void {
    if (this.disposed || this.micSuspended || myGen !== this.micGeneration) return;

    if (this.muted) {
      this.preRollRawFrame = null;
      this.wasGateOpenLastFrame = false;
      onInputLevel?.(0);
      return;
    }

    const echoProtected = this.isEchoProtectionActive();
    const processed = this.dspProcessor.processFrame(rawInput, actualRate, { echoProtected });
    const telemetry = this.dspProcessor.getTelemetry();

    if (onInputLevel) {
      const displayLevel = telemetry.activeSpeech ? Math.min(1, processed.postRms * 3.8) : 0;
      onInputLevel(displayLevel);
    }

    onAcousticState?.(telemetry);

    const isGateOpenNow = processed.gatePhase === 'speech' || processed.gatePhase === 'hangover';

    // When transitioning from idle/zero_tail -> speech, flush the buffered ~64ms pre-roll frame
    // so initial plosives ("K", "P", "T", "H") are never clipped!
    if (
      isGateOpenNow &&
      !this.wasGateOpenLastFrame &&
      !echoProtected &&
      this.preRollRawFrame &&
      this.preRollRawFrame.length > 0
    ) {
      const preRoll16k =
        this.preRollSampleRate === TARGET_INPUT_RATE
          ? this.preRollRawFrame
          : downsampleFloat32AntiAliased(
              this.preRollRawFrame,
              this.preRollSampleRate,
              TARGET_INPUT_RATE
            );
      onAudioChunk(encodePcm16ToBase64(preRoll16k));
      this.preRollRawFrame = null;
    }

    this.wasGateOpenLastFrame = isGateOpenNow;

    if (!isGateOpenNow && !echoProtected) {
      // Keep a clean copy of the latest short frame as pre-roll for the next speech onset
      this.preRollRawFrame = new Float32Array(rawInput);
      this.preRollSampleRate = actualRate;
    } else if (echoProtected) {
      this.preRollRawFrame = null;
    }

    if (!processed.shouldTransmit) {
      return;
    }

    const expected16kSamples =
      actualRate === TARGET_INPUT_RATE
        ? processed.output.length
        : Math.max(1, Math.floor(processed.output.length / (actualRate / TARGET_INPUT_RATE)));

    if (processed.isZeroSilence) {
      // Send pure digital zeros (Int16Array filled with 0) for ~1.2s so Gemini server VAD ends turn cleanly
      onAudioChunk(createZeroPcm16Base64(expected16kSamples));
      return;
    }

    const pcm16k =
      actualRate === TARGET_INPUT_RATE
        ? processed.output
        : downsampleFloat32AntiAliased(processed.output, actualRate, TARGET_INPUT_RATE);

    onAudioChunk(encodePcm16ToBase64(pcm16k));
  }

  async startMic(
    onAudioChunk: (base64Pcm16k: string) => void,
    onInputLevel?: (level: number) => void,
    onAcousticState?: (telemetry: AcousticTelemetry) => void
  ): Promise<void> {
    if (this.disposed) return;

    this.savedOnAudioChunk = onAudioChunk;
    this.savedOnInputLevel = onInputLevel;
    this.savedOnAcousticState = onAcousticState;
    this.micSuspended = false;
    const myGen = ++this.micGeneration;

    this.teardownMicPipelineOnly();
    this.dspProcessor.reset();
    this.ensureOutputContext();

    const stream = await acquireEnhancedMicStream();

    if (this.disposed || this.micSuspended || myGen !== this.micGeneration) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }

    this.micStream = stream;
    this.inputCtx = createSafeAudioContext(TARGET_INPUT_RATE);
    this.attachAutoResume(this.inputCtx);
    this.startBackgroundWatchdog();
    if (this.inputCtx.state === 'suspended') {
      await Promise.race([
        this.inputCtx.resume().catch(() => {}),
        new Promise((resolve) => window.setTimeout(resolve, 260)),
      ]);
    }

    if (
      this.disposed ||
      this.micSuspended ||
      myGen !== this.micGeneration ||
      !this.inputCtx ||
      !this.micStream
    ) {
      this.teardownMicPipelineOnly();
      return;
    }

    const actualRate = this.inputCtx.sampleRate || TARGET_INPUT_RATE;
    const workletChunkSamples = actualRate > 24000 ? 3072 : 1024; // ~64ms low-latency frames
    const scriptBufferSize = actualRate > 24000 ? 4096 : 2048;

    this.sourceNode = this.inputCtx.createMediaStreamSource(this.micStream);

    // Stage 1: 95Hz sub-vocal highpass cuts AC hum, ceiling fan rumble, and speaker sub-bass thump
    this.highpassNode = this.inputCtx.createBiquadFilter();
    this.highpassNode.type = 'highpass';
    this.highpassNode.frequency.value = 95;
    this.highpassNode.Q.value = 0.707;

    // Stage 2: 200Hz mud notch trims boomy room resonance & speaker chest thump
    this.mudCutNode = this.inputCtx.createBiquadFilter();
    this.mudCutNode.type = 'peaking';
    this.mudCutNode.frequency.value = 200;
    this.mudCutNode.Q.value = 1.0;
    this.mudCutNode.gain.value = -4.5;

    // Stage 3: 2.6kHz consonant/formant presence shelf lifts speech intelligibility
    this.presenceBoostNode = this.inputCtx.createBiquadFilter();
    this.presenceBoostNode.type = 'peaking';
    this.presenceBoostNode.frequency.value = 2600;
    this.presenceBoostNode.Q.value = 0.85;
    this.presenceBoostNode.gain.value = 5.0;

    // Stage 4: 7.4kHz lowpass strips ultrasonic hiss and protects 16kHz Nyquist against aliasing
    this.lowpassNode = this.inputCtx.createBiquadFilter();
    this.lowpassNode.type = 'lowpass';
    this.lowpassNode.frequency.value = Math.min(7400, actualRate * 0.45);
    this.lowpassNode.Q.value = 0.707;

    this.silentGainNode = this.inputCtx.createGain();
    this.silentGainNode.gain.value = 0;

    this.sourceNode.connect(this.highpassNode);
    this.highpassNode.connect(this.mudCutNode);
    this.mudCutNode.connect(this.presenceBoostNode);
    this.presenceBoostNode.connect(this.lowpassNode);

    // Prefer modern AudioWorklet capture; fall back seamlessly to ScriptProcessorNode if unavailable
    let workletAttached = false;
    if (
      typeof AudioWorkletNode !== 'undefined' &&
      this.inputCtx.audioWorklet &&
      typeof Blob !== 'undefined' &&
      typeof URL !== 'undefined'
    ) {
      let workletUrl: string | null = null;
      try {
        const blob = new Blob([CAPTURE_WORKLET_SOURCE], { type: 'application/javascript' });
        workletUrl = URL.createObjectURL(blob);
        await this.inputCtx.audioWorklet.addModule(workletUrl);

        if (
          this.disposed ||
          this.micSuspended ||
          myGen !== this.micGeneration ||
          !this.inputCtx ||
          !this.lowpassNode ||
          !this.silentGainNode
        ) {
          return;
        }

        const node = new AudioWorkletNode(this.inputCtx, CAPTURE_WORKLET_PROCESSOR_NAME, {
          numberOfInputs: 1,
          numberOfOutputs: 1,
          channelCount: 1,
          processorOptions: { chunkSamples: workletChunkSamples },
        });
        node.port.onmessage = (event: MessageEvent<Float32Array>) => {
          const chunk = event.data;
          if (!(chunk instanceof Float32Array)) return;
          this.handleCapturedRawFrame(
            chunk,
            actualRate,
            myGen,
            onAudioChunk,
            onInputLevel,
            onAcousticState
          );
        };
        this.workletNode = node;
        this.lowpassNode.connect(node);
        node.connect(this.silentGainNode);
        this.silentGainNode.connect(this.inputCtx.destination);
        workletAttached = true;
      } catch {
        workletAttached = false;
      } finally {
        if (workletUrl) {
          try {
            URL.revokeObjectURL(workletUrl);
          } catch {
            // ignore
          }
        }
      }
    }

    if (!workletAttached && this.inputCtx && this.lowpassNode && this.silentGainNode) {
      this.processorNode = this.inputCtx.createScriptProcessor(scriptBufferSize, 1, 1);
      this.processorNode.onaudioprocess = (event) => {
        const rawInput = event.inputBuffer.getChannelData(0);
        this.handleCapturedRawFrame(
          rawInput,
          actualRate,
          myGen,
          onAudioChunk,
          onInputLevel,
          onAcousticState
        );
      };
      this.lowpassNode.connect(this.processorNode);
      this.processorNode.connect(this.silentGainNode);
      this.silentGainNode.connect(this.inputCtx.destination);
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  enqueueOutputChunk(base64Pcm24k: string, onOutputLevel?: (level: number) => void): void {
    if (this.disposed) return;
    const ctx = this.ensureOutputContext();
    if (!ctx) return;

    const samples = decodeBase64Pcm16ToFloat32(base64Pcm24k);
    if (samples.length === 0) return;

    if (onOutputLevel) {
      let sumSq = 0;
      const step = 8;
      for (let i = 0; i < samples.length; i += step) {
        sumSq += samples[i] * samples[i];
      }
      const rms = Math.sqrt(sumSq / Math.max(1, samples.length / step));
      onOutputLevel(Math.min(1, rms * 3.8));
    }

    const audioBuffer = ctx.createBuffer(1, samples.length, OUTPUT_SAMPLE_RATE);
    audioBuffer.getChannelData(0).set(samples);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    const startAt = Math.max(now + 0.015, this.nextStartTime);
    this.nextStartTime = startAt + audioBuffer.duration;

    this.activeSources.add(source);
    source.onended = () => {
      this.activeSources.delete(source);
      if (this.activeSources.size === 0) {
        this.lastOutputEndedAtMs = Date.now();
        if (!this.disposed) {
          onOutputLevel?.(0);
        }
      }
    };

    source.start(startAt);
  }

  interrupt(): void {
    for (const source of this.activeSources) {
      try {
        source.stop();
      } catch {
        // already stopped
      }
    }
    this.activeSources.clear();
    // Clear reverb tail immediately on deliberate barge-in so user's follow-up words pass freely
    this.lastOutputEndedAtMs = 0;
    if (this.outputCtx) {
      this.nextStartTime = this.outputCtx.currentTime;
    } else {
      this.nextStartTime = 0;
    }
  }

  hasActiveOutput(): boolean {
    return this.activeSources.size > 0;
  }

  dispose(): void {
    this.disposed = true;
    this.micGeneration += 1;
    this.savedOnAudioChunk = null;
    this.savedOnInputLevel = undefined;
    this.savedOnAcousticState = undefined;
    if (this.unsubscribeFilterLevel) {
      this.unsubscribeFilterLevel();
      this.unsubscribeFilterLevel = null;
    }
    if (this.keepAliveTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.keepAliveTimer);
      this.keepAliveTimer = null;
    }
    this.interrupt();
    this.teardownMicPipelineOnly();

    if (this.outputCtx) {
      this.outputCtx.onstatechange = null;
      if (this.outputCtx.state !== 'closed') {
        this.outputCtx.close().catch(() => {});
      }
    }
    this.outputCtx = null;
  }
}
