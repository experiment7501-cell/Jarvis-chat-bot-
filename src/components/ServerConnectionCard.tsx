import React, { useState } from 'react';
import { Server, CheckCircle2, AlertCircle, RotateCcw, Loader2 } from 'lucide-react';
import {
  DEFAULT_NATIVE_BACKEND_URL,
  checkBackendHealth,
  getCustomBackendUrl,
  isNativeApp,
  setCustomBackendUrl,
  type BackendHealthResult,
} from '../lib/apiConfig';
import { haptics } from '../lib/haptics';

export const ServerConnectionCard: React.FC = () => {
  const native = isNativeApp();
  const [urlInput, setUrlInput] = useState<string>(() => getCustomBackendUrl());
  const [savedUrl, setSavedUrl] = useState<string>(() => getCustomBackendUrl());
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<BackendHealthResult | null>(null);

  const effectiveDefault = native ? DEFAULT_NATIVE_BACKEND_URL : 'Current host (same origin)';

  const handleSave = () => {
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

  const handleReset = () => {
    haptics.light();
    setCustomBackendUrl('');
    setUrlInput('');
    setSavedUrl('');
    setValidationError(null);
    setTestResult(null);
  };

  const handleTest = async () => {
    haptics.light();
    setValidationError(null);
    setIsTesting(true);
    try {
      const result = await checkBackendHealth(urlInput);
      setTestResult(result);
      if (result.ok && result.apiConfigured) {
        haptics.success();
      } else {
        haptics.error();
      }
    } finally {
      setIsTesting(false);
    }
  };

  const hasUnsavedChanges = urlInput.trim() !== savedUrl;

  return (
    <div className="rounded-3xl clay-card p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#2C6769] shrink-0">
            <Server size={16} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#1F1B18]">Backend Server</p>
            <p className="text-xs text-[#6B6259] truncate">
              {native ? 'Android native cloud bridge' : 'Optional custom server endpoint'}
            </p>
          </div>
        </div>

        {savedUrl && (
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset server URL to default"
            className="min-h-[36px] px-2.5 rounded-xl clay-btn-soft text-xs font-medium text-[#5E544B] flex items-center gap-1 shrink-0"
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
          className="w-full min-h-[44px] px-3.5 rounded-2xl clay-inset text-xs text-[#1F1B18] placeholder:text-[#8E8479] focus:outline-none font-mono"
        />

        {validationError && (
          <p className="text-xs text-[#B93829] font-medium px-1">{validationError}</p>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleTest}
            disabled={isTesting}
            className="flex-1 min-h-[42px] px-3.5 rounded-2xl clay-btn-soft text-xs font-semibold text-[#1F1B18] flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            {isTesting ? <Loader2 size={14} className="animate-spin" /> : null}
            <span>{isTesting ? 'Checking...' : 'Test Connection'}</span>
          </button>

          {hasUnsavedChanges && (
            <button
              type="button"
              onClick={handleSave}
              className="min-h-[42px] px-4 rounded-2xl clay-btn-primary text-xs font-semibold shrink-0"
            >
              Save URL
            </button>
          )}
        </div>

        {testResult && (
          <div
            className={`rounded-2xl px-3.5 py-2.5 text-xs flex items-start gap-2 ${
              testResult.ok && testResult.apiConfigured
                ? 'bg-[#2C6769]/10 text-[#1F4E50]'
                : 'bg-[#B93829]/10 text-[#9B2D20]'
            }`}
          >
            {testResult.ok && testResult.apiConfigured ? (
              <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
            ) : (
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
            )}
            <div className="min-w-0">
              <p className="font-semibold">
                {testResult.ok && testResult.apiConfigured
                  ? `Connected (${testResult.latencyMs}ms)`
                  : 'Connection issue'}
              </p>
              <p className="opacity-85 break-all mt-0.5">
                {testResult.error || testResult.targetUrl}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
