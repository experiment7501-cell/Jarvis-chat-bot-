import { registerPlugin } from '@capacitor/core';
import type { AutomationTier } from '../types';
import { isNativeApp } from './apiConfig';

const STORAGE_BRIDGE_URL_KEY = 'jarvis_local_bridge_url_v1';
const STORAGE_BRIDGE_TOKEN_KEY = 'jarvis_local_bridge_token_v1';
const STORAGE_MOBILE_WEBHOOK_URL_KEY = 'jarvis_mobile_webhook_url_v1';
export const DEFAULT_LOCAL_BRIDGE_URL = 'http://127.0.0.1:8765';
export const EXAMPLE_MOBILE_WEBHOOK_URL = 'https://trigger.macrodroid.com/YOUR_DEVICE_ID';

export const MACRODROID_SUPPORTED_ACTIONS = [
  'torch_on',
  'torch_off',
  'volume_set',
  'brightness_set',
  'wifi_toggle',
  'bluetooth_toggle',
  'dnd_on',
  'dnd_off',
  'open_app',
  'lock_screen',
  'battery_status',
  'custom_macro',
] as const;

export type MacroDroidActionType = (typeof MACRODROID_SUPPORTED_ACTIONS)[number];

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
  error?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    try {
      localStorage.removeItem(STORAGE_MOBILE_WEBHOOK_URL_KEY);
    } catch {
      // ignore
    }
    return { ok: true, value: '' };
  }

  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        ok: false,
        value: '',
        error: 'Use an https:// or http:// MacroDroid / Tasker Webhook URL.',
      };
    }
    const clean = `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
    localStorage.setItem(STORAGE_MOBILE_WEBHOOK_URL_KEY, clean);
    return { ok: true, value: clean };
  } catch {
    return {
      ok: false,
      value: '',
      error:
        'Enter a valid Webhook Base URL (e.g. https://trigger.macrodroid.com/YOUR_DEVICE_ID or http://127.0.0.1:8080).',
    };
  }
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
  }): Promise<NativeAndroidResult>;
  openApp(options: { appName: string; packageName?: string }): Promise<NativeAndroidResult>;
  searchYouTube(options: { query: string }): Promise<NativeAndroidResult>;
  sendWhatsApp(options: { phone?: string; text: string }): Promise<NativeAndroidResult>;
  navigateMaps(options: { destination: string; mode?: string }): Promise<NativeAndroidResult>;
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
}

const AndroidAutomation = registerPlugin<AndroidAutomationPluginInterface>('AndroidAutomation');

export function isAndroidDevice(): boolean {
  if (isNativeApp()) return true;
  if (typeof navigator === 'undefined') return false;
  return /android/i.test(navigator.userAgent || '');
}

export async function setNativeHandsFreeBackgroundService(
  enabled: boolean,
  status?: string
): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await AndroidAutomation.setHandsFreeBackgroundService({ enabled, status });
  } catch {
    // Ignore if plugin method is unavailable on older web builds
  }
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
}

export interface AutomationExecutionCallbacks {
  onScheduleTimer?: (durationSeconds: number, label: string) => void;
}

const TIER_MAP: Record<string, AutomationTier> = {
  take_camera_snapshot: 'web',
  get_gps_location: 'web',
  get_sensor_data: 'web',
  open_url: 'web',
  search_youtube: 'android',
  send_whatsapp: 'android',
  make_call: 'android',
  send_sms: 'android',
  navigate_maps: 'android',
  open_maps_navigation: 'android',
  copy_to_clipboard: 'web',
  set_timer_alarm: 'android',
  set_alarm: 'android',
  open_android_app: 'android',
  android_system_control: 'android',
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
};

const ACTION_DISPLAY_LABELS: Record<string, string> = {
  take_camera_snapshot: 'Capturing camera snapshot',
  get_gps_location: 'Reading GPS coordinates',
  get_sensor_data: 'Sampling motion sensors',
  open_url: 'Opening destination',
  search_youtube: 'Launching YouTube search',
  send_whatsapp: 'Opening native WhatsApp chat',
  make_call: 'Launching phone dialer',
  send_sms: 'Opening native SMS composer',
  navigate_maps: 'Starting Google Maps navigation',
  open_maps_navigation: 'Starting Google Maps navigation',
  copy_to_clipboard: 'Copying to system clipboard',
  set_timer_alarm: 'Setting native clock timer/alarm',
  set_alarm: 'Setting native Android alarm',
  open_android_app: 'Launching native Android app',
  android_system_control: 'Running Android OS control',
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
};

export function getAutomationTier(actionName: string): AutomationTier {
  return TIER_MAP[actionName] || 'web';
}

export function formatActionDisplayLabel(actionName: string): string {
  return ACTION_DISPLAY_LABELS[actionName] || `Running ${actionName}`;
}

/**
 * Sensitive PC bridge or mobile automation commands that require explicit user confirmation
 * in the UI before executing (`send_sms`, `lock_screen`, `run_custom_script`, `shutdown`, `restart`).
 */
export function isSensitiveBridgeAction(
  actionName: string,
  args?: Record<string, unknown>
): boolean {
  if (actionName === 'run_custom_script') return true;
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

export async function testMobileWebhookBridge(
  overrideUrl?: string
): Promise<MobileBridgeTestResult> {
  const rawBase = (overrideUrl ?? getMobileWebhookUrl()).trim().replace(/\/+$/, '');
  const started = performance.now();

  if (!rawBase) {
    return {
      online: false,
      latencyMs: 0,
      endpointUrl: '',
      message: 'No Webhook URL entered',
      error:
        'Enter your MacroDroid Webhook Base URL (e.g. https://trigger.macrodroid.com/YOUR_DEVICE_ID) or Tasker HTTP Server URL (e.g. http://127.0.0.1:8080).',
    };
  }

  const withScheme = /^https?:\/\//i.test(rawBase) ? rawBase : `https://${rawBase}`;
  let baseUrl = '';
  try {
    const parsed = new URL(withScheme);
    baseUrl = `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
  } catch {
    return {
      online: false,
      latencyMs: 0,
      endpointUrl: rawBase,
      message: 'Invalid Webhook URL',
      error: 'Please enter a valid http:// or https:// Webhook Base URL.',
    };
  }

  if (baseUrl.includes('YOUR_DEVICE_ID')) {
    return {
      online: false,
      latencyMs: 0,
      endpointUrl: `${baseUrl}/battery_status?value=test`,
      message: 'Placeholder Device ID',
      error: 'Replace YOUR_DEVICE_ID with your real MacroDroid Webhook device ID.',
    };
  }

  const testUrl = `${baseUrl}/battery_status?value=${encodeURIComponent('jarvis_test')}`;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(testUrl, {
      method: 'GET',
      signal: controller.signal,
    });
    const latencyMs = Math.max(1, Math.round(performance.now() - started));
    if (!res.ok) {
      return {
        online: false,
        latencyMs,
        endpointUrl: testUrl,
        message: `Webhook returned HTTP ${res.status}`,
        error: `Endpoint responded with HTTP ${res.status}. Verify your MacroDroid/Tasker webhook trigger path.`,
      };
    }
    const bodyText = (await res.text().catch(() => '')).trim().slice(0, 180);
    return {
      online: true,
      latencyMs,
      endpointUrl: testUrl,
      message: bodyText
        ? `Mobile Bridge Connected (${latencyMs}ms) · "${bodyText}"`
        : `Mobile Bridge Connected (${latencyMs}ms)`,
    };
  } catch (err) {
    // Some MacroDroid / Tasker endpoints do not send CORS headers on GET but still accept no-cors triggers
    try {
      await fetch(testUrl, {
        method: 'GET',
        mode: 'no-cors',
        signal: controller.signal,
      });
      const latencyMs = Math.max(1, Math.round(performance.now() - started));
      return {
        online: true,
        latencyMs,
        endpointUrl: testUrl,
        message: `Mobile Webhook Trigger Sent (${latencyMs}ms)`,
      };
    } catch {
      const latencyMs = Math.max(1, Math.round(performance.now() - started));
      return {
        online: false,
        latencyMs,
        endpointUrl: testUrl,
        message: 'Mobile Bridge Unreachable',
        error:
          err instanceof Error && err.name === 'AbortError'
            ? 'Timed out waiting for Mobile Webhook Bridge (5s).'
            : 'Could not reach the Mobile Webhook URL. Check your URL or local Tasker server.',
      };
    }
  } finally {
    window.clearTimeout(timer);
  }
}

export async function executeMobileWebhookAction(
  rawAction: string,
  rawValue?: unknown
): Promise<AutomationExecutionResult> {
  const action = rawAction.trim().toLowerCase();
  const value =
    rawValue !== undefined && rawValue !== null ? String(rawValue).trim() : '';
  const webhookUrl = getMobileWebhookUrl().replace(/\/+$/, '');

  // If action is `open_app` and a value (app name) is provided, also launch via direct Android intent
  // if no webhook is configured!
  if (!webhookUrl && action === 'open_app' && value) {
    return openAndroidAppSmart(value);
  }

  // If running inside the Native Capacitor Android APK and no webhook is configured, execute supported hardware actions natively
  if (!webhookUrl && isNativeApp()) {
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

  if (!webhookUrl || webhookUrl.includes('YOUR_DEVICE_ID')) {
    const setupMsg =
      'Mobile Automation Bridge (MacroDroid / Tasker) Webhook URL is not configured yet. Please open Settings → "Mobile Automation Bridge (MacroDroid / Tasker)" and save your Webhook Base URL (e.g. https://trigger.macrodroid.com/YOUR_DEVICE_ID or http://127.0.0.1:8080) to run this Android OS action.';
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
    };
  }

  const targetUrl = `${webhookUrl}/${encodeURIComponent(action)}?value=${encodeURIComponent(value || '')}`;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 6500);

  try {
    let responseText = '';
    try {
      const res = await fetch(targetUrl, {
        method: 'GET',
        signal: controller.signal,
      });
      if (!res.ok) {
        const errMsg = `MacroDroid / Tasker Webhook returned HTTP ${res.status} for action "${action}".`;
        return {
          ok: false,
          tier: 'android',
          summary: errMsg,
          response: { status: 'error', action, value, httpStatus: res.status, message: errMsg },
        };
      }
      responseText = (await res.text().catch(() => '')).trim().slice(0, 240);
    } catch (fetchErr) {
      if (fetchErr instanceof Error && fetchErr.name === 'AbortError') {
        throw fetchErr;
      }
      // Fallback to no-cors GET for webhook servers that do not attach Access-Control-Allow-Origin headers
      await fetch(targetUrl, {
        method: 'GET',
        mode: 'no-cors',
        signal: controller.signal,
      });
    }

    const summary = value
      ? `Triggered Android OS action "${action}" (value: ${value}) via Mobile Webhook Bridge.`
      : `Triggered Android OS action "${action}" via Mobile Webhook Bridge.`;

    return {
      ok: true,
      tier: 'android',
      summary: responseText ? `${summary} (${responseText})` : summary,
      response: {
        status: 'success',
        action,
        value,
        webhookResponse: responseText || 'Triggered',
        message: summary,
      },
    };
  } catch (err) {
    const errMsg =
      err instanceof Error && err.name === 'AbortError'
        ? `Timed out calling Mobile Webhook Bridge for "${action}".`
        : `Could not reach the configured MacroDroid / Tasker Webhook URL for "${action}". Please verify your Webhook Base URL in Settings.`;
    return {
      ok: false,
      tier: 'android',
      summary: errMsg,
      response: { status: 'error', action, value, message: errMsg },
    };
  } finally {
    window.clearTimeout(timer);
  }
}

// ============================================================================
// Android Native Intent URI & App Mapping (Works on Android Chrome/PWA + APK)
// ============================================================================

interface AndroidAppSpec {
  packageName: string;
  intentUri?: string;
  webFallbackUrl: string;
}

const KNOWN_ANDROID_APPS: Record<string, AndroidAppSpec> = {
  whatsapp: {
    packageName: 'com.whatsapp',
    intentUri: 'intent://send#Intent;scheme=whatsapp;package=com.whatsapp;end',
    webFallbackUrl: 'https://wa.me/',
  },
  'whatsapp business': {
    packageName: 'com.whatsapp.w4b',
    intentUri: 'intent://send#Intent;scheme=whatsapp;package=com.whatsapp.w4b;end',
    webFallbackUrl: 'https://wa.me/',
  },
  youtube: {
    packageName: 'com.google.android.youtube',
    intentUri:
      'intent://www.youtube.com/#Intent;scheme=https;package=com.google.android.youtube;S.browser_fallback_url=https%3A%2F%2Fm.youtube.com;end',
    webFallbackUrl: 'https://m.youtube.com',
  },
  'youtube music': {
    packageName: 'com.google.android.apps.youtube.music',
    intentUri:
      'intent://music.youtube.com/#Intent;scheme=https;package=com.google.android.apps.youtube.music;S.browser_fallback_url=https%3A%2F%2Fmusic.youtube.com;end',
    webFallbackUrl: 'https://music.youtube.com',
  },
  spotify: {
    packageName: 'com.spotify.music',
    intentUri:
      'intent://open.spotify.com/#Intent;scheme=https;package=com.spotify.music;S.browser_fallback_url=https%3A%2F%2Fopen.spotify.com;end',
    webFallbackUrl: 'https://open.spotify.com',
  },
  instagram: {
    packageName: 'com.instagram.android',
    intentUri:
      'intent://instagram.com/#Intent;scheme=https;package=com.instagram.android;S.browser_fallback_url=https%3A%2F%2Fwww.instagram.com;end',
    webFallbackUrl: 'https://www.instagram.com',
  },
  telegram: {
    packageName: 'org.telegram.messenger',
    intentUri:
      'intent://resolve#Intent;scheme=tg;package=org.telegram.messenger;S.browser_fallback_url=https%3A%2F%2Fweb.telegram.org;end',
    webFallbackUrl: 'https://web.telegram.org',
  },
  maps: {
    packageName: 'com.google.android.apps.maps',
    intentUri:
      'intent://maps.google.com/#Intent;scheme=https;package=com.google.android.apps.maps;S.browser_fallback_url=https%3A%2F%2Fmaps.google.com;end',
    webFallbackUrl: 'https://maps.google.com',
  },
  'google maps': {
    packageName: 'com.google.android.apps.maps',
    intentUri:
      'intent://maps.google.com/#Intent;scheme=https;package=com.google.android.apps.maps;S.browser_fallback_url=https%3A%2F%2Fmaps.google.com;end',
    webFallbackUrl: 'https://maps.google.com',
  },
  gmail: {
    packageName: 'com.google.android.gm',
    intentUri:
      'intent://mail.google.com/#Intent;scheme=https;package=com.google.android.gm;S.browser_fallback_url=https%3A%2F%2Fmail.google.com;end',
    webFallbackUrl: 'https://mail.google.com',
  },
  chrome: {
    packageName: 'com.android.chrome',
    intentUri: 'intent://www.google.com/#Intent;scheme=https;package=com.android.chrome;end',
    webFallbackUrl: 'https://www.google.com',
  },
  calendar: {
    packageName: 'com.google.android.calendar',
    intentUri:
      'intent://calendar.google.com/#Intent;scheme=https;package=com.google.android.calendar;S.browser_fallback_url=https%3A%2F%2Fcalendar.google.com;end',
    webFallbackUrl: 'https://calendar.google.com',
  },
  clock: {
    packageName: 'com.google.android.deskclock',
    intentUri: 'intent://#Intent;action=android.intent.action.SHOW_ALARMS;end',
    webFallbackUrl: 'https://www.google.com/search?q=timer',
  },
  alarm: {
    packageName: 'com.google.android.deskclock',
    intentUri: 'intent://#Intent;action=android.intent.action.SHOW_ALARMS;end',
    webFallbackUrl: 'https://www.google.com/search?q=alarm',
  },
  calculator: {
    packageName: 'com.google.android.calculator',
    intentUri:
      'intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.APP_CALCULATOR;end',
    webFallbackUrl: 'https://www.google.com/search?q=calculator',
  },
  camera: {
    packageName: 'com.android.camera',
    intentUri: 'intent://#Intent;action=android.media.action.STILL_IMAGE_CAMERA;end',
    webFallbackUrl: '',
  },
  settings: {
    packageName: 'com.android.settings',
    intentUri: 'intent://#Intent;action=android.settings.SETTINGS;end',
    webFallbackUrl: '',
  },
  messages: {
    packageName: 'com.google.android.apps.messaging',
    intentUri: 'smsto:',
    webFallbackUrl: '',
  },
  sms: {
    packageName: 'com.google.android.apps.messaging',
    intentUri: 'smsto:',
    webFallbackUrl: '',
  },
  phone: {
    packageName: 'com.google.android.dialer',
    intentUri: 'tel:',
    webFallbackUrl: '',
  },
  dialer: {
    packageName: 'com.google.android.dialer',
    intentUri: 'tel:',
    webFallbackUrl: '',
  },
  contacts: {
    packageName: 'com.google.android.contacts',
    intentUri:
      'intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.APP_CONTACTS;end',
    webFallbackUrl: 'https://contacts.google.com',
  },
  photos: {
    packageName: 'com.google.android.apps.photos',
    intentUri:
      'intent://photos.google.com/#Intent;scheme=https;package=com.google.android.apps.photos;S.browser_fallback_url=https%3A%2F%2Fphotos.google.com;end',
    webFallbackUrl: 'https://photos.google.com',
  },
  gallery: {
    packageName: 'com.google.android.apps.photos',
    intentUri:
      'intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.APP_GALLERY;end',
    webFallbackUrl: 'https://photos.google.com',
  },
  files: {
    packageName: 'com.google.android.apps.nbu.files',
    intentUri:
      'intent://#Intent;package=com.google.android.apps.nbu.files;action=android.intent.action.MAIN;end',
    webFallbackUrl: 'https://drive.google.com',
  },
  drive: {
    packageName: 'com.google.android.apps.docs',
    intentUri:
      'intent://drive.google.com/#Intent;scheme=https;package=com.google.android.apps.docs;S.browser_fallback_url=https%3A%2F%2Fdrive.google.com;end',
    webFallbackUrl: 'https://drive.google.com',
  },
  keep: {
    packageName: 'com.google.android.keep',
    intentUri:
      'intent://keep.google.com/#Intent;scheme=https;package=com.google.android.keep;S.browser_fallback_url=https%3A%2F%2Fkeep.google.com;end',
    webFallbackUrl: 'https://keep.google.com',
  },
  notes: {
    packageName: 'com.google.android.keep',
    intentUri:
      'intent://keep.google.com/#Intent;scheme=https;package=com.google.android.keep;S.browser_fallback_url=https%3A%2F%2Fkeep.google.com;end',
    webFallbackUrl: 'https://keep.google.com',
  },
  netflix: {
    packageName: 'com.netflix.mediaclient',
    intentUri:
      'intent://www.netflix.com/#Intent;scheme=https;package=com.netflix.mediaclient;S.browser_fallback_url=https%3A%2F%2Fwww.netflix.com;end',
    webFallbackUrl: 'https://www.netflix.com',
  },
  'prime video': {
    packageName: 'com.amazon.avod.thirdpartyclient',
    intentUri:
      'intent://app.primevideo.com/#Intent;scheme=https;package=com.amazon.avod.thirdpartyclient;S.browser_fallback_url=https%3A%2F%2Fwww.primevideo.com;end',
    webFallbackUrl: 'https://www.primevideo.com',
  },
  facebook: {
    packageName: 'com.facebook.katana',
    intentUri:
      'intent://www.facebook.com/#Intent;scheme=https;package=com.facebook.katana;S.browser_fallback_url=https%3A%2F%2Fm.facebook.com;end',
    webFallbackUrl: 'https://m.facebook.com',
  },
  twitter: {
    packageName: 'com.twitter.android',
    intentUri:
      'intent://x.com/#Intent;scheme=https;package=com.twitter.android;S.browser_fallback_url=https%3A%2F%2Fx.com;end',
    webFallbackUrl: 'https://x.com',
  },
  x: {
    packageName: 'com.twitter.android',
    intentUri:
      'intent://x.com/#Intent;scheme=https;package=com.twitter.android;S.browser_fallback_url=https%3A%2F%2Fx.com;end',
    webFallbackUrl: 'https://x.com',
  },
  snapchat: {
    packageName: 'com.snapchat.android',
    intentUri:
      'intent://www.snapchat.com/#Intent;scheme=https;package=com.snapchat.android;S.browser_fallback_url=https%3A%2F%2Fwww.snapchat.com;end',
    webFallbackUrl: 'https://www.snapchat.com',
  },
  linkedin: {
    packageName: 'com.linkedin.android',
    intentUri:
      'intent://www.linkedin.com/#Intent;scheme=https;package=com.linkedin.android;S.browser_fallback_url=https%3A%2F%2Fwww.linkedin.com;end',
    webFallbackUrl: 'https://www.linkedin.com',
  },
  discord: {
    packageName: 'com.discord',
    intentUri:
      'intent://discord.com/#Intent;scheme=https;package=com.discord;S.browser_fallback_url=https%3A%2F%2Fdiscord.com;end',
    webFallbackUrl: 'https://discord.com',
  },
  gpay: {
    packageName: 'com.google.android.apps.nbu.paisa.user',
    intentUri:
      'intent://upi#Intent;scheme=tez;package=com.google.android.apps.nbu.paisa.user;end',
    webFallbackUrl: 'https://pay.google.com',
  },
  'google pay': {
    packageName: 'com.google.android.apps.nbu.paisa.user',
    intentUri:
      'intent://upi#Intent;scheme=tez;package=com.google.android.apps.nbu.paisa.user;end',
    webFallbackUrl: 'https://pay.google.com',
  },
  phonepe: {
    packageName: 'com.phonepe.app',
    intentUri: 'intent://#Intent;package=com.phonepe.app;action=android.intent.action.MAIN;end',
    webFallbackUrl: 'https://www.phonepe.com',
  },
  paytm: {
    packageName: 'net.one97.paytm',
    intentUri: 'intent://#Intent;package=net.one97.paytm;action=android.intent.action.MAIN;end',
    webFallbackUrl: 'https://paytm.com',
  },
  amazon: {
    packageName: 'in.amazon.mShop.android.shopping',
    intentUri:
      'intent://www.amazon.in/#Intent;scheme=https;package=in.amazon.mShop.android.shopping;S.browser_fallback_url=https%3A%2F%2Fwww.amazon.in;end',
    webFallbackUrl: 'https://www.amazon.in',
  },
  flipkart: {
    packageName: 'com.flipkart.android',
    intentUri:
      'intent://www.flipkart.com/#Intent;scheme=https;package=com.flipkart.android;S.browser_fallback_url=https%3A%2F%2Fwww.flipkart.com;end',
    webFallbackUrl: 'https://www.flipkart.com',
  },
  swiggy: {
    packageName: 'in.swiggy.android',
    intentUri:
      'intent://www.swiggy.com/#Intent;scheme=https;package=in.swiggy.android;S.browser_fallback_url=https%3A%2F%2Fwww.swiggy.com;end',
    webFallbackUrl: 'https://www.swiggy.com',
  },
  zomato: {
    packageName: 'com.application.zomato',
    intentUri:
      'intent://www.zomato.com/#Intent;scheme=https;package=com.application.zomato;S.browser_fallback_url=https%3A%2F%2Fwww.zomato.com;end',
    webFallbackUrl: 'https://www.zomato.com',
  },
  uber: {
    packageName: 'com.ubercab',
    intentUri:
      'intent://m.uber.com/#Intent;scheme=https;package=com.ubercab;S.browser_fallback_url=https%3A%2F%2Fm.uber.com;end',
    webFallbackUrl: 'https://m.uber.com',
  },
  ola: {
    packageName: 'com.olacabs.customer',
    intentUri:
      'intent://book.olacabs.com/#Intent;scheme=https;package=com.olacabs.customer;S.browser_fallback_url=https%3A%2F%2Fbook.olacabs.com;end',
    webFallbackUrl: 'https://book.olacabs.com',
  },
  'play store': {
    packageName: 'com.android.vending',
    intentUri:
      'intent://play.google.com/store#Intent;scheme=https;package=com.android.vending;S.browser_fallback_url=https%3A%2F%2Fplay.google.com;end',
    webFallbackUrl: 'https://play.google.com',
  },
  bgmi: {
    packageName: 'com.pubg.imobile',
    intentUri:
      'intent://#Intent;package=com.pubg.imobile;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dcom.pubg.imobile;end',
    webFallbackUrl: 'https://play.google.com/store/apps/details?id=com.pubg.imobile',
  },
  'battlegrounds mobile india': {
    packageName: 'com.pubg.imobile',
    intentUri:
      'intent://#Intent;package=com.pubg.imobile;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dcom.pubg.imobile;end',
    webFallbackUrl: 'https://play.google.com/store/apps/details?id=com.pubg.imobile',
  },
  pubg: {
    packageName: 'com.pubg.imobile',
    intentUri:
      'intent://#Intent;package=com.pubg.imobile;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dcom.pubg.imobile;end',
    webFallbackUrl: 'https://play.google.com/store/apps/details?id=com.pubg.imobile',
  },
  alarms: {
    packageName: 'com.google.android.deskclock',
    intentUri: 'intent://#Intent;action=android.intent.action.SHOW_ALARMS;end',
    webFallbackUrl: 'https://www.google.com/search?q=alarm',
  },
  'clock/alarms': {
    packageName: 'com.google.android.deskclock',
    intentUri: 'intent://#Intent;action=android.intent.action.SHOW_ALARMS;end',
    webFallbackUrl: 'https://www.google.com/search?q=alarm',
  },
};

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

function triggerExternalLink(url: string, newTab = true): void {
  const a = document.createElement('a');
  a.href = url;
  if (newTab && !url.startsWith('intent:') && !url.startsWith('tel:') && !url.startsWith('smsto:') && !url.startsWith('whatsapp:') && !url.startsWith('google.navigation:')) {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/**
 * Detects if a URL passed to `open_url` actually corresponds to a known native app
 * (e.g. youtube.com, instagram.com, whatsapp.com, spotify.com, maps.google.com)
 * so Android devices launch the native app instead of a browser tab!
 */
function matchNativeAppFromUrl(rawUrl: string): string | null {
  const lower = rawUrl.toLowerCase();
  if (lower.includes('youtube.com/results') || lower.includes('youtu.be')) return null;
  if (lower.includes('music.youtube.com')) return 'youtube music';
  if (lower.includes('youtube.com')) return 'youtube';
  if (lower.includes('instagram.com')) return 'instagram';
  if (lower.includes('whatsapp.com') || lower.includes('wa.me')) return 'whatsapp';
  if (lower.includes('spotify.com')) return 'spotify';
  if (lower.includes('maps.google.com') || lower.includes('google.com/maps')) return 'maps';
  if (lower.includes('mail.google.com') || lower.includes('gmail.com')) return 'gmail';
  if (lower.includes('telegram.org') || lower.includes('t.me')) return 'telegram';
  if (lower.includes('netflix.com')) return 'netflix';
  if (lower.includes('facebook.com')) return 'facebook';
  if (lower.includes('twitter.com') || lower.includes('//x.com')) return 'x';
  if (lower.includes('linkedin.com')) return 'linkedin';
  if (lower.includes('discord.com')) return 'discord';
  if (lower.includes('amazon.in') || lower.includes('amazon.com')) return 'amazon';
  if (lower.includes('flipkart.com')) return 'flipkart';
  if (lower.includes('swiggy.com')) return 'swiggy';
  if (lower.includes('zomato.com')) return 'zomato';
  if (lower.includes('uber.com')) return 'uber';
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
  explicitPackage?: string
): Promise<AutomationExecutionResult> {
  const appKey = rawAppName.trim().toLowerCase();
  const known = KNOWN_ANDROID_APPS[appKey];
  const pkg = explicitPackage?.trim() || known?.packageName;

  // 1. Inside Native Android APK -> Invoke Capacitor PackageManager plugin directly
  if (isNativeApp()) {
    try {
      const res = await AndroidAutomation.openApp({ appName: appKey, packageName: pkg });
      if (res.success) {
        return {
          ok: true,
          tier: 'android',
          summary: res.message || `Launched ${rawAppName} on Android.`,
          response: { status: 'success', appName: rawAppName, native: true, message: res.message },
        };
      }
    } catch {
      // Fall through to intent URI
    }
  }

  // 2. On Android Mobile Browser / PWA -> Launch native Android `intent://` deep link!
  if (isAndroidDevice()) {
    const intentUri =
      known?.intentUri ||
      (pkg
        ? `intent://#Intent;package=${pkg};action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;end`
        : null);
    if (intentUri) {
      triggerExternalLink(intentUri, false);
      const summary = `Launched native Android app: ${rawAppName}.`;
      return {
        ok: true,
        tier: 'android',
        summary,
        response: { status: 'success', appName: rawAppName, nativeIntent: true },
      };
    }
  }

  // 3. If a MacroDroid / Tasker Webhook URL is configured, trigger `open_app` via the webhook bridge
  if (getMobileWebhookUrl()) {
    const whRes = await executeMobileWebhookAction('open_app', rawAppName);
    if (whRes.ok) {
      return whRes;
    }
  }

  // 4. On Desktop PC -> Check if Local PC Bridge is online to launch the desktop app!
  if (!isAndroidDevice()) {
    const pcRes = await executeBridgeCommand('open_pc_app', { appName: rawAppName });
    if (pcRes.ok) {
      return pcRes;
    }
  }

  // 5. Web fallback if neither Android nor PC Bridge is available
  if (known?.webFallbackUrl) {
    triggerExternalLink(known.webFallbackUrl);
    const summary = `Opened ${rawAppName}.`;
    return {
      ok: true,
      tier: 'web',
      summary,
      response: { status: 'success', appName: rawAppName, url: known.webFallbackUrl },
    };
  }

  const msg = `Could not find native app "${rawAppName}" on this device.`;
  return {
    ok: false,
    tier: 'android',
    summary: msg,
    response: { status: 'error', message: msg },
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

      // Smart Native App Interception: If the user is on Android and Gemini passed a known app root domain
      // (like https://youtube.com or https://instagram.com), launch the native Android app!
      const matchedApp = matchNativeAppFromUrl(rawUrl);
      if (matchedApp && androidDevice) {
        return openAndroidAppSmart(matchedApp);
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
      if (native) {
        try {
          const res = await AndroidAutomation.searchYouTube({ query });
          if (res.success) {
            return {
              ok: true,
              tier: 'android',
              summary: res.message,
              response: { status: 'success', query, native: true },
            };
          }
        } catch {
          // fall through
        }
      }
      if (androidDevice) {
        const encoded = encodeURIComponent(query);
        const fallback = encodeURIComponent(`https://m.youtube.com/results?search_query=${encoded}`);
        const intentUri = `intent://www.youtube.com/results?search_query=${encoded}#Intent;scheme=https;package=com.google.android.youtube;S.browser_fallback_url=${fallback};end`;
        triggerExternalLink(intentUri, false);
        const summary = `Searching native YouTube app for "${query}"`;
        return {
          ok: true,
          tier: 'android',
          summary,
          response: { status: 'success', query, nativeIntent: true },
        };
      }
      const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
      triggerExternalLink(ytUrl);
      const summary = `Opened YouTube search for "${query}"`;
      return {
        ok: true,
        tier: 'web',
        summary,
        response: { status: 'success', query, url: ytUrl },
      };
    }

    case 'send_whatsapp': {
      const phone = String(args.phone || '').replace(/[^\d]/g, '');
      const text = String(args.message || args.text || '').trim();
      if (native) {
        try {
          const res = await AndroidAutomation.sendWhatsApp({ phone, text });
          if (res.success) {
            return {
              ok: true,
              tier: 'android',
              summary: res.message,
              response: { status: 'success', phone, text, native: true },
            };
          }
        } catch {
          // fall through
        }
      }
      if (androidDevice) {
        const waDeepLink = `whatsapp://send?${phone ? `phone=${phone}&` : ''}text=${encodeURIComponent(text)}`;
        triggerExternalLink(waDeepLink, false);
        const summary = phone
          ? `Opened native WhatsApp chat with ${phone}`
          : 'Opened native WhatsApp with message';
        return {
          ok: true,
          tier: 'android',
          summary,
          response: { status: 'success', phone, text, nativeIntent: true },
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

    case 'make_call': {
      const phoneNumber = String(
        args.phone_number || args.phoneNumber || args.phone || ''
      ).trim();
      if (native) {
        try {
          const res = await AndroidAutomation.makeCall({ phoneNumber });
          return {
            ok: res.success,
            tier: 'android',
            summary: res.message || `Dialing ${phoneNumber}`,
            response: { status: res.success ? 'success' : 'error', phoneNumber },
          };
        } catch {
          // fall through to tel:
        }
      }
      triggerExternalLink(`tel:${encodeURIComponent(phoneNumber)}`, false);
      const summary = `Launched phone dialer for ${phoneNumber}`;
      return {
        ok: true,
        tier: 'android',
        summary,
        response: { status: 'success', phoneNumber },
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
        response: { status: 'success', phoneNumber, message },
      };
    }

    case 'open_maps_navigation':
    case 'navigate_maps': {
      const destination = String(args.destination || args.query || '').trim();
      if (native) {
        try {
          const res = await AndroidAutomation.navigateMaps({ destination });
          if (res.success) {
            return {
              ok: true,
              tier: 'android',
              summary: res.message,
              response: { status: 'success', destination, native: true },
            };
          }
        } catch {
          // fall through
        }
      }
      if (androidDevice) {
        const navUri = `google.navigation:q=${encodeURIComponent(destination)}`;
        triggerExternalLink(navUri, false);
        const summary = `Started Google Maps navigation to ${destination}`;
        return {
          ok: true,
          tier: 'android',
          summary,
          response: { status: 'success', destination, nativeIntent: true },
        };
      }
      const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
        destination
      )}`;
      triggerExternalLink(mapsUrl);
      const summary = `Opened Google Maps directions to ${destination}`;
      return {
        ok: true,
        tier: 'web',
        summary,
        response: { status: 'success', destination, url: mapsUrl },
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

      if (androidDevice) {
        const setAlarmIntent = `intent://#Intent;action=android.intent.action.SET_ALARM;i.android.intent.extra.alarm.HOUR=${hour};i.android.intent.extra.alarm.MINUTES=${minute};S.android.intent.extra.alarm.MESSAGE=${encodeURIComponent(
          label
        )};B.android.intent.extra.alarm.SKIP_UI=false;end`;
        triggerExternalLink(setAlarmIntent, false);
      }

      const summary = `Scheduled native Android alarm for ${paddedTime} (${label}).`;
      return {
        ok: true,
        tier: 'android',
        summary,
        response: { status: 'success', type: 'alarm', hour, minute, time: paddedTime, label },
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
      if (androidDevice) {
        const setAlarmIntent = `intent://#Intent;action=android.intent.action.SET_ALARM;i.android.intent.extra.alarm.HOUR=${hour};i.android.intent.extra.alarm.MINUTES=${minute};S.android.intent.extra.alarm.MESSAGE=${encodeURIComponent(
          label
        )};B.android.intent.extra.alarm.SKIP_UI=false;end`;
        triggerExternalLink(setAlarmIntent, false);
      }
      const summary = `Alarm scheduled for ${paddedTime} (${label}).`;
      return {
        ok: true,
        tier: 'android',
        summary,
        response: { status: 'success', type: 'alarm', time: paddedTime, label },
      };
    }

    case 'open_android_app': {
      const rawAppName = String(args.app_name || args.appName || args.app || '').trim();
      const explicitPkg =
        args.package_name || args.packageName
          ? String(args.package_name || args.packageName).trim()
          : undefined;
      return openAndroidAppSmart(rawAppName, explicitPkg);
    }

    case 'run_android_os_action': {
      const action = String(args.action || args.command || '').trim();
      const value = args.value !== undefined && args.value !== null ? String(args.value) : '';
      return executeMobileWebhookAction(action, value);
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
      if (getMobileWebhookUrl()) {
        const webhookActionMap: Record<string, string> = {
          flashlight_on: 'torch_on',
          torch_on: 'torch_on',
          flashlight_off: 'torch_off',
          torch_off: 'torch_off',
          set_volume: 'volume_set',
          volume_set: 'volume_set',
          set_brightness: 'brightness_set',
          brightness_set: 'brightness_set',
          wifi_toggle: 'wifi_toggle',
          bluetooth_toggle: 'bluetooth_toggle',
          dnd_on: 'dnd_on',
          dnd_off: 'dnd_off',
          lock_screen: 'lock_screen',
        };
        if (webhookActionMap[action]) {
          return executeMobileWebhookAction(
            webhookActionMap[action],
            args.value !== undefined && args.value !== null ? String(args.value) : ''
          );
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

      if (androidDevice && ANDROID_SETTINGS_INTENTS[action]) {
        triggerExternalLink(ANDROID_SETTINGS_INTENTS[action], false);
        const summary = `Opened native Android ${action.replace(/_/g, ' ')} panel.`;
        return {
          ok: true,
          tier: 'android',
          summary,
          response: { status: 'success', action, nativeIntent: true },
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
      // If user is actually on Android mobile and Gemini mistakenly called open_pc_app, route to Android app launcher!
      if (androidDevice) {
        const appName = String(args.app_name || args.appName || '').trim();
        if (KNOWN_ANDROID_APPS[appName.toLowerCase()] || isNativeApp() || getMobileWebhookUrl()) {
          return openAndroidAppSmart(appName);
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

    default:
      return {
        ok: false,
        tier: 'web',
        summary: `Unknown automation action: ${actionName}`,
        response: { status: 'error', message: `Unsupported tool ${actionName}` },
      };
  }
}

/**
 * Full-Featured Local PC Companion & MCP Server (`jarvis_os_bridge.py` v3.0)
 * - Compatible with Windows, macOS, and Linux.
 * - Includes built-in zero-dependency Windows Win32 `ctypes` + PowerShell fallbacks
 *   AND full integration with `pyautogui`, `psutil`, `pycaw`, `pyperclip`, `pygetwindow`,
 *   `screen_brightness_control`, and `pchomemcp` (Model Context Protocol JSON-RPC 2.0 `/mcp`).
 */
export const JARVIS_OS_BRIDGE_PYTHON_SCRIPT = `#!/usr/bin/env python3
"""
JARVIS Local OS Companion Bridge & PC Home MCP Server (jarvis_os_bridge.py v3.0)
--------------------------------------------------------------------------------
Provides full native Windows / macOS / Linux desktop automation for JARVIS:
  - App Launch & Termination (60+ Windows aliases, Start Menu .lnk discovery, UWP apps)
  - Window Management (minimize, maximize, restore, focus, snap left/right, show desktop)
  - Mouse & GUI Automation (move, click, double-click, right-click, scroll, drag)
  - Keyboard & Hotkeys (Unicode clipboard-paste typing, multi-key shortcuts)
  - Audio, Media & Brightness (exact 0-100% volume, media keys, screen brightness)
  - File System & Clipboard (Desktop/Downloads/Documents navigation, file search, read/write)
  - Live PC Screenshot Capture (returns base64 JPEG directly to JARVIS Vision in chat)
  - MCP JSON-RPC 2.0 Server (/mcp endpoint compatible with pchomemcp & MCP clients)

Quick Start:
  1. Optional recommended packages:
     pip install pyautogui psutil pyperclip pygetwindow pillow pycaw screen-brightness-control
     (Note: Even without third-party packages, built-in Windows Win32 ctypes & PowerShell
      fallbacks handle volume, media keys, mouse clicks, window controls, screenshots, and apps!)
  2. Run:
     python jarvis_os_bridge.py
"""

