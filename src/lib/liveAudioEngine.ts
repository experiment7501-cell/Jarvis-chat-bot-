// Production-grade 6-stage adaptive vocal DSP + 16kHz resampled PCM input + 24kHz gapless PCM output engine

const TARGET_INPUT_RATE = 16000;
const OUTPUT_SAMPLE_RATE = 24000;

export interface AcousticTelemetry {
  snrDb: number;
  noiseFloorRms: number;
  voiceRms: number;
  isHighNoise: boolean;
  activeSpeech: boolean;
}

const DEFAULT_TELEMETRY: AcousticTelemetry = {
  snrDb: 18,
  noiseFloorRms: 0.004,
  voiceRms: 0,
  isHighNoise: false,
  activeSpeech: false,
};

/**
 * Anti-aliased decimation downsampler from the hardware sample rate (commonly 44.1kHz or 48kHz)
 * to exact 16kHz. Applies a zero-phase symmetric triangular FIR pre-average over the decimation
 * ratio before linear interpolation so >8kHz noise cannot fold into the 1-4kHz speech band.
 */
function downsampleFloat32AntiAliased(
  input: Float32Array,
  sourceRate: number,
  targetRate: number
): Float32Array {
  if (sourceRate === targetRate || sourceRate <= 0) {
    return input;
  }
  if (sourceRate < targetRate) {
    // Upsample fallback if hardware ever reports < 16kHz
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
    result[i] = weightTotal > 0 ? weightedSum / weightTotal : input[Math.min(len - 1, Math.floor(center))] ?? 0;
  }
  return result;
}

