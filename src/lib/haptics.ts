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

type HapticKind = 'tap' | 'light' | 'medium' | 'success' | 'error' | 'preview';

const UNIFIED_NATIVE_TAP_MS = 32;
let lastHapticTriggeredAt = 0;

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

/**
 * Unified perceptual duration curve for Web Vibration API (which lacks a native amplitude parameter).
 * Slider preview and every button tap share the exact same pulse so tapping any button feels
 * identical to the intensity configured on the slider.
 */
function buildWebPattern(kind: HapticKind, intensityPct: number): number | number[] {
  const norm = Math.max(0, Math.min(1, (intensityPct - 10) / 90));
  const exp = Math.pow(norm, 1.55);
  // 8ms (10%) -> 38ms (55%) -> 106ms (100%)
  const unifiedTapMs = Math.round(8 + 98 * exp);

  switch (kind) {
    case 'tap':
    case 'light':
    case 'medium':
    case 'preview':
      return unifiedTapMs;
    case 'success':
      return [unifiedTapMs, 42, unifiedTapMs];
    case 'error': {
      const alertMs = Math.min(140, Math.round(unifiedTapMs * 1.15));
      return [alertMs, 48, alertMs];
    }
  }
}

function buildNativePayload(
  kind: HapticKind,
  intensityPct: number
): { durationMs?: number; pattern?: number[]; intensity: number } {
  switch (kind) {
    case 'tap':
    case 'light':
    case 'medium':
    case 'preview':
      // Slider preview and every button tap send the exact same duration & intensity to Android Vibrator
      return { durationMs: UNIFIED_NATIVE_TAP_MS, intensity: intensityPct };
    case 'success':
      return {
        pattern: [UNIFIED_NATIVE_TAP_MS, 42, UNIFIED_NATIVE_TAP_MS],
        intensity: intensityPct,
      };
    case 'error':
      return { pattern: [36, 48, 36], intensity: intensityPct };
  }
}

function vibrateWebFallback(kind: HapticKind, intensityPct: number): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    // Cancel in-flight vibration first so rapid taps and slider drags respond crisply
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
  lastHapticTriggeredAt = nowMs();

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

const INTERACTIVE_BUTTON_SELECTOR =
  'button, [role="button"], [role="switch"], [role="tab"], [role="option"], a[href], summary';

function findInteractiveButtonTarget(event: Event): HTMLElement | null {
  if (typeof event.composedPath === 'function') {
    for (const node of event.composedPath()) {
      if (node instanceof HTMLElement && node.matches(INTERACTIVE_BUTTON_SELECTOR)) {
        return node;
      }
    }
  }
  const raw = event.target;
  const el = raw instanceof Element ? raw : raw instanceof Node ? raw.parentElement : null;
  return el ? (el.closest(INTERACTIVE_BUTTON_SELECTOR) as HTMLElement | null) : null;
}