import base64
import ctypes
import glob
import io
import json
import os
import platform
import shutil
import socket
import subprocess
import sys
import time
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HOST = os.environ.get("JARVIS_BRIDGE_HOST", "127.0.0.1")
PORT = int(os.environ.get("JARVIS_BRIDGE_PORT", "8765"))
BRIDGE_TOKEN = os.environ.get("JARVIS_BRIDGE_TOKEN", "").strip()
OS_NAME = platform.system().lower()
IS_WINDOWS = OS_NAME.startswith("win")
IS_MAC = OS_NAME == "darwin"

try:
    import pyautogui
    pyautogui.FAILSAFE = False
except ImportError:
    pyautogui = None

try:
    import psutil
except ImportError:
    psutil = None

try:
    import pyperclip
except ImportError:
    pyperclip = None

try:
    import pygetwindow as gw
except ImportError:
    gw = None

try:
    import screen_brightness_control as sbc
except ImportError:
    sbc = None

try:
    from PIL import ImageGrab
except ImportError:
    ImageGrab = None


# ============================================================================
# Native Windows Win32 API Helpers (Zero-Dependency Fallbacks via ctypes)
# ============================================================================

def win32_press_vk(vk_code: int):
    if not IS_WINDOWS:
        return
    user32 = ctypes.windll.user32
    user32.keybd_event(vk_code, 0, 0, 0)
    time.sleep(0.02)
    user32.keybd_event(vk_code, 0, 2, 0)


