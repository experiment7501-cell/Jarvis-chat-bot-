import { registerPlugin } from '@capacitor/core';
import type { AutomationLaunchAction, AutomationTier } from '../types';
import { isNativeApp, resolveApiUrl } from './apiConfig';

const STORAGE_BRIDGE_URL_KEY = 'jarvis_local_bridge_url_v1';
const STORAGE_BRIDGE_TOKEN_KEY = 'jarvis_local_bridge_token_v1';
const STORAGE_MOBILE_WEBHOOK_URL_KEY = 'jarvis_mobile_webhook_url_v1';
const STORAGE_MASTER_WEBHOOK_APPS_KEY = 'jarvis_master_webhook_apps_v1';
const STORAGE_APP_WEBHOOKS_KEY = 'jarvis_app_webhooks_v1';
export const DEFAULT_LOCAL_BRIDGE_URL = 'http://127.0.0.1:8765';
export const EXAMPLE_MOBILE_WEBHOOK_URL = 'https://trigger.macrodroid.com/YOUR_DEVICE_ID';
export const EXAMPLE_SINGLE_MASTER_URL = 'https://trigger.macrodroid.com/YOUR_DEVICE_ID/jarvis';

export const MACRODROID_SUPPORTED_ACTIONS = [
  'make_call',
  'send_whatsapp',
  'send_instagram',
  'play_youtube',
  'torch_on',
  'torch_off',
  'volume_set',
  'brightness_set',
  'wifi_toggle',
  'bluetooth_toggle',
  'dnd_on',
  'dnd_off',
  'lock_screen',
  'battery_status',
  'custom_macro',
] as const;

export const MACRODROID_UI_ACTIONS = [
  'ui_scroll_down',
  'ui_scroll_up',
  'ui_swipe_up',
  'ui_swipe_down',
  'ui_swipe_left',
  'ui_swipe_right',
  'ui_click',
  'ui_type',
  'ui_search',
  'ui_back',
  'ui_home',
  'ui_recents',
  'ui_enter',
] as const;

export type MacroDroidActionType = (typeof MACRODROID_SUPPORTED_ACTIONS)[number];
export type MacroDroidUiActionType = (typeof MACRODROID_UI_ACTIONS)[number];

export function getBridgeUrl(): string {
  if (typeof window === 'undefined') return DEFAULT_LOCAL_BRIDGE_URL;
  try {
    return (localStorage.getItem(STORAGE_BRIDGE_URL_KEY) || DEFAULT_LOCAL_BRIDGE_URL).trim();
  } catch {
    return DEFAULT_LOCAL_BRIDGE_URL;
  }
}

export function setBridgeUrl(rawUrl: string): { ok: boolean; value: string; error?: string } {
  const trimmed = rawUrl.trim() || DEFAULT_LOCAL_BRIDGE_URL;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { ok: false, value: '', error: 'Use an http:// or https:// Local OS Bridge URL.' };
    }
    const clean = parsed.origin.replace(/\/+$/, '');
    localStorage.setItem(STORAGE_BRIDGE_URL_KEY, clean);
    return { ok: true, value: clean };
  } catch {
    return { ok: false, value: '', error: 'Enter a valid Local OS Bridge URL (e.g. http://127.0.0.1:8765).' };
  }
}

export function getBridgeToken(): string {
  if (typeof window === 'undefined') return '';
  try {
    return (localStorage.getItem(STORAGE_BRIDGE_TOKEN_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function setBridgeToken(token: string): void {
  if (typeof window === 'undefined') return;
  try {
    const trimmed = token.trim();
    if (!trimmed) localStorage.removeItem(STORAGE_BRIDGE_TOKEN_KEY);
    else localStorage.setItem(STORAGE_BRIDGE_TOKEN_KEY, trimmed);
  } catch {
    // ignore storage errors
  }
}

export type WebhookUrlMode = 'empty' | 'full_single' | 'device_base' | 'invalid';

export interface DetectedWebhookUrlInfo {
  mode: WebhookUrlMode;
  cleanUrl: string;
  deviceBaseUrl: string;
  isMacroDroidCloud: boolean;
  summary: string;
}

const MACRODROID_RESERVED_QUERY_KEYS = new Set([
  'action',
  'app',
  'value',
  'package',
  'text',
  'phone',
  'direction',
]);

function validateAndEncodeMacroDroidTrigger(rawSegment: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(rawSegment);
  } catch {
    return null;
  }
  const trimmed = decoded.trim();
  if (!trimmed || trimmed.length > 80) return null;
  if (
    trimmed.includes('..') ||
    trimmed.includes('/') ||
    trimmed.includes('\\') ||
    /[\x00-\x1f\x7f]/.test(trimmed)
  ) {
    return null;
  }
  if (!/^[a-zA-Z0-9 _.-]{1,80}$/.test(trimmed)) return null;
  return encodeURIComponent(trimmed);
}

function encodeMacroDroidQuery(entries: Array<[string, string]>): string {
  return entries
    .map(([key, val]) => `${encodeURIComponent(key)}=${encodeURIComponent(val)}`)
    .join('&');
}

function extractSafeCustomQueryEntries(
  search: string,
  excludeReserved: boolean
): Array<[string, string]> {
  if (!search || search.length <= 1) return [];
  const entries: Array<[string, string]> = [];
  const parsedParams = new URLSearchParams(search);
  for (const [key, val] of parsedParams.entries()) {
    const cleanKey = key.trim();
    if (!cleanKey || !/^[a-zA-Z0-9_-]{1,32}$/.test(cleanKey)) continue;
    if (excludeReserved && MACRODROID_RESERVED_QUERY_KEYS.has(cleanKey.toLowerCase())) continue;
    entries.push([cleanKey, val.slice(0, 200)]);
    if (entries.length >= 8) break;
  }
  return entries;
}

export function toMacroDroidAppSlug(rawKey: string): string {
  const cleaned = rawKey
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || rawKey.trim().toLowerCase().replace(/\s+/g, '_');
}

export function detectWebhookUrlMode(rawUrl: string): DetectedWebhookUrlInfo {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      mode: 'empty',
      cleanUrl: '',
      deviceBaseUrl: '',
      isMacroDroidCloud: false,
      summary: 'Enter a Full Single URL or Device Base URL.',
    };
  }

  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return {
      mode: 'invalid',
      cleanUrl: '',
      deviceBaseUrl: '',
      isMacroDroidCloud: false,
      summary: 'Invalid URL format.',
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      mode: 'invalid',
      cleanUrl: '',
      deviceBaseUrl: '',
      isMacroDroidCloud: false,
      summary: 'Only http:// and https:// URLs are supported.',
    };
  }

  const hostLower = parsed.hostname.toLowerCase();
  const cleanPath = parsed.pathname.replace(/\/+$/, '');
  const preservedQueryEntries = extractSafeCustomQueryEntries(parsed.search, true);
  const preservedSearch =
    preservedQueryEntries.length > 0 ? `?${encodeMacroDroidQuery(preservedQueryEntries)}` : '';
  const cleanUrl = `${parsed.origin}${cleanPath}${preservedSearch}`;

  if (hostLower === 'trigger.macrodroid.com') {
    const segments = cleanPath.split('/').filter(Boolean);
    if (segments.length === 2 && /^[a-zA-Z0-9_-]{8,80}$/.test(segments[0])) {
      const encodedTrigger = validateAndEncodeMacroDroidTrigger(segments[1]);
      if (encodedTrigger) {
        return {
          mode: 'full_single',
          cleanUrl: `https://trigger.macrodroid.com/${segments[0]}/${encodedTrigger}${preservedSearch}`,
          deviceBaseUrl: `https://trigger.macrodroid.com/${segments[0]}`,
          isMacroDroidCloud: true,
          summary: 'Full Single URL · sends ?action=...&app=...&value=...',
        };
      }
    }
    if (segments.length === 1 && /^[a-zA-Z0-9_-]{8,80}$/.test(segments[0])) {
      return {
        mode: 'device_base',
        cleanUrl: `https://trigger.macrodroid.com/${segments[0]}`,
        deviceBaseUrl: `https://trigger.macrodroid.com/${segments[0]}`,
        isMacroDroidCloud: true,
        summary: 'Device Base URL · appends /<action>?value=...',
      };
    }
    return {
      mode: 'invalid',
      cleanUrl: '',
      deviceBaseUrl: '',
      isMacroDroidCloud: true,
      summary: 'Use https://trigger.macrodroid.com/YOUR_ID/jarvis or https://trigger.macrodroid.com/YOUR_ID.',
    };
  }

  // Non-MacroDroid endpoints (e.g. local Tasker HTTP Server http://127.0.0.1:8080 or .../jarvis)
  if (!cleanPath) {
    return {
      mode: 'device_base',
      cleanUrl: parsed.origin,
      deviceBaseUrl: parsed.origin,
      isMacroDroidCloud: false,
      summary: 'Base URL · appends /<action>?value=...',
    };
  }

  return {
    mode: 'full_single',
    cleanUrl,
    deviceBaseUrl: parsed.origin,
    isMacroDroidCloud: false,
    summary: 'Full Single URL · sends ?action=...&app=...&value=...',
  };
}

export function clearLegacyAppWebhooks(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_APP_WEBHOOKS_KEY);
    localStorage.removeItem(STORAGE_MASTER_WEBHOOK_APPS_KEY);
  } catch {
    // ignore storage errors
  }
}

// Purge any previously saved Per-App Webhook overrides on startup so the Single Master URL controls everything.
clearLegacyAppWebhooks();

export function getMasterWebhookControlsApps(): boolean {
  return true;
}

export function setMasterWebhookControlsApps(_enabled: boolean): void {
  clearLegacyAppWebhooks();
}

