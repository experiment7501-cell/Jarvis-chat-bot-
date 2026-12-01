import { registerPlugin } from '@capacitor/core';
import { isNativeApp, normalizeBackendUrl } from './apiConfig';
import { captureCameraSnapshot, getDeviceLocation, getDeviceSensors } from './deviceTools';
import type { AutomationTier } from '../types';

const STORAGE_BRIDGE_URL_KEY = 'jarvis_os_bridge_url_v1';
const STORAGE_BRIDGE_TOKEN_KEY = 'jarvis_os_bridge_token_v1';
export const DEFAULT_LOCAL_BRIDGE_URL = 'http://localhost:8765';

interface JarvisAndroidAutomationPluginContract {
  openApp(options: { appName: string; packageName?: string }): Promise<{ ok: boolean; message: string }>;
  setAlarmOrTimer(options: {
    mode: 'timer' | 'alarm';
    seconds?: number;
    hour?: number;
    minute?: number;
    label?: string;
  }): Promise<{ ok: boolean; message: string }>;
  makeCall(options: { phoneNumber: string }): Promise<{ ok: boolean; message: string }>;
  sendSms(options: { phoneNumber: string; message?: string }): Promise<{ ok: boolean; message: string }>;
  openExternalUri(options: { uri: string }): Promise<{ ok: boolean; message: string }>;
  systemControl(options: {
    command: string;
    value?: string;
  }): Promise<{ ok: boolean; message: string }>;
}

const AndroidAutomation = registerPlugin<JarvisAndroidAutomationPluginContract>(
  'JarvisAndroidAutomation'
);

export function getBridgeUrl(): string {
  if (typeof window === 'undefined') return DEFAULT_LOCAL_BRIDGE_URL;
  try {
    const raw = localStorage.getItem(STORAGE_BRIDGE_URL_KEY) || '';
    const norm = normalizeBackendUrl(raw);
    return norm || DEFAULT_LOCAL_BRIDGE_URL;
  } catch {
    return DEFAULT_LOCAL_BRIDGE_URL;
  }
}

export function setBridgeUrl(rawUrl: string): { ok: boolean; value: string; error?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    try {
      localStorage.removeItem(STORAGE_BRIDGE_URL_KEY);
    } catch {
      // ignore
    }
    return { ok: true, value: DEFAULT_LOCAL_BRIDGE_URL };
  }
  const normalized = normalizeBackendUrl(trimmed);
  if (!normalized) {
    return { ok: false, value: '', error: 'Enter a valid http:// or https:// Local OS Bridge URL.' };
  }
  try {
    localStorage.setItem(STORAGE_BRIDGE_URL_KEY, normalized);
  } catch {
    // ignore
  }
  return { ok: true, value: normalized };
}

