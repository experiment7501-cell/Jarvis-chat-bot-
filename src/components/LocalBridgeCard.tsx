import React, { useState } from 'react';
import {
  Terminal,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Download,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
  Check,
} from 'lucide-react';
import {
  DEFAULT_LOCAL_BRIDGE_URL,
  getBridgeToken,
  getBridgeUrl,
  setBridgeToken,
  setBridgeUrl,
  testLocalBridgeHealth,
  type BridgeHealthResult,
} from '../lib/automationBridge';
import { haptics } from '../lib/haptics';

export const LocalBridgeCard: React.FC = () => {
  const [urlInput, setUrlInput] = useState<string>(() => getBridgeUrl());
  const [tokenInput, setTokenInput] = useState<string>(() => getBridgeToken());
  const [showToken, setShowToken] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [health, setHealth] = useState<BridgeHealthResult | null>(null);

  const handleSave = () => {
    const res = setBridgeUrl(urlInput);
    if (!res.ok) {
      haptics.error();
      setSaveError(res.error || 'Enter a valid bridge URL.');
      setSaveMessage(null);
      return;
    }
    setBridgeToken(tokenInput);
    setUrlInput(res.value);
    setSaveError(null);
    setSaveMessage('Bridge saved.');
    haptics.success();
    window.setTimeout(() => setSaveMessage(null), 2200);
  };

  const handleTest = async () => {
    haptics.light();
    setTesting(true);
    setSaveError(null);
    const result = await testLocalBridgeHealth(urlInput, tokenInput);
    setHealth(result);
    setTesting(false);
    if (result.online) haptics.success();
    else haptics.error();
  };

  const handleDownloadScript = async () => {
    haptics.medium();
    const { JARVIS_OS_BRIDGE_PYTHON_SCRIPT } = await import('../lib/pcBridgeScript');
    const blob = new Blob([JARVIS_OS_BRIDGE_PYTHON_SCRIPT], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'jarvis_os_bridge.py';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-3xl clay-card p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#2C6769] dark:text-[#63BEB9] shrink-0">
            <Terminal size={16} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
              Desktop Bridge
            </p>
            <p className="text-xs text-[#6B6259] dark:text-[#A89C8E] truncate">
              Optional PC companion script
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownloadScript}
          className="min-h-[36px] px-3 rounded-xl clay-btn-soft text-xs font-semibold text-[#2C6769] dark:text-[#63BEB9] flex items-center gap-1.5 shrink-0"
          title="Download jarvis_os_bridge.py"
        >
          <Download size={13} />
          <span>Script</span>
        </button>
      </div>

      {/* Bridge URL + Optional Token */}
      <div className="space-y-2">
        <input
          type="url"
          value={urlInput}
          onChange={(e) => {
            setUrlInput(e.target.value);
            setSaveError(null);
          }}
          placeholder={DEFAULT_LOCAL_BRIDGE_URL}
          aria-label="Desktop Bridge URL"
          className="w-full min-h-[44px] rounded-2xl clay-inset px-3.5 text-xs font-mono text-[#1F1B18] dark:text-[#F4EEE6] placeholder-[#8A8075] dark:placeholder-[#8E8275] outline-none"
        />

        <div className="relative flex items-center">
          <input
            type={showToken ? 'text' : 'password'}
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            placeholder="Optional bridge token"
            aria-label="Desktop Bridge token"
            className="w-full min-h-[44px] rounded-2xl clay-inset pl-3.5 pr-11 text-xs font-mono text-[#1F1B18] dark:text-[#F4EEE6] placeholder-[#8A8075] dark:placeholder-[#8E8275] outline-none"
          />
          <button
            type="button"
            onClick={() => setShowToken((v) => !v)}
            aria-label={showToken ? 'Hide bridge token' : 'Show bridge token'}
            className="absolute right-1.5 min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-[#6B6259] hover:text-[#1F1B18] dark:text-[#A89C8E] dark:hover:text-[#F4EEE6]"
          >
            {showToken ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>
      </div>

      {saveError && (
        <p className="text-[11px] font-medium text-[#B93232] dark:text-[#F27D76] px-0.5">
          {saveError}
        </p>
      )}
      {saveMessage && (
        <p className="text-[11px] font-medium text-[#2C6E63] dark:text-[#63BEB9] flex items-center gap-1 px-0.5">
          <Check size={12} />
          <span>{saveMessage}</span>
        </p>
      )}

      {/* Save + Test Buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleSave}
          className="min-h-[42px] rounded-2xl clay-btn-soft text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6]"
        >
          Save
        </button>
        <button
          type="button"
          onClick={() => void handleTest()}
          disabled={testing}
          className="min-h-[42px] rounded-2xl clay-btn-teal text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60"
        >
          {testing ? <Loader2 size={14} className="animate-spin" /> : null}
          <span>{testing ? 'Testing...' : 'Test Bridge'}</span>
        </button>
      </div>

      {/* Health Status Result */}
      {health && (
        <div
          className={`rounded-2xl px-3.5 py-2.5 text-xs flex items-start gap-2 ${
            health.online
              ? 'bg-[#EAF5F2] dark:bg-[#192F2B] border border-[#A6D3C9] dark:border-[#2F5E56] text-[#1E5950] dark:text-[#84D8CE]'
              : 'bg-[#FDF1EE] dark:bg-[#2F1B18] border border-[#E5B0A4] dark:border-[#6B332C] text-[#8E2A1C] dark:text-[#F5B4A8]'
          }`}
        >
          {health.online ? (
            <CheckCircle2 size={15} className="shrink-0 mt-0.5 text-[#2C6E63] dark:text-[#63BEB9]" />
          ) : (
            <AlertCircle size={15} className="shrink-0 mt-0.5 text-[#C94B30] dark:text-[#F07A5B]" />
          )}
          <div className="min-w-0">
            <p className="font-semibold tabular-nums">
              {health.online
                ? `Connected${health.platform ? ` · ${health.platform}` : ''} (${health.latencyMs}ms)`
                : 'Bridge offline'}
            </p>
            {!health.online && health.error && (
              <p className="text-[11px] mt-0.5 leading-relaxed opacity-90">{health.error}</p>
            )}
          </div>
        </div>
      )}

      {/* Collapsible Setup Guide */}
      <button
        type="button"
        onClick={() => {
          haptics.light();
          setShowGuide((v) => !v);
        }}
        className="w-full min-h-[40px] px-3.5 rounded-2xl bg-[#EDE7DC]/55 dark:bg-[#2A231E]/90 text-xs font-medium text-[#5E544B] hover:text-[#1F1B18] dark:text-[#C9BEB0] dark:hover:text-[#F4EEE6] flex items-center justify-between transition-colors"
      >
        <span>Setup Guide</span>
        {showGuide ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      {showGuide && (
        <ol className="rounded-2xl clay-inset px-3.5 py-3 text-[11px] text-[#4E453D] dark:text-[#D4C9BC] space-y-1.5 leading-relaxed list-decimal list-inside">
          <li>
            Download <code className="font-mono">jarvis_os_bridge.py</code> using the Script button above.
          </li>
          <li>
            Run <code className="font-mono">python jarvis_os_bridge.py</code> on your PC.
          </li>
          <li>
            Tap <strong>Test Bridge</strong> to verify the connection.
          </li>
        </ol>
      )}
    </div>
  );
};
