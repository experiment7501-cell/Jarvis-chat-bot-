import React, { useMemo, useRef, useState } from 'react';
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
  Plus,
  Pencil,
  Trash2,
  Link2,
  Layers,
} from 'lucide-react';
import {
  EXAMPLE_SINGLE_MASTER_URL,
  MACRODROID_SUPPORTED_ACTIONS,
  detectWebhookUrlMode,
  getAppWebhooks,
  getMasterWebhookControlsApps,
  getMobileWebhookUrl,
  removeAppWebhook,
  saveAppWebhook,
  setMasterWebhookControlsApps,
  setMobileWebhookUrl,
  testMasterAppWebhook,
  testMobileWebhookBridge,
  testPerAppWebhook,
  type AppWebhookEntry,
  type MobileBridgeTestResult,
} from '../lib/automationBridge';
import { haptics } from '../lib/haptics';

const QUICK_APP_SUGGESTIONS = [
  'BGMI',
  'WhatsApp',
  'YouTube',
  'Instagram',
  'Spotify',
  'Free Fire',
] as const;

const MASTER_QUERY_PARAMS = [
  { key: 'action', desc: 'open_app or hardware action name (e.g. torch_on)' },
  { key: 'app', desc: 'Space-free app slug (e.g. bgmi, whatsapp, free_fire)' },
  { key: 'value', desc: 'Display app name or numeric level (0-100)' },
  { key: 'package', desc: 'Android package ID (e.g. com.pubg.imobile)' },
] as const;

