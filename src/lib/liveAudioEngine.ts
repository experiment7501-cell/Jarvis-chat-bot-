// Production-grade 16kHz resampled PCM input + 24kHz gapless PCM output engine for Gemini Live API

const TARGET_INPUT_RATE = 16000;
const OUTPUT_SAMPLE_RATE = 24000;

/**
 * Linearly downsamples Float32 PCM from the browser's actual hardware sample rate
 * (commonly 44.1kHz or 48kHz on iOS Safari, macOS, and Android) to exact 16kHz.
 */
function downsampleFloat32(
  input: Float32Array,
  sourceRate: number,
  targetRate: number
): Float32Array {
  if (sourceRate === targetRate || sourceRate <= 0) {
    return input;
  }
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

export class LiveAudioEngine {
  private inputCtx: AudioContext | null = null;
  private outputCtx: AudioContext | null = null;
  private micStream: MediaStream | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private processorNode: ScriptProcessorNode | null = null;
  private silentGainNode: GainNode | null = null;
  private keepAliveTimer: number | null = null;
  private activeSources = new Set<AudioBufferSourceNode>();
  private nextStartTime = 0;
  private muted = false;
  private disposed = false;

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

  async startMic(
    onAudioChunk: (base64Pcm16k: string) => void,
    onInputLevel?: (level: number) => void
  ): Promise<void> {
    if (this.disposed) return;

    // Ensure output playback context is warm immediately
    this.ensureOutputContext();

    this.micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1,
      },
      video: false,
    });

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
    this.processorNode = this.inputCtx.createScriptProcessor(bufferSize, 1, 1);

    // Silent gain node keeps ScriptProcessor ticking without echoing raw mic to speaker
    this.silentGainNode = this.inputCtx.createGain();
    this.silentGainNode.gain.value = 0;

    this.processorNode.onaudioprocess = (event) => {
      if (this.disposed) return;
      const inputData = event.inputBuffer.getChannelData(0);

      if (this.muted) {
        onInputLevel?.(0);
        return;
      }

      if (onInputLevel) {
        let sumSq = 0;
        const step = 8;
        for (let i = 0; i < inputData.length; i += step) {
          sumSq += inputData[i] * inputData[i];
        }
        const rms = Math.sqrt(sumSq / Math.max(1, inputData.length / step));
        onInputLevel(Math.min(1, rms * 4.5));
      }

      const pcm16k =
        actualRate === TARGET_INPUT_RATE
          ? inputData
          : downsampleFloat32(inputData, actualRate, TARGET_INPUT_RATE);

      onAudioChunk(encodePcm16ToBase64(pcm16k));
    };

    this.sourceNode.connect(this.processorNode);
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

    try {
      this.processorNode?.disconnect();
    } catch {
      // ignore
    }
    try {
      this.sourceNode?.disconnect();
    } catch {
      // ignore
    }
    try {
      this.silentGainNode?.disconnect();
    } catch {
      // ignore
    }
    this.processorNode = null;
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
