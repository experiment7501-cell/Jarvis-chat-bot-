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
  Play,
} from 'lucide-react';
import {
  EXAMPLE_MOBILE_WEBHOOK_URL,
  MACRODROID_SUPPORTED_ACTIONS,
  getMobileWebhookUrl,
  getUseMacroDroidForApps,
  setMobileWebhookUrl,
  setUseMacroDroidForApps,
  testMacroDroidAppLaunch,
  testMobileWebhookBridge,
  type MobileBridgeTestResult,
} from '../lib/automationBridge';
import { haptics } from '../lib/haptics';

export const MobileAutomationBridgeCard: React.FC = () => {
  const [urlInput, setUrlInput] = useState<string>(() => getMobileWebhookUrl());
  const [useMacroDroidApps, setUseMacroDroidApps] = useState<boolean>(() =>
    getUseMacroDroidForApps()
  );
  const [showGuide, setShowGuide] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [testingApp, setTestingApp] = useState<'whatsapp' | 'bgmi' | null>(null);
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

  const handleToggleMacroDroidApps = () => {
    haptics.light();
    const next = !useMacroDroidApps;
    setUseMacroDroidApps(next);
    setUseMacroDroidForApps(next);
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

  const handleTestAppLaunch = async (target: 'whatsapp' | 'bgmi') => {
    haptics.medium();
    setTestingApp(target);
    setSaveError(null);
    const pkg = target === 'bgmi' ? 'com.pubg.imobile' : 'com.whatsapp';
    const label = target === 'bgmi' ? 'BGMI' : 'WhatsApp';
    const result = await testMacroDroidAppLaunch(pkg, label, urlInput);
    setTestResult(result);
    setTestingApp(null);
    if (result.online) haptics.success();
    else haptics.error();
  };

  const handleCopyToken = (token: string) => {
    haptics.light();
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(token);
    }
    setCopiedAction(token);
    window.setTimeout(() => {
      setCopiedAction((prev) => (prev === token ? null : prev));
    }, 1400);
  };

  return (
    <div className="rounded-3xl clay-card p-4 space-y-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#C94B30] dark:text-[#F07A5B] shrink-0">
            <Smartphone size={16} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6]">
              Mobile Automation Bridge (MacroDroid / Tasker)
            </p>
            <p className="text-xs text-[#6B6259] dark:text-[#A89C8E] mt-0.5">
              Torch, volume, brightness, Wi-Fi, Bluetooth, lock screen &amp; OS game launcher
            </p>
          </div>
        </div>
      </div>

      {/* Independent Toggle: Direct Native Links (No MacroDroid) vs MacroDroid open_app */}
      <div className="rounded-2xl clay-inset px-3.5 py-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6]">
            Use MacroDroid to Launch Apps (<code className="font-mono">open_app</code>)
          </p>
          <p className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] mt-0.5 leading-relaxed">
            <strong>OFF (Default):</strong> WhatsApp, YouTube, Instagram, Spotify &amp; 30+ apps open directly without MacroDroid. Turn <strong>ON</strong> after verifying <code className="font-mono">[lv=package]</code> below to launch games like BGMI.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={useMacroDroidApps}
          onClick={handleToggleMacroDroidApps}
          className={`w-12 h-7 rounded-full p-1 transition-colors duration-150 shrink-0 flex items-center ${
            useMacroDroidApps ? 'clay-btn-teal justify-end' : 'bg-[#DED6C9] dark:bg-[#2F2823] justify-start'
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-[#FFFDF9] dark:bg-[#F4EEE6] shadow-sm" />
        </button>
      </div>

      {/* Webhook Base URL Field */}
      <div className="space-y-1.5">
        <label className="block text-[11px] font-medium text-[#6B6259] dark:text-[#A89C8E]">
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
          className="w-full min-h-[44px] rounded-2xl clay-inset px-3.5 text-xs font-mono text-[#1F1B18] dark:text-[#F4EEE6] placeholder-[#8A8075] dark:placeholder-[#8E8275] outline-none"
        />
        <p className="text-[11px] text-[#7D7369] dark:text-[#9A8E80] leading-relaxed">
          Supports MacroDroid Cloud (<code className="font-mono">https://trigger.macrodroid.com/YOUR_DEVICE_ID</code>) or local Tasker HTTP Server (<code className="font-mono">http://127.0.0.1:8080</code>).
        </p>
      </div>

      {saveError && <p className="text-xs font-medium text-[#B93232] dark:text-[#F27D76]">{saveError}</p>}
      {saveMessage && (
        <p className="text-xs font-medium text-[#2C6E63] dark:text-[#63BEB9] flex items-center gap-1.5">
          <Check size={13} />
          <span>{saveMessage}</span>
        </p>
      )}

      {/* Save + Test Mobile Bridge Buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleSave}
          className="min-h-[44px] rounded-2xl clay-btn-soft text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6]"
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
          <span>{testing ? 'Testing...' : 'Test Bridge'}</span>
        </button>
      </div>

      {/* 1-Tap Live open_app Diagnostic Tester (WhatsApp & BGMI) */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={testingApp !== null}
          onClick={() => void handleTestAppLaunch('whatsapp')}
          className="min-h-[38px] rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] flex items-center justify-center gap-1.5 disabled:opacity-60"
        >
          {testingApp === 'whatsapp' ? (
            <Loader2 size={12} className="animate-spin" />
          ) : (
            <Play size={11} className="text-[#2C6769] dark:text-[#63BEB9]" />
          )}
          <span>Test WhatsApp</span>
        </button>
        <button
          type="button"
          disabled={testingApp !== null}
          onClick={() => void handleTestAppLaunch('bgmi')}
          className="min-h-[38px] rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] flex items-center justify-center gap-1.5 disabled:opacity-60"
        >
          {testingApp === 'bgmi' ? (
            <Loader2 size={12} className="animate-spin" />
          ) : (
            <Play size={11} className="text-[#C94B30] dark:text-[#F07A5B]" />
          )}
          <span>Test BGMI</span>
        </button>
      </div>

      {/* Test Result Banner */}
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
            <p className="font-semibold">{testResult.message}</p>
            {testResult.endpointUrl && (
              <p className="text-[10px] font-mono opacity-80 truncate mt-0.5">
                {testResult.endpointUrl}
              </p>
            )}
            {testResult.error && (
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
        className="w-full min-h-[38px] px-3 rounded-xl bg-[#EDE7DC]/60 dark:bg-[#2A231E] text-xs font-medium text-[#5E544B] hover:text-[#1F1B18] dark:text-[#C9BEB0] dark:hover:text-[#F4EEE6] flex items-center justify-between transition-colors"
      >
        <span>30-Second MacroDroid Setup (Fix Phone App &amp; BGMI)</span>
        {showGuide ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      {showGuide && (
        <div className="rounded-2xl clay-inset px-3.5 py-3 text-[11px] text-[#4E453D] dark:text-[#D4C9BC] space-y-3 leading-relaxed">
          <div className="space-y-2">
            <p className="font-semibold text-[#1F1B18] dark:text-[#F4EEE6]">
              Fix <code className="font-mono">open_app</code> so BGMI &amp; Games Open Directly (Never Phone App!)
            </p>
            <ol className="space-y-1.5 list-decimal list-inside">
              <li>
                Open your <strong>open_app</strong> macro in MacroDroid &rarr; Trigger: <strong>Webhook (Url)</strong> with identifier <code className="font-mono">open_app</code>.
              </li>
              <li>
                Inside that Webhook trigger, add a local String variable named <code className="font-mono">package</code> (or let MacroDroid auto-create query parameter <code className="font-mono">package</code>).
              </li>
              <li>
                Set the Action to <strong>Applications &rarr; Launch Application &rarr; Enter Package Name</strong> and paste <code className="font-mono font-bold text-[#C94B30] dark:text-[#F07A5B]">[lv=package]</code> (use <strong>square brackets</strong>, NOT curly braces!).
              </li>
              <li>
                Tap <strong>Test BGMI</strong> above — once BGMI opens, switch <strong>Use MacroDroid to Launch Apps</strong> ON.
              </li>
            </ol>

            {/* Quick Copy Chips for exact MacroDroid tokens */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {['open_app', 'package', '[lv=package]'].map((tok) => {
                const isCopied = copiedAction === tok;
                return (
                  <button
                    key={tok}
                    type="button"
                    onClick={() => handleCopyToken(tok)}
                    className="rounded-xl bg-[#F6F2EA] hover:bg-[#EFE9DD] dark:bg-[#231E1A] dark:hover:bg-[#2D2621] border border-[#1F1B18]/[0.08] dark:border-[#F4EEE6]/[0.1] px-2.5 py-1.5 text-[11px] font-mono font-semibold text-[#1F1B18] dark:text-[#F4EEE6] inline-flex items-center gap-1.5"
                  >
                    <span>{tok}</span>
                    {isCopied ? (
                      <Check size={11} className="text-[#2C6E63] dark:text-[#63BEB9]" />
                    ) : (
                      <Copy size={11} className="text-[#8A8075] dark:text-[#8E8275]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-[#1F1B18]/[0.08] dark:border-[#F4EEE6]/[0.1] space-y-1.5">
            <p className="font-semibold text-[#1F1B18] dark:text-[#F4EEE6]">
              All 12 Supported Hardware &amp; OS Action Names (Tap to Copy)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-0.5">
              {MACRODROID_SUPPORTED_ACTIONS.map((act) => {
                const isCopied = copiedAction === act;
                return (
                  <button
                    key={act}
                    type="button"
                    onClick={() => handleCopyToken(act)}
                    className="rounded-xl bg-[#F6F2EA] hover:bg-[#EFE9DD] dark:bg-[#231E1A] dark:hover:bg-[#2D2621] border border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.1] px-2.5 py-1.5 text-[11px] font-mono text-[#1F1B18] dark:text-[#F4EEE6] flex items-center justify-between gap-1.5 transition-colors"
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
        </div>
      )}

      {/* Android Background & Instant Auto-Listen Guide */}
      <div className="rounded-2xl clay-inset px-3.5 py-3 text-[11px] text-[#4E453D] dark:text-[#D4C9BC] space-y-2 leading-relaxed">
        <p className="font-semibold text-[#1F1B18] dark:text-[#F4EEE6]">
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
                onClick={() => handleCopyToken(entry.url)}
                className="w-full rounded-xl bg-[#F6F2EA] hover:bg-[#EFE9DD] dark:bg-[#231E1A] dark:hover:bg-[#2D2621] border border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.1] px-2.5 py-2 text-left flex items-center justify-between gap-2 transition-colors"
              >
                <div className="min-w-0">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6B6259] dark:text-[#A89C8E]">
                    {entry.label}
                  </span>
                  <span className="block text-[11px] font-mono text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                    {entry.url}
                  </span>
                </div>
                {isCopied ? (
                  <Check size={13} className="text-[#2C6E63] dark:text-[#63BEB9] shrink-0" />
                ) : (
                  <Copy size={13} className="text-[#8A8075] dark:text-[#8E8275] shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