function isInteractiveDisabled(el: HTMLElement): boolean {
  return Boolean(
    (el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true'
  );
}

/**
 * Installs app-wide tactile button feedback so EVERY button tap across the entire app:
 * 1) Visibly depresses immediately on touch/press with a minimum tactile dwell (.btn-pressed),
 *    canceling cleanly if the gesture turns into a scroll; and
 * 2) Fires the exact same haptic vibration configured on the Haptics intensity slider,
 *    deduplicated against buttons that explicitly call haptics.* inside React onClick.
 */
export function installGlobalButtonHaptics(): () => void {
  if (typeof document === 'undefined') return () => {};

  const MIN_PRESS_DWELL_MS = 115;
  const releaseTimers = new WeakMap<HTMLElement, number>();
  let activePressedEl: HTMLElement | null = null;
  let activePressedAt = 0;
  let downX = 0;
  let downY = 0;

  const clearScheduledRelease = (el: HTMLElement) => {
    const existing = releaseTimers.get(el);
    if (existing !== undefined) {
      window.clearTimeout(existing);
      releaseTimers.delete(el);
    }
  };

  const releasePressedElement = (el: HTMLElement, immediate = false) => {
    clearScheduledRelease(el);
    if (immediate) {
      el.classList.remove('btn-pressed');
      return;
    }
    const elapsed = nowMs() - activePressedAt;
    const remaining = Math.max(0, MIN_PRESS_DWELL_MS - elapsed);
    if (remaining <= 0) {
      el.classList.remove('btn-pressed');
      return;
    }
    const timer = window.setTimeout(() => {
      releaseTimers.delete(el);
      el.classList.remove('btn-pressed');
    }, remaining);
    releaseTimers.set(el, timer);
  };

  const handlePointerDown = (event: PointerEvent) => {
    if (event.button > 0) return;
    const interactive = findInteractiveButtonTarget(event);
    if (!interactive || isInteractiveDisabled(interactive)) return;

    if (activePressedEl && activePressedEl !== interactive) {
      releasePressedElement(activePressedEl, true);
    }
    clearScheduledRelease(interactive);
    interactive.classList.add('btn-pressed');
    activePressedEl = interactive;
    activePressedAt = nowMs();
    downX = event.clientX;
    downY = event.clientY;
  };

  const handlePointerMove = (event: PointerEvent) => {
    if (!activePressedEl) return;
    const dx = event.clientX - downX;
    const dy = event.clientY - downY;
    // User is scrolling/dragging rather than tapping -> cancel visual press cleanly
    if (dx * dx + dy * dy > 100) {
      releasePressedElement(activePressedEl, true);
      activePressedEl = null;
    }
  };

  const handlePointerRelease = () => {
    if (!activePressedEl) return;
    const el = activePressedEl;
    activePressedEl = null;
    releasePressedElement(el, false);
  };

  const handleGlobalClick = (event: MouseEvent) => {
    const interactive = findInteractiveButtonTarget(event);
    if (!interactive || isInteractiveDisabled(interactive)) return;

    // Ensure keyboard activations or ultra-fast taps also display the 3D press-down animation
    if (!interactive.classList.contains('btn-pressed')) {
      clearScheduledRelease(interactive);
      interactive.classList.add('btn-pressed');
      const timer = window.setTimeout(() => {
        releaseTimers.delete(interactive);
        interactive.classList.remove('btn-pressed');
      }, MIN_PRESS_DWELL_MS);
      releaseTimers.set(interactive, timer);
    }

    if (!isHapticsEnabled()) return;
    if (
      interactive.hasAttribute('data-no-global-haptic') ||
      interactive.closest('[data-no-global-haptic="true"]')
    ) {
      return;
    }
    // Skip if the button's own onClick handler already fired a haptic during this tap
    if (nowMs() - lastHapticTriggeredAt < 75) {
      return;
    }
    triggerHaptic('tap');
  };

  document.addEventListener('pointerdown', handlePointerDown, { passive: true });
  document.addEventListener('pointermove', handlePointerMove, { passive: true });
  document.addEventListener('pointerup', handlePointerRelease, { passive: true });
  document.addEventListener('pointercancel', handlePointerRelease, { passive: true });
  document.addEventListener('click', handleGlobalClick, false);

  return () => {
    if (activePressedEl) {
      releasePressedElement(activePressedEl, true);
      activePressedEl = null;
    }
    document.removeEventListener('pointerdown', handlePointerDown);
    document.removeEventListener('pointermove', handlePointerMove);
    document.removeEventListener('pointerup', handlePointerRelease);
    document.removeEventListener('pointercancel', handlePointerRelease);
    document.removeEventListener('click', handleGlobalClick, false);
  };
}

export const haptics = {
  /** Unified button tap vibration matching the slider's exact intensity */
  tap: () => triggerHaptic('tap'),
  /** Unified tap pulse for tab switches, toggles, and sheet interactions */
  light: () => triggerHaptic('light'),
  /** Unified tap pulse for primary action taps */
  medium: () => triggerHaptic('medium'),
  /** Double-tap confirmation using the slider's exact intensity */
  success: () => triggerHaptic('success'),
  /** Alert double-pulse scaled to the slider's intensity */
  error: () => triggerHaptic('error'),
  /** Immediate tactile preview when adjusting the vibration intensity slider */
  preview: (intensityPct?: number) =>
    triggerHaptic('preview', intensityPct ?? getHapticsIntensity()),
};
