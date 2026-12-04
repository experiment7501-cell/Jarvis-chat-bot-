import React, { useCallback, useEffect, useId, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { SplashScreen } from '@capacitor/splash-screen';
import { isNativeApp } from '../lib/apiConfig';
import { haptics } from '../lib/haptics';
import { EASE_OUT_EXPO } from '../lib/motion';
import {
  playJarvisLaunchIntroSound,
  type LaunchIntroSoundController,
} from '../lib/soundEffects';

export interface JarvisLaunchIntroProps {
  soundEnabled: boolean;
  onComplete: () => void;
}

const INTRO_TOTAL_DURATION_MS = 2180;
const REDUCED_MOTION_DURATION_MS = 780;
const SKIP_GUARD_MS = 300;

export const JarvisLaunchIntro: React.FC<JarvisLaunchIntroProps> = ({
  soundEnabled,
  onComplete,
}) => {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const gradPrefix = useId().replace(/:/g, '');
  const mountedAtRef = useRef<number>(Date.now());
  const completedRef = useRef<boolean>(false);
  const soundControllerRef = useRef<LaunchIntroSoundController | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const finishIntro = useCallback((earlySkip: boolean) => {
    if (completedRef.current) return;
    completedRef.current = true;
    if (earlySkip) {
      soundControllerRef.current?.stop(120);
    }
    onCompleteRef.current();
  }, []);

  useEffect(() => {
    mountedAtRef.current = Date.now();
    completedRef.current = false;

    // Dismiss Android native splash on the very first painted animation frame
    // while our intro stage is already covering 100% of the screen.
    const rafId = window.requestAnimationFrame(() => {
      if (isNativeApp()) {
        void SplashScreen.hide({ fadeOutDuration: 110 }).catch(() => {});
      }
    });

    if (soundEnabled) {
      soundControllerRef.current = playJarvisLaunchIntroSound();
    }

    // Choreographed tactile haptic beats synced to the audio envelope:
    // - 340ms: Gentle core ignition pulse
    // - 1080ms: Crisp crystal triad lock-in confirmation
    const ignitionHapticTimer = window.setTimeout(() => {
      if (!completedRef.current) {
        haptics.light();
      }
    }, 340);

    const crystalLockHapticTimer = window.setTimeout(() => {
      if (!completedRef.current && !prefersReducedMotion) {
        haptics.success();
      }
    }, 1080);

    const totalMs = prefersReducedMotion
      ? REDUCED_MOTION_DURATION_MS
      : INTRO_TOTAL_DURATION_MS;

    const finishTimer = window.setTimeout(() => {
      finishIntro(false);
    }, totalMs);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(ignitionHapticTimer);
      window.clearTimeout(crystalLockHapticTimer);
      window.clearTimeout(finishTimer);
      soundControllerRef.current?.stop(110);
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
      aria-label="Starting JARVIS AI Assistant"
      onPointerDown={handleStagePointerDown}
      initial={{ opacity: 1, scale: 1 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{
        opacity: 0,
        scale: prefersReducedMotion ? 1 : 1.045,
        transition: { duration: 0.34, ease: EASE_OUT_EXPO },
      }}
      className="fixed inset-0 z-[260] cotton-canvas flex flex-col items-center justify-center overflow-hidden select-none cursor-pointer"
    >
      {/* Warm Atmospheric Radial Aura */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, scale: 0.72 }}
        animate={
          prefersReducedMotion
            ? { opacity: 0.85, scale: 1 }
            : { opacity: [0, 0.95, 0.82], scale: [0.72, 1.08, 1] }
        }
        transition={{ duration: 1.55, ease: EASE_OUT_EXPO }}
        className="pointer-events-none absolute w-[340px] h-[340px] sm:w-[400px] sm:h-[400px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(220,85,55,0.18) 0%, rgba(44,103,105,0.13) 44%, rgba(56,189,248,0.06) 66%, transparent 78%)',
        }}
      />

      {/* Twin Expanding Crystal Lock-In Shockwave Rings at t = 1.02s */}
      {!prefersReducedMotion && (
        <>
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.76 }}
            animate={{
              opacity: [0, 0.58, 0],
              scale: [0.78, 1.62, 1.92],
            }}
            transition={{
              delay: 0.98,
              duration: 0.96,
              ease: EASE_OUT_EXPO,
            }}
            className="pointer-events-none absolute w-40 h-40 rounded-full border border-[#DC5537]/40 dark:border-[#F38660]/45"
          />
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.76 }}
            animate={{
              opacity: [0, 0.42, 0],
              scale: [0.78, 1.48, 1.76],
            }}
            transition={{
              delay: 1.1,
              duration: 0.92,
              ease: EASE_OUT_EXPO,
            }}
            className="pointer-events-none absolute w-40 h-40 rounded-full border border-[#2C6769]/38 dark:border-[#63BEB9]/42"
          />
        </>
      )}

      {/* Center Stage: Sculpted Neural Core + Precision Telemetry Rings */}
      <div className="relative flex flex-col items-center">
        <div className="relative w-44 h-44 flex items-center justify-center">
          {/* Outer Architectural Telemetry SVG Rings */}
          <svg
            viewBox="0 0 180 180"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full"
          >
            <defs>
              <linearGradient
                id={`${gradPrefix}-orbital-grad`}
                x1="18"
                y1="18"
                x2="162"
                y2="162"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#F4845B" />
                <stop offset="52%" stopColor="#2C6769" />
                <stop offset="100%" stopColor="#38BDF8" />
              </linearGradient>
              <linearGradient
                id={`${gradPrefix}-inner-grad`}
                x1="150"
                y1="30"
                x2="30"
                y2="150"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#63BEB9" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#DC5537" stopOpacity="0.85" />
              </linearGradient>
            </defs>

            {/* Subtle Base Guide Track */}
            <circle
              cx="90"
              cy="90"
              r="78"
              stroke="currentColor"
              strokeWidth="1"
              className="text-[#1F1B18]/[0.07] dark:text-[#F4EEE6]/[0.09]"
            />

            {/* Cardinal Telemetry Calibration Ticks */}
            <motion.g
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.25, duration: 0.55, ease: EASE_OUT_EXPO }}
              style={{ transformOrigin: '90px 90px' }}
              className="text-[#6B6259]/55 dark:text-[#A89C8E]/60"
            >
              <line x1="90" y1="6" x2="90" y2="13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="90" y1="167" x2="90" y2="174" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="6" y1="90" x2="13" y2="90" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="167" y1="90" x2="174" y2="90" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </motion.g>

            {/* Primary Neural Telemetry Ring (Path Draw + Gentle Rotation) */}
            <motion.circle
              cx="90"
              cy="90"
              r="78"
              stroke={`url(#${gradPrefix}-orbital-grad)`}
              strokeWidth="2"
              strokeLinecap="round"
              initial={
                prefersReducedMotion
                  ? { pathLength: 1, opacity: 0.85, rotate: -90 }
                  : { pathLength: 0, opacity: 0.2, rotate: -135 }
              }
              animate={{
                pathLength: 1,
                opacity: 0.92,
                rotate: -45,
              }}
              transition={{
                delay: 0.14,
                duration: 0.96,
                ease: EASE_OUT_EXPO,
              }}
              style={{ transformOrigin: '90px 90px' }}
            />

            {/* Counter-Rotating Inner Segmented Compass Ring */}
            <motion.circle
              cx="90"
              cy="90"
              r="67"
              stroke={`url(#${gradPrefix}-inner-grad)`}
              strokeWidth="1.35"
              strokeDasharray="10 8"
              strokeLinecap="round"
              initial={
                prefersReducedMotion
                  ? { opacity: 0.65, rotate: 0 }
                  : { opacity: 0, rotate: 52, scale: 0.92 }
              }
              animate={{
                opacity: 0.72,
                rotate: 0,
                scale: 1,
              }}
              transition={{
                delay: 0.32,
                duration: 0.95,
                ease: EASE_OUT_EXPO,
              }}
              style={{ transformOrigin: '90px 90px' }}
            />
          </svg>

          {/* Sculpted Neo-Clay Core Sphere */}
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 0, scale: 0.96 }
                : { opacity: 0, scale: 0.62, y: 8 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1, scale: 1, y: 0 }
                : {
                    opacity: 1,
                    scale: [0.62, 1.045, 1],
                    y: 0,
                  }
            }
            transition={{
              duration: 0.78,
              times: [0, 0.72, 1],
              ease: EASE_OUT_EXPO,
            }}
            className="relative w-28 h-28 rounded-full clay-orb-soft flex items-center justify-center overflow-hidden border border-white/90 dark:border-[#F4EEE6]/14 bg-gradient-to-br from-[#FFFDFB] via-[#F7F1E7] to-[#E6DDD0] dark:from-[#362E27] dark:via-[#26201B] dark:to-[#191411]"
          >
            {/* Diagonal Specular Sheen Sweep across the Sculpted Clay Core */}
            {!prefersReducedMotion && (
              <motion.div
                aria-hidden="true"
                initial={{ x: '-145%', opacity: 0 }}
                animate={{ x: '145%', opacity: [0, 0.85, 0] }}
                transition={{
                  delay: 0.56,
                  duration: 0.82,
                  ease: EASE_OUT_EXPO,
                }}
                className="pointer-events-none absolute inset-0 -skew-x-12 bg-gradient-to-r from-transparent via-white/70 dark:via-[#FFF4E6]/22 to-transparent"
              />
            )}

            {/* Inner Recessed Instrument Well */}
            <div className="relative w-[82px] h-[82px] rounded-full clay-inset flex items-center justify-center">
              {/* Animated Signature JARVIS Emblem */}
              <svg
                width={52}
                height={52}
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                className="text-[#1F1B18] dark:text-[#F4EEE6] overflow-visible"
              >
                {/* Outer Precision Ring */}
                <motion.circle
                  cx="12"
                  cy="12"
                  r="8.5"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  initial={
                    prefersReducedMotion
                      ? { pathLength: 1, opacity: 1 }
                      : { pathLength: 0, opacity: 0.3, rotate: -90 }
                  }
                  animate={{ pathLength: 1, opacity: 1, rotate: 0 }}
                  transition={{
                    delay: 0.24,
                    duration: 0.78,
                    ease: EASE_OUT_EXPO,
                  }}
                  style={{ transformOrigin: '12px 12px' }}
                />

                {/* Top & Bottom Vertical Alignment Ticks */}
                <motion.path
                  d="M12 1.75V4.25M12 19.75V22.25"
                  stroke="currentColor"
                  strokeWidth="1.85"
                  strokeLinecap="round"
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1, scaleY: 1 }
                      : { opacity: 0, scaleY: 0.35 }
                  }
                  animate={{ opacity: 1, scaleY: 1 }}
                  transition={{
                    delay: 0.62,
                    duration: 0.48,
                    ease: EASE_OUT_EXPO,
                  }}
                  style={{ transformOrigin: '12px 12px' }}
                />

                {/* Soft Luminous Halo Behind Neural Iris */}
                <motion.circle
                  cx="12"
                  cy="12"
                  r="4.7"
                  fill="#38BDF8"
                  initial={{ opacity: 0, scale: 0.3 }}
                  animate={
                    prefersReducedMotion
                      ? { opacity: 0.24, scale: 1 }
                      : { opacity: [0, 0.46, 0.24], scale: [0.3, 1.32, 1] }
                  }
                  transition={{
                    delay: 0.86,
                    duration: 0.68,
                    ease: EASE_OUT_EXPO,
                  }}
                  style={{ transformOrigin: '12px 12px' }}
                />

                {/* Center Luminous Cyan Neural Iris */}
                <motion.circle
                  cx="12"
                  cy="12"
                  r="2.85"
                  fill="#38BDF8"
                  initial={{ opacity: 0, scale: 0.2 }}
                  animate={
                    prefersReducedMotion
                      ? { opacity: 1, scale: 1 }
                      : { opacity: 1, scale: [0.2, 1.24, 1] }
                  }
                  transition={{
                    delay: 0.82,
                    duration: 0.56,
                    ease: EASE_OUT_EXPO,
                  }}
                  style={{ transformOrigin: '12px 12px' }}
                />
              </svg>
            </div>
          </motion.div>
        </div>

        {/* Masked Editorial Brand Wordmark & Neural Telemetry Status */}
        <div className="mt-6 flex flex-col items-center text-center">
          <div className="overflow-hidden px-3 py-0.5">
            <motion.h1
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 22, letterSpacing: '0.26em' }
              }
              animate={{
                opacity: 1,
                y: 0,
                letterSpacing: '0.18em',
              }}
              transition={{
                delay: 0.72,
                duration: 0.68,
                ease: EASE_OUT_EXPO,
              }}
              className="font-display text-2xl sm:text-[28px] font-bold text-[#1F1B18] dark:text-[#F4EEE6] pl-[0.18em]"
            >
              JARVIS
            </motion.h1>
          </div>

          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 8 }
            }
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: 0.94,
              duration: 0.54,
              ease: EASE_OUT_EXPO,
            }}
            className="mt-2 inline-flex items-center gap-2 px-3 py-1 rounded-full clay-surface-soft"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#2C6769] dark:bg-[#63BEB9] animate-pulse" />
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-[#6B6259] dark:text-[#A89C8E]">
              NEURAL CORE · ONLINE
            </span>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
};
