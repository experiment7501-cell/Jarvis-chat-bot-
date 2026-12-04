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
class AdaptiveVocalDspProcessor {
  private noiseFloorRms = 0.006;
  private currentGate = 0.25;
  private currentAgcGain = 1.0;
  private prevSampleGain = 0.25;
  private hangoverSubFrames = 0;
  private warmupSubFrames = 0;
  private highNoiseHoldUntilMs = 0;
  private lastTelemetry: AcousticTelemetry = { ...DEFAULT_TELEMETRY };

  reset(): void {
    this.noiseFloorRms = 0.006;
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

    for (let offset = 0; offset < len; offset += subFrameSize) {
      const end = Math.min(len, offset + subFrameSize);
      const count = end - offset;

      let sumSq = 0;
      for (let i = offset; i < end; i++) {
        const s = input[i];
        sumSq += s * s;
      }
      const subRms = Math.sqrt(sumSq / count);

      // Rolling minimum-statistics ambient noise floor estimator
      if (this.warmupSubFrames < 18) {
        this.warmupSubFrames += 1;
        if (this.warmupSubFrames === 1) {
          this.noiseFloorRms = Math.max(0.0008, Math.min(0.18, subRms));
        } else if (subRms < this.noiseFloorRms) {
          this.noiseFloorRms = this.noiseFloorRms * 0.6 + Math.max(0.0008, subRms) * 0.4;
        } else if (subRms < this.noiseFloorRms * 1.6) {
          this.noiseFloorRms = this.noiseFloorRms * 0.92 + subRms * 0.08;
        }
      } else if (subRms < this.noiseFloorRms) {
        // Noise floor drops quickly during quiet gaps
        this.noiseFloorRms = Math.max(0.0008, this.noiseFloorRms * 0.88 + subRms * 0.12);
      } else if (subRms < this.noiseFloorRms * 1.75) {
        // Steady background noise (fan, traffic, crowd hum) adapts slowly upward
        this.noiseFloorRms = Math.min(0.25, this.noiseFloorRms * 0.994 + subRms * 0.006);
      }

      const snrRatio = subRms / Math.max(0.0008, this.noiseFloorRms);
      if (snrRatio > frameMaxSnrRatio) frameMaxSnrRatio = snrRatio;

      // Dynamic speech onset detection: slightly stricter SNR in very quiet rooms to avoid breathing bursts,
      // while allowing quiet far-field whispers (~ -57dBFS) when clearly above the room noise floor
      const speechTriggerRatio = this.noiseFloorRms > 0.025 ? 1.85 : 2.1;
      const isSpeechActive = snrRatio >= speechTriggerRatio && subRms > 0.0014;

      if (isSpeechActive) {
        this.hangoverSubFrames = 22; // ~220ms hangover preserves trailing consonants
        activeSpeechInFrame = true;
        if (subRms > frameVoiceRmsPeak) frameVoiceRmsPeak = subRms;
      } else if (this.hangoverSubFrames > 0) {
        this.hangoverSubFrames -= 1;
        activeSpeechInFrame = true;
      }

      // Soft downward expander (avoids choppy dead-silence cutouts that confuse Live API VAD)
      let targetGate: number;
      if (isSpeechActive || this.hangoverSubFrames > 0) {
        targetGate = 1.0;
      } else {
        const floorGain = this.noiseFloorRms > 0.02 ? 0.05 : 0.09;
        const normalizedExcess = Math.max(0, Math.min(1, (snrRatio - 1.02) / (speechTriggerRatio - 1.02)));
        targetGate = floorGain + (1 - floorGain) * normalizedExcess * normalizedExcess;
      }

      const gateAlpha = targetGate > this.currentGate ? 0.68 : 0.18;
      this.currentGate += (targetGate - this.currentGate) * gateAlpha;

      // Far-field Adaptive AGC: ONLY boosts when speech is present above noise floor (up to 7.8x / +17.8dB)
      if (isSpeechActive && subRms > 0.0014) {
        const targetVocalRms = 0.165;
        const maxSafeGain = this.noiseFloorRms > 0.022
          ? Math.min(7.8, Math.max(1.4, 0.32 / this.noiseFloorRms))
          : 7.8;
        const desiredGain = Math.max(1.0, Math.min(maxSafeGain, targetVocalRms / subRms));
        const agcAlpha = desiredGain < this.currentAgcGain ? 0.35 : 0.09;
        this.currentAgcGain += (desiredGain - this.currentAgcGain) * agcAlpha;
      } else if (this.hangoverSubFrames > 0 && this.hangoverSubFrames < 12) {
        // Gently ease makeup gain down in late hangover so trailing ambient noise stays controlled
        const cappedTarget = Math.min(this.currentAgcGain, 2.2);
        this.currentAgcGain += (cappedTarget - this.currentAgcGain) * 0.06;
      } else if (this.hangoverSubFrames === 0) {
        // Gently settle gain back toward unity during pauses so ambient noise never swells
        this.currentAgcGain += (1.0 - this.currentAgcGain) * 0.02;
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

    const postRms = Math.sqrt(postSumSq / len);
    const snrDb = 20 * Math.log10(Math.max(1, frameMaxSnrRatio));
    const heavyAmbient = this.noiseFloorRms >= 0.022;
    const poorSpeechSnr = activeSpeechInFrame && snrDb < 8.5 && this.noiseFloorRms >= 0.011;

    if (heavyAmbient || poorSpeechSnr) {
      this.highNoiseHoldUntilMs = nowMs + 2600;
    }

    this.lastTelemetry = {
      snrDb: Number(snrDb.toFixed(1)),
      noiseFloorRms: Number(this.noiseFloorRms.toFixed(4)),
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
  private disposed = false;
  private dspProcessor = new AdaptiveVocalDspProcessor();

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
      if (this.inputCtx && this.inputCtx.state === 'suspended') {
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
    const inSuspended = this.inputCtx ? this.inputCtx.state === 'suspended' : false;
    return outSuspended || inSuspended;
  }

  async unlockAudio(): Promise<boolean> {
    if (this.disposed) return false;
    try {
      const out = this.ensureOutputContext();
      if (out && out.state === 'suspended') {
        await out.resume();
      }
      if (this.inputCtx && this.inputCtx.state === 'suspended') {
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

  async startMic(
    onAudioChunk: (base64Pcm16k: string) => void,
    onInputLevel?: (level: number) => void,
    onAcousticState?: (telemetry: AcousticTelemetry) => void
  ): Promise<void> {
    if (this.disposed) return;

    this.dspProcessor.reset();
    // Ensure output playback context is warm immediately
    this.ensureOutputContext();

    this.micStream = await acquireEnhancedMicStream();

    if (this.disposed) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
      return;
    }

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

    const actualRate = this.inputCtx.sampleRate || TARGET_INPUT_RATE;
    // Adaptive low-latency buffer: ~128ms at 16kHz or ~85ms at 48kHz
    const bufferSize = actualRate > 24000 ? 4096 : 2048;

    this.sourceNode = this.inputCtx.createMediaStreamSource(this.micStream);

    // Stage 1: 85Hz sub-vocal highpass cuts wind, AC hum, fan rumble, and handling vibration
    this.highpassNode = this.inputCtx.createBiquadFilter();
    this.highpassNode.type = 'highpass';
    this.highpassNode.frequency.value = 85;
    this.highpassNode.Q.value = 0.707;

    // Stage 2: 180Hz mud notch trims boomy room resonance without thinning vocal fundamentals
    this.mudCutNode = this.inputCtx.createBiquadFilter();
    this.mudCutNode.type = 'peaking';
    this.mudCutNode.frequency.value = 180;
    this.mudCutNode.Q.value = 1.1;
    this.mudCutNode.gain.value = -3.5;

    // Stage 3: 2.85kHz consonant/formant presence shelf lifts quiet/far-field speech clarity
    this.presenceBoostNode = this.inputCtx.createBiquadFilter();
    this.presenceBoostNode.type = 'peaking';
    this.presenceBoostNode.frequency.value = 2850;
    this.presenceBoostNode.Q.value = 0.9;
    this.presenceBoostNode.gain.value = 4.5;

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
      if (this.disposed) return;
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

  dispose(): void {
    this.disposed = true;
    if (this.keepAliveTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.keepAliveTimer);
      this.keepAliveTimer = null;
    }
    this.interrupt();

    const nodes: Array<{ disconnect: () => void } | null> = [
      this.processorNode,
      this.lowpassNode,
      this.presenceBoostNode,
      this.mudCutNode,
      this.highpassNode,
      this.sourceNode,
      this.silentGainNode,
    ];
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

    this.micStream?.getTracks().forEach((t) => t.stop());
    this.micStream = null;

    if (this.inputCtx) {
      this.inputCtx.onstatechange = null;
      if (this.inputCtx.state !== 'closed') {
        this.inputCtx.close().catch(() => {});
      }
    }
    if (this.outputCtx) {
      this.outputCtx.onstatechange = null;
      if (this.outputCtx.state !== 'closed') {
        this.outputCtx.close().catch(() => {});
      }
    }
    this.inputCtx = null;
    this.outputCtx = null;
  }
}