export const MobileAutomationBridgeCard: React.FC = () => {
  // Section 1: Single Master Webhook URL (All Apps + Hardware)
  const [savedMasterUrl, setSavedMasterUrl] = useState<string>(() => getMobileWebhookUrl());
  const [urlInput, setUrlInput] = useState<string>(() => getMobileWebhookUrl());
  const [masterControlsApps, setMasterControlsApps] = useState<boolean>(() =>
    getMasterWebhookControlsApps()
  );
  const [showMasterGuide, setShowMasterGuide] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [testingPing, setTestingPing] = useState(false);
  const [testingMasterApp, setTestingMasterApp] = useState<string | null>(null);
  const [masterTestResult, setMasterTestResult] = useState<MobileBridgeTestResult | null>(null);

  // Section 2: Per-App Dedicated Webhook Overrides (Priority 1)
  const [appWebhooks, setAppWebhooks] = useState<AppWebhookEntry[]>(() => getAppWebhooks());
  const [appNameInput, setAppNameInput] = useState('');
  const [appUrlInput, setAppUrlInput] = useState('');
  const [appFormError, setAppFormError] = useState<string | null>(null);
  const [appFormMessage, setAppFormMessage] = useState<string | null>(null);
  const [testingAppId, setTestingAppId] = useState<string | null>(null);
  const [appTestResults, setAppTestResults] = useState<Record<string, MobileBridgeTestResult>>({});
  const appUrlInputRef = useRef<HTMLInputElement | null>(null);

  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const detectedMasterInfo = useMemo(() => detectWebhookUrlMode(urlInput), [urlInput]);
  const hasUnsavedMasterChanges = useMemo(() => {
    const trimmed = urlInput.trim();
    if (!trimmed && !savedMasterUrl) return false;
    const comparable =
      detectedMasterInfo.mode === 'full_single' || detectedMasterInfo.mode === 'device_base'
        ? detectedMasterInfo.cleanUrl
        : trimmed;
    return comparable !== savedMasterUrl;
  }, [urlInput, savedMasterUrl, detectedMasterInfo]);

  const persistValidMasterUrlIfChanged = (silent = false): string => {
    const trimmed = urlInput.trim();
    if (!trimmed) return '';
    const res = setMobileWebhookUrl(trimmed);
    if (res.ok && res.value) {
      setSavedMasterUrl(res.value);
      setUrlInput(res.value);
      setSaveError(null);
      if (!silent) {
        setSaveMessage(
          res.mode === 'full_single'
            ? 'Saved Single Master Webhook URL.'
            : 'Saved Device Base Webhook URL.'
        );
        window.setTimeout(() => setSaveMessage(null), 2600);
      }
      return res.value;
    }
    return trimmed;
  };

  const handleSaveMasterUrl = () => {
    const res = setMobileWebhookUrl(urlInput);
    if (!res.ok) {
      haptics.error();
      setSaveError(res.error || 'Invalid Master Webhook URL.');
      setSaveMessage(null);
      return;
    }
    setSavedMasterUrl(res.value);
    setUrlInput(res.value);
    setSaveError(null);
    setSaveMessage(
      res.value
        ? res.mode === 'full_single'
          ? 'Saved Single Master Webhook URL.'
          : 'Saved Device Base Webhook URL.'
        : 'Single Master Webhook URL cleared.'
    );
    haptics.success();
    window.setTimeout(() => setSaveMessage(null), 2600);
  };

  const handleToggleMasterApps = () => {
    const next = !masterControlsApps;
    setMasterControlsApps(next);
    setMasterWebhookControlsApps(next);
    haptics.light();
  };

  const handleTestMasterPing = async () => {
    haptics.light();
    setTestingPing(true);
    setSaveError(null);
    const activeUrl = persistValidMasterUrlIfChanged(true);
    const result = await testMobileWebhookBridge(activeUrl || urlInput);
    setMasterTestResult(result);
    setTestingPing(false);
    if (result.online) haptics.success();
    else haptics.error();
  };

  const handleTestMasterAppLaunch = async (appName: string) => {
    haptics.medium();
    setTestingMasterApp(appName);
    setSaveError(null);
    const activeUrl = persistValidMasterUrlIfChanged(true);
    const result = await testMasterAppWebhook(appName, activeUrl || urlInput);
    setMasterTestResult(result);
    setTestingMasterApp(null);
    if (result.online) haptics.success();
    else haptics.error();
  };

  const handleSelectSuggestion = (name: string) => {
    haptics.light();
    setAppNameInput(name);
    setAppFormError(null);
    appUrlInputRef.current?.focus();
  };

  const handleEditSavedApp = (entry: AppWebhookEntry) => {
    haptics.light();
    setAppNameInput(entry.appName);
    setAppUrlInput(entry.webhookUrl);
    setAppFormError(null);
    setAppFormMessage(`Editing ${entry.appName} — update the URL and tap Save.`);
    appUrlInputRef.current?.focus();
  };

  const handleAddAppWebhook = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const res = saveAppWebhook(appNameInput, appUrlInput);
    if (!res.ok || !res.entries || !res.entry) {
      haptics.error();
      setAppFormError(res.error || 'Could not save Per-App Webhook URL.');
      setAppFormMessage(null);
      return;
    }
    setAppWebhooks(res.entries);
    setAppNameInput('');
    setAppUrlInput('');
    setAppFormError(null);
    setAppFormMessage(`Saved Priority 1 override for ${res.entry.appName}.`);
    haptics.success();
    window.setTimeout(() => setAppFormMessage(null), 2600);
  };

  const handleRemoveAppWebhook = (entry: AppWebhookEntry) => {
    haptics.light();
    const next = removeAppWebhook(entry.id);
    setAppWebhooks(next);
    setAppTestResults((prev) => {
      const copy = { ...prev };
      delete copy[entry.id];
      return copy;
    });
  };

  const handleTestSavedApp = async (entry: AppWebhookEntry) => {
    haptics.medium();
    setTestingAppId(entry.id);
    const result = await testPerAppWebhook(entry.webhookUrl, entry.appName);
    setAppTestResults((prev) => ({ ...prev, [entry.id]: result }));
    setTestingAppId(null);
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

  return (
    <div className="rounded-3xl clay-card p-4 space-y-5">
      {/* Header */}
      <div className="flex items-start gap-2.5">
        <div className="w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#C94B30] dark:text-[#F07A5B] shrink-0">
          <Smartphone size={16} />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6]">
            Mobile Automation Bridge (MacroDroid / Tasker)
          </p>
          <p className="text-xs text-[#6B6259] dark:text-[#A89C8E] mt-0.5 leading-relaxed">
            Control all apps and hardware from one Single Master URL, or add dedicated Per-App URLs as first-priority overrides.
          </p>
        </div>
      </div>

      {/* Section 1: Single Master Webhook URL (All Apps + Hardware) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="jarvis-master-wh-url"
            className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] flex items-center gap-1.5"
          >
            <Layers size={13} className="text-[#2C6769] dark:text-[#63BEB9]" />
            <span>Single Master Webhook URL</span>
          </label>
          <span
            className={`text-[11px] whitespace-nowrap ${
              hasUnsavedMasterChanges
                ? 'font-medium text-[#C94B30] dark:text-[#F07A5B]'
                : savedMasterUrl
                  ? 'text-[#2C6E63] dark:text-[#63BEB9]'
                  : 'text-[#6B6259] dark:text-[#A89C8E]'
            }`}
          >
            {hasUnsavedMasterChanges
              ? 'Unsaved changes'
              : savedMasterUrl
                ? 'Saved · All apps & hardware'
                : 'All apps & hardware'}
          </span>
        </div>

        <div className="space-y-1.5">
          <input
            id="jarvis-master-wh-url"
            type="text"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={urlInput}
            onChange={(e) => {
              setUrlInput(e.target.value);
              setSaveError(null);
            }}
            placeholder={EXAMPLE_SINGLE_MASTER_URL}
            className="w-full min-h-[44px] rounded-2xl clay-inset px-3.5 text-xs font-mono text-[#1F1B18] dark:text-[#F4EEE6] placeholder-[#8A8075] dark:placeholder-[#8E8275] outline-none"
          />

          {/* Live Auto-Detected Format Readout (Unboxed quiet metadata) */}
          {urlInput.trim().length > 0 && (
            <p
              className={`text-[11px] leading-relaxed ${
                detectedMasterInfo.mode === 'invalid'
                  ? 'text-[#B93232] dark:text-[#F27D76]'
                  : 'text-[#2C6E63] dark:text-[#63BEB9]'
              }`}
            >
              Auto-detected: {detectedMasterInfo.summary}
            </p>
          )}
          {urlInput.trim().length === 0 && (
            <p className="text-[11px] text-[#7D7369] dark:text-[#9A8E80] leading-relaxed">
              Paste a Full Single URL (<code className="font-mono">.../YOUR_ID/jarvis</code>) or Device Base URL (<code className="font-mono">.../YOUR_ID</code>). Format is auto-detected.
            </p>
          )}
        </div>

        {/* Toggle: Control Unlisted Apps via Single Master Webhook */}
        <button
          type="button"
          role="switch"
          aria-checked={masterControlsApps}
          onClick={handleToggleMasterApps}
          className="w-full min-h-[48px] rounded-2xl clay-inset px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors"
        >
          <div className="min-w-0">
            <span className="block text-xs font-medium text-[#1F1B18] dark:text-[#F4EEE6]">
              Launch unlisted apps via Single Master URL
            </span>
            <span className="block text-[11px] text-[#6B6259] dark:text-[#A89C8E] mt-0.5 leading-snug">
              Per-App overrides below still run first; every other app falls back here.
            </span>
          </div>
          <span
            aria-hidden="true"
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
              masterControlsApps
                ? 'bg-[#2C6769] dark:bg-[#49A7A2]'
                : 'bg-[#CFC5B7] dark:bg-[#473D35]'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                masterControlsApps ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </span>
        </button>

        {saveError && <p className="text-xs font-medium text-[#B93232] dark:text-[#F27D76]">{saveError}</p>}
        {saveMessage && (
          <p className="text-xs font-medium text-[#2C6E63] dark:text-[#63BEB9] flex items-center gap-1.5">
            <Check size={13} />
            <span>{saveMessage}</span>
          </p>
        )}

        {/* Primary Master Actions */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleSaveMasterUrl}
            className="min-h-[44px] rounded-2xl clay-btn-teal text-xs font-semibold whitespace-nowrap"
          >
            Save Master URL
          </button>
          <button
            type="button"
            onClick={() => void handleTestMasterPing()}
            disabled={testingPing || testingMasterApp !== null}
            className="min-h-[44px] rounded-2xl clay-btn-soft text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-60"
          >
            {testingPing ? <Loader2 size={14} className="animate-spin" /> : null}
            <span>{testingPing ? 'Testing...' : 'Test Ping'}</span>
          </button>
        </div>

        {/* Live App Launch Verification via Master URL */}
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <span className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] whitespace-nowrap">
            Test app launch:
          </span>
          {(['BGMI', 'WhatsApp'] as const).map((sampleApp) => {
            const isTestingThis = testingMasterApp === sampleApp;
            return (
              <button
                key={sampleApp}
                type="button"
                disabled={testingPing || testingMasterApp !== null}
                onClick={() => void handleTestMasterAppLaunch(sampleApp)}
                className="min-h-[40px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60"
              >
                {isTestingThis ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <Play size={11} className="text-[#2C6769] dark:text-[#63BEB9]" />
                )}
                <span>Test {sampleApp}</span>
              </button>
            );
          })}
        </div>

        {masterTestResult && (
          <div
            className={`rounded-2xl px-3.5 py-2.5 text-xs flex items-start gap-2 ${
              masterTestResult.online
                ? 'bg-[#EAF5F2] dark:bg-[#192F2B] border border-[#A6D3C9] dark:border-[#2F5E56] text-[#1E5950] dark:text-[#84D8CE]'
                : 'bg-[#FDF1EE] dark:bg-[#2F1B18] border border-[#E5B0A4] dark:border-[#6B332C] text-[#8E2A1C] dark:text-[#F5B4A8]'
            }`}
          >
            {masterTestResult.online ? (
              <CheckCircle2 size={15} className="shrink-0 mt-0.5 text-[#2C6E63] dark:text-[#63BEB9]" />
            ) : (
              <AlertCircle size={15} className="shrink-0 mt-0.5 text-[#C94B30] dark:text-[#F07A5B]" />
            )}
            <div className="min-w-0 flex-1">
              <p className="font-semibold tabular-nums">{masterTestResult.message}</p>
              {masterTestResult.endpointUrl && (
                <p className="text-[10px] font-mono opacity-80 truncate mt-0.5">
                  {masterTestResult.endpointUrl}
                </p>
              )}
              {masterTestResult.error && (
                <p className="text-[11px] mt-0.5 leading-relaxed opacity-90">{masterTestResult.error}</p>
              )}
            </div>
          </div>
        )}

        {/* Collapsible Single Master MacroDroid Setup Guide */}
        <button
          type="button"
          onClick={() => {
            haptics.light();
            setShowMasterGuide((v) => !v);
          }}
          className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#EDE7DC]/60 dark:bg-[#2A231E] text-xs font-medium text-[#5E544B] hover:text-[#1F1B18] dark:text-[#C9BEB0] dark:hover:text-[#F4EEE6] flex items-center justify-between gap-2 transition-colors"
        >
          <span className="truncate">Single Master MacroDroid Setup &amp; Query Keys</span>
          {showMasterGuide ? <ChevronUp size={14} className="shrink-0" /> : <ChevronDown size={14} className="shrink-0" />}
        </button>

        {showMasterGuide && (
          <div className="rounded-2xl clay-inset px-3.5 py-3 text-[11px] text-[#4E453D] dark:text-[#D4C9BC] space-y-3 leading-relaxed">
            <div className="space-y-1">
              <p className="font-semibold text-[#1F1B18] dark:text-[#F4EEE6]">
                1. Create One Master Macro in MacroDroid
              </p>
              <p>
                Add Trigger <strong>Webhook (Url)</strong> named <code className="font-mono">jarvis</code> and paste its full URL above. JARVIS sends these query parameters (tap any key to copy its MacroDroid local variable):
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {MASTER_QUERY_PARAMS.map((param) => {
                const token = `[lv=${param.key}]`;
                const isCopied = copiedToken === token;
                return (
                  <button
                    key={param.key}
                    type="button"
                    onClick={() => handleCopyToken(token)}
                    className="min-h-[44px] rounded-xl bg-[#F6F2EA] hover:bg-[#EFE9DD] dark:bg-[#231E1A] dark:hover:bg-[#2D2621] border border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.1] px-2.5 py-2 text-left flex items-center justify-between gap-2 transition-colors"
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

            <p className="text-[11px] text-[#5E544B] dark:text-[#C9BEB0]">
              <strong>Reliability Tip:</strong> Inside your single macro, check{' '}
              <code className="font-mono">[lv=action] = open_app</code> and match{' '}
              <code className="font-mono">[lv=app]</code> (space-free lowercase like{' '}
              <code className="font-mono">bgmi</code>, <code className="font-mono">whatsapp</code>,{' '}
              <code className="font-mono">free_fire</code>) with{' '}
              <strong>Launch Application &rarr; Select Application</strong> so Android never falls back to the Phone app.
            </p>

            <div className="space-y-1.5 pt-1 border-t border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.08]">
              <p className="font-semibold text-[#1F1B18] dark:text-[#F4EEE6]">
                2. Supported Hardware Action Values ({MACRODROID_SUPPORTED_ACTIONS.length})
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {MACRODROID_SUPPORTED_ACTIONS.map((act) => {
                  const isCopied = copiedToken === act;
                  return (
                    <button
                      key={act}
                      type="button"
                      onClick={() => handleCopyToken(act)}
                      className="min-h-[38px] rounded-xl bg-[#F6F2EA] hover:bg-[#EFE9DD] dark:bg-[#231E1A] dark:hover:bg-[#2D2621] border border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.1] px-2.5 py-1.5 text-[11px] font-mono text-[#1F1B18] dark:text-[#F4EEE6] flex items-center justify-between gap-1.5 transition-colors"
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
      </div>

      {/* Hairline Divider */}
      <div className="border-t border-[#1F1B18]/[0.08] dark:border-[#F4EEE6]/[0.1]" />

      {/* Section 2: Dedicated Per-App Webhook Overrides (Priority 1) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] flex items-center gap-1.5">
            <Link2 size={13} className="text-[#2C6769] dark:text-[#63BEB9]" />
            <span>Per-App Webhook Overrides</span>
          </p>
          <span className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] tabular-nums whitespace-nowrap">
            Priority 1 · {appWebhooks.length} saved
          </span>
        </div>

        {/* Quick-Fill App Name Buttons */}
        <div className="flex flex-wrap gap-1.5">
          {QUICK_APP_SUGGESTIONS.map((name) => {
            const isSelected = appNameInput.trim().toLowerCase() === name.toLowerCase();
            return (
              <button
                key={name}
                type="button"
                onClick={() => handleSelectSuggestion(name)}
                className={`min-h-[40px] px-3 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'clay-btn-teal'
                    : 'clay-btn-soft text-[#1F1B18] dark:text-[#F4EEE6]'
                }`}
              >
                {name}
              </button>
            );
          })}
        </div>

        {/* Add Per-App Webhook Override Form */}
        <form onSubmit={handleAddAppWebhook} className="space-y-2.5">
          <div className="space-y-1">
            <label
              htmlFor="jarvis-app-wh-name"
              className="block text-[11px] font-medium text-[#6B6259] dark:text-[#A89C8E]"
            >
              App Name
            </label>
            <input
              id="jarvis-app-wh-name"
              type="text"
              value={appNameInput}
              onChange={(e) => {
                setAppNameInput(e.target.value);
                setAppFormError(null);
              }}
              placeholder="e.g. BGMI, WhatsApp, YouTube, Instagram"
              className="w-full min-h-[44px] rounded-2xl clay-inset px-3.5 text-xs text-[#1F1B18] dark:text-[#F4EEE6] placeholder-[#8A8075] dark:placeholder-[#8E8275] outline-none"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="jarvis-app-wh-url"
              className="block text-[11px] font-medium text-[#6B6259] dark:text-[#A89C8E]"
            >
              Dedicated Webhook URL or Trigger Name
            </label>
            <input
              ref={appUrlInputRef}
              id="jarvis-app-wh-url"
              type="text"
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={appUrlInput}
              onChange={(e) => {
                setAppUrlInput(e.target.value);
                setAppFormError(null);
              }}
              placeholder="https://trigger.macrodroid.com/YOUR_ID/bgmi or bgmi"
              className="w-full min-h-[44px] rounded-2xl clay-inset px-3.5 text-xs font-mono text-[#1F1B18] dark:text-[#F4EEE6] placeholder-[#8A8075] dark:placeholder-[#8E8275] outline-none"
            />
            <p className="text-[11px] text-[#7D7369] dark:text-[#9A8E80] leading-relaxed">
              Runs before the Single Master URL. Type just the trigger name (like <code className="font-mono">bgmi</code>) if your Master URL is saved above.
            </p>
          </div>

          {appFormError && (
            <p className="text-xs font-medium text-[#B93232] dark:text-[#F27D76]">{appFormError}</p>
          )}
          {appFormMessage && (
            <p className="text-xs font-medium text-[#2C6E63] dark:text-[#63BEB9] flex items-center gap-1.5">
              <Check size={13} />
              <span>{appFormMessage}</span>
            </p>
          )}

          <button
            type="submit"
            className="w-full min-h-[44px] rounded-2xl clay-btn-soft text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Plus size={14} />
            <span>Add Per-App Override</span>
          </button>
        </form>

        {/* Saved Per-App Overrides List */}
        {appWebhooks.length > 0 ? (
          <div className="space-y-2 pt-1">
            {appWebhooks.map((entry) => {
              const rowResult = appTestResults[entry.id];
              const isTestingRow = testingAppId === entry.id;
              return (
                <div
                  key={entry.id}
                  className="rounded-2xl clay-inset px-3.5 py-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                        {entry.appName}
                      </p>
                      <p className="text-[10px] font-mono text-[#6B6259] dark:text-[#A89C8E] truncate mt-0.5">
                        {entry.webhookUrl}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={isTestingRow}
                        onClick={() => void handleTestSavedApp(entry)}
                        aria-label={`Test ${entry.appName} webhook`}
                        className="min-h-[44px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60"
                      >
                        {isTestingRow ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : (
                          <Play size={11} className="text-[#2C6769] dark:text-[#63BEB9]" />
                        )}
                        <span>Test</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditSavedApp(entry)}
                        aria-label={`Edit ${entry.appName} webhook`}
                        className="min-h-[44px] min-w-[44px] rounded-xl clay-btn-soft text-[#7D7369] hover:text-[#2C6769] dark:text-[#9A8E80] dark:hover:text-[#63BEB9] flex items-center justify-center transition-colors"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveAppWebhook(entry)}
                        aria-label={`Remove ${entry.appName} webhook`}
                        className="min-h-[44px] min-w-[44px] rounded-xl clay-btn-soft text-[#7D7369] hover:text-[#B93232] dark:text-[#9A8E80] dark:hover:text-[#F27D76] flex items-center justify-center transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {rowResult && (
                    <div
                      className={`text-[11px] flex items-start gap-1.5 pt-1 border-t border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.08] ${
                        rowResult.online
                          ? 'text-[#1E5950] dark:text-[#84D8CE]'
                          : 'text-[#8E2A1C] dark:text-[#F5B4A8]'
                      }`}
                    >
                      {rowResult.online ? (
                        <CheckCircle2 size={13} className="shrink-0 mt-0.5 text-[#2C6E63] dark:text-[#63BEB9]" />
                      ) : (
                        <AlertCircle size={13} className="shrink-0 mt-0.5 text-[#C94B30] dark:text-[#F07A5B]" />
                      )}
                      <div className="min-w-0">
                        <p className="font-medium tabular-nums">{rowResult.message}</p>
                        {rowResult.error && (
                          <p className="opacity-85 mt-0.5 leading-relaxed">{rowResult.error}</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl clay-inset px-3.5 py-3 text-[11px] text-[#5E544B] dark:text-[#C9BEB0] leading-relaxed">
            Optional: Add a dedicated Webhook URL for any specific app to trigger it directly first—without conditional rules.
          </div>
        )}
      </div>

      {/* Android Background & Instant Auto-Listen Guide */}
      <div className="rounded-2xl clay-inset px-3.5 py-3 text-[11px] text-[#4E453D] dark:text-[#D4C9BC] space-y-2 leading-relaxed">
        <p className="font-semibold text-[#1F1B18] dark:text-[#F4EEE6]">
          Android Background &amp; Instant Auto-Listen Links
        </p>
        <p>
          Set <strong>App Info &rarr; Battery &rarr; Unrestricted</strong> on Android, or trigger these URLs from MacroDroid for instant hands-free listening:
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
            const isCopied = copiedToken === entry.url;
            return (
              <button
                key={entry.label}
                type="button"
                onClick={() => handleCopyToken(entry.url)}
                className="w-full min-h-[44px] rounded-xl bg-[#F6F2EA] hover:bg-[#EFE9DD] dark:bg-[#231E1A] dark:hover:bg-[#2D2621] border border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.1] px-2.5 py-2 text-left flex items-center justify-between gap-2 transition-colors"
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
