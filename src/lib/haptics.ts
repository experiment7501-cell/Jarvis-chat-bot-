// Tactile haptic feedback engine supporting native Android amplitude control & Web Vibration API

import { registerPlugin } from '@capacitor/core';
import { isNativeApp } from './apiConfig';

const HAPTICS_STORAGE_KEY = 'jarvis_haptics_enabled';
const HAPTICS_INTENSITY_KEY = 'jarvis_haptics_intensity_v1';
const DEFAULT_HAPTICS_INTENSITY = 70;

interface NativeHapticBridge {
  vibrateHaptic(options: {
    durationMs?: number;
    intensity?: number;
    pattern?: number[];
  }): Promise<{ success?: boolean }>;
}

const NativeHapticsPlugin = registerPlugin<NativeHapticBridge>('AndroidAutomation');

let hapticsEnabledCache: boolean | null = null;
let hapticsIntensityCache: number | null = null;

export function isHapticsEnabled(): boolean {
  if (hapticsEnabledCache !== null) return hapticsEnabledCache;
  if (typeof window === 'undefined') return true;
  try {
    const stored = localStorage.getItem(HAPTICS_STORAGE_KEY);
    hapticsEnabledCache = stored === null ? true : stored === 'true';
  } catch {
    hapticsEnabledCache = true;
  }
  return hapticsEnabledCache;
}

export function setHapticsEnabled(enabled: boolean): void {
  hapticsEnabledCache = enabled;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(HAPTICS_STORAGE_KEY, String(enabled));
    } catch {
      // Ignore storage quota errors
    }
  }
}

export function getHapticsIntensity(): number {
  if (hapticsIntensityCache !== null) return hapticsIntensityCache;
  if (typeof window === 'undefined') return DEFAULT_HAPTICS_INTENSITY;
  try {
    const raw = localStorage.getItem(HAPTICS_INTENSITY_KEY);
    if (raw !== null) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed)) {
        hapticsIntensityCache = Math.max(10, Math.min(100, Math.round(parsed)));
        return hapticsIntensityCache;
      }
    }
  } catch {
    // Ignore storage errors
  }
  hapticsIntensityCache = DEFAULT_HAPTICS_INTENSITY;
  return hapticsIntensityCache;
}

export function setHapticsIntensity(percent: number): number {
  const clamped = Math.max(10, Math.min(100, Math.round(percent)));
  hapticsIntensityCache = clamped;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(HAPTICS_INTENSITY_KEY, String(clamped));
    } catch {
      // Ignore storage quota errors
    }
  }
  return clamped;
}

export function getHapticsIntensityLabel(percent: number): string {
  if (percent <= 30) return 'Gentle';
  if (percent <= 60) return 'Soft';
  if (percent <= 85) return 'Medium';
  return 'Strong';
}

function scaleWebPattern(pattern: number | number[], intensityPct: number): number | number[] {
  const scale = 0.42 + 0.98 * (intensityPct / 100);
  if (typeof pattern === 'number') {
    return Math.max(5, Math.round(pattern * scale));
  }
  return pattern.map((ms, idx) => (idx % 2 === 0 ? Math.max(5, Math.round(ms * scale)) : ms));
}

function triggerVibration(pattern: number | number[], intensityOverride?: number): void {
  if (intensityOverride === undefined && !isHapticsEnabled()) return;
  const intensity = Math.max(
    10,
    Math.min(100, Math.round(intensityOverride ?? getHapticsIntensity()))
  );

  if (isNativeApp()) {
    const opts =
      typeof pattern === 'number'
        ? { durationMs: pattern, intensity }
        : { pattern, intensity };
    void NativeHapticsPlugin.vibrateHaptic(opts).catch(() => {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(scaleWebPattern(pattern, intensity));
        } catch {
          // ignore
        }
      }
    });
    return;
  }

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(scaleWebPattern(pattern, intensity));
    } catch {
      // Silently ignore on unsupported or blocked contexts
    }
  }
}

export const haptics = {
  /** Subtle tick for tab switches, toggles, and sheet interactions */
  light: () => triggerVibration(12),
  /** Firm pulse for voice capture start/stop and primary action taps */
  medium: () => triggerVibration(22),
  /** Crisp double-tap confirmation for sending messages or verified actions */
  success: () => triggerVibration([16, 40, 16]),
  /** Distinct alert buzz for errors, offline blocks, or denied actions */
  error: () => triggerVibration([30, 50, 30]),
  /** Immediate tactile preview when adjusting the vibration intensity slider */
  preview: (intensityPct?: number) => triggerVibration(24, intensityPct ?? getHapticsIntensity()),
};
