import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { isNativeApp } from './lib/apiConfig';
import {
  installGlobalDiagnosticListeners,
  recordDiagnosticEvent,
} from './lib/diagnosticCollector';
import { verifyBlueprintToolParity } from './data/jarvisBlueprint';
import { REGISTERED_DIRECT_TOOL_NAMES } from './lib/directGemini';
import './index.css';

// Silently capture global runtime errors & unhandled rejections into the read-only ring buffer
installGlobalDiagnosticListeners();

if (import.meta.env.DEV) {
  const parity = verifyBlueprintToolParity(REGISTERED_DIRECT_TOOL_NAMES);
  if (!parity.inSync) {
    console.warn('[JARVIS Blueprint Parity Warning]', parity);
  }
}

// Only register the PWA service worker on production web builds (never in dev preview or native Android APK)
if (import.meta.env.PROD && !isNativeApp()) {
  registerSW({
    immediate: true,
    onRegisterError(error) {
      console.warn('PWA service worker registration skipped:', error);
      recordDiagnosticEvent({
        category: 'webview_error',
        source: 'pwa.registerSW',
        message: error instanceof Error ? error.message : String(error),
      });
    },
  });
} else if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  // Evict any previously cached dev/preview service worker so UI updates always load immediately
  navigator.serviceWorker
    .getRegistrations()
    .then((regs) => Promise.all(regs.map((r) => r.unregister())))
    .catch(() => {});
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

