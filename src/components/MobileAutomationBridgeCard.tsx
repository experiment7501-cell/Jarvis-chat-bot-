import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Hand,
  PhoneCall,
  Contact,
  Monitor,
  MonitorOff,
  Layers,
  Sun,
  BellOff,
  BatteryCharging,
  ShieldCheck,
  Eye,
  Flashlight,
} from 'lucide-react';
import { isNativeApp } from '../lib/apiConfig';
import {
  getAutoScreenVisionEnabled,
  getNativePermissionsStatus,
  getNativeTorchInfo,
  openNativeAccessibilitySettings,
  openNativeDndPolicySettings,
  openNativeOverlaySettings,
  openNativeWriteSettingsPermission,
  requestNativeCallPermission,
  requestNativeContactsPermission,
  requestNativeUnrestrictedBattery,
  setAutoScreenVisionEnabled,
  setNativeTorchIntensity,
  startNativeScreenShare,
  stopNativeScreenShare,
  subscribeNativeScreenShareState,
  subscribeNativeTorchState,
  type NativePermissionsStatus,
  type NativeTorchInfo,
} from '../lib/automationBridge';
import { haptics } from '../lib/haptics';
import { SPRING_SNAPPY } from '../lib/motion';

const DEFAULT_PERMS: NativePermissionsStatus = {
  accessibility: false,
  callPhone: false,
  contacts: false,
  overlay: false,
  dndPolicy: false,
  writeSettings: false,
  batteryUnrestricted: false,
  screenShareActive: false,
  screenShareMode: 'none',
  canAccessibilityScreenshot: false,
};

const DEFAULT_TORCH: NativeTorchInfo = {
  supported: false,
  strengthSupported: false,
  enabled: false,
  level: 0,
  maxLevel: 1,
  defaultLevel: 1,
  percent: 0,
};

/**
 * Native Android APK permission, Flashlight Intensity & Live Screen Vision controls.
 * Returns null outside the native Android APK so Settings stays uncluttered on desktop/web.
 */
