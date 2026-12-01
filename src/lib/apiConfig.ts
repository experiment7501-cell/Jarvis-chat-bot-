import { Capacitor } from '@capacitor/core';

const STORAGE_BACKEND_URL_KEY = 'jarvis_backend_url_v1';
const STORAGE_GEMINI_API_KEY = 'jarvis_gemini_api_key_v1';

/**
 * Default cloud backend used when running inside the standalone native Android APK.
 * Can be overridden at build time via VITE_API_BASE_URL (e.g. GitHub Actions variable)
 * or at runtime inside Settings -> Backend Server.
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
/* Backend Server URL Storage & Resolution                                    */
/* -------------------------------------------------------------------------- */

/**
 * Validates and normalizes a backend server URL.
 * Only permits http: and https: origins and strips trailing slashes/paths.
 */
export function normalizeBackendUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    if (!parsed.hostname) {
      return null;
    }
    return parsed.origin.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

export function getCustomBackendUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const stored = localStorage.getItem(STORAGE_BACKEND_URL_KEY) || '';
    const normalized = normalizeBackendUrl(stored);
    return normalized || '';
  } catch {
    return '';
  }
}

export function setCustomBackendUrl(rawUrl: string): { ok: boolean; value: string; error?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    try {
      localStorage.removeItem(STORAGE_BACKEND_URL_KEY);
    } catch {
      // ignore storage errors
    }
    return { ok: true, value: '' };
  }

  const normalized = normalizeBackendUrl(trimmed);
  if (!normalized) {
    return {
      ok: false,
      value: '',
      error: 'Enter a valid https:// or http:// server URL.',
    };
  }

  try {
    localStorage.setItem(STORAGE_BACKEND_URL_KEY, normalized);
  } catch {
    // ignore storage errors
  }
  return { ok: true, value: normalized };
}

/**
 * Returns the active API origin:
 * - On web/Vercel/PWA: '' (relative same-origin requests) unless user saved a custom server URL.
 * - On native Android/iOS (Capacitor): custom saved URL or DEFAULT_NATIVE_BACKEND_URL.
 */
export function getApiBaseUrl(): string {
  const custom = getCustomBackendUrl();
  if (custom) return custom;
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

/* -------------------------------------------------------------------------- */
/* Backend Health Check (/api/health)                                         */
/* -------------------------------------------------------------------------- */

export interface BackendHealthResult {
  ok: boolean;
  apiConfigured: boolean;
  serverKeyConfigured: boolean;
  hasCustomKey: boolean;
  latencyMs: number;
  targetUrl: string;
  error?: string;
}

export async function checkBackendHealth(overrideBaseUrl?: string): Promise<BackendHealthResult> {
  const customKeyPresent = hasCustomApiKey();
  const normalizedOverride =
    overrideBaseUrl !== undefined ? normalizeBackendUrl(overrideBaseUrl) : undefined;

  if (overrideBaseUrl !== undefined && overrideBaseUrl.trim() && normalizedOverride === null) {
    return {
      ok: false,
      apiConfigured: false,
      serverKeyConfigured: false,
      hasCustomKey: customKeyPresent,
      latencyMs: 0,
      targetUrl: overrideBaseUrl.trim(),
      error: 'Invalid server URL format.',
    };
  }

  const base =
    normalizedOverride && normalizedOverride.length > 0
      ? normalizedOverride
      : overrideBaseUrl !== undefined && !overrideBaseUrl.trim()
        ? isNativeApp()
          ? DEFAULT_NATIVE_BACKEND_URL
          : ''
        : getApiBaseUrl();

  const targetUrl = base ? `${base}/api/health` : '/api/health';
  const startedAt = performance.now();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(targetUrl, {
      method: 'GET',
      cache: 'no-store',
      headers: getApiRequestHeaders(),
      signal: controller.signal,
    });
    const latencyMs = Math.round(performance.now() - startedAt);

    if (!res.ok) {
      return {
        ok: false,
        apiConfigured: false,
        serverKeyConfigured: false,
        hasCustomKey: customKeyPresent,
        latencyMs,
        targetUrl: base || window.location.origin,
        error: `Server responded with status ${res.status}.`,
      };
    }

    const data = (await res.json()) as {
      status?: string;
      ok?: boolean;
      apiConfigured?: boolean;
      serverKeyConfigured?: boolean;
    };
    const healthy = data?.status === 'ok' || Boolean(data?.ok);
    const serverKeyConfigured = Boolean(
      data?.serverKeyConfigured !== undefined ? data.serverKeyConfigured : data?.apiConfigured
    );
    const apiConfigured = Boolean(data?.apiConfigured || serverKeyConfigured || customKeyPresent);

    return {
      ok: healthy,
      apiConfigured,
      serverKeyConfigured,
      hasCustomKey: customKeyPresent,
      latencyMs,
      targetUrl: base || window.location.origin,
      error: healthy ? undefined : 'Unexpected health response from server.',
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - startedAt);
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      apiConfigured: false,
      serverKeyConfigured: false,
      hasCustomKey: customKeyPresent,
      latencyMs,
      targetUrl: base || window.location.origin,
      error: isTimeout
        ? 'Connection timed out after 8 seconds.'
        : 'Could not reach the JARVIS backend server.',
    };
  } finally {
    window.clearTimeout(timer);
  }
}
