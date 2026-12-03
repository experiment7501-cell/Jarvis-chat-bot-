import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Users, ChevronRight, ChevronDown, ChevronUp, Monitor } from 'lucide-react';
import type { AppSettings, MemoryCategory, MemoryItem, VoiceEngineType } from '../types';
import { haptics } from '../lib/haptics';
import { SPRING_SNAPPY } from '../lib/motion';
import { getBridgeUrl, DEFAULT_LOCAL_BRIDGE_URL, isAndroidDevice } from '../lib/automationBridge';
import { PWAInstallButton } from './PWAInstallButton';
import { VoiceEngineCard } from './VoiceEngineCard';
import { MemoryBankCard } from './MemoryBankCard';
import { GeminiApiKeyCard } from './ServerConnectionCard';
import { MobileAutomationBridgeCard } from './MobileAutomationBridgeCard';
import { LocalBridgeCard } from './LocalBridgeCard';

interface SettingToggleRowProps {
  title: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

const SectionLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="px-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#7A7066] dark:text-[#9A8E80]">
    {children}
  </p>
);

const SettingToggleRow: React.FC<SettingToggleRowProps> = React.memo(
  ({ title, description, checked, onChange }) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => {
        haptics.light();
        onChange(!checked);
      }}
      className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-4 text-left hover:bg-[#1F1B18]/[0.025] dark:hover:bg-[#F4EEE6]/[0.045] transition-colors"
    >
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6]">{title}</p>
        <p className="text-xs text-[#6B6259] dark:text-[#A89C8E] mt-0.5">{description}</p>
      </div>
      <span
        className={`w-12 h-7 rounded-full p-1 transition-colors duration-150 shrink-0 flex items-center justify-start ${
          checked ? 'clay-btn-teal' : 'clay-inset'
        }`}
      >
        <motion.span
          initial={false}
          animate={{ x: checked ? 20 : 0 }}
          transition={SPRING_SNAPPY}
          className="w-5 h-5 rounded-full bg-[#FFFDF9] dark:bg-[#F4EEE6] shadow-sm transform-gpu"
        />
      </span>
    </button>
  )
);
SettingToggleRow.displayName = 'SettingToggleRow';

export interface SettingsSheetContentProps {
  settings: AppSettings;
  wakeWordSupported: boolean;
  wakeWordPermissionDenied: boolean;
  wakeLockActive: boolean;
  savedUserName: string | null;
  memories: MemoryItem[];
  onUpdateSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
  onPreviewVoice: (engine: VoiceEngineType) => void;
  onAddMemory: (category: MemoryCategory, content: string, importance: number) => void;
  onUpdateMemory: (
    id: string,
    updates: { category: MemoryCategory; content: string; importance: number }
  ) => void;
  onDeleteMemory: (id: string) => void;
  onClearMemories: () => void;
  onOpenContacts: () => void;
}