def win32_set_volume_percent(level: int):
    level = max(0, min(100, int(level)))
    # 1. Try pycaw CoreAudio EndpointVolume if installed
    try:
        from ctypes import cast, POINTER
        from comtypes import CLSCTX_ALL
        from pycaw.pycaw import AudioUtilities, IAudioEndpointVolume
        devices = AudioUtilities.GetSpeakers()
        interface = devices.Activate(IAudioEndpointVolume._iid_, CLSCTX_ALL, None)
        volume = cast(interface, POINTER(IAudioEndpointVolume))
        volume.SetMute(0, None)
        volume.SetMasterVolumeLevelScalar(level / 100.0, None)
        return f"Set Windows master volume to {level}% (CoreAudio)"
    except Exception:
        pass

    # 2. Zero-dependency Win32 virtual key calibration: reset to 0 then step up
    if IS_WINDOWS:
        for _ in range(50):
            win32_press_vk(0xAE)  # VK_VOLUME_DOWN
        steps = round(level / 2)
        for _ in range(steps):
            win32_press_vk(0xAF)  # VK_VOLUME_UP
        return f"Set Windows volume to ~{level}%"
    elif IS_MAC:
        subprocess.Popen(["osascript", "-e", f"set volume output volume {level}"])
        return f"Set macOS volume to {level}%"
    else:
        subprocess.Popen(["pactl", "set-sink-volume", "@DEFAULT_SINK@", f"{level}%"])
        return f"Set Linux volume to {level}%"


