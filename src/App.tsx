import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
  Component,
  type ReactNode,
} from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Settings,
  History,
  Trash2,
  RefreshCw,
  AlertTriangle,
  Brain,
  Timer,
  X,
} from 'lucide-react';
import type {
  ActiveTimerItem,
  AppSettings,
  AutomationLogEntry,
  ChatContentPart,
  ChatContentTurn,
  ChatMediaAttachment,
  GroundingSource,
  MemoryCategory,
  MemoryItem,
  Message,
  ToolCallItem,
  VoiceEngineType,
} from './types';
import { haptics, isHapticsEnabled, setHapticsEnabled } from './lib/haptics';
import { getCustomApiKey } from './lib/apiConfig';
import { uploadVideoToGeminiFiles } from './lib/directGemini';
import {
  createAttachmentFromCameraBase64,
  MAX_ATTACHMENTS_PER_MESSAGE,
  prepareMediaFiles,
  revokeAttachmentPreview,
} from './lib/mediaAttachments';
import {
  executeAutomationAction,
  executeBridgeCommand,
  formatActionDisplayLabel,
  getAutomationTier,
  isSensitiveBridgeAction,
} from './lib/automationBridge';
import {
  addManualMemory,
  buildMemoryPromptBlock,
  clearMemoryBank,
  deleteMemoryById,
  evaluateThrottledLearningTurn,
  extractInstantNameCandidate,
  extractUserNameFromMemories,
  loadMemories,
  mergeLearnedMemories,
  updateMemoryById,
} from './lib/memoryBank';
import { EASE_OUT_EXPO, SPRING_SNAPPY } from './lib/motion';
import {
  checkPiperModelCached,
  downloadPiperVoiceModel,
} from './lib/piperTts';
import { playTimerAlarmChime, playWakeAcknowledgementTone } from './lib/soundEffects';
import {
  ChatApiError,
  createStreamingSpeechSession,
  extractLearnedMemories,
  streamChat,
  speakReply,
  stopSpokenReply,
  type StreamingSpeechSession,
} from './services/jarvisApi';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useSpeechDictation } from './hooks/useSpeechDictation';
import { useNativeAndroid } from './hooks/useNativeAndroid';
import { useWakeWord } from './hooks/useWakeWord';
import { JarvisMark } from './components/JarvisMark';
import { VoiceHub, type SuggestionItem } from './components/VoiceHub';
import { ChatWorkspace, type AttachmentNotice } from './components/ChatWorkspace';
import { LiveVoiceMode } from './components/LiveVoiceMode';
import { LiveVisionMode } from './components/LiveVisionMode';
import {
  MobileBottomSheet,
  WaterStaggerGroup,
  WaterStaggerItem,
  type OriginRect,
} from './components/MobileBottomSheet';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ServerConnectionCard } from './components/ServerConnectionCard';
import { MemoryBankCard } from './components/MemoryBankCard';
import { LocalBridgeCard } from './components/LocalBridgeCard';
import { MobileAutomationBridgeCard } from './components/MobileAutomationBridgeCard';
import { VoiceEngineCard } from './components/VoiceEngineCard';
import { GlassCottonDock, type DockTabId } from './components/GlassCottonDock';

const STORAGE_MESSAGES_KEY = 'jarvis_messages_v2';
const STORAGE_SETTINGS_KEY = 'jarvis_settings_v5';
const LEGACY_SETTINGS_KEY_V4 = 'jarvis_settings_v4';
const LEGACY_SETTINGS_KEY_V3 = 'jarvis_settings_v3';

const DEFAULT_SETTINGS: AppSettings = {
  webSearch: false,
  memory: true,
  hardwareTools: true,
  spokenReplies: true,
  voiceEngine: 'piper',
  haptics: true,
  wakeWord: false,
  keepAwake: true,
};

const QUICK_SUGGESTIONS: SuggestionItem[] = [
  { label: 'Today’s top tech headlines', prompt: 'Summarize today’s top 3 technology news stories concisely.' },
  { label: 'Check my current location', prompt: 'Where am I right now? Use my device location.' },
  { label: 'Set a 5 minute focus timer', prompt: 'Set a 5 minute timer labeled Focus Session.' },
];

type ActivePane = 'hub' | 'chat';
type ActiveOverlay = 'none' | 'voice' | 'camera' | 'settings' | 'history';

