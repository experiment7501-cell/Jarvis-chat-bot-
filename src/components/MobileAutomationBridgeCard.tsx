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
  Mic,
  Camera,
  Phone,
  Users,
  Bell,
  BellOff,
  Cpu,
} from 'lucide-react';
import { isNativeApp } from '../lib/apiConfig';
import {
  getAutoScreenVisionEnabled,
  getNativePermissionsStatus,
  openNativeAccessibilitySettings,
  openNativeDndPolicySettings,
  openNativeOemAutoStartSettings,
  openNativeOverlaySettings,
  openNativeWriteSettingsPermission,
  requestNativeCallPermission,
  requestNativeCameraPermission,
  requestNativeContactsPermission,
  requestNativeMicrophonePermission,
  requestNativeNotificationPermission,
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

  const refreshStatus = useCallback(() => {
    if (!isNativeApk) return;
    void getNativePermissionsStatus().then((res) => {
      if (res) setPerms((prev) => ({ ...prev, ...res }));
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
    window.addEventListener('focus', refreshStatus);
    document.addEventListener('visibilitychange', refreshStatus);
    return () => {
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
    Boolean(perms.microphone),
    Boolean(perms.camera),
    Boolean(perms.contacts),
    Boolean(perms.callPhone),
    Boolean(perms.notifications),
    Boolean(perms.overlay),
    Boolean(perms.dndPolicy),
    Boolean(perms.writeSettings),
    Boolean(perms.batteryUnrestricted),
  ];
  const grantedTotalCount = allChecks.filter(Boolean).length;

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
          {grantedTotalCount}/10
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

      {/* System & Runtime Permissions List */}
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

        {/* 2. Microphone */}
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Mic size={15} className="text-[#2C6769] dark:text-[#63BEB9] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                Microphone &amp; All-Time Listening
              </p>
              <p className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate">
                {perms.microphone
                  ? 'Continuous background & foreground voice unlocked'
                  : 'Required for voice commands & background service'}
              </p>
            </div>
          </div>
          {perms.microphone ? (
            <StatusBadge active />
          ) : (
            <button
              type="button"
              onClick={() => {
                haptics.light();
                void requestNativeMicrophonePermission().then(() => refreshStatus());
              }}
              className="min-h-[36px] px-3 rounded-xl clay-btn-primary text-[11px] font-semibold whitespace-nowrap shrink-0"
            >
              Allow
            </button>
          )}
        </div>

        {/* 3. Camera */}
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Camera size={15} className="text-[#2C6769] dark:text-[#63BEB9] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                Camera &amp; Live Vision
              </p>
              <p className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate">
                {perms.camera
                  ? 'Live Camera HUD & visual analysis active'
                  : 'Allow JARVIS to see through your camera'}
              </p>
            </div>
          </div>
          {perms.camera ? (
            <StatusBadge active />
          ) : (
            <button
              type="button"
              onClick={() => {
                haptics.light();
                void requestNativeCameraPermission().then(() => refreshStatus());
              }}
              className="min-h-[36px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] whitespace-nowrap shrink-0"
            >
              Allow
            </button>
          )}
        </div>

        {/* 4. Contacts */}
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Users size={15} className="text-[#2C6769] dark:text-[#63BEB9] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                Contacts Directory
              </p>
              <p className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate">
                {perms.contacts
                  ? 'Name-to-number matching active for calls & WhatsApp'
                  : 'Match spoken contact names for calls & WhatsApp'}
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
                void requestNativeContactsPermission().then(() => refreshStatus());
              }}
              className="min-h-[36px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] whitespace-nowrap shrink-0"
            >
              Allow
            </button>
          )}
        </div>

        {/* 5. Direct Phone Calls */}
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Phone size={15} className="text-[#2C6769] dark:text-[#63BEB9] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                Direct Phone Calling
              </p>
              <p className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate">
                {perms.callPhone
                  ? 'Hands-free direct SIM calling active'
                  : 'Place phone calls directly without tapping dial'}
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
                void requestNativeCallPermission().then(() => refreshStatus());
              }}
              className="min-h-[36px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] whitespace-nowrap shrink-0"
            >
              Allow
            </button>
          )}
        </div>

        {/* 6. Foreground Service Notifications */}
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Bell size={15} className="text-[#2C6769] dark:text-[#63BEB9] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                Service Notifications
              </p>
              <p className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate">
                {perms.notifications
                  ? 'Foreground service status & timers enabled'
                  : 'Required on Android 13+ for background service badge'}
              </p>
            </div>
          </div>
          {perms.notifications ? (
            <StatusBadge active />
          ) : (
            <button
              type="button"
              onClick={() => {
                haptics.light();
                void requestNativeNotificationPermission().then(() => refreshStatus());
              }}
              className="min-h-[36px] px-3 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6] whitespace-nowrap shrink-0"
            >
              Allow
            </button>
          )}
        </div>

        {/* 7. Display Over Other Apps */}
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

        {/* 8. Do Not Disturb Policy Access */}
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BellOff size={15} className="text-[#2C6769] dark:text-[#63BEB9] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                Do Not Disturb Control
              </p>
              <p className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate">
                {perms.dndPolicy
                  ? 'Hands-free DND & silent mode switching active'
                  : 'Allow JARVIS to toggle Do Not Disturb mode'}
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

        {/* 9. Modify System Settings */}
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

        {/* 10. Background Battery & OEM Autostart Protection */}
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

        {/* 11. OEM Autostart & Background Keeper (MIUI/HyperOS, OneUI, ColorOS, FuntouchOS, Hello UI) */}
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
