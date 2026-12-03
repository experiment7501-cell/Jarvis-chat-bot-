// Tactile haptic feedback engine supporting native Android amplitude control & perceptual Web Vibration scaling

import { isNativeApp } from './apiConfig';

const HAPTICS_STORAGE_KEY = 'jarvis_haptics_enabled';
const HAPTICS_INTENSITY_KEY = 'jarvis_haptics_intensity_v1';
const DEFAULT_HAPTICS_INTENSITY = 70;

export type NativeHapticDriver = (options: {
  durationMs?: number;
  intensity: number;
  pattern?: number[];
}) => Promise<boolean>;

let nativeHapticDriver: NativeHapticDriver | null = null;
let hapticsEnabledCache: boolean | null = null;
let hapticsIntensityCache: number | null = null;

/**
 * Called once by automationBridge.ts using the single registered AndroidAutomation Capacitor plugin
 * (avoids duplicate registerPlugin('AndroidAutomation') conflicts in Capacitor 7).
 */
export function registerNativeHapticDriver(driver: NativeHapticDriver): void {
  nativeHapticDriver = driver;
}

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

type HapticKind = 'light' | 'medium' | 'success' | 'error' | 'preview';

/**
 * Wide perceptual duration curve for Web Vibration API (which lacks a native amplitude parameter).
 * Produces an unmistakable tactile progression from whisper-light tick (10%) to heavy buzz (100%).
 */
function buildWebPattern(kind: HapticKind, intensityPct: number): number | number[] {
  const norm = Math.max(0, Math.min(1, (intensityPct - 10) / 90));
  const exp = Math.pow(norm, 1.55);

  switch (kind) {
    case 'light':
      // 6ms (10%) -> 16ms (55%) -> 42ms (100%)
      return Math.round(6 + 36 * exp);
    case 'medium':
      // 10ms (10%) -> 30ms (55%) -> 78ms (100%)
      return Math.round(10 + 68 * exp);
    case 'preview':
      // 8ms (10%) -> 38ms (55%) -> 130ms (100%) so slider drag feels immediately distinct
      return Math.round(8 + 122 * exp);
    case 'success': {
      const p1 = Math.round(8 + 38 * exp);
      const p2 = Math.round(10 + 48 * exp);
      return [p1, 38, p2];
    }
    case 'error': {
      const p = Math.round(18 + 64 * exp);
      return [p, 45, p];
    }
  }
}

function buildNativePayload(
  kind: HapticKind,
  intensityPct: number
): { durationMs?: number; pattern?: number[]; intensity: number } {
  switch (kind) {
    case 'light':
      return { durationMs: 14, intensity: intensityPct };
    case 'medium':
      return { durationMs: 24, intensity: intensityPct };
    case 'preview':
      return { durationMs: 36, intensity: intensityPct };
    case 'success':
      return { pattern: [18, 38, 22], intensity: intensityPct };
    case 'error':
      return { pattern: [32, 48, 36], intensity: intensityPct };
  }
}

function vibrateWebFallback(kind: HapticKind, intensityPct: number): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    // Cancel in-flight vibration first so rapid slider ticks respond crisply
    navigator.vibrate(0);
    navigator.vibrate(buildWebPattern(kind, intensityPct));
  } catch {
    // Silently ignore on unsupported or blocked contexts
  }
}

function triggerHaptic(kind: HapticKind, intensityOverride?: number): void {
  if (intensityOverride === undefined && !isHapticsEnabled()) return;
  const intensity = Math.max(
    10,
    Math.min(100, Math.round(intensityOverride ?? getHapticsIntensity()))
  );

  if (isNativeApp()) {
    const payload = buildNativePayload(kind, intensity);
    if (nativeHapticDriver) {
      void nativeHapticDriver(payload).then((ok) => {
        if (!ok) vibrateWebFallback(kind, intensity);
      });
      return;
    }
    // Fallback via Capacitor global plugin bridge if driver wasn't registered yet
    const capPlugin = (
      window as unknown as {
        Capacitor?: {
          Plugins?: {
            AndroidAutomation?: {
              vibrateHaptic?: (opts: {
                durationMs?: number;
                intensity: number;
                pattern?: number[];
              }) => Promise<{ success?: boolean }>;
            };
          };
        };
      }
    ).Capacitor?.Plugins?.AndroidAutomation;
    if (capPlugin?.vibrateHaptic) {
      void capPlugin
        .vibrateHaptic(payload)
        .then((res) => {
          if (!res?.success) vibrateWebFallback(kind, intensity);
        })
        .catch(() => vibrateWebFallback(kind, intensity));
      return;
    }
  }

  vibrateWebFallback(kind, intensity);
}

export const haptics = {
  /** Subtle tick for tab switches, toggles, and sheet interactions */
  light: () => triggerHaptic('light'),
  /** Firm pulse for voice capture start/stop and primary action taps */
  medium: () => triggerHaptic('medium'),
  /** Crisp double-tap confirmation for sending messages or verified actions */
  success: () => triggerHaptic('success'),
  /** Distinct alert buzz for errors, offline blocks, or denied actions */
  error: () => triggerHaptic('error'),
  /** Immediate tactile preview when adjusting the vibration intensity slider */
  preview: (intensityPct?: number) =>
    triggerHaptic('preview', intensityPct ?? getHapticsIntensity()),
};
