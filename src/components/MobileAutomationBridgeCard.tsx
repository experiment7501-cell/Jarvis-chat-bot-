import React, { useEffect, useMemo, useState } from 'react';
import {
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronDown,
  ChevronUp,
  Check,
  Copy,
  Hand,
  BatteryCharging,
} from 'lucide-react';
import { isNativeApp } from '../lib/apiConfig';
import {
  EXAMPLE_SINGLE_MASTER_URL,
  MACRODROID_SUPPORTED_ACTIONS,
  MACRODROID_UI_ACTIONS,
  checkNativeAccessibilityEnabled,
  clearLegacyAppWebhooks,
  detectWebhookUrlMode,
  getMobileWebhookUrl,
  openNativeAccessibilitySettings,
  requestNativeUnrestrictedBattery,
  setMobileWebhookUrl,
  testMobileWebhookBridge,
  type MobileBridgeTestResult,
} from '../lib/automationBridge';
import { haptics } from '../lib/haptics';

const MASTER_QUERY_PARAMS = [
  { key: 'action', desc: 'open_app, make_call, send_whatsapp, etc.' },
  { key: 'phone', desc: 'Phone digits for make_call & send_whatsapp' },
  { key: 'text', desc: 'Message body, search query, or UI text' },
  { key: 'value', desc: 'Instagram username or numeric level' },
  { key: 'app', desc: 'App slug (e.g. bgmi, dji_mimo)' },
  { key: 'package', desc: 'Android package or "none"' },
  { key: 'direction', desc: 'up, down, left, right' },
] as const;

