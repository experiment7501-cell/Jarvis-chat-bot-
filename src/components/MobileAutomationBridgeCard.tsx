import React, { useState } from 'react';
import {
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronDown,
  ChevronUp,
  Check,
  Copy,
} from 'lucide-react';
import {
  EXAMPLE_MOBILE_WEBHOOK_URL,
  MACRODROID_SUPPORTED_ACTIONS,
  getMobileWebhookUrl,
  setMobileWebhookUrl,
  testMobileWebhookBridge,
  type MobileBridgeTestResult,
} from '../lib/automationBridge';
import { haptics } from '../lib/haptics';

export const MobileAutomationBridgeCard: React.FC = () => {
  const [urlInput, setUrlInput] = useState<string>(() => getMobileWebhookUrl());
  const [showGuide, setShowGuide] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<MobileBridgeTestResult | null>(null);
  const [copiedAction, setCopiedAction] = useState<string | null>(null);

  const handleSave = () => {
    const res = setMobileWebhookUrl(urlInput);
    if (!res.ok) {
      haptics.error();
      setSaveError(res.error || 'Invalid Mobile Webhook Base URL.');
      setSaveMessage(null);
      return;
    }
    setUrlInput(res.value);
    setSaveError(null);
    setSaveMessage(
      res.value
        ? 'Mobile Automation Webhook URL saved.'
        : 'Mobile Automation Webhook URL cleared.'
    );
    haptics.success();
    window.setTimeout(() => setSaveMessage(null), 2400);
  };

  const handleTest = async () => {
    haptics.light();
    setTesting(true);
    setSaveError(null);
    const result = await testMobileWebhookBridge(urlInput);
    setTestResult(result);
    setTesting(false);
    if (result.online) haptics.success();
    else haptics.error();
  };

  const handleCopyActionName = (actionName: string) => {
    haptics.light();
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(actionName);
    }
    setCopiedAction(actionName);
    window.setTimeout(() => {
      setCopiedAction((prev) => (prev === actionName ? null : prev));
    }, 1400);
  };

  return (
    <div className="rounded-3xl clay-card p-4 space-y-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#C94B30] shrink-0">
            <Smartphone size={16} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#1F1B18]">
              Mobile Automation Bridge (MacroDroid / Tasker)
            </p>
            <p className="text-xs text-[#6B6259] mt-0.5">
              Native app launcher, torch, volume, brightness, Wi-Fi, Bluetooth &amp; lock screen
            </p>
          </div>
        </div>
      </div>

      {/* Webhook Base URL Field */}
      <div className="space-y-1.5">
        <label className="block text-[11px] font-medium text-[#6B6259]">
          Webhook Base URL
        </label>
        <input
          type="url"
          value={urlInput}
          onChange={(e) => {
            setUrlInput(e.target.value);
            setSaveError(null);
          }}
          placeholder={EXAMPLE_MOBILE_WEBHOOK_URL}
          className="w-full min-h-[44px] rounded-2xl clay-inset px-3.5 text-xs font-mono text-[#1F1B18] placeholder-[#8A8075] outline-none"
        />
        <p className="text-[11px] text-[#7D7369] leading-relaxed">
          Supports MacroDroid Cloud (<code className="font-mono">https://trigger.macrodroid.com/YOUR_DEVICE_ID</code>) or local Tasker HTTP Server (<code className="font-mono">http://127.0.0.1:8080</code>).
        </p>
      </div>

      {saveError && <p className="text-xs font-medium text-[#B93232]">{saveError}</p>}
      {saveMessage && (
        <p className="text-xs font-medium text-[#2C6E63] flex items-center gap-1.5">
          <Check size={13} />
          <span>{saveMessage}</span>
        </p>
      )}

      {/* Save + Test Mobile Bridge Buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleSave}
          className="min-h-[44px] rounded-2xl clay-btn-soft text-xs font-semibold text-[#1F1B18]"
        >
          Save Webhook
        </button>
        <button
          type="button"
          onClick={() => void handleTest()}
          disabled={testing}
          className="min-h-[44px] rounded-2xl clay-btn-teal text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60"
        >
          {testing ? <Loader2 size={14} className="animate-spin" /> : null}
          <span>{testing ? 'Testing...' : 'Test Mobile Bridge'}</span>
        </button>
      </div>

      {/* Test Result Banner */}
      {testResult && (
        <div
          className={`rounded-2xl px-3.5 py-2.5 text-xs flex items-start gap-2 ${
            testResult.online
              ? 'bg-[#EAF5F2] border border-[#A6D3C9] text-[#1E5950]'
              : 'bg-[#FDF1EE] border border-[#E5B0A4] text-[#8E2A1C]'
          }`}
        >
          {testResult.online ? (
            <CheckCircle2 size={15} className="shrink-0 mt-0.5 text-[#2C6E63]" />
          ) : (
            <AlertCircle size={15} className="shrink-0 mt-0.5 text-[#C94B30]" />
          )}
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{testResult.message}</p>
            {testResult.endpointUrl && (
              <p className="text-[10px] font-mono opacity-80 truncate mt-0.5">
                {testResult.endpointUrl}
              </p>
            )}
            {!testResult.online && testResult.error && (
              <p className="text-[11px] mt-0.5 leading-relaxed opacity-90">{testResult.error}</p>
            )}
          </div>
        </div>
      )}

      {/* Quick Setup Guide & Action Reference */}
      <button
        type="button"
        onClick={() => {
          haptics.light();
          setShowGuide((v) => !v);
        }}
        className="w-full min-h-[38px] px-3 rounded-xl bg-[#EDE7DC]/60 text-xs font-medium text-[#5E544B] hover:text-[#1F1B18] flex items-center justify-between transition-colors"
      >
        <span>MacroDroid / Tasker Setup &amp; Exact Action Names</span>
        {showGuide ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      {showGuide && (
        <div className="rounded-2xl clay-inset px-3.5 py-3 text-[11px] text-[#4E453D] space-y-2.5 leading-relaxed">
          <ol className="space-y-1.5 list-decimal list-inside">
            <li>
              In <strong>MacroDroid</strong>, add a macro with trigger <strong>Webhook (Url)</strong> and copy your base URL (<code className="font-mono">https://trigger.macrodroid.com/YOUR_DEVICE_ID</code>) into the field above.
            </li>
            <li>
              JARVIS calls <code className="font-mono">${'{webhookUrl}'}/${'{action}'}?value=${'{value}'}</code> automatically when you ask to toggle torch, set volume/brightness, lock screen, or run custom macros.
            </li>
            <li>
              Create matching Webhook identifiers for any of these <strong>12 exact action names</strong> (tap any action to copy):
            </li>
          </ol>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-1">
            {MACRODROID_SUPPORTED_ACTIONS.map((act) => {
              const isCopied = copiedAction === act;
              return (
                <button
                  key={act}
                  type="button"
                  onClick={() => handleCopyActionName(act)}
                  className="rounded-xl bg-[#F6F2EA] hover:bg-[#EFE9DD] border border-[#1F1B18]/[0.07] px-2.5 py-1.5 text-[11px] font-mono text-[#1F1B18] flex items-center justify-between gap-1.5 transition-colors"
                  title={`Copy ${act}`}
                >
                  <span className="truncate">{act}</span>
                  {isCopied ? (
                    <Check size={11} className="text-[#2C6E63] shrink-0" />
                  ) : (
                    <Copy size={11} className="text-[#8A8075] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[#1F1B18]/[0.08] space-y-1.5">
            <p className="font-semibold text-[#1F1B18]">
              Zero-Tap Native App Launching (<code className="font-mono">open_app</code>)
            </p>
            <p>
              Create <strong>one</strong> MacroDroid macro with Webhook identifier <code className="font-mono">open_app</code>. JARVIS automatically sends both <code className="font-mono">?value=youtube</code> (app name) and <code className="font-mono">&amp;package=com.google.android.youtube</code> (Android package ID).
            </p>
            <p>
              Set the macro action to <strong>Launch Application &rarr; By Package Name &rarr; <code className="font-mono">{'{lv=package}'}</code></strong> (or match <code className="font-mono">{'{lv=value}'}</code>). If an app is missing, return <code className="font-mono">not_installed</code> as the HTTP response so JARVIS tells you directly—never Chrome web.
            </p>
          </div>
        </div>
      )}

      {/* Android Background & Instant Auto-Listen Guide */}
      <div className="rounded-2xl clay-inset px-3.5 py-3 text-[11px] text-[#4E453D] space-y-2 leading-relaxed">
        <p className="font-semibold text-[#1F1B18]">
          Android Background &amp; Instant Auto-Listen Guide
        </p>
        <p>
          1. On Android, open <strong>App Info &rarr; Battery &rarr; Unrestricted</strong> (for Chrome/Browser or JARVIS APK) so the OS does not kill the microphone or Wake Lock in the background.
        </p>
        <p>
          2. In <strong>MacroDroid</strong>, use an <strong>Open Website / URL</strong> action pointing to either launch link below for instant hands-free activation without tapping:
        </p>
        <div className="space-y-1.5 pt-0.5">
          {[
            {
              label: 'Instant Auto-Listen',
              url:
                typeof window !== 'undefined'
                  ? `${window.location.origin}/?listen=true`
                  : '/?listen=true',
            },
            {
              label: 'Instant Live Voice Call',
              url:
                typeof window !== 'undefined'
                  ? `${window.location.origin}/?live=true`
                  : '/?live=true',
            },
          ].map((entry) => {
            const isCopied = copiedAction === entry.url;
            return (
              <button
                key={entry.label}
                type="button"
                onClick={() => handleCopyActionName(entry.url)}
                className="w-full rounded-xl bg-[#F6F2EA] hover:bg-[#EFE9DD] border border-[#1F1B18]/[0.07] px-2.5 py-2 text-left flex items-center justify-between gap-2 transition-colors"
              >
                <div className="min-w-0">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B6259]">
                    {entry.label}
                  </span>
                  <span className="block text-[11px] font-mono text-[#1F1B18] truncate">
                    {entry.url}
                  </span>
                </div>
                {isCopied ? (
                  <Check size={13} className="text-[#2C6E63] shrink-0" />
                ) : (
                  <Copy size={13} className="text-[#8A8075] shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
