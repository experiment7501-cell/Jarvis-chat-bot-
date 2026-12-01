import React, { useState, useEffect, useRef, useCallback, Component, type ReactNode } from 'react';
import {
  Settings,
  History,
  Mic,
  MessageSquare,
  Phone,
  Camera,
  Trash2,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import similarity from 'compute-cosine-similarity';
import type {
  AppSettings,
  ChatContentPart,
  ChatContentTurn,
  GroundingSource,
  Message,
  ToolCallItem,
} from './types';
import { haptics, isHapticsEnabled, setHapticsEnabled } from './lib/haptics';
import { executeHardwareTool } from './lib/deviceTools';
import { streamChat, fetchEmbedding, speakReply, stopSpokenReply } from './services/jarvisApi';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useSpeechDictation } from './hooks/useSpeechDictation';
import { JarvisMark } from './components/JarvisMark';
import { VoiceHub, type SuggestionItem } from './components/VoiceHub';
import { ChatWorkspace } from './components/ChatWorkspace';
import { LiveVoiceMode } from './components/LiveVoiceMode';
import { LiveVisionMode } from './components/LiveVisionMode';
import { MobileBottomSheet } from './components/MobileBottomSheet';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const STORAGE_MESSAGES_KEY = 'jarvis_messages_v2';
const STORAGE_SETTINGS_KEY = 'jarvis_settings_v3';

const DEFAULT_SETTINGS: AppSettings = {
  webSearch: false,
  memory: true,
  hardwareTools: true,
  spokenReplies: false,
  haptics: true,
};

const QUICK_SUGGESTIONS: SuggestionItem[] = [
  { label: 'Today’s top tech headlines', prompt: 'Summarize today’s top 3 technology news stories concisely.' },
  { label: 'Check my current location', prompt: 'Where am I right now? Use my device location.' },
  { label: 'Help me plan my day', prompt: 'Help me structure a focused, realistic daily schedule in 4 blocks.' },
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
      if (msg.imagePreview && idx < arr.length - 5) {
        const { imagePreview: _omitted, ...rest } = msg;
        return rest;
      }
      return msg;
    });
    localStorage.setItem(STORAGE_MESSAGES_KEY, JSON.stringify(recent));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function loadSavedSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      haptics: isHapticsEnabled(),
    };
  } catch {
    return { ...DEFAULT_SETTINGS, haptics: isHapticsEnabled() };
  }
}

