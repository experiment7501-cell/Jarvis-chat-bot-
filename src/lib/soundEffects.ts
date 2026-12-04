/**
 * Lightweight Web Audio API sound cues for Wake-Word activation, Timers,
 * and the JARVIS Sculpted Neural Core Launch Intro (Cinematic Bass Bloom & Crystal Chime).
 * Zero external audio assets needed; fails silently if AudioContext is blocked.
 */

let sharedCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx || sharedCtx.state === 'closed') {
    sharedCtx = new Ctor();
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

export interface LaunchIntroSoundController {
  stop: (fadeMs?: number) => void;
}

/**
 * Synthesizes a 2.2-second bespoke "Cinematic Bass Bloom & Crystal Chime" launch signature:
 * 1. Sub-Bass Bloom (0.00s - 1.55s): Warm 55Hz -> 110Hz sine + soft triangle octave filtered
 *    through a sweeping 24dB-style low-pass filter for physical speaker presence.
 * 2. Silk Air Swell (0.04s - 1.25s): Bandpass-filtered warm noise breath that rises as the
 *    neural rings draw around the sculpted core.
 * 3. Warm Harmonic Pad (0.20s - 1.85s): Gently detuned A3 + E4 + B4 ninth chord swell.
 * 4. Crystal Bell Triad & Shimmer Tail (0.98s - 2.15s): Three-note crystalline FM bell lock-in
 *    (A5 -> E6 -> B6) routed through dual stereo ping-pong echo taps and a master limiter.
 */
export function playJarvisLaunchIntroSound(): LaunchIntroSoundController {
  const noop: LaunchIntroSoundController = { stop: () => {} };
  const ctx = getAudioCtx();
  if (!ctx) return noop;

  try {
    const now = ctx.currentTime + 0.015;
    const activeNodes: Array<AudioScheduledSourceNode> = [];
    let stopped = false;

    // Master bus with soft dynamics compression so phone speakers never clip
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.exponentialRampToValueAtTime(0.88, now + 0.06);
    masterGain.gain.setValueAtTime(0.88, now + 1.75);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.22);

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.setValueAtTime(-10, now);
    limiter.knee.setValueAtTime(12, now);
    limiter.ratio.setValueAtTime(4, now);
    limiter.attack.setValueAtTime(0.003, now);
    limiter.release.setValueAtTime(0.18, now);

    masterGain.connect(limiter);
    limiter.connect(ctx.destination);

    // Stereo shimmer delay bus for the crystal chime tail
    const delayL = ctx.createDelay(0.5);
    const delayR = ctx.createDelay(0.5);
    delayL.delayTime.setValueAtTime(0.115, now);
    delayR.delayTime.setValueAtTime(0.175, now);

    const feedbackL = ctx.createGain();
    const feedbackR = ctx.createGain();
    feedbackL.gain.setValueAtTime(0.26, now);
    feedbackR.gain.setValueAtTime(0.24, now);

    const wetFilter = ctx.createBiquadFilter();
    wetFilter.type = 'highpass';
    wetFilter.frequency.setValueAtTime(720, now);

    const wetGain = ctx.createGain();
    wetGain.gain.setValueAtTime(0.24, now);

    delayL.connect(feedbackL);
    feedbackL.connect(delayR);
    delayR.connect(feedbackR);
    feedbackR.connect(delayL);

    delayL.connect(wetFilter);
    delayR.connect(wetFilter);
    wetFilter.connect(wetGain);
    wetGain.connect(masterGain);

    // ---------------------------------------------------------------------------
    // LAYER 1: Cinematic Sub-Bass & Mid-Bass Bloom (0.00s - 1.55s)
    // ---------------------------------------------------------------------------
    const bassFilter = ctx.createBiquadFilter();
    bassFilter.type = 'lowpass';
    bassFilter.Q.setValueAtTime(2.2, now);
    bassFilter.frequency.setValueAtTime(85, now);
    bassFilter.frequency.exponentialRampToValueAtTime(340, now + 0.68);
    bassFilter.frequency.exponentialRampToValueAtTime(115, now + 1.58);
    bassFilter.connect(masterGain);

    // Fundamental sub swell (A1 55Hz -> A2 110Hz)
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(55.0, now);
    subOsc.frequency.exponentialRampToValueAtTime(110.0, now + 0.62);
    subOsc.frequency.exponentialRampToValueAtTime(82.41, now + 1.55);

    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.exponentialRampToValueAtTime(0.36, now + 0.24);
    subGain.gain.setValueAtTime(0.32, now + 0.72);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.58);

    subOsc.connect(subGain);
    subGain.connect(bassFilter);
    subOsc.start(now);
    subOsc.stop(now + 1.62);
    activeNodes.push(subOsc);

    // Upper harmonic bass body (110Hz -> 164.81Hz E3 fifth) so small phone speakers project warmth
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(110.0, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(164.81, now + 0.66);

    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.2, now + 0.28);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.48);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(bassFilter);
    bodyOsc.start(now);
    bodyOsc.stop(now + 1.52);
    activeNodes.push(bodyOsc);

    // ---------------------------------------------------------------------------
    // LAYER 2: Silk Atmospheric Air Swell during Neural Ring Drawing (0.04s - 1.25s)
    // ---------------------------------------------------------------------------
    const noiseDuration = 1.25;
    const sampleRate = ctx.sampleRate || 44100;
    const bufferLength = Math.floor(sampleRate * noiseDuration);
    const noiseBuffer = ctx.createBuffer(1, bufferLength, sampleRate);
    const channel = noiseBuffer.getChannelData(0);
    let pinkB0 = 0;
    let pinkB1 = 0;
    let pinkB2 = 0;
    for (let i = 0; i < bufferLength; i++) {
      const white = Math.random() * 2 - 1;
      pinkB0 = 0.99765 * pinkB0 + white * 0.099046;
      pinkB1 = 0.963 * pinkB1 + white * 0.2965164;
      pinkB2 = 0.57 * pinkB2 + white * 1.0526913;
      channel[i] = (pinkB0 + pinkB1 + pinkB2 + white * 0.1848) * 0.08;
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;

    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'bandpass';
    airFilter.Q.setValueAtTime(3.4, now + 0.04);
    airFilter.frequency.setValueAtTime(420, now + 0.04);
    airFilter.frequency.exponentialRampToValueAtTime(2450, now + 0.92);
    airFilter.frequency.exponentialRampToValueAtTime(1100, now + 1.25);

    const airGain = ctx.createGain();
    airGain.gain.setValueAtTime(0.0001, now + 0.04);
    airGain.gain.exponentialRampToValueAtTime(0.095, now + 0.52);
    airGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.24);

    noiseSource.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(masterGain);
    noiseSource.start(now + 0.04);
    noiseSource.stop(now + 1.27);
    activeNodes.push(noiseSource);

    // ---------------------------------------------------------------------------
    // LAYER 3: Warm Luxury Ninth Pad (A3 220Hz + E4 329.63Hz + B4 493.88Hz + C#5 554.37Hz)
    // ---------------------------------------------------------------------------
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(980, now + 0.18);
    padFilter.frequency.exponentialRampToValueAtTime(2400, now + 1.15);
    padFilter.frequency.exponentialRampToValueAtTime(1100, now + 1.9);
    padFilter.connect(masterGain);

    const padNotes = [
      { freq: 220.0, detune: -4, peak: 0.075 },
      { freq: 329.63, detune: 5, peak: 0.07 },
      { freq: 493.88, detune: -3, peak: 0.058 },
      { freq: 554.37, detune: 4, peak: 0.052 },
    ];

    for (const note of padNotes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, now + 0.16);
      osc.detune.setValueAtTime(note.detune, now + 0.16);

      gain.gain.setValueAtTime(0.0001, now + 0.16);
      gain.gain.exponentialRampToValueAtTime(note.peak, now + 0.72);
      gain.gain.setValueAtTime(note.peak * 0.92, now + 1.18);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.92);

      osc.connect(gain);
      gain.connect(padFilter);
      osc.start(now + 0.16);
      osc.stop(now + 1.95);
      activeNodes.push(osc);
    }

    // ---------------------------------------------------------------------------
    // LAYER 4: Crystal Chime Lock-In Triad (0.96s, 1.07s, 1.18s)
    // Pure fundamental sine + delicate FM crystalline overtone bell + shimmer tail
    // ---------------------------------------------------------------------------
    const spawnCrystalBell = (
      freq: number,
      startOffset: number,
      duration: number,
      peakGain: number
    ) => {
      const t0 = now + startOffset;

      // Carrier sine (pure crystal fundamental)
      const carrier = ctx.createOscillator();
      const carrierGain = ctx.createGain();
      carrier.type = 'sine';
      carrier.frequency.setValueAtTime(freq, t0);

      // Gentle FM modulator at 2.0x harmonic ratio for glassy bell attack transient
      const modulator = ctx.createOscillator();
      const modGain = ctx.createGain();
      modulator.type = 'sine';
      modulator.frequency.setValueAtTime(freq * 2.0, t0);

      modGain.gain.setValueAtTime(freq * 0.42, t0);
      modGain.gain.exponentialRampToValueAtTime(0.01, t0 + 0.14);

      modulator.connect(modGain);
      modGain.connect(carrier.frequency);

      carrierGain.gain.setValueAtTime(0.0001, t0);
      carrierGain.gain.exponentialRampToValueAtTime(peakGain, t0 + 0.014);
      carrierGain.gain.exponentialRampToValueAtTime(peakGain * 0.34, t0 + 0.18);
      carrierGain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

      // Shimmer octave overtone
      const shimmer = ctx.createOscillator();
      const shimmerGain = ctx.createGain();
      shimmer.type = 'sine';
      shimmer.frequency.setValueAtTime(freq * 2.0, t0);
      shimmerGain.gain.setValueAtTime(0.0001, t0);
      shimmerGain.gain.exponentialRampToValueAtTime(peakGain * 0.24, t0 + 0.01);
      shimmerGain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration * 0.58);

      carrier.connect(carrierGain);
      shimmer.connect(shimmerGain);

      carrierGain.connect(masterGain);
      shimmerGain.connect(masterGain);

      // Feed into stereo shimmer delay
      carrierGain.connect(delayL);
      shimmerGain.connect(delayR);

      modulator.start(t0);
      carrier.start(t0);
      shimmer.start(t0);

      modulator.stop(t0 + 0.18);
      carrier.stop(t0 + duration + 0.03);
      shimmer.stop(t0 + duration * 0.62);

      activeNodes.push(modulator, carrier, shimmer);
    };

    // Ascending crystal triad: A5 (880Hz) -> E6 (1318.51Hz) -> B6 (1975.53Hz)
    spawnCrystalBell(880.0, 0.94, 0.85, 0.145);
    spawnCrystalBell(1318.51, 1.05, 0.92, 0.155);
    spawnCrystalBell(1975.53, 1.16, 1.02, 0.125);

    return {
      stop: (fadeMs = 120) => {
        if (stopped) return;
        stopped = true;
        try {
          const t = ctx.currentTime;
          const fadeSec = Math.max(0.03, fadeMs / 1000);
          masterGain.gain.cancelScheduledValues(t);
          masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), t);
          masterGain.gain.exponentialRampToValueAtTime(0.0001, t + fadeSec);
          window.setTimeout(() => {
            for (const node of activeNodes) {
              try {
                node.stop();
              } catch {
                // Already stopped
              }
            }
          }, fadeMs + 25);
        } catch {
          // Ignore audio teardown errors
        }
      },
    };
  } catch {
    return noop;
  }
}

/**
 * Crisp futuristic rising dual-harmonic chime when "Jarvis" wake phrase activates.
 */
export function playWakeChime(): void {
  const ctx = getAudioCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    const playTone = (freq: number, start: number, duration: number, peakGain: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.06, start + duration);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peakGain, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    };

    playTone(587.33, now, 0.16, 0.14); // D5
    playTone(880.0, now + 0.075, 0.22, 0.16); // A5
    playTone(1318.5, now + 0.12, 0.18, 0.07); // E6 shimmer
  } catch {
    // Ignore autoplay restrictions gracefully
  }
}

export const playWakeAcknowledgementTone = playWakeChime;

/**
 * Pleasant 3-pulse chime when an in-app timer or alarm finishes.
 */
export function playTimerAlarmChime(): void {
  const ctx = getAudioCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const start = now + i * 0.28;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(784, start); // G5
      osc.frequency.setValueAtTime(1046.5, start + 0.1); // C6

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.26);
    }
  } catch {
    // ignore
  }
}
