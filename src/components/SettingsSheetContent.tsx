import React from 'react';
import { motion } from 'motion/react';
import { Users, ChevronRight } from 'lucide-react';
import type { AppSettings, MemoryCategory, MemoryItem, VoiceEngineType } from '../types';
import { haptics } from '../lib/haptics';
import { SPRING_SNAPPY } from '../lib/motion';
import { PWAInstallButton } from './PWAInstallButton';
import { VoiceEngineCard } from './VoiceEngineCard';
import { MemoryBankCard } from './MemoryBankCard';
import { ServerConnectionCard } from './ServerConnectionCard';
import { MobileAutomationBridgeCard } from './MobileAutomationBridgeCard';
import { LocalBridgeCard } from './LocalBridgeCard';

interface SettingToggleRowProps {
  title: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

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
      className="w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-4 text-left hover:bg-[#1F1B18]/[0.025] dark:hover:bg-[#F4EEE6]/[0.045] transition-colors"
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
  return (
    <div className="space-y-4">
      <PWAInstallButton variant="card" />

      {/* Connected Google Contacts Quick Access */}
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
              <p className="text-sm font-semibold text-[#1F1B18] dark:text-[#F4EEE6] truncate">Google Contacts</p>
              <p className="text-xs text-[#6B6259] dark:text-[#A89C8E] truncate">
                Sign in to search, call, WhatsApp, and manage contacts
              </p>
            </div>
          </div>
          <ChevronRight size={16} className="text-[#8A8075] dark:text-[#8E8275] shrink-0" />
        </button>
      </div>

      <div className="rounded-3xl clay-card divide-y divide-[#1F1B18]/[0.06] dark:divide-[#F4EEE6]/[0.08] overflow-hidden">
        <SettingToggleRow
          title="Wake Word Mode (“Jarvis”)"
          description={
            wakeWordSupported
              ? wakeWordPermissionDenied
                ? 'Microphone permission blocked — allow mic access to use hands-free mode'
                : 'Listen continuously for “Jarvis” or “Hey Jarvis” hands-free'
              : 'Web Speech API is not supported in this browser'
          }
          checked={settings.wakeWord}
          onChange={(val) => onUpdateSetting('wakeWord', val)}
        />
        <SettingToggleRow
          title="Keep Jarvis Awake (Screen Wake Lock)"
          description={
            wakeLockActive
              ? 'Screen Wake Lock & MediaSession audio keep-alive active'
              : 'Prevent screen sleep & keep audio session alive while listening'
          }
          checked={settings.keepAwake}
          onChange={(val) => onUpdateSetting('keepAwake', val)}
        />
        <SettingToggleRow
          title="Web Search Grounding"
          description="Use live Google Search for up-to-date answers"
          checked={settings.webSearch}
          onChange={(val) => onUpdateSetting('webSearch', val)}
        />
        <SettingToggleRow
          title="Device Hardware & OS Automation"
          description="Allow browser, Android mobile, camera, GPS, and PC bridge actions"
          checked={settings.hardwareTools}
          onChange={(val) => onUpdateSetting('hardwareTools', val)}
        />
        <SettingToggleRow
          title="Conversation Memory & Self-Learning"
          description="Auto-learn personal facts & preferences into Memory Bank"
          checked={settings.memory}
          onChange={(val) => onUpdateSetting('memory', val)}
        />
        <SettingToggleRow
          title="Spoken Replies"
          description="Read chat responses aloud automatically"
          checked={settings.spokenReplies}
          onChange={(val) => onUpdateSetting('spokenReplies', val)}
        />
        <SettingToggleRow
          title="Haptic Feedback"
          description="Subtle vibration on mobile taps and actions"
          checked={settings.haptics}
          onChange={(val) => onUpdateSetting('haptics', val)}
        />
      </div>

      <VoiceEngineCard
        selectedEngine={settings.voiceEngine}
        onChangeEngine={(engine) => onUpdateSetting('voiceEngine', engine)}
        onPreviewVoice={onPreviewVoice}
      />

      <MemoryBankCard
        memories={memories}
        onAddMemory={onAddMemory}
        onUpdateMemory={onUpdateMemory}
        onDeleteMemory={onDeleteMemory}
        onClearAll={onClearMemories}
      />

      <ServerConnectionCard />

      <MobileAutomationBridgeCard />

      <LocalBridgeCard />

      <div className="rounded-3xl clay-card p-4 space-y-2.5">
        <p className="text-xs font-semibold text-[#1F1B18] dark:text-[#F4EEE6]">Voice Quick Commands</p>
        <div className="grid grid-cols-2 gap-2 text-xs text-[#5E544B] dark:text-[#D4C9BC] font-medium">
          <div className="rounded-2xl clay-inset px-3 py-2">&ldquo;Hey Jarvis&rdquo;</div>
          <div className="rounded-2xl clay-inset px-3 py-2">&ldquo;Open camera&rdquo;</div>
          <div className="rounded-2xl clay-inset px-3 py-2">&ldquo;Voice call&rdquo;</div>
          <div className="rounded-2xl clay-inset px-3 py-2">&ldquo;Awaaz band karo&rdquo;</div>
        </div>
      </div>
    </div>
  );
};

export default SettingsSheetContent;