function toolDisplayLabel(toolName?: string): string {
  switch (toolName) {
    case 'take_photo':
      return 'Capturing camera photo...';
    case 'get_location':
      return 'Reading device location...';
    case 'get_sensor_data':
      return 'Reading motion sensors...';
    default:
      return 'Running device tool...';
  }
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
      className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 flex items-center ${
        checked ? 'clay-btn-teal' : 'clay-inset'
      }`}
    >
      <span
        className={`w-5 h-5 rounded-full bg-[#FFFDF9] shadow-sm transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </span>
  </button>
);

function JarvisShell() {
  const isOnline = useOnlineStatus();

  const [messages, setMessages] = useState<Message[]>(loadSavedMessages);
  const [settings, setSettings] = useState<AppSettings>(loadSavedSettings);
  const [activePane, setActivePane] = useState<ActivePane>('hub');
  const [overlay, setOverlay] = useState<ActiveOverlay>('none');
  const [input, setInput] = useState('');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [attachedImageBase64, setAttachedImageBase64] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeToolLabel, setActiveToolLabel] = useState<string | null>(null);

  const messagesRef = useRef(messages);
  const settingsRef = useRef(settings);
  const abortControllerRef = useRef<AbortController | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    messagesRef.current = messages;
    persistMessages(messages);
  }, [messages]);

  useEffect(() => {
    settingsRef.current = settings;
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  // Handle PWA Home-Screen Quick-Launch Shortcuts (?shortcut=voice | ?shortcut=camera)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shortcut = params.get('shortcut');
    if (shortcut === 'voice') {
      setOverlay('voice');
      window.history.replaceState({}, '', window.location.pathname);
    } else if (shortcut === 'camera') {
      setOverlay('camera');
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      stopSpokenReply();
    };
  }, []);

  const updateSetting = useCallback(<K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    if (key === 'haptics') {
      setHapticsEnabled(Boolean(value));
    }
    if (key === 'spokenReplies' && !value) {
      stopSpokenReply();
    }
    setSettings((prev) => ({ ...prev, [key]: value }));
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
    setIsProcessing(false);
    setActiveToolLabel(null);
  }, []);

  const handleClearChat = useCallback(() => {
    handleStopGeneration();
    setMessages([]);
    setAttachedImageBase64(null);
    setLiveTranscript('');
    try {
      localStorage.removeItem(STORAGE_MESSAGES_KEY);
    } catch {
      // ignore
    }
  }, [handleStopGeneration]);

  const openOverlay = useCallback(
    (next: ActiveOverlay) => {
      if (next === 'voice' || next === 'camera') {
        handleStopGeneration();
      }
      setOverlay(next);
    },
    [handleStopGeneration]
  );

  const recallRelevantMemory = useCallback(async (queryText: string): Promise<string> => {
    if (!settingsRef.current.memory || !queryText.trim()) return '';
    const candidates = messagesRef.current.filter(
      (m) => m.role !== 'system' && Array.isArray(m.embedding) && m.embedding.length > 0 && m.text.trim()
    );
    if (candidates.length === 0) return '';

    const queryEmbedding = await fetchEmbedding(queryText);
    if (!queryEmbedding) return '';

    const ranked = candidates
      .map((m) => ({
        msg: m,
        score: similarity(queryEmbedding, m.embedding!) ?? 0,
      }))
      .filter((item) => item.score > 0.68)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    if (ranked.length === 0) return '';
    return ranked
      .map((item) => `${item.msg.role === 'user' ? 'User' : 'JARVIS'}: ${item.msg.text.slice(0, 260)}`)
      .join('\n');
  }, []);

  const indexMessageEmbedding = useCallback(async (messageId: string, text: string) => {
    if (!settingsRef.current.memory || text.trim().length < 12) return;
    const embedding = await fetchEmbedding(text.slice(0, 800));
    if (!embedding) return;
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, embedding } : m))
    );
  }, []);

  const sendMessage = useCallback(
    async (overrideText?: string, overrideImageBase64?: string | null) => {
      const promptText = (overrideText ?? input).trim();
      const imageBase64 =
        overrideImageBase64 !== undefined ? overrideImageBase64 : attachedImageBase64;

      if (!promptText && !imageBase64) return;

      if (!navigator.onLine) {
        haptics.error();
        setActivePane('chat');
        appendSystemNote('You are offline. Reconnect to send new messages.', true);
        return;
      }

      stopSpokenReply();
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const userMessageId = createId();
      const aiMessageId = createId();
      const displayUserText = promptText || 'Analyze this photo.';

      const userMessage: Message = {
        id: userMessageId,
        role: 'user',
        text: displayUserText,
        timestamp: Date.now(),
        imagePreview: imageBase64 || undefined,
      };

      const historyBeforeTurn = messagesRef.current
        .filter((m) => m.role !== 'system' && !m.isError && m.text.trim())
        .slice(-14);

      setMessages((prev) => [
        ...prev,
        userMessage,
        { id: aiMessageId, role: 'ai', text: '', timestamp: Date.now() },
      ]);
      setInput('');
      setLiveTranscript('');
      setAttachedImageBase64(null);
      setActivePane('chat');
      setIsProcessing(true);
      setActiveToolLabel(null);
      haptics.success();

      const turns: ChatContentTurn[] = historyBeforeTurn.map((m) => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.text }],
      }));

      const currentUserParts: ChatContentPart[] = [{ text: displayUserText }];
      if (imageBase64) {
        currentUserParts.push({
          inlineData: { mimeType: 'image/jpeg', data: imageBase64 },
        });
      }
      turns.push({ role: 'user', parts: currentUserParts });

      let accumulatedText = '';
      let groundingUrls: GroundingSource[] = [];

      try {
        const memoryContext = await recallRelevantMemory(displayUserText);

        let pendingTurns = turns;
        let roundTrips = 0;

        while (roundTrips < 3) {
          let pendingToolCalls: ToolCallItem[] = [];
          let modelToolContent: ChatContentTurn | null = null;

          await streamChat({
            contents: pendingTurns,
            enableSearch: settingsRef.current.webSearch,
            enableHardwareTools: settingsRef.current.hardwareTools,
            memoryContext,
            signal: controller.signal,
            onDelta: (chunk) => {
              accumulatedText += chunk;
              const snapshot = accumulatedText;
              setMessages((prev) =>
                prev.map((m) => (m.id === aiMessageId ? { ...m, text: snapshot } : m))
              );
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

          if (pendingToolCalls.length === 0 || controller.signal.aborted) {
            break;
          }

          roundTrips += 1;

          const responseParts: ChatContentPart[] = [];
          for (const call of pendingToolCalls) {
            setActiveToolLabel(toolDisplayLabel(call.name));
            const result = await executeHardwareTool(call.name);
            responseParts.push({
              functionResponse: {
                ...(call.id ? { id: call.id } : {}),
                name: call.name || 'unknown_tool',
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
          if (settingsRef.current.spokenReplies && accumulatedText.trim()) {
            void speakReply(accumulatedText);
          }
          void indexMessageEmbedding(userMessageId, displayUserText);
          void indexMessageEmbedding(aiMessageId, accumulatedText);
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          if (!accumulatedText.trim()) {
            setMessages((prev) => prev.filter((m) => m.id !== aiMessageId));
          }
        } else {
          haptics.error();
          const errMessage = (err as Error)?.message || 'Unable to reach JARVIS right now.';
          setMessages((prev) =>
            prev.map((m) =>
              m.id === aiMessageId
                ? {
                    ...m,
                    text: accumulatedText || errMessage,
                    isError: !accumulatedText,
                    groundingUrls: groundingUrls.length ? groundingUrls : undefined,
                  }
                : m
            )
          );
        }
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        setIsProcessing(false);
        setActiveToolLabel(null);
      }
    },
    [input, attachedImageBase64, appendSystemNote, recallRelevantMemory, indexMessageEmbedding]
  );

  const handleVoiceFinal = useCallback(
    (transcript: string) => {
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

      void sendMessage(transcript);
    },
    [openOverlay, handleClearChat, updateSetting, appendSystemNote, sendMessage]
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

  const handleToggleDictation = useCallback(() => {
    stopSpokenReply();
    if (!dictation.isSupported) {
      haptics.medium();
      openOverlay('voice');
      return;
    }
    if (dictation.isListening) {
      dictation.stop();
      setLiveTranscript('');
    } else {
      dictation.start();
    }
  }, [dictation, openOverlay]);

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
              type="button"
              onClick={() => {
                haptics.light();
                openOverlay('settings');
              }}
              aria-label="Settings"
              className="min-h-[40px] min-w-[40px] rounded-xl clay-btn-soft flex items-center justify-center text-[#5A5148] hover:text-[#1F1B18]"
            >
              <Settings size={17} />
            </button>
          </div>
        </div>
      </header>

      <OfflineIndicator />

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
            isListening={dictation.isListening}
            isProcessing={isProcessing}
            liveTranscript={liveTranscript}
            latestAiMessage={latestAiMessage}
            hasConversation={messages.length > 0}
            isOnline={isOnline}
            suggestions={QUICK_SUGGESTIONS}
            onToggleListening={handleToggleDictation}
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
            attachedImageBase64={attachedImageBase64}
            isListening={dictation.isListening}
            isProcessing={isProcessing}
            activeToolLabel={activeToolLabel}
            isOnline={isOnline}
            onInputChange={setInput}
            onSend={() => void sendMessage()}
            onStopGeneration={handleStopGeneration}
            onToggleListening={handleToggleDictation}
            onClearChat={handleClearChat}
            onOpenCamera={() => openOverlay('camera')}
            onRemoveAttachment={() => setAttachedImageBase64(null)}
          />
        </section>
      </main>

      {/* Compact Mobile Thumb Navigation Dock (56px + safe-area) */}
      <nav
        aria-label="Primary navigation"
        className="lg:hidden shrink-0 bg-[#F6F2EA]/94 backdrop-blur-md border-t border-[#1F1B18]/[0.08] pb-safe z-30"
      >
        <div className="h-[56px] grid grid-cols-4 px-2">
          <button
            type="button"
            onClick={() => {
              haptics.light();
              setActivePane('hub');
            }}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
              activePane === 'hub' ? 'text-[#C94B30]' : 'text-[#7D7369]'
            }`}
          >
            <Mic size={18} />
            <span>Voice</span>
          </button>

          <button
            type="button"
            onClick={() => {
              haptics.light();
              setActivePane('chat');
            }}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
              activePane === 'chat' ? 'text-[#C94B30]' : 'text-[#7D7369]'
            }`}
          >
            <MessageSquare size={18} />
            <span>Chat</span>
          </button>

          <button
            type="button"
            onClick={() => {
              haptics.medium();
              openOverlay('voice');
            }}
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-[#2C6769] active:opacity-75 transition"
          >
            <Phone size={18} />
            <span>Call</span>
          </button>

          <button
            type="button"
            onClick={() => {
              haptics.medium();
              openOverlay('camera');
            }}
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-[#5E544B] active:opacity-75 transition"
          >
            <Camera size={18} />
            <span>Camera</span>
          </button>
        </div>
      </nav>

      {/* Mutually Exclusive Fullscreen Modes */}
      {overlay === 'voice' && (
        <LiveVoiceMode
          onClose={() => setOverlay('none')}
          onSwitchToCamera={() => setOverlay('camera')}
        />
      )}

      {overlay === 'camera' && (
        <LiveVisionMode
          onClose={() => setOverlay('none')}
          onCaptureToChat={(base64) => {
            setOverlay('none');
            setAttachedImageBase64(base64);
            setActivePane('chat');
          }}
        />
      )}

      {/* Settings Bottom Sheet */}
      <MobileBottomSheet
        isOpen={overlay === 'settings'}
        onClose={() => setOverlay('none')}
        title="Settings"
        subtitle="Assistant capabilities and device preferences"
      >
        <div className="space-y-4">
          <PWAInstallButton variant="card" />

          <div className="rounded-3xl clay-card divide-y divide-[#1F1B18]/[0.06] overflow-hidden">
            <SettingToggleRow
              title="Web Search Grounding"
              description="Use live Google Search for up-to-date answers"
              checked={settings.webSearch}
              onChange={(val) => updateSetting('webSearch', val)}
            />
            <SettingToggleRow
              title="Device Hardware Tools"
              description="Allow camera snapshots, GPS location, and motion sensors"
              checked={settings.hardwareTools}
              onChange={(val) => updateSetting('hardwareTools', val)}
            />
            <SettingToggleRow
              title="Conversation Memory"
              description="Recall relevant context from earlier messages"
              checked={settings.memory}
              onChange={(val) => updateSetting('memory', val)}
            />
            <SettingToggleRow
              title="Spoken Replies"
              description="Read chat responses aloud automatically"
              checked={settings.spokenReplies}
              onChange={(val) => updateSetting('spokenReplies', val)}
            />
            <SettingToggleRow
              title="Haptic Feedback"
              description="Subtle vibration on mobile taps and actions"
              checked={settings.haptics}
              onChange={(val) => updateSetting('haptics', val)}
            />
          </div>

          <div className="rounded-3xl clay-card p-4 space-y-2.5">
            <p className="text-xs font-semibold text-[#1F1B18]">Voice Quick Commands</p>
            <div className="grid grid-cols-2 gap-2 text-xs text-[#5E544B] font-medium">
              <div className="rounded-2xl clay-inset px-3 py-2">&ldquo;Open camera&rdquo;</div>
              <div className="rounded-2xl clay-inset px-3 py-2">&ldquo;Voice call&rdquo;</div>
              <div className="rounded-2xl clay-inset px-3 py-2">&ldquo;Clear chat&rdquo;</div>
              <div className="rounded-2xl clay-inset px-3 py-2">&ldquo;Awaaz band karo&rdquo;</div>
            </div>
          </div>
        </div>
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
    <AppErrorBoundary>
      <JarvisShell />
    </AppErrorBoundary>
  );
}
