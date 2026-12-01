import { useEffect, useRef } from 'react';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { isNativeApp } from '../lib/apiConfig';

interface UseNativeAndroidOptions {
  overlay: 'none' | 'voice' | 'camera' | 'settings' | 'history';
  activePane: 'hub' | 'chat';
  onCloseOverlay: () => void;
  onGoToHub: () => void;
}

/**
 * Integrates native Android behaviors when running inside the Capacitor APK:
 * - Hardware back button: overlay -> chat -> hub -> exit app
 * - StatusBar dynamic styling: Warm Cotton light bar normally, obsidian dark bar during Live Camera
 * - SplashScreen smooth dismissal after React mounts
 */
export function useNativeAndroid({
  overlay,
  activePane,
  onCloseOverlay,
  onGoToHub,
}: UseNativeAndroidOptions): void {
  const stateRef = useRef({ overlay, activePane, onCloseOverlay, onGoToHub });
  stateRef.current = { overlay, activePane, onCloseOverlay, onGoToHub };

  useEffect(() => {
    if (!isNativeApp()) return;

    void SplashScreen.hide().catch(() => {});

    let listenerHandle: { remove: () => Promise<void> } | null = null;
    void CapApp.addListener('backButton', () => {
      const current = stateRef.current;
      if (current.overlay !== 'none') {
        current.onCloseOverlay();
        return;
      }
      if (current.activePane === 'chat') {
        current.onGoToHub();
        return;
      }
      void CapApp.exitApp();
    })
      .then((handle) => {
        listenerHandle = handle;
      })
      .catch(() => {});

    return () => {
      void listenerHandle?.remove().catch(() => {});
    };
  }, []);

  useEffect(() => {
    if (!isNativeApp()) return;

    const isDarkCamera = overlay === 'camera';
    void StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
    void StatusBar.setBackgroundColor({
      color: isDarkCamera ? '#181512' : '#F6F2EA',
    }).catch(() => {});
    void StatusBar.setStyle({
      style: isDarkCamera ? Style.Dark : Style.Light,
    }).catch(() => {});
  }, [overlay]);
}
