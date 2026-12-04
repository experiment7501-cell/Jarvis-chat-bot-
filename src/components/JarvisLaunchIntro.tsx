import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { SplashScreen } from '@capacitor/splash-screen';
import { isNativeApp } from '../lib/apiConfig';
import { haptics } from '../lib/haptics';
import {
  playJarvisLaunchIntroSound,
  type LaunchIntroSoundController,
} from '../lib/soundEffects';
import type { LaunchIntroPhase } from './VoiceHub';

export interface JarvisLaunchIntroProps {
  soundEnabled: boolean;
  onPhaseChange: (phase: LaunchIntroPhase) => void;
}

/**
 * Headless Launch Choreography Director:
 * Drives the 3-beat physical launch timeline ('boot' -> 'lock' -> 'ready' -> 'done'),
 * synchronized Tactile Clay & Quartz Web Audio signature, haptic beats, and native
 * Android SplashScreen dismissal directly on the real live JARVIS DOM (zero overlay cut).
 */
export const JarvisLaunchIntro: React.FC<JarvisLaunchIntroProps> = ({
  soundEnabled,
  onPhaseChange,
}) => {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const soundControllerRef = useRef<LaunchIntroSoundController | null>(null);
  const onPhaseChangeRef = useRef(onPhaseChange);
  onPhaseChangeRef.current = onPhaseChange;

  useEffect(() => {
    onPhaseChangeRef.current('boot');

    // Dismiss Android native splash on the first painted React frame
    const rafId = window.requestAnimationFrame(() => {
      if (isNativeApp()) {
        void SplashScreen.hide({ fadeOutDuration: 100 }).catch(() => {});
      }
    });

    if (soundEnabled) {
      soundControllerRef.current = playJarvisLaunchIntroSound();
    }

    if (prefersReducedMotion) {
      const quickTimer = window.setTimeout(() => {
        onPhaseChangeRef.current('done');
      }, 360);
      return () => {
        window.cancelAnimationFrame(rafId);
        window.clearTimeout(quickTimer);
        soundControllerRef.current?.stop(90);
        soundControllerRef.current = null;
      };
    }

    // Beat 1 (55ms): Tactile well settlement pulse
    const beat1Timer = window.setTimeout(() => {
      haptics.light();
    }, 55);

    // Beat 2 (780ms): Quartz open-fifth harmonic lock-in -> JARVIS mark morphs into live Mic
    const beat2Timer = window.setTimeout(() => {
      onPhaseChangeRef.current('lock');
      haptics.medium();
    }, 780);

    // Beat 3 (1160ms): Secondary cards (Voice Call, Live Camera, Starter Prompts, Bottom Dock) glide in
    const beat3Timer = window.setTimeout(() => {
      onPhaseChangeRef.current('ready');
    }, 1160);

    // Beat 4 (1950ms): Intro state marks 'done' — every element is already in its exact live state
    const doneTimer = window.setTimeout(() => {
      onPhaseChangeRef.current('done');
    }, 1950);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(beat1Timer);
      window.clearTimeout(beat2Timer);
      window.clearTimeout(beat3Timer);
      window.clearTimeout(doneTimer);
      soundControllerRef.current?.stop(100);
      soundControllerRef.current = null;
    };
  }, [soundEnabled, prefersReducedMotion]);

  return null;
};
