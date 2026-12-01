// Tactile haptic feedback engine for mobile devices using Web Vibration API

const HAPTICS_STORAGE_KEY = 'jarvis_haptics_enabled';

let hapticsEnabledCache: boolean | null = null;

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

function triggerVibration(pattern: number | number[]): void {
  if (!isHapticsEnabled()) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Silently ignore on unsupported or blocked contexts
    }
  }
}

export const haptics = {
  /** Subtle 10ms tick for tab switches, toggles, and sheet interactions */
  light: () => triggerVibration(10),
  /** Firm 20ms pulse for voice capture start/stop and primary action taps */
  medium: () => triggerVibration(20),
  /** Crisp double-tap confirmation for sending messages or verified actions */
  success: () => triggerVibration([15, 40, 15]),
  /** Distinct alert buzz for errors, offline blocks, or denied actions */
  error: () => triggerVibration([30, 50, 30]),
};