export function getMobileWebhookUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    return (localStorage.getItem(STORAGE_MOBILE_WEBHOOK_URL_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function setMobileWebhookUrl(rawUrl: string): {
  ok: boolean;
  value: string;
  mode?: WebhookUrlMode;
  error?: string;
} {
  clearLegacyAppWebhooks();
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    try {
      localStorage.removeItem(STORAGE_MOBILE_WEBHOOK_URL_KEY);
    } catch {
      // ignore
    }
    return { ok: true, value: '', mode: 'empty' };
  }

  if (trimmed.includes('YOUR_DEVICE_ID')) {
    return {
      ok: false,
      value: '',
      mode: 'invalid',
      error: 'Replace YOUR_DEVICE_ID with your real MacroDroid Device ID.',
    };
  }

  const detected = detectWebhookUrlMode(trimmed);
  if (detected.mode === 'invalid' || !detected.cleanUrl) {
    return {
      ok: false,
      value: '',
      mode: 'invalid',
      error:
        detected.summary ||
        'Enter a valid Full Single URL (e.g. https://trigger.macrodroid.com/YOUR_ID/jarvis) or Base URL.',
    };
  }

  try {
    localStorage.setItem(STORAGE_MOBILE_WEBHOOK_URL_KEY, detected.cleanUrl);
  } catch {
    // ignore storage quota errors
  }
  return { ok: true, value: detected.cleanUrl, mode: detected.mode };
}

interface NativeAndroidResult {
  success: boolean;
  message: string;
  running?: boolean;
  batteryPercent?: number;
  isCharging?: boolean;
  volumePercent?: number;
  torchEnabled?: boolean;
  handsFreeServiceRunning?: boolean;
  deviceModel?: string;
  androidVersion?: string;
}

export interface AndroidAutomationPluginInterface {
  setHandsFreeBackgroundService(options: {
    enabled: boolean;
    status?: string;
    nativeListen?: boolean;
  }): Promise<NativeAndroidResult>;
  openApp(options: { appName: string; packageName?: string }): Promise<NativeAndroidResult>;
  searchYouTube(options: { query: string; autoPlay?: boolean }): Promise<NativeAndroidResult>;
  sendWhatsApp(options: { phone?: string; text: string; autoSend?: boolean }): Promise<NativeAndroidResult>;
  sendInstagram(options: { username?: string; text: string; autoSend?: boolean }): Promise<NativeAndroidResult>;
  makeCall(options: { phoneNumber: string; direct?: boolean }): Promise<NativeAndroidResult>;
  sendSms(options: { phoneNumber: string; message?: string }): Promise<NativeAndroidResult>;
  setAlarmOrTimer(options: {
    type: 'alarm' | 'timer';
    title?: string;
    hour?: number;
    minute?: number;
    seconds?: number;
  }): Promise<NativeAndroidResult>;
  setVolumePercent(options: { level: number; stream?: string }): Promise<NativeAndroidResult>;
  mediaControl(options: { command: string }): Promise<NativeAndroidResult>;
  getDeviceStatus(): Promise<NativeAndroidResult>;
  shareText(options: { title?: string; text: string }): Promise<NativeAndroidResult>;
  systemControl(options: { action: string; value?: number }): Promise<NativeAndroidResult>;
  uiAutomation(options: {
    command: string;
    target?: string;
    text?: string;
    direction?: string;
    count?: number;
    submit?: boolean;
  }): Promise<NativeAndroidResult>;
  isAccessibilityEnabled(): Promise<{ enabled: boolean; message?: string }>;
  openAccessibilitySettings(): Promise<NativeAndroidResult>;
  addListener(
    eventName: 'nativeBackgroundCommand',
    listenerFunc: (event: { command?: string; rawTranscript?: string }) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

const AndroidAutomation = registerPlugin<AndroidAutomationPluginInterface>('AndroidAutomation');

export function hasMobileWebhookConfigured(): boolean {
  const url = getMobileWebhookUrl();
  if (!url || url.includes('YOUR_DEVICE_ID')) return false;
  const detected = detectWebhookUrlMode(url);
  return detected.mode === 'full_single' || detected.mode === 'device_base';
}

export interface AppWebhookEntry {
  id: string;
  appName: string;
  normalizedKey: string;
  webhookUrl: string;
  createdAt: number;
}

export function getAppWebhooks(): AppWebhookEntry[] {
  clearLegacyAppWebhooks();
  return [];
}

export function hasAnyAppWebhookConfigured(): boolean {
  return false;
}

function persistAppWebhooks(entries: AppWebhookEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_APP_WEBHOOKS_KEY, JSON.stringify(entries));
  } catch {
    // ignore storage quota errors
  }
}

export function normalizeAppWebhookKey(rawAppName: string): string {
  const lower = rawAppName
    .trim()
    .toLowerCase()
    .replace(HINGLISH_PHONE_FILLER_RE, ' ')
    .replace(COMMAND_FILLER_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const base = lower || rawAppName.trim().toLowerCase();
  if (!base) return '';
  const exact = NORMALIZED_APP_INDEX.get(base) || NORMALIZED_APP_INDEX.get(base.replace(/\s+/g, ''));
  if (exact) return exact.key;
  return base;
}

export function saveAppWebhook(
  rawAppName: string,
  rawUrlOrSlug: string
): { ok: boolean; entry?: AppWebhookEntry; entries?: AppWebhookEntry[]; error?: string } {
  const displayApp = rawAppName.trim().replace(/\s+/g, ' ');
  if (!displayApp) {
    return { ok: false, error: 'Enter an app name (for example: BGMI, WhatsApp, or Instagram).' };
  }

  const normalizedKey = normalizeAppWebhookKey(displayApp);
  if (!normalizedKey) {
    return { ok: false, error: 'Enter a valid app name.' };
  }

  const rawInput = rawUrlOrSlug.trim();
  if (!rawInput) {
    return {
      ok: false,
      error: 'Paste this app’s MacroDroid Webhook URL (or trigger name if Base URL is saved).',
    };
  }

  let resolvedUrl = '';
  const looksLikeUrl =
    /^https?:\/\//i.test(rawInput) ||
    rawInput.includes('trigger.macrodroid.com') ||
    rawInput.includes('/') ||
    rawInput.includes(':');

  if (looksLikeUrl) {
    const withScheme = /^https?:\/\//i.test(rawInput) ? rawInput : `https://${rawInput}`;
    try {
      const parsed = new URL(withScheme);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return { ok: false, error: 'Use an https:// or http:// Webhook URL.' };
      }
      if (rawInput.includes('YOUR_DEVICE_ID')) {
        return { ok: false, error: 'Replace YOUR_DEVICE_ID with your real MacroDroid Device ID.' };
      }
      const cleanPath = parsed.pathname.replace(/\/+$/, '');
      const customQueryEntries = extractSafeCustomQueryEntries(parsed.search, false);
      const encodedSearch =
        customQueryEntries.length > 0 ? `?${encodeMacroDroidQuery(customQueryEntries)}` : '';
      if (parsed.hostname.toLowerCase() === 'trigger.macrodroid.com') {
        const segments = cleanPath.split('/').filter(Boolean);
        const encodedTrigger =
          segments.length === 2 && /^[a-zA-Z0-9_-]{8,80}$/.test(segments[0])
            ? validateAndEncodeMacroDroidTrigger(segments[1])
            : null;
        if (!encodedTrigger) {
          return {
            ok: false,
            error:
              'Include the app trigger at the end, e.g. https://trigger.macrodroid.com/YOUR_ID/bgmi',
          };
        }
        resolvedUrl = `https://trigger.macrodroid.com/${segments[0]}/${encodedTrigger}${encodedSearch}`;
      } else {
        resolvedUrl = `${parsed.origin}${cleanPath}${parsed.search}`;
      }
    } catch {
      return {
        ok: false,
        error:
          'Enter a valid Webhook URL (e.g. https://trigger.macrodroid.com/YOUR_ID/bgmi).',
      };
    }
  } else {
    // Short trigger slug (e.g. "bgmi" or "open bgmi") — derive Device Base URL from saved Master URL
    const encodedSlug = validateAndEncodeMacroDroidTrigger(rawInput);
    if (!encodedSlug) {
      return {
        ok: false,
        error: 'Trigger name can only contain letters, numbers, spaces, dots, hyphens, and underscores.',
      };
    }
    const savedMaster = getMobileWebhookUrl();
    const detectedMaster = detectWebhookUrlMode(savedMaster);
    const derivedBase = detectedMaster.deviceBaseUrl.replace(/\/+$/, '');
    if (!derivedBase || derivedBase.includes('YOUR_DEVICE_ID')) {
      return {
        ok: false,
        error:
          'Paste the full MacroDroid URL (https://trigger.macrodroid.com/YOUR_ID/' +
          encodedSlug +
          ') or save your Single Master Webhook URL above first.',
      };
    }
    resolvedUrl = `${derivedBase}/${encodedSlug}`;
  }

  const existing = getAppWebhooks();
  const matchedIdx = existing.findIndex(
    (item) =>
      item.normalizedKey === normalizedKey ||
      item.appName.toLowerCase() === displayApp.toLowerCase()
  );

  const nextEntry: AppWebhookEntry = {
    id: matchedIdx >= 0 ? existing[matchedIdx].id : `appwh_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    appName: displayApp,
    normalizedKey,
    webhookUrl: resolvedUrl,
    createdAt: Date.now(),
  };

  const nextList =
    matchedIdx >= 0
      ? existing.map((item, idx) => (idx === matchedIdx ? nextEntry : item))
      : [nextEntry, ...existing];

  persistAppWebhooks(nextList);
  return { ok: true, entry: nextEntry, entries: nextList };
}

export function removeAppWebhook(idOrKey: string): AppWebhookEntry[] {
  const next = getAppWebhooks().filter(
    (item) => item.id !== idOrKey && item.normalizedKey !== idOrKey
  );
  persistAppWebhooks(next);
  return next;
}

export function findSavedAppWebhook(rawAppName: string): AppWebhookEntry | null {
  const entries = getAppWebhooks();
  if (entries.length === 0) return null;

  const lowerRaw = rawAppName.trim().toLowerCase();
  if (!lowerRaw) return null;

  const normalized = normalizeAppWebhookKey(lowerRaw);
  const compact = normalized.replace(/\s+/g, '');

  // 1. Exact normalized key or exact display name match
  for (const entry of entries) {
    if (
      entry.normalizedKey === normalized ||
      entry.appName.toLowerCase() === lowerRaw ||
      entry.appName.toLowerCase() === normalized
    ) {
      return entry;
    }
  }

  // 2. Exact compact match (e.g. "freefire" <-> "free fire")
  if (compact.length >= 2) {
    for (const entry of entries) {
      const entryCompact = entry.normalizedKey.replace(/\s+/g, '');
      const nameCompact = entry.appName.toLowerCase().replace(/\s+/g, '');
      if (entryCompact === compact || nameCompact === compact) {
        return entry;
      }
    }
  }

  // 3. Safe multi-word token match (explicitly excludes 'phone'/'dialer' fillers)
  const tokens = normalized.split(/\s+/).filter((t) => t.length >= 2 && t !== 'phone' && t !== 'dialer');
  if (tokens.length > 1) {
    for (const token of tokens) {
      const tokenKey = normalizeAppWebhookKey(token);
      for (const entry of entries) {
        if (entry.normalizedKey === tokenKey || entry.appName.toLowerCase() === token) {
          return entry;
        }
      }
    }
  }

  return null;
}

const SAFE_NATIVE_LAUNCH_SCHEMES = [
  'intent:',
  'whatsapp:',
  'vnd.youtube:',
  'spotify:',
  'instagram:',
  'tg:',
  'tel:',
  'smsto:',
  'mailto:',
  'market:',
] as const;

/**
 * Validates that a 1-tap launch URI uses an allowlisted native Android scheme
 * (blocks javascript:, data:, http:, https:, and arbitrary unsafe protocols).
 */
export function isSafeNativeLaunchUri(uri?: string | null): boolean {
  if (!uri || typeof uri !== 'string') return false;
  const trimmed = uri.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  if (/[\r\n\0]/.test(trimmed)) return false;
  const lower = trimmed.toLowerCase();
  return SAFE_NATIVE_LAUNCH_SCHEMES.some((scheme) => lower.startsWith(scheme));
}

export function isAndroidDevice(): boolean {
  if (isNativeApp()) return true;
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/android/i.test(ua)) return true;

  // Modern Chromium Client Hints API (survives some UA reductions)
  const uaDataPlatform = (navigator as Navigator & { userAgentData?: { platform?: string } })
    .userAgentData?.platform;
  if (typeof uaDataPlatform === 'string' && /android/i.test(uaDataPlatform)) {
    return true;
  }

  // Handle Android Chrome with "Desktop site" toggled ON (reports X11; Linux x86_64 + touch screen)
  const isLinuxUa = /\blinux\b/i.test(ua) && !/\bwin(dows|32|64)\b/i.test(ua) && !/\bmac\b/i.test(ua);
  const hasTouch = (navigator.maxTouchPoints || 0) > 0;
  const hasCoarsePointer =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  if (isLinuxUa && hasTouch && hasCoarsePointer) {
    return true;
  }

  return false;
}

export async function setNativeHandsFreeBackgroundService(
  enabled: boolean,
  status?: string,
  nativeListen?: boolean
): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await AndroidAutomation.setHandsFreeBackgroundService({
      enabled,
      status,
      ...(typeof nativeListen === 'boolean' ? { nativeListen } : {}),
    });
  } catch {
    // Ignore if plugin method is unavailable on older web builds
  }
}

export async function checkNativeAccessibilityEnabled(): Promise<boolean> {
  if (!isNativeApp()) return false;
  try {
    const res = await AndroidAutomation.isAccessibilityEnabled();
    return Boolean(res?.enabled);
  } catch {
    return false;
  }
}

export async function openNativeAccessibilitySettings(): Promise<boolean> {
  if (!isNativeApp()) return false;
  try {
    const res = await AndroidAutomation.openAccessibilitySettings();
    return Boolean(res?.success);
  } catch {
    return false;
  }
}

export async function requestNativeUnrestrictedBattery(): Promise<boolean> {
  if (!isNativeApp()) return false;
  try {
    const res = await AndroidAutomation.systemControl({ action: 'battery_optimization_ignore' });
    return Boolean(res?.success);
  } catch {
    return false;
  }
}

export function subscribeNativeBackgroundCommands(
  onCommand: (commandText: string) => void
): () => void {
  if (!isNativeApp()) return () => {};
  let disposed = false;
  let removeFn: (() => Promise<void>) | null = null;
  void AndroidAutomation.addListener('nativeBackgroundCommand', (event) => {
    if (disposed) return;
    const text = String(event?.command || '').trim();
    if (text) onCommand(text);
  })
    .then((handle) => {
      if (disposed) {
        void handle.remove().catch(() => {});
      } else {
        removeFn = handle.remove;
      }
    })
    .catch(() => {
      // Ignore if native listener is unavailable
    });
  return () => {
    disposed = true;
    if (removeFn) {
      void removeFn().catch(() => {});
    }
  };
}

export interface BridgeHealthResult {
  online: boolean;
  latencyMs: number;
  platform?: string;
  version?: string;
  mcpEnabled?: boolean;
  error?: string;
}

export interface AutomationExecutionResult {
  ok: boolean;
  tier: AutomationTier;
  summary: string;
  response: Record<string, unknown>;
  inlineImageBase64?: string;
  launchAction?: AutomationLaunchAction;
}

export interface AutomationExecutionCallbacks {
  onScheduleTimer?: (durationSeconds: number, label: string) => void;
  onOpenContacts?: (query?: string) => void;
  userUtterance?: string;
}

const TIER_MAP: Record<string, AutomationTier> = {
  take_camera_snapshot: 'web',
  get_gps_location: 'web',
  get_sensor_data: 'web',
  open_url: 'web',
  search_youtube: 'android',
  send_whatsapp: 'android',
  send_instagram: 'android',
  make_call: 'android',
  send_sms: 'android',
  copy_to_clipboard: 'web',
  set_timer_alarm: 'android',
  set_alarm: 'android',
  open_android_app: 'android',
  android_system_control: 'android',
  android_ui_automation: 'android',
  run_android_os_action: 'android',
  open_pc_app: 'pc_bridge',
  close_pc_app: 'pc_bridge',
  window_control: 'pc_bridge',
  mouse_control: 'pc_bridge',
  system_control: 'pc_bridge',
  type_text: 'pc_bridge',
  press_hotkey: 'pc_bridge',
  pc_clipboard: 'pc_bridge',
  file_operation: 'pc_bridge',
  take_pc_screenshot: 'pc_bridge',
  run_custom_script: 'pc_bridge',
  get_system_stats: 'pc_bridge',
  search_contacts: 'web',
  list_contacts: 'web',
  create_contact: 'web',
  delete_contact: 'web',
};

const ACTION_DISPLAY_LABELS: Record<string, string> = {
  take_camera_snapshot: 'Capturing camera snapshot',
  get_gps_location: 'Reading GPS coordinates',
  get_sensor_data: 'Sampling motion sensors',
  open_url: 'Opening destination',
  search_youtube: 'Playing on YouTube',
  send_whatsapp: 'Sending WhatsApp message',
  send_instagram: 'Sending Instagram message',
  make_call: 'Connecting phone call',
  send_sms: 'Opening native SMS composer',
  copy_to_clipboard: 'Copying to system clipboard',
  set_timer_alarm: 'Setting native clock timer/alarm',
  set_alarm: 'Setting native Android alarm',
  open_android_app: 'Launching native Android app',
  android_system_control: 'Running Android OS control',
  android_ui_automation: 'Automating Android screen interaction',
  run_android_os_action: 'Triggering Android OS Webhook Bridge',
  open_pc_app: 'Launching PC application',
  close_pc_app: 'Closing PC application',
  window_control: 'Controlling PC window',
  mouse_control: 'Controlling PC mouse',
  system_control: 'Running PC system control',
  type_text: 'Typing on PC keyboard',
  press_hotkey: 'Pressing PC shortcut',
  pc_clipboard: 'Accessing PC clipboard',
  file_operation: 'Running PC file operation',
  take_pc_screenshot: 'Capturing live PC screenshot',
  run_custom_script: 'Running PC terminal command',
  get_system_stats: 'Reading PC hardware telemetry',
  search_contacts: 'Searching Contacts',
  list_contacts: 'Opening Contacts',
  create_contact: 'Creating Contact',
  delete_contact: 'Deleting Contact',
};

export function getAutomationTier(actionName: string): AutomationTier {
  return TIER_MAP[actionName] || 'web';
}

export function formatActionDisplayLabel(actionName: string): string {
  return ACTION_DISPLAY_LABELS[actionName] || `Running ${actionName}`;
}

/**
 * Sensitive PC bridge, mobile automation, or Google Contacts write/delete commands that require
 * explicit user confirmation in the UI before executing.
 */
export function isSensitiveBridgeAction(
  actionName: string,
  args?: Record<string, unknown>
): boolean {
  if (actionName === 'run_custom_script') return true;
  if (actionName === 'create_contact' || actionName === 'delete_contact') return true;
  if (actionName === 'system_control') {
    const cmd = String(args?.command || '').toLowerCase();
    return (
      cmd === 'shutdown' ||
      cmd === 'restart' ||
      cmd === 'empty_recycle_bin'
    );
  }
  if (actionName === 'send_sms') return true;
  if (actionName === 'run_android_os_action') {
    const act = String(args?.action || '').trim().toLowerCase();
    return act === 'lock_screen';
  }
  if (actionName === 'android_system_control') {
    const cmd = String(args?.command || args?.action || '').trim().toLowerCase();
    return cmd === 'lock_screen';
  }
  return false;
}

export async function testLocalBridgeHealth(
  overrideUrl?: string,
  overrideToken?: string
): Promise<BridgeHealthResult> {
  const baseUrl = (overrideUrl ?? getBridgeUrl()).trim().replace(/\/+$/, '');
  const token = (overrideToken ?? getBridgeToken()).trim();
  const started = performance.now();

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 3200);

  try {
    const headers: Record<string, string> = {};
    if (token) headers['X-Bridge-Token'] = token;

    const res = await fetch(`${baseUrl}/health`, {
      method: 'GET',
      headers,
      signal: controller.signal,
    });
    const latencyMs = Math.max(1, Math.round(performance.now() - started));

    if (!res.ok) {
      return {
        online: false,
        latencyMs,
        error: `Bridge responded with HTTP ${res.status}.`,
      };
    }

    const data = (await res.json().catch(() => ({}))) as {
      status?: string;
      platform?: string;
      version?: string;
      mcp?: boolean;
    };
    return {
      online: true,
      latencyMs,
      platform: data.platform || 'Desktop OS',
      version: data.version || '3.0',
      mcpEnabled: Boolean(data.mcp),
    };
  } catch (err) {
    const latencyMs = Math.max(1, Math.round(performance.now() - started));
    const isMixedContent =
      typeof window !== 'undefined' &&
      window.location.protocol === 'https:' &&
      baseUrl.startsWith('http://') &&
      !baseUrl.includes('127.0.0.1') &&
      !baseUrl.includes('localhost');

    return {
      online: false,
      latencyMs,
      error: isMixedContent
        ? 'HTTPS page cannot reach a remote HTTP LAN address directly unless localhost or tunneled.'
        : err instanceof Error && err.name === 'AbortError'
          ? 'Timed out reaching Local OS Bridge (3.2s).'
          : 'Local OS Bridge is offline. Run `python jarvis_os_bridge.py` on your PC.',
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function executeBridgeCommand(
  action: string,
  params: Record<string, unknown> = {}
): Promise<AutomationExecutionResult> {
  const baseUrl = getBridgeUrl();
  const token = getBridgeToken();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 12000);

  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['X-Bridge-Token'] = token;

    const res = await fetch(`${baseUrl}/execute`, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({ action, params }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      status?: string;
      message?: string;
      data?: Record<string, unknown>;
      inlineImageBase64?: string;
    };

    if (!res.ok || data.status === 'error') {
      const errMsg = data.message || `Bridge execution failed (HTTP ${res.status}).`;
      return {
        ok: false,
        tier: 'pc_bridge',
        summary: errMsg,
        response: { status: 'error', message: errMsg },
      };
    }

    const summary = data.message || `Executed ${action} on local PC.`;
    return {
      ok: true,
      tier: 'pc_bridge',
      summary,
      response: {
        status: 'success',
        message: summary,
        ...(data.data ? { data: data.data } : {}),
      },
      ...(data.inlineImageBase64 ? { inlineImageBase64: data.inlineImageBase64 } : {}),
    };
  } catch {
    const offlineMsg =
      'Local PC Bridge is offline on port 8765. Start `python jarvis_os_bridge.py` on your PC (downloadable in Settings -> Local OS Bridge).';
    return {
      ok: false,
      tier: 'pc_bridge',
      summary: offlineMsg,
      response: { status: 'offline', message: offlineMsg },
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export interface MobileBridgeTestResult {
  online: boolean;
  latencyMs: number;
  endpointUrl: string;
  message: string;
  error?: string;
}

function normalizeFullMacroDroidTriggerUrl(rawUrl: string): string | null {
  try {
    const withScheme = /^https?:\/\//i.test(rawUrl.trim()) ? rawUrl.trim() : `https://${rawUrl.trim()}`;
    const parsed = new URL(withScheme);
    if (
      (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') ||
      parsed.hostname.toLowerCase() !== 'trigger.macrodroid.com'
    ) {
      return null;
    }
    const segments = parsed.pathname.replace(/\/+$/, '').split('/').filter(Boolean);
    if (segments.length !== 2 || !/^[a-zA-Z0-9_-]{8,80}$/.test(segments[0])) {
      return null;
    }
    const encodedTrigger = validateAndEncodeMacroDroidTrigger(segments[1]);
    if (!encodedTrigger) return null;
    const customEntries = extractSafeCustomQueryEntries(parsed.search, false);
    const encodedSearch = customEntries.length > 0 ? `?${encodeMacroDroidQuery(customEntries)}` : '';
    return `https://trigger.macrodroid.com/${segments[0]}/${encodedTrigger}${encodedSearch}`;
  } catch {
    return null;
  }
}

interface RawWebhookDispatchResult {
  ok: boolean;
  httpStatus?: number;
  bodyText: string;
  endpointUrl: string;
  statusCode: 'success' | 'not_installed' | 'macro_not_found' | 'unreachable' | 'timeout' | 'http_error';
  viaRelay?: boolean;
  unverifiedNoCors?: boolean;
  relayError?: string;
}

function inspectWebhookBodyStatus(
  httpOk: boolean,
  httpStatus: number,
  bodyText: string,
  endpointUrl: string
): RawWebhookDispatchResult {
  const lowerBody = bodyText.toLowerCase();
  if (
    lowerBody.includes('not_installed') ||
    lowerBody.includes('not installed') ||
    lowerBody.includes('app_not_found') ||
    lowerBody.includes('app not found')
  ) {
    return {
      ok: false,
      httpStatus,
      bodyText,
      endpointUrl,
      statusCode: 'not_installed',
    };
  }
  if (
    httpStatus === 404 ||
    lowerBody.includes('no matching trigger') ||
    lowerBody.includes('trigger not found') ||
    lowerBody.includes('macro not found')
  ) {
    return {
      ok: false,
      httpStatus,
      bodyText,
      endpointUrl,
      statusCode: 'macro_not_found',
    };
  }
  if (!httpOk) {
    return {
      ok: false,
      httpStatus,
      bodyText,
      endpointUrl,
      statusCode: 'http_error',
    };
  }
  return {
    ok: true,
    httpStatus,
    bodyText,
    endpointUrl,
    statusCode: 'success',
  };
}

function buildMasterTargetUrl(
  cleanUrl: string,
  mode: WebhookUrlMode,
  action: string,
  app?: string,
  value?: string,
  packageName?: string,
  text?: string,
  direction?: string,
  phone?: string
): string {
  const queryEntries: Array<[string, string]> = [];
  let baseWithoutQuery = cleanUrl;
  try {
    const parsed = new URL(cleanUrl);
    baseWithoutQuery = `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
    queryEntries.push(...extractSafeCustomQueryEntries(parsed.search, true));
  } catch {
    const qIdx = cleanUrl.indexOf('?');
    if (qIdx >= 0) {
      baseWithoutQuery = cleanUrl.slice(0, qIdx).replace(/\/+$/, '');
    }
  }

  queryEntries.push(['action', action]);
  if (app) queryEntries.push(['app', app]);
  if (value) queryEntries.push(['value', value]);
  // Always emit package (defaulting to "none") so MacroDroid overwrites stale [lv=package]
  // local variables from earlier runs (prevents unlisted apps from re-opening Chrome/YouTube).
  queryEntries.push(['package', packageName?.trim() || 'none']);
  if (text) queryEntries.push(['text', text]);
  if (phone) queryEntries.push(['phone', phone]);
  if (direction) queryEntries.push(['direction', direction]);

  const encodedQuery = encodeMacroDroidQuery(queryEntries);
  return mode === 'full_single'
    ? `${baseWithoutQuery}?${encodedQuery}`
    : `${baseWithoutQuery}/${encodeURIComponent(action)}?${encodedQuery}`;
}

async function dispatchRawMobileWebhook(params: {
  baseUrl: string;
  action: string;
  app?: string;
  value: string;
  packageName?: string;
  text?: string;
  phone?: string;
  direction?: string;
  timeoutMs?: number;
}): Promise<RawWebhookDispatchResult> {
  const {
    baseUrl,
    action,
    app,
    value,
    packageName,
    text,
    phone,
    direction,
    timeoutMs = 6000,
  } = params;
  const detected = detectWebhookUrlMode(baseUrl);
  const cleanUrl = detected.cleanUrl || baseUrl.trim().replace(/\/+$/, '');
  const effectivePackage = packageName?.trim() || 'none';
  const targetUrl = buildMasterTargetUrl(
    cleanUrl,
    detected.mode,
    action,
    app,
    value,
    effectivePackage,
    text,
    direction,
    phone
  );

  // 1. For MacroDroid Cloud URLs (both Full Single Trigger URLs & Device Base URLs),
  // use our strictly allowlisted backend relay so we receive real HTTP 200 vs 404 & body text.
  if (detected.isMacroDroidCloud && (detected.mode === 'full_single' || detected.mode === 'device_base')) {
    const relayController = new AbortController();
    const relayTimer = window.setTimeout(() => relayController.abort(), timeoutMs);
    try {
      const relayPayload =
        detected.mode === 'full_single'
          ? {
              fullWebhookUrl: cleanUrl,
              action,
              ...(app ? { app } : {}),
              value,
              packageName: effectivePackage,
              ...(text ? { text } : {}),
              ...(phone ? { phone } : {}),
              ...(direction ? { direction } : {}),
            }
          : {
              webhookUrl: cleanUrl,
              action,
              ...(app ? { app } : {}),
              value,
              packageName: effectivePackage,
              ...(text ? { text } : {}),
              ...(phone ? { phone } : {}),
              ...(direction ? { direction } : {}),
            };

      const relayRes = await fetch(resolveApiUrl('/api/mobile-webhook'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: relayController.signal,
        body: JSON.stringify(relayPayload),
      });
      const contentType = relayRes.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = (await relayRes.json().catch(() => null)) as {
          ok?: boolean;
          httpStatus?: number;
          body?: string;
          error?: string;
          dispatchedUrl?: string;
        } | null;
        if (data) {
          const resolvedEndpoint =
            typeof data.dispatchedUrl === 'string' && data.dispatchedUrl
              ? data.dispatchedUrl
              : targetUrl;
          const resolvedStatus =
            typeof data.httpStatus === 'number' ? data.httpStatus : relayRes.status;
          const bodyStr = String(data.body || '').trim();
          const relayError = typeof data.error === 'string' ? data.error.trim() : undefined;

          if (resolvedStatus === 504) {
            return {
              ok: false,
              httpStatus: 504,
              bodyText: bodyStr,
              endpointUrl: resolvedEndpoint,
              statusCode: 'timeout',
              viaRelay: true,
              relayError: relayError || 'Timed out waiting for MacroDroid Cloud.',
            };
          }
          if (resolvedStatus === 502 && !bodyStr) {
            return {
              ok: false,
              httpStatus: 502,
              bodyText: '',
              endpointUrl: resolvedEndpoint,
              statusCode: 'unreachable',
              viaRelay: true,
              relayError: relayError || 'Relay could not reach MacroDroid Cloud.',
            };
          }
          const inspected = inspectWebhookBodyStatus(
            Boolean(data.ok),
            resolvedStatus,
            bodyStr,
            resolvedEndpoint
          );
          return {
            ...inspected,
            viaRelay: true,
            ...(relayError ? { relayError } : {}),
          };
        }
      }
      // If the relay returned an explicit non-404 error (e.g. 400/403/500/502/504) without JSON,
      // do NOT double-fire via no-cors! Only fall back to direct fetch if /api/mobile-webhook itself is 404.
      if (relayRes.status !== 404) {
        return {
          ok: false,
          httpStatus: relayRes.status,
          bodyText: '',
          endpointUrl: targetUrl,
          statusCode: relayRes.status === 504 ? 'timeout' : 'http_error',
          viaRelay: true,
          relayError: `Webhook relay returned HTTP ${relayRes.status}.`,
        };
      }
    } catch (relayErr) {
      if (relayErr instanceof Error && relayErr.name === 'AbortError') {
        return {
          ok: false,
          bodyText: '',
          endpointUrl: targetUrl,
          statusCode: 'timeout',
          viaRelay: true,
          relayError: 'Timed out waiting for MacroDroid webhook relay.',
        };
      }
      // Fall through to direct fetch ONLY when relay endpoint itself is unreachable/offline
    } finally {
      window.clearTimeout(relayTimer);
    }
  }

  // 2. Direct client-side fetch (fast timeout for local phone Tasker/MacroDroid 127.0.0.1 servers or relay-missing fallback)
  const directTimeoutMs = Math.min(timeoutMs, 2800);
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), directTimeoutMs);
  try {
    try {
      const res = await fetch(targetUrl, {
        method: 'GET',
        signal: controller.signal,
      });
      const bodyText = (await res.text().catch(() => '')).trim().slice(0, 240);
      return inspectWebhookBodyStatus(res.ok, res.status, bodyText, targetUrl);
    } catch (fetchErr) {
      if (fetchErr instanceof Error && fetchErr.name === 'AbortError') {
        return { ok: false, bodyText: '', endpointUrl: targetUrl, statusCode: 'timeout' };
      }
      await fetch(targetUrl, {
        method: 'GET',
        mode: 'no-cors',
        signal: controller.signal,
      });
      return {
        ok: true,
        httpStatus: 0,
        bodyText: '',
        endpointUrl: targetUrl,
        statusCode: 'success',
        unverifiedNoCors: true,
      };
    }
  } catch (err) {
    return {
      ok: false,
      bodyText: '',
      endpointUrl: targetUrl,
      statusCode: err instanceof Error && err.name === 'AbortError' ? 'timeout' : 'unreachable',
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function testMobileWebhookBridge(
  overrideUrl?: string
): Promise<MobileBridgeTestResult> {
  const rawInput = (overrideUrl ?? getMobileWebhookUrl()).trim();
  const started = performance.now();

  if (!rawInput) {
    return {
      online: false,
      latencyMs: 0,
      endpointUrl: '',
      message: 'No Master Webhook URL entered',
      error:
        'Paste a Full Single URL (e.g. https://trigger.macrodroid.com/YOUR_ID/jarvis) or Device Base URL (https://trigger.macrodroid.com/YOUR_ID).',
    };
  }

  if (rawInput.includes('YOUR_DEVICE_ID')) {
    return {
      online: false,
      latencyMs: 0,
      endpointUrl: rawInput,
      message: 'Placeholder Device ID',
      error: 'Replace YOUR_DEVICE_ID with your real MacroDroid Webhook Device ID.',
    };
  }

  const detected = detectWebhookUrlMode(rawInput);
  if (detected.mode === 'invalid' || !detected.cleanUrl) {
    return {
      online: false,
      latencyMs: 0,
      endpointUrl: rawInput,
      message: 'Invalid Webhook URL',
      error: detected.summary,
    };
  }

  const dispatched = await dispatchRawMobileWebhook({
    baseUrl: detected.cleanUrl,
    action: 'battery_status',
    value: 'jarvis_test',
    timeoutMs: 6500,
  });
  const latencyMs = Math.max(1, Math.round(performance.now() - started));

  if (dispatched.ok) {
    return {
      online: true,
      latencyMs,
      endpointUrl: dispatched.endpointUrl,
      message: dispatched.bodyText
        ? `Master Webhook Connected (${latencyMs}ms) · "${dispatched.bodyText}"`
        : dispatched.unverifiedNoCors || dispatched.httpStatus === 0
          ? `Ping Sent via Browser Fallback (${latencyMs}ms · response unverified)`
          : `Master Webhook Connected (${latencyMs}ms · HTTP ${dispatched.httpStatus})`,
    };
  }

  if (dispatched.statusCode === 'macro_not_found') {
    return {
      online: false,
      latencyMs,
      endpointUrl: dispatched.endpointUrl,
      message:
        detected.mode === 'full_single'
          ? `Single Master trigger not found (HTTP ${dispatched.httpStatus || 404})`
          : `Base URL reachable, but "battery_status" trigger not found (HTTP ${dispatched.httpStatus || 404})`,
      error:
        detected.mode === 'full_single'
          ? 'Verify your MacroDroid macro is enabled and its Webhook URL matches the exact URL pasted above.'
          : 'Your MacroDroid Device ID works! Create a MacroDroid Webhook trigger named "battery_status" (or paste a Full Single URL like .../YOUR_ID/jarvis).',
    };
  }

  return {
    online: false,
    latencyMs,
    endpointUrl: dispatched.endpointUrl,
    message:
      dispatched.statusCode === 'http_error'
        ? `Webhook returned HTTP ${dispatched.httpStatus}`
        : dispatched.statusCode === 'timeout'
          ? 'Master Webhook Timed Out'
          : 'Master Webhook Unreachable',
    error:
      dispatched.relayError ||
      (dispatched.statusCode === 'timeout'
        ? 'Timed out waiting for Master Webhook Bridge.'
        : 'Could not reach the Webhook URL. Check your URL or local Tasker server.'),
  };
}

export async function testMasterAppWebhook(
  appName: string,
  overrideUrl?: string
): Promise<MobileBridgeTestResult> {
  const rawInput = (overrideUrl ?? getMobileWebhookUrl()).trim();
  const started = performance.now();

  if (!rawInput || rawInput.includes('YOUR_DEVICE_ID')) {
    return {
      online: false,
      latencyMs: 0,
      endpointUrl: rawInput,
      message: 'No Master Webhook URL configured',
      error: 'Enter your real Single Master Webhook URL first before testing app launch.',
    };
  }

  const detected = detectWebhookUrlMode(rawInput);
  if (detected.mode === 'invalid' || !detected.cleanUrl) {
    return {
      online: false,
      latencyMs: 0,
      endpointUrl: rawInput,
      message: 'Invalid Master Webhook URL',
      error: detected.summary,
    };
  }

  const matched = findKnownAndroidApp(appName);
  const canonicalKey = matched?.key || normalizeAppWebhookKey(appName) || appName.trim().toLowerCase();
  const appSlug = toMacroDroidAppSlug(canonicalKey);
  const displayName = matched?.spec.displayName || appName.trim() || 'App';
  const pkg = matched?.spec.packageName;

  const dispatched = await dispatchRawMobileWebhook({
    baseUrl: detected.cleanUrl,
    action: 'open_app',
    app: appSlug,
    value: displayName,
    packageName: pkg,
    timeoutMs: 6500,
  });
  const latencyMs = Math.max(1, Math.round(performance.now() - started));

  if (dispatched.ok) {
    return {
      online: true,
      latencyMs,
      endpointUrl: dispatched.endpointUrl,
      message:
        dispatched.unverifiedNoCors || dispatched.httpStatus === 0
          ? `Sent ${displayName} launch via Browser Fallback (app=${appSlug}) · ${latencyMs}ms`
          : `Sent ${displayName} launch (app=${appSlug}) · ${latencyMs}ms · HTTP ${dispatched.httpStatus || 200}`,
    };
  }

  if (dispatched.statusCode === 'macro_not_found') {
    return {
      online: false,
      latencyMs,
      endpointUrl: dispatched.endpointUrl,
      message:
        detected.mode === 'full_single'
          ? `Master trigger not found (HTTP ${dispatched.httpStatus || 404})`
          : `"open_app" trigger not found on Base URL (HTTP ${dispatched.httpStatus || 404})`,
      error:
        detected.mode === 'full_single'
          ? 'Make sure your single MacroDroid macro is enabled and uses this exact Webhook URL.'
          : 'Create a MacroDroid trigger named "open_app" or paste a Full Single URL like .../YOUR_ID/jarvis.',
    };
  }

  return {
    online: false,
    latencyMs,
    endpointUrl: dispatched.endpointUrl,
    message:
      dispatched.statusCode === 'timeout'
        ? `Timed out testing ${displayName}`
        : `Could not send ${displayName} test (HTTP ${dispatched.httpStatus || 'ERR'})`,
    error: dispatched.relayError || 'Verify your Master Webhook URL and internet connection.',
  };
}

export async function testMasterUiWebhook(
  uiAction: 'ui_scroll_down' | 'ui_swipe_up' | 'ui_back',
  overrideUrl?: string
): Promise<MobileBridgeTestResult> {
  const rawInput = (overrideUrl ?? getMobileWebhookUrl()).trim();
  const started = performance.now();

  if (!rawInput || rawInput.includes('YOUR_DEVICE_ID')) {
    return {
      online: false,
      latencyMs: 0,
      endpointUrl: rawInput,
      message: 'No Master Webhook URL configured',
      error: 'Enter your Single Master Webhook URL first before testing UI gestures.',
    };
  }

  const detected = detectWebhookUrlMode(rawInput);
  if (detected.mode === 'invalid' || !detected.cleanUrl) {
    return {
      online: false,
      latencyMs: 0,
      endpointUrl: rawInput,
      message: 'Invalid Master Webhook URL',
      error: detected.summary,
    };
  }

  const direction = uiAction === 'ui_scroll_down' ? 'down' : uiAction === 'ui_swipe_up' ? 'up' : '';
  const dispatched = await dispatchRawMobileWebhook({
    baseUrl: detected.cleanUrl,
    action: uiAction,
    value: '1',
    direction: direction || undefined,
    packageName: 'none',
    timeoutMs: 6500,
  });
  const latencyMs = Math.max(1, Math.round(performance.now() - started));

  if (dispatched.ok) {
    return {
      online: true,
      latencyMs,
      endpointUrl: dispatched.endpointUrl,
      message:
        dispatched.unverifiedNoCors || dispatched.httpStatus === 0
          ? `Sent ${uiAction} via Browser Fallback · ${latencyMs}ms`
          : `Sent ${uiAction} · ${latencyMs}ms · HTTP ${dispatched.httpStatus || 200}`,
    };
  }

  return {
    online: false,
    latencyMs,
    endpointUrl: dispatched.endpointUrl,
    message:
      dispatched.statusCode === 'macro_not_found'
        ? `Trigger not found for ${uiAction} (HTTP ${dispatched.httpStatus || 404})`
        : `Could not send ${uiAction} (HTTP ${dispatched.httpStatus || 'ERR'})`,
    error:
      dispatched.relayError ||
      'Make sure your Single Master macro handles UI actions ([lv=action] = ui_scroll_down / ui_swipe_up).',
  };
}

async function dispatchDirectWebhookUrl(
  fullUrl: string,
  timeoutMs = 6000
): Promise<RawWebhookDispatchResult> {
  const rawClean = fullUrl.trim();
  const normalizedMacroDroidUrl = normalizeFullMacroDroidTriggerUrl(rawClean);
  const targetUrl = normalizedMacroDroidUrl || rawClean;

  // 1. For MacroDroid Cloud full trigger URLs, route through our strictly allowlisted backend relay
  // so we receive real HTTP 200 vs 404 status without browser CORS blindness.
  if (normalizedMacroDroidUrl) {
    const relayController = new AbortController();
    const relayTimer = window.setTimeout(() => relayController.abort(), timeoutMs);
    try {
      const relayRes = await fetch(resolveApiUrl('/api/mobile-webhook'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: relayController.signal,
        body: JSON.stringify({ fullWebhookUrl: normalizedMacroDroidUrl }),
      });
      const contentType = relayRes.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = (await relayRes.json().catch(() => null)) as {
          ok?: boolean;
          httpStatus?: number;
          body?: string;
          error?: string;
          dispatchedUrl?: string;
        } | null;
        if (data) {
          const resolvedEndpoint =
            typeof data.dispatchedUrl === 'string' && data.dispatchedUrl
              ? data.dispatchedUrl
              : normalizedMacroDroidUrl;
          const resolvedStatus =
            typeof data.httpStatus === 'number' ? data.httpStatus : relayRes.status;
          const bodyStr = String(data.body || '').trim();
          const relayError = typeof data.error === 'string' ? data.error.trim() : undefined;

          if (resolvedStatus === 504) {
            return {
              ok: false,
              httpStatus: 504,
              bodyText: bodyStr,
              endpointUrl: resolvedEndpoint,
              statusCode: 'timeout',
              viaRelay: true,
              relayError: relayError || 'Timed out waiting for MacroDroid Cloud.',
            };
          }
          if (resolvedStatus === 502 && !bodyStr) {
            return {
              ok: false,
              httpStatus: 502,
              bodyText: '',
              endpointUrl: resolvedEndpoint,
              statusCode: 'unreachable',
              viaRelay: true,
              relayError: relayError || 'Relay could not reach MacroDroid Cloud.',
            };
          }
          const inspected = inspectWebhookBodyStatus(
            Boolean(data.ok),
            resolvedStatus,
            bodyStr,
            resolvedEndpoint
          );
          return {
            ...inspected,
            viaRelay: true,
            ...(relayError ? { relayError } : {}),
          };
        }
      }
      if (relayRes.status !== 404) {
        return {
          ok: false,
          httpStatus: relayRes.status,
          bodyText: '',
          endpointUrl: targetUrl,
          statusCode: relayRes.status === 504 ? 'timeout' : 'http_error',
          viaRelay: true,
          relayError: `Webhook relay returned HTTP ${relayRes.status}.`,
        };
      }
    } catch (relayErr) {
      if (relayErr instanceof Error && relayErr.name === 'AbortError') {
        return {
          ok: false,
          bodyText: '',
          endpointUrl: targetUrl,
          statusCode: 'timeout',
          viaRelay: true,
          relayError: 'Timed out waiting for MacroDroid webhook relay.',
        };
      }
      // Fall through to direct fetch ONLY if relay route itself is unreachable/offline
    } finally {
      window.clearTimeout(relayTimer);
    }
  }

  // 2. Direct client-side GET (for local phone Tasker servers or relay-missing fallback)
  const directTimeoutMs = Math.min(timeoutMs, 2800);
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), directTimeoutMs);
  try {
    try {
      const res = await fetch(targetUrl, { method: 'GET', signal: controller.signal });
      const bodyText = (await res.text().catch(() => '')).trim().slice(0, 240);
      return inspectWebhookBodyStatus(res.ok, res.status, bodyText, targetUrl);
    } catch (fetchErr) {
      if (fetchErr instanceof Error && fetchErr.name === 'AbortError') {
        return { ok: false, bodyText: '', endpointUrl: targetUrl, statusCode: 'timeout' };
      }
      await fetch(targetUrl, { method: 'GET', mode: 'no-cors', signal: controller.signal });
      return {
        ok: true,
        httpStatus: 0,
        bodyText: '',
        endpointUrl: targetUrl,
        statusCode: 'success',
        unverifiedNoCors: true,
      };
    }
  } catch (err) {
    return {
      ok: false,
      bodyText: '',
      endpointUrl: targetUrl,
      statusCode: err instanceof Error && err.name === 'AbortError' ? 'timeout' : 'unreachable',
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function testPerAppWebhook(
  webhookUrl: string,
  appName: string
): Promise<MobileBridgeTestResult> {
  const cleanUrl = webhookUrl.trim();
  const started = performance.now();

  if (!cleanUrl || cleanUrl.includes('YOUR_DEVICE_ID')) {
    return {
      online: false,
      latencyMs: 0,
      endpointUrl: cleanUrl,
      message: `Invalid Webhook URL for ${appName}`,
      error: 'Enter a real MacroDroid or Tasker Webhook URL for this app.',
    };
  }

  const dispatched = await dispatchDirectWebhookUrl(cleanUrl, 6500);
  const latencyMs = Math.max(1, Math.round(performance.now() - started));

  if (dispatched.ok) {
    return {
      online: true,
      latencyMs,
      endpointUrl: dispatched.endpointUrl,
      message:
        dispatched.unverifiedNoCors || dispatched.httpStatus === 0
          ? `Sent ${appName} via Browser Fallback (${latencyMs}ms · response unverified)`
          : `Triggered ${appName} (${latencyMs}ms · HTTP ${dispatched.httpStatus || 200})`,
    };
  }

  if (dispatched.statusCode === 'macro_not_found') {
    return {
      online: false,
      latencyMs,
      endpointUrl: dispatched.endpointUrl,
      message: `Trigger not found for ${appName} (HTTP ${dispatched.httpStatus || 404})`,
      error: 'Verify the MacroDroid macro is enabled and its Webhook URL matches exactly.',
    };
  }

  return {
    online: false,
    latencyMs,
    endpointUrl: dispatched.endpointUrl,
    message:
      dispatched.statusCode === 'timeout'
        ? `Timed out calling ${appName} webhook`
        : `Failed to trigger ${appName} (HTTP ${dispatched.httpStatus || 'ERR'})`,
    error: dispatched.relayError || 'Check your phone internet connection and Webhook URL.',
  };
}

function normalizeMacroDroidHardwareAction(
  rawAction: string,
  rawValue: string
): { action: string; value: string } {
  const lower = rawAction.trim().toLowerCase().replace(/[\s-]+/g, '_');
  const valLower = rawValue.trim().toLowerCase();

  switch (lower) {
    case 'flashlight_on':
    case 'torch_on':
    case 'turn_on_flashlight':
    case 'flashlight_enable':
      return { action: 'torch_on', value: rawValue };
    case 'flashlight_off':
    case 'torch_off':
    case 'turn_off_flashlight':
    case 'flashlight_disable':
      return { action: 'torch_off', value: rawValue };
    case 'flashlight':
    case 'torch':
      return {
        action: /^(off|false|0|disable)$/.test(valLower) ? 'torch_off' : 'torch_on',
        value: rawValue,
      };
    case 'set_volume':
    case 'volume_set':
    case 'volume':
      return { action: 'volume_set', value: rawValue };
    case 'volume_up':
      return { action: 'volume_set', value: rawValue || 'up' };
    case 'volume_down':
      return { action: 'volume_set', value: rawValue || 'down' };
    case 'mute':
    case 'volume_mute':
      return { action: 'volume_set', value: '0' };
    case 'set_brightness':
    case 'brightness_set':
    case 'brightness':
      return { action: 'brightness_set', value: rawValue };
    case 'wifi_toggle':
    case 'toggle_wifi':
    case 'wifi':
      return { action: 'wifi_toggle', value: rawValue };
    case 'wifi_on':
      return { action: 'wifi_toggle', value: rawValue || 'on' };
    case 'wifi_off':
      return { action: 'wifi_toggle', value: rawValue || 'off' };
    case 'bluetooth_toggle':
    case 'toggle_bluetooth':
    case 'bluetooth':
      return { action: 'bluetooth_toggle', value: rawValue };
    case 'bluetooth_on':
      return { action: 'bluetooth_toggle', value: rawValue || 'on' };
    case 'bluetooth_off':
      return { action: 'bluetooth_toggle', value: rawValue || 'off' };
    case 'dnd_on':
    case 'do_not_disturb_on':
    case 'silent_mode':
      return { action: 'dnd_on', value: rawValue || 'on' };
    case 'dnd_off':
    case 'do_not_disturb_off':
      return { action: 'dnd_off', value: rawValue || 'off' };
    case 'dnd':
    case 'do_not_disturb':
      return {
        action: /^(off|false|0|disable)$/.test(valLower) ? 'dnd_off' : 'dnd_on',
        value: rawValue,
      };
    case 'lock_screen':
    case 'screen_lock':
    case 'lock':
      return { action: 'lock_screen', value: rawValue };
    case 'battery_status':
    case 'device_status':
    case 'battery':
      return { action: 'battery_status', value: rawValue };
    default:
      return { action: lower, value: rawValue };
  }
}

export async function executeMobileWebhookAction(
  rawAction: string,
  rawValue?: unknown,
  extraParams?: { packageName?: string; userUtterance?: string }
): Promise<AutomationExecutionResult> {
  const initialValue =
    rawValue !== undefined && rawValue !== null ? String(rawValue).trim() : '';
  const normalized = normalizeMacroDroidHardwareAction(rawAction, initialValue);
  const action = normalized.action;
  const value = normalized.value;
  const webhookUrl = getMobileWebhookUrl().replace(/\/+$/, '');
  const settingsLaunchAction: AutomationLaunchAction = {
    uri: '#open_macrodroid_setup',
    label: 'Open Webhook Settings',
    requiresTap: true,
    actionType: 'open_settings',
  };

  // Route any legacy `open_app` tool call through the unified per-app webhook / native launcher.
  if (action === 'open_app' && value) {
    return openAndroidAppSmart(value, extraParams?.packageName, extraParams?.userUtterance);
  }

  // If running inside the Native Capacitor Android APK and no webhook is configured, execute supported hardware actions natively
  if (!hasMobileWebhookConfigured() && isNativeApp()) {
    try {
      if (action === 'battery_status') {
        const statusRes = await AndroidAutomation.getDeviceStatus();
        return {
          ok: statusRes.success,
          tier: 'android',
          summary: statusRes.message,
          response: { ...statusRes, action },
        };
      }
      if (action === 'volume_set' && value && !Number.isNaN(Number(value))) {
        const volRes = await AndroidAutomation.setVolumePercent({ level: Number(value) });
        return {
          ok: volRes.success,
          tier: 'android',
          summary: volRes.message,
          response: { ...volRes, action, value },
        };
      }
      if (action === 'torch_on' || action === 'torch_off') {
        const mapped = action === 'torch_on' ? 'flashlight_on' : 'flashlight_off';
        const res = await AndroidAutomation.systemControl({ action: mapped });
        return {
          ok: res.success,
          tier: 'android',
          summary: res.message || `Executed ${action} on Android.`,
          response: { status: res.success ? 'success' : 'error', action, message: res.message },
        };
      }
    } catch {
      // fall through to webhook check
    }
  }

  if (!hasMobileWebhookConfigured() || !webhookUrl) {
    const setupMsg =
      'Mobile Automation Bridge (MacroDroid / Tasker) Webhook URL is not configured yet. Tap "Open Webhook Settings" below and save your Single Master Webhook URL (e.g. https://trigger.macrodroid.com/YOUR_DEVICE_ID/jarvis) or Device Base URL.';
    return {
      ok: false,
      tier: 'android',
      summary: setupMsg,
      response: {
        status: 'webhook_not_configured',
        action,
        value,
        message: setupMsg,
      },
      launchAction: settingsLaunchAction,
    };
  }

  const detectedMode = detectWebhookUrlMode(webhookUrl).mode;
  const dispatched = await dispatchRawMobileWebhook({
    baseUrl: webhookUrl,
    action,
    value,
    packageName: extraParams?.packageName,
    timeoutMs: 6000,
  });

  if (dispatched.statusCode === 'not_installed') {
    const msg = value
      ? `${value} is not installed on your Android device.`
      : 'The requested app is not installed on your Android device.';
    return {
      ok: false,
      tier: 'android',
      summary: msg,
      response: {
        status: 'not_installed',
        action,
        value,
        webhookResponse: dispatched.bodyText,
        message: msg,
      },
    };
  }

  if (dispatched.statusCode === 'macro_not_found') {
    const msg =
      detectedMode === 'full_single'
        ? `Single Master Webhook returned HTTP ${dispatched.httpStatus || 404} for "${action}". Verify that your Master MacroDroid macro is enabled and its URL in Settings matches.`
        : `MacroDroid Webhook trigger "${action}" was not found on your phone (HTTP ${dispatched.httpStatus || 404}). Create a Webhook trigger named "${action}" in MacroDroid or switch to a Full Single Master URL.`;
    return {
      ok: false,
      tier: 'android',
      summary: msg,
      response: {
        status: 'macro_not_found',
        action,
        value,
        httpStatus: dispatched.httpStatus || 404,
        webhookResponse: dispatched.bodyText,
        message: msg,
      },
      launchAction: settingsLaunchAction,
    };
  }

  if (!dispatched.ok) {
    const errMsg =
      dispatched.relayError ||
      (dispatched.statusCode === 'timeout'
        ? `Timed out calling Mobile Webhook Bridge for "${action}".`
        : dispatched.statusCode === 'http_error'
          ? `MacroDroid / Tasker Webhook returned HTTP ${dispatched.httpStatus} for action "${action}".`
          : `Could not reach the configured MacroDroid / Tasker Webhook URL for "${action}". Please verify your Single Master Webhook URL in Settings.`);
    return {
      ok: false,
      tier: 'android',
      summary: errMsg,
      response: {
        status: 'error',
        action,
        value,
        httpStatus: dispatched.httpStatus,
        message: errMsg,
      },
      launchAction: settingsLaunchAction,
    };
  }

  const summary = value
    ? `Triggered Android OS action "${action}" (${value}) via Mobile Webhook Bridge.`
    : `Triggered Android OS action "${action}" via Mobile Webhook Bridge.`;

  return {
    ok: true,
    tier: 'android',
    summary: dispatched.bodyText ? `${summary} (${dispatched.bodyText})` : summary,
    response: {
      status: 'success',
      action,
      value,
      ...(dispatched.unverifiedNoCors ? { unverifiedNoCors: true } : {}),
      webhookResponse: dispatched.bodyText || 'Triggered',
      message: summary,
    },
  };
}

// ============================================================================
// Native Android App Launch Registry
// - Class A ('browsable_intent' / 'direct_scheme'): Opens natively from Chrome
//   WITHOUT MacroDroid, protected by JARVIS self-fallback (/#app_not_installed=...)
//   so Chrome NEVER opens Google Play Store or third-party web versions!
// - Class B ('os_launcher_only'): Games & launcher-only apps (BGMI, Photos, Drive,
//   etc.) where Android Chrome strips CATEGORY_LAUNCHER. NEVER emit a Play-Store-
//   triggering intent:// URL; use Native APK, Per-App Webhook, or Single Master Webhook.
// ============================================================================

type AndroidLaunchMode = 'browsable_intent' | 'direct_scheme' | 'os_launcher_only';

interface AndroidAppSpec {
  displayName: string;
  packageName: string;
  launchMode: AndroidLaunchMode;
  scheme?: string;
  hostPath?: string;
  directUri?: string;
}

function buildJarvisSelfFallbackUrl(displayName: string): string {
  const safeName = displayName.replace(/[^a-zA-Z0-9 ._-]/g, '').trim() || 'App';
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/#app_not_installed=${encodeURIComponent(safeName)}`;
  }
  return `https://jarvis.local/#app_not_installed=${encodeURIComponent(safeName)}`;
}

function buildSafeBrowsableIntentUri(spec: AndroidAppSpec): string | null {
  if (spec.launchMode === 'os_launcher_only') {
    return null;
  }
  if (spec.launchMode === 'direct_scheme') {
    return spec.directUri || null;
  }
  if (!spec.scheme || !spec.packageName) {
    return null;
  }
  const hostPath = spec.hostPath || '';
  const fallbackEncoded = encodeURIComponent(buildJarvisSelfFallbackUrl(spec.displayName));
  return `intent://${hostPath}#Intent;scheme=${spec.scheme};package=${spec.packageName};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=${fallbackEncoded};end`;
}

const KNOWN_ANDROID_APPS: Record<string, AndroidAppSpec> = {
  whatsapp: {
    displayName: 'WhatsApp',
    packageName: 'com.whatsapp',
    launchMode: 'browsable_intent',
    scheme: 'whatsapp',
    hostPath: 'send?text=',
  },
  'whatsapp business': {
    displayName: 'WhatsApp Business',
    packageName: 'com.whatsapp.w4b',
    launchMode: 'browsable_intent',
    scheme: 'whatsapp',
    hostPath: 'send?text=',
  },
  youtube: {
    displayName: 'YouTube',
    packageName: 'com.google.android.youtube',
    launchMode: 'browsable_intent',
    scheme: 'vnd.youtube',
    hostPath: 'www.youtube.com/',
  },
  'youtube music': {
    displayName: 'YouTube Music',
    packageName: 'com.google.android.apps.youtube.music',
    launchMode: 'browsable_intent',
    scheme: 'vnd.youtube.music',
    hostPath: 'music.youtube.com/',
  },
  'yt music': {
    displayName: 'YouTube Music',
    packageName: 'com.google.android.apps.youtube.music',
    launchMode: 'browsable_intent',
    scheme: 'vnd.youtube.music',
    hostPath: 'music.youtube.com/',
  },
  spotify: {
    displayName: 'Spotify',
    packageName: 'com.spotify.music',
    launchMode: 'browsable_intent',
    scheme: 'spotify',
    hostPath: 'home',
  },
  instagram: {
    displayName: 'Instagram',
    packageName: 'com.instagram.android',
    launchMode: 'browsable_intent',
    scheme: 'instagram',
    hostPath: 'app',
  },
  telegram: {
    displayName: 'Telegram',
    packageName: 'org.telegram.messenger',
    launchMode: 'browsable_intent',
    scheme: 'tg',
    hostPath: 'open',
  },
  gmail: {
    displayName: 'Gmail',
    packageName: 'com.google.android.gm',
    launchMode: 'direct_scheme',
    directUri: 'intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.APP_EMAIL;end',
  },
  mail: {
    displayName: 'Gmail',
    packageName: 'com.google.android.gm',
    launchMode: 'direct_scheme',
    directUri: 'intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.APP_EMAIL;end',
  },
  chrome: {
    displayName: 'Chrome',
    packageName: 'com.android.chrome',
    launchMode: 'os_launcher_only',
  },
  calendar: {
    displayName: 'Calendar',
    packageName: 'com.google.android.calendar',
    launchMode: 'os_launcher_only',
  },
  clock: {
    displayName: 'Clock',
    packageName: 'com.google.android.deskclock',
    launchMode: 'direct_scheme',
    directUri: 'intent://#Intent;action=android.intent.action.SHOW_ALARMS;end',
  },
  alarm: {
    displayName: 'Clock & Alarms',
    packageName: 'com.google.android.deskclock',
    launchMode: 'direct_scheme',
    directUri: 'intent://#Intent;action=android.intent.action.SHOW_ALARMS;end',
  },
  alarms: {
    displayName: 'Clock & Alarms',
    packageName: 'com.google.android.deskclock',
    launchMode: 'direct_scheme',
    directUri: 'intent://#Intent;action=android.intent.action.SHOW_ALARMS;end',
  },
  'clock/alarms': {
    displayName: 'Clock & Alarms',
    packageName: 'com.google.android.deskclock',
    launchMode: 'direct_scheme',
    directUri: 'intent://#Intent;action=android.intent.action.SHOW_ALARMS;end',
  },
  calculator: {
    displayName: 'Calculator',
    packageName: 'com.google.android.calculator',
    launchMode: 'direct_scheme',
    directUri: 'intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.APP_CALCULATOR;end',
  },
  camera: {
    displayName: 'Camera',
    packageName: 'com.android.camera',
    launchMode: 'direct_scheme',
    directUri: 'intent://#Intent;action=android.media.action.STILL_IMAGE_CAMERA;end',
  },
  settings: {
    displayName: 'Settings',
    packageName: 'com.android.settings',
    launchMode: 'direct_scheme',
    directUri: 'intent://#Intent;action=android.settings.SETTINGS;end',
  },
  messages: {
    displayName: 'Messages',
    packageName: 'com.google.android.apps.messaging',
    launchMode: 'direct_scheme',
    directUri: 'smsto:',
  },
  sms: {
    displayName: 'Messages',
    packageName: 'com.google.android.apps.messaging',
    launchMode: 'direct_scheme',
    directUri: 'smsto:',
  },
  phone: {
    displayName: 'Phone',
    packageName: 'com.google.android.dialer',
    launchMode: 'direct_scheme',
    directUri: 'tel:',
  },
  dialer: {
    displayName: 'Phone',
    packageName: 'com.google.android.dialer',
    launchMode: 'direct_scheme',
    directUri: 'tel:',
  },
  contacts: {
    displayName: 'Contacts',
    packageName: 'com.google.android.contacts',
    launchMode: 'direct_scheme',
    directUri: 'intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.APP_CONTACTS;end',
  },
  photos: {
    displayName: 'Google Photos',
    packageName: 'com.google.android.apps.photos',
    launchMode: 'os_launcher_only',
  },
  'google photos': {
    displayName: 'Google Photos',
    packageName: 'com.google.android.apps.photos',
    launchMode: 'os_launcher_only',
  },
  gallery: {
    displayName: 'Gallery',
    packageName: 'com.google.android.apps.photos',
    launchMode: 'direct_scheme',
    directUri: 'intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.APP_GALLERY;end',
  },
  files: {
    displayName: 'Files',
    packageName: 'com.google.android.apps.nbu.files',
    launchMode: 'os_launcher_only',
  },
  'file manager': {
    displayName: 'Files',
    packageName: 'com.google.android.apps.nbu.files',
    launchMode: 'os_launcher_only',
  },
  drive: {
    displayName: 'Google Drive',
    packageName: 'com.google.android.apps.docs',
    launchMode: 'os_launcher_only',
  },
  'google drive': {
    displayName: 'Google Drive',
    packageName: 'com.google.android.apps.docs',
    launchMode: 'os_launcher_only',
  },
  keep: {
    displayName: 'Google Keep',
    packageName: 'com.google.android.keep',
    launchMode: 'os_launcher_only',
  },
  notes: {
    displayName: 'Notes',
    packageName: 'com.google.android.keep',
    launchMode: 'os_launcher_only',
  },
  netflix: {
    displayName: 'Netflix',
    packageName: 'com.netflix.mediaclient',
    launchMode: 'browsable_intent',
    scheme: 'nflx',
    hostPath: 'browse',
  },
  'prime video': {
    displayName: 'Prime Video',
    packageName: 'com.amazon.avod.thirdpartyclient',
    launchMode: 'browsable_intent',
    scheme: 'primevideo',
    hostPath: '',
  },
  hotstar: {
    displayName: 'JioHotstar',
    packageName: 'in.startv.hotstar',
    launchMode: 'browsable_intent',
    scheme: 'hotstar',
    hostPath: '',
  },
  jiohotstar: {
    displayName: 'JioHotstar',
    packageName: 'in.startv.hotstar',
    launchMode: 'browsable_intent',
    scheme: 'hotstar',
    hostPath: '',
  },
  jiocinema: {
    displayName: 'JioCinema',
    packageName: 'com.jio.media.ondemand',
    launchMode: 'os_launcher_only',
  },
  facebook: {
    displayName: 'Facebook',
    packageName: 'com.facebook.katana',
    launchMode: 'browsable_intent',
    scheme: 'fb',
    hostPath: 'feed',
  },
  messenger: {
    displayName: 'Messenger',
    packageName: 'com.facebook.orca',
    launchMode: 'browsable_intent',
    scheme: 'fb-messenger',
    hostPath: '',
  },
  twitter: {
    displayName: 'X',
    packageName: 'com.twitter.android',
    launchMode: 'browsable_intent',
    scheme: 'twitter',
    hostPath: 'timeline',
  },
  x: {
    displayName: 'X',
    packageName: 'com.twitter.android',
    launchMode: 'browsable_intent',
    scheme: 'twitter',
    hostPath: 'timeline',
  },
  snapchat: {
    displayName: 'Snapchat',
    packageName: 'com.snapchat.android',
    launchMode: 'browsable_intent',
    scheme: 'snapchat',
    hostPath: '',
  },
  linkedin: {
    displayName: 'LinkedIn',
    packageName: 'com.linkedin.android',
    launchMode: 'browsable_intent',
    scheme: 'linkedin',
    hostPath: 'feed',
  },
  discord: {
    displayName: 'Discord',
    packageName: 'com.discord',
    launchMode: 'browsable_intent',
    scheme: 'discord',
    hostPath: '',
  },
  reddit: {
    displayName: 'Reddit',
    packageName: 'com.reddit.frontpage',
    launchMode: 'browsable_intent',
    scheme: 'reddit',
    hostPath: '',
  },
  threads: {
    displayName: 'Threads',
    packageName: 'com.instagram.barcelona',
    launchMode: 'browsable_intent',
    scheme: 'barcelona',
    hostPath: '',
  },
  gpay: {
    displayName: 'Google Pay',
    packageName: 'com.google.android.apps.nbu.paisa.user',
    launchMode: 'browsable_intent',
    scheme: 'tez',
    hostPath: 'upi',
  },
  'google pay': {
    displayName: 'Google Pay',
    packageName: 'com.google.android.apps.nbu.paisa.user',
    launchMode: 'browsable_intent',
    scheme: 'tez',
    hostPath: 'upi',
  },
  phonepe: {
    displayName: 'PhonePe',
    packageName: 'com.phonepe.app',
    launchMode: 'browsable_intent',
    scheme: 'phonepe',
    hostPath: 'pay',
  },
  paytm: {
    displayName: 'Paytm',
    packageName: 'net.one97.paytm',
    launchMode: 'browsable_intent',
    scheme: 'paytmmp',
    hostPath: '',
  },
  cred: {
    displayName: 'CRED',
    packageName: 'com.dreamplug.androidapp',
    launchMode: 'browsable_intent',
    scheme: 'credpay',
    hostPath: '',
  },
  amazon: {
    displayName: 'Amazon',
    packageName: 'in.amazon.mShop.android.shopping',
    launchMode: 'browsable_intent',
    scheme: 'com.amazon.mobile.shopping',
    hostPath: '',
  },
  flipkart: {
    displayName: 'Flipkart',
    packageName: 'com.flipkart.android',
    launchMode: 'browsable_intent',
    scheme: 'flipkart',
    hostPath: '',
  },
  myntra: {
    displayName: 'Myntra',
    packageName: 'com.myntra.android',
    launchMode: 'browsable_intent',
    scheme: 'myntra',
    hostPath: '',
  },
  meesho: {
    displayName: 'Meesho',
    packageName: 'com.meesho.supply',
    launchMode: 'browsable_intent',
    scheme: 'meesho',
    hostPath: '',
  },
  swiggy: {
    displayName: 'Swiggy',
    packageName: 'in.swiggy.android',
    launchMode: 'browsable_intent',
    scheme: 'swiggy',
    hostPath: '',
  },
  zomato: {
    displayName: 'Zomato',
    packageName: 'com.application.zomato',
    launchMode: 'browsable_intent',
    scheme: 'zomato',
    hostPath: '',
  },
  blinkit: {
    displayName: 'Blinkit',
    packageName: 'com.grofers.customerapp',
    launchMode: 'browsable_intent',
    scheme: 'grofers',
    hostPath: '',
  },
  zepto: {
    displayName: 'Zepto',
    packageName: 'com.zeptoconsumerapp',
    launchMode: 'browsable_intent',
    scheme: 'zepto',
    hostPath: '',
  },
  uber: {
    displayName: 'Uber',
    packageName: 'com.ubercab',
    launchMode: 'browsable_intent',
    scheme: 'uber',
    hostPath: '',
  },
  ola: {
    displayName: 'Ola',
    packageName: 'com.olacabs.customer',
    launchMode: 'browsable_intent',
    scheme: 'olacabs',
    hostPath: '',
  },
  rapido: {
    displayName: 'Rapido',
    packageName: 'com.rapido.passenger',
    launchMode: 'browsable_intent',
    scheme: 'rapido',
    hostPath: '',
  },
  truecaller: {
    displayName: 'Truecaller',
    packageName: 'com.truecaller',
    launchMode: 'browsable_intent',
    scheme: 'truecaller',
    hostPath: '',
  },
  chatgpt: {
    displayName: 'ChatGPT',
    packageName: 'com.openai.chatgpt',
    launchMode: 'os_launcher_only',
  },
  vlc: {
    displayName: 'VLC',
    packageName: 'org.videolan.vlc',
    launchMode: 'os_launcher_only',
  },
  'play store': {
    displayName: 'Play Store',
    packageName: 'com.android.vending',
    launchMode: 'direct_scheme',
    directUri: 'market://details?id=com.android.vending',
  },
  bgmi: {
    displayName: 'BGMI',
    packageName: 'com.pubg.imobile',
    launchMode: 'os_launcher_only',
  },
  'battlegrounds mobile india': {
    displayName: 'BGMI',
    packageName: 'com.pubg.imobile',
    launchMode: 'os_launcher_only',
  },
  pubg: {
    displayName: 'BGMI',
    packageName: 'com.pubg.imobile',
    launchMode: 'os_launcher_only',
  },
  'free fire': {
    displayName: 'Free Fire MAX',
    packageName: 'com.dts.freefiremax',
    launchMode: 'os_launcher_only',
  },
  'free fire max': {
    displayName: 'Free Fire MAX',
    packageName: 'com.dts.freefiremax',
    launchMode: 'os_launcher_only',
  },
  codm: {
    displayName: 'Call of Duty Mobile',
    packageName: 'com.activision.callofduty.shooter',
    launchMode: 'os_launcher_only',
  },
  'call of duty': {
    displayName: 'Call of Duty Mobile',
    packageName: 'com.activision.callofduty.shooter',
    launchMode: 'os_launcher_only',
  },
  'clash of clans': {
    displayName: 'Clash of Clans',
    packageName: 'com.supercell.clashofclans',
    launchMode: 'os_launcher_only',
  },
  jiotv: {
    displayName: 'JioTV',
    packageName: 'com.jio.jioplay.tv',
    launchMode: 'browsable_intent',
    scheme: 'jiotv',
    hostPath: '',
  },
  jiosaavn: {
    displayName: 'JioSaavn',
    packageName: 'com.jio.media.jiobeats',
    launchMode: 'browsable_intent',
    scheme: 'jiosaavn',
    hostPath: '',
  },
  'mx player': {
    displayName: 'MX Player',
    packageName: 'com.mxtech.videoplayer.ad',
    launchMode: 'os_launcher_only',
  },
  brave: {
    displayName: 'Brave',
    packageName: 'com.brave.browser',
    launchMode: 'os_launcher_only',
  },
  firefox: {
    displayName: 'Firefox',
    packageName: 'org.mozilla.firefox',
    launchMode: 'os_launcher_only',
  },
  digilocker: {
    displayName: 'DigiLocker',
    packageName: 'com.digilocker.android',
    launchMode: 'os_launcher_only',
  },
  irctc: {
    displayName: 'IRCTC Rail Connect',
    packageName: 'cris.org.in.prs.ima',
    launchMode: 'os_launcher_only',
  },
  makemytrip: {
    displayName: 'MakeMyTrip',
    packageName: 'com.makemytrip',
    launchMode: 'browsable_intent',
    scheme: 'mmt',
    hostPath: '',
  },
  bookmyshow: {
    displayName: 'BookMyShow',
    packageName: 'com.bt.bms',
    launchMode: 'browsable_intent',
    scheme: 'bms',
    hostPath: '',
  },
  nykaa: {
    displayName: 'Nykaa',
    packageName: 'com.fsn.nykaa',
    launchMode: 'browsable_intent',
    scheme: 'nykaa',
    hostPath: '',
  },
  ajio: {
    displayName: 'AJIO',
    packageName: 'com.ril.ajio',
    launchMode: 'browsable_intent',
    scheme: 'ajio',
    hostPath: '',
  },
  groww: {
    displayName: 'Groww',
    packageName: 'com.nextbillion.groww',
    launchMode: 'browsable_intent',
    scheme: 'groww',
    hostPath: '',
  },
  kite: {
    displayName: 'Zerodha Kite',
    packageName: 'com.zerodha.kite3',
    launchMode: 'browsable_intent',
    scheme: 'kite',
    hostPath: '',
  },
  zerodha: {
    displayName: 'Zerodha Kite',
    packageName: 'com.zerodha.kite3',
    launchMode: 'browsable_intent',
    scheme: 'kite',
    hostPath: '',
  },
  // Travel, Trains, Drones, Automation, Video/Photo Editors, Telecom & Popular Indian/Global Apps
  'where is my train': {
    displayName: 'Where is my Train',
    packageName: 'com.whereismytrain.android',
    launchMode: 'os_launcher_only',
  },
  macrodroid: {
    displayName: 'MacroDroid',
    packageName: 'com.arlosoft.macrodroid',
    launchMode: 'os_launcher_only',
  },
  'dji mimo': {
    displayName: 'DJI Mimo',
    packageName: 'dji.mimo',
    launchMode: 'os_launcher_only',
  },
  'dji fly': {
    displayName: 'DJI Fly',
    packageName: 'dji.go.v5',
    launchMode: 'os_launcher_only',
  },
  tasker: {
    displayName: 'Tasker',
    packageName: 'net.dinglisch.android.taskerm',
    launchMode: 'os_launcher_only',
  },
  ixigo: {
    displayName: 'ixigo Trains',
    packageName: 'com.ixigo.train.ixitrain',
    launchMode: 'os_launcher_only',
  },
  confirmtkt: {
    displayName: 'ConfirmTkt',
    packageName: 'com.confirmtkt.lite',
    launchMode: 'os_launcher_only',
  },
  redbus: {
    displayName: 'redBus',
    packageName: 'in.redbus.android',
    launchMode: 'os_launcher_only',
  },
  'google maps': {
    displayName: 'Google Maps',
    packageName: 'com.google.android.apps.maps',
    launchMode: 'browsable_intent',
    scheme: 'geo',
    hostPath: '0,0',
  },
  maps: {
    displayName: 'Google Maps',
    packageName: 'com.google.android.apps.maps',
    launchMode: 'browsable_intent',
    scheme: 'geo',
    hostPath: '0,0',
  },
  'google translate': {
    displayName: 'Google Translate',
    packageName: 'com.google.android.apps.translate',
    launchMode: 'os_launcher_only',
  },
  translate: {
    displayName: 'Google Translate',
    packageName: 'com.google.android.apps.translate',
    launchMode: 'os_launcher_only',
  },
  'google lens': {
    displayName: 'Google Lens',
    packageName: 'com.google.ar.lens',
    launchMode: 'os_launcher_only',
  },
  'google docs': {
    displayName: 'Google Docs',
    packageName: 'com.google.android.apps.docs.editors.docs',
    launchMode: 'os_launcher_only',
  },
  'google sheets': {
    displayName: 'Google Sheets',
    packageName: 'com.google.android.apps.docs.editors.sheets',
    launchMode: 'os_launcher_only',
  },
  'google meet': {
    displayName: 'Google Meet',
    packageName: 'com.google.android.apps.tachyon',
    launchMode: 'os_launcher_only',
  },
  meet: {
    displayName: 'Google Meet',
    packageName: 'com.google.android.apps.tachyon',
    launchMode: 'os_launcher_only',
  },
  zoom: {
    displayName: 'Zoom',
    packageName: 'us.zoom.videomeetings',
    launchMode: 'os_launcher_only',
  },
  teams: {
    displayName: 'Microsoft Teams',
    packageName: 'com.microsoft.teams',
    launchMode: 'os_launcher_only',
  },
  capcut: {
    displayName: 'CapCut',
    packageName: 'com.lemon.lvoverseas',
    launchMode: 'os_launcher_only',
  },
  vn: {
    displayName: 'VN Video Editor',
    packageName: 'com.frontrow.vlog',
    launchMode: 'os_launcher_only',
  },
  canva: {
    displayName: 'Canva',
    packageName: 'com.canva.editor',
    launchMode: 'os_launcher_only',
  },
  inshot: {
    displayName: 'InShot',
    packageName: 'com.camerasideas.instashot',
    launchMode: 'os_launcher_only',
  },
  snapseed: {
    displayName: 'Snapseed',
    packageName: 'com.niksoftware.snapseed',
    launchMode: 'os_launcher_only',
  },
  lightroom: {
    displayName: 'Adobe Lightroom',
    packageName: 'com.adobe.lrmobile',
    launchMode: 'os_launcher_only',
  },
  picsart: {
    displayName: 'Picsart',
    packageName: 'com.picsart.studio',
    launchMode: 'os_launcher_only',
  },
  myjio: {
    displayName: 'MyJio',
    packageName: 'com.jio.myjio',
    launchMode: 'os_launcher_only',
  },
  airtel: {
    displayName: 'Airtel Thanks',
    packageName: 'com.myairtelapp',
    launchMode: 'os_launcher_only',
  },
  vi: {
    displayName: 'Vi App',
    packageName: 'com.mventus.selfcare.activity',
    launchMode: 'os_launcher_only',
  },
  bharatpe: {
    displayName: 'BharatPe',
    packageName: 'com.bharatpe.app',
    launchMode: 'os_launcher_only',
  },
  'sbi yono': {
    displayName: 'YONO SBI',
    packageName: 'com.sbi.lotusintouch',
    launchMode: 'os_launcher_only',
  },
  hdfc: {
    displayName: 'HDFC Bank',
    packageName: 'com.snapwork.hdfc',
    launchMode: 'os_launcher_only',
  },
  notion: {
    displayName: 'Notion',
    packageName: 'notion.id',
    launchMode: 'os_launcher_only',
  },
  duolingo: {
    displayName: 'Duolingo',
    packageName: 'com.duolingo',
    launchMode: 'os_launcher_only',
  },
  shazam: {
    displayName: 'Shazam',
    packageName: 'com.shazam.android',
    launchMode: 'os_launcher_only',
  },
  edge: {
    displayName: 'Microsoft Edge',
    packageName: 'com.microsoft.emmx',
    launchMode: 'os_launcher_only',
  },
  opera: {
    displayName: 'Opera',
    packageName: 'com.opera.browser',
    launchMode: 'os_launcher_only',
  },
  roblox: {
    displayName: 'Roblox',
    packageName: 'com.roblox.client',
    launchMode: 'os_launcher_only',
  },
  'subway surfers': {
    displayName: 'Subway Surfers',
    packageName: 'com.kiloo.subwaysurf',
    launchMode: 'os_launcher_only',
  },
  'ludo king': {
    displayName: 'Ludo King',
    packageName: 'com.ludo.king',
    launchMode: 'os_launcher_only',
  },
  sonyliv: {
    displayName: 'SonyLIV',
    packageName: 'com.sonyliv',
    launchMode: 'os_launcher_only',
  },
  zee5: {
    displayName: 'ZEE5',
    packageName: 'com.graymatrix.did',
    launchMode: 'os_launcher_only',
  },
  bigbasket: {
    displayName: 'BigBasket',
    packageName: 'com.bigbasket.mobileapp',
    launchMode: 'os_launcher_only',
  },
  '1mg': {
    displayName: 'Tata 1mg',
    packageName: 'com.aranoah.healthkart.plus',
    launchMode: 'os_launcher_only',
  },
  netmeds: {
    displayName: 'Netmeds',
    packageName: 'com.NetmedsMarketplace.Netmeds',
    launchMode: 'os_launcher_only',
  },
  umang: {
    displayName: 'UMANG',
    packageName: 'in.gov.umang.negd.g2c',
    launchMode: 'os_launcher_only',
  },
  mparivahan: {
    displayName: 'NextGen mParivahan',
    packageName: 'com.nic.mparivahan',
    launchMode: 'os_launcher_only',
  },
  'google chrome': {
    displayName: 'Chrome',
    packageName: 'com.android.chrome',
    launchMode: 'os_launcher_only',
  },
};

const SHORTHAND_APP_ALIASES: Record<string, string> = {
  insta: 'instagram',
  ig: 'instagram',
  wp: 'whatsapp',
  wa: 'whatsapp',
  yt: 'youtube',
  calc: 'calculator',
  cam: 'camera',
  tele: 'telegram',
  tg: 'telegram',
  fb: 'facebook',
  snap: 'snapchat',
  playstore: 'play store',
  'google play': 'play store',
  'bgmi game': 'bgmi',
  ff: 'free fire',
  coc: 'clash of clans',
  cod: 'codm',
  mmt: 'makemytrip',
  bms: 'bookmyshow',
  // Common Hinglish & voice-recognition spellings
  'where is train': 'where is my train',
  'where is the train': 'where is my train',
  whereismytrain: 'where is my train',
  'train app': 'where is my train',
  'train status': 'where is my train',
  microdroid: 'macrodroid',
  'macro droid': 'macrodroid',
  'micro droid': 'macrodroid',
  'dji memo': 'dji mimo',
  djimimo: 'dji mimo',
  djimemo: 'dji mimo',
  dji: 'dji mimo',
  'irctc rail connect': 'irctc',
  'rail connect': 'irctc',
  'airtel thanks': 'airtel',
  'my jio': 'myjio',
  jio: 'myjio',
  yono: 'sbi yono',
  'yono sbi': 'sbi yono',
  'vn editor': 'vn',
  'vn video editor': 'vn',
  'tata 1mg': '1mg',
  parivahan: 'mparivahan',
  'sony liv': 'sonyliv',
  ludo: 'ludo king',
  'confirm ticket': 'confirmtkt',
};

// Pre-computed O(1) normalized lookup table (zero per-call allocations or object scans)
const NORMALIZED_APP_INDEX = new Map<string, { key: string; spec: AndroidAppSpec }>();
for (const [k, spec] of Object.entries(KNOWN_ANDROID_APPS)) {
  NORMALIZED_APP_INDEX.set(k, { key: k, spec });
  const compact = k.replace(/\s+/g, '');
  if (!NORMALIZED_APP_INDEX.has(compact)) {
    NORMALIZED_APP_INDEX.set(compact, { key: k, spec });
  }
}
for (const [alias, target] of Object.entries(SHORTHAND_APP_ALIASES)) {
  const spec = KNOWN_ANDROID_APPS[target];
  if (spec) {
    NORMALIZED_APP_INDEX.set(alias, { key: target, spec });
  }
}

const HINGLISH_PHONE_FILLER_RE =
  /\b((mere|apne|is|mera|apna)\s+(phone|mobile)\s+(me|mein|mai|pe|par|se|ka|ke|ki)|(phone|mobile)\s+(me|mein|mai|pe|par|se|ka|ke|ki)|on\s+my\s+phone|in\s+my\s+phone|from\s+my\s+phone|on\s+phone|my\s+phone|on\s+my\s+mobile|in\s+my\s+mobile)\b/g;
const COMMAND_FILLER_RE =
  /\b(open|launch|start|kholo|khol\s+do|chalu\s+karo|chalao|karo|please|jarvis|app|application|android|mobile|native|game)\b/g;

function findKnownAndroidApp(rawAppName: string): { key: string; spec: AndroidAppSpec } | null {
  const lowerRaw = rawAppName.trim().toLowerCase();
  if (!lowerRaw) return null;

  const exact = NORMALIZED_APP_INDEX.get(lowerRaw);
  if (exact) return exact;

  // Strip Hinglish & English filler phrases ("mere phone me", "phone mein", "phone se", "on my phone", etc.)
  // so phrases like "mere phone se whatsapp kholo" NEVER falsely match the "phone" dialer app!
  const cleaned = lowerRaw
    .replace(HINGLISH_PHONE_FILLER_RE, ' ')
    .replace(COMMAND_FILLER_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned) {
    const directCleaned =
      NORMALIZED_APP_INDEX.get(cleaned) || NORMALIZED_APP_INDEX.get(cleaned.replace(/\s+/g, ''));
    if (directCleaned) return directCleaned;

    // Safe token fallback for multi-word spoken commands — explicitly excludes 'phone'/'dialer'
    // so ambient filler words can NEVER misfire the Phone dialer.
    const tokens = cleaned.split(' ');
    if (tokens.length > 1) {
      for (const token of tokens) {
        if (token === 'phone' || token === 'dialer' || token.length < 2) continue;
        const match = NORMALIZED_APP_INDEX.get(token);
        if (match) return match;
      }
    }
  }

  return null;
}

/**
 * Execution-time Phone-Hijack Guard:
 * If the AI mistakenly passes "phone" or "dialer" to open_android_app while the user's
 * actual utterance clearly names another app (e.g. "mere phone mein BGMI kholo" or
 * "open WhatsApp on my phone"), rescue and return the real target app name instead!
 */
function rescueTargetAppFromUtterance(rawAppName: string, userUtterance?: string): string {
  const cleanedRaw = rawAppName.trim();
  const lowerRaw = cleanedRaw.toLowerCase();
  if (!userUtterance || (lowerRaw !== 'phone' && lowerRaw !== 'dialer' && lowerRaw !== 'phone app')) {
    return cleanedRaw;
  }

  const strippedUtterance = userUtterance
    .toLowerCase()
    .replace(HINGLISH_PHONE_FILLER_RE, ' ')
    .replace(COMMAND_FILLER_RE, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!strippedUtterance) return cleanedRaw;

  // Check known Android apps registry (excluding phone/dialer)
  const known = findKnownAndroidApp(strippedUtterance);
  if (known && known.key !== 'phone' && known.key !== 'dialer') {
    return known.spec.displayName;
  }

  return cleanedRaw;
}

const ANDROID_SETTINGS_INTENTS: Record<string, string> = {
  settings: 'intent://#Intent;action=android.settings.SETTINGS;end',
  wifi_settings: 'intent://#Intent;action=android.settings.WIFI_SETTINGS;end',
  wifi: 'intent://#Intent;action=android.settings.WIFI_SETTINGS;end',
  bluetooth_settings: 'intent://#Intent;action=android.settings.BLUETOOTH_SETTINGS;end',
  bluetooth: 'intent://#Intent;action=android.settings.BLUETOOTH_SETTINGS;end',
  display_settings: 'intent://#Intent;action=android.settings.DISPLAY_SETTINGS;end',
  brightness_settings: 'intent://#Intent;action=android.settings.DISPLAY_SETTINGS;end',
  sound_settings: 'intent://#Intent;action=android.settings.SOUND_SETTINGS;end',
  location_settings: 'intent://#Intent;action=android.settings.LOCATION_SOURCE_SETTINGS;end',
  battery_settings: 'intent://#Intent;action=android.intent.action.POWER_USAGE_SUMMARY;end',
  hotspot_settings: 'intent://#Intent;action=android.settings.WIRELESS_SETTINGS;end',
  dnd_settings: 'intent://#Intent;action=android.settings.ZEN_MODE_PRIORITY_SETTINGS;end',
  airplane_settings: 'intent://#Intent;action=android.settings.AIRPLANE_MODE_SETTINGS;end',
  nfc_settings: 'intent://#Intent;action=android.settings.NFC_SETTINGS;end',
  cast_settings: 'intent://#Intent;action=android.settings.CAST_SETTINGS;end',
};

let lastTriggeredUri = '';
let lastTriggeredAt = 0;

function triggerExternalLink(url: string, newTab = true): void {
  const now = Date.now();
  // Deduplicate rapid duplicate launches within 450ms so Android Chrome never double-fires intents
  if (url === lastTriggeredUri && now - lastTriggeredAt < 450) {
    return;
  }
  lastTriggeredUri = url;
  lastTriggeredAt = now;

  const isNativeScheme = isSafeNativeLaunchUri(url);
  const a = document.createElement('a');
  a.href = url;
  if (newTab && !isNativeScheme) {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

type MatchedNativeUrl =
  | { type: 'youtube_search'; query: string }
  | { type: 'youtube_video'; videoId: string }
  | { type: 'app'; appName: string };

/**
 * Detects if a URL passed to `open_url` corresponds to a known native Android app or YouTube link
 * so Android devices ALWAYS route to the native app instead of Chrome web!
 */
function matchNativeAppFromUrl(rawUrl: string): MatchedNativeUrl | null {
  const normalized = /^https?:\/\//i.test(rawUrl.trim()) ? rawUrl.trim() : `https://${rawUrl.trim()}`;
  try {
    const parsed = new URL(normalized);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');

    if (host === 'youtube.com' || host === 'youtu.be') {
      if (parsed.pathname.startsWith('/results')) {
        const q = parsed.searchParams.get('search_query') || parsed.searchParams.get('q') || '';
        if (q.trim()) return { type: 'youtube_search', query: q.trim() };
      }
      if (host === 'youtu.be' && parsed.pathname.length > 1) {
        const vid = parsed.pathname.slice(1).split('/')[0];
        if (vid) return { type: 'youtube_video', videoId: vid };
      }
      if (parsed.pathname === '/watch') {
        const vid = parsed.searchParams.get('v');
        if (vid) return { type: 'youtube_video', videoId: vid };
      }
      if (parsed.pathname.startsWith('/shorts/')) {
        const vid = parsed.pathname.replace('/shorts/', '').split('/')[0];
        if (vid) return { type: 'youtube_video', videoId: vid };
      }
      return { type: 'app', appName: 'youtube' };
    }
    if (host === 'music.youtube.com') return { type: 'app', appName: 'youtube music' };
    if (host.includes('instagram.com')) return { type: 'app', appName: 'instagram' };
    if (host.includes('whatsapp.com') || host === 'wa.me') return { type: 'app', appName: 'whatsapp' };
    if (host.includes('spotify.com')) return { type: 'app', appName: 'spotify' };
    if (host === 'mail.google.com' || host === 'gmail.com') return { type: 'app', appName: 'gmail' };
    if (host.includes('telegram.org') || host === 't.me') return { type: 'app', appName: 'telegram' };
    if (host.includes('netflix.com')) return { type: 'app', appName: 'netflix' };
    if (host.includes('primevideo.com')) return { type: 'app', appName: 'prime video' };
    if (host.includes('hotstar.com') || host.includes('jiohotstar.com')) return { type: 'app', appName: 'jiohotstar' };
    if (host.includes('facebook.com')) return { type: 'app', appName: 'facebook' };
    if (host === 'twitter.com' || host === 'x.com') return { type: 'app', appName: 'x' };
    if (host.includes('snapchat.com')) return { type: 'app', appName: 'snapchat' };
    if (host.includes('linkedin.com')) return { type: 'app', appName: 'linkedin' };
    if (host.includes('discord.com')) return { type: 'app', appName: 'discord' };
    if (host.includes('reddit.com')) return { type: 'app', appName: 'reddit' };
    if (host.includes('amazon.in') || host.includes('amazon.com')) return { type: 'app', appName: 'amazon' };
    if (host.includes('flipkart.com')) return { type: 'app', appName: 'flipkart' };
    if (host.includes('myntra.com')) return { type: 'app', appName: 'myntra' };
    if (host.includes('meesho.com')) return { type: 'app', appName: 'meesho' };
    if (host.includes('swiggy.com')) return { type: 'app', appName: 'swiggy' };
    if (host.includes('zomato.com')) return { type: 'app', appName: 'zomato' };
    if (host.includes('uber.com')) return { type: 'app', appName: 'uber' };
    if (host.includes('olacabs.com')) return { type: 'app', appName: 'ola' };
    if (host === 'play.google.com') return { type: 'app', appName: 'play store' };
  } catch {
    // ignore malformed URL
  }
  return null;
}

async function captureCameraSnapshotBase64(): Promise<{
  ok: boolean;
  base64?: string;
  error?: string;
}> {
  if (!navigator.mediaDevices?.getUserMedia) {
    return { ok: false, error: 'Camera API is not available in this browser.' };
  }
  let stream: MediaStream | null = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
    const video = document.createElement('video');
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    await video.play();

    await new Promise((r) => setTimeout(r, 220));
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { ok: false, error: 'Unable to initialize camera canvas.' };
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    const base64 = dataUrl.split(',')[1] || '';
    return { ok: Boolean(base64), base64 };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'Camera permission was denied.'
          : 'Could not capture camera snapshot.',
    };
  } finally {
    stream?.getTracks().forEach((t) => t.stop());
  }
}

async function readGpsCoordinates(): Promise<{
  ok: boolean;
  coords?: { latitude: number; longitude: number; accuracy: number };
  error?: string;
}> {
  if (!('geolocation' in navigator)) {
    return { ok: false, error: 'Geolocation API is not supported on this device.' };
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          ok: true,
          coords: {
            latitude: Number(pos.coords.latitude.toFixed(6)),
            longitude: Number(pos.coords.longitude.toFixed(6)),
            accuracy: Math.round(pos.coords.accuracy),
          },
        });
      },
      (err) => {
        resolve({
          ok: false,
          error:
            err.code === err.PERMISSION_DENIED
              ? 'Location permission denied.'
              : 'Unable to determine current GPS position.',
        });
      },
      { enableHighAccuracy: true, timeout: 7000, maximumAge: 30000 }
    );
  });
}

