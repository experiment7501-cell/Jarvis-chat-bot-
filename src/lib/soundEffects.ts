/**
 * Bespoke Web Audio API sound synthesis for JARVIS:
 * - Launch Intro Signature: Physical wooden-mallet marimba/felt-piano transient,
 *   warm analog Rhodes/sub-octave resonance, and pure quartz harmonic fifth lock-in.
 * - Wake-Word & Timer acoustic cues.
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
 * Synthesizes a refined, physical 2.15-second flagship hardware startup signature
 * ("Tactile Clay & Quartz Acoustic Signature"):
 *
 * - Beat 1 (0.04s — Physical Well Settlement): Soft low-passed wooden mallet thock
 *   (98Hz -> 58Hz pitch-drop body + 65.41Hz C2 warm sub foundation) that feels like
 *   a physical clay dial seating into its recessed cradle.
 * - Beat 2 (0.28s — Warm Analog Resonance): Rich low-passed Cmaj9 acoustic warmth
 *   (C3 130.81Hz + G3 196.00Hz + D4 293.66Hz + E4 329.63Hz) swelling gently with
 *   subtle analog chorus detune.
 * - Beat 3 (0.86s & 0.98s — Quartz Harmonic Lock-In): Two-stage bespoke acoustic
 *   marimba/quartz interval (G5 783.99Hz -> D6 1174.66Hz open fifth) with a soft
 *   octave harmonic overtone and warm stereo room reflection.
 */