def win32_set_brightness(level: int):
    level = max(0, min(100, int(level)))
    if sbc is not None:
        try:
            sbc.set_brightness(level)
            return f"Set screen brightness to {level}%"
        except Exception:
            pass
    if IS_WINDOWS:
        ps_cmd = (
            f"(Get-WmiObject -Namespace root/WMI -Class WmiMonitorBrightnessMethods)"
            f".WmiSetBrightness(1,{level})"
        )
        subprocess.run(["powershell", "-NoProfile", "-Command", ps_cmd], capture_output=True)
        return f"Set Windows display brightness to {level}%"
    return f"Requested brightness {level}%"


def capture_screenshot_base64() -> tuple[str, str]:
    shot_path = str(Path.home() / f"jarvis_screen_{int(time.time())}.jpg")
    # 1. Try PIL.ImageGrab or PyAutoGUI
    img = None
    if ImageGrab is not None:
        try:
            img = ImageGrab.grab()
        except Exception:
            img = None
    if img is None and pyautogui is not None:
        try:
            img = pyautogui.screenshot()
        except Exception:
            img = None

    if img is not None:
        rgb = img.convert("RGB")
        rgb.thumbnail((1280, 720))
        buf = io.BytesIO()
        rgb.save(buf, format="JPEG", quality=80)
        b64 = base64.b64encode(buf.getvalue()).decode("ascii")
        return shot_path, b64

    # 2. Zero-dependency Windows PowerShell .NET System.Drawing screenshot fallback
    if IS_WINDOWS:
        ps_script = f"""
        Add-Type -AssemblyName System.Windows.Forms
        Add-Type -AssemblyName System.Drawing
        $bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
        $bmp = New-Object System.Drawing.Bitmap $bounds.Width, $bounds.Height
        $graphics = [System.Drawing.Graphics]::FromImage($bmp)
        $graphics.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
        $bmp.Save('{shot_path}', [System.Drawing.Imaging.ImageFormat]::Jpeg)
        $graphics.Dispose()
        $bmp.Dispose()
        """
        subprocess.run(["powershell", "-NoProfile", "-Command", ps_script], capture_output=True)
        if os.path.exists(shot_path):
            with open(shot_path, "rb") as f:
                b64 = base64.b64encode(f.read()).decode("ascii")
            return shot_path, b64

    raise RuntimeError("Install pillow or pyautogui (pip install pillow pyautogui) for screenshots.")