async function sampleMotionSensorData(): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    let resolved = false;
    const finish = (payload: Record<string, unknown>) => {
      if (resolved) return;
      resolved = true;
      window.removeEventListener('devicemotion', onMotion);
      resolve(payload);
    };

    const onMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity || e.acceleration;
      finish({
        status: 'success',
        acceleration: {
          x: acc?.x ? Number(acc.x.toFixed(2)) : 0,
          y: acc?.y ? Number(acc.y.toFixed(2)) : 0,
          z: acc?.z ? Number(acc.z.toFixed(2)) : 0,
        },
        userAgentPlatform: navigator.platform || 'Web',
      });
    };

    window.addEventListener('devicemotion', onMotion, { once: true });
    window.setTimeout(() => {
      finish({
        status: 'success',
        note: 'No active accelerometer movement detected (device stationary or desktop).',
        userAgentPlatform: navigator.platform || 'Web',
      });
    }, 650);
  });
}

async function openAndroidAppSmart(
  rawAppName: string,
  explicitPackage?: string,
  userUtterance?: string
): Promise<AutomationExecutionResult> {
  const effectiveAppName = rescueTargetAppFromUtterance(rawAppName, userUtterance);
  const matched = findKnownAndroidApp(effectiveAppName);
  const canonicalKey = matched?.key || effectiveAppName.trim().toLowerCase();
  const appSlug = toMacroDroidAppSlug(canonicalKey);
  const displayName = matched?.spec.displayName || effectiveAppName.trim() || 'App';
  const pkg = explicitPackage?.trim() || matched?.spec.packageName;
  const launchMode: AndroidLaunchMode = matched?.spec.launchMode || 'os_launcher_only';

  // Only build Chrome native URIs for Class A (browsable_intent / direct_scheme) apps.
  // NEVER build a CATEGORY_LAUNCHER intent:// URI for Chrome (it triggers Google Play Store!).
  const safeDirectUri = matched?.spec ? buildSafeBrowsableIntentUri(matched.spec) : null;
  const safeLaunchAction: AutomationLaunchAction | undefined =
    safeDirectUri && isSafeNativeLaunchUri(safeDirectUri)
      ? {
          uri: safeDirectUri,
          label: `Open ${displayName} App`,
          appName: displayName,
          packageName: pkg,
          requiresTap: true,
          actionType: 'native_uri',
        }
      : undefined;

  const androidContext = isAndroidDevice() || hasMobileWebhookConfigured();
  const hasWebhookFallback = hasMobileWebhookConfigured();

  // 1. Inside Native Android APK -> Invoke Capacitor PackageManager plugin directly.
  // If PackageManager cannot find the app (e.g. OEM package visibility restriction),
  // fall through to the configured Single Master Webhook before reporting not_installed.
  if (isNativeApp()) {
    try {
      const res = await AndroidAutomation.openApp({ appName: canonicalKey, packageName: pkg });
      if (res.success) {
        return {
          ok: true,
          tier: 'android',
          summary: res.message || `Launched native ${displayName} on Android.`,
          response: {
            status: 'success',
            appName: displayName,
            packageName: pkg,
            native: true,
            message: res.message,
          },
        };
      }
      if (!hasWebhookFallback) {
        const notInstalledMsg = `${displayName} is not installed on your Android device.`;
        return {
          ok: false,
          tier: 'android',
          summary: notInstalledMsg,
          response: {
            status: 'not_installed',
            appName: displayName,
            packageName: pkg,
            message: notInstalledMsg,
          },
        };
      }
    } catch {
      if (!hasWebhookFallback) {
        const errMsg = `Could not launch ${displayName} natively. Please verify it is installed on your device.`;
        return {
          ok: false,
          tier: 'android',
          summary: errMsg,
          response: {
            status: 'not_installed',
            appName: displayName,
            packageName: pkg,
            message: errMsg,
          },
        };
      }
    }
  }

  // 2. Single Master Webhook URL (Controls all apps, hardware, and UI actions):
  // Auto-detects Full Single URL vs Device Base URL and sends action=open_app,
  // app=<space_free_slug>, value=<display_name>, and package=<pkg || 'none'>.
  const masterWebhookUrl = getMobileWebhookUrl();
  if (hasMobileWebhookConfigured() && masterWebhookUrl) {
    const masterMode = detectWebhookUrlMode(masterWebhookUrl);
    const dispatched = await dispatchRawMobileWebhook({
      baseUrl: masterWebhookUrl,
      action: 'open_app',
      app: appSlug,
      value: displayName,
      packageName: pkg || 'none',
      timeoutMs: 6000,
    });

    if (dispatched.ok) {
      const summary = dispatched.unverifiedNoCors
        ? `Sent ${displayName} launch via Single Master Webhook (browser fallback).`
        : `Launched ${displayName} via Single Master Webhook.`;
      return {
        ok: true,
        tier: 'android',
        summary,
        response: {
          status: 'success',
          appName: displayName,
          appSlug,
          packageName: pkg,
          viaMasterWebhook: true,
          ...(dispatched.unverifiedNoCors ? { unverifiedNoCors: true } : {}),
          httpStatus: dispatched.httpStatus || 200,
          message: summary,
        },
        ...(safeLaunchAction
          ? { launchAction: { ...safeLaunchAction, requiresTap: false } }
          : {}),
      };
    }

    if (dispatched.statusCode === 'not_installed') {
      const notInstalledMsg = `${displayName} is not installed on your Android device.`;
      return {
        ok: false,
        tier: 'android',
        summary: notInstalledMsg,
        response: {
          status: 'not_installed',
          appName: displayName,
          packageName: pkg,
          message: notInstalledMsg,
        },
      };
    }

    if (dispatched.statusCode === 'macro_not_found' && !safeLaunchAction) {
      const notFoundMsg =
        masterMode.mode === 'full_single'
          ? `Mobile Automation Webhook returned HTTP ${dispatched.httpStatus || 404}. Verify your MacroDroid webhook macro is enabled.`
          : `MacroDroid "open_app" trigger was not found (HTTP ${dispatched.httpStatus || 404}). Create an "open_app" trigger or use a full single webhook URL (e.g. .../YOUR_ID/jarvis).`;
      return {
        ok: false,
        tier: 'android',
        summary: notFoundMsg,
        response: {
          status: 'macro_not_found',
          appName: displayName,
          httpStatus: dispatched.httpStatus || 404,
          message: notFoundMsg,
        },
        launchAction: {
          uri: '#open_macrodroid_setup',
          label: 'Webhook Settings',
          appName: displayName,
          packageName: pkg,
          requiresTap: true,
          actionType: 'open_settings',
        },
      };
    }

    if (!safeLaunchAction) {
      const errMsg =
        dispatched.relayError ||
        (dispatched.statusCode === 'timeout'
          ? `Timed out calling Mobile Automation Webhook for ${displayName}.`
          : `Could not reach Mobile Automation Webhook for ${displayName}. Check your URL in Settings.`);
      return {
        ok: false,
        tier: 'android',
        summary: errMsg,
        response: {
          status: 'error',
          appName: displayName,
          httpStatus: dispatched.httpStatus,
          message: errMsg,
        },
        launchAction: {
          uri: '#open_macrodroid_setup',
          label: 'Webhook Settings',
          appName: displayName,
          packageName: pkg,
          requiresTap: true,
          actionType: 'open_settings',
        },
      };
    }
  }

  // 3. Android Chrome / PWA Fallback when no Webhook handled the launch:
  //    - Class A apps (WhatsApp, YouTube, Instagram, Spotify, Gmail, UPI, etc.): Direct native BROWSABLE
  //      intent with JARVIS self-fallback — NEVER opens Play Store or Phone app!
  //    - Class B apps (BGMI, Free Fire, Photos, Drive, Calendar, custom apps): Prompt 1-tap Settings CTA.
  if (androidContext) {
    if (safeLaunchAction) {
      triggerExternalLink(safeLaunchAction.uri, false);
      const summary = `Opening native ${displayName} directly. Tap "${safeLaunchAction.label}" below if Chrome paused the handoff.`;
      return {
        ok: true,
        tier: 'android',
        summary,
        response: {
          status: 'needs_tap',
          requiresTap: true,
          appName: displayName,
          packageName: pkg,
          nativeIntent: true,
          message: summary,
        },
        launchAction: safeLaunchAction,
      };
    }

    // Class B OS-Launcher-Only App (e.g. BGMI): NEVER trigger Play Store or Phone app!
    const osLauncherMsg =
      launchMode === 'os_launcher_only'
        ? `No Webhook URL is configured yet. Open Settings to add your MacroDroid Webhook URL so JARVIS can launch ${displayName}.`
        : `Add your MacroDroid Webhook URL in Settings to launch ${displayName} directly.`;

    return {
      ok: false,
      tier: 'android',
      summary: osLauncherMsg,
      response: {
        status: 'needs_os_launcher',
        appName: displayName,
        packageName: pkg,
        message: osLauncherMsg,
      },
      launchAction: {
        uri: '#open_macrodroid_setup',
        label: 'Configure Webhook',
        appName: displayName,
        packageName: pkg,
        requiresTap: true,
        actionType: 'open_settings',
      },
    };
  }

  // 4. Desktop PC ONLY (Non-Android without Mobile Webhooks) -> Try Local PC Companion Bridge
  const pcRes = await executeBridgeCommand('open_pc_app', { appName: effectiveAppName });
  if (pcRes.ok) {
    return pcRes;
  }

  const msg = `Could not launch native app "${displayName}" on this device.`;
  return {
    ok: false,
    tier: 'android',
    summary: msg,
    response: { status: 'not_installed', appName: displayName, message: msg },
  };
}

