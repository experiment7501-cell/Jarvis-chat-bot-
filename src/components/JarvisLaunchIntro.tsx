import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Mic, Sun, Moon, Users, History, Settings } from 'lucide-react';
import { SplashScreen } from '@capacitor/splash-screen';
import { isNativeApp } from '../lib/apiConfig';
import { haptics } from '../lib/haptics';
import { EASE_FLUID, EASE_OUT_EXPO, SPRING_GENTLE, SPRING_SMOOTH, SPRING_SNAPPY } from '../lib/motion';
import {
  playJarvisLaunchIntroSound,
  type LaunchIntroSoundController,
} from '../lib/soundEffects';
import { JarvisMark } from './JarvisMark';

export interface JarvisLaunchIntroProps {
  soundEnabled: boolean;
  userName?: string | null;
  isDark?: boolean;
  onComplete: () => void;
}

const INTRO_TOTAL_DURATION_MS = 2120;
const REDUCED_MOTION_DURATION_MS = 740;
const SKIP_GUARD_MS = 280;

/**
 * Spatial Continuity Launch Choreography for JARVIS:
 * Uses the exact same architectural anatomy, proportions, and Neo-Clay surfaces as the real
 * JARVIS interface (52px top header bar, `w-44 h-44 clay-inset` recessed well, `w-32 h-32
 * clay-btn-primary clay-orb` terracotta sphere, and `cotton-glass-dock` bottom bar) so the
 * launch transition feels like the real hardware interface physically assembling and waking up,
 * with zero AI-generated sci-fi HUD clichés.
 */