export const MobileAutomationBridgeCard: React.FC = () => {
  const isNativeApk = isNativeApp();
  const [perms, setPerms] = useState<NativePermissionsStatus>(DEFAULT_PERMS);
  const [torch, setTorch] = useState<NativeTorchInfo>(DEFAULT_TORCH);
  const [torchDraftPct, setTorchDraftPct] = useState<number>(0);
  const [autoVision, setAutoVision] = useState<boolean>(() => getAutoScreenVisionEnabled());
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const lastTorchCallRef = useRef(0);
  const pendingTorchTimerRef = useRef<number | null>(null);

  const refreshStatus = useCallback(() => {
    if (!isNativeApk) return;
    void getNativePermissionsStatus().then(setPerms);
    void getNativeTorchInfo().then((info) => {
      setTorch(info);
      setTorchDraftPct(info.enabled ? info.percent : 0);
    });
  }, [isNativeApk]);

  useEffect(() => {
    if (!isNativeApk) return;
    refreshStatus();
    const unsubState = subscribeNativeScreenShareState((ev) => {
      setPerms((prev) => ({
        ...prev,
        screenShareActive: Boolean(ev.active),
        screenShareMode: ev.mode || 'none',
      }));
    });
    const unsubTorch = subscribeNativeTorchState((info) => {
      setTorch(info);
      setTorchDraftPct(info.enabled ? info.percent : 0);
    });
    window.addEventListener('focus', refreshStatus);
    document.addEventListener('visibilitychange', refreshStatus);
    return () => {
      unsubState();
      unsubTorch();
      if (pendingTorchTimerRef.current !== null) {
        window.clearTimeout(pendingTorchTimerRef.current);
      }
      window.removeEventListener('focus', refreshStatus);
      document.removeEventListener('visibilitychange', refreshStatus);
    };
  }, [isNativeApk, refreshStatus]);

  const applyTorchValue = useCallback((pct: number, immediate = false) => {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    setTorchDraftPct(clamped);
    const run = () => {
      lastTorchCallRef.current = Date.now();
      void setNativeTorchIntensity(clamped).then((updated) => {
        setTorch(updated);
        setTorchDraftPct(updated.enabled ? updated.percent : 0);
      });
    };
    if (pendingTorchTimerRef.current !== null) {
      window.clearTimeout(pendingTorchTimerRef.current);
      pendingTorchTimerRef.current = null;
    }
    const elapsed = Date.now() - lastTorchCallRef.current;
    if (immediate || elapsed >= 75) {
      run();
    } else {
      pendingTorchTimerRef.current = window.setTimeout(run, 75 - elapsed);
    }
  }, []);

  if (!isNativeApk) {
    return null;
  }

  const grantedCoreCount = [
    perms.accessibility,
    perms.callPhone,
    perms.contacts,
    perms.overlay,
    perms.writeSettings,
    perms.dndPolicy,
    perms.batteryUnrestricted,
  ].filter(Boolean).length;

  const handleToggleScreenShare = async () => {
    haptics.medium();
    setBusyAction('screen_share');
    try {
      if (perms.screenShareActive) {
        await stopNativeScreenShare();
      } else {
        await startNativeScreenShare('auto', 1400);
      }
      refreshStatus();
    } finally {
      setBusyAction(null);
    }
  };

  const handleFullMediaProjection = async () => {
    haptics.medium();
    setBusyAction('media_projection');
    try {
      await startNativeScreenShare('media_projection', 1200);
      refreshStatus();
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleAutoVision = () => {
    haptics.light();
    const next = !autoVision;
    setAutoVision(next);
    setAutoScreenVisionEnabled(next);
  };

  const handleToggleFlashlight = () => {
    haptics.medium();
    if (torch.enabled) {
      applyTorchValue(0, true);
    } else {
      const target = torchDraftPct > 0 ? torchDraftPct : 100;
      applyTorchValue(target, true);
    }
  };

  const StatusBadge = ({ active }: { active: boolean }) => (
    <span
      className={`text-[11px] font-semibold whitespace-nowrap shrink-0 px-2 py-1 rounded-lg ${
        active
          ? 'bg-[#EAF5F2] dark:bg-[#192F2B] text-[#1E5950] dark:text-[#63BEB9]'
          : 'text-[#8A8075] dark:text-[#8E8275]'
      }`}
    >
      {active ? 'Active' : 'Off'}
    </span>
  );

  return (
    <div className="rounded-3xl clay-card p-4 space-y-3.5">
      <div className="flex items-center justify-between gap-2.5 min-w-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#2C6769] dark:text-[#63BEB9] shrink-0">
            <ShieldCheck size={16} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
              Android Native Control
            </p>
            <p className="text-xs text-[#6B6259] dark:text-[#A89C8E] truncate">
              Screen vision, calls, contacts &amp; system access
            </p>
          </div>
        </div>
        <span className="text-[11px] font-mono tabular-nums font-semibold px-2.5 py-1 rounded-xl clay-inset text-[#2C6769] dark:text-[#63BEB9] shrink-0">
          {grantedCoreCount}/7
        </span>
      </div>

      {/* Live Screen Sharing & Auto Vision */}
      <div className="rounded-2xl clay-inset divide-y divide-[#1F1B18]/[0.06] dark:divide-[#F4EEE6]/[0.08] overflow-hidden">
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {perms.screenShareActive ? (
              <Monitor size={15} className="text-[#2C6E63] dark:text-[#63BEB9] shrink-0" />
            ) : (
              <MonitorOff size={15} className="text-[#6B6259] dark:text-[#A89C8E] shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                Live Screen Share
              </p>
              <p className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate">
                {perms.screenShareActive
                  ? perms.screenShareMode === 'media_projection'
                    ? 'Streaming full screen (MediaProjection)'
                    : 'Streaming screen vision (Accessibility)'
                  : 'Lets JARVIS see your screen before every tap'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {!perms.screenShareActive && !perms.accessibility && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleFullMediaProjection()}
                className="min-h-[36px] px-2.5 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] whitespace-nowrap"
              >
                Full
              </button>
            )}
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleToggleScreenShare()}
              className={`min-h-[36px] px-3 rounded-xl text-[11px] font-semibold whitespace-nowrap ${
                perms.screenShareActive ? 'clay-btn-danger' : 'clay-btn-teal'
              }`}
            >
              {perms.screenShareActive ? 'Stop' : 'Start'}
            </button>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={autoVision}
          onClick={handleToggleAutoVision}
          className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#1F1B18]/[0.02] dark:hover:bg-[#F4EEE6]/[0.03] transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Eye size={15} className="text-[#2C6769] dark:text-[#63BEB9] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                Auto Screen Vision in Live Call
              </p>
              <p className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate">
                Automatically stream screen during voice calls
              </p>
            </div>
          </div>
          <span
            className={`w-11 h-6 rounded-full p-0.5 transition-colors duration-150 shrink-0 flex items-center ${
              autoVision ? 'clay-btn-teal' : 'bg-[#DED6C9] dark:bg-[#2F2822]'
            }`}
          >
            <motion.span
              initial={false}
              animate={{ x: autoVision ? 20 : 0 }}
              transition={SPRING_SNAPPY}
              className="w-5 h-5 rounded-full bg-[#FFFDF9] dark:bg-[#F4EEE6] shadow-sm transform-gpu"
            />
          </span>
        </button>
      </div>

      {/* Flashlight Brightness / Intensity Control */}
      {torch.supported && (
        <div className="rounded-2xl clay-inset px-3.5 py-3 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Flashlight
                size={15}
                className={`shrink-0 transition-colors ${
                  torch.enabled
                    ? 'text-[#D66A36] dark:text-[#F09A5B]'
                    : 'text-[#6B6259] dark:text-[#A89C8E]'
                }`}
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                  Flashlight Intensity
                </p>
                <p className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate">
                  {torch.enabled
                    ? torch.strengthSupported
                      ? `ON · ${torchDraftPct}% (Level ${torch.level}/${torch.maxLevel})`
                      : 'Flashlight ON'
                    : torch.strengthSupported
                      ? `OFF · ${torch.maxLevel} brightness levels available`
                      : 'ON/OFF supported on this LED'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleToggleFlashlight}
              className={`min-h-[34px] px-3 rounded-xl text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                torch.enabled ? 'clay-btn-primary' : 'clay-btn-soft text-[#1F1B18] dark:text-[#F4EEE6]'
              }`}
            >
              {torch.enabled ? 'Turn Off' : 'Turn On'}
            </button>
          </div>

          {torch.strengthSupported && (
            <div className="space-y-2 pt-0.5">
              <div className="py-1 flex items-center">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={torchDraftPct}
                  aria-label="Flashlight brightness intensity"
                  style={{ '--slider-pct': `${torchDraftPct}%` } as React.CSSProperties}
                  onChange={(e) => applyTorchValue(Number(e.target.value))}
                  onPointerUp={() => haptics.light()}
                  className="clay-slider clay-slider-warm"
                />
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { label: 'Low', value: 25 },
                  { label: 'Med', value: 50 },
                  { label: 'High', value: 75 },
                  { label: 'Max', value: 100 },
                ].map((preset) => {
                  const active = torch.enabled && Math.abs(torchDraftPct - preset.value) <= 10;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        haptics.light();
                        applyTorchValue(preset.value, true);
                      }}
                      className={`min-h-[30px] rounded-xl text-[11px] font-semibold transition-colors ${
                        active
                          ? 'clay-btn-primary'
                          : 'clay-btn-soft text-[#5E544B] dark:text-[#C9BEB0]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* System Permissions List */}
      <div className="rounded-2xl clay-inset divide-y divide-[#1F1B18]/[0.06] dark:divide-[#F4EEE6]/[0.08] overflow-hidden">
        {/* 1. Accessibility */}
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Hand size={15} className="text-[#2C6769] dark:text-[#63BEB9] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                Screen Control &amp; Vision
              </p>
              <p className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate">
                {perms.accessibility
                  ? 'Accessibility active · Reads UI & auto-sends'
                  : 'Required for auto-send, auto-play & exact taps'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              haptics.light();
              void openNativeAccessibilitySettings();
            }}
            className={`min-h-[36px] px-3 rounded-xl text-[11px] font-semibold whitespace-nowrap shrink-0 ${
              perms.accessibility
                ? 'clay-btn-soft text-[#2C6E63] dark:text-[#63BEB9]'
                : 'clay-btn-primary'
            }`}
          >
            {perms.accessibility ? 'Active' : 'Enable'}
          </button>
        </div>

        {/* 2. Direct Phone Calls */}
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <PhoneCall size={15} className="text-[#2C6769] dark:text-[#63BEB9] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                Direct Phone Calls
              </p>
              <p className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate">
                {perms.callPhone
                  ? 'Calls connect immediately hands-free'
                  : 'Place calls directly without tapping dialer'}
              </p>
            </div>
          </div>
          {perms.callPhone ? (
            <StatusBadge active />
          ) : (
            <button
              type="button"
              onClick={() => {
                haptics.light();
                void requestNativeCallPermission().then((granted) => {
                  setPerms((p) => ({ ...p, callPhone: granted }));
                  if (granted) haptics.success();
                });
              }}
              className="min-h-[36px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] whitespace-nowrap shrink-0"
            >
              Allow
            </button>
          )}
        </div>

        {/* 3. Phonebook Contacts */}
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Contact size={15} className="text-[#2C6769] dark:text-[#63BEB9] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                Phone Contacts
              </p>
              <p className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate">
                {perms.contacts
                  ? 'Can call & WhatsApp anyone in phonebook'
                  : 'Required to call or WhatsApp saved contacts'}
              </p>
            </div>
          </div>
          {perms.contacts ? (
            <StatusBadge active />
          ) : (
            <button
              type="button"
              onClick={() => {
                haptics.light();
                void requestNativeContactsPermission().then((granted) => {
                  setPerms((p) => ({ ...p, contacts: granted }));
                  if (granted) haptics.success();
                });
              }}
              className="min-h-[36px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] whitespace-nowrap shrink-0"
            >
              Allow
            </button>
          )}
        </div>

        {/* 4. Display Over Other Apps */}
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Layers size={15} className="text-[#2C6769] dark:text-[#63BEB9] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                Display Over Other Apps
              </p>
              <p className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate">
                {perms.overlay
                  ? 'Background app launching unlocked'
                  : 'Lets JARVIS launch apps from background'}
              </p>
            </div>
          </div>
          {perms.overlay ? (
            <StatusBadge active />
          ) : (
            <button
              type="button"
              onClick={() => {
                haptics.light();
                void openNativeOverlaySettings();
              }}
              className="min-h-[36px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] whitespace-nowrap shrink-0"
            >
              Allow
            </button>
          )}
        </div>

        {/* 5. Modify System Settings */}
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Sun size={15} className="text-[#2C6769] dark:text-[#63BEB9] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                Modify System Settings
              </p>
              <p className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate">
                {perms.writeSettings
                  ? 'Direct screen brightness control active'
                  : 'Required for hands-free brightness control'}
              </p>
            </div>
          </div>
          {perms.writeSettings ? (
            <StatusBadge active />
          ) : (
            <button
              type="button"
              onClick={() => {
                haptics.light();
                void openNativeWriteSettingsPermission();
              }}
              className="min-h-[36px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] whitespace-nowrap shrink-0"
            >
              Allow
            </button>
          )}
        </div>

        {/* 6. Do Not Disturb Access */}
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BellOff size={15} className="text-[#2C6769] dark:text-[#63BEB9] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                Do Not Disturb Access
              </p>
              <p className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate">
                {perms.dndPolicy
                  ? 'Can toggle DND & silent mode directly'
                  : 'Allow JARVIS to toggle Do Not Disturb'}
              </p>
            </div>
          </div>
          {perms.dndPolicy ? (
            <StatusBadge active />
          ) : (
            <button
              type="button"
              onClick={() => {
                haptics.light();
                void openNativeDndPolicySettings();
              }}
              className="min-h-[36px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] whitespace-nowrap shrink-0"
            >
              Allow
            </button>
          )}
        </div>

        {/* 7. Background Battery */}
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BatteryCharging size={15} className="text-[#2C6769] dark:text-[#63BEB9] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                Background Battery
              </p>
              <p className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate">
                {perms.batteryUnrestricted
                  ? 'Unrestricted background execution active'
                  : 'Keep voice & screen vision alive in background'}
              </p>
            </div>
          </div>
          {perms.batteryUnrestricted ? (
            <StatusBadge active />
          ) : (
            <button
              type="button"
              onClick={() => {
                haptics.light();
                void requestNativeUnrestrictedBattery().then(() => refreshStatus());
              }}
              className="min-h-[36px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] whitespace-nowrap shrink-0"
            >
              Allow
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