const SettingsSheetContent: React.FC<SettingsSheetContentProps> = ({
  settings,
  wakeWordSupported,
  wakeWordPermissionDenied,
  wakeLockActive,
  memories,
  onUpdateSetting,
  onPreviewVoice,
  onAddMemory,
  onUpdateMemory,
  onDeleteMemory,
  onClearMemories,
  onOpenContacts,
}) => {
  const isDesktopPc = !isAndroidDevice();
  const [showRemoteBridge, setShowRemoteBridge] = useState<boolean>(() => {
    const customBridge = getBridgeUrl().trim();
    return Boolean(customBridge) && customBridge !== DEFAULT_LOCAL_BRIDGE_URL;
  });

  return (
    <div className="space-y-5 pb-2">
      <PWAInstallButton variant="card" />

      {/* Contacts */}
      <section className="space-y-2">
        <SectionLabel>Directory</SectionLabel>
        <div className="rounded-3xl clay-card overflow-hidden">
          <button
            type="button"
            onClick={() => {
              haptics.light();
              onOpenContacts();
            }}
            className="w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#1F1B18]/[0.025] dark:hover:bg-[#F4EEE6]/[0.045] transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#2C6769] dark:text-[#63BEB9] shrink-0">
                <Users size={17} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                  Contacts
                </p>
                <p className="text-xs text-[#6B6259] dark:text-[#A89C8E] truncate">
                  Google &amp; phone directory for calls and messages
                </p>
              </div>
            </div>
            <ChevronRight size={16} className="text-[#8A8075] dark:text-[#8E8275] shrink-0" />
          </button>
        </div>
      </section>

      {/* Core Preferences */}
      <section className="space-y-2">
        <SectionLabel>Preferences</SectionLabel>
        <div className="rounded-3xl clay-card divide-y divide-[#1F1B18]/[0.06] dark:divide-[#F4EEE6]/[0.08] overflow-hidden">
          <SettingToggleRow
            title="Wake Word"
            description={
              wakeWordSupported
                ? wakeWordPermissionDenied
                  ? 'Microphone permission blocked'
                  : 'Listen hands-free for “Hey Jarvis”'
                : 'Not supported in this browser'
            }
            checked={settings.wakeWord}
            onChange={(val) => onUpdateSetting('wakeWord', val)}
          />
          <SettingToggleRow
            title="Keep Screen Awake"
            description={
              wakeLockActive
                ? 'Active while listening'
                : 'Prevent screen sleep during voice sessions'
            }
            checked={settings.keepAwake}
            onChange={(val) => onUpdateSetting('keepAwake', val)}
          />
          <SettingToggleRow
            title="Web Search"
            description="Include live Google Search results"
            checked={settings.webSearch}
            onChange={(val) => onUpdateSetting('webSearch', val)}
          />
          <SettingToggleRow
            title="Device Automation"
            description="Allow apps, screen, and hardware actions"
            checked={settings.hardwareTools}
            onChange={(val) => onUpdateSetting('hardwareTools', val)}
          />
          <SettingToggleRow
            title="Memory"
            description="Remember facts and preferences"
            checked={settings.memory}
            onChange={(val) => onUpdateSetting('memory', val)}
          />
          <SettingToggleRow
            title="Spoken Replies"
            description="Read responses aloud automatically"
            checked={settings.spokenReplies}
            onChange={(val) => onUpdateSetting('spokenReplies', val)}
          />
          <SettingToggleRow
            title="Haptics"
            description="Subtle vibration feedback"
            checked={settings.haptics}
            onChange={(val) => onUpdateSetting('haptics', val)}
          />
        </div>
      </section>

      {/* Voice */}
      <section className="space-y-2">
        <SectionLabel>Voice</SectionLabel>
        <VoiceEngineCard
          selectedEngine={settings.voiceEngine}
          onChangeEngine={(engine) => onUpdateSetting('voiceEngine', engine)}
          onPreviewVoice={onPreviewVoice}
        />
      </section>

      {/* Memory */}
      <section className="space-y-2">
        <SectionLabel>Memory</SectionLabel>
        <MemoryBankCard
          memories={memories}
          onAddMemory={onAddMemory}
          onUpdateMemory={onUpdateMemory}
          onDeleteMemory={onDeleteMemory}
          onClearAll={onClearMemories}
        />
      </section>

      {/* System & API */}
      <section className="space-y-2">
        <SectionLabel>System &amp; API</SectionLabel>
        <div className="space-y-3">
          <MobileAutomationBridgeCard />
          {isDesktopPc && <LocalBridgeCard />}
          <GeminiApiKeyCard />
        </div>
      </section>

      {/* Remote Desktop Bridge (on mobile devices) */}
      {!isDesktopPc && (
        <section className="space-y-2">
          <SectionLabel>Desktop Companion</SectionLabel>
          <div className="rounded-3xl clay-card overflow-hidden">
            <button
              type="button"
              onClick={() => {
                haptics.light();
                setShowRemoteBridge((v) => !v);
              }}
              aria-expanded={showRemoteBridge}
              className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#1F1B18]/[0.025] dark:hover:bg-[#F4EEE6]/[0.045] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-2xl clay-inset flex items-center justify-center text-[#2C6769] dark:text-[#63BEB9] shrink-0">
                  <Monitor size={16} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">
                    Remote PC Bridge
                  </p>
                  <p className="text-xs text-[#6B6259] dark:text-[#A89C8E] truncate">
                    Control a Windows, macOS, or Linux PC on your network
                  </p>
                </div>
              </div>
              {showRemoteBridge ? (
                <ChevronUp size={16} className="text-[#8A8075] dark:text-[#8E8275] shrink-0" />
              ) : (
                <ChevronDown size={16} className="text-[#8A8075] dark:text-[#8E8275] shrink-0" />
              )}
            </button>
          </div>

          {showRemoteBridge && (
            <div className="pt-1">
              <LocalBridgeCard />
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default SettingsSheetContent;