function encodePcm16ToBase64(float32: Float32Array): string {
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

function decodeBase64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  // Ensure even byte length so Int16Array never throws a RangeError on malformed chunks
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
  // Progressive Chromium/Android WebView/W3C voice isolation constraints with clean fallback
  const enhancedConstraints = {
    audio: {
      echoCancellation: { ideal: true },
      noiseSuppression: { ideal: true },
      autoGainControl: { ideal: true },
      channelCount: { ideal: 1 },
      sampleRate: { ideal: 48000 },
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

  try {
    return await navigator.mediaDevices.getUserMedia(enhancedConstraints);
  } catch (err) {
    // Propagate explicit permission denials or missing hardware directly
    if (
      err instanceof DOMException &&
      (err.name === 'NotAllowedError' ||
        err.name === 'PermissionDeniedError' ||
        err.name === 'NotFoundError' ||
        err.name === 'DevicesNotFoundError')
    ) {
      throw err;
    }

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

/**
 * Stateful 10ms sub-frame adaptive noise gate / soft spectral expander + far-field AGC + soft limiter.
 */
export class AdaptiveVocalDspProcessor {
  private noiseFloorRms = 0.0025;
  private musicFloorRms = 0.0025;
  private blockMinRms = Number.POSITIVE_INFINITY;
  private blockSubFrameCount = 0;
  private currentGate = 0.25;
  private currentAgcGain = 1.0;
  private prevSampleGain = 0.25;
  private hangoverSubFrames = 0;
  private warmupSubFrames = 0;
  private highNoiseHoldUntilMs = 0;
  private lastTelemetry: AcousticTelemetry = { ...DEFAULT_TELEMETRY };

  reset(): void {
    this.noiseFloorRms = 0.0025;
    this.musicFloorRms = 0.0025;
    this.blockMinRms = Number.POSITIVE_INFINITY;
    this.blockSubFrameCount = 0;
    this.currentGate = 0.25;
    this.currentAgcGain = 1.0;
    this.prevSampleGain = 0.25;
    this.hangoverSubFrames = 0;
    this.warmupSubFrames = 0;
    this.highNoiseHoldUntilMs = 0;
    this.lastTelemetry = { ...DEFAULT_TELEMETRY };
  }

  getTelemetry(): AcousticTelemetry {
    return { ...this.lastTelemetry };
  }

  processFrame(input: Float32Array, sampleRate: number): { output: Float32Array; postRms: number } {
    const len = input.length;
    const output = new Float32Array(len);
    if (len === 0) {
      return { output, postRms: 0 };
    }

    // Process in ~10ms sub-frames so rapid consonant onsets open the gate cleanly without clicks
    const subFrameSize = Math.max(128, Math.min(len, Math.round(sampleRate * 0.01)));
    let postSumSq = 0;
    let activeSpeechInFrame = false;
    let frameVoiceRmsPeak = 0;
    let frameMaxSnrRatio = 1.0;
    const nowMs = Date.now();
    const minFloor = 0.00025;

    for (let offset = 0; offset < len; offset += subFrameSize) {
      const end = Math.min(len, offset + subFrameSize);
      const count = end - offset;

      let sumSq = 0;
      for (let i = offset; i < end; i++) {
        const s = input[i];
        sumSq += s * s;
      }
      const subRms = Math.sqrt(sumSq / count);

      // Rolling minimum-statistics stationary noise floor estimator
      if (this.warmupSubFrames < 14) {
        this.warmupSubFrames += 1;
        if (this.warmupSubFrames === 1) {
          this.noiseFloorRms = Math.max(minFloor, Math.min(0.16, subRms));
          this.musicFloorRms = this.noiseFloorRms;
        } else if (subRms < this.noiseFloorRms) {
          this.noiseFloorRms = this.noiseFloorRms * 0.55 + Math.max(minFloor, subRms) * 0.45;
        } else if (subRms < this.noiseFloorRms * 1.6) {
          this.noiseFloorRms = this.noiseFloorRms * 0.90 + subRms * 0.10;
        }
      } else if (subRms < this.noiseFloorRms) {
        this.noiseFloorRms = Math.max(minFloor, this.noiseFloorRms * 0.88 + subRms * 0.12);
      } else if (subRms < this.noiseFloorRms * 1.75) {
        this.noiseFloorRms = Math.min(0.25, this.noiseFloorRms * 0.994 + subRms * 0.006);
      }

      // 500ms valley-floor music/ambient detector:
      // Human speech has inter-syllable/consonant dips where subRms drops low inside 500ms,
      // whereas loud YouTube songs & steady noise keep the 500ms minimum elevated.
      if (subRms < this.blockMinRms) {
        this.blockMinRms = subRms;
      }
      this.blockSubFrameCount += 1;
      if (this.blockSubFrameCount >= 50) {
        const blockFloor = Number.isFinite(this.blockMinRms) ? this.blockMinRms : this.noiseFloorRms;
        if (blockFloor >= 0.009) {
          // Sustained music/ambient floor detected: lock upward promptly
          this.musicFloorRms = Math.min(0.28, Math.max(this.musicFloorRms * 0.55 + blockFloor * 0.45, blockFloor * 0.92));
        } else {
          // Quiet valleys occurred during this 500ms window: decay music floor smoothly (~2-3s)
          this.musicFloorRms = Math.max(minFloor, this.musicFloorRms * 0.78 + blockFloor * 0.22);
        }
        this.blockMinRms = Number.POSITIVE_INFINITY;
        this.blockSubFrameCount = 0;
      }

      const effectiveFloor = Math.max(this.noiseFloorRms, this.musicFloorRms * 0.80);
      const snrRatio = subRms / Math.max(minFloor, effectiveFloor);
      if (snrRatio > frameMaxSnrRatio) frameMaxSnrRatio = snrRatio;

      // Dual-regime voice onset detection:
      // - Quiet/normal room: very sensitive to quiet far-field speech (1.55x SNR, down to 0.00045 RMS)
      // - Loud music/ambient: strict threshold (2.35x SNR, >= 0.0028 RMS) so song beats/lyrics stay gated
      const isLoudAmbient = effectiveFloor >= 0.016;
      const speechTriggerRatio = isLoudAmbient ? 2.35 : effectiveFloor >= 0.009 ? 1.85 : 1.55;
      const minSpeechRms = isLoudAmbient ? 0.0028 : 0.00045;
      const isSpeechActive = snrRatio >= speechTriggerRatio && subRms >= minSpeechRms;

      if (isSpeechActive) {
        this.hangoverSubFrames = isLoudAmbient ? 18 : 28; // ~280ms hangover preserves soft far-field tails
        activeSpeechInFrame = true;
        if (subRms > frameVoiceRmsPeak) frameVoiceRmsPeak = subRms;
      } else if (this.hangoverSubFrames > 0) {
        this.hangoverSubFrames -= 1;
        activeSpeechInFrame = true;
      }

      // Soft downward expander (stronger suppression against music beds, gentle in quiet rooms)
      let targetGate: number;
      if (isSpeechActive || this.hangoverSubFrames > 0) {
        targetGate = 1.0;
      } else {
        const floorGain = isLoudAmbient ? 0.03 : 0.11;
        const normalizedExcess = Math.max(0, Math.min(1, (snrRatio - 1.02) / (speechTriggerRatio - 1.02)));
        targetGate = floorGain + (1 - floorGain) * normalizedExcess * normalizedExcess;
      }

      const gateAlpha = targetGate > this.currentGate ? 0.74 : 0.18;
      this.currentGate += (targetGate - this.currentGate) * gateAlpha;

      // Far-field Adaptive AGC:
      // Boosts distant/soft voices cleanly up to 11.5x (+21.2dB) in quiet rooms,
      // while strictly capping gain in loud music (<= 2.6x) so background lyrics are never amplified!
      if (isSpeechActive && subRms >= minSpeechRms) {
        const targetVocalRms = 0.175;
        const maxSafeGain = isLoudAmbient
          ? Math.min(2.6, Math.max(1.0, 0.14 / effectiveFloor))
          : effectiveFloor >= 0.008
            ? Math.min(6.5, Math.max(1.8, 0.22 / effectiveFloor))
            : 11.5;
        const desiredGain = Math.max(1.0, Math.min(maxSafeGain, targetVocalRms / subRms));
        const agcAlpha = desiredGain < this.currentAgcGain ? 0.35 : 0.18;
        this.currentAgcGain += (desiredGain - this.currentAgcGain) * agcAlpha;
      } else if (this.hangoverSubFrames > 0 && this.hangoverSubFrames < 12) {
        const cappedTarget = Math.min(this.currentAgcGain, isLoudAmbient ? 1.5 : 3.2);
        this.currentAgcGain += (cappedTarget - this.currentAgcGain) * 0.08;
      } else if (this.hangoverSubFrames === 0) {
        this.currentAgcGain += (1.0 - this.currentAgcGain) * 0.03;
      }

      const targetSampleGain = this.currentGate * this.currentAgcGain;
      const gainStep = (targetSampleGain - this.prevSampleGain) / count;
      let sampleGain = this.prevSampleGain;

      for (let i = offset; i < end; i++) {
        sampleGain += gainStep;
        let sample = input[i] * sampleGain;

        // Soft-knee brickwall limiter above 0.78 -> asymptotic ceiling at 0.92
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
    }

    const effectiveFloor = Math.max(this.noiseFloorRms, this.musicFloorRms * 0.80);
    const postRms = Math.sqrt(postSumSq / len);
    const snrDb = 20 * Math.log10(Math.max(1, frameMaxSnrRatio));
    const heavyAmbient = effectiveFloor >= 0.018;
    const poorSpeechSnr = activeSpeechInFrame && snrDb < 9.5 && effectiveFloor >= 0.010;

    if (heavyAmbient || poorSpeechSnr) {
      this.highNoiseHoldUntilMs = nowMs + 3500;
    }

    this.lastTelemetry = {
      snrDb: Number(snrDb.toFixed(1)),
      noiseFloorRms: Number(effectiveFloor.toFixed(4)),
      voiceRms: Number(frameVoiceRmsPeak.toFixed(4)),
      isHighNoise: heavyAmbient || poorSpeechSnr || nowMs < this.highNoiseHoldUntilMs,
      activeSpeech: activeSpeechInFrame,
    };

    return { output, postRms };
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
  private processorNode: ScriptProcessorNode | null = null;
  private silentGainNode: GainNode | null = null;
  private keepAliveTimer: number | null = null;
  private activeSources = new Set<AudioBufferSourceNode>();
  private nextStartTime = 0;
  private muted = false;
  private micSuspended = false;
  private micGeneration = 0;
  private disposed = false;
  private dspProcessor = new AdaptiveVocalDspProcessor();
  private savedOnAudioChunk: ((base64Pcm16k: string) => void) | null = null;
  private savedOnInputLevel: ((level: number) => void) | undefined;
  private savedOnAcousticState: ((telemetry: AcousticTelemetry) => void) | undefined;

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
   * Eagerly creates/resumes the 24kHz output AudioContext so early Gemini audio
   * chunks are never dropped before startMic() finishes.
   */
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
    const inSuspended = !this.micSuspended && this.inputCtx ? this.inputCtx.state === 'suspended' : false;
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
      this.processorNode,
      this.lowpassNode,
      this.presenceBoostNode,
      this.mudCutNode,
      this.highpassNode,
      this.sourceNode,
      this.silentGainNode,
    ];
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

    this.processorNode = null;
    this.lowpassNode = null;
    this.presenceBoostNode = null;
    this.mudCutNode = null;
    this.highpassNode = null;
    this.sourceNode = null;
    this.silentGainNode = null;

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

  /**
   * Configures LiveAudioEngine to receive persistent 16kHz PCM16 audio chunks
   * directly from the native Android Foreground Service (JarvisVoiceService AudioRecord)
   * without opening a duplicate WebView getUserMedia stream.
   */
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

  /**
   * Processes a 16kHz mono PCM16 chunk captured by the persistent native Android
   * Foreground Service (AudioRecord). When precomputedRms is provided by the native
   * urgent-audio DSP thread, forwards the pre-cleaned chunk in O(1) time without
   * blocking the WebView UI thread with base64 decode/Float32 DSP/re-encode loops.
   */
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

    if (typeof precomputedRms === 'number') {
      const postRms = Math.max(0, precomputedRms);
      const isSpeech = activeSpeech ?? postRms >= 0.015;
      if (this.savedOnInputLevel) {
        const displayLevel = isSpeech
          ? Math.min(1, postRms * 3.8)
          : Math.min(0.12, postRms * 1.4);
        this.savedOnInputLevel(displayLevel);
      }
      this.savedOnAudioChunk(base64Pcm16k);
      return;
    }

    const rawFloat32 = decodeBase64Pcm16ToFloat32(base64Pcm16k);
    if (rawFloat32.length === 0) return;

    const { output: cleanedAudio, postRms } = this.dspProcessor.processFrame(
      rawFloat32,
      TARGET_INPUT_RATE
    );
    const telemetry = this.dspProcessor.getTelemetry();

    if (this.savedOnInputLevel) {
      const displayLevel = telemetry.activeSpeech
        ? Math.min(1, postRms * 3.8)
        : Math.min(0.12, postRms * 1.4);
      this.savedOnInputLevel(displayLevel);
    }

    this.savedOnAcousticState?.(telemetry);
    this.savedOnAudioChunk(encodePcm16ToBase64(cleanedAudio));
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
    // Ensure output playback context is warm immediately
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
      // Do not hang indefinitely if browser blocks AudioContext.resume() before first user gesture (?live=true)
      await Promise.race([
        this.inputCtx.resume().catch(() => {}),
        new Promise((resolve) => window.setTimeout(resolve, 260)),
      ]);
    }

    if (this.disposed || this.micSuspended || myGen !== this.micGeneration || !this.inputCtx || !this.micStream) {
      this.teardownMicPipelineOnly();
      return;
    }

    const actualRate = this.inputCtx.sampleRate || TARGET_INPUT_RATE;
    // Adaptive low-latency buffer: ~128ms at 16kHz or ~85ms at 48kHz
    const bufferSize = actualRate > 24000 ? 4096 : 2048;

    this.sourceNode = this.inputCtx.createMediaStreamSource(this.micStream);

    // Stage 1: 95Hz sub-vocal highpass cuts AC hum, wind, and speaker sub-bass thump while preserving vocals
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

    // Stage 3: 2.6kHz consonant/formant presence shelf lifts quiet & far-field speech clarity
    this.presenceBoostNode = this.inputCtx.createBiquadFilter();
    this.presenceBoostNode.type = 'peaking';
    this.presenceBoostNode.frequency.value = 2600;
    this.presenceBoostNode.Q.value = 0.85;
    this.presenceBoostNode.gain.value = 5.5;

    // Stage 4: 7.4kHz lowpass strips ultrasonic hiss and protects 16kHz Nyquist against aliasing
    this.lowpassNode = this.inputCtx.createBiquadFilter();
    this.lowpassNode.type = 'lowpass';
    this.lowpassNode.frequency.value = Math.min(7400, actualRate * 0.45);
    this.lowpassNode.Q.value = 0.707;

    this.processorNode = this.inputCtx.createScriptProcessor(bufferSize, 1, 1);

    // Silent gain node keeps ScriptProcessor ticking without echoing raw mic to speaker
    this.silentGainNode = this.inputCtx.createGain();
    this.silentGainNode.gain.value = 0;

    this.processorNode.onaudioprocess = (event) => {
      if (this.disposed || this.micSuspended || myGen !== this.micGeneration) return;
      const rawInput = event.inputBuffer.getChannelData(0);

      if (this.muted) {
        onInputLevel?.(0);
        return;
      }

      // Stage 5: Adaptive Noise-Floor Gate / Expander + Far-Field AGC + Soft Limiter
      const { output: cleanedAudio, postRms } = this.dspProcessor.processFrame(rawInput, actualRate);
      const telemetry = this.dspProcessor.getTelemetry();

      if (onInputLevel) {
        // Drive visual meters from clean, post-gate vocal signal rather than steady fan/room rumble
        const displayLevel = telemetry.activeSpeech ? Math.min(1, postRms * 3.8) : Math.min(0.12, postRms * 1.4);
        onInputLevel(displayLevel);
      }

      onAcousticState?.(telemetry);

      // Stage 6: Anti-aliased decimation downsampler to exact 16kHz PCM16
      const pcm16k =
        actualRate === TARGET_INPUT_RATE
          ? cleanedAudio
          : downsampleFloat32AntiAliased(cleanedAudio, actualRate, TARGET_INPUT_RATE);

      onAudioChunk(encodePcm16ToBase64(pcm16k));
    };

    this.sourceNode.connect(this.highpassNode);
    this.highpassNode.connect(this.mudCutNode);
    this.mudCutNode.connect(this.presenceBoostNode);
    this.presenceBoostNode.connect(this.lowpassNode);
    this.lowpassNode.connect(this.processorNode);
    this.processorNode.connect(this.silentGainNode);
    this.silentGainNode.connect(this.inputCtx.destination);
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

    // Explicitly specify 24000 Hz on the buffer so Web Audio resamples cleanly if hardware runs at 48kHz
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
      if (this.activeSources.size === 0 && !this.disposed) {
        onOutputLevel?.(0);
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
