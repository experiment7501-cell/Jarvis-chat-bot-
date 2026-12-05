import { useEffect, useRef, useState } from 'react';
import { isNativeApp } from '../lib/apiConfig';

export interface ViewportState {
  width: number;
  height: number;
  visualHeight: number;
  /** True on screens < 768px OR inside the native Android APK on compact screens */
  isMobile: boolean;
  /** True on 768px - 1023px */
  isTablet: boolean;
  /** True on >= 1024px */
  isDesktop: boolean;
  /** True on >= 1280px */
  isWideDesktop: boolean;
  /** True on >= 768px (Tablet or Desktop Command Center shell) */
  isCommandCenterShell: boolean;
  /** True when mobile soft keyboard (IME) is open and shrinking the visual viewport */
  isKeyboardOpen: boolean;
  /** True during keyboard open OR immediate editable input focus/tap window (releases native mic for IME voice typing) */
  shouldYieldMicForInput: boolean;
}

function getVisualDimensions(): { width: number; height: number; visualHeight: number } {
  if (typeof window === 'undefined') {
    return { width: 1280, height: 800, visualHeight: 800 };
  }
  const width = window.innerWidth;
  const height = window.innerHeight;
  const vvHeight = window.visualViewport?.height;
  const visualHeight =
    typeof vvHeight === 'number' && vvHeight > 0 ? Math.round(vvHeight) : height;
  return { width, height, visualHeight };
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.tagName === 'TEXTAREA') {
    const ta = target as HTMLTextAreaElement;
    return !ta.disabled && !ta.readOnly;
  }
  if (target.tagName === 'INPUT') {
    const input = target as HTMLInputElement;
    const type = (input.type || 'text').toLowerCase();
    const textTypes = new Set([
      'text',
      'search',
      'email',
      'url',
      'tel',
      'number',
      'password',
    ]);
    return textTypes.has(type) && !input.disabled && !input.readOnly;
  }
  return target.isContentEditable;
}

function computeViewport(
  baselineHeight: number,
  isKeyboardOpenPrev: boolean,
  isFocusYieldActive: boolean
): ViewportState {
  if (typeof window === 'undefined') {
    return {
      width: 1280,
      height: 800,
      visualHeight: 800,
      isMobile: false,
      isTablet: false,
      isDesktop: true,
      isWideDesktop: true,
      isCommandCenterShell: true,
      isKeyboardOpen: false,
      shouldYieldMicForInput: false,
    };
  }
  const { width, height, visualHeight } = getVisualDimensions();
  const native = isNativeApp();
  // Preserve 100% of mobile APK ergonomics on phone viewports (< 768px)
  const isMobile = width < 768 || (native && width < 900);
  const isTablet = !isMobile && width >= 768 && width < 1024;
  const isDesktop = !isMobile && width >= 1024;
  const isWideDesktop = !isMobile && width >= 1280;

  // Detect IME using hysteresis against the largest visual height observed in this orientation
  const dropPx = baselineHeight - visualHeight;
  const isKeyboardOpen = isMobile
    ? isKeyboardOpenPrev
      ? dropPx > 75
      : dropPx > 120
    : false;

  return {
    width,
    height,
    visualHeight,
    isMobile,
    isTablet,
    isDesktop,
    isWideDesktop,
    isCommandCenterShell: !isMobile,
    isKeyboardOpen,
    shouldYieldMicForInput: isKeyboardOpen || (isMobile && isFocusYieldActive),
  };
}

function syncDocumentAppHeight(visualHeight: number): void {
  if (typeof document === 'undefined') return;
  document.documentElement.style.setProperty('--app-height', `${visualHeight}px`);
  // Prevent Android WebView / Chromium focus-scrolling from shoving the header off-screen
  if (window.scrollY !== 0 || window.scrollX !== 0) {
    window.scrollTo(0, 0);
  }
  if (document.documentElement.scrollTop !== 0) {
    document.documentElement.scrollTop = 0;
  }
  if (document.body && document.body.scrollTop !== 0) {
    document.body.scrollTop = 0;
  }
}

