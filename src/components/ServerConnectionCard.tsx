import React, { useState } from 'react';
import {
  Server,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Loader2,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_NATIVE_BACKEND_URL,
  checkBackendHealth,
  clearCustomApiKey,
  getCustomApiKey,
  getCustomBackendUrl,
  isNativeApp,
  setCustomApiKey,
  setCustomBackendUrl,
  type BackendHealthResult,
} from '../lib/apiConfig';
import { haptics } from '../lib/haptics';

export const ServerConnectionCard: React.FC = () => {
  const native = isNativeApp();

  // Gemini API Key state
  const [apiKeyInput, setApiKeyInput] = useState<string>(() => getCustomApiKey());
  const [savedApiKey, setSavedApiKey] = useState<string>(() => getCustomApiKey());
  const [showApiKey, setShowApiKey] = useState(false);
  const [apiKeyError, setApiKeyError] = useState<string | null>(null);
  const [apiKeyNotice, setApiKeyNotice] = useState<string | null>(null);

  // Backend Server URL state
  const [urlInput, setUrlInput] = useState<string>(() => getCustomBackendUrl());
  const [savedUrl, setSavedUrl] = useState<string>(() => getCustomBackendUrl());
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<BackendHealthResult | null>(null);

  const effectiveDefault = native ? DEFAULT_NATIVE_BACKEND_URL : 'Current host (same origin)';

  const handleSaveApiKey = () => {
    haptics.light();
    setApiKeyError(null);
    setApiKeyNotice(null);
    const result = setCustomApiKey(apiKeyInput);
    if (!result.ok) {
      haptics.error();
      setApiKeyError(result.error || 'Invalid API key.');
      return;
    }
    setApiKeyInput(result.value);
    setSavedApiKey(result.value);
    setTestResult(null);
    setApiKeyNotice(result.value ? 'Custom Gemini API key saved on this device.' : 'Custom key cleared.');
    haptics.success();
  };

  const handleClearApiKey = () => {
    haptics.light();
    clearCustomApiKey();
    setApiKeyInput('');
    setSavedApiKey('');
    setShowApiKey(false);
    setApiKeyError(null);
    setApiKeyNotice('Custom key cleared. Using server default when available.');
    setTestResult(null);
  };

  const handleSaveUrl = () => {
    haptics.light();
    setValidationError(null);
    const result = setCustomBackendUrl(urlInput);
    if (!result.ok) {
      haptics.error();
      setValidationError(result.error || 'Invalid URL.');
      return;
    }
    setUrlInput(result.value);
    setSavedUrl(result.value);
    setTestResult(null);
    haptics.success();
  };

  const handleResetUrl = () => {
    haptics.light();
    setCustomBackendUrl('');
    setUrlInput('');
    setSavedUrl('');
    setValidationError(null);
    setTestResult(null);
  };

  const handleTestConnection = async () => {
    haptics.light();
    setValidationError(null);
    setIsTesting(true);
    try {
      const result = await checkBackendHealth(urlInput);
      setTestResult(result);
      if (result.ok) {
        haptics.success();
      } else {
        haptics.error();
      }
    } finally {
      setIsTesting(false);
    }
  };

  const hasSavedKey = savedApiKey.length > 0;
  const hasUnsavedKeyChanges = apiKeyInput.trim() !== savedApiKey;
  const hasUnsavedUrlChanges = urlInput.trim() !== savedUrl;

  return (
    <div className="space-y-4">
      {/* Gemini API Key Section */}
      <div className="rounded-3xl clay-card p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#DC5537] dark:text-[#F07A5B] shrink-0">
              <KeyRound size={16} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6]">Gemini API Key</p>
              <p className="text-xs text-[#6B6259] dark:text-[#A89C8E] truncate">
                Custom key for Vercel Live Voice, Camera &amp; fallback
              </p>
            </div>
          </div>

          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 flex items-center gap-1.5 ${
              hasSavedKey
                ? 'bg-emerald-500/12 dark:bg-emerald-500/18 text-emerald-800 dark:text-emerald-300 border border-emerald-600/20 dark:border-emerald-400/25'
                : 'bg-[#1F1B18]/[0.05] dark:bg-[#F4EEE6]/[0.08] text-[#6B6259] dark:text-[#A89C8E]'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                hasSavedKey ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-[#9A9085]'
              }`}
            />
            {hasSavedKey ? 'Custom key saved' : 'Server default'}
          </span>
        </div>

        <div className="space-y-2">
          <div className="relative flex items-center">
            <input
              type={showApiKey ? 'text' : 'password'}
              value={apiKeyInput}
              onChange={(e) => {
                setApiKeyInput(e.target.value);
                setApiKeyError(null);
                setApiKeyNotice(null);
              }}
              placeholder="Paste your Gemini API key (AIza...)"
              autoComplete="off"
              spellCheck={false}
              aria-label="Gemini API key"
              className="w-full min-h-[44px] pl-3.5 pr-11 rounded-2xl clay-inset text-xs text-[#1F1B18] dark:text-[#F4EEE6] placeholder:text-[#8E8479] dark:placeholder:text-[#8E8275] focus:outline-none font-mono"
            />
            <button
              type="button"
              onClick={() => {
                haptics.light();
                setShowApiKey((v) => !v);
              }}
              aria-label={showApiKey ? 'Hide Gemini API key' : 'Show Gemini API key'}
              className="absolute right-1.5 min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-[#6B6259] hover:text-[#1F1B18] dark:text-[#A89C8E] dark:hover:text-[#F4EEE6] transition-colors"
            >
              {showApiKey ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          {apiKeyError && (
            <p className="text-xs text-[#B93829] dark:text-[#F27D76] font-medium px-1">{apiKeyError}</p>
          )}
          {apiKeyNotice && !apiKeyError && (
            <p className="text-xs text-emerald-800 dark:text-emerald-300 font-medium px-1">{apiKeyNotice}</p>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSaveApiKey}
              disabled={!apiKeyInput.trim() || (!hasUnsavedKeyChanges && hasSavedKey)}
              className="flex-1 min-h-[42px] px-4 rounded-2xl clay-btn-primary text-xs font-semibold disabled:opacity-55"
            >
              Save Key
            </button>
            <button
              type="button"
              onClick={handleClearApiKey}
              disabled={!hasSavedKey && !apiKeyInput}
              className="min-h-[42px] px-3.5 rounded-2xl clay-btn-soft text-xs font-semibold text-[#5E544B] dark:text-[#C9BEB0] flex items-center justify-center gap-1.5 disabled:opacity-45"
            >
              <Trash2 size={13} />
              <span>Clear</span>
            </button>
          </div>

          <p className="text-[11px] text-[#7A7066] dark:text-[#9A8E80] leading-relaxed px-0.5">
            Stored locally on this device only. Used as <span className="font-mono">x-gemini-api-key</span> for
            chat and directly for Voice Call &amp; Live Camera on Vercel.
          </p>
        </div>
      </div>

      {/* Backend Server Card */}
      <div className="rounded-3xl clay-card p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#2C6769] dark:text-[#63BEB9] shrink-0">
              <Server size={16} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6]">Backend Server</p>
              <p className="text-xs text-[#6B6259] dark:text-[#A89C8E] truncate">
                {native ? 'Android native cloud bridge' : 'Defaults to current host (same origin)'}
              </p>
            </div>
          </div>

          {savedUrl && (
            <button
              type="button"
              onClick={handleResetUrl}
              aria-label="Reset server URL to default"
              className="min-h-[36px] px-2.5 rounded-xl clay-btn-soft text-xs font-medium text-[#5E544B] dark:text-[#C9BEB0] flex items-center gap-1 shrink-0"
            >
              <RotateCcw size={12} />
              <span>Default</span>
            </button>
          )}
        </div>

        <div className="space-y-2">
          <input
            type="url"
            inputMode="url"
            value={urlInput}
            onChange={(e) => {
              setUrlInput(e.target.value);
              setValidationError(null);
            }}
            placeholder={effectiveDefault}
            aria-label="JARVIS backend server URL"
            className="w-full min-h-[44px] px-3.5 rounded-2xl clay-inset text-xs text-[#1F1B18] dark:text-[#F4EEE6] placeholder:text-[#8E8479] dark:placeholder:text-[#8E8275] focus:outline-none font-mono"
          />

          {validationError && (
            <p className="text-xs text-[#B93829] dark:text-[#F27D76] font-medium px-1">{validationError}</p>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={isTesting}
              className="flex-1 min-h-[42px] px-3.5 rounded-2xl clay-btn-soft text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {isTesting ? <Loader2 size={14} className="animate-spin" /> : null}
              <span>{isTesting ? 'Checking...' : 'Test Connection'}</span>
            </button>

            {hasUnsavedUrlChanges && (
              <button
                type="button"
                onClick={handleSaveUrl}
                className="min-h-[42px] px-4 rounded-2xl clay-btn-primary text-xs font-semibold shrink-0"
              >
                Save URL
              </button>
            )}
          </div>

          {testResult && (
            <div
              className={`rounded-2xl px-3.5 py-2.5 text-xs flex items-start gap-2 border ${
                testResult.ok
                  ? 'bg-emerald-500/12 dark:bg-emerald-500/16 text-emerald-900 dark:text-emerald-200 border-emerald-600/20 dark:border-emerald-400/25'
                  : 'bg-[#B93829]/10 dark:bg-[#2F1B18] text-[#9B2D20] dark:text-[#F5B4A8] border-[#B93829]/20 dark:border-[#6B332C]'
              }`}
            >
              {testResult.ok ? (
                <CheckCircle2 size={15} className="shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <AlertCircle size={15} className="shrink-0 mt-0.5 text-[#B93829] dark:text-[#F07A5B]" />
              )}
              <div className="min-w-0">
                <p className="font-semibold">
                  {testResult.ok
                    ? `Connected (${testResult.latencyMs}ms)`
                    : 'Connection issue'}
                </p>
                <p className="opacity-85 break-all mt-0.5">
                  {testResult.ok
                    ? testResult.apiConfigured
                      ? `${testResult.targetUrl} · ${
                          testResult.hasCustomKey
                            ? 'Using saved custom key'
                            : 'Server API key ready'
                        }`
                      : `${testResult.targetUrl} · Add a Gemini API key above or set GEMINI_API_KEY on Vercel`
                    : testResult.error || testResult.targetUrl}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