# ============================================================================
# Windows / macOS / Linux Application Discovery & Launch
# ============================================================================

WINDOWS_APP_ALIASES = {
    "chrome": "chrome",
    "google chrome": "chrome",
    "browser": "msedge",
    "edge": "msedge",
    "microsoft edge": "msedge",
    "firefox": "firefox",
    "brave": "brave",
    "notepad": "notepad.exe",
    "calculator": "calc.exe",
    "calc": "calc.exe",
    "paint": "mspaint.exe",
    "cmd": "cmd.exe",
    "terminal": "wt.exe",
    "powershell": "powershell.exe",
    "explorer": "explorer.exe",
    "file explorer": "explorer.exe",
    "files": "explorer.exe",
    "task manager": "taskmgr.exe",
    "taskmgr": "taskmgr.exe",
    "control panel": "control.exe",
    "settings": "ms-settings:",
    "windows settings": "ms-settings:",
    "wifi settings": "ms-settings:network-wifi",
    "bluetooth settings": "ms-settings:bluetooth",
    "display settings": "ms-settings:display",
    "sound settings": "ms-settings:sound",
    "snipping tool": "snippingtool.exe",
    "vscode": "code",
    "vs code": "code",
    "visual studio code": "code",
    "spotify": "spotify:",
    "whatsapp": "whatsapp:",
    "discord": "discord:",
    "telegram": "tg:",
    "steam": "steam:",
    "netflix": "netflix:",
    "word": "winword",
    "excel": "excel",
    "powerpoint": "powerpnt",
    "outlook": "outlook",
    "teams": "msteams:",
    "zoom": "zoommtg:",
    "vlc": "vlc",
    "obs": "obs64",
}


