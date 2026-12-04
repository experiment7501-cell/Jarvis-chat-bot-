import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Hand,
  Monitor,
  MonitorOff,
  Layers,
  SlidersHorizontal,
  BatteryCharging,
  ShieldCheck,
  Eye,
  Cpu,
} from 'lucide-react';
import { isNativeApp } from '../lib/apiConfig';
import {
  getAutoScreenVisionEnabled,
  getNativePermissionsStatus,
  openNativeAccessibilitySettings,
  openNativeOemAutoStartSettings,
  openNativeOverlaySettings,
  openNativeWriteSettingsPermission,
  requestNativeUnrestrictedBattery,
  setAutoScreenVisionEnabled,
  startNativeScreenShare,
  stopNativeScreenShare,
  subscribeNativeScreenShareState,
  type NativePermissionsStatus,
} from '../lib/automationBridge';
import { haptics } from '../lib/haptics';
import { SPRING_SNAPPY } from '../lib/motion';

const DEFAULT_PERMS: NativePermissionsStatus = {
  accessibility: false,
  callPhone: false,
  contacts: false,
  microphone: false,
  camera: false,
  notifications: false,
  overlay: false,
  dndPolicy: false,
  writeSettings: false,
  batteryUnrestricted: false,
  screenShareActive: false,
  screenShareMode: 'none',
  canAccessibilityScreenshot: false,
  manufacturer: 'Android',
  oemSkin: 'Android',
};

/**
 * Centralized Native Android Permission & OEM Health Manager.
 * Returns null outside the native Android APK so Settings stays uncluttered on desktop/web.
 */
export const MobileAutomationBridgeCard: React.FC = () => {
  const isNativeApk = isNativeApp();
  const [perms, setPerms] = useState<NativePermissionsStatus>(DEFAULT_PERMS);
  const [autoVision, setAutoVision] = useState<boolean>(() => getAutoScreenVisionEnabled());
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const lastActionAtRef = React.useRef<number>(0);

  const canRunAction = () => {
    const now = Date.now();
    if (now - lastActionAtRef.current < 320) return false;
    lastActionAtRef.current = now;
    return true;
  };

  const refreshStatus = useCallback(() => {
    if (!isNativeApk) return;
    void getNativePermissionsStatus().then((res) => {
      if (!res) return;
      setPerms((prev) => {
        const merged: NativePermissionsStatus = { ...prev, ...res };
        if (
          prev.accessibility === merged.accessibility &&
          prev.callPhone === merged.callPhone &&
          prev.contacts === merged.contacts &&
          prev.microphone === merged.microphone &&
          prev.camera === merged.camera &&
          prev.notifications === merged.notifications &&
          prev.overlay === merged.overlay &&
          prev.dndPolicy === merged.dndPolicy &&
          prev.writeSettings === merged.writeSettings &&
          prev.batteryUnrestricted === merged.batteryUnrestricted &&
          prev.screenShareActive === merged.screenShareActive &&
          prev.screenShareMode === merged.screenShareMode &&
          prev.canAccessibilityScreenshot === merged.canAccessibilityScreenshot &&
          prev.manufacturer === merged.manufacturer &&
          prev.oemSkin === merged.oemSkin
        ) {
          return prev;
        }
        return merged;
      });
    });
  }, [isNativeApk]);

  useEffect(() => {
    if (!isNativeApk) return;
    refreshStatus();
    const pollTimer = window.setInterval(refreshStatus, 2500);
    const unsubState = subscribeNativeScreenShareState((ev) => {
      setPerms((prev) => {
        const nextActive = Boolean(ev.active);
        const nextMode = ev.mode || 'none';
        if (prev.screenShareActive === nextActive && prev.screenShareMode === nextMode) {
          return prev;
        }
        return {
          ...prev,
          screenShareActive: nextActive,
          screenShareMode: nextMode,
        };
      });
    });
    window.addEventListener('focus', refreshStatus);
    document.addEventListener('visibilitychange', refreshStatus);
    return () => {
      window.clearInterval(pollTimer);
      unsubState();
      window.removeEventListener('focus', refreshStatus);
      document.removeEventListener('visibilitychange', refreshStatus);
    };
  }, [isNativeApk, refreshStatus]);

  if (!isNativeApk) {
    return null;
  }

  const allChecks = [
    Boolean(perms.accessibility),
    Boolean(perms.overlay),
    Boolean(perms.writeSettings),
    Boolean(perms.batteryUnrestricted),
  ];
  const grantedTotalCount = allChecks.filter(Boolean).length;

  const handleToggleScreenShare = async () => {
    if (busyAction !== null || !canRunAction()) return;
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
    if (busyAction !== null || !canRunAction()) return;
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

  const StatusBadge = ({ active }: { active: boolean }) => (
    <span
      className={`text-[11px] font-semibold whitespace-nowrap shrink-0 px-2.5 py-1 rounded-lg ${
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
              Permission &amp; OEM Health Manager
            </p>
            <p className="text-xs text-[#6B6259] dark:text-[#A89C8E] truncate">
              {perms.oemSkin && perms.oemSkin !== 'Android'
                ? `${perms.oemSkin} · Screen vision, voice & system control`
                : 'Screen vision, app launching & background resilience'}
            </p>
          </div>
        </div>
        <span className="text-[11px] font-mono tabular-nums font-semibold px-2.5 py-1 rounded-xl clay-inset text-[#2C6769] dark:text-[#63BEB9] shrink-0">
          {grantedTotalCount}/{allChecks.length}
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

      {/* System & OEM Resilience Controls */}
      <div className="rounded-2xl clay-inset divide-y divide-[#1F1B18]/[0.06] dark:divide-[#F4EEE6]/[0.08] overflow-hidden">
        {/* 1. Accessibility (Screen Control & Vision) */}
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
            className={`min-h-[36px] px-3 rounded-xl text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
              perms.accessibility
                ? 'clay-btn-teal text-white'
                : 'clay-btn-primary text-white'
            }`}
          >
            {perms.accessibility ? 'Active' : 'Enable'}
          </button>
        </div>

        {/* 2. Display Over Other Apps */}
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

        {/* 3. Modify System Settings */}
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <SlidersHorizontal size={15} className="text-[#2C6769] dark:text-[#63BEB9] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                Modify System Settings
              </p>
              <p className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate">
                {perms.writeSettings
                  ? 'Direct screen brightness & system settings active'
                  : 'Allow JARVIS to set exact screen brightness'}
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

        {/* 4. Unrestricted Battery */}
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BatteryCharging size={15} className="text-[#2C6769] dark:text-[#63BEB9] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                Unrestricted Battery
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

        {/* 5. OEM Autostart & Background Keeper (MIUI/HyperOS, OneUI, ColorOS, FuntouchOS, Hello UI) */}
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Cpu size={15} className="text-[#2C6769] dark:text-[#63BEB9] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                OEM Background Autostart
              </p>
              <p className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate">
                Prevent {perms.oemSkin && perms.oemSkin !== 'Android' ? perms.oemSkin : 'OEM'} task killer from stopping JARVIS
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              haptics.light();
              void openNativeOemAutoStartSettings();
            }}
            className="min-h-[36px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] whitespace-nowrap shrink-0"
          >
            Configure
          </button>
        </div>
      </div>
    </div>
  );
};
