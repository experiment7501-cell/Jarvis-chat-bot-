const TARGET_INPUT_RATE = 16e3;
const OUTPUT_SAMPLE_RATE = 24e3;
function downsampleFloat32(input, sourceRate, targetRate) {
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
function encodePcm16ToBase64(float32) {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = clamped < 0 ? clamped * 32768 : clamped * 32767;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = "";
  const chunkSize = 32768;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}
function decodeBase64Pcm16ToFloat32(base64) {
  const binary = atob(base64);
  const alignedLen = binary.length & -2;
  if (alignedLen === 0) return new Float32Array(0);
  const bytes = new Uint8Array(alignedLen);
  for (let i = 0; i < alignedLen; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 32768;
  }
  return float32;
}
function getAudioContextConstructor() {
  return window.AudioContext || window.webkitAudioContext;
}
function createSafeAudioContext(preferredSampleRate) {
  const AudioCtx = getAudioContextConstructor();
  try {
    return new AudioCtx({ sampleRate: preferredSampleRate });
  } catch {
    return new AudioCtx();
  }
}
class LiveAudioEngine {
  constructor() {
    this.inputCtx = null;
    this.outputCtx = null;
    this.micStream = null;
    this.sourceNode = null;
    this.processorNode = null;
    this.silentGainNode = null;
    this.keepAliveTimer = null;
    this.activeSources = /* @__PURE__ */ new Set();
    this.nextStartTime = 0;
    this.muted = false;
    this.disposed = false;
  }
  attachAutoResume(ctx) {
    ctx.onstatechange = () => {
      if (this.disposed) return;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {
        });
      }
    };
  }
  startBackgroundWatchdog() {
    if (this.keepAliveTimer !== null || typeof window === "undefined") return;
    this.keepAliveTimer = window.setInterval(() => {
      if (this.disposed) return;
      if (this.inputCtx && this.inputCtx.state === "suspended") {
        this.inputCtx.resume().catch(() => {
        });
      }
      if (this.outputCtx && this.outputCtx.state === "suspended") {
        this.outputCtx.resume().catch(() => {
        });
      }
    }, 1500);
  }
  /**
   * Eagerly creates/resumes the 24kHz output AudioContext so early Gemini audio
   * chunks are never dropped before startMic() finishes.
   */
  ensureOutputContext() {
    if (this.disposed) return null;
    if (!this.outputCtx) {
      this.outputCtx = createSafeAudioContext(OUTPUT_SAMPLE_RATE);
      this.attachAutoResume(this.outputCtx);
    }
    if (this.outputCtx.state === "suspended") {
      this.outputCtx.resume().catch(() => {
      });
    }
    return this.outputCtx;
  }
  isAudioSuspended() {
    if (this.disposed) return false;
    const outSuspended = this.outputCtx ? this.outputCtx.state === "suspended" : false;
    const inSuspended = this.inputCtx ? this.inputCtx.state === "suspended" : false;
    return outSuspended || inSuspended;
  }
  async unlockAudio() {
    if (this.disposed) return false;
    try {
      const out = this.ensureOutputContext();
      if (out && out.state === "suspended") {
        await out.resume();
      }
      if (this.inputCtx && this.inputCtx.state === "suspended") {
        await this.inputCtx.resume();
      }
      return !this.isAudioSuspended();
    } catch {
      return false;
    }
  }
  async startMic(onAudioChunk, onInputLevel) {
    if (this.disposed) return;
    this.ensureOutputContext();
    this.micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1
      },
      video: false
    });
    if (this.disposed) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
      return;
    }
    this.inputCtx = createSafeAudioContext(TARGET_INPUT_RATE);
    this.attachAutoResume(this.inputCtx);
    this.startBackgroundWatchdog();
    if (this.inputCtx.state === "suspended") {
      await Promise.race([
        this.inputCtx.resume().catch(() => {
        }),
        new Promise((resolve) => window.setTimeout(resolve, 260))
      ]);
    }
    const actualRate = this.inputCtx.sampleRate || TARGET_INPUT_RATE;
    const bufferSize = actualRate > 24e3 ? 4096 : 2048;
    this.sourceNode = this.inputCtx.createMediaStreamSource(this.micStream);
    this.processorNode = this.inputCtx.createScriptProcessor(bufferSize, 1, 1);
    this.silentGainNode = this.inputCtx.createGain();
    this.silentGainNode.gain.value = 0;
    this.processorNode.onaudioprocess = (event) => {
      if (this.disposed) return;
      const inputData = event.inputBuffer.getChannelData(0);
      if (this.muted) {
        onInputLevel == null ? void 0 : onInputLevel(0);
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
      const pcm16k = actualRate === TARGET_INPUT_RATE ? inputData : downsampleFloat32(inputData, actualRate, TARGET_INPUT_RATE);
      onAudioChunk(encodePcm16ToBase64(pcm16k));
    };
    this.sourceNode.connect(this.processorNode);
    this.processorNode.connect(this.silentGainNode);
    this.silentGainNode.connect(this.inputCtx.destination);
  }
  setMuted(muted) {
    this.muted = muted;
  }
  enqueueOutputChunk(base64Pcm24k, onOutputLevel) {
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
      if (this.activeSources.size === 0 && !this.disposed) {
        onOutputLevel == null ? void 0 : onOutputLevel(0);
      }
    };
    source.start(startAt);
  }
  interrupt() {
    for (const source of this.activeSources) {
      try {
        source.stop();
      } catch {
      }
    }
    this.activeSources.clear();
    if (this.outputCtx) {
      this.nextStartTime = this.outputCtx.currentTime;
    } else {
      this.nextStartTime = 0;
    }
  }
  dispose() {
    var _a, _b, _c, _d;
    this.disposed = true;
    if (this.keepAliveTimer !== null && typeof window !== "undefined") {
      window.clearInterval(this.keepAliveTimer);
      this.keepAliveTimer = null;
    }
    this.interrupt();
    try {
      (_a = this.processorNode) == null ? void 0 : _a.disconnect();
    } catch {
    }
    try {
      (_b = this.sourceNode) == null ? void 0 : _b.disconnect();
    } catch {
    }
    try {
      (_c = this.silentGainNode) == null ? void 0 : _c.disconnect();
    } catch {
    }
    this.processorNode = null;
    this.sourceNode = null;
    this.silentGainNode = null;
    (_d = this.micStream) == null ? void 0 : _d.getTracks().forEach((t) => t.stop());
    this.micStream = null;
    if (this.inputCtx) {
      this.inputCtx.onstatechange = null;
      if (this.inputCtx.state !== "closed") {
        this.inputCtx.close().catch(() => {
        });
      }
    }
    if (this.outputCtx) {
      this.outputCtx.onstatechange = null;
      if (this.outputCtx.state !== "closed") {
        this.outputCtx.close().catch(() => {
        });
      }
    }
    this.inputCtx = null;
    this.outputCtx = null;
  }
}
export {
  LiveAudioEngine as L
};