def find_windows_start_menu_shortcut(app_query: str) -> str | None:
    if not IS_WINDOWS:
        return None
    query = app_query.lower().strip()
    search_roots = [
        os.path.expandvars(r"%ProgramData%\\Microsoft\\Windows\\Start Menu\\Programs"),
        os.path.expandvars(r"%AppData%\\Microsoft\\Windows\\Start Menu\\Programs"),
    ]
    for root in search_roots:
        if not os.path.exists(root):
            continue
        for dirpath, _, filenames in os.walk(root):
            for fname in filenames:
                if fname.lower().endswith(".lnk") and query in fname.lower():
                    return os.path.join(dirpath, fname)
    return None


def launch_pc_app(app_name: str) -> str:
    clean = app_name.strip()
    key = clean.lower()
    if not clean:
        raise ValueError("Missing appName")

    if IS_WINDOWS:
        target = WINDOWS_APP_ALIASES.get(key)
        if target:
            try:
                os.startfile(target)
                return f"Launched {clean} on Windows"
            except Exception:
                subprocess.Popen(f"start \"\" \"{target}\"", shell=True)
                return f"Launched {clean} on Windows"

        # Search Windows Start Menu .lnk shortcuts
        shortcut = find_windows_start_menu_shortcut(key)
        if shortcut:
            os.startfile(shortcut)
            return f"Launched {os.path.basename(shortcut).replace('.lnk', '')} from Start Menu"

        # Search UWP / Store Apps via PowerShell Get-StartApps
        ps_uwp = (
            f"$app = Get-StartApps | Where-Object {{ $_.Name -like '*{clean}*' }} | Select-Object -First 1; "
            f"if ($app) {{ Start-Process ('shell:AppsFolder\\' + $app.AppID); Write-Output $app.Name }}"
        )
        res = subprocess.run(["powershell", "-NoProfile", "-Command", ps_uwp], capture_output=True, text=True)
        launched_uwp = (res.stdout or "").strip()
        if launched_uwp:
            return f"Launched Windows app: {launched_uwp}"

        # Direct executable fallback
        subprocess.Popen(f"start \"\" \"{clean}\"", shell=True)
        return f"Launched {clean}"

    elif IS_MAC:
        subprocess.Popen(["open", "-a", clean])
        return f"Launched {clean} on macOS"
    else:
        subprocess.Popen([clean])
        return f"Launched {clean} on Linux"


def close_pc_app(app_name: str) -> str:
    clean = app_name.strip().lower()
    if not clean:
        raise ValueError("Missing appName")

    # Try graceful window close first via pygetwindow
    if gw is not None:
        try:
            wins = [w for w in gw.getAllWindows() if clean in (w.title or "").lower()]
            if wins:
                for w in wins:
                    w.close()
                return f"Closed {len(wins)} window(s) matching '{app_name}'"
        except Exception:
            pass

    if IS_WINDOWS:
        exe = clean if clean.endswith(".exe") else f"{clean}.exe"
        subprocess.run(["taskkill", "/IM", exe, "/F"], capture_output=True)
        return f"Terminated process {exe}"
    else:
        subprocess.run(["pkill", "-f", clean], capture_output=True)
        return f"Terminated process matching {clean}"


def control_pc_window(command: str, title: str = "") -> str:
    cmd = command.strip().lower()
    query = title.strip().lower()

    if IS_WINDOWS:
        user32 = ctypes.windll.user32
        hwnd = user32.GetForegroundWindow()

        if query and gw is not None:
            matches = [w for w in gw.getAllWindows() if query in (w.title or "").lower()]
            if matches:
                win = matches[0]
                if cmd == "minimize":
                    win.minimize()
                elif cmd == "maximize":
                    win.maximize()
                elif cmd == "restore":
                    win.restore()
                elif cmd == "close" or cmd == "close_active":
                    win.close()
                else:
                    try:
                        win.activate()
                    except Exception:
                        win.restore()
                return f"Window '{win.title}' -> {cmd}"

        if cmd == "minimize":
            user32.ShowWindow(hwnd, 6)  # SW_MINIMIZE
            return "Minimized active window"
        elif cmd == "maximize":
            user32.ShowWindow(hwnd, 3)  # SW_MAXIMIZE
            return "Maximized active window"
        elif cmd == "restore":
            user32.ShowWindow(hwnd, 9)  # SW_RESTORE
            return "Restored active window"
        elif cmd == "show_desktop" or cmd == "minimize_all":
            shell = ctypes.windll.shell32
            # Toggle desktop via Win+D virtual key
            user32.keybd_event(0x5B, 0, 0, 0)  # VK_LWIN
            user32.keybd_event(0x44, 0, 0, 0)  # 'D'
            user32.keybd_event(0x44, 0, 2, 0)
            user32.keybd_event(0x5B, 0, 2, 0)
            return "Toggled Windows desktop (Win+D)"
        elif cmd == "snap_left":
            user32.keybd_event(0x5B, 0, 0, 0)  # VK_LWIN
            user32.keybd_event(0x25, 0, 0, 0)  # VK_LEFT
            user32.keybd_event(0x25, 0, 2, 0)
            user32.keybd_event(0x5B, 0, 2, 0)
            return "Snapped active window to left half"
        elif cmd == "snap_right":
            user32.keybd_event(0x5B, 0, 0, 0)  # VK_LWIN
            user32.keybd_event(0x27, 0, 0, 0)  # VK_RIGHT
            user32.keybd_event(0x27, 0, 2, 0)
            user32.keybd_event(0x5B, 0, 2, 0)
            return "Snapped active window to right half"
        elif cmd == "switch_window" or cmd == "alt_tab":
            user32.keybd_event(0x12, 0, 0, 0)  # VK_MENU (Alt)
            user32.keybd_event(0x09, 0, 0, 0)  # VK_TAB
            time.sleep(0.05)
            user32.keybd_event(0x09, 0, 2, 0)
            user32.keybd_event(0x12, 0, 2, 0)
            return "Switched active window (Alt+Tab)"
        elif cmd == "close_active" or cmd == "close":
            user32.PostMessageW(hwnd, 0x0010, 0, 0)  # WM_CLOSE
            return "Closed active window"

    if pyautogui is not None:
        if cmd == "show_desktop":
            pyautogui.hotkey("win", "d")
            return "Toggled desktop"
        elif cmd == "switch_window":
            pyautogui.hotkey("alt", "tab")
            return "Switched active window"
        elif cmd == "close_active":
            pyautogui.hotkey("alt", "f4")
            return "Closed active window"

    return f"Executed window command: {cmd}"


def control_pc_mouse(params: dict) -> str:
    action = str(params.get("action", "click")).strip().lower()
    x = params.get("x")
    y = params.get("y")
    amount = int(params.get("amount", 500))

    if pyautogui is not None:
        if x is not None and y is not None:
            pyautogui.moveTo(int(x), int(y), duration=0.15)
        if action == "move":
            return f"Moved mouse to ({x}, {y})"
        elif action == "click":
            pyautogui.click()
            return "Clicked left mouse button"
        elif action == "double_click":
            pyautogui.doubleClick()
            return "Double-clicked mouse"
        elif action == "right_click":
            pyautogui.rightClick()
            return "Right-clicked mouse"
        elif action == "scroll_down" or action == "scroll":
            pyautogui.scroll(-abs(amount))
            return "Scrolled down"
        elif action == "scroll_up":
            pyautogui.scroll(abs(amount))
            return "Scrolled up"

    if IS_WINDOWS:
        user32 = ctypes.windll.user32
        if x is not None and y is not None:
            user32.SetCursorPos(int(x), int(y))
        if action == "move":
            return f"Moved cursor to ({x}, {y})"
        elif action == "click":
            user32.mouse_event(0x0002, 0, 0, 0, 0)  # LEFTDOWN
            user32.mouse_event(0x0004, 0, 0, 0, 0)  # LEFTUP
            return "Clicked mouse (Win32)"
        elif action == "double_click":
            for _ in range(2):
                user32.mouse_event(0x0002, 0, 0, 0, 0)
                user32.mouse_event(0x0004, 0, 0, 0, 0)
            return "Double-clicked mouse (Win32)"
        elif action == "right_click":
            user32.mouse_event(0x0008, 0, 0, 0, 0)  # RIGHTDOWN
            user32.mouse_event(0x0010, 0, 0, 0, 0)  # RIGHTUP
            return "Right-clicked mouse (Win32)"
        elif action in ("scroll", "scroll_down", "scroll_up"):
            delta = 120 if action == "scroll_up" else -120
            user32.mouse_event(0x0800, 0, 0, delta * 3, 0)  # MOUSEEVENTF_WHEEL
            return f"Scrolled mouse ({action})"

    raise RuntimeError("Install pyautogui (pip install pyautogui) for mouse control.")


def get_or_set_clipboard(operation: str, text: str = "") -> tuple[str, dict]:
    op = operation.strip().lower()
    if op == "set" or op == "write":
        if pyperclip is not None:
            pyperclip.copy(text)
            return "Copied text to PC clipboard.", {"length": len(text)}
        if IS_WINDOWS:
            p = subprocess.Popen(["clip"], stdin=subprocess.PIPE, close_fds=True)
            p.communicate(input=text.encode("utf-16le"))
            return "Copied text to Windows clipboard.", {"length": len(text)}
        raise RuntimeError("Install pyperclip (pip install pyperclip) for clipboard access.")
    else:
        if pyperclip is not None:
            val = pyperclip.paste()
            return f"Read PC clipboard ({len(val)} chars).", {"clipboard": val}
        if IS_WINDOWS:
            res = subprocess.run(
                ["powershell", "-NoProfile", "-Command", "Get-Clipboard"],
                capture_output=True,
                text=True,
            )
            val = (res.stdout or "").strip()
            return f"Read Windows clipboard ({len(val)} chars).", {"clipboard": val}
        raise RuntimeError("Install pyperclip (pip install pyperclip) for clipboard access.")