export const MobileAutomationBridgeCard: React.FC = () => {
  const [savedUrl, setSavedUrl] = useState<string>(() => getMobileWebhookUrl());
  const [urlInput, setUrlInput] = useState<string>(() => getMobileWebhookUrl());
  const [showGuide, setShowGuide] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [testingPing, setTestingPing] = useState(false);
  const [testResult, setTestResult] = useState<MobileBridgeTestResult | null>(null);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [nativeAccessibilityOn, setNativeAccessibilityOn] = useState<boolean>(false);
  const isNativeApk = isNativeApp();

  useEffect(() => {
    clearLegacyAppWebhooks();
  }, []);

  useEffect(() => {
    if (!isNativeApk) return;
    const refreshStatus = () => {
      void checkNativeAccessibilityEnabled().then(setNativeAccessibilityOn);
    };
    refreshStatus();
    window.addEventListener('focus', refreshStatus);
    document.addEventListener('visibilitychange', refreshStatus);
    return () => {
      window.removeEventListener('focus', refreshStatus);
      document.removeEventListener('visibilitychange', refreshStatus);
    };
  }, [isNativeApk]);

  const detectedInfo = useMemo(() => detectWebhookUrlMode(urlInput), [urlInput]);

  const hasUnsavedChanges = useMemo(() => {
    const trimmed = urlInput.trim();
    if (!trimmed && !savedUrl) return false;
    const comparable =
      detectedInfo.mode === 'full_single' || detectedInfo.mode === 'device_base'
        ? detectedInfo.cleanUrl
        : trimmed;
    return comparable !== savedUrl;
  }, [urlInput, savedUrl, detectedInfo]);

  const persistIfChanged = (): string => {
    const trimmed = urlInput.trim();
    if (!trimmed) return '';
    const res = setMobileWebhookUrl(trimmed);
    if (res.ok && res.value) {
      setSavedUrl(res.value);
      setUrlInput(res.value);
      setSaveError(null);
      return res.value;
    }
    return trimmed;
  };

  const handleSave = () => {
    const res = setMobileWebhookUrl(urlInput);
    if (!res.ok) {
      haptics.error();
      setSaveError(res.error || 'Enter a valid webhook URL.');
      setSaveMessage(null);
      return;
    }
    setSavedUrl(res.value);
    setUrlInput(res.value);
    setSaveError(null);
    setTestResult(null);
    setSaveMessage(res.value ? 'Webhook saved.' : 'Webhook cleared.');
    haptics.success();
    window.setTimeout(() => setSaveMessage(null), 2400);
  };

  const handleTestPing = async () => {
    haptics.light();
    setTestingPing(true);
    setSaveError(null);
    const activeUrl = persistIfChanged();
    const result = await testMobileWebhookBridge(activeUrl || urlInput);
    setTestResult(result);
    setTestingPing(false);
    if (result.online) haptics.success();
    else haptics.error();
  };

  const handleCopyToken = (token: string) => {
    haptics.light();
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(token);
    }
    setCopiedToken(token);
    window.setTimeout(() => {
      setCopiedToken((prev) => (prev === token ? null : prev));
    }, 1400);
  };

  const autoListenLinks = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return [
      { label: 'Auto-Listen', url: `${origin}/?listen=true` },
      { label: 'Live Voice Call', url: `${origin}/?live=true` },
    ];
  }, []);

  return (
    <div className="rounded-3xl clay-card p-4 space-y-3.5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#C94B30] dark:text-[#F07A5B] shrink-0">
            <Smartphone size={16} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
              Mobile Automation
            </p>
            <p className="text-xs text-[#6B6259] dark:text-[#A89C8E] truncate">
              MacroDroid or Tasker webhook
            </p>
          </div>
        </div>

        {(hasUnsavedChanges || savedUrl) && (
          <span
            className={`text-[11px] font-medium whitespace-nowrap shrink-0 ${
              hasUnsavedChanges
                ? 'text-[#C94B30] dark:text-[#F07A5B]'
                : 'text-[#2C6E63] dark:text-[#63BEB9]'
            }`}
          >
            {hasUnsavedChanges ? 'Unsaved' : 'Connected'}
          </span>
        )}
      </div>

      {/* Single Master Webhook Input */}
      <div className="space-y-1.5">
        <input
          id="jarvis-master-wh-url"
          type="url"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Webhook URL"
          value={urlInput}
          onChange={(e) => {
            setUrlInput(e.target.value);
            setSaveError(null);
            setSaveMessage(null);
          }}
          placeholder={EXAMPLE_SINGLE_MASTER_URL}
          className="w-full min-h-[44px] rounded-2xl clay-inset px-3.5 text-xs font-mono text-[#1F1B18] dark:text-[#F4EEE6] placeholder-[#8A8075] dark:placeholder-[#8E8275] outline-none"
        />

        {saveError ? (
          <p className="text-[11px] font-medium text-[#B93232] dark:text-[#F27D76] px-0.5">
            {saveError}
          </p>
        ) : saveMessage ? (
          <p className="text-[11px] font-medium text-[#2C6E63] dark:text-[#63BEB9] flex items-center gap-1 px-0.5">
            <Check size={12} />
            <span>{saveMessage}</span>
          </p>
        ) : urlInput.trim().length > 0 ? (
          <p
            className={`text-[11px] px-0.5 ${
              detectedInfo.mode === 'invalid'
                ? 'text-[#B93232] dark:text-[#F27D76]'
                : 'text-[#6B6259] dark:text-[#A89C8E]'
            }`}
          >
            {detectedInfo.mode === 'full_single'
              ? 'Single webhook URL detected'
              : detectedInfo.mode === 'device_base'
                ? 'Device base URL detected'
                : detectedInfo.summary}
          </p>
        ) : (
          <p className="text-[11px] text-[#7D7369] dark:text-[#9A8E80] px-0.5">
            Paste your full webhook URL or device base URL.
          </p>
        )}
      </div>

      {/* Primary Actions */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleSave}
          className="min-h-[44px] rounded-2xl clay-btn-teal text-xs font-semibold whitespace-nowrap"
        >
          Save URL
        </button>
        <button
          type="button"
          onClick={() => void handleTestPing()}
          disabled={testingPing}
          className="min-h-[44px] rounded-2xl clay-btn-soft text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-60"
        >
          {testingPing ? <Loader2 size={14} className="animate-spin" /> : null}
          <span>{testingPing ? 'Testing...' : 'Test Ping'}</span>
        </button>
      </div>

      {/* Test Ping Result */}
      {testResult && (
        <div
          className={`rounded-2xl px-3.5 py-2.5 text-xs flex items-start gap-2 ${
            testResult.online
              ? 'bg-[#EAF5F2] dark:bg-[#192F2B] border border-[#A6D3C9] dark:border-[#2F5E56] text-[#1E5950] dark:text-[#84D8CE]'
              : 'bg-[#FDF1EE] dark:bg-[#2F1B18] border border-[#E5B0A4] dark:border-[#6B332C] text-[#8E2A1C] dark:text-[#F5B4A8]'
          }`}
        >
          {testResult.online ? (
            <CheckCircle2 size={15} className="shrink-0 mt-0.5 text-[#2C6E63] dark:text-[#63BEB9]" />
          ) : (
            <AlertCircle size={15} className="shrink-0 mt-0.5 text-[#C94B30] dark:text-[#F07A5B]" />
          )}
          <div className="min-w-0 flex-1">
            <p className="font-semibold tabular-nums">{testResult.message}</p>
            {testResult.error && (
              <p className="text-[11px] mt-0.5 leading-relaxed opacity-90">{testResult.error}</p>
            )}
          </div>
        </div>
      )}

      {/* Native Android APK Permissions (APK only) */}
      {isNativeApk && (
        <div className="rounded-2xl clay-inset divide-y divide-[#1F1B18]/[0.06] dark:divide-[#F4EEE6]/[0.08] overflow-hidden">
          <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Hand size={15} className="text-[#2C6769] dark:text-[#63BEB9] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                  Screen Control
                </p>
                <p className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate">
                  {nativeAccessibilityOn ? 'Accessibility enabled' : 'Accessibility service off'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                haptics.light();
                void openNativeAccessibilitySettings();
              }}
              className="min-h-[38px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] whitespace-nowrap shrink-0"
            >
              {nativeAccessibilityOn ? 'Manage' : 'Enable'}
            </button>
          </div>

          <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <BatteryCharging size={15} className="text-[#2C6769] dark:text-[#63BEB9] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                  Background Battery
                </p>
                <p className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate">
                  Unrestricted listening in background
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                haptics.light();
                void requestNativeUnrestrictedBattery();
              }}
              className="min-h-[38px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] whitespace-nowrap shrink-0"
            >
              Allow
            </button>
          </div>
        </div>
      )}

      {/* Single Collapsible Setup Guide & Background Links */}
      <button
        type="button"
        onClick={() => {
          haptics.light();
          setShowGuide((v) => !v);
        }}
        className="w-full min-h-[42px] px-3.5 rounded-2xl bg-[#EDE7DC]/55 dark:bg-[#2A231E]/90 text-xs font-medium text-[#5E544B] hover:text-[#1F1B18] dark:text-[#C9BEB0] dark:hover:text-[#F4EEE6] flex items-center justify-between gap-2 transition-colors"
      >
        <span className="truncate">Setup Guide &amp; Background Links</span>
        {showGuide ? (
          <ChevronUp size={14} className="shrink-0" />
        ) : (
          <ChevronDown size={14} className="shrink-0" />
        )}
      </button>

      {showGuide && (
        <div className="rounded-2xl clay-inset px-3.5 py-3 text-[11px] text-[#4E453D] dark:text-[#D4C9BC] space-y-3.5 leading-relaxed">
          {/* Query Parameters */}
          <div className="space-y-2">
            <p className="font-semibold text-[#1F1B18] dark:text-[#F4EEE6]">
              MacroDroid Query Parameters
            </p>
            <p className="text-[#5E544B] dark:text-[#C9BEB0]">
              Create one Webhook trigger (e.g. <code className="font-mono">jarvis</code>). Branch on{' '}
              <code className="font-mono">[lv=action]</code> for app launches (<code className="font-mono">open_app</code>),
              direct calls (<code className="font-mono">make_call</code> with <code className="font-mono">[lv=phone]</code>),
              auto-messages (<code className="font-mono">send_whatsapp</code> / <code className="font-mono">send_instagram</code>),
              and YouTube playback (<code className="font-mono">play_youtube</code> with <code className="font-mono">[lv=text]</code>).
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {MASTER_QUERY_PARAMS.map((param) => {
                const token = `[lv=${param.key}]`;
                const isCopied = copiedToken === token;
                return (
                  <button
                    key={param.key}
                    type="button"
                    onClick={() => handleCopyToken(token)}
                    className="min-h-[42px] rounded-xl bg-[#F6F2EA] hover:bg-[#EFE9DD] dark:bg-[#231E1A] dark:hover:bg-[#2D2621] border border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.1] px-2.5 py-1.5 text-left flex items-center justify-between gap-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <span className="block text-[11px] font-mono font-semibold text-[#1F1B18] dark:text-[#F4EEE6]">
                        {token}
                      </span>
                      <span className="block text-[10px] text-[#6B6259] dark:text-[#A89C8E] truncate">
                        {param.desc}
                      </span>
                    </div>
                    {isCopied ? (
                      <Check size={12} className="text-[#2C6E63] dark:text-[#63BEB9] shrink-0" />
                    ) : (
                      <Copy size={12} className="text-[#8A8075] dark:text-[#8E8275] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Screen Actions */}
          <div className="space-y-1.5 pt-2.5 border-t border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.08]">
            <p className="font-semibold text-[#1F1B18] dark:text-[#F4EEE6]">
              Screen Control Actions
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {MACRODROID_UI_ACTIONS.map((act) => {
                const isCopied = copiedToken === act;
                return (
                  <button
                    key={act}
                    type="button"
                    onClick={() => handleCopyToken(act)}
                    className="min-h-[36px] rounded-xl bg-[#F6F2EA] hover:bg-[#EFE9DD] dark:bg-[#231E1A] dark:hover:bg-[#2D2621] border border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.1] px-2.5 py-1 text-[11px] font-mono text-[#1F1B18] dark:text-[#F4EEE6] flex items-center justify-between gap-1.5 transition-colors"
                    title={`Copy ${act}`}
                  >
                    <span className="truncate">{act}</span>
                    {isCopied ? (
                      <Check size={11} className="text-[#2C6E63] dark:text-[#63BEB9] shrink-0" />
                    ) : (
                      <Copy size={11} className="text-[#8A8075] dark:text-[#8E8275] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hardware Actions */}
          <div className="space-y-1.5 pt-2.5 border-t border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.08]">
            <p className="font-semibold text-[#1F1B18] dark:text-[#F4EEE6]">
              Hardware Action Keys
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {MACRODROID_SUPPORTED_ACTIONS.map((act) => {
                const isCopied = copiedToken === act;
                return (
                  <button
                    key={act}
                    type="button"
                    onClick={() => handleCopyToken(act)}
                    className="min-h-[36px] rounded-xl bg-[#F6F2EA] hover:bg-[#EFE9DD] dark:bg-[#231E1A] dark:hover:bg-[#2D2621] border border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.1] px-2.5 py-1 text-[11px] font-mono text-[#1F1B18] dark:text-[#F4EEE6] flex items-center justify-between gap-1.5 transition-colors"
                    title={`Copy ${act}`}
                  >
                    <span className="truncate">{act}</span>
                    {isCopied ? (
                      <Check size={11} className="text-[#2C6E63] dark:text-[#63BEB9] shrink-0" />
                    ) : (
                      <Copy size={11} className="text-[#8A8075] dark:text-[#8E8275] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Auto-Listen Links */}
          <div className="space-y-1.5 pt-2.5 border-t border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.08]">
            <p className="font-semibold text-[#1F1B18] dark:text-[#F4EEE6]">
              Instant Voice Shortcut Links
            </p>
            <div className="space-y-1.5">
              {autoListenLinks.map((entry) => {
                const isCopied = copiedToken === entry.url;
                return (
                  <button
                    key={entry.label}
                    type="button"
                    onClick={() => handleCopyToken(entry.url)}
                    className="w-full min-h-[42px] rounded-xl bg-[#F6F2EA] hover:bg-[#EFE9DD] dark:bg-[#231E1A] dark:hover:bg-[#2D2621] border border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.1] px-2.5 py-1.5 text-left flex items-center justify-between gap-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <span className="block text-[10px] font-medium text-[#6B6259] dark:text-[#A89C8E]">
                        {entry.label}
                      </span>
                      <span className="block text-[11px] font-mono text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                        {entry.url}
                      </span>
                    </div>
                    {isCopied ? (
                      <Check size={12} className="text-[#2C6E63] dark:text-[#63BEB9] shrink-0" />
                    ) : (
                      <Copy size={12} className="text-[#8A8075] dark:text-[#8E8275] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