export function useViewport(): ViewportState {
  const initialDims = getVisualDimensions();
  const baselineWidthRef = useRef(initialDims.width);
  const baselineHeightRef = useRef(Math.max(initialDims.height, initialDims.visualHeight));
  const isKeyboardOpenRef = useRef(false);
  const focusYieldActiveRef = useRef(false);
  const focusYieldTimerRef = useRef<number | null>(null);

  const [viewport, setViewport] = useState<ViewportState>(() =>
    computeViewport(baselineHeightRef.current, false, false)
  );

  useEffect(() => {
    let rafId: number | null = null;

    const commitUpdate = () => {
      const { width, height, visualHeight } = getVisualDimensions();
      // Reset height baseline on orientation / width breakpoint shifts
      if (Math.abs(width - baselineWidthRef.current) > 48) {
        baselineWidthRef.current = width;
        baselineHeightRef.current = Math.max(height, visualHeight);
      } else {
        const maxCandidate = Math.max(height, visualHeight);
        if (maxCandidate > baselineHeightRef.current) {
          baselineHeightRef.current = maxCandidate;
        }
      }

      syncDocumentAppHeight(visualHeight);

      setViewport((prev) => {
        const next = computeViewport(
          baselineHeightRef.current,
          isKeyboardOpenRef.current,
          focusYieldActiveRef.current
        );
        isKeyboardOpenRef.current = next.isKeyboardOpen;
        if (
          prev.width === next.width &&
          prev.height === next.height &&
          prev.visualHeight === next.visualHeight &&
          prev.isMobile === next.isMobile &&
          prev.isTablet === next.isTablet &&
          prev.isDesktop === next.isDesktop &&
          prev.isWideDesktop === next.isWideDesktop &&
          prev.isKeyboardOpen === next.isKeyboardOpen &&
          prev.shouldYieldMicForInput === next.shouldYieldMicForInput
        ) {
          return prev;
        }
        return next;
      });
    };

    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        commitUpdate();
      });
    };

    const triggerFocusMicYield = (durationMs: number) => {
      if (focusYieldTimerRef.current !== null) {
        window.clearTimeout(focusYieldTimerRef.current);
      }
      focusYieldActiveRef.current = true;
      commitUpdate();
      focusYieldTimerRef.current = window.setTimeout(() => {
        focusYieldTimerRef.current = null;
        focusYieldActiveRef.current = false;
        commitUpdate();
      }, durationMs);
    };

    const onFocusIn = (e: FocusEvent) => {
      if (isEditableElement(e.target)) {
        triggerFocusMicYield(1400);
        window.setTimeout(() => syncDocumentAppHeight(getVisualDimensions().visualHeight), 60);
        window.setTimeout(() => syncDocumentAppHeight(getVisualDimensions().visualHeight), 220);
      }
    };

    const onFocusOut = () => {
      if (!isEditableElement(document.activeElement)) {
        if (focusYieldTimerRef.current !== null) {
          window.clearTimeout(focusYieldTimerRef.current);
          focusYieldTimerRef.current = null;
        }
        focusYieldActiveRef.current = false;
        scheduleUpdate();
      }
    };

    const onWindowScroll = () => {
      syncDocumentAppHeight(getVisualDimensions().visualHeight);
    };

    commitUpdate();

    window.addEventListener('resize', scheduleUpdate, { passive: true });
    window.addEventListener('scroll', onWindowScroll, { passive: true });
    document.addEventListener('focusin', onFocusIn, true);
    document.addEventListener('focusout', onFocusOut, true);
    const vv = window.visualViewport;
    vv?.addEventListener('resize', scheduleUpdate, { passive: true });
    vv?.addEventListener('scroll', scheduleUpdate, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (focusYieldTimerRef.current !== null) {
        window.clearTimeout(focusYieldTimerRef.current);
      }
      window.removeEventListener('resize', scheduleUpdate);
      window.removeEventListener('scroll', onWindowScroll);
      document.removeEventListener('focusin', onFocusIn, true);
      document.removeEventListener('focusout', onFocusOut, true);
      vv?.removeEventListener('resize', scheduleUpdate);
      vv?.removeEventListener('scroll', scheduleUpdate);
    };
  }, []);

  return viewport;
}