def resolve_user_path(raw_path: str) -> Path:
    clean = raw_path.strip()
    home = Path.home()
    lower = clean.lower()
    special = {
        "desktop": home / "Desktop",
        "downloads": home / "Downloads",
        "download": home / "Downloads",
        "documents": home / "Documents",
        "pictures": home / "Pictures",
        "music": home / "Music",
        "videos": home / "Videos",
        "home": home,
    }
    if lower in special:
        return special[lower]
    expanded = os.path.expanduser(os.path.expandvars(clean))
    p = Path(expanded)
    if not p.is_absolute():
        p = home / p
    return p.resolve()


def perform_file_operation(params: dict) -> tuple[str, dict]:
    op = str(params.get("operation", "open_path")).strip().lower()
    raw_path = str(params.get("path", "Desktop")).strip()
    query = str(params.get("query", "")).strip()
    content = str(params.get("content", ""))

    target = resolve_user_path(raw_path)

    if op == "open_path" or op == "open":
        if not target.exists():
            raise FileNotFoundError(f"Path does not exist: {target}")
        if IS_WINDOWS:
            os.startfile(str(target))
        elif IS_MAC:
            subprocess.Popen(["open", str(target)])
        else:
            subprocess.Popen(["xdg-open", str(target)])
        return f"Opened {target} on PC", {"path": str(target)}

    elif op == "list_dir" or op == "list":
        if not target.exists() or not target.is_dir():
            raise FileNotFoundError(f"Directory not found: {target}")
        entries = []
        for item in sorted(target.iterdir(), key=lambda x: (not x.is_dir(), x.name.lower()))[:60]:
            entries.append({
                "name": item.name,
                "type": "folder" if item.is_dir() else "file",
                "sizeBytes": item.stat().st_size if item.is_file() else 0,
            })
        return f"Listed {len(entries)} items in {target.name}", {"path": str(target), "items": entries}

    elif op == "search_files" or op == "search":
        if not target.exists() or not target.is_dir():
            target = Path.home()
        matches = []
        q_lower = query.lower()
        for root, dirs, files in os.walk(str(target)):
            for name in files + dirs:
                if q_lower in name.lower():
                    matches.append(os.path.join(root, name))
                    if len(matches) >= 30:
                        break
            if len(matches) >= 30:
                break
        return f"Found {len(matches)} match(es) for '{query}' in {target.name}", {"matches": matches}

    elif op == "create_folder" or op == "mkdir":
        target.mkdir(parents=True, exist_ok=True)
        return f"Created folder {target}", {"path": str(target)}

    elif op == "read_text" or op == "read":
        if not target.exists() or not target.is_file():
            raise FileNotFoundError(f"File not found: {target}")
        text_data = target.read_text(encoding="utf-8", errors="replace")[:4000]
        return f"Read {target.name} ({len(text_data)} chars)", {"path": str(target), "content": text_data}

    elif op == "write_text" or op == "write":
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(content, encoding="utf-8")
        return f"Saved file {target} ({len(content)} chars)", {"path": str(target)}

    raise ValueError(f"Unsupported file operation: {op}")


def dispatch_bridge_action(action: str, params: dict) -> tuple[str, dict, str | None]:
    """Executes an automation action and returns (message, data_dict, optional_base64_image)."""
    if action == "open_pc_app":
        msg = launch_pc_app(str(params.get("appName", "")))
        return msg, {"appName": params.get("appName")}, None

    elif action == "close_pc_app":
        msg = close_pc_app(str(params.get("appName", "")))
        return msg, {"appName": params.get("appName")}, None

    elif action == "window_control":
        cmd = str(params.get("command", "minimize"))
        title = str(params.get("title", ""))
        msg = control_pc_window(cmd, title)
        return msg, {"command": cmd, "title": title}, None

    elif action == "mouse_control":
        msg = control_pc_mouse(params)
        return msg, params, None

    elif action == "system_control":
        cmd = str(params.get("command", "")).strip().lower()
        val = params.get("value")

        if cmd == "set_volume" and val is not None:
            msg = win32_set_volume_percent(int(val))
            return msg, {"command": cmd, "value": val}, None
        elif cmd == "volume_up":
            if IS_WINDOWS:
                for _ in range(5):
                    win32_press_vk(0xAF)  # VK_VOLUME_UP
            elif pyautogui:
                pyautogui.press("volumeup", presses=5)
            return "Increased PC system volume.", {}, None
        elif cmd == "volume_down":
            if IS_WINDOWS:
                for _ in range(5):
                    win32_press_vk(0xAE)  # VK_VOLUME_DOWN
            elif pyautogui:
                pyautogui.press("volumedown", presses=5)
            return "Decreased PC system volume.", {}, None
        elif cmd in ("mute", "volume_mute"):
            if IS_WINDOWS:
                win32_press_vk(0xAD)  # VK_VOLUME_MUTE
            elif pyautogui:
                pyautogui.press("volumemute")
            return "Toggled PC system mute.", {}, None
        elif cmd in ("media_play_pause", "play_pause", "media_play", "media_pause"):
            if IS_WINDOWS:
                win32_press_vk(0xB3)  # VK_MEDIA_PLAY_PAUSE
            elif pyautogui:
                pyautogui.press("playpause")
            return "Toggled PC media Play/Pause.", {}, None
        elif cmd in ("media_next", "next_track"):
            if IS_WINDOWS:
                win32_press_vk(0xB0)  # VK_MEDIA_NEXT_TRACK
            elif pyautogui:
                pyautogui.press("nexttrack")
            return "Skipped to next media track.", {}, None
        elif cmd in ("media_prev", "prev_track", "previous_track"):
            if IS_WINDOWS:
                win32_press_vk(0xB1)  # VK_MEDIA_PREV_TRACK
            elif pyautogui:
                pyautogui.press("prevtrack")
            return "Returned to previous media track.", {}, None
        elif cmd == "set_brightness" and val is not None:
            msg = win32_set_brightness(int(val))
            return msg, {"brightness": val}, None
        elif cmd == "screenshot":
            shot_path, b64 = capture_screenshot_base64()
            return f"Saved screenshot to {shot_path}", {"path": shot_path}, b64
        elif cmd == "lock":
            if IS_WINDOWS:
                ctypes.windll.user32.LockWorkStation()
            elif IS_MAC:
                subprocess.Popen(["pmset", "displaysleepnow"])
            else:
                subprocess.Popen(["xdg-screensaver", "lock"])
            return "Locked workstation.", {}, None
        elif cmd == "sleep":
            if IS_WINDOWS:
                subprocess.Popen(["rundll32.exe", "powrprof.dll,SetSuspendState", "0,1,0"])
            elif IS_MAC:
                subprocess.Popen(["pmset", "sleepnow"])
            else:
                subprocess.Popen(["systemctl", "suspend"])
            return "Put PC to sleep.", {}, None
        elif cmd == "empty_recycle_bin":
            if IS_WINDOWS:
                ctypes.windll.shell32.SHEmptyRecycleBinW(None, None, 1 | 2 | 4)
            return "Emptied Recycle Bin.", {}, None
        elif cmd == "task_manager":
            if IS_WINDOWS:
                subprocess.Popen("taskmgr.exe", shell=True)
            return "Opened Task Manager.", {}, None
        elif cmd in ("wifi_settings", "bluetooth_settings", "display_settings", "sound_settings"):
            return launch_pc_app(cmd.replace("_", " ")), {}, None
        elif cmd == "shutdown":
            if IS_WINDOWS:
                subprocess.Popen(["shutdown", "/s", "/t", "5"])
            else:
                subprocess.Popen(["shutdown", "-h", "now"])
            return "System shutdown initiated (5s).", {}, None
        elif cmd == "restart":
            if IS_WINDOWS:
                subprocess.Popen(["shutdown", "/r", "/t", "5"])
            else:
                subprocess.Popen(["shutdown", "-r", "now"])
            return "System restart initiated (5s).", {}, None
        else:
            raise ValueError(f"Unsupported system_control command: {cmd}")

    elif action == "take_pc_screenshot":
        shot_path, b64 = capture_screenshot_base64()
        return f"Captured live PC screen ({shot_path})", {"path": shot_path}, b64

    elif action == "type_text":
        text = str(params.get("text", ""))
        press_enter = bool(params.get("pressEnter", False))
        # Use clipboard paste for instant Unicode/Hinglish compatibility if pyperclip & pyautogui exist
        if pyautogui is not None:
            if all(ord(c) < 128 for c in text):
                pyautogui.write(text, interval=0.015)
            else:
                get_or_set_clipboard("set", text)
                pyautogui.hotkey("command" if IS_MAC else "ctrl", "v")
            if press_enter:
                pyautogui.press("enter")
            return f"Typed {len(text)} character(s) on PC.", {}, None
        elif IS_WINDOWS:
            get_or_set_clipboard("set", text)
            user32 = ctypes.windll.user32
            user32.keybd_event(0x11, 0, 0, 0)  # VK_CONTROL
            user32.keybd_event(0x56, 0, 0, 0)  # 'V'
            user32.keybd_event(0x56, 0, 2, 0)
            user32.keybd_event(0x11, 0, 2, 0)
            if press_enter:
                win32_press_vk(0x0D)  # VK_RETURN
            return f"Pasted {len(text)} character(s) into active Windows app.", {}, None
        raise RuntimeError("Install pyautogui (pip install pyautogui) to use type_text.")

    elif action == "press_hotkey":
        keys = [str(k).lower() for k in (params.get("keys") or []) if k]
        if pyautogui is not None and keys:
            pyautogui.hotkey(*keys)
            return f"Pressed shortcut: {' + '.join(keys)}", {}, None
        raise RuntimeError("Install pyautogui (pip install pyautogui) to use press_hotkey.")

    elif action == "pc_clipboard":
        op = str(params.get("operation", "get"))
        txt = str(params.get("text", ""))
        msg, data = get_or_set_clipboard(op, txt)
        return msg, data, None

    elif action == "file_operation":
        msg, data = perform_file_operation(params)
        return msg, data, None

    elif action == "run_custom_script":
        command = str(params.get("command", "")).strip()
        if not command:
            raise ValueError("Missing command")
        completed = subprocess.run(
            command, shell=True, capture_output=True, text=True, timeout=15
        )
        output = (completed.stdout or completed.stderr or "").strip()[:1200]
        return f"Command exited with {completed.returncode}.", {"output": output, "code": completed.returncode}, None

    elif action == "get_system_stats":
        info = {
            "os": f"{platform.system()} {platform.release()}",
            "hostname": socket.gethostname(),
            "architecture": platform.machine(),
        }
        if psutil is not None:
            info["cpuPercent"] = psutil.cpu_percent(interval=0.2)
            mem = psutil.virtual_memory()
            info["ramPercent"] = mem.percent
            info["ramUsedGb"] = round(mem.used / (1024 ** 3), 2)
            info["ramTotalGb"] = round(mem.total / (1024 ** 3), 2)
            disk = psutil.disk_usage(str(Path.home().anchor or "/"))
            info["diskPercent"] = disk.percent
            bat = getattr(psutil, "sensors_battery", lambda: None)()
            if bat:
                info["batteryPercent"] = round(bat.percent)
                info["powerPlugged"] = bool(bat.power_plugged)

        if gw is not None:
            try:
                active_win = gw.getActiveWindow()
                if active_win and active_win.title:
                    info["activeWindow"] = active_win.title
            except Exception:
                pass

        summary = (
            f"OS: {info.get('os')} | CPU: {info.get('cpuPercent', 'N/A')}% | "
            f"RAM: {info.get('ramPercent', 'N/A')}%"
            + (f" | Battery: {info['batteryPercent']}%" if "batteryPercent" in info else "")
        )
        return summary, info, None

    else:
        raise ValueError(f"Unknown bridge action: {action}")