export function getBridgeToken(): string {
  if (typeof window === 'undefined') return '';
  try {
    return (localStorage.getItem(STORAGE_BRIDGE_TOKEN_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function setBridgeToken(rawToken: string): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = rawToken.trim();
    if (!clean) localStorage.removeItem(STORAGE_BRIDGE_TOKEN_KEY);
    else localStorage.setItem(STORAGE_BRIDGE_TOKEN_KEY, clean);
  } catch {
    // ignore
  }
}

export interface BridgeHealthResult {
  online: boolean;
  latencyMs: number;
  platform?: string;
  targetUrl: string;
  error?: string;
}

export async function testLocalBridgeHealth(
  overrideUrl?: string,
  overrideToken?: string
): Promise<BridgeHealthResult> {
  const base = overrideUrl?.trim()
    ? normalizeBackendUrl(overrideUrl) || ''
    : getBridgeUrl();
  if (!base) {
    return {
      online: false,
      latencyMs: 0,
      targetUrl: overrideUrl || DEFAULT_LOCAL_BRIDGE_URL,
      error: 'Invalid bridge URL.',
    };
  }

  const startedAt = performance.now();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 4000);
  const token = overrideToken !== undefined ? overrideToken.trim() : getBridgeToken();

  try {
    const headers: Record<string, string> = {};
    if (token) headers['X-Bridge-Token'] = token;

    const res = await fetch(`${base}/health`, {
      method: 'GET',
      cache: 'no-store',
      headers,
      signal: controller.signal,
    });
    const latencyMs = Math.round(performance.now() - startedAt);
    if (!res.ok) {
      return {
        online: false,
        latencyMs,
        targetUrl: base,
        error: `Bridge responded with HTTP ${res.status}.`,
      };
    }
    const data = (await res.json().catch(() => ({}))) as { status?: string; platform?: string };
    return {
      online: true,
      latencyMs,
      platform: data.platform,
      targetUrl: base,
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - startedAt);
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return {
      online: false,
      latencyMs,
      targetUrl: base,
      error: isTimeout
        ? 'Bridge timed out. Make sure jarvis_os_bridge.py is running on your PC.'
        : 'Local OS Bridge is offline. Start jarvis_os_bridge.py on your PC.',
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export const PC_BRIDGE_ACTIONS = new Set([
  'open_pc_app',
  'system_control',
  'type_text',
  'press_hotkey',
  'run_custom_script',
  'get_system_stats',
]);

export const ANDROID_NATIVE_ACTIONS = new Set([
  'open_android_app',
  'android_system_control',
  'send_sms',
  'navigate_maps',
]);

export function getAutomationTier(actionName: string): AutomationTier {
  if (PC_BRIDGE_ACTIONS.has(actionName)) return 'pc_bridge';
  if (ANDROID_NATIVE_ACTIONS.has(actionName) || isNativeApp()) return 'android';
  return 'web';
}

/**
 * Sensitive PC bridge commands require explicit user confirmation before firing.
 */
export function isSensitiveBridgeAction(
  actionName: string,
  args: Record<string, unknown> = {}
): boolean {
  if (actionName === 'run_custom_script') return true;
  if (actionName === 'system_control') {
    const cmd = String(args.command || args.action || '').toLowerCase();
    return ['shutdown', 'restart', 'reboot', 'lock', 'sleep', 'logoff'].some((k) =>
      cmd.includes(k)
    );
  }
  return false;
}

export function formatActionDisplayLabel(actionName?: string): string {
  switch (actionName) {
    case 'take_photo':
    case 'take_camera_snapshot':
      return 'Capturing camera photo...';
    case 'get_location':
    case 'get_gps_location':
      return 'Reading GPS location...';
    case 'get_sensor_data':
      return 'Reading motion sensors...';
    case 'open_url':
      return 'Opening website...';
    case 'search_youtube':
      return 'Searching YouTube...';
    case 'send_whatsapp':
      return 'Opening WhatsApp message...';
    case 'make_call':
      return 'Launching phone dialer...';
    case 'send_sms':
      return 'Opening SMS composer...';
    case 'navigate_maps':
      return 'Starting Google Maps navigation...';
    case 'copy_to_clipboard':
      return 'Copying to clipboard...';
    case 'set_timer_alarm':
      return 'Setting timer / alarm...';
    case 'open_android_app':
      return 'Launching Android app...';
    case 'android_system_control':
      return 'Controlling Android device...';
    case 'open_pc_app':
      return 'Opening PC application...';
    case 'system_control':
      return 'Sending PC system command...';
    case 'type_text':
      return 'Typing text on PC...';
    case 'press_hotkey':
      return 'Pressing keyboard shortcut...';
    case 'run_custom_script':
      return 'Running custom PC script...';
    case 'get_system_stats':
      return 'Reading PC system stats...';
    default:
      return 'Executing automation action...';
  }
}

function sanitizeSafeWebUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function sanitizePhoneDigits(raw: string): string {
  return raw.replace(/[^\d+]/g, '').slice(0, 20);
}

function openUriSafely(uri: string): void {
  if (typeof document === 'undefined') return;
  const anchor = document.createElement('a');
  anchor.href = uri;
  if (/^https?:\/\//i.test(uri)) {
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
  }
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

const MOBILE_APP_WEB_FALLBACKS: Record<string, string> = {
  youtube: 'https://m.youtube.com',
  whatsapp: 'https://wa.me/',
  instagram: 'https://www.instagram.com',
  spotify: 'https://open.spotify.com',
  maps: 'https://maps.google.com',
  'google maps': 'https://maps.google.com',
  gmail: 'https://mail.google.com',
  chrome: 'https://www.google.com',
  telegram: 'https://web.telegram.org',
  twitter: 'https://x.com',
  x: 'https://x.com',
  calendar: 'https://calendar.google.com',
};

export interface AutomationExecutionCallbacks {
  onScheduleTimer?: (durationSeconds: number, label: string) => void;
}

export interface AutomationExecutionResult {
  ok: boolean;
  summary: string;
  response: Record<string, unknown>;
  inlineImageBase64?: string;
}

export async function executeBridgeCommand(
  action: string,
  params: Record<string, unknown>
): Promise<AutomationExecutionResult> {
  const baseUrl = getBridgeUrl();
  const token = getBridgeToken();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 10000);

  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['X-Bridge-Token'] = token;

    const res = await fetch(`${baseUrl}/execute`, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({ action, params }),
    });

    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      const errMsg =
        typeof data.error === 'string'
          ? data.error
          : `Local OS Bridge rejected command (${res.status}).`;
      return { ok: false, summary: errMsg, response: { ok: false, error: errMsg } };
    }

    const summary =
      typeof data.message === 'string' && data.message.trim()
        ? data.message.trim()
        : `Executed ${action} on local PC.`;
    return {
      ok: true,
      summary,
      response: { ok: true, ...data },
    };
  } catch {
    const offlineMsg = `Local OS Bridge at ${baseUrl} is offline. Start jarvis_os_bridge.py on your PC to run ${action}.`;
    return {
      ok: false,
      summary: offlineMsg,
      response: { ok: false, offline: true, error: offlineMsg },
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function executeAutomationAction(
  name: string,
  args: Record<string, unknown> = {},
  callbacks?: AutomationExecutionCallbacks
): Promise<AutomationExecutionResult> {
  const native = isNativeApp();

  // Tier B: Local PC OS Bridge
  if (PC_BRIDGE_ACTIONS.has(name)) {
    return executeBridgeCommand(name, args);
  }

  // Tier A & Native Android Actions
  switch (name) {
    case 'take_photo':
    case 'take_camera_snapshot': {
      const base64 = await captureCameraSnapshot();
      if (!base64) {
        return {
          ok: false,
          summary: 'Unable to access camera or capture snapshot.',
          response: { error: 'Unable to access camera or capture snapshot.' },
        };
      }
      return {
        ok: true,
        summary: 'Captured live camera snapshot.',
        response: { status: 'Photo captured successfully.' },
        inlineImageBase64: base64,
      };
    }

    case 'get_location':
    case 'get_gps_location': {
      const loc = await getDeviceLocation();
      const ok = !('error' in loc);
      return {
        ok,
        summary: ok
          ? `GPS: ${Number(loc.latitude).toFixed(4)}, ${Number(loc.longitude).toFixed(4)} (±${loc.accuracyMeters}m)`
          : String(loc.error || 'Location unavailable.'),
        response: loc,
      };
    }

    case 'get_sensor_data': {
      const data = await getDeviceSensors();
      const ok = !('error' in data);
      return {
        ok,
        summary: ok ? 'Motion sensor readings captured.' : String(data.error),
        response: data,
      };
    }

    case 'open_url': {
      const safeUrl = sanitizeSafeWebUrl(String(args.url || ''));
      if (!safeUrl) {
        return {
          ok: false,
          summary: 'Blocked invalid or unsafe URL.',
          response: { error: 'Only valid http:// and https:// URLs are allowed.' },
        };
      }
      if (native) {
        try {
          const res = await AndroidAutomation.openExternalUri({ uri: safeUrl });
          return { ok: res.ok, summary: res.message, response: res };
        } catch {
          openUriSafely(safeUrl);
        }
      } else {
        openUriSafely(safeUrl);
      }
      return {
        ok: true,
        summary: `Opened ${safeUrl}`,
        response: { status: 'opened', url: safeUrl },
      };
    }

    case 'search_youtube': {
      const query = String(args.query || '').trim();
      if (!query) {
        return { ok: false, summary: 'YouTube search query was empty.', response: { error: 'Query required.' } };
      }
      const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
      if (native) {
        try {
          const res = await AndroidAutomation.openExternalUri({ uri: ytUrl });
          return { ok: res.ok, summary: `Searching YouTube for "${query}"`, response: { status: 'opened', url: ytUrl } };
        } catch {
          openUriSafely(ytUrl);
        }
      } else {
        openUriSafely(ytUrl);
      }
      return {
        ok: true,
        summary: `Opened YouTube search for "${query}"`,
        response: { status: 'opened', query, url: ytUrl },
      };
    }

    case 'send_whatsapp': {
      const phone = sanitizePhoneDigits(String(args.phone || args.phoneNumber || '')).replace(/^\+/, '');
      const message = String(args.message || args.text || '').trim();
      const waUrl = phone
        ? `https://wa.me/${phone}${message ? `?text=${encodeURIComponent(message)}` : ''}`
        : `https://wa.me/?text=${encodeURIComponent(message)}`;
      if (native) {
        try {
          await AndroidAutomation.openExternalUri({ uri: waUrl });
        } catch {
          openUriSafely(waUrl);
        }
      } else {
        openUriSafely(waUrl);
      }
      return {
        ok: true,
        summary: phone
          ? `Opened WhatsApp chat for +${phone}`
          : 'Opened WhatsApp message composer',
        response: { status: 'opened', url: waUrl },
      };
    }

    case 'make_call': {
      const phone = sanitizePhoneDigits(String(args.phone || args.phoneNumber || ''));
      if (!phone) {
        return {
          ok: false,
          summary: 'Phone number is required to place a call.',
          response: { error: 'Valid phone number required.' },
        };
      }
      if (native) {
        try {
          const res = await AndroidAutomation.makeCall({ phoneNumber: phone });
          return { ok: res.ok, summary: res.message, response: res };
        } catch {
          openUriSafely(`tel:${phone}`);
        }
      } else {
        openUriSafely(`tel:${phone}`);
      }
      return {
        ok: true,
        summary: `Opened phone dialer for ${phone}`,
        response: { status: 'dialer_opened', phoneNumber: phone },
      };
    }

    case 'send_sms': {
      const phone = sanitizePhoneDigits(String(args.phone || args.phoneNumber || ''));
      const message = String(args.message || '').trim();
      if (!phone) {
        return { ok: false, summary: 'Phone number required for SMS.', response: { error: 'Phone number required.' } };
      }
      if (native) {
        try {
          const res = await AndroidAutomation.sendSms({ phoneNumber: phone, message });
          return { ok: res.ok, summary: res.message, response: res };
        } catch {
          openUriSafely(`sms:${phone}${message ? `?body=${encodeURIComponent(message)}` : ''}`);
        }
      } else {
        openUriSafely(`sms:${phone}${message ? `?body=${encodeURIComponent(message)}` : ''}`);
      }
      return {
        ok: true,
        summary: `Opened SMS composer for ${phone}`,
        response: { status: 'sms_opened', phoneNumber: phone },
      };
    }

    case 'navigate_maps': {
      const destination = String(args.destination || args.query || '').trim();
      if (!destination) {
        return { ok: false, summary: 'Destination is required for Maps.', response: { error: 'Destination required.' } };
      }
      const webMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
      if (native) {
        try {
          await AndroidAutomation.openExternalUri({
            uri: `google.navigation:q=${encodeURIComponent(destination)}`,
          });
          return {
            ok: true,
            summary: `Started Android Maps navigation to ${destination}`,
            response: { status: 'navigation_started', destination },
          };
        } catch {
          openUriSafely(webMapsUrl);
        }
      } else {
        openUriSafely(webMapsUrl);
      }
      return {
        ok: true,
        summary: `Opened Google Maps directions to ${destination}`,
        response: { status: 'opened', destination, url: webMapsUrl },
      };
    }

    case 'copy_to_clipboard': {
      const text = String(args.text || '').trim();
      if (!text) {
        return { ok: false, summary: 'No text provided to copy.', response: { error: 'Text required.' } };
      }
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
        } else {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
        }
        return {
          ok: true,
          summary: `Copied "${text.slice(0, 60)}${text.length > 60 ? '...' : ''}" to clipboard.`,
          response: { status: 'copied', length: text.length },
        };
      } catch {
        return {
          ok: false,
          summary: 'Clipboard access blocked by browser permission.',
          response: { error: 'Clipboard write permission denied.' },
        };
      }
    }

    case 'set_timer_alarm': {
      const mode = String(args.mode || 'timer').toLowerCase() === 'alarm' ? 'alarm' : 'timer';
      const label = String(args.label || (mode === 'alarm' ? 'JARVIS Alarm' : 'JARVIS Timer')).trim();
      const rawSeconds = Number(args.durationSeconds ?? args.seconds ?? 0);
      const rawMinutes = Number(args.durationMinutes ?? args.minutes ?? 0);
      const totalSeconds = Math.max(
        0,
        Math.round(rawSeconds > 0 ? rawSeconds : rawMinutes > 0 ? rawMinutes * 60 : 0)
      );
      const hour = args.hour !== undefined ? Number(args.hour) : undefined;
      const minute = args.minute !== undefined ? Number(args.minute) : undefined;

      if (native) {
        try {
          const res = await AndroidAutomation.setAlarmOrTimer({
            mode,
            seconds: totalSeconds > 0 ? totalSeconds : undefined,
            hour: Number.isFinite(hour) ? hour : undefined,
            minute: Number.isFinite(minute) ? minute : undefined,
            label,
          });
          if (totalSeconds > 0) {
            callbacks?.onScheduleTimer?.(totalSeconds, label);
          }
          return { ok: res.ok, summary: res.message, response: res };
        } catch {
          // fall through to in-app countdown timer
        }
      }

      if (mode === 'alarm' && Number.isFinite(hour)) {
        const now = new Date();
        const target = new Date();
        target.setHours(Math.min(23, Math.max(0, Number(hour))), Math.min(59, Math.max(0, Number(minute || 0))), 0, 0);
        if (target.getTime() <= now.getTime()) {
          target.setDate(target.getDate() + 1);
        }
        const diffSec = Math.max(5, Math.round((target.getTime() - now.getTime()) / 1000));
        callbacks?.onScheduleTimer?.(diffSec, `${label} (${target.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`);
        return {
          ok: true,
          summary: `Alarm "${label}" set for ${target.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
          response: { status: 'alarm_set', label, targetTime: target.toISOString() },
        };
      }

      const finalSec = totalSeconds > 0 ? totalSeconds : 60;
      callbacks?.onScheduleTimer?.(finalSec, label);
      const mins = Math.floor(finalSec / 60);
      const secs = finalSec % 60;
      const pretty = mins > 0 ? `${mins}m ${secs > 0 ? `${secs}s` : ''}`.trim() : `${secs}s`;
      return {
        ok: true,
        summary: `Timer "${label}" started for ${pretty}.`,
        response: { status: 'timer_started', label, durationSeconds: finalSec },
      };
    }

    case 'open_android_app': {
      const appName = String(args.appName || args.app || '').trim();
      const packageName = typeof args.packageName === 'string' ? args.packageName.trim() : undefined;
      if (!appName && !packageName) {
        return { ok: false, summary: 'App name is required.', response: { error: 'App name required.' } };
      }

      if (native) {
        try {
          const res = await AndroidAutomation.openApp({ appName, packageName });
          return { ok: res.ok, summary: res.message, response: res };
        } catch (err) {
          return {
            ok: false,
            summary: err instanceof Error ? err.message : `Could not launch ${appName}.`,
            response: { error: `Unable to launch ${appName} on Android.` },
          };
        }
      }

      const fallbackUrl = MOBILE_APP_WEB_FALLBACKS[appName.toLowerCase()];
      if (fallbackUrl) {
        openUriSafely(fallbackUrl);
        return {
          ok: true,
          summary: `Opened ${appName} web app (${fallbackUrl})`,
          response: { status: 'opened_web_fallback', appName, url: fallbackUrl },
        };
      }

      return {
        ok: false,
        summary: `Launching "${appName}" directly requires the Jarvis OS Android APK.`,
        response: {
          error: `Direct app launching for "${appName}" works inside the native Jarvis OS Android app.`,
        },
      };
    }

    case 'android_system_control': {
      const command = String(args.command || '').trim().toLowerCase();
      const value = typeof args.value === 'string' ? args.value : undefined;
      if (!command) {
        return { ok: false, summary: 'Device command is required.', response: { error: 'Command required.' } };
      }
      if (native) {
        try {
          const res = await AndroidAutomation.systemControl({ command, value });
          return { ok: res.ok, summary: res.message, response: res };
        } catch (err) {
          return {
            ok: false,
            summary: err instanceof Error ? err.message : `Unable to run Android command: ${command}`,
            response: { error: `Android system control failed for ${command}.` },
          };
        }
      }
      return {
        ok: false,
        summary: `Android hardware command "${command}" requires the native Jarvis OS Android APK.`,
        response: {
          error: `Browser sandboxing restricts "${command}". Install the Jarvis OS Android APK for native Android device control.`,
        },
      };
    }

    default:
      return {
        ok: false,
        summary: `Unsupported automation action: ${name}`,
        response: { error: `Unknown tool: ${name}` },
      };
  }
}

export const JARVIS_OS_BRIDGE_PYTHON_SCRIPT = `#!/usr/bin/env python3
"""
JARVIS OS Local PC Companion Bridge (localhost:8765)
Zero-dependency standard-library HTTP server with optional pyautogui / psutil support.

Quick Start:
  1. Optional extras for typing, hotkeys, screenshots & stats:
       pip install pyautogui psutil
  2. Optional token security:
       set JARVIS_BRIDGE_TOKEN=your-secret   (Windows)
       export JARVIS_BRIDGE_TOKEN=your-secret (macOS/Linux)
  3. Run:
       python jarvis_os_bridge.py
"""
import json
import os
import platform
import shutil
import subprocess
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer

HOST = "127.0.0.1"
PORT = int(os.environ.get("JARVIS_BRIDGE_PORT", "8765"))
BRIDGE_TOKEN = os.environ.get("JARVIS_BRIDGE_TOKEN", "").strip()
SYSTEM = platform.system().lower()


def open_pc_app(app_name: str):
    if not app_name:
        return False, "Application name is required."
    clean = app_name.strip()
    try:
        if SYSTEM == "windows":
            aliases = {
                "chrome": "chrome",
                "notepad": "notepad",
                "calculator": "calc",
                "calc": "calc",
                "explorer": "explorer",
                "vscode": "code",
                "vs code": "code",
                "cmd": "cmd",
                "terminal": "wt",
                "spotify": "spotify",
            }
            target = aliases.get(clean.lower(), clean)
            os.startfile(target)  # type: ignore[attr-defined]
        elif SYSTEM == "darwin":
            subprocess.Popen(["open", "-a", clean])
        else:
            binary = shutil.which(clean.lower()) or clean
            subprocess.Popen([binary])
        return True, f"Launched {clean} on {platform.system()}."
    except Exception as exc:
        return False, f"Could not launch {clean}: {exc}"


def system_control(command: str):
    cmd = (command or "").strip().lower()
    try:
        if cmd == "screenshot":
            try:
                import pyautogui
                out = os.path.join(os.path.expanduser("~"), "Desktop", "jarvis_screenshot.png")
                pyautogui.screenshot(out)
                return True, f"Saved screenshot to {out}"
            except Exception as exc:
                return False, f"Install pyautogui for screenshots: {exc}"

        if SYSTEM == "windows":
            if cmd == "lock":
                subprocess.run(["rundll32.exe", "user32.dll,LockWorkStation"], check=False)
                return True, "Workstation locked."
            if cmd == "shutdown":
                subprocess.run(["shutdown", "/s", "/t", "5"], check=False)
                return True, "Windows shutdown scheduled in 5 seconds."
            if cmd == "restart":
                subprocess.run(["shutdown", "/r", "/t", "5"], check=False)
                return True, "Windows restart scheduled in 5 seconds."
            if cmd in ("volume_up", "volume_down", "mute"):
                try:
                    import pyautogui
                    key_map = {"volume_up": "volumeup", "volume_down": "volumedown", "mute": "volumemute"}
                    pyautogui.press(key_map[cmd])
                    return True, f"Executed {cmd}."
                except Exception as exc:
                    return False, f"Install pyautogui for volume keys: {exc}"
        elif SYSTEM == "darwin":
            if cmd == "volume_up":
                subprocess.run(["osascript", "-e", "set volume output volume ((output volume of (get volume settings)) + 10)"], check=False)
                return True, "Increased volume."
            if cmd == "volume_down":
                subprocess.run(["osascript", "-e", "set volume output volume ((output volume of (get volume settings)) - 10)"], check=False)
                return True, "Decreased volume."
            if cmd == "mute":
                subprocess.run(["osascript", "-e", "set volume with output muted"], check=False)
                return True, "Muted audio."
            if cmd == "lock":
                subprocess.run(["pmset", "displaysleepnow"], check=False)
                return True, "Display locked."
        else:
            if cmd == "volume_up":
                subprocess.run(["pactl", "set-sink-volume", "@DEFAULT_SINK@", "+10%"], check=False)
                return True, "Increased volume."
            if cmd == "volume_down":
                subprocess.run(["pactl", "set-sink-volume", "@DEFAULT_SINK@", "-10%"], check=False)
                return True, "Decreased volume."
            if cmd == "mute":
                subprocess.run(["pactl", "set-sink-mute", "@DEFAULT_SINK@", "toggle"], check=False)
                return True, "Toggled mute."
            if cmd == "lock":
                subprocess.run(["loginctl", "lock-session"], check=False)
                return True, "Session locked."

        return False, f"Unsupported system_control command '{cmd}' on {platform.system()}."
    except Exception as exc:
        return False, f"system_control failed: {exc}"


def get_system_stats():
    stats = {"os": platform.platform(), "python": platform.python_version()}
    try:
        import psutil
        stats["cpuPercent"] = psutil.cpu_percent(interval=0.3)
        mem = psutil.virtual_memory()
        stats["memoryPercent"] = mem.percent
        stats["memoryUsedGb"] = round(mem.used / (1024 ** 3), 2)
        stats["memoryTotalGb"] = round(mem.total / (1024 ** 3), 2)
        batt = psutil.sensors_battery()
        if batt:
            stats["batteryPercent"] = round(batt.percent)
            stats["pluggedIn"] = batt.power_plugged
    except ImportError:
        stats["note"] = "Install psutil for CPU, RAM, and battery percentages."
    return True, "Collected system stats.", stats


class BridgeHandler(BaseHTTPRequestHandler):
    def _send_cors(self):
        origin = self.headers.get("Origin") or "*"
        self.send_header("Access-Control-Allow-Origin", origin)
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Bridge-Token")

    def _send_json(self, code: int, payload: dict):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self._send_cors()
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _check_auth(self) -> bool:
        if not BRIDGE_TOKEN:
            return True
        return (self.headers.get("X-Bridge-Token") or "").strip() == BRIDGE_TOKEN

    def do_OPTIONS(self):
        self.send_response(204)
        self._send_cors()
        self.end_headers()

    def do_GET(self):
        if self.path == "/health":
            if not self._check_auth():
                self._send_json(401, {"error": "Invalid X-Bridge-Token"})
                return
            self._send_json(200, {"status": "ok", "platform": platform.system()})
            return
        self._send_json(404, {"error": "Not found"})

    def do_POST(self):
        if self.path != "/execute":
            self._send_json(404, {"error": "Not found"})
            return
        if not self._check_auth():
            self._send_json(401, {"error": "Invalid X-Bridge-Token"})
            return

        length = int(self.headers.get("Content-Length", "0"))
        try:
            body = json.loads(self.rfile.read(length).decode("utf-8") or "{}")
        except Exception:
            self._send_json(400, {"error": "Invalid JSON body"})
            return

        action = str(body.get("action") or "").strip()
        params = body.get("params") or {}

        if action == "open_pc_app":
            ok, msg = open_pc_app(str(params.get("appName") or params.get("app") or ""))
            self._send_json(200 if ok else 400, {"ok": ok, "message": msg})
        elif action == "system_control":
            ok, msg = system_control(str(params.get("command") or ""))
            self._send_json(200 if ok else 400, {"ok": ok, "message": msg})
        elif action == "type_text":
            try:
                import pyautogui
                text = str(params.get("text") or "")
                pyautogui.write(text, interval=0.02)
                self._send_json(200, {"ok": True, "message": f"Typed {len(text)} characters."})
            except Exception as exc:
                self._send_json(400, {"ok": False, "error": f"Install pyautogui to type text: {exc}"})
        elif action == "press_hotkey":
            try:
                import pyautogui
                keys = params.get("keys") or []
                if isinstance(keys, str):
                    keys = [k.strip() for k in keys.split("+") if k.strip()]
                pyautogui.hotkey(*keys)
                self._send_json(200, {"ok": True, "message": f"Pressed hotkey {'+'.join(keys)}."})
            except Exception as exc:
                self._send_json(400, {"ok": False, "error": f"Install pyautogui for hotkeys: {exc}"})
        elif action == "get_system_stats":
            ok, msg, stats = get_system_stats()
            self._send_json(200, {"ok": ok, "message": msg, "stats": stats})
        elif action == "run_custom_script":
            cmd_str = str(params.get("command") or "").strip()
            if not cmd_str:
                self._send_json(400, {"ok": False, "error": "Command is required."})
                return
            try:
                proc = subprocess.run(cmd_str, shell=True, capture_output=True, text=True, timeout=20)
                out = (proc.stdout or proc.stderr or "Done.").strip()[:1000]
                self._send_json(200, {"ok": proc.returncode == 0, "message": out, "exitCode": proc.returncode})
            except Exception as exc:
                self._send_json(500, {"ok": False, "error": str(exc)})
        else:
            self._send_json(400, {"ok": False, "error": f"Unsupported action: {action}"})


if __name__ == "__main__":
    print(f"JARVIS OS Bridge listening on http://{HOST}:{PORT} ({platform.system()})")
    HTTPServer((HOST, PORT), BridgeHandler).serve_forever()
`;