function createId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadSavedMessages(): Message[] {
  try {
    const raw = localStorage.getItem(STORAGE_MESSAGES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistMessages(messages: Message[]): void {
  try {
    const recent = messages.slice(-100).map((msg, idx, arr) => {
      const keepRecentImage = idx >= arr.length - 6;
      let nextMsg: Message = msg;

      if (msg.imagePreview && !keepRecentImage) {
        const { imagePreview: _omitted, ...rest } = nextMsg;
        nextMsg = rest;
      }

      if (nextMsg.attachments && nextMsg.attachments.length > 0) {
        const sanitizedAttachments: ChatMediaAttachment[] = nextMsg.attachments.map((att) => {
          // Strip non-serializable File handles, heavy video base64, and ephemeral blob: URLs
          if (att.kind === 'video') {
            return {
              id: att.id,
              kind: att.kind,
              mimeType: att.mimeType,
              name: att.name,
              sizeBytes: att.sizeBytes,
              previewUrl: '',
              ...(att.fileUri ? { fileUri: att.fileUri } : {}),
              uploadMode: att.uploadMode,
            };
          }
          if (!keepRecentImage) {
            return {
              id: att.id,
              kind: att.kind,
              mimeType: att.mimeType,
              name: att.name,
              sizeBytes: att.sizeBytes,
              previewUrl: '',
              uploadMode: att.uploadMode,
            };
          }
          return {
            id: att.id,
            kind: att.kind,
            mimeType: att.mimeType,
            name: att.name,
            sizeBytes: att.sizeBytes,
            previewUrl: att.previewUrl.startsWith('blob:') ? '' : att.previewUrl,
            ...(att.dataBase64 ? { dataBase64: att.dataBase64 } : {}),
            uploadMode: att.uploadMode,
          };
        });
        nextMsg = { ...nextMsg, attachments: sanitizedAttachments };
      }

      return nextMsg;
    });
    localStorage.setItem(STORAGE_MESSAGES_KEY, JSON.stringify(recent));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function loadSavedSettings(): AppSettings {
  try {
    const v5Raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    const legacyRaw =
      localStorage.getItem(LEGACY_SETTINGS_KEY_V4) ||
      localStorage.getItem(LEGACY_SETTINGS_KEY_V3);
    const raw = v5Raw || legacyRaw;
    const parsed = raw ? JSON.parse(raw) : {};
    const validEngine: VoiceEngineType =
      parsed.voiceEngine === 'piper' ||
      parsed.voiceEngine === 'browser' ||
      parsed.voiceEngine === 'gemini'
        ? parsed.voiceEngine
        : 'piper';
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      // Ensure users migrating from v3/v4 get automatic spoken replies enabled by default
      spokenReplies: v5Raw ? Boolean(parsed.spokenReplies ?? true) : true,
      keepAwake: parsed.keepAwake !== undefined ? Boolean(parsed.keepAwake) : true,
      voiceEngine: validEngine,
      haptics: isHapticsEnabled(),
    };
  } catch {
    return { ...DEFAULT_SETTINGS, haptics: isHapticsEnabled() };
  }
}

function formatRemainingCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] cotton-canvas text-[#1F1B18] flex flex-col items-center justify-center p-6 text-center">
          <div className="w-14 h-14 rounded-2xl clay-card flex items-center justify-center mb-4 text-[#C94B30]">
            <AlertTriangle size={22} />
          </div>
          <h1 className="font-display text-xl font-semibold">Something went wrong</h1>
          <p className="text-sm text-[#6B6259] mt-1.5 max-w-sm">
            JARVIS hit an unexpected state. Reload to restore your workspace cleanly.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 min-h-[46px] px-5 rounded-2xl clay-btn-primary font-semibold text-sm flex items-center gap-2"
          >
            <RefreshCw size={15} />
            <span>Reload JARVIS</span>
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

interface SettingToggleRowProps {
  title: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

const SettingToggleRow: React.FC<SettingToggleRowProps> = ({
  title,
  description,
  checked,
  onChange,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => {
      haptics.light();
      onChange(!checked);
    }}
    className="w-full min-h-[58px] px-4 py-3 flex items-center justify-between gap-4 text-left hover:bg-[#1F1B18]/[0.025] transition-colors"
  >
    <div className="min-w-0">
      <p className="text-sm font-semibold text-[#1F1B18]">{title}</p>
      <p className="text-xs text-[#6B6259] mt-0.5">{description}</p>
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
        className="w-5 h-5 rounded-full bg-[#FFFDF9] shadow-sm will-change-transform"
      />
    </span>
  </button>
);

function JarvisShell() {
  const isOnline = useOnlineStatus();

  const [messages, setMessages] = useState<Message[]>(loadSavedMessages);
  const [settings, setSettings] = useState<AppSettings>(loadSavedSettings);
  const [memories, setMemories] = useState<MemoryItem[]>(loadMemories);
  const [memoryToast, setMemoryToast] = useState<string | null>(null);
  const [activeTimers, setActiveTimers] = useState<ActiveTimerItem[]>([]);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [activePane, setActivePane] = useState<ActivePane>('hub');
  const [overlay, setOverlay] = useState<ActiveOverlay>('none');
  const [voiceAutoStartedFromUrl, setVoiceAutoStartedFromUrl] = useState(false);
  const [settingsOriginRect, setSettingsOriginRect] = useState<OriginRect | null>(null);
  const [settingsRippleKey, setSettingsRippleKey] = useState(0);
  const [input, setInput] = useState('');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [attachments, setAttachments] = useState<ChatMediaAttachment[]>([]);
  const [attachmentNotice, setAttachmentNotice] = useState<AttachmentNotice | null>(null);
  const [isPreparingMedia, setIsPreparingMedia] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeakingTts, setIsSpeakingTts] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [activeToolLabel, setActiveToolLabel] = useState<string | null>(null);

  const messagesRef = useRef(messages);
  const attachmentsRef = useRef(attachments);
  const settingsRef = useRef(settings);
  const memoriesRef = useRef(memories);
  const settingsBtnRef = useRef<HTMLButtonElement | null>(null);
  const memoryToastTimerRef = useRef<number | null>(null);
  const dictationHandoffTimerRef = useRef<number | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    messagesRef.current = messages;
    persistMessages(messages);
  }, [messages]);

  useEffect(() => {
    attachmentsRef.current = attachments;
  }, [attachments]);

  useEffect(() => {
    settingsRef.current = settings;
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    memoriesRef.current = memories;
  }, [memories]);

  // Countdown tick & chime alert for in-app timers
  useEffect(() => {
    if (activeTimers.length === 0) return;
    const interval = window.setInterval(() => {
      const now = Date.now();
      setNowTick(now);
      setActiveTimers((prev) => {
        let chimeNeeded = false;
        const next = prev.map((t) => {
          if (!t.completed && t.endsAt <= now) {
            chimeNeeded = true;
            return { ...t, completed: true };
          }
          return t;
        });
        if (chimeNeeded) {
          haptics.success();
          playTimerAlarmChime();
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeTimers.length]);

  // Check local OPFS / IndexedDB cache status for Offline Piper (`hi_IN-pratham-medium`) on mount
  // and begin background caching automatically if Offline Piper is the active voice engine
  useEffect(() => {
    void checkPiperModelCached().then((isCached) => {
      if (!isCached && settingsRef.current.voiceEngine === 'piper') {
        void downloadPiperVoiceModel();
      }
    });
  }, []);

  useNativeAndroid({
    overlay,
    activePane,
    onCloseOverlay: () => setOverlay('none'),
    onGoToHub: () => setActivePane('hub'),
  });

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      stopSpokenReply();
      if (memoryToastTimerRef.current !== null) {
        window.clearTimeout(memoryToastTimerRef.current);
      }
      if (dictationHandoffTimerRef.current !== null) {
        window.clearTimeout(dictationHandoffTimerRef.current);
      }
    };
  }, []);

  const showMemoryToast = useCallback((label: string) => {
    setMemoryToast(label);
    if (memoryToastTimerRef.current !== null) {
      window.clearTimeout(memoryToastTimerRef.current);
    }
    memoryToastTimerRef.current = window.setTimeout(() => {
      setMemoryToast(null);
      memoryToastTimerRef.current = null;
    }, 2800);
  }, []);

  const handleScheduleTimer = useCallback((durationSeconds: number, label: string) => {
    const now = Date.now();
    const safeSec = Math.max(5, Math.round(durationSeconds));
    setNowTick(now);
    setActiveTimers((prev) => [
      {
        id: createId(),
        label: label || 'JARVIS Timer',
        endsAt: now + safeSec * 1000,
        durationSeconds: safeSec,
        completed: false,
      },
      ...prev.slice(0, 3),
    ]);
  }, []);

  const handleAddMemory = useCallback(
    (category: MemoryCategory, content: string, importance: number) => {
      setMemories((prev) => addManualMemory(prev, category, content, importance));
      showMemoryToast('Memory saved');
    },
    [showMemoryToast]
  );

  const handleUpdateMemory = useCallback(
    (
      id: string,
      updates: { category: MemoryCategory; content: string; importance: number }
    ) => {
      setMemories((prev) => updateMemoryById(prev, id, updates));
      showMemoryToast('Memory updated');
    },
    [showMemoryToast]
  );

  const handleDeleteMemory = useCallback((id: string) => {
    setMemories((prev) => deleteMemoryById(prev, id));
  }, []);

  const handleClearMemories = useCallback(() => {
    setMemories(clearMemoryBank());
  }, []);

  const updateSetting = useCallback(<K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    if (key === 'haptics') {
      setHapticsEnabled(Boolean(value));
    }
    if (key === 'spokenReplies' && !value) {
      stopSpokenReply();
      setIsSpeakingTts(false);
      setSpeakingMessageId(null);
    }
    setSettings((prev) => ({
      ...prev,
      [key]: value,
      ...(key === 'wakeWord' && value === true ? { keepAwake: true } : {}),
    }));
  }, []);

  const appendSystemNote = useCallback((text: string, isError = false) => {
    setMessages((prev) => [
      ...prev,
      { id: createId(), role: 'system', text, timestamp: Date.now(), isError },
    ]);
  }, []);

  const handleStopGeneration = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    stopSpokenReply();
    setIsSpeakingTts(false);
    setSpeakingMessageId(null);
    setIsProcessing(false);
    setActiveToolLabel(null);
  }, []);

  const handleClearChat = useCallback(() => {
    handleStopGeneration();
    for (const msg of messagesRef.current) {
      msg.attachments?.forEach(revokeAttachmentPreview);
    }
    attachmentsRef.current.forEach(revokeAttachmentPreview);
    setMessages([]);
    setAttachments([]);
    setAttachmentNotice(null);
    setLiveTranscript('');
    try {
      localStorage.removeItem(STORAGE_MESSAGES_KEY);
    } catch {
      // ignore
    }
  }, [handleStopGeneration]);

  const handleSelectMediaFiles = useCallback(async (files: FileList) => {
    setIsPreparingMedia(true);
    setAttachmentNotice(null);
    try {
      const hasCustomKey = Boolean(getCustomApiKey());
      const result = await prepareMediaFiles(files, hasCustomKey, attachmentsRef.current.length);
      if (result.attachments.length > 0) {
        haptics.light();
        setAttachments((prev) =>
          [...prev, ...result.attachments].slice(0, MAX_ATTACHMENTS_PER_MESSAGE)
        );
      }
      if (result.notices.length > 0) {
        haptics.error();
        setAttachmentNotice({
          message: result.notices.join(' '),
          showSettingsCta: result.needsKeyForLargeVideo,
        });
      }
    } finally {
      setIsPreparingMedia(false);
    }
  }, []);

  const handleRemoveAttachment = useCallback((attachmentId: string) => {
    setAttachments((prev) => {
      const target = prev.find((a) => a.id === attachmentId);
      if (target) revokeAttachmentPreview(target);
      return prev.filter((a) => a.id !== attachmentId);
    });
  }, []);

  const closeOverlay = useCallback(() => {
    setOverlay('none');
    setVoiceAutoStartedFromUrl(false);
    if (getCustomApiKey()) {
      setAttachmentNotice((prev) => (prev?.showSettingsCta ? null : prev));
    }
  }, []);

  const openOverlay = useCallback(
    (next: ActiveOverlay) => {
      if (next === 'voice' || next === 'camera') {
        handleStopGeneration();
      }
      if (next !== 'voice') {
        setVoiceAutoStartedFromUrl(false);
      }
      if (next === 'settings' && settingsBtnRef.current) {
        const rect = settingsBtnRef.current.getBoundingClientRect();
        setSettingsOriginRect({
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
        });
        setSettingsRippleKey((k) => k + 1);
      }
      setOverlay(next);
    },
    [handleStopGeneration]
  );

  const speakAndTrack = useCallback(
    async (
      text: string,
      engineOverride?: VoiceEngineType,
      options?: { awaitModelDownload?: boolean; messageId?: string | null }
    ) => {
      setIsSpeakingTts(true);
      setSpeakingMessageId(options?.messageId ?? null);
      try {
        await speakReply(
          text,
          engineOverride ?? settingsRef.current.voiceEngine,
          options
        );
      } finally {
        setIsSpeakingTts(false);
        setSpeakingMessageId((prev) =>
          options?.messageId === undefined || prev === options?.messageId ? null : prev
        );
      }
    },
    []
  );

  const handleToggleSpeakMessage = useCallback(
    (msg: Message) => {
      if (isSpeakingTts && speakingMessageId === msg.id) {
        stopSpokenReply();
        setIsSpeakingTts(false);
        setSpeakingMessageId(null);
        return;
      }
      if (!msg.text.trim()) return;
      void speakAndTrack(msg.text, undefined, { messageId: msg.id });
    },
    [isSpeakingTts, speakingMessageId, speakAndTrack]
  );

  const recallRelevantMemory = useCallback(
    (queryText: string, sourceMessages?: Message[]): string => {
      const sections: string[] = [];

      // 1. Always inject compact top persistent Memory Bank records
      const bankBlock = buildMemoryPromptBlock(memoriesRef.current, queryText, 8);
      if (bankBlock) {
        sections.push(bankBlock);
      }

      // 2. Also recall older conversation snippets if Conversation Memory is enabled
      if (settingsRef.current.memory && queryText.trim()) {
        const pool = sourceMessages ?? messagesRef.current;
        const valid = pool.filter((m) => m.role !== 'system' && !m.isError && m.text.trim());
        if (valid.length > 8) {
        const olderCandidates = valid.slice(0, -8);
        const tokenize = (s: string) =>
          new Set(
            s
              .toLowerCase()
              .replace(/[^a-z0-9\u0900-\u097f\s]/g, ' ')
              .split(/\s+/)
              .filter((w) => w.length > 2)
          );

        const queryTokens = tokenize(queryText);
        if (queryTokens.size > 0) {
          const ranked = olderCandidates
            .map((msg) => {
              const msgTokens = tokenize(msg.text);
              let overlap = 0;
              for (const t of queryTokens) {
                if (msgTokens.has(t)) overlap += 1;
              }
              const score = overlap / Math.sqrt(queryTokens.size * Math.max(1, msgTokens.size));
              return { msg, score };
            })
            .filter((item) => item.score >= 0.25)
            .sort((a, b) => b.score - a.score)
            .slice(0, 3);

          if (ranked.length > 0) {
            sections.push(
              'Relevant earlier conversation:\n' +
                ranked
                  .map(
                    (item) =>
                      `${item.msg.role === 'user' ? 'User' : 'JARVIS'}: ${item.msg.text.slice(0, 240)}`
                  )
                  .join('\n')
            );
          }
        }
      }
    }

      return sections.join('\n\n');
    },
    []
  );

  const updateMessageAutomationLog = useCallback(
    (messageId: string, entry: AutomationLogEntry) => {
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== messageId) return m;
          const existing = m.automationLogs || [];
          const idx = existing.findIndex((item) => item.id === entry.id);
          const nextLogs =
            idx === -1
              ? [...existing, entry]
              : existing.map((item, i) => (i === idx ? entry : item));
          return { ...m, automationLogs: nextLogs };
        })
      );
    },
    []
  );

  const handleConfirmAutomation = useCallback(
    async (messageId: string, logEntry: AutomationLogEntry) => {
      const runningEntry: AutomationLogEntry = {
        ...logEntry,
        status: 'running',
        summary:
          logEntry.tier === 'pc_bridge'
            ? `Running ${logEntry.action} on local PC...`
            : `Running ${logEntry.action} on Android...`,
      };
      updateMessageAutomationLog(messageId, runningEntry);

      const res =
        logEntry.tier === 'pc_bridge'
          ? await executeBridgeCommand(logEntry.action, logEntry.params || {})
          : await executeAutomationAction(logEntry.action, logEntry.params || {}, {
              onScheduleTimer: handleScheduleTimer,
            });
      updateMessageAutomationLog(messageId, {
        ...logEntry,
        status: res.ok ? 'success' : 'error',
        summary: res.summary,
        timestamp: Date.now(),
        ...(res.launchAction ? { launchAction: res.launchAction } : {}),
      });
      if (res.ok) haptics.success();
      else haptics.error();
    },
    [updateMessageAutomationLog, handleScheduleTimer]
  );

  const handleCancelAutomation = useCallback(
    (messageId: string, logId: string) => {
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== messageId || !m.automationLogs) return m;
          return {
            ...m,
            automationLogs: m.automationLogs.map((log) =>
              log.id === logId
                ? { ...log, status: 'cancelled', summary: 'Cancelled by user.' }
                : log
            ),
          };
        })
      );
    },
    []
  );

  const executeAssistantTurn = useCallback(
    async (params: {
      baseMessages: Message[];
      targetUserMessage: Message;
      forceSpeakReply?: boolean;
      skipLearningCount?: boolean;
    }) => {
      const { baseMessages, targetUserMessage, forceSpeakReply, skipLearningCount } = params;

      if (!navigator.onLine) {
        haptics.error();
        setActivePane('chat');
        appendSystemNote('You are offline. Reconnect to send new messages.', true);
        return;
      }

      stopSpokenReply();
      setIsSpeakingTts(false);
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const aiMessageId = createId();

      // Keep context light: last 7 prior messages + current user turn = max 8 messages
      const historyBeforeTurn = baseMessages
        .slice(0, -1)
        .filter((m) => m.role !== 'system' && !m.isError && m.text.trim())
        .slice(-7);

      setMessages([
        ...baseMessages,
        { id: aiMessageId, role: 'ai', text: '', timestamp: Date.now() },
      ]);
      setActivePane('chat');
      setIsProcessing(true);
      setActiveToolLabel(null);

      let accumulatedText = '';
      let groundingUrls: GroundingSource[] = [];

      try {
        const currentUserParts: ChatContentPart[] = [{ text: targetUserMessage.text }];
        let usedFilesApi = false;

        const targetAttachments = targetUserMessage.attachments || [];
        if (targetAttachments.length > 0) {
          const updatedAttachments: ChatMediaAttachment[] = [];
          let attachmentsMutated = false;

          for (const att of targetAttachments) {
            if (att.fileUri) {
              usedFilesApi = true;
              currentUserParts.push({
                fileData: { fileUri: att.fileUri, mimeType: att.mimeType },
              });
              updatedAttachments.push(att);
              continue;
            }

            if (att.kind === 'video' && att.uploadMode === 'files_api' && att.rawFile) {
              const customKey = getCustomApiKey();
              if (!customKey) {
                throw new ChatApiError(
                  'Save your Gemini API key in Settings to upload videos larger than 4 MB via Gemini Files API.',
                  413
                );
              }
              const uploaded = await uploadVideoToGeminiFiles(
                customKey,
                att.rawFile,
                (label) => setActiveToolLabel(label),
                controller.signal
              );
              usedFilesApi = true;
              attachmentsMutated = true;
              const enriched: ChatMediaAttachment = {
                ...att,
                fileUri: uploaded.fileUri,
                mimeType: uploaded.mimeType,
              };
              updatedAttachments.push(enriched);
              currentUserParts.push({
                fileData: { fileUri: uploaded.fileUri, mimeType: uploaded.mimeType },
              });
              continue;
            }

            if (att.dataBase64) {
              currentUserParts.push({
                inlineData: { mimeType: att.mimeType, data: att.dataBase64 },
              });
              updatedAttachments.push(att);
              continue;
            }

            updatedAttachments.push(att);
          }

          if (attachmentsMutated) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === targetUserMessage.id ? { ...m, attachments: updatedAttachments } : m
              )
            );
          }
          setActiveToolLabel(null);
        } else if (targetUserMessage.imagePreview) {
          currentUserParts.push({
            inlineData: { mimeType: 'image/jpeg', data: targetUserMessage.imagePreview },
          });
        }

        const turns: ChatContentTurn[] = historyBeforeTurn.map((m) => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.text }],
        }));
        turns.push({ role: 'user', parts: currentUserParts });

        const memoryContext = recallRelevantMemory(
          targetUserMessage.text,
          baseMessages.slice(0, -1)
        );

        let pendingTurns = turns;
        let roundTrips = 0;
        const shouldAutoSpeak = Boolean(forceSpeakReply || settingsRef.current.spokenReplies);
        let activeSpeechSession: StreamingSpeechSession | null = null;
        let deltaRafId: number | null = null;

        const flushAccumulatedText = () => {
          if (deltaRafId !== null) {
            cancelAnimationFrame(deltaRafId);
            deltaRafId = null;
          }
          const snapshot = accumulatedText;
          setMessages((prev) =>
            prev.map((m) => (m.id === aiMessageId ? { ...m, text: snapshot } : m))
          );
        };

        while (roundTrips < 3) {
          let pendingToolCalls: ToolCallItem[] = [];
          let modelToolContent: ChatContentTurn | null = null;

          await streamChat({
            contents: pendingTurns,
            enableSearch: settingsRef.current.webSearch,
            enableHardwareTools: settingsRef.current.hardwareTools,
            memoryContext,
            forceDirect: usedFilesApi,
            signal: controller.signal,
            onDelta: (chunk) => {
              accumulatedText += chunk;

              // Coalesce React DOM state updates to 1x per animation frame (60/120fps)
              if (deltaRafId === null) {
                deltaRafId = requestAnimationFrame(() => {
                  deltaRafId = null;
                  const snapshot = accumulatedText;
                  setMessages((prev) =>
                    prev.map((m) => (m.id === aiMessageId ? { ...m, text: snapshot } : m))
                  );
                });
              }

              // Live Streaming Speech Queue: start synthesizing and speaking completed sentences
              // immediately while the rest of a long reply is still streaming!
              if (shouldAutoSpeak && pendingToolCalls.length === 0) {
                if (!activeSpeechSession) {
                  activeSpeechSession = createStreamingSpeechSession(
                    settingsRef.current.voiceEngine,
                    {
                      onStartSpeaking: () => {
                        setIsSpeakingTts(true);
                        setSpeakingMessageId(aiMessageId);
                      },
                      onStopSpeaking: () => {
                        setIsSpeakingTts(false);
                        setSpeakingMessageId((prev) => (prev === aiMessageId ? null : prev));
                      },
                    }
                  );
                }
                activeSpeechSession.pushStreamingText(accumulatedText);
              }
            },
            onGrounding: (urls) => {
              groundingUrls = urls;
              setMessages((prev) =>
                prev.map((m) => (m.id === aiMessageId ? { ...m, groundingUrls: urls } : m))
              );
            },
            onToolCall: (calls, modelContent) => {
              pendingToolCalls = calls;
              modelToolContent = modelContent;
            },
          });

          flushAccumulatedText();

          if (pendingToolCalls.length === 0 || controller.signal.aborted) {
            break;
          }

          // If a tool call was emitted, reset any partial pre-tool speech session before the next round-trip
          if (activeSpeechSession) {
            activeSpeechSession.cancel();
            activeSpeechSession = null;
          }

          roundTrips += 1;

          const responseParts: ChatContentPart[] = [];
          for (const call of pendingToolCalls) {
            const callName = call.name || 'unknown_tool';
            const callArgs = call.args || {};
            const logId = createId();
            const tier = getAutomationTier(callName);

            // Pause sensitive PC or mobile commands behind inline user confirmation card
            if (isSensitiveBridgeAction(callName, callArgs)) {
              const phoneTarget = String(
                callArgs.phone_number || callArgs.phoneNumber || callArgs.phone || ''
              ).trim();
              const smsPreview = String(callArgs.message || callArgs.text || '').trim();
              const detail =
                callName === 'send_sms'
                  ? `Confirm sending SMS to ${phoneTarget || 'recipient'}${
                      smsPreview ? `: "${smsPreview.slice(0, 80)}"` : ''
                    }`
                  : callName === 'run_android_os_action' || callName === 'android_system_control'
                    ? `Confirm sensitive Android OS action: ${String(
                        callArgs.action || callArgs.command || 'lock_screen'
                      )}`
                    : callName === 'run_custom_script'
                      ? `Confirm running PC command: ${String(callArgs.command || '')}`
                      : `Confirm sensitive PC action: ${String(callArgs.command || callName)}`;

              updateMessageAutomationLog(aiMessageId, {
                id: logId,
                action: callName,
                tier,
                status: 'pending_confirm',
                summary: detail,
                params: callArgs,
                timestamp: Date.now(),
              });

              responseParts.push({
                functionResponse: {
                  ...(call.id ? { id: call.id } : {}),
                  name: callName,
                  response: {
                    status: 'awaiting_user_confirmation',
                    message:
                      'A confirmation card has been displayed in chat. Ask the user to tap Confirm & Run to execute this sensitive action.',
                  },
                },
              });
              continue;
            }

            setActiveToolLabel(formatActionDisplayLabel(callName));
            updateMessageAutomationLog(aiMessageId, {
              id: logId,
              action: callName,
              tier,
              status: 'running',
              summary: formatActionDisplayLabel(callName),
              params: callArgs,
              timestamp: Date.now(),
            });

            const result = await executeAutomationAction(callName, callArgs, {
              onScheduleTimer: handleScheduleTimer,
            });

            updateMessageAutomationLog(aiMessageId, {
              id: logId,
              action: callName,
              tier,
              status: result.ok ? 'success' : 'error',
              summary: result.summary,
              params: callArgs,
              timestamp: Date.now(),
              ...(result.launchAction ? { launchAction: result.launchAction } : {}),
            });

            responseParts.push({
              functionResponse: {
                ...(call.id ? { id: call.id } : {}),
                name: callName,
                response: result.response,
              },
            });
            if (result.inlineImageBase64) {
              responseParts.push({
                inlineData: { mimeType: 'image/jpeg', data: result.inlineImageBase64 },
              });
            }
          }

          setActiveToolLabel('Analyzing results...');

          const assistantTurn: ChatContentTurn = modelToolContent || {
            role: 'model',
            parts: pendingToolCalls.map((call) => ({
              functionCall: {
                ...(call.id ? { id: call.id } : {}),
                name: call.name,
                args: call.args || {},
              },
            })),
          };

          pendingTurns = [
            ...pendingTurns,
            assistantTurn,
            { role: 'user', parts: responseParts },
          ];
        }

        if (!accumulatedText.trim() && !controller.signal.aborted) {
          accumulatedText = 'Done.';
          setMessages((prev) =>
            prev.map((m) => (m.id === aiMessageId ? { ...m, text: accumulatedText } : m))
          );
        }

        if (!controller.signal.aborted) {
          // 1. Instant local user-name capture so JARVIS remembers the user's name immediately
          if (settingsRef.current.memory) {
            const instantName = extractInstantNameCandidate(targetUserMessage.text);
            if (instantName) {
              const { memories: updated, changedCount } = mergeLearnedMemories(
                memoriesRef.current,
                [instantName]
              );
              if (changedCount > 0) {
                setMemories(updated);
                showMemoryToast('Name remembered');
              }
            }
          }

          // 2. Throttled autonomous self-learning loop: personal fact/correction cue AND max 1x per 5 turns
          if (
            !skipLearningCount &&
            settingsRef.current.memory &&
            evaluateThrottledLearningTurn(targetUserMessage.text)
          ) {
            const snapshotMemories = memoriesRef.current.slice(0, 20).map((m) => m.content);
            void extractLearnedMemories({
              userText: targetUserMessage.text,
              aiText: accumulatedText,
              existingMemories: snapshotMemories,
            }).then((candidates) => {
              if (!candidates.length) return;
              const { memories: updated, changedCount } = mergeLearnedMemories(
                memoriesRef.current,
                candidates
              );
              if (changedCount > 0) {
                setMemories(updated);
                showMemoryToast('Memory updated');
              }
            });
          }

          if (shouldAutoSpeak && accumulatedText.trim()) {
            if (activeSpeechSession) {
              void activeSpeechSession.finalizeAndAwait(accumulatedText);
            } else {
              void speakAndTrack(accumulatedText, undefined, { messageId: aiMessageId });
            }
          }
        } else if (activeSpeechSession) {
          activeSpeechSession.cancel();
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          if (!accumulatedText.trim()) {
            setMessages((prev) => prev.filter((m) => m.id !== aiMessageId));
          }
        } else {
          haptics.error();
          const apiErr = err instanceof ChatApiError ? err : null;
          const errMessage = (err as Error)?.message || 'Unable to reach JARVIS right now.';
          const isRateLimited =
            !accumulatedText &&
            (apiErr?.status === 429 ||
              errMessage.includes('429') ||
              errMessage.toLowerCase().includes('rate limit'));
          const retryAfterSeconds = isRateLimited ? apiErr?.retryAfterSeconds ?? 15 : undefined;

          setMessages((prev) =>
            prev.map((m) =>
              m.id === aiMessageId
                ? {
                    ...m,
                    text: accumulatedText || errMessage,
                    isError: !accumulatedText,
                    isRateLimited,
                    retryAfterSeconds,
                    retryReadyAt: retryAfterSeconds
                      ? Date.now() + retryAfterSeconds * 1000
                      : undefined,
                    groundingUrls: groundingUrls.length ? groundingUrls : undefined,
                  }
                : m
            )
          );
        }
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
          setIsProcessing(false);
          setActiveToolLabel(null);
        }
      }
    },
    [
      appendSystemNote,
      recallRelevantMemory,
      updateMessageAutomationLog,
      handleScheduleTimer,
      showMemoryToast,
      speakAndTrack,
    ]
  );

  const sendMessage = useCallback(
    async (
      overrideText?: string,
      overrideImageBase64?: string | null,
      options?: { forceSpeakReply?: boolean }
    ) => {
      const promptText = (overrideText ?? input).trim();
      const pendingAttachments =
        overrideImageBase64 !== undefined
          ? overrideImageBase64
            ? [createAttachmentFromCameraBase64(overrideImageBase64)]
            : []
          : attachmentsRef.current;

      if (!promptText && pendingAttachments.length === 0) return;

      const hasVideo = pendingAttachments.some((a) => a.kind === 'video');
      const hasImage = pendingAttachments.some((a) => a.kind === 'image');
      const displayUserText =
        promptText ||
        (hasVideo && hasImage
          ? 'Analyze these photos and video.'
          : hasVideo
            ? 'Analyze this video.'
            : 'Analyze this photo.');

      const userMessage: Message = {
        id: createId(),
        role: 'user',
        text: displayUserText,
        timestamp: Date.now(),
        attachments: pendingAttachments.length > 0 ? pendingAttachments : undefined,
      };

      const baseMessages = [...messagesRef.current, userMessage];

      setInput('');
      setLiveTranscript('');
      setAttachments([]);
      setAttachmentNotice(null);
      haptics.success();

      await executeAssistantTurn({
        baseMessages,
        targetUserMessage: userMessage,
        forceSpeakReply: options?.forceSpeakReply,
      });
    },
    [input, executeAssistantTurn]
  );

  const handleEditUserMessage = useCallback(
    async (userMessageId: string, newText: string) => {
      const currentList = messagesRef.current;
      const idx = currentList.findIndex((m) => m.id === userMessageId && m.role === 'user');
      if (idx === -1) return;

      // Release any ephemeral blob: preview URLs belonging to trimmed messages below
      for (const dropped of currentList.slice(idx + 1)) {
        dropped.attachments?.forEach(revokeAttachmentPreview);
      }

      const existing = currentList[idx];
      const updatedUserMsg: Message = {
        ...existing,
        text: newText.trim() || existing.text,
        timestamp: Date.now(),
      };
      const trimmedBase = [...currentList.slice(0, idx), updatedUserMsg];

      await executeAssistantTurn({
        baseMessages: trimmedBase,
        targetUserMessage: updatedUserMsg,
      });
    },
    [executeAssistantTurn]
  );

  const handleRetryAiMessage = useCallback(
    async (aiMessageId: string) => {
      const currentList = messagesRef.current;
      const aiIdx = currentList.findIndex((m) => m.id === aiMessageId && m.role === 'ai');
      if (aiIdx === -1) return;

      let userIdx = -1;
      for (let i = aiIdx - 1; i >= 0; i -= 1) {
        if (currentList[i].role === 'user') {
          userIdx = i;
          break;
        }
      }
      if (userIdx === -1) return;

      // Release any ephemeral blob: preview URLs belonging to trimmed messages below
      for (const dropped of currentList.slice(userIdx + 1)) {
        dropped.attachments?.forEach(revokeAttachmentPreview);
      }

      const targetUserMessage = currentList[userIdx];
      const trimmedBase = currentList.slice(0, userIdx + 1);

      await executeAssistantTurn({
        baseMessages: trimmedBase,
        targetUserMessage,
        skipLearningCount: true,
      });
    },
    [executeAssistantTurn]
  );

  const dispatchSpokenCommand = useCallback(
    (transcript: string, fromWakeWord = false) => {
      const normalized = transcript.trim().toLowerCase();
      setLiveTranscript('');

      if (/\b(open camera|live camera|camera kholo|live vision|vision mode)\b/.test(normalized)) {
        haptics.medium();
        openOverlay('camera');
        return;
      }
      if (/\b(voice call|live call|live voice|call karo)\b/.test(normalized)) {
        haptics.medium();
        openOverlay('voice');
        return;
      }
      if (/\b(clear chat|chat clear|sab mita do|nayi chat)\b/.test(normalized)) {
        haptics.light();
        handleClearChat();
        return;
      }
      if (/\b(awaaz band|voice band|mute replies|stop speaking)\b/.test(normalized)) {
        updateSetting('spokenReplies', false);
        appendSystemNote('Spoken replies muted.');
        return;
      }
      if (/\b(awaaz chalu|voice on|unmute replies|speak replies)\b/.test(normalized)) {
        updateSetting('spokenReplies', true);
        appendSystemNote('Spoken replies enabled.');
        return;
      }

      void sendMessage(transcript, undefined, { forceSpeakReply: true || fromWakeWord });
    },
    [openOverlay, handleClearChat, updateSetting, appendSystemNote, sendMessage]
  );

  const handleVoiceFinal = useCallback(
    (transcript: string) => dispatchSpokenCommand(transcript, false),
    [dispatchSpokenCommand]
  );

  const handleWakeCommand = useCallback(
    (command: string) => dispatchSpokenCommand(command, true),
    [dispatchSpokenCommand]
  );

  const dictation = useSpeechDictation({
    onInterim: (interim) => setLiveTranscript(interim),
    onFinal: handleVoiceFinal,
    onError: (msg) => {
      haptics.error();
      setLiveTranscript('');
      appendSystemNote(msg, true);
    },
  });

  const wakeWord = useWakeWord({
    enabled: settings.wakeWord,
    keepAwake: settings.keepAwake,
    isPaused:
      isProcessing ||
      isSpeakingTts ||
      dictation.isListening ||
      overlay === 'voice' ||
      overlay === 'camera',
    onCommand: handleWakeCommand,
  });

  const wakeWordRef = useRef(wakeWord);
  const dictationRef = useRef(dictation);
  wakeWordRef.current = wakeWord;
  dictationRef.current = dictation;

  // Detect URL Launch Triggers (?listen=true / #listen, ?live=true / #live, ?shortcut=voice|camera)
  // on initial load, hash/history changes, and whenever the app regains focus from MacroDroid
  useEffect(() => {
    const processUrlLaunchTriggers = () => {
      const params = new URLSearchParams(window.location.search);
      const hash = window.location.hash.toLowerCase();
      const shortcut = params.get('shortcut');
      const wantsLive =
        params.get('live') === 'true' ||
        params.get('live') === '1' ||
        hash === '#live' ||
        shortcut === 'voice';
      const wantsCamera = shortcut === 'camera';
      const wantsListen =
        params.get('listen') === 'true' ||
        params.get('listen') === '1' ||
        hash === '#listen';

      if (wantsLive) {
        window.history.replaceState({}, '', window.location.pathname);
        handleStopGeneration();
        setVoiceAutoStartedFromUrl(true);
        setOverlay('voice');
        return;
      }

      if (wantsCamera) {
        window.history.replaceState({}, '', window.location.pathname);
        handleStopGeneration();
        setVoiceAutoStartedFromUrl(false);
        setOverlay('camera');
        return;
      }

      if (wantsListen) {
        window.history.replaceState({}, '', window.location.pathname);
        stopSpokenReply();
        setIsSpeakingTts(false);
        setSpeakingMessageId(null);
        setOverlay('none');
        setVoiceAutoStartedFromUrl(false);
        setSettings((prev) => ({
          ...prev,
          wakeWord: true,
          keepAwake: true,
        }));
        playWakeAcknowledgementTone();
        const ww = wakeWordRef.current;
        const dic = dictationRef.current;
        if (ww.isSupported) {
          ww.activateImmediateListen();
        } else if (dic.isSupported && !dic.isListening) {
          dic.start();
        }
      }
    };

    processUrlLaunchTriggers();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        processUrlLaunchTriggers();
      }
    };

    window.addEventListener('hashchange', processUrlLaunchTriggers);
    window.addEventListener('popstate', processUrlLaunchTriggers);
    window.addEventListener('focus', processUrlLaunchTriggers);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('hashchange', processUrlLaunchTriggers);
      window.removeEventListener('popstate', processUrlLaunchTriggers);
      window.removeEventListener('focus', processUrlLaunchTriggers);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [handleStopGeneration]);

  const handleToggleDictation = useCallback(() => {
    stopSpokenReply();
    setIsSpeakingTts(false);
    if (dictationHandoffTimerRef.current !== null) {
      window.clearTimeout(dictationHandoffTimerRef.current);
      dictationHandoffTimerRef.current = null;
    }
    if (!dictation.isSupported) {
      haptics.medium();
      openOverlay('voice');
      return;
    }
    if (dictation.isListening) {
      dictation.stop();
      setLiveTranscript('');
    } else if (wakeWord.isArmed || settingsRef.current.wakeWord) {
      // Release Wake-Word SpeechRecognition immediately before acquiring mic for dictation
      wakeWord.suspendImmediately();
      dictationHandoffTimerRef.current = window.setTimeout(() => {
        dictationHandoffTimerRef.current = null;
        dictation.start();
      }, 65);
    } else {
      dictation.start();
    }
  }, [dictation, openOverlay, wakeWord]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0 && activePane === 'hub') {
        haptics.light();
        setActivePane('chat');
      } else if (dx > 0 && activePane === 'chat') {
        haptics.light();
        setActivePane('hub');
      }
    }
  };

  const liveMemoryContext = useMemo(() => buildMemoryPromptBlock(memories, '', 10), [memories]);
  const savedUserName = useMemo(() => extractUserNameFromMemories(memories), [memories]);

  const latestAiMessage = [...messages]
    .reverse()
    .find((m) => m.role === 'ai' && !m.isError && m.text.trim())?.text;

  return (
    <div className="h-[100dvh] w-full cotton-canvas text-[#1F1B18] flex flex-col overflow-hidden select-none sm:select-auto">
      {/* Compact Top Bar (52px) */}
      <header className="shrink-0 pt-safe bg-[#F6F2EA]/88 backdrop-blur-md border-b border-[#1F1B18]/[0.07] z-30">
        <div className="h-[52px] max-w-7xl mx-auto px-3 sm:px-6 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              haptics.light();
              setActivePane('hub');
            }}
            className="flex items-center gap-2.5 min-h-[44px] pr-2 text-left"
          >
            <div className="w-8 h-8 rounded-xl clay-btn-primary flex items-center justify-center shrink-0">
              <JarvisMark size={16} />
            </div>
            <span className="font-display text-sm font-bold tracking-[0.12em] text-[#1F1B18]">
              JARVIS
            </span>
          </button>

          <div className="flex items-center gap-1.5">
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={() => {
                haptics.light();
                openOverlay('history');
              }}
              aria-label="Conversation history"
              className="min-h-[40px] min-w-[40px] rounded-xl clay-btn-soft flex items-center justify-center text-[#5A5148] hover:text-[#1F1B18]"
            >
              <History size={17} />
            </button>
            <button
              ref={settingsBtnRef}
              type="button"
              onClick={() => {
                haptics.light();
                if (overlay === 'settings') {
                  closeOverlay();
                } else {
                  openOverlay('settings');
                }
              }}
              aria-label="Settings"
              aria-expanded={overlay === 'settings'}
              className="relative min-h-[40px] min-w-[40px] rounded-xl clay-btn-soft flex items-center justify-center text-[#5A5148] hover:text-[#1F1B18] overflow-visible"
            >
              {settingsRippleKey > 0 && (
                <span key={settingsRippleKey} className="water-ripple-ring" aria-hidden="true" />
              )}
              <motion.span
                animate={{
                  rotate: overlay === 'settings' ? 68 : 0,
                  scale: overlay === 'settings' ? 1.05 : 1,
                }}
                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center justify-center transform-gpu will-change-transform"
              >
                <Settings size={17} />
              </motion.span>
            </button>
          </div>
        </div>
      </header>

      <OfflineIndicator />

      {/* Subtle Floating Memory Updated Toast */}
      <AnimatePresence>
        {memoryToast && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.94 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-16 left-1/2 -translate-x-1/2 z-[80] pointer-events-none"
          >
            <div className="rounded-2xl clay-card px-3.5 py-2 flex items-center gap-2 text-xs font-semibold text-[#2C6769]">
              <Brain size={14} className="text-[#C94B30]" />
              <span>{memoryToast}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active In-App Countdown Timer Bar */}
      <AnimatePresence initial={false}>
        {activeTimers.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
            className="shrink-0 overflow-hidden bg-[#F6F2EA]/95 border-b border-[#1F1B18]/[0.07]"
          >
            <div className="px-3 sm:px-6 py-2">
              <div className="max-w-7xl mx-auto flex flex-wrap items-center gap-2">
                <AnimatePresence initial={false} mode="popLayout">
                  {activeTimers.map((t) => {
                    const remaining = t.endsAt - nowTick;
                    return (
                      <motion.div
                        key={t.id}
                        layout
                        initial={{ opacity: 0, scale: 0.9, y: -4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.88, y: -4 }}
                        transition={SPRING_SNAPPY}
                        className={`rounded-2xl px-3 py-1.5 flex items-center gap-2 text-xs font-medium ${
                          t.completed ? 'clay-btn-primary text-white' : 'clay-card text-[#1F1B18]'
                        }`}
                      >
                        <Timer size={13} />
                        <span className="truncate max-w-[140px]">{t.label}</span>
                        <span className="font-mono tabular-nums font-semibold">
                          {t.completed ? 'Done!' : formatRemainingCountdown(remaining)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            haptics.light();
                            setActiveTimers((prev) => prev.filter((item) => item.id !== t.id));
                          }}
                          aria-label={`Dismiss ${t.label}`}
                          className="ml-0.5 p-1 rounded-lg hover:bg-black/10"
                        >
                          <X size={12} />
                        </button>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Responsive Stage: Swipeable 2-pane on Mobile, 2-column split on Desktop */}
      <main
        className="flex-1 min-h-0 w-full max-w-7xl mx-auto relative overflow-hidden lg:grid lg:grid-cols-[400px_1fr] xl:grid-cols-[440px_1fr]"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <section
          aria-label="Voice Hub"
          className={`h-full w-full lg:border-r lg:border-[#1F1B18]/[0.07] ${
            activePane === 'hub' ? 'block' : 'hidden lg:block'
          }`}
        >
          <VoiceHub
            userName={savedUserName}
            isListening={dictation.isListening}
            isProcessing={isProcessing}
            isSpeakingTts={isSpeakingTts}
            liveTranscript={liveTranscript}
            latestAiMessage={latestAiMessage}
            hasConversation={messages.length > 0}
            isOnline={isOnline}
            suggestions={QUICK_SUGGESTIONS}
            wakeWordEnabled={settings.wakeWord}
            wakeWordArmed={wakeWord.isArmed}
            wakeWordSupported={wakeWord.isSupported}
            isWakeActivated={wakeWord.isWakeActivated}
            isFollowUpMode={wakeWord.isFollowUpMode}
            wakePreview={wakeWord.heardCommandPreview}
            onToggleWakeWord={() => updateSetting('wakeWord', !settings.wakeWord)}
            onToggleListening={handleToggleDictation}
            onStopSpeaking={() => {
              stopSpokenReply();
              setIsSpeakingTts(false);
              setSpeakingMessageId(null);
            }}
            onOpenLiveVoice={() => openOverlay('voice')}
            onOpenLiveVision={() => openOverlay('camera')}
            onOpenChat={() => setActivePane('chat')}
            onSelectSuggestion={(prompt) => void sendMessage(prompt)}
          />
        </section>

        <section
          aria-label="Chat Workspace"
          className={`h-full w-full min-h-0 ${
            activePane === 'chat' ? 'block' : 'hidden lg:block'
          }`}
        >
          <ChatWorkspace
            messages={messages}
            input={input}
            attachments={attachments}
            attachmentNotice={attachmentNotice}
            isPreparingMedia={isPreparingMedia}
            isListening={dictation.isListening}
            isProcessing={isProcessing}
            isSpeakingTts={isSpeakingTts}
            speakingMessageId={speakingMessageId}
            activeToolLabel={activeToolLabel}
            isOnline={isOnline}
            onInputChange={setInput}
            onSend={() => void sendMessage()}
            onStopGeneration={handleStopGeneration}
            onToggleListening={handleToggleDictation}
            onToggleSpeakMessage={handleToggleSpeakMessage}
            onClearChat={handleClearChat}
            onOpenCamera={() => openOverlay('camera')}
            onSelectMediaFiles={(files) => void handleSelectMediaFiles(files)}
            onRemoveAttachment={handleRemoveAttachment}
            onDismissAttachmentNotice={() => setAttachmentNotice(null)}
            onOpenSettings={() => openOverlay('settings')}
            onEditUserMessage={(msgId, nextText) => void handleEditUserMessage(msgId, nextText)}
            onRetryAiMessage={(aiId) => void handleRetryAiMessage(aiId)}
            onConfirmAutomation={(msgId, entry) => void handleConfirmAutomation(msgId, entry)}
            onCancelAutomation={handleCancelAutomation}
          />
        </section>
      </main>

      {/* Frosted Glassmorphism Swipe Dock with 3D Cotton Icons */}
      <GlassCottonDock
        activeTab={
          overlay === 'voice'
            ? 'voice'
            : overlay === 'camera'
              ? 'camera'
              : activePane
        }
        onSelectTab={(tab: DockTabId) => {
          if (tab === 'hub' || tab === 'chat') {
            setActivePane(tab);
          } else {
            openOverlay(tab);
          }
        }}
      />

      {/* Mutually Exclusive Fullscreen Modes with Smooth Enter/Exit Transitions */}
      <AnimatePresence>
        {overlay === 'voice' && (
          <LiveVoiceMode
            key="live-voice-overlay"
            memoryContext={liveMemoryContext}
            voiceEngine={settings.voiceEngine}
            autoStartedFromUrl={voiceAutoStartedFromUrl}
            onScheduleTimer={handleScheduleTimer}
            onClose={closeOverlay}
            onSwitchToCamera={() => {
              setVoiceAutoStartedFromUrl(false);
              setOverlay('camera');
            }}
          />
        )}

        {overlay === 'camera' && (
          <LiveVisionMode
            key="live-camera-overlay"
            memoryContext={liveMemoryContext}
            onClose={closeOverlay}
            onCaptureToChat={(base64) => {
              closeOverlay();
              setAttachments((prev) =>
                [...prev, createAttachmentFromCameraBase64(base64)].slice(
                  0,
                  MAX_ATTACHMENTS_PER_MESSAGE
                )
              );
              setActivePane('chat');
            }}
          />
        )}
      </AnimatePresence>

      {/* Liquid Water-Morphism Settings Sheet with Smooth Staggered Delay Open & Reverse Close */}
      <MobileBottomSheet
        isOpen={overlay === 'settings'}
        onClose={closeOverlay}
        title="Settings"
        subtitle="Assistant capabilities, memory, and device automation"
        variant="water"
        originRect={settingsOriginRect}
      >
        <WaterStaggerItem>
          <PWAInstallButton variant="card" />
        </WaterStaggerItem>

        <WaterStaggerGroup className="rounded-3xl clay-card divide-y divide-[#1F1B18]/[0.06] overflow-hidden">
          <WaterStaggerItem>
            <SettingToggleRow
              title="Wake Word Mode (“Jarvis”)"
              description={
                wakeWord.isSupported
                  ? wakeWord.permissionDenied
                    ? 'Microphone permission blocked — allow mic access to use hands-free mode'
                    : 'Listen continuously for “Jarvis” or “Hey Jarvis” hands-free'
                  : 'Web Speech API is not supported in this browser'
              }
              checked={settings.wakeWord}
              onChange={(val) => updateSetting('wakeWord', val)}
            />
          </WaterStaggerItem>
          <WaterStaggerItem>
            <SettingToggleRow
              title="Keep Jarvis Awake (Screen Wake Lock)"
              description={
                wakeWord.wakeLockActive
                  ? 'Screen Wake Lock & MediaSession audio keep-alive active'
                  : 'Prevent screen sleep & keep audio session alive while listening'
              }
              checked={settings.keepAwake}
              onChange={(val) => updateSetting('keepAwake', val)}
            />
          </WaterStaggerItem>
          <WaterStaggerItem>
            <SettingToggleRow
              title="Web Search Grounding"
              description="Use live Google Search for up-to-date answers"
              checked={settings.webSearch}
              onChange={(val) => updateSetting('webSearch', val)}
            />
          </WaterStaggerItem>
          <WaterStaggerItem>
            <SettingToggleRow
              title="Device Hardware & OS Automation"
              description="Allow browser, Android mobile, camera, GPS, and PC bridge actions"
              checked={settings.hardwareTools}
              onChange={(val) => updateSetting('hardwareTools', val)}
            />
          </WaterStaggerItem>
          <WaterStaggerItem>
            <SettingToggleRow
              title="Conversation Memory & Self-Learning"
              description="Auto-learn personal facts & preferences into Memory Bank"
              checked={settings.memory}
              onChange={(val) => updateSetting('memory', val)}
            />
          </WaterStaggerItem>
          <WaterStaggerItem>
            <SettingToggleRow
              title="Spoken Replies"
              description="Read chat responses aloud automatically"
              checked={settings.spokenReplies}
              onChange={(val) => updateSetting('spokenReplies', val)}
            />
          </WaterStaggerItem>
          <WaterStaggerItem>
            <SettingToggleRow
              title="Haptic Feedback"
              description="Subtle vibration on mobile taps and actions"
              checked={settings.haptics}
              onChange={(val) => updateSetting('haptics', val)}
            />
          </WaterStaggerItem>
        </WaterStaggerGroup>

        <WaterStaggerItem>
          <VoiceEngineCard
            selectedEngine={settings.voiceEngine}
            onChangeEngine={(engine) => updateSetting('voiceEngine', engine)}
            onPreviewVoice={(engine) => {
              const name = savedUserName || 'Sir';
              void speakAndTrack(
                `Namaste ${name}. Main Jarvis hoon, aapki seva mein haazir.`,
                engine,
                { awaitModelDownload: true }
              );
            }}
          />
        </WaterStaggerItem>

        <WaterStaggerItem>
          <MemoryBankCard
            memories={memories}
            onAddMemory={handleAddMemory}
            onUpdateMemory={handleUpdateMemory}
            onDeleteMemory={handleDeleteMemory}
            onClearAll={handleClearMemories}
          />
        </WaterStaggerItem>

        <WaterStaggerItem>
          <ServerConnectionCard />
        </WaterStaggerItem>

        <WaterStaggerItem>
          <MobileAutomationBridgeCard />
        </WaterStaggerItem>

        <WaterStaggerItem>
          <LocalBridgeCard />
        </WaterStaggerItem>

        <WaterStaggerItem>
          <div className="rounded-3xl clay-card p-4 space-y-2.5">
            <p className="text-xs font-semibold text-[#1F1B18]">Voice Quick Commands</p>
            <div className="grid grid-cols-2 gap-2 text-xs text-[#5E544B] font-medium">
              <div className="rounded-2xl clay-inset px-3 py-2">&ldquo;Hey Jarvis&rdquo;</div>
              <div className="rounded-2xl clay-inset px-3 py-2">&ldquo;Open camera&rdquo;</div>
              <div className="rounded-2xl clay-inset px-3 py-2">&ldquo;Voice call&rdquo;</div>
              <div className="rounded-2xl clay-inset px-3 py-2">&ldquo;Awaaz band karo&rdquo;</div>
            </div>
          </div>
        </WaterStaggerItem>
      </MobileBottomSheet>

      {/* History Bottom Sheet */}
      <MobileBottomSheet
        isOpen={overlay === 'history'}
        onClose={() => setOverlay('none')}
        title="Conversation History"
        subtitle={`${messages.length} saved ${messages.length === 1 ? 'entry' : 'entries'} on this device`}
        footer={
          messages.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                haptics.medium();
                handleClearChat();
                setOverlay('none');
              }}
              className="w-full min-h-[48px] rounded-2xl clay-btn-danger font-semibold text-sm flex items-center justify-center gap-2"
            >
              <Trash2 size={16} />
              <span>Clear All History</span>
            </button>
          ) : undefined
        }
      >
        {messages.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm text-[#1F1B18] font-semibold">No saved conversations yet</p>
            <p className="text-xs text-[#6B6259] mt-1">
              Your messages are cached locally so you can review them even offline.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {messages
              .filter((m) => m.role !== 'system')
              .slice()
              .reverse()
              .slice(0, 40)
              .map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    haptics.light();
                    setOverlay('none');
                    setActivePane('chat');
                  }}
                  className="w-full text-left rounded-2xl clay-btn-soft px-4 py-3"
                >
                  <div className="flex items-center justify-between text-[11px] text-[#7D7369] mb-1">
                    <span className="font-semibold text-[#1F1B18]">
                      {m.role === 'user' ? 'You' : 'JARVIS'}
                    </span>
                    <span className="font-mono tabular-nums">
                      {new Date(m.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="text-xs text-[#5E544B] line-clamp-2 leading-relaxed">{m.text}</p>
                </button>
              ))}
          </div>
        )}
      </MobileBottomSheet>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppErrorBoundary>
        <JarvisShell />
      </AppErrorBoundary>
    </MotionConfig>
  );
}