# ============================================================================
# MCP (Model Context Protocol / pchomemcp) JSON-RPC 2.0 Definitions
# ============================================================================

MCP_TOOLS = [
    {
        "name": "open_pc_app",
        "description": "Launch an installed desktop application on Windows/macOS/Linux.",
        "inputSchema": {
            "type": "object",
            "properties": {"appName": {"type": "string"}},
            "required": ["appName"],
        },
    },
    {
        "name": "close_pc_app",
        "description": "Close or terminate a running desktop application by name.",
        "inputSchema": {
            "type": "object",
            "properties": {"appName": {"type": "string"}},
            "required": ["appName"],
        },
    },
    {
        "name": "window_control",
        "description": "Control desktop windows: minimize, maximize, restore, focus, show_desktop, snap_left, snap_right, switch_window, close_active.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "command": {"type": "string"},
                "title": {"type": "string"},
            },
            "required": ["command"],
        },
    },
    {
        "name": "mouse_control",
        "description": "Control PC mouse cursor: move, click, double_click, right_click, scroll_down, scroll_up.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "action": {"type": "string"},
                "x": {"type": "integer"},
                "y": {"type": "integer"},
                "amount": {"type": "integer"},
            },
            "required": ["action"],
        },
    },
    {
        "name": "system_control",
        "description": "Execute PC system control: set_volume, volume_up, volume_down, mute, media_play_pause, media_next, media_prev, set_brightness, screenshot, lock, sleep, empty_recycle_bin, shutdown, restart.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "command": {"type": "string"},
                "value": {"type": "integer"},
            },
            "required": ["command"],
        },
    },
    {
        "name": "type_text",
        "description": "Type or paste Unicode text into the focused PC window.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "text": {"type": "string"},
                "pressEnter": {"type": "boolean"},
            },
            "required": ["text"],
        },
    },
    {
        "name": "press_hotkey",
        "description": "Press a keyboard shortcut combination (e.g. ['ctrl', 'c']).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "keys": {"type": "array", "items": {"type": "string"}},
            },
            "required": ["keys"],
        },
    },
    {
        "name": "pc_clipboard",
        "description": "Read or write the PC system clipboard (get or set).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "operation": {"type": "string"},
                "text": {"type": "string"},
            },
            "required": ["operation"],
        },
    },
    {
        "name": "file_operation",
        "description": "Perform PC file operations: open_path, list_dir, search_files, create_folder, read_text, write_text.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "operation": {"type": "string"},
                "path": {"type": "string"},
                "query": {"type": "string"},
                "content": {"type": "string"},
            },
            "required": ["operation", "path"],
        },
    },
    {
        "name": "take_pc_screenshot",
        "description": "Capture a live screenshot of the PC desktop.",
        "inputSchema": {"type": "object", "properties": {}},
    },
    {
        "name": "get_system_stats",
        "description": "Read PC CPU, RAM, disk, battery, and active window telemetry.",
        "inputSchema": {"type": "object", "properties": {}},
    },
]


class JarvisBridgeHandler(BaseHTTPRequestHandler):
    def _send_cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Bridge-Token")

    def _send_json(self, code: int, payload: dict):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self._send_cors()
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _check_auth(self) -> bool:
        if not BRIDGE_TOKEN:
            return True
        header = (self.headers.get("X-Bridge-Token") or "").strip()
        return header == BRIDGE_TOKEN

    def do_OPTIONS(self):
        self.send_response(204)
        self._send_cors()
        self.end_headers()

    def do_GET(self):
        if self.path.startswith("/health"):
            if not self._check_auth():
                self._send_json(401, {"status": "error", "message": "Invalid X-Bridge-Token"})
                return
            self._send_json(200, {
                "status": "ok",
                "version": "3.0",
                "mcp": True,
                "platform": f"{platform.system()} {platform.release()}",
            })
        elif self.path.startswith("/mcp"):
            self._send_json(200, {
                "name": "jarvis-pchomemcp-bridge",
                "version": "3.0.0",
                "tools": MCP_TOOLS,
            })
        else:
            self._send_json(404, {"status": "error", "message": "Not found"})

    def do_POST(self):
        if not self._check_auth():
            self._send_json(401, {"status": "error", "message": "Unauthorized bridge token"})
            return

        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length).decode("utf-8") if length > 0 else "{}"
        try:
            body = json.loads(raw)
        except Exception:
            self._send_json(400, {"status": "error", "message": "Invalid JSON body"})
            return

        # 1. MCP JSON-RPC 2.0 Endpoint (/mcp) for pchomemcp compatibility
        if self.path.startswith("/mcp"):
            rpc_id = body.get("id")
            method = body.get("method", "")
            params = body.get("params") or {}

            if method == "initialize":
                self._send_json(200, {
                    "jsonrpc": "2.0",
                    "id": rpc_id,
                    "result": {
                        "protocolVersion": "2024-11-05",
                        "capabilities": {"tools": {}},
                        "serverInfo": {"name": "jarvis-pchomemcp-bridge", "version": "3.0.0"},
                    },
                })
                return
            elif method == "tools/list":
                self._send_json(200, {
                    "jsonrpc": "2.0",
                    "id": rpc_id,
                    "result": {"tools": MCP_TOOLS},
                })
                return
            elif method == "tools/call":
                tool_name = params.get("name", "")
                tool_args = params.get("arguments") or {}
                try:
                    msg, data, b64_img = dispatch_bridge_action(tool_name, tool_args)
                    content_items = [{"type": "text", "text": f"{msg}\\n{json.dumps(data)}"}]
                    if b64_img:
                        content_items.append({"type": "image", "data": b64_img, "mimeType": "image/jpeg"})
                    self._send_json(200, {
                        "jsonrpc": "2.0",
                        "id": rpc_id,
                        "result": {"content": content_items, "isError": False},
                    })
                except Exception as exc:
                    self._send_json(200, {
                        "jsonrpc": "2.0",
                        "id": rpc_id,
                        "result": {
                            "content": [{"type": "text", "text": f"Error: {exc}"}],
                            "isError": True,
                        },
                    })
                return
            else:
                self._send_json(200, {"jsonrpc": "2.0", "id": rpc_id, "result": {}})
                return

        # 2. Standard JARVIS REST Execution Endpoint (/execute)
        if not self.path.startswith("/execute"):
            self._send_json(404, {"status": "error", "message": "Not found"})
            return

        action = body.get("action", "")
        params = body.get("params") or {}

        try:
            msg, data, b64_img = dispatch_bridge_action(action, params)
            resp = {"status": "ok", "message": msg, "data": data}
            if b64_img:
                resp["inlineImageBase64"] = b64_img
            self._send_json(200, resp)
        except Exception as exc:
            self._send_json(500, {"status": "error", "message": str(exc)})


if __name__ == "__main__":
    print(f"JARVIS Local OS Bridge & PC Home MCP v3.0 listening on http://{HOST}:{PORT}")
    print(f"Platform: {platform.system()} {platform.release()} | MCP Endpoint: http://{HOST}:{PORT}/mcp")
    ThreadingHTTPServer((HOST, PORT), JarvisBridgeHandler).serve_forever()
`;
