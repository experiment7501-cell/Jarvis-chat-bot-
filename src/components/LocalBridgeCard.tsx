import React, { useEffect, useState } from 'react';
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
  Copy,
} from 'lucide-react';
import {
  DEFAULT_LOCAL_BRIDGE_URL,
  getBridgeToken,
  getBridgeUrl,
  isAndroidDevice,
  setBridgeToken,
  setBridgeUrl,
  testLocalBridgeHealth,
  type BridgeHealthResult,
} from '../lib/automationBridge';
import { haptics } from '../lib/haptics';

const PIP_INSTALL_CMD =
  'pip install pyautogui psutil pyperclip pygetwindow pillow pycaw comtypes screen-brightness-control';

export const LocalBridgeCard: React.FC = () => {
  const [urlInput, setUrlInput] = useState<string>(() => getBridgeUrl());
  const [tokenInput, setTokenInput] = useState<string>(() => getBridgeToken());
  const [showToken, setShowToken] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [health, setHealth] = useState<BridgeHealthResult | null>(null);

  // Silently check bridge status on mount when running on desktop PC
  useEffect(() => {
    if (isAndroidDevice()) return;
    let active = true;
    void testLocalBridgeHealth(getBridgeUrl(), getBridgeToken()).then((res) => {
      if (active && res.online) {
        setHealth(res);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = () => {
    const res = setBridgeUrl(urlInput);
    if (!res.ok) {
      haptics.error();
      setSaveError(res.error || 'Enter a valid Desktop Bridge URL.');
      setSaveMessage(null);
      return;
    }
    setBridgeToken(tokenInput);
    setUrlInput(res.value);
    setSaveError(null);
    setSaveMessage('Desktop Bridge saved.');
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

  const handleCopyCommand = () => {
    if (!navigator.clipboard) return;
    void navigator.clipboard.writeText(PIP_INSTALL_CMD).then(() => {
      haptics.light();
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1800);
    });
  };

  const capabilityTags = health?.online
    ? [
        health.capabilities?.screenVision !== false ? 'Screen Vision' : null,
        health.capabilities?.windowControl !== false ? 'Windows' : null,
        health.capabilities?.mouseKeyboard !== false ? 'Input' : null,
        health.capabilities?.audioControl !== false ? 'Audio' : null,
        health.mcpEnabled ? 'MCP' : null,
      ].filter((v): v is string => Boolean(v))
    : [];

  return (
    <div className="rounded-3xl clay-card p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#2C6769] dark:text-[#63BEB9] shrink-0">
            <Terminal size={16} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
              Desktop PC Automation
            </p>
            <p className="text-xs text-[#6B6259] dark:text-[#A89C8E] truncate">
              {health?.online
                ? `Connected · v${health.version || '4.0'}${health.hostname ? ` (${health.hostname})` : ''}`
                : 'Local companion bridge for Windows, macOS & Linux'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownloadScript}
          className="min-h-[36px] px-3 rounded-xl clay-btn-soft text-xs font-semibold text-[#2C6769] dark:text-[#63BEB9] flex items-center gap-1.5 shrink-0"
          title="Download jarvis_os_bridge.py PC Script"
        >
          <Download size={13} />
          <span>PC Script</span>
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
          placeholder={`${DEFAULT_LOCAL_BRIDGE_URL} (Local PC Bridge)`}
          aria-label="Desktop Bridge URL"
          className="w-full min-h-[44px] rounded-2xl clay-inset px-3.5 text-xs font-mono text-[#1F1B18] dark:text-[#F4EEE6] placeholder-[#8A8075] dark:placeholder-[#8E8275] outline-none"
        />

        <div className="relative flex items-center">
          <input
            type={showToken ? 'text' : 'password'}
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            placeholder="Bridge access token (leave blank if unset)"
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
          <span>{testing ? 'Checking...' : 'Test Bridge'}</span>
        </button>
      </div>

      {/* Health Status Result + Capabilities */}
      {health && (
        <div
          className={`rounded-2xl px-3.5 py-2.5 text-xs space-y-2 ${
            health.online
              ? 'bg-[#EAF5F2] dark:bg-[#192F2B] border border-[#A6D3C9] dark:border-[#2F5E56] text-[#1E5950] dark:text-[#84D8CE]'
              : 'bg-[#FDF1EE] dark:bg-[#2F1B18] border border-[#E5B0A4] dark:border-[#6B332C] text-[#8E2A1C] dark:text-[#F5B4A8]'
          }`}
        >
          <div className="flex items-start gap-2">
            {health.online ? (
              <CheckCircle2 size={15} className="shrink-0 mt-0.5 text-[#2C6E63] dark:text-[#63BEB9]" />
            ) : (
              <AlertCircle size={15} className="shrink-0 mt-0.5 text-[#C94B30] dark:text-[#F07A5B]" />
            )}
            <div className="min-w-0">
              <p className="font-semibold tabular-nums">
                {health.online
                  ? `Connected · ${health.platform || 'Desktop OS'} (${health.latencyMs}ms)`
                  : 'Bridge offline'}
              </p>
              {!health.online && health.error && (
                <p className="text-[11px] mt-0.5 leading-relaxed opacity-90">{health.error}</p>
              )}
            </div>
          </div>

          {capabilityTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pl-5">
              {capabilityTags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-white/70 dark:bg-[#12221F] text-[#1E5950] dark:text-[#84D8CE]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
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
        <span>PC Quick Setup</span>
        {showGuide ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      {showGuide && (
        <div className="rounded-2xl clay-inset px-3.5 py-3 text-[11px] text-[#4E453D] dark:text-[#D4C9BC] space-y-2.5 leading-relaxed">
          <ol className="space-y-1.5 list-decimal list-inside">
            <li>
              Download <code className="font-mono">jarvis_os_bridge.py</code> using <strong>PC Script</strong> above.
            </li>
            <li>
              Run <code className="font-mono">python jarvis_os_bridge.py</code> on your PC (works out-of-the-box on Windows).
            </li>
            <li>
              Tap <strong>Test Bridge</strong> to verify live connection.
            </li>
          </ol>

          <div className="pt-1 border-t border-[#1F1B18]/[0.07] dark:border-[#F4EEE6]/[0.08] space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B6259] dark:text-[#A89C8E]">
                Optional Full Python Extras
              </span>
              <button
                type="button"
                onClick={handleCopyCommand}
                className="px-2 py-1 rounded-lg clay-btn-soft text-[10px] font-semibold flex items-center gap-1 text-[#2C6769] dark:text-[#63BEB9]"
              >
                {copiedCmd ? <Check size={11} /> : <Copy size={11} />}
                <span>{copiedCmd ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <p className="font-mono text-[10px] break-all opacity-90">{PIP_INSTALL_CMD}</p>
          </div>
        </div>
      )}
    </div>
  );
};