export const JarvisLaunchIntro: React.FC<JarvisLaunchIntroProps> = ({
  soundEnabled,
  userName = null,
  isDark = false,
  onComplete,
}) => {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [phase, setPhase] = useState<'boot' | 'lock' | 'ready'>('boot');
  const mountedAtRef = useRef<number>(Date.now());
  const completedRef = useRef<boolean>(false);
  const soundControllerRef = useRef<LaunchIntroSoundController | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const greetingName = userName?.trim() || 'Sir';

  const finishIntro = useCallback((earlySkip: boolean) => {
    if (completedRef.current) return;
    completedRef.current = true;
    if (earlySkip) {
      soundControllerRef.current?.stop(100);
    }
    onCompleteRef.current();
  }, []);

  useEffect(() => {
    mountedAtRef.current = Date.now();
    completedRef.current = false;

    // Hide native Android splash on the very first painted frame while this identical
    // cotton-canvas shell is already covering the viewport.
    const rafId = window.requestAnimationFrame(() => {
      if (isNativeApp()) {
        void SplashScreen.hide({ fadeOutDuration: 100 }).catch(() => {});
      }
    });

    if (soundEnabled) {
      soundControllerRef.current = playJarvisLaunchIntroSound();
    }

    // Beat 1 (60ms): Tactile well settlement pulse
    const beat1Timer = window.setTimeout(() => {
      if (!completedRef.current) {
        haptics.light();
      }
    }, 60);

    // Beat 2 (820ms): Quartz open-fifth harmonic lock-in -> emblem transforms to live Mic
    const beat2Timer = window.setTimeout(() => {
      if (!completedRef.current) {
        setPhase('lock');
        if (!prefersReducedMotion) {
          haptics.medium();
        }
      }
    }, 820);

    // Beat 3 (1280ms): Ready status settlement before seamless dissolve into live VoiceHub
    const beat3Timer = window.setTimeout(() => {
      if (!completedRef.current) {
        setPhase('ready');
      }
    }, 1280);

    const totalMs = prefersReducedMotion
      ? REDUCED_MOTION_DURATION_MS
      : INTRO_TOTAL_DURATION_MS;

    const finishTimer = window.setTimeout(() => {
      finishIntro(false);
    }, totalMs);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(beat1Timer);
      window.clearTimeout(beat2Timer);
      window.clearTimeout(beat3Timer);
      window.clearTimeout(finishTimer);
      soundControllerRef.current?.stop(100);
      soundControllerRef.current = null;
    };
  }, [soundEnabled, prefersReducedMotion, finishIntro]);

  const handleStagePointerDown = () => {
    if (Date.now() - mountedAtRef.current < SKIP_GUARD_MS) return;
    finishIntro(true);
  };

  return (
    <motion.div
      role="status"
      aria-label="Starting JARVIS"
      onPointerDown={handleStagePointerDown}
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{
        opacity: 0,
        transition: { duration: 0.26, ease: EASE_FLUID },
      }}
      className="fixed inset-0 z-[260] h-[100dvh] w-full cotton-canvas text-[#1F1B18] dark:text-[#F4EEE6] flex flex-col justify-between overflow-hidden select-none cursor-pointer"
    >
      {/* Top 52px Native Header Mirror — slides into exact position of the real App.tsx header */}
      <motion.header
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.14, duration: 0.42, ease: EASE_OUT_EXPO }}
        className="shrink-0 pt-safe bg-[#F6F2EA] dark:bg-[#191512] border-b border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.09]"
      >
        <div className="h-[52px] max-w-7xl mx-auto px-3 sm:px-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-h-[44px] pr-2">
            <motion.div
              initial={prefersReducedMotion ? { scale: 1 } : { scale: 0.84, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.18, ...SPRING_SNAPPY }}
              className="w-8 h-8 rounded-xl clay-btn-primary flex items-center justify-center shrink-0"
            >
              <JarvisMark size={16} />
            </motion.div>
            <motion.span
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.24, duration: 0.36, ease: EASE_OUT_EXPO }}
              className="font-display text-sm font-bold tracking-[0.12em] text-[#1F1B18] dark:text-[#F4EEE6]"
            >
              JARVIS
            </motion.span>
          </div>

          {/* Right Header Action Pills Mirror */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.34, duration: 0.38, ease: EASE_OUT_EXPO }}
            className="flex items-center gap-1.5"
          >
            <div className="min-h-[40px] min-w-[40px] rounded-xl clay-btn-soft flex items-center justify-center text-[#5A5148] dark:text-[#F0B46B]">
              {isDark ? <Sun size={17} /> : <Moon size={17} />}
            </div>
            <div className="min-h-[40px] min-w-[40px] rounded-xl clay-btn-soft flex items-center justify-center text-[#5A5148] dark:text-[#C9BEB0]">
              <Users size={17} />
            </div>
            <div className="min-h-[40px] min-w-[40px] rounded-xl clay-btn-soft flex items-center justify-center text-[#5A5148] dark:text-[#C9BEB0]">
              <History size={17} />
            </div>
            <div className="min-h-[40px] min-w-[40px] rounded-xl clay-btn-soft flex items-center justify-center text-[#5A5148] dark:text-[#C9BEB0]">
              <Settings size={17} />
            </div>
          </motion.div>
        </div>
      </motion.header>

      {/* Center Stage: Matches VoiceHub's exact layout geometry (Greeting + w-44 h-44 Clay Cradle + w-32 h-32 Clay Orb) */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6">
        {/* Editorial Greeting & Live Acoustic Telemetry Subtitle */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.22, duration: 0.46, ease: EASE_OUT_EXPO }}
          className="text-center mb-7 transform-gpu"
        >
          <h1 className="font-display text-2xl sm:text-[28px] font-semibold tracking-tight text-[#1F1B18] dark:text-[#F4EEE6] [text-wrap:balance]">
            Good to see you, {greetingName}
          </h1>
          <div className="h-5 mt-1 flex items-center justify-center overflow-hidden relative">
            <motion.p
              key={phase}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
              className="text-sm text-[#6B6259] dark:text-[#A89C8E] flex items-center gap-2"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${
                  phase === 'boot'
                    ? 'bg-[#DC5537]'
                    : 'bg-[#2C6769] dark:bg-[#63BEB9]'
                }`}
              />
              <span>
                {phase === 'boot'
                  ? 'Calibrating voice & memory...'
                  : 'Ready when you are'}
              </span>
            </motion.p>
          </div>
        </motion.div>

        {/* Exact VoiceHub Orb Assembly: w-44 h-44 clay-inset well + w-32 h-32 clay-btn-primary clay-orb */}
        <div className="relative flex items-center justify-center transform-gpu">
          {/* Ambient Breathing Ring (Identical to VoiceHub's idle ring) */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.16, duration: 0.6, ease: EASE_OUT_EXPO }}
            className="absolute w-48 h-48 rounded-full border border-[#DC5537]/16 bg-radial from-[#EE7952]/10 to-transparent pointer-events-none orb-ambient-ring"
          />

          {/* Single Acoustic Ripple Ring synced to the 0.82s Quartz Open-Fifth Chime */}
          {!prefersReducedMotion && (
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0, scale: 0.88 }}
              animate={{
                opacity: [0, 0.48, 0],
                scale: [0.9, 1.24, 1.34],
              }}
              transition={{
                delay: 0.82,
                duration: 0.88,
                ease: EASE_OUT_EXPO,
              }}
              className="absolute w-48 h-48 rounded-full border-2 border-[#DC5537]/38 dark:border-[#F38660]/40 pointer-events-none"
            />
          )}

          {/* Outer Sculpted Clay Halo Cradle (w-44 h-44 clay-inset — identical to VoiceHub) */}
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 1, scale: 1 }
                : { opacity: 0, scale: 0.88 }
            }
            animate={{ opacity: 1, scale: 1 }}
            transition={SPRING_GENTLE}
            className="w-44 h-44 rounded-full clay-inset flex items-center justify-center p-4 relative z-10"
          >
            {/* Precision Hairline Calibration Arc Around the Inner Well Rim */}
            <svg
              viewBox="0 0 156 156"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none absolute inset-2.5 w-[calc(100%-20px)] h-[calc(100%-20px)]"
            >
              <motion.circle
                cx="78"
                cy="78"
                r="72"
                stroke="currentColor"
                strokeWidth="1.35"
                strokeLinecap="round"
                className="text-[#2C6769]/45 dark:text-[#63BEB9]/50"
                initial={
                  prefersReducedMotion
                    ? { pathLength: 1, opacity: 0 }
                    : { pathLength: 0, opacity: 0.75, rotate: -90 }
                }
                animate={{
                  pathLength: [0, 1, 1],
                  opacity: [0.75, 0.75, 0],
                  rotate: -90,
                }}
                transition={{
                  duration: 1.32,
                  times: [0, 0.64, 1],
                  ease: EASE_OUT_EXPO,
                }}
                style={{ transformOrigin: '78px 78px' }}
              />
            </svg>

            {/* Plush 3D Terracotta Clay Orb (w-32 h-32 clay-btn-primary clay-orb — identical to VoiceHub) */}
            <motion.div
              initial={
                prefersReducedMotion
                  ? { scale: 1, opacity: 1 }
                  : { scale: 0.78, opacity: 0, y: 4 }
              }
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ delay: 0.08, ...SPRING_SMOOTH }}
              className="w-32 h-32 rounded-full clay-btn-primary clay-orb flex flex-col items-center justify-center relative overflow-hidden"
            >
              {/* Soft Specular Highlight Pass */}
              {!prefersReducedMotion && (
                <motion.div
                  aria-hidden="true"
                  initial={{ x: '-140%', opacity: 0 }}
                  animate={{ x: '140%', opacity: [0, 0.42, 0] }}
                  transition={{
                    delay: 0.46,
                    duration: 0.72,
                    ease: EASE_OUT_EXPO,
                  }}
                  className="pointer-events-none absolute inset-0 -skew-x-12 bg-gradient-to-r from-transparent via-white/55 to-transparent"
                />
              )}

              {/* Center Icon Choreography: Precision Emblem -> Live Microphone at t = 0.82s */}
              <div className="relative h-7 flex items-center justify-center">
                {phase === 'boot' ? (
                  <motion.div
                    key="intro-jarvis-mark"
                    initial={{ opacity: 0, scale: 0.82 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.86 }}
                    transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                    className="flex items-center justify-center text-[#FFFDF9]"
                  >
                    <JarvisMark size={30} />
                  </motion.div>
                ) : (
                  <motion.span
                    key="intro-mic-ready"
                    initial={{ opacity: 0, scale: 0.82, y: 3 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={SPRING_SNAPPY}
                    className="flex items-center justify-center text-[#FFFDF9]"
                  >
                    <Mic size={30} strokeWidth={1.9} />
                  </motion.span>
                )}
              </div>

              <motion.span
                key={phase === 'boot' ? 'label-boot' : 'label-ready'}
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                className="mt-1.5 text-xs font-semibold tracking-tight text-white/95"
              >
                {phase === 'boot' ? 'JARVIS' : 'Tap to Speak'}
              </motion.span>
            </motion.div>
          </motion.div>
        </div>

        {/* Lower Caption Slot Spacer (Matches VoiceHub's min-h-[64px] spacing so the orb sits at the exact vertical pixel) */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.4 }}
          className="w-full max-w-md mt-7 min-h-[64px] flex items-center justify-center"
        >
          <p className="text-xs text-[#7D7369] dark:text-[#9A8E80] text-center">
            Swipe left for keyboard chat, or launch a live session below
          </p>
        </motion.div>
      </div>

      {/* Bottom Dock Continuity Cushion (Matches GlassCottonDock safe-area footprint) */}
      <div className="shrink-0 pb-safe px-4 pt-1.5 pb-2.5 pointer-events-none opacity-0" aria-hidden="true">
        <div className="max-w-md mx-auto h-[62px]" />
      </div>
    </motion.div>
  );
};
