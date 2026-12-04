import React, { useState } from 'react';
import { KeyRound, Eye, EyeOff, Trash2, Server, ChevronDown, ChevronUp } from 'lucide-react';
import {
  DEFAULT_NATIVE_BACKEND_URL,
  clearCustomApiKey,
  clearCustomBackendUrl,
  getCustomApiKey,
  getCustomBackendUrl,
  isNativeApp,
  setCustomApiKey,
  setCustomBackendUrl,
} from '../lib/apiConfig';
import { haptics } from '../lib/haptics';

export const GeminiApiKeyCard: React.FC = () => {
  const [apiKeyInput, setApiKeyInput] = useState<string>(() => getCustomApiKey());
  const [savedApiKey, setSavedApiKey] = useState<string>(() => getCustomApiKey());
  const [showApiKey, setShowApiKey] = useState(false);
  const [apiKeyError, setApiKeyError] = useState<string | null>(null);
  const [apiKeyNotice, setApiKeyNotice] = useState<string | null>(null);

  const [showServerConfig, setShowServerConfig] = useState<boolean>(() => Boolean(getCustomBackendUrl()));
  const [serverUrlInput, setServerUrlInput] = useState<string>(() => getCustomBackendUrl());
  const [savedServerUrl, setSavedServerUrl] = useState<string>(() => getCustomBackendUrl());
  const [serverUrlError, setServerUrlError] = useState<string | null>(null);
  const [serverUrlNotice, setServerUrlNotice] = useState<string | null>(null);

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
    setApiKeyNotice(result.value ? 'API key saved.' : 'API key cleared.');
    haptics.success();
    window.setTimeout(() => setApiKeyNotice(null), 2400);
  };

  const handleClearApiKey = () => {
    haptics.light();
    clearCustomApiKey();
    setApiKeyInput('');
    setSavedApiKey('');
    setShowApiKey(false);
    setApiKeyError(null);
    setApiKeyNotice('Using built-in default.');
    window.setTimeout(() => setApiKeyNotice(null), 2400);
  };

  const handleSaveServerUrl = () => {
    haptics.light();
    setServerUrlError(null);
    setServerUrlNotice(null);
    const result = setCustomBackendUrl(serverUrlInput);
    if (!result.ok) {
      haptics.error();
      setServerUrlError(result.error || 'Invalid server URL.');
      return;
    }
    setServerUrlInput(result.value);
    setSavedServerUrl(result.value);
    setServerUrlNotice(result.value ? 'Custom server URL saved.' : 'Using default server URL.');
    haptics.success();
    window.setTimeout(() => setServerUrlNotice(null), 2400);
  };

  const handleResetServerUrl = () => {
    haptics.light();
    clearCustomBackendUrl();
    setServerUrlInput('');
    setSavedServerUrl('');
    setServerUrlError(null);
    setServerUrlNotice('Reset to default server.');
    window.setTimeout(() => setServerUrlNotice(null), 2400);
  };

  const hasSavedKey = savedApiKey.length > 0;
  const hasUnsavedKeyChanges = apiKeyInput.trim() !== savedApiKey;
  const hasSavedServer = savedServerUrl.length > 0;
  const hasUnsavedServerChanges = serverUrlInput.trim() !== savedServerUrl;

  return (
    <div className="rounded-3xl clay-card p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#DC5537] dark:text-[#F07A5B] shrink-0">
            <KeyRound size={16} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
              Gemini API &amp; Server
            </p>
            <p className="text-xs text-[#6B6259] dark:text-[#A89C8E] truncate">
              Stored locally on this device
            </p>
          </div>
        </div>

        <span
          className={`text-[11px] font-medium whitespace-nowrap shrink-0 ${
            hasSavedKey || hasSavedServer
              ? 'text-[#2C6E63] dark:text-[#63BEB9]'
              : 'text-[#7A7066] dark:text-[#9A8E80]'
          }`}
        >
          {hasSavedKey ? 'Direct Key' : hasSavedServer ? 'Custom Server' : 'Default'}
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
            placeholder="Paste your Gemini API key"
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
          <p className="text-[11px] text-[#B93829] dark:text-[#F27D76] font-medium px-0.5">
            {apiKeyError}
          </p>
        )}
        {apiKeyNotice && !apiKeyError && (
          <p className="text-[11px] text-[#2C6E63] dark:text-[#63BEB9] font-medium px-0.5">
            {apiKeyNotice}
          </p>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSaveApiKey}
            disabled={!apiKeyInput.trim() || (!hasUnsavedKeyChanges && hasSavedKey)}
            className="flex-1 min-h-[42px] px-4 rounded-2xl clay-btn-primary text-xs font-semibold disabled:opacity-50"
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
      </div>

      {/* Collapsible Backend Server Endpoint Override */}
      <button
        type="button"
        onClick={() => {
          haptics.light();
          setShowServerConfig((v) => !v);
        }}
        className="w-full min-h-[38px] px-3.5 rounded-2xl bg-[#EDE7DC]/55 dark:bg-[#2A231E]/90 text-xs font-medium text-[#5E544B] hover:text-[#1F1B18] dark:text-[#C9BEB0] dark:hover:text-[#F4EEE6] flex items-center justify-between transition-colors"
      >
        <span className="flex items-center gap-2 truncate">
          <Server size={13} className="text-[#2C6769] dark:text-[#63BEB9] shrink-0" />
          <span className="truncate">
            {hasSavedServer ? `Server: ${savedServerUrl}` : 'Custom Cloud / LAN Backend URL'}
          </span>
        </span>
        {showServerConfig ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      {showServerConfig && (
        <div className="rounded-2xl clay-inset p-3 space-y-2">
          <input
            type="url"
            value={serverUrlInput}
            onChange={(e) => {
              setServerUrlInput(e.target.value);
              setServerUrlError(null);
              setServerUrlNotice(null);
            }}
            placeholder={
              isNativeApp()
                ? DEFAULT_NATIVE_BACKEND_URL
                : 'https://your-jarvis-server.run.app (leave blank for same-origin)'
            }
            autoComplete="off"
            spellCheck={false}
            aria-label="Custom Backend Server URL"
            className="w-full min-h-[40px] px-3 rounded-xl bg-[#F6F2EA]/80 dark:bg-[#191512]/80 text-xs text-[#1F1B18] dark:text-[#F4EEE6] placeholder:text-[#8E8479] dark:placeholder:text-[#8E8275] focus:outline-none font-mono"
          />

          {serverUrlError && (
            <p className="text-[11px] text-[#B93829] dark:text-[#F27D76] font-medium px-0.5">
              {serverUrlError}
            </p>
          )}
          {serverUrlNotice && !serverUrlError && (
            <p className="text-[11px] text-[#2C6E63] dark:text-[#63BEB9] font-medium px-0.5">
              {serverUrlNotice}
            </p>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSaveServerUrl}
              disabled={!serverUrlInput.trim() || (!hasUnsavedServerChanges && hasSavedServer)}
              className="flex-1 min-h-[38px] px-3 rounded-xl clay-btn-teal text-xs font-semibold disabled:opacity-50"
            >
              Save Server URL
            </button>
            <button
              type="button"
              onClick={handleResetServerUrl}
              disabled={!hasSavedServer && !serverUrlInput}
              className="min-h-[38px] px-3 rounded-xl clay-btn-soft text-xs font-semibold text-[#5E544B] dark:text-[#C9BEB0] disabled:opacity-45"
            >
              Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
