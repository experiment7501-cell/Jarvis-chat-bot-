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
      setSaveError(res.error || 'Invalid Local OS Bridge URL.');
      setSaveMessage(null);
      return;
    }
    setBridgeToken(tokenInput);
    setUrlInput(res.value);
    setSaveError(null);
    setSaveMessage('Bridge configuration saved.');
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
    <div className="rounded-3xl clay-card p-4 space-y-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#2C6769] dark:text-[#63BEB9] shrink-0">
            <Terminal size={16} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6]">Local OS Bridge v3.0 (PC &amp; MCP)</p>
            <p className="text-xs text-[#6B6259] dark:text-[#A89C8E] mt-0.5">
              Apps, windows, mouse/keyboard, files, stats &amp; <code className="font-mono">/mcp</code>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownloadScript}
          className="min-h-[38px] px-3 rounded-xl clay-btn-soft text-xs font-semibold text-[#2C6769] dark:text-[#63BEB9] flex items-center gap-1.5 shrink-0"
          title="Download jarvis_os_bridge.py v3.0"
        >
          <Download size={14} />
          <span>Script v3</span>
        </button>
      </div>

      {/* Bridge URL + Optional Token */}
      <div className="space-y-2">
        <label className="block text-[11px] font-medium text-[#6B6259] dark:text-[#A89C8E]">
          Local OS Bridge URL
        </label>
        <input
          type="url"
          value={urlInput}
          onChange={(e) => {
            setUrlInput(e.target.value);
            setSaveError(null);
          }}
          placeholder={DEFAULT_LOCAL_BRIDGE_URL}
          className="w-full min-h-[44px] rounded-2xl clay-inset px-3.5 text-xs font-mono text-[#1F1B18] dark:text-[#F4EEE6] placeholder-[#8A8075] dark:placeholder-[#8E8275] outline-none"
        />

        <div className="relative flex items-center">
          <input
            type={showToken ? 'text' : 'password'}
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            placeholder="Optional X-Bridge-Token secret"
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

      {saveError && <p className="text-xs font-medium text-[#B93232] dark:text-[#F27D76]">{saveError}</p>}
      {saveMessage && (
        <p className="text-xs font-medium text-[#2C6E63] dark:text-[#63BEB9] flex items-center gap-1.5">
          <Check size={13} />
          <span>{saveMessage}</span>
        </p>
      )}

      {/* Save + Test Buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleSave}
          className="min-h-[44px] rounded-2xl clay-btn-soft text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6]"
        >
          Save Bridge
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
            <p className="font-semibold">
              {health.online
                ? `Connected${health.platform ? ` · ${health.platform}` : ''} · MCP Ready · ${health.latencyMs}ms`
                : 'Local Bridge Offline'}
            </p>
            {!health.online && health.error && (
              <p className="text-[11px] mt-0.5 leading-relaxed opacity-90">{health.error}</p>
            )}
          </div>
        </div>
      )}

      {/* Collapsible 3-Step Setup Guide */}
      <button
        type="button"
        onClick={() => {
          haptics.light();
          setShowGuide((v) => !v);
        }}
        className="w-full min-h-[38px] px-3 rounded-xl bg-[#EDE7DC]/60 dark:bg-[#2A231E] text-xs font-medium text-[#5E544B] hover:text-[#1F1B18] dark:text-[#C9BEB0] dark:hover:text-[#F4EEE6] flex items-center justify-between transition-colors"
      >
        <span>3-Step PC &amp; MCP Setup Guide</span>
        {showGuide ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      {showGuide && (
        <ol className="rounded-2xl clay-inset px-3.5 py-3 text-[11px] text-[#4E453D] dark:text-[#D4C9BC] space-y-1.5 leading-relaxed list-decimal list-inside">
          <li>
            Tap <strong>Script v3</strong> above to download <code className="font-mono">jarvis_os_bridge.py</code> (includes zero-dependency Windows Win32 <code className="font-mono">ctypes</code> &amp; PowerShell support + <code className="font-mono">/mcp</code> JSON-RPC 2.0 server for <code className="font-mono">pchomemcp</code>).
          </li>
          <li>
            Optional Python packages for enhanced control: <code className="font-mono">pip install pyautogui psutil pyperclip pygetwindow pillow pycaw</code>
          </li>
          <li>
            Run <code className="font-mono">python jarvis_os_bridge.py</code> on your PC, then tap <strong>Test Bridge</strong>. Sensitive commands always ask for confirmation first.
          </li>
        </ol>
      )}
    </div>
  );
};