export function playJarvisLaunchIntroSound(): LaunchIntroSoundController {
  const noop: LaunchIntroSoundController = { stop: () => {} };
  const ctx = getAudioCtx();
  if (!ctx) return noop;

  try {
    const now = ctx.currentTime + 0.012;
    const activeNodes: Array<AudioScheduledSourceNode> = [];
    let stopped = false;

    // Master bus with transparent studio limiter so phone speakers stay warm & distortion-free
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.exponentialRampToValueAtTime(0.84, now + 0.035);
    masterGain.gain.setValueAtTime(0.84, now + 1.68);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.16);

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.setValueAtTime(-9, now);
    limiter.knee.setValueAtTime(10, now);
    limiter.ratio.setValueAtTime(3.5, now);
    limiter.attack.setValueAtTime(0.002, now);
    limiter.release.setValueAtTime(0.16, now);

    masterGain.connect(limiter);
    limiter.connect(ctx.destination);

    // Subtle warm room reflection network (short early reflections + high-cut damping)
    const roomDelayA = ctx.createDelay(0.4);
    const roomDelayB = ctx.createDelay(0.4);
    roomDelayA.delayTime.setValueAtTime(0.088, now);
    roomDelayB.delayTime.setValueAtTime(0.142, now);

    const roomFeedbackA = ctx.createGain();
    const roomFeedbackB = ctx.createGain();
    roomFeedbackA.gain.setValueAtTime(0.22, now);
    roomFeedbackB.gain.setValueAtTime(0.2, now);

    const roomDamping = ctx.createBiquadFilter();
    roomDamping.type = 'lowpass';
    roomDamping.frequency.setValueAtTime(2600, now);

    const roomHighpass = ctx.createBiquadFilter();
    roomHighpass.type = 'highpass';
    roomHighpass.frequency.setValueAtTime(340, now);

    const roomWet = ctx.createGain();
    roomWet.gain.setValueAtTime(0.2, now);

    roomDelayA.connect(roomFeedbackA);
    roomFeedbackA.connect(roomDelayB);
    roomDelayB.connect(roomFeedbackB);
    roomFeedbackB.connect(roomDelayA);

    roomDelayA.connect(roomDamping);
    roomDelayB.connect(roomDamping);
    roomDamping.connect(roomHighpass);
    roomHighpass.connect(roomWet);
    roomWet.connect(masterGain);

    // ---------------------------------------------------------------------------
    // BEAT 1: Tactile Clay Mallet Thock & Warm Sub Foundation (0.03s - 1.42s)
    // ---------------------------------------------------------------------------
    const thockOsc = ctx.createOscillator();
    const thockFilter = ctx.createBiquadFilter();
    const thockGain = ctx.createGain();

    thockOsc.type = 'sine';
    thockOsc.frequency.setValueAtTime(124, now + 0.03);
    thockOsc.frequency.exponentialRampToValueAtTime(58, now + 0.115);

    thockFilter.type = 'lowpass';
    thockFilter.frequency.setValueAtTime(310, now + 0.03);

    thockGain.gain.setValueAtTime(0.0001, now + 0.03);
    thockGain.gain.exponentialRampToValueAtTime(0.32, now + 0.044);
    thockGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);

    thockOsc.connect(thockFilter);
    thockFilter.connect(thockGain);
    thockGain.connect(masterGain);
    thockOsc.start(now + 0.03);
    thockOsc.stop(now + 0.23);
    activeNodes.push(thockOsc);

    // Warm C2 (65.41Hz) + C3 (130.81Hz) acoustic bass bloom
    const subFilter = ctx.createBiquadFilter();
    subFilter.type = 'lowpass';
    subFilter.Q.setValueAtTime(1.4, now + 0.05);
    subFilter.frequency.setValueAtTime(95, now + 0.05);
    subFilter.frequency.exponentialRampToValueAtTime(260, now + 0.58);
    subFilter.frequency.exponentialRampToValueAtTime(110, now + 1.45);
    subFilter.connect(masterGain);

    const subSine = ctx.createOscillator();
    const subGain = ctx.createGain();
    subSine.type = 'sine';
    subSine.frequency.setValueAtTime(65.41, now + 0.05); // C2

    subGain.gain.setValueAtTime(0.0001, now + 0.05);
    subGain.gain.exponentialRampToValueAtTime(0.34, now + 0.24);
    subGain.gain.setValueAtTime(0.3, now + 0.65);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.48);

    subSine.connect(subGain);
    subGain.connect(subFilter);
    subSine.start(now + 0.05);
    subSine.stop(now + 1.52);
    activeNodes.push(subSine);

    // C3 (130.81Hz) warm cello-like body so phone speakers reproduce the bass bloom clearly
    const upperBass = ctx.createOscillator();
    const upperBassGain = ctx.createGain();
    upperBass.type = 'triangle';
    upperBass.frequency.setValueAtTime(130.81, now + 0.06); // C3

    upperBassGain.gain.setValueAtTime(0.0001, now + 0.06);
    upperBassGain.gain.exponentialRampToValueAtTime(0.18, now + 0.28);
    upperBassGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.38);

    upperBass.connect(upperBassGain);
    upperBassGain.connect(subFilter);
    upperBass.start(now + 0.06);
    upperBass.stop(now + 1.42);
    activeNodes.push(upperBass);

    // ---------------------------------------------------------------------------
    // BEAT 2: Warm Felt-Rhodes Cmaj9 Harmonic Bed (0.18s - 1.78s)
    // ---------------------------------------------------------------------------
    const rhodesFilter = ctx.createBiquadFilter();
    rhodesFilter.type = 'lowpass';
    rhodesFilter.frequency.setValueAtTime(680, now + 0.18);
    rhodesFilter.frequency.exponentialRampToValueAtTime(1650, now + 0.92);
    rhodesFilter.frequency.exponentialRampToValueAtTime(820, now + 1.76);
    rhodesFilter.connect(masterGain);

    const chordVoices = [
      { freq: 196.0, detune: -3.5, peak: 0.072 }, // G3
      { freq: 293.66, detune: 3.5, peak: 0.064 }, // D4 (maj9)
      { freq: 329.63, detune: -2.5, peak: 0.062 }, // E4 (maj3)
      { freq: 493.88, detune: 3.0, peak: 0.048 }, // B4 (maj7)
    ];

    for (const v of chordVoices) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(v.freq, now + 0.18);
      osc.detune.setValueAtTime(v.detune, now + 0.18);

      gain.gain.setValueAtTime(0.0001, now + 0.18);
      gain.gain.exponentialRampToValueAtTime(v.peak, now + 0.62);
      gain.gain.setValueAtTime(v.peak * 0.88, now + 1.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

      osc.connect(gain);
      gain.connect(rhodesFilter);
      osc.start(now + 0.18);
      osc.stop(now + 1.84);
      activeNodes.push(osc);
    }

    // ---------------------------------------------------------------------------
    // BEAT 3: Acoustic Marimba / Quartz Open-Fifth Lock-In (0.84s -> 0.96s)
    // Natural 1:4 marimba resonator ratio + wooden mallet transient
    // ---------------------------------------------------------------------------
    const playQuartzMarimbaNote = (
      freq: number,
      offsetSec: number,
      decaySec: number,
      peakGain: number
    ) => {
      const t0 = now + offsetSec;

      // Fundamental resonator (pure warm sine)
      const fund = ctx.createOscillator();
      const fundGain = ctx.createGain();
      fund.type = 'sine';
      fund.frequency.setValueAtTime(freq, t0);

      fundGain.gain.setValueAtTime(0.0001, t0);
      fundGain.gain.exponentialRampToValueAtTime(peakGain, t0 + 0.009);
      fundGain.gain.exponentialRampToValueAtTime(peakGain * 0.36, t0 + 0.14);
      fundGain.gain.exponentialRampToValueAtTime(0.0001, t0 + decaySec);

      // 4th harmonic partial (classic rosewood marimba / tuned bar 2-octave overtone, fast decay)
      const overtone = ctx.createOscillator();
      const overtoneGain = ctx.createGain();
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 4.0, t0);

      overtoneGain.gain.setValueAtTime(0.0001, t0);
      overtoneGain.gain.exponentialRampToValueAtTime(peakGain * 0.22, t0 + 0.004);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.085);

      // Soft 2nd harmonic warmth
      const octave = ctx.createOscillator();
      const octaveGain = ctx.createGain();
      octave.type = 'sine';
      octave.frequency.setValueAtTime(freq * 2.0, t0);

      octaveGain.gain.setValueAtTime(0.0001, t0);
      octaveGain.gain.exponentialRampToValueAtTime(peakGain * 0.18, t0 + 0.008);
      octaveGain.gain.exponentialRampToValueAtTime(0.0001, t0 + decaySec * 0.48);

      fund.connect(fundGain);
      overtone.connect(overtoneGain);
      octave.connect(octaveGain);

      fundGain.connect(masterGain);
      overtoneGain.connect(masterGain);
      octaveGain.connect(masterGain);

      fundGain.connect(roomDelayA);
      octaveGain.connect(roomDelayB);

      fund.start(t0);
      overtone.start(t0);
      octave.start(t0);

      fund.stop(t0 + decaySec + 0.03);
      overtone.stop(t0 + 0.1);
      octave.stop(t0 + decaySec * 0.52);

      activeNodes.push(fund, overtone, octave);
    };

    // Open fifth resolution: G5 (783.99Hz) -> D6 (1174.66Hz) with a whisper G6 (1567.98Hz) harmonic
    playQuartzMarimbaNote(783.99, 0.82, 0.88, 0.16);
    playQuartzMarimbaNote(1174.66, 0.94, 1.05, 0.175);
    playQuartzMarimbaNote(1567.98, 1.04, 0.92, 0.075);

    return {
      stop: (fadeMs = 110) => {
        if (stopped) return;
        stopped = true;
        try {
          const t = ctx.currentTime;
          const fadeSec = Math.max(0.025, fadeMs / 1000);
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
          // Ignore teardown errors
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
