import { useEffect, useState } from 'react';
import { isNativeApp } from '../lib/apiConfig';

export interface ViewportState {
  width: number;
  height: number;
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
}

function readViewport(): ViewportState {
  if (typeof window === 'undefined') {
    return {
      width: 1280,
      height: 800,
      isMobile: false,
      isTablet: false,
      isDesktop: true,
      isWideDesktop: true,
      isCommandCenterShell: true,
    };
  }
  const width = window.innerWidth;
  const height = window.innerHeight;
  const native = isNativeApp();
  // Preserve 100% of mobile APK ergonomics on phone viewports (< 768px)
  const isMobile = width < 768 || (native && width < 900);
  const isTablet = !isMobile && width >= 768 && width < 1024;
  const isDesktop = !isMobile && width >= 1024;
  const isWideDesktop = !isMobile && width >= 1280;
  return {
    width,
    height,
    isMobile,
    isTablet,
    isDesktop,
    isWideDesktop,
    isCommandCenterShell: !isMobile,
  };
}

export function useViewport(): ViewportState {
  const [viewport, setViewport] = useState<ViewportState>(() => readViewport());

  useEffect(() => {
    let rafId: number | null = null;
    const onResize = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        setViewport((prev) => {
          const next = readViewport();
          if (
            prev.width === next.width &&
            prev.height === next.height &&
            prev.isMobile === next.isMobile &&
            prev.isTablet === next.isTablet &&
            prev.isDesktop === next.isDesktop &&
            prev.isWideDesktop === next.isWideDesktop
          ) {
            return prev;
          }
          return next;
        });
      });
    };

    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return viewport;
}
