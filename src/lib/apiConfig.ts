import { Capacitor } from '@capacitor/core';

const LEGACY_BACKEND_URL_KEY = 'jarvis_backend_url_v1';
const STORAGE_GEMINI_API_KEY = 'jarvis_gemini_api_key_v1';

// Purge any legacy custom backend URL saved from older builds
if (typeof window !== 'undefined') {
  try {
    localStorage.removeItem(LEGACY_BACKEND_URL_KEY);
  } catch {
    // ignore storage errors
  }
}

/**
 * Default cloud API origin used when running inside the standalone native Android APK.
 * Can be configured at build time via VITE_API_BASE_URL.
 */
export const DEFAULT_NATIVE_BACKEND_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim().replace(/\/+$/, '') ||
  'https://ais-pre-z3zzxe47pyl5yji66pavqz-638226836144.asia-southeast1.run.app';

export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function getNativePlatform(): string {
  try {
    return Capacitor.getPlatform();
  } catch {
    return 'web';
  }
}

/* -------------------------------------------------------------------------- */
/* Custom Gemini API Key Storage (localStorage)                               */
/* -------------------------------------------------------------------------- */

export function getCustomApiKey(): string {
  if (typeof window === 'undefined') return '';
  try {
    return (localStorage.getItem(STORAGE_GEMINI_API_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function hasCustomApiKey(): boolean {
  return getCustomApiKey().length > 0;
}

export function setCustomApiKey(rawKey: string): { ok: boolean; value: string; error?: string } {
  const trimmed = rawKey.trim();
  if (!trimmed) {
    clearCustomApiKey();
    return { ok: true, value: '' };
  }

  if (trimmed.length < 10 || /\s/.test(trimmed)) {
    return {
      ok: false,
      value: '',
      error: 'Enter a valid Gemini API key without spaces.',
    };
  }

  try {
    localStorage.setItem(STORAGE_GEMINI_API_KEY, trimmed);
  } catch {
    return {
      ok: false,
      value: '',
      error: 'Unable to save key in browser storage.',
    };
  }
  return { ok: true, value: trimmed };
}

export function clearCustomApiKey(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_GEMINI_API_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getApiRequestHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  const customKey = getCustomApiKey();
  if (customKey) {
    headers['x-gemini-api-key'] = customKey;
  }
  return headers;
}

/* -------------------------------------------------------------------------- */
/* API Endpoint Resolution                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Returns the active API origin:
 * - On web/PWA: '' (relative same-origin requests)
 * - On native Android/iOS (Capacitor): DEFAULT_NATIVE_BACKEND_URL
 */
export function getApiBaseUrl(): string {
  if (isNativeApp()) {
    return DEFAULT_NATIVE_BACKEND_URL;
  }
  return '';
}

export function resolveApiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const base = getApiBaseUrl();
  return base ? `${base}${cleanPath}` : cleanPath;
}

export function resolveWsUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const base = getApiBaseUrl();

  if (base) {
    const wsBase = base.replace(/^https:/i, 'wss:').replace(/^http:/i, 'ws:');
    return `${wsBase}${cleanPath}`;
  }

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}${cleanPath}`;
}