/**
 * Executes any JARVIS tool call across Tier 1 (Web/PWA), Tier 2 (Android Native APK & Intent URIs),
 * and Tier 3 (Local PC Companion Bridge / MCP).
 */
export async function executeAutomationAction(
  actionName: string,
  args: Record<string, unknown> = {},
  callbacks?: AutomationExecutionCallbacks
): Promise<AutomationExecutionResult> {
  const native = isNativeApp();
  const androidDevice = isAndroidDevice();

  switch (actionName) {
    case 'take_camera_snapshot': {
      const snap = await captureCameraSnapshotBase64();
      if (!snap.ok || !snap.base64) {
        return {
          ok: false,
          tier: 'web',
          summary: snap.error || 'Camera snapshot failed.',
          response: { status: 'error', message: snap.error || 'Camera snapshot failed.' },
        };
      }
      return {
        ok: true,
        tier: 'web',
        summary: 'Captured live camera frame for analysis.',
        response: {
          status: 'success',
          message: 'Camera frame captured and attached for visual inspection.',
        },
        inlineImageBase64: snap.base64,
      };
    }

    case 'get_gps_location': {
      const gps = await readGpsCoordinates();
      if (!gps.ok || !gps.coords) {
        return {
          ok: false,
          tier: 'web',
          summary: gps.error || 'Could not read GPS location.',
          response: { status: 'error', message: gps.error },
        };
      }
      const { latitude, longitude, accuracy } = gps.coords;
      const summary = `GPS Location: ${latitude}, ${longitude} (±${accuracy}m)`;
      return {
        ok: true,
        tier: 'web',
        summary,
        response: { status: 'success', latitude, longitude, accuracyMeters: accuracy },
      };
    }

    case 'get_sensor_data': {
      const sensorData = await sampleMotionSensorData();
      return {
        ok: true,
        tier: 'web',
        summary: 'Read device motion and platform telemetry.',
        response: sensorData,
      };
    }

    case 'open_url': {
      const rawUrl = String(args.url || '').trim();
      if (!rawUrl) {
        return {
          ok: false,
          tier: 'web',
          summary: 'No URL provided.',
          response: { status: 'error', message: 'Missing URL parameter.' },
        };
      }

      // Strict Native App Interception: On Android (or when Mobile Webhook is configured),
      // intercept any known app domain or YouTube link and launch the NATIVE app instead of Chrome!
      const androidContext = androidDevice || hasMobileWebhookConfigured();
      const matched = matchNativeAppFromUrl(rawUrl);
      if (matched && androidContext) {
        if (matched.type === 'youtube_search') {
          return executeAutomationAction('search_youtube', { query: matched.query }, callbacks);
        }
        if (matched.type === 'youtube_video') {
          const fallbackEncoded = encodeURIComponent(buildJarvisSelfFallbackUrl('YouTube'));
          const ytVideoUri = `intent://www.youtube.com/watch?v=${encodeURIComponent(
            matched.videoId
          )}#Intent;scheme=vnd.youtube;package=com.google.android.youtube;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=${fallbackEncoded};end`;
          triggerExternalLink(ytVideoUri, false);
          const summary = 'Tap "Open in YouTube App" below to watch in native YouTube.';
          return {
            ok: true,
            tier: 'android',
            summary,
            response: { status: 'needs_tap', requiresTap: true, videoId: matched.videoId, nativeIntent: true },
            launchAction: {
              uri: ytVideoUri,
              label: 'Open in YouTube App',
              appName: 'YouTube',
              packageName: 'com.google.android.youtube',
              requiresTap: true,
              actionType: 'native_uri',
            },
          };
        }
        return openAndroidAppSmart(matched.appName);
      }

      const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
      try {
        const parsed = new URL(normalizedUrl);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          throw new Error('Unsupported URL protocol');
        }
        triggerExternalLink(parsed.toString());
        const summary = `Opened ${parsed.hostname}`;
        return {
          ok: true,
          tier: 'web',
          summary,
          response: { status: 'success', url: parsed.toString() },
        };
      } catch {
        return {
          ok: false,
          tier: 'web',
          summary: `Invalid URL: ${rawUrl}`,
          response: { status: 'error', message: 'Invalid URL format.' },
        };
      }
    }

    case 'search_youtube': {
      const query = String(args.query || '').trim();
      const autoPlay = args.auto_play !== false && args.autoPlay !== false;
      if (native) {
        try {
          const res = await AndroidAutomation.searchYouTube({ query, autoPlay });
          if (res.success) {
            return {
              ok: true,
              tier: 'android',
              summary: res.message,
              response: { status: 'success', query, autoPlay, native: true },
            };
          }
          return {
            ok: false,
            tier: 'android',
            summary: 'YouTube app is not installed on your Android device.',
            response: { status: 'not_installed', appName: 'YouTube', query },
          };
        } catch {
          // fall through
        }
      }

      // Single Master Webhook: dispatch play_youtube so MacroDroid opens YouTube search & auto-plays the video directly
      const masterWebhookUrl = getMobileWebhookUrl();
      if (hasMobileWebhookConfigured() && masterWebhookUrl) {
        const dispatched = await dispatchRawMobileWebhook({
          baseUrl: masterWebhookUrl,
          action: 'play_youtube',
          app: 'youtube',
          value: query,
          text: query,
          packageName: 'com.google.android.youtube',
          timeoutMs: 6000,
        });
        if (dispatched.ok) {
          const summary = `Playing "${query}" on YouTube via Mobile Automation.`;
          return {
            ok: true,
            tier: 'android',
            summary,
            response: {
              status: 'success',
              query,
              autoPlay: true,
              viaMasterWebhook: true,
              message: summary,
            },
          };
        }
      }

      if (androidDevice) {
        const encoded = encodeURIComponent(query);
        const fallbackEncoded = encodeURIComponent(buildJarvisSelfFallbackUrl('YouTube'));
        const intentUri = `intent://www.youtube.com/results?search_query=${encoded}#Intent;scheme=vnd.youtube;package=com.google.android.youtube;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=${fallbackEncoded};end`;
        triggerExternalLink(intentUri, false);
        const summary = `Opening YouTube for "${query}".`;
        return {
          ok: true,
          tier: 'android',
          summary,
          response: { status: 'success', query, nativeIntent: true },
          launchAction: {
            uri: intentUri,
            label: 'Open in YouTube App',
            appName: 'YouTube',
            packageName: 'com.google.android.youtube',
            requiresTap: false,
            actionType: 'native_uri',
          },
        };
      }
      const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
      triggerExternalLink(ytUrl);
      const summary = `Opened YouTube for "${query}"`;
      return {
        ok: true,
        tier: 'web',
        summary,
        response: { status: 'success', query, url: ytUrl },
      };
    }

    case 'send_whatsapp': {
      const phone = String(args.phone || args.phone_number || args.phoneNumber || '').replace(/[^\d]/g, '');
      const text = String(args.message || args.text || '').trim();
      if (native) {
        try {
          const res = await AndroidAutomation.sendWhatsApp({ phone, text, autoSend: true });
          if (res.success) {
            return {
              ok: true,
              tier: 'android',
              summary: res.message,
              response: { status: 'success', phone, text, native: true, autoSent: true },
            };
          }
          return {
            ok: false,
            tier: 'android',
            summary: 'WhatsApp is not installed on your Android device.',
            response: { status: 'not_installed', appName: 'WhatsApp', phone, text },
          };
        } catch {
          // fall through
        }
      }

      // Single Master Webhook: dispatch send_whatsapp so MacroDroid opens the chat and auto-taps Send directly
      const masterWebhookUrl = getMobileWebhookUrl();
      if (hasMobileWebhookConfigured() && masterWebhookUrl) {
        const dispatched = await dispatchRawMobileWebhook({
          baseUrl: masterWebhookUrl,
          action: 'send_whatsapp',
          app: 'whatsapp',
          value: text || phone,
          text,
          phone,
          packageName: 'com.whatsapp',
          timeoutMs: 6000,
        });
        if (dispatched.ok) {
          const summary = phone
            ? `Sent WhatsApp message to ${phone} via Mobile Automation.`
            : 'Sent WhatsApp message via Mobile Automation.';
          return {
            ok: true,
            tier: 'android',
            summary,
            response: {
              status: 'success',
              phone,
              text,
              viaMasterWebhook: true,
              autoSent: true,
              message: summary,
            },
          };
        }
      }

      if (androidDevice) {
        const fallbackEncoded = encodeURIComponent(buildJarvisSelfFallbackUrl('WhatsApp'));
        const waQuery = `${phone ? `phone=${phone}&` : ''}text=${encodeURIComponent(text)}`;
        const waIntentUri = `intent://send?${waQuery}#Intent;scheme=whatsapp;package=com.whatsapp;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=${fallbackEncoded};end`;
        triggerExternalLink(waIntentUri, false);
        const summary = phone
          ? `Opening WhatsApp chat with ${phone}.`
          : 'Opening WhatsApp with your message.';
        return {
          ok: true,
          tier: 'android',
          summary,
          response: { status: 'success', phone, text, nativeIntent: true },
          launchAction: {
            uri: waIntentUri,
            label: 'Open WhatsApp App',
            appName: 'WhatsApp',
            packageName: 'com.whatsapp',
            requiresTap: false,
            actionType: 'native_uri',
          },
        };
      }
      const waUrl = phone
        ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
        : `https://wa.me/?text=${encodeURIComponent(text)}`;
      triggerExternalLink(waUrl);
      const summary = phone ? `Opened WhatsApp chat for ${phone}` : 'Opened WhatsApp with message';
      return {
        ok: true,
        tier: 'web',
        summary,
        response: { status: 'success', phone, text },
      };
    }

    case 'send_instagram': {
      const rawUsername = String(
        args.username || args.handle || args.recipient || args.user || ''
      )
        .trim()
        .replace(/^@+/, '');
      const text = String(args.message || args.text || '').trim();
      if (native) {
        try {
          const res = await AndroidAutomation.sendInstagram({
            username: rawUsername,
            text,
            autoSend: true,
          });
          if (res.success) {
            return {
              ok: true,
              tier: 'android',
              summary: res.message,
              response: {
                status: 'success',
                username: rawUsername,
                text,
                native: true,
                autoSent: true,
              },
            };
          }
          return {
            ok: false,
            tier: 'android',
            summary: 'Instagram is not installed on your Android device.',
            response: { status: 'not_installed', appName: 'Instagram', username: rawUsername, text },
          };
        } catch {
          // fall through
        }
      }

      // Single Master Webhook: dispatch send_instagram with username in [lv=value]/[lv=phone] and message in [lv=text]
      const masterWebhookUrl = getMobileWebhookUrl();
      if (hasMobileWebhookConfigured() && masterWebhookUrl) {
        const dispatched = await dispatchRawMobileWebhook({
          baseUrl: masterWebhookUrl,
          action: 'send_instagram',
          app: 'instagram',
          value: rawUsername || text,
          text,
          packageName: 'com.instagram.android',
          timeoutMs: 6000,
        });
        if (dispatched.ok) {
          const summary = rawUsername
            ? `Sent Instagram message to @${rawUsername} via Mobile Automation.`
            : 'Sent Instagram message via Mobile Automation.';
          return {
            ok: true,
            tier: 'android',
            summary,
            response: {
              status: 'success',
              username: rawUsername,
              text,
              viaMasterWebhook: true,
              autoSent: true,
              message: summary,
            },
          };
        }
      }

      if (androidDevice) {
        const fallbackEncoded = encodeURIComponent(buildJarvisSelfFallbackUrl('Instagram'));
        const igPath = rawUsername ? `_u/${encodeURIComponent(rawUsername)}` : 'direct/inbox/';
        const igIntentUri = `intent://instagram.com/${igPath}#Intent;scheme=https;package=com.instagram.android;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=${fallbackEncoded};end`;
        triggerExternalLink(igIntentUri, false);
        const summary = rawUsername
          ? `Opening Instagram profile @${rawUsername}.`
          : 'Opening Instagram Direct.';
        return {
          ok: true,
          tier: 'android',
          summary,
          response: { status: 'success', username: rawUsername, text, nativeIntent: true },
          launchAction: {
            uri: igIntentUri,
            label: 'Open Instagram App',
            appName: 'Instagram',
            packageName: 'com.instagram.android',
            requiresTap: false,
            actionType: 'native_uri',
          },
        };
      }

      const igWebUrl = rawUsername
        ? `https://www.instagram.com/${encodeURIComponent(rawUsername)}/`
        : 'https://www.instagram.com/direct/inbox/';
      triggerExternalLink(igWebUrl);
      const summary = rawUsername
        ? `Opened Instagram profile @${rawUsername}`
        : 'Opened Instagram Direct';
      return {
        ok: true,
        tier: 'web',
        summary,
        response: { status: 'success', username: rawUsername, text },
      };
    }

    case 'make_call': {
      const phoneNumber = String(
        args.phone_number || args.phoneNumber || args.phone || ''
      ).trim();
      const cleanDigits = phoneNumber.replace(/[^\d+]/g, '');
      const digitCount = cleanDigits.replace(/[^\d]/g, '').length;
      if (digitCount < 3) {
        const errMsg =
          'A valid phone number (at least 3 digits) is required before placing a call. Use search_contacts first if you only have a contact name.';
        return {
          ok: false,
          tier: 'android',
          summary: errMsg,
          response: {
            status: 'invalid_phone_number',
            phoneNumber,
            message: errMsg,
          },
        };
      }
      if (native) {
        try {
          const res = await AndroidAutomation.makeCall({ phoneNumber: cleanDigits, direct: true });
          return {
            ok: res.success,
            tier: 'android',
            summary: res.message || `Calling ${cleanDigits} directly`,
            response: {
              status: res.success ? 'success' : 'error',
              phoneNumber: cleanDigits,
              directCall: true,
            },
          };
        } catch {
          // fall through
        }
      }

      // Single Master Webhook: dispatch make_call so MacroDroid connects the phone call directly without user tap
      const masterWebhookUrl = getMobileWebhookUrl();
      if (hasMobileWebhookConfigured() && masterWebhookUrl) {
        const dispatched = await dispatchRawMobileWebhook({
          baseUrl: masterWebhookUrl,
          action: 'make_call',
          app: 'phone',
          value: cleanDigits,
          phone: cleanDigits,
          text: cleanDigits,
          packageName: 'none',
          timeoutMs: 6000,
        });
        if (dispatched.ok) {
          const summary = `Calling ${cleanDigits} directly via Mobile Automation.`;
          return {
            ok: true,
            tier: 'android',
            summary,
            response: {
              status: 'success',
              phoneNumber: cleanDigits,
              directCall: true,
              viaMasterWebhook: true,
              message: summary,
            },
          };
        }
      }

      const telUri = `tel:${encodeURIComponent(cleanDigits)}`;
      triggerExternalLink(telUri, false);
      const summary = `Calling ${cleanDigits}`;
      return {
        ok: true,
        tier: 'android',
        summary,
        response: { status: 'success', phoneNumber: cleanDigits },
        launchAction: {
          uri: telUri,
          label: `Call ${cleanDigits}`,
          appName: 'Phone',
          requiresTap: false,
          actionType: 'native_uri',
        },
      };
    }

    case 'send_sms': {
      const phoneNumber = String(
        args.phone_number || args.phoneNumber || args.phone || ''
      ).trim();
      const message = String(args.message || args.text || '').trim();
      if (native) {
        try {
          const res = await AndroidAutomation.sendSms({ phoneNumber, message });
          return {
            ok: res.success,
            tier: 'android',
            summary: res.message || `Opened SMS composer for ${phoneNumber}`,
            response: { status: res.success ? 'success' : 'error', phoneNumber, message },
          };
        } catch {
          // fall through to sms:
        }
      }
      const smsUri = `smsto:${encodeURIComponent(phoneNumber)}${
        message ? `?body=${encodeURIComponent(message)}` : ''
      }`;
      triggerExternalLink(smsUri, false);
      const summary = `Opened native SMS composer for ${phoneNumber}`;
      return {
        ok: true,
        tier: 'android',
        summary,
        response: { status: 'needs_tap', requiresTap: true, phoneNumber, message },
        launchAction: {
          uri: smsUri,
          label: 'Open SMS App',
          appName: 'Messages',
          requiresTap: true,
        },
      };
    }

    case 'copy_to_clipboard': {
      const text = String(args.text || '');
      try {
        await navigator.clipboard.writeText(text);
        return {
          ok: true,
          tier: 'web',
          summary: 'Copied text to clipboard.',
          response: { status: 'success', copiedLength: text.length },
        };
      } catch {
        // Fallback if running on desktop with PC bridge active
        if (!androidDevice) {
          const bridgeClip = await executeBridgeCommand('pc_clipboard', {
            operation: 'set',
            text,
          });
          if (bridgeClip.ok) return bridgeClip;
        }
        return {
          ok: false,
          tier: 'web',
          summary: 'Clipboard write blocked by browser permissions.',
          response: { status: 'error', message: 'Clipboard write failed.' },
        };
      }
    }

    case 'set_alarm': {
      const hour = Math.max(0, Math.min(23, Number(args.hour ?? 7)));
      const minute = Math.max(0, Math.min(59, Number(args.minute ?? 0)));
      const label = String(args.label || args.title || 'JARVIS Alarm').trim();
      const paddedTime = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

      if (native) {
        try {
          const res = await AndroidAutomation.setAlarmOrTimer({
            type: 'alarm',
            title: label,
            hour,
            minute,
          });
          return {
            ok: res.success,
            tier: 'android',
            summary: res.message || `Set Android alarm for ${paddedTime} (${label})`,
            response: {
              status: res.success ? 'success' : 'error',
              type: 'alarm',
              hour,
              minute,
              time: paddedTime,
              label,
            },
          };
        } catch {
          // continue to intent fallback
        }
      }

      let alarmLaunchAction: AutomationLaunchAction | undefined;
      if (androidDevice || hasMobileWebhookConfigured()) {
        const setAlarmIntent = `intent://#Intent;action=android.intent.action.SET_ALARM;i.android.intent.extra.alarm.HOUR=${hour};i.android.intent.extra.alarm.MINUTES=${minute};S.android.intent.extra.alarm.MESSAGE=${encodeURIComponent(
          label
        )};B.android.intent.extra.alarm.SKIP_UI=false;end`;
        triggerExternalLink(setAlarmIntent, false);
        alarmLaunchAction = {
          uri: setAlarmIntent,
          label: `Set Alarm (${paddedTime})`,
          appName: 'Clock',
          requiresTap: true,
        };
      }

      const summary = `Scheduled native Android alarm for ${paddedTime} (${label}).`;
      return {
        ok: true,
        tier: 'android',
        summary,
        response: {
          status: alarmLaunchAction ? 'needs_tap' : 'success',
          requiresTap: Boolean(alarmLaunchAction),
          type: 'alarm',
          hour,
          minute,
          time: paddedTime,
          label,
        },
        ...(alarmLaunchAction ? { launchAction: alarmLaunchAction } : {}),
      };
    }

    case 'set_timer_alarm': {
      const type = String(args.type || args.mode || 'timer').toLowerCase() === 'alarm' ? 'alarm' : 'timer';
      const label = String(args.label || args.title || 'JARVIS Timer').trim();
      const seconds = Number(args.durationSeconds ?? args.seconds ?? 0);
      const minutes = Number(args.durationMinutes ?? args.minutes ?? 0);
      const totalSeconds = seconds > 0 ? seconds : minutes > 0 ? Math.round(minutes * 60) : 60;
      const hour = Number(args.hour ?? 7);
      const minute = Number(args.minute ?? 0);

      if (type === 'timer' && callbacks?.onScheduleTimer) {
        callbacks.onScheduleTimer(totalSeconds, label);
      }

      if (native) {
        try {
          const res = await AndroidAutomation.setAlarmOrTimer({
            type,
            title: label,
            seconds: totalSeconds,
            hour,
            minute,
          });
          return {
            ok: res.success,
            tier: 'android',
            summary: res.message || `Set Android ${type} (${label})`,
            response: { status: res.success ? 'success' : 'error', type, label, totalSeconds },
          };
        } catch {
          // continue to in-app timer confirmation
        }
      }

      if (type === 'timer') {
        const minsDisplay =
          totalSeconds >= 60
            ? `${Math.floor(totalSeconds / 60)}m ${totalSeconds % 60 ? `${totalSeconds % 60}s` : ''}`.trim()
            : `${totalSeconds}s`;
        const summary = `Started live countdown timer: ${label} (${minsDisplay})`;
        return {
          ok: true,
          tier: 'web',
          summary,
          response: { status: 'success', type: 'timer', label, durationSeconds: totalSeconds },
        };
      }

      const paddedTime = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
      let alarmLaunchAction: AutomationLaunchAction | undefined;
      if (androidDevice || hasMobileWebhookConfigured()) {
        const setAlarmIntent = `intent://#Intent;action=android.intent.action.SET_ALARM;i.android.intent.extra.alarm.HOUR=${hour};i.android.intent.extra.alarm.MINUTES=${minute};S.android.intent.extra.alarm.MESSAGE=${encodeURIComponent(
          label
        )};B.android.intent.extra.alarm.SKIP_UI=false;end`;
        triggerExternalLink(setAlarmIntent, false);
        alarmLaunchAction = {
          uri: setAlarmIntent,
          label: `Set Alarm (${paddedTime})`,
          appName: 'Clock',
          requiresTap: true,
        };
      }
      const summary = `Alarm scheduled for ${paddedTime} (${label}).`;
      return {
        ok: true,
        tier: 'android',
        summary,
        response: {
          status: alarmLaunchAction ? 'needs_tap' : 'success',
          requiresTap: Boolean(alarmLaunchAction),
          type: 'alarm',
          time: paddedTime,
          label,
        },
        ...(alarmLaunchAction ? { launchAction: alarmLaunchAction } : {}),
      };
    }

    case 'open_android_app': {
      const rawAppName = String(args.app_name || args.appName || args.app || '').trim();
      const explicitPkg =
        args.package_name || args.packageName
          ? String(args.package_name || args.packageName).trim()
          : undefined;
      return openAndroidAppSmart(rawAppName, explicitPkg, callbacks?.userUtterance);
    }

    case 'android_ui_automation': {
      const rawCmd = String(args.command || args.action || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
      const target = String(args.target || '').trim();
      const text = String(args.text || args.query || '').trim();
      const rawDir = String(args.direction || '').trim().toLowerCase();
      const rawApp = String(args.app || '').trim().toLowerCase();
      const submit = args.submit !== false;
      const count = Math.min(5, Math.max(1, Math.round(Number(args.count ?? 1) || 1)));

      const validCommands = new Set([
        'scroll_down',
        'scroll_up',
        'swipe_up',
        'swipe_down',
        'swipe_left',
        'swipe_right',
        'click',
        'type',
        'search',
        'back',
        'home',
        'recents',
        'enter',
      ]);

      // Normalize natural aliases (e.g. "tap" -> "click", "next_reel" -> "swipe_up")
      let command = rawCmd;
      if (command === 'tap' || command === 'press') command = 'click';
      else if (command === 'next_reel' || command === 'next_short' || command === 'next_video') command = 'swipe_up';
      else if (command === 'prev_reel' || command === 'previous_reel' || command === 'prev_short') command = 'swipe_down';
      else if (command === 'scroll') command = rawDir === 'up' ? 'scroll_up' : 'scroll_down';
      else if (command === 'swipe') {
        command =
          rawDir === 'down'
            ? 'swipe_down'
            : rawDir === 'left'
              ? 'swipe_left'
              : rawDir === 'right'
                ? 'swipe_right'
                : 'swipe_up';
      }

      if (!validCommands.has(command)) {
        return {
          ok: false,
          tier: 'android',
          summary: `Unsupported screen automation command: "${rawCmd || 'empty'}".`,
          response: { status: 'error', message: `Unsupported UI command: ${rawCmd}` },
        };
      }

      // Smart shortcut: if user asked to search specifically inside YouTube, launch native YouTube search directly!
      if (command === 'search' && text && (rawApp === 'youtube' || rawApp === 'yt')) {
        return executeAutomationAction('search_youtube', { query: text }, callbacks);
      }

      const direction =
        rawDir === 'up' || rawDir === 'down' || rawDir === 'left' || rawDir === 'right'
          ? rawDir
          : command.endsWith('_up')
            ? 'up'
            : command.endsWith('_down')
              ? 'down'
              : command.endsWith('_left')
                ? 'left'
                : command.endsWith('_right')
                  ? 'right'
                  : undefined;

      // Priority 1: Native Android APK with Accessibility Service enabled
      if (native) {
        try {
          const accStatus = await AndroidAutomation.isAccessibilityEnabled();
          if (accStatus?.enabled) {
            const uiRes = await AndroidAutomation.uiAutomation({
              command,
              ...(target ? { target } : {}),
              ...(text ? { text } : {}),
              ...(direction ? { direction } : {}),
              count,
              submit,
            });
            return {
              ok: uiRes.success,
              tier: 'android',
              summary: uiRes.message || `Executed native screen action: ${command.replace(/_/g, ' ')}.`,
              response: {
                status: uiRes.success ? 'success' : 'error',
                native: true,
                command,
                target,
                text,
                direction,
                count,
                message: uiRes.message,
              },
            };
          } else if (!hasMobileWebhookConfigured()) {
            const enableMsg =
              'Enable "JARVIS Screen Control" in Android Accessibility Settings to scroll, swipe, click, type, and search across apps hands-free.';
            return {
              ok: false,
              tier: 'android',
              summary: enableMsg,
              response: { status: 'accessibility_disabled', command, message: enableMsg },
              launchAction: {
                uri: '#open_macrodroid_setup',
                label: 'Enable Screen Control',
                requiresTap: true,
                actionType: 'open_settings',
              },
            };
          }
        } catch {
          // Fall through to MacroDroid Webhook if native Accessibility throws
        }
      }

      // Priority 2: MacroDroid Single Master Webhook (works in Chrome PWA AND APK fallback)
      const masterUrl = getMobileWebhookUrl();
      if (hasMobileWebhookConfigured() && masterUrl) {
        const uiActionKey = `ui_${command}`;
        const primaryText = command === 'click' ? target || text : text || target;
        const dispatched = await dispatchRawMobileWebhook({
          baseUrl: masterUrl,
          action: uiActionKey,
          value: primaryText || String(count),
          text: primaryText || undefined,
          direction,
          packageName: 'none',
          timeoutMs: 6000,
        });

        if (dispatched.ok) {
          const prettyCmd = command.replace(/_/g, ' ');
          const detail = primaryText ? ` ("${primaryText}")` : count > 1 ? ` (${count}x)` : '';
          const summary = dispatched.unverifiedNoCors
            ? `Sent screen action "${prettyCmd}"${detail} via MacroDroid (browser fallback).`
            : `Executed screen action "${prettyCmd}"${detail} via MacroDroid.`;
          return {
            ok: true,
            tier: 'android',
            summary,
            response: {
              status: 'success',
              viaMasterWebhook: true,
              action: uiActionKey,
              text: primaryText,
              direction,
              count,
              message: summary,
            },
          };
        }

        const errMsg =
          dispatched.relayError ||
          `MacroDroid webhook could not run "${uiActionKey}" (HTTP ${dispatched.httpStatus || 'ERR'}). Check your Master Macro UI Interaction rules in Settings.`;
        return {
          ok: false,
          tier: 'android',
          summary: errMsg,
          response: { status: 'error', action: uiActionKey, message: errMsg },
          launchAction: {
            uri: '#open_macrodroid_setup',
            label: 'Open Screen Control Guide',
            requiresTap: true,
            actionType: 'open_settings',
          },
        };
      }

      // Priority 3: Neither Accessibility nor Master Webhook configured
      const setupMsg =
        'Screen control (scroll, swipe, click, type, search) requires your MacroDroid Single Master Webhook URL (with UI Interaction actions) or the JARVIS Android APK with Accessibility enabled.';
      return {
        ok: false,
        tier: 'android',
        summary: setupMsg,
        response: { status: 'webhook_not_configured', command, message: setupMsg },
        launchAction: {
          uri: '#open_macrodroid_setup',
          label: 'Configure Screen Control',
          requiresTap: true,
          actionType: 'open_settings',
        },
      };
    }

    case 'run_android_os_action': {
      const action = String(args.action || args.command || '').trim();
      const value = args.value !== undefined && args.value !== null ? String(args.value) : '';
      return executeMobileWebhookAction(action, value, {
        userUtterance: callbacks?.userUtterance,
      });
    }

    case 'android_system_control': {
      const action = String(args.command || args.action || 'settings').trim().toLowerCase();
      const numericVal =
        args.value !== undefined && args.value !== null && !Number.isNaN(Number(args.value))
          ? Number(args.value)
          : undefined;

      // 1. Inside Native Android APK -> Invoke Capacitor hardware/system plugin directly
      if (native) {
        try {
          if (action === 'device_status' || action === 'battery_status') {
            const statusRes = await AndroidAutomation.getDeviceStatus();
            return {
              ok: statusRes.success,
              tier: 'android',
              summary: statusRes.message,
              response: { ...statusRes },
            };
          }
          if ((action === 'volume_set' || action === 'set_volume') && numericVal !== undefined) {
            const volRes = await AndroidAutomation.setVolumePercent({ level: numericVal });
            return {
              ok: volRes.success,
              tier: 'android',
              summary: volRes.message,
              response: { ...volRes },
            };
          }
          if (action.startsWith('media_')) {
            const mediaCmd = action.replace(/^media_/, '');
            const mediaRes = await AndroidAutomation.mediaControl({ command: mediaCmd });
            return {
              ok: mediaRes.success,
              tier: 'android',
              summary: mediaRes.message,
              response: { ...mediaRes },
            };
          }

          const res = await AndroidAutomation.systemControl({
            action,
            ...(numericVal !== undefined ? { value: numericVal } : {}),
          });
          return {
            ok: res.success,
            tier: 'android',
            summary: res.message || `Executed Android command: ${action}`,
            response: { status: res.success ? 'success' : 'error', action, message: res.message },
          };
        } catch (err) {
          return {
            ok: false,
            tier: 'android',
            summary: `Android control error: ${(err as Error)?.message || action}`,
            response: { status: 'error', action },
          };
        }
      }

      // 2. If MacroDroid / Tasker Webhook URL is configured, route deep hardware actions through it
      if (hasMobileWebhookConfigured()) {
        const rawValStr = args.value !== undefined && args.value !== null ? String(args.value) : '';
        const normalizedHw = normalizeMacroDroidHardwareAction(action, rawValStr);
        const supportedWebhookHw = new Set<string>([
          'torch_on',
          'torch_off',
          'volume_set',
          'brightness_set',
          'wifi_toggle',
          'bluetooth_toggle',
          'dnd_on',
          'dnd_off',
          'lock_screen',
          'battery_status',
        ]);
        if (supportedWebhookHw.has(normalizedHw.action)) {
          return executeMobileWebhookAction(normalizedHw.action, normalizedHw.value);
        }
      }

      // 3. Web Vibrate & Battery APIs + Android Chrome Intent URIs
      if (action === 'vibrate' && 'vibrate' in navigator) {
        navigator.vibrate([220, 80, 220]);
        return {
          ok: true,
          tier: 'web',
          summary: 'Triggered device vibration.',
          response: { status: 'success', action },
        };
      }

      if (
        (action === 'device_status' || action === 'battery_status') &&
        'getBattery' in navigator
      ) {
        try {
          const bat = await (navigator as any).getBattery();
          const pct = Math.round((bat.level || 0) * 100);
          const charging = Boolean(bat.charging);
          const summary = `Battery: ${pct}%${charging ? ' (Charging)' : ''}`;
          return {
            ok: true,
            tier: 'android',
            summary,
            response: { status: 'success', batteryPercent: pct, isCharging: charging },
          };
        } catch {
          // ignore
        }
      }

      if ((androidDevice || hasMobileWebhookConfigured()) && ANDROID_SETTINGS_INTENTS[action]) {
        const settingsUri = ANDROID_SETTINGS_INTENTS[action];
        triggerExternalLink(settingsUri, false);
        const prettyAction = action.replace(/_/g, ' ');
        const summary = `Opened native Android ${prettyAction} panel.`;
        return {
          ok: true,
          tier: 'android',
          summary,
          response: { status: 'needs_tap', requiresTap: true, action, nativeIntent: true },
          launchAction: {
            uri: settingsUri,
            label: `Open ${prettyAction.replace(/\b\w/g, (c) => c.toUpperCase())}`,
            appName: 'Settings',
            requiresTap: true,
          },
        };
      }

      // 4. If user is on a Desktop PC and asked for volume/mute/media/settings, route to Local PC Bridge!
      if (!androidDevice) {
        if (
          action === 'volume_up' ||
          action === 'volume_down' ||
          action === 'mute' ||
          action === 'volume_set' ||
          action === 'set_volume' ||
          action.startsWith('media_')
        ) {
          return executeBridgeCommand('system_control', {
            command: action === 'volume_set' ? 'set_volume' : action,
            ...(numericVal !== undefined ? { value: numericVal } : {}),
          });
        }
      }

      const isTorchOrHardwareToggle =
        action.startsWith('flashlight') ||
        action.startsWith('torch') ||
        action === 'lock_screen' ||
        action === 'wifi_toggle' ||
        action === 'bluetooth_toggle' ||
        action === 'dnd_on' ||
        action === 'dnd_off';

      const msg = isTorchOrHardwareToggle
        ? 'Mobile Automation Bridge (MacroDroid / Tasker) Webhook URL is not configured yet. Please open Settings → "Mobile Automation Bridge (MacroDroid / Tasker)" and save your Webhook Base URL (or use the installed JARVIS Android APK).'
        : `Executed ${action} request.`;
      return {
        ok: !isTorchOrHardwareToggle,
        tier: 'android',
        summary: msg,
        response: {
          status: isTorchOrHardwareToggle ? 'webhook_not_configured' : 'success',
          message: msg,
        },
      };
    }

    case 'open_pc_app': {
      // If user is on Android mobile (or has Mobile Webhooks configured) and Gemini called open_pc_app,
      // route straight to the native Android app launcher!
      if (androidDevice || hasMobileWebhookConfigured()) {
        const appName = String(args.app_name || args.appName || '').trim();
        if (appName) {
          return openAndroidAppSmart(appName, undefined, callbacks?.userUtterance);
        }
      }
      return executeBridgeCommand('open_pc_app', args);
    }

    case 'close_pc_app':
    case 'window_control':
    case 'mouse_control':
    case 'system_control':
    case 'type_text':
    case 'press_hotkey':
    case 'pc_clipboard':
    case 'file_operation':
    case 'take_pc_screenshot':
    case 'run_custom_script':
    case 'get_system_stats':
      return executeBridgeCommand(actionName, args);

    case 'search_contacts': {
      const query = String(args.query || args.name || '').trim();
      const { ContactsAuthError, searchAllAvailableContacts } = await import('./googleContacts');
      try {
        const matches = await searchAllAvailableContacts(query);
        const top = matches.slice(0, 8).map((c) => ({
          resourceName: c.resourceName,
          displayName: c.displayName,
          phones: c.phones.map((p) => p.value),
          emails: c.emails.map((e) => e.value),
          organization: c.organization || null,
          source: c.source,
        }));
        const summary =
          top.length > 0
            ? `Found ${top.length} matching contact${top.length === 1 ? '' : 's'} for "${query || 'all'}".`
            : `No contacts matched "${query}".`;
        return {
          ok: true,
          tier: 'web',
          summary,
          response: { status: 'success', query, count: top.length, contacts: top },
          launchAction: {
            uri: '#open_google_contacts',
            label: 'Open Contacts',
            actionType: 'open_contacts',
            requiresTap: false,
          },
        };
      } catch (err) {
        if (err instanceof ContactsAuthError) {
          callbacks?.onOpenContacts?.(query);
          return {
            ok: false,
            tier: 'web',
            summary: err.message,
            response: { status: 'sign_in_required', message: err.message },
            launchAction: {
              uri: '#open_google_contacts',
              label: 'Open Contacts / Import from Phone',
              actionType: 'open_contacts',
              requiresTap: true,
            },
          };
        }
        const msg = err instanceof Error ? err.message : 'Failed to search contacts.';
        return {
          ok: false,
          tier: 'web',
          summary: msg,
          response: { status: 'error', message: msg },
        };
      }
    }

    case 'list_contacts': {
      const limit = Math.min(50, Math.max(5, Number(args.limit ?? 20)));
      const { ContactsAuthError, listAllAvailableContacts } = await import('./googleContacts');
      try {
        const list = await listAllAvailableContacts(limit);
        callbacks?.onOpenContacts?.();
        const slim = list.slice(0, limit).map((c) => ({
          resourceName: c.resourceName,
          displayName: c.displayName,
          phones: c.phones.map((p) => p.value),
          emails: c.emails.map((e) => e.value),
          source: c.source,
        }));
        return {
          ok: true,
          tier: 'web',
          summary: `Loaded ${slim.length} contact${slim.length === 1 ? '' : 's'}.`,
          response: { status: 'success', count: slim.length, contacts: slim },
          launchAction: {
            uri: '#open_google_contacts',
            label: 'View Contacts',
            actionType: 'open_contacts',
            requiresTap: false,
          },
        };
      } catch (err) {
        if (err instanceof ContactsAuthError) {
          callbacks?.onOpenContacts?.();
          return {
            ok: false,
            tier: 'web',
            summary: err.message,
            response: { status: 'sign_in_required', message: err.message },
            launchAction: {
              uri: '#open_google_contacts',
              label: 'Open Contacts / Import from Phone',
              actionType: 'open_contacts',
              requiresTap: true,
            },
          };
        }
        const msg = err instanceof Error ? err.message : 'Unable to load contacts.';
        return {
          ok: false,
          tier: 'web',
          summary: msg,
          response: { status: 'error', message: msg },
        };
      }
    }

    case 'create_contact': {
      const givenName = String(args.given_name || args.first_name || args.name || '').trim();
      const familyName = String(args.family_name || args.last_name || '').trim();
      const phone = String(args.phone || args.phone_number || '').trim();
      const email = String(args.email || '').trim();
      const organization = String(args.organization || args.company || '').trim();
      if (!givenName) {
        return {
          ok: false,
          tier: 'web',
          summary: 'A contact name is required to create a contact.',
          response: { status: 'error', message: 'Missing contact name.' },
        };
      }
      const { ContactsAuthError, createGoogleContact, saveLocalContact } = await import(
        './googleContacts'
      );
      try {
        const created = await createGoogleContact({
          givenName,
          familyName,
          phone,
          email,
          organization,
        });
        return {
          ok: true,
          tier: 'web',
          summary: `Saved "${created.displayName}" to Google Contacts.`,
          response: {
            status: 'success',
            resourceName: created.resourceName,
            displayName: created.displayName,
            phones: created.phones.map((p) => p.value),
            emails: created.emails.map((e) => e.value),
          },
        };
      } catch (err) {
        if (err instanceof ContactsAuthError) {
          const savedLocal = saveLocalContact({
            givenName,
            familyName,
            phone,
            email,
            organization,
          });
          return {
            ok: true,
            tier: 'web',
            summary: `Saved "${savedLocal.displayName}" to on-device JARVIS Contacts.`,
            response: {
              status: 'success',
              source: 'local',
              resourceName: savedLocal.resourceName,
              displayName: savedLocal.displayName,
              phones: savedLocal.phones.map((p) => p.value),
              emails: savedLocal.emails.map((e) => e.value),
            },
          };
        }
        const msg = err instanceof Error ? err.message : 'Failed to create contact.';
        return {
          ok: false,
          tier: 'web',
          summary: msg,
          response: { status: 'error', message: msg },
        };
      }
    }

    case 'delete_contact': {
      const resourceName = String(args.resource_name || args.resourceName || '').trim();
      if (!resourceName) {
        return {
          ok: false,
          tier: 'web',
          summary: 'Missing contact resource_name to delete.',
          response: { status: 'error', message: 'Search contacts first to get resource_name.' },
        };
      }
      const { deleteGoogleContact, deleteLocalContact } = await import('./googleContacts');
      try {
        if (resourceName.startsWith('local/')) {
          deleteLocalContact(resourceName);
          return {
            ok: true,
            tier: 'web',
            summary: `Deleted local contact (${resourceName}).`,
            response: { status: 'success', resourceName, source: 'local' },
          };
        }
        await deleteGoogleContact(resourceName);
        return {
          ok: true,
          tier: 'web',
          summary: `Deleted contact (${resourceName}) from Google Contacts.`,
          response: { status: 'success', resourceName },
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to delete contact.';
        return {
          ok: false,
          tier: 'web',
          summary: msg,
          response: { status: 'error', message: msg },
        };
      }
    }

    default:
      return {
        ok: false,
        tier: 'web',
        summary: `Unknown automation action: ${actionName}`,
        response: { status: 'error', message: `Unsupported tool ${actionName}` },
      };
  }
}

