import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.jarvis.assistant',
  appName: 'JARVIS AI Assistant',
  webDir: 'dist',
  server: {
    // Secure https://localhost origin is required by Android WebView for microphone & camera access
    androidScheme: 'https',
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#F6F2EA',
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 220,
      launchAutoHide: true,
      launchFadeOutDuration: 180,
      backgroundColor: '#F6F2EA',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
    StatusBar: {
      overlaysWebView: false,
      style: 'LIGHT',
      backgroundColor: '#F6F2EA',
    },
  },
};

export default config;
