import React, { useRef, useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Camera,
  Paperclip,
  Mic,
  Send,
  Square,
  Trash2,
  Globe,
  MessageSquare,
  AlertCircle,
  X,
  Copy,
  Check,
  ArrowDown,
  Zap,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  Loader2,
  Pencil,
  RotateCcw,
  Film,
  Clock,
  Settings,
  Volume2,
  ExternalLink,
} from 'lucide-react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import type { AutomationLogEntry, ChatMediaAttachment, Message } from '../types';
import { isSafeNativeLaunchUri } from '../lib/automationBridge';
import { haptics } from '../lib/haptics';
import { formatFileSize } from '../lib/mediaAttachments';
import { EASE_OUT_EXPO, SPRING_SNAPPY } from '../lib/motion';
import { JarvisMark } from './JarvisMark';

export interface AttachmentNotice {
  message: string;
  showSettingsCta?: boolean;
}

interface ChatWorkspaceProps {
  messages: Message[];
  input: string;
  attachments: ChatMediaAttachment[];
  attachmentNotice: AttachmentNotice | null;
  isPreparingMedia: boolean;
  isListening: boolean;
  isProcessing: boolean;
  isSpeakingTts?: boolean;
  speakingMessageId?: string | null;
  activeToolLabel: string | null;
  isOnline: boolean;
  onInputChange: (val: string) => void;
  onSend: () => void;
  onStopGeneration: () => void;
  onToggleListening: () => void;
  onToggleSpeakMessage?: (message: Message) => void;
  onClearChat: () => void;
  onOpenCamera: () => void;
  onSelectMediaFiles: (files: FileList) => void;
  onRemoveAttachment: (attachmentId: string) => void;
  onDismissAttachmentNotice: () => void;
  onOpenSettings: () => void;
  onEditUserMessage: (messageId: string, newText: string) => void;
  onRetryAiMessage: (aiMessageId: string) => void;
  onConfirmAutomation?: (messageId: string, logEntry: AutomationLogEntry) => void;
  onCancelAutomation?: (messageId: string, logId: string) => void;
}

function extractTextFromNode(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractTextFromNode).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractTextFromNode(node.props.children);
  }
  return '';
}

const CodeBlockPre: React.FC<React.HTMLAttributes<HTMLPreElement>> = ({ children, ...props }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const raw = extractTextFromNode(children).trim();
    if (!raw || !navigator.clipboard) return;
    navigator.clipboard
      .writeText(raw)
      .then(() => {
        haptics.light();
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => {});
  };

  return (
    <div className="relative group my-3">
      <button
        type="button"
        onClick={handleCopy}
        aria-label="Copy code"
        className="absolute top-2.5 right-2.5 min-h-[30px] px-2.5 rounded-lg clay-btn-soft text-[11px] font-medium text-[#5A5148] flex items-center gap-1 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
      >
        {copied ? <Check size={12} className="text-[#2C6E63]" /> : <Copy size={12} />}
        <span>{copied ? 'Copied' : 'Copy'}</span>
      </button>
      <pre
        {...props}
        className="clay-inset rounded-2xl p-4 pr-20 overflow-x-auto text-[13px] leading-relaxed font-mono text-[#2A2420]"
      >
        {children}
      </pre>
    </div>
  );
};

interface RateLimitCooldownCardProps {
  message: string;
  retryReadyAt?: number;
  disabled: boolean;
  onRetry: () => void;
}

const RateLimitCooldownCard: React.FC<RateLimitCooldownCardProps> = ({
  message,
  retryReadyAt,
  disabled,
  onRetry,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(() =>
    retryReadyAt ? Math.max(0, Math.ceil((retryReadyAt - Date.now()) / 1000)) : 0
  );

  useEffect(() => {
    if (!retryReadyAt) return;
    let timer: number | null = null;
    const update = () => {
      const next = Math.max(0, Math.ceil((retryReadyAt - Date.now()) / 1000));
      setSecondsLeft(next);
      if (next <= 0 && timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
    };
    update();
    if (retryReadyAt > Date.now()) {
      timer = window.setInterval(update, 1000);
    }
    return () => {
      if (timer !== null) window.clearInterval(timer);
    };
  }, [retryReadyAt]);

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-[#F4E6D4] text-[#9A5524] flex items-center justify-center shrink-0 mt-0.5">
          <Clock size={16} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[#6F3A16]">
            API cooldown in progress
          </p>
          <p className="text-xs text-[#6B5A4C] mt-0.5 leading-relaxed">
            {message || 'Gemini rate limit reached briefly. Wait a moment and retry cleanly.'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <span className="text-[11px] font-mono tabular-nums font-semibold text-[#8A5A32]">
          {secondsLeft > 0 ? `Suggested wait: ${secondsLeft}s` : 'Ready to retry now'}
        </span>
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            haptics.medium();
            onRetry();
          }}
          className="min-h-[36px] px-3.5 rounded-xl clay-btn-primary text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
        >
          <RotateCcw size={13} />
          <span>Retry</span>
        </button>
      </div>
    </div>
  );
};

export const ChatWorkspace: React.FC<ChatWorkspaceProps> = ({
  messages,
  input,
  attachments,
  attachmentNotice,
  isPreparingMedia,
  isListening,
  isProcessing,
  isSpeakingTts = false,
  speakingMessageId = null,
  activeToolLabel,
  isOnline,
  onInputChange,
  onSend,
  onStopGeneration,
  onToggleListening,
  onToggleSpeakMessage,
  onClearChat,
  onOpenCamera,
  onSelectMediaFiles,
  onRemoveAttachment,
  onDismissAttachmentNotice,
  onOpenSettings,
  onEditUserMessage,
  onRetryAiMessage,
  onConfirmAutomation,
  onCancelAutomation,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editTextareaRef = useRef<HTMLTextAreaElement>(null);
  const shouldAutoScrollRef = useRef(true);
  const scrollRafRef = useRef<number | null>(null);

  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState('');
  const [copiedAiId, setCopiedAiId] = useState<string | null>(null);

  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const isNearBottom = distanceFromBottom < 96;
    shouldAutoScrollRef.current = isNearBottom;
    setShowScrollBottom(!isNearBottom && messages.length > 2);
  }, [messages.length]);

  useEffect(() => {
    if (!shouldAutoScrollRef.current) return;
    if (scrollRafRef.current !== null) {
      cancelAnimationFrame(scrollRafRef.current);
    }
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const el = scrollContainerRef.current;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    });
    return () => {
      if (scrollRafRef.current !== null) {
        cancelAnimationFrame(scrollRafRef.current);
        scrollRafRef.current = null;
      }
    };
  }, [messages, isProcessing]);

  useEffect(() => {
    if (editingMessageId && editTextareaRef.current) {
      const el = editTextareaRef.current;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
      el.style.height = 'auto';
      el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
    }
  }, [editingMessageId]);

  const scrollToBottom = () => {
    haptics.light();
    shouldAutoScrollRef.current = true;
    setShowScrollBottom(false);
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const resetHeight = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const hasSendablePayload = Boolean(input.trim() || attachments.length > 0);

  const handleSubmit = () => {
    if (!hasSendablePayload || isPreparingMedia || isProcessing) return;
    shouldAutoScrollRef.current = true;
    setEditingMessageId(null);
    onSend();
    resetHeight();
  };

  const startEditingMessage = (msg: Message) => {
    haptics.light();
    setEditingMessageId(msg.id);
    setEditingDraft(msg.text);
  };

  const cancelEditingMessage = () => {
    haptics.light();
    setEditingMessageId(null);
    setEditingDraft('');
  };

  const commitEditedMessage = (msg: Message) => {
    const trimmed = editingDraft.trim();
    const hasMedia = Boolean((msg.attachments && msg.attachments.length > 0) || msg.imagePreview);
    if (!trimmed && !hasMedia) return;
    haptics.medium();
    setEditingMessageId(null);
    setEditingDraft('');
    shouldAutoScrollRef.current = true;
    onEditUserMessage(msg.id, trimmed || msg.text);
  };

  const handleCopyAiReply = (msg: Message) => {
    if (!msg.text.trim() || !navigator.clipboard) return;
    navigator.clipboard
      .writeText(msg.text)
      .then(() => {
        haptics.light();
        setCopiedAiId(msg.id);
        window.setTimeout(() => {
          setCopiedAiId((prev) => (prev === msg.id ? null : prev));
        }, 1800);
      })
      .catch(() => {});
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      onSelectMediaFiles(files);
    }
    e.target.value = '';
  };

  return (
    <div className="h-full w-full flex flex-col min-h-0 relative">
      {/* Minimal Subheader */}
      <div className="shrink-0 px-4 sm:px-6 h-11 border-b border-[#1F1B18]/[0.07] flex items-center justify-between bg-[#F6F2EA]/70 backdrop-blur-sm">
        <div className="text-xs text-[#6B6259] flex items-center gap-2">
          <span className="font-semibold text-[#1F1B18]">Conversation</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-[11px]">{messages.length}</span>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              haptics.light();
              setEditingMessageId(null);
              onClearChat();
            }}
            className="min-h-[34px] px-2.5 rounded-xl text-xs font-medium text-[#6B6259] hover:text-[#B93232] hover:bg-[#C93B3B]/10 flex items-center gap-1.5 transition"
          >
            <Trash2 size={14} />
            <span>Clear</span>
          </button>
        )}
      </div>

      {/* Message Feed */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-3 sm:px-6 py-5 space-y-5 custom-scrollbar"
      >
        {messages.length === 0 && !isProcessing ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-6 py-10">
            <div className="w-14 h-14 rounded-2xl clay-card flex items-center justify-center mb-4 text-[#C94B30]">
              <MessageSquare size={22} />
            </div>
            <h2 className="font-display text-xl font-semibold text-[#1F1B18]">
              Start a conversation
            </h2>
            <p className="text-xs text-[#6B6259] max-w-xs mt-1.5 leading-relaxed">
              Ask anything in Hinglish or English, attach photos or videos, or swipe right to use Voice Hub.
            </p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {messages.map((msg, msgIdx) => {
              const isActivePending =
                msg.role === 'ai' && !msg.text && isProcessing && msgIdx === messages.length - 1;
              const isEditingThisUser = msg.role === 'user' && editingMessageId === msg.id;
              const safeSources = (msg.groundingUrls || []).filter((u) => {
                try {
                  const parsed = new URL(u.uri);
                  return parsed.protocol === 'https:' || parsed.protocol === 'http:';
                } catch {
                  return false;
                }
              });

              const msgAttachments = msg.attachments || [];

              return (
                <motion.div
                  key={msg.id}
                  initial={{
                    opacity: 0,
                    y: 6,
                    scale: 0.99,
                  }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.985, y: -3 }}
                  transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                  className={`flex w-full transform-gpu ${
                    msg.role === 'user'
                      ? 'justify-end'
                      : msg.role === 'system'
                        ? 'justify-center'
                        : 'justify-start'
                  }`}
                >
                  {msg.role === 'system' ? (
                    <div className="px-3.5 py-2 rounded-2xl clay-surface-soft text-xs text-[#5E544B] flex items-center gap-2 max-w-md text-center">
                      {msg.isError && <AlertCircle size={14} className="text-[#C94B30] shrink-0" />}
                      <span>{msg.text}</span>
                    </div>
                  ) : msg.role === 'user' ? (
                    <div className="max-w-[88%] sm:max-w-[76%] flex flex-col items-end space-y-1.5">
                      {/* Render attached photos and playable videos */}
                      {msgAttachments.length > 0 && (
                        <div className="flex flex-wrap justify-end gap-2 w-full">
                          {msgAttachments.map((att) =>
                            att.kind === 'image' ? (
                              att.previewUrl ? (
                                <img
                                  key={att.id}
                                  src={att.previewUrl}
                                  alt={att.name || 'Attached photo'}
                                  className="max-w-[240px] max-h-[200px] w-auto h-auto object-cover rounded-2xl clay-card p-1"
                                />
                              ) : (
                                <div
                                  key={att.id}
                                  className="px-3 py-2 rounded-2xl clay-surface-soft text-xs text-[#5E544B] flex items-center gap-2"
                                >
                                  <Camera size={13} className="text-[#C94B30]" />
                                  <span className="truncate max-w-[160px]">{att.name}</span>
                                </div>
                              )
                            ) : att.previewUrl ? (
                              <div
                                key={att.id}
                                className="rounded-2xl clay-card p-1.5 max-w-[280px] w-full overflow-hidden"
                              >
                                <video
                                  src={att.previewUrl}
                                  controls
                                  playsInline
                                  preload="metadata"
                                  className="w-full max-h-[210px] rounded-xl bg-[#181512]"
                                />
                                <div className="px-1.5 pt-1 flex items-center justify-between gap-2 text-[10px] text-[#6B6259]">
                                  <span className="truncate">{att.name}</span>
                                  <span className="font-mono shrink-0">
                                    {formatFileSize(att.sizeBytes)}
                                  </span>
                                </div>
                              </div>
                            ) : (
                              <div
                                key={att.id}
                                className="px-3 py-2 rounded-2xl clay-surface-soft text-xs text-[#5E544B] flex items-center gap-2"
                              >
                                <Film size={13} className="text-[#2C6769]" />
                                <span className="truncate max-w-[160px]">{att.name}</span>
                                <span className="text-[10px] font-mono text-[#7C7166]">
                                  {formatFileSize(att.sizeBytes)}
                                </span>
                              </div>
                            )
                          )}
                        </div>
                      )}

                      {/* Legacy single camera preview compatibility */}
                      {msgAttachments.length === 0 && msg.imagePreview && (
                        <img
                          src={`data:image/jpeg;base64,${msg.imagePreview}`}
                          alt="Captured frame"
                          className="w-48 h-36 object-cover rounded-2xl clay-card p-1 ml-auto"
                        />
                      )}

                      {isEditingThisUser ? (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.97, y: 4 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                          className="w-full min-w-[240px] sm:min-w-[320px] rounded-3xl rounded-tr-md clay-card p-3 space-y-2.5"
                        >
                          <textarea
                            ref={editTextareaRef}
                            value={editingDraft}
                            onChange={(e) => {
                              setEditingDraft(e.target.value);
                              e.target.style.height = 'auto';
                              e.target.style.height = `${Math.min(e.target.scrollHeight, 180)}px`;
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') {
                                e.preventDefault();
                                cancelEditingMessage();
                              } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                                e.preventDefault();
                                commitEditedMessage(msg);
                              }
                            }}
                            rows={2}
                            aria-label="Edit message"
                            className="w-full rounded-2xl clay-inset px-3.5 py-2.5 text-[15px] text-[#1F1B18] outline-none resize-none leading-relaxed custom-scrollbar"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={cancelEditingMessage}
                              className="min-h-[34px] px-3 rounded-xl clay-btn-soft text-xs font-semibold text-[#5A5148]"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => commitEditedMessage(msg)}
                              disabled={
                                !editingDraft.trim() &&
                                msgAttachments.length === 0 &&
                                !msg.imagePreview
                              }
                              className="min-h-[34px] px-3.5 rounded-xl clay-btn-primary text-xs font-semibold disabled:opacity-45"
                            >
                              Save &amp; Send
                            </button>
                          </div>
                        </motion.div>
                      ) : (
                        <>
                          <div className="clay-btn-primary rounded-3xl rounded-tr-md px-4 py-3 text-[15px] leading-relaxed whitespace-pre-wrap shadow-md">
                            {msg.text}
                          </div>
                          <div className="flex items-center justify-end pr-1">
                            <button
                              type="button"
                              onClick={() => startEditingMessage(msg)}
                              aria-label="Edit message"
                              className="min-h-[30px] px-2.5 rounded-xl text-[11px] font-medium text-[#73685E] hover:text-[#1F1B18] hover:bg-[#1F1B18]/[0.05] flex items-center gap-1 transition-colors"
                            >
                              <Pencil size={11} />
                              <span>Edit</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="flex gap-3 max-w-[94%] sm:max-w-[85%] items-start">
                      <div className="w-8 h-8 rounded-xl clay-card flex items-center justify-center shrink-0 mt-0.5 text-[#C94B30]">
                        <JarvisMark size={15} />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div
                          className={`rounded-3xl rounded-tl-md px-4 py-3.5 text-[15px] leading-relaxed ${
                            msg.isRateLimited
                              ? 'bg-[#FCF5EC] border border-[#E7CCA8] text-[#4E3622] shadow-sm'
                              : msg.isError
                                ? 'bg-[#FDF1EE] border border-[#E5A497] text-[#8E2A1C] shadow-sm'
                                : 'clay-card text-[#1F1B18]'
                          }`}
                        >
                          {isActivePending ? (
                            <div
                              className="flex items-center gap-1.5 py-1.5 px-1"
                              aria-label="JARVIS is typing"
                            >
                              {[0, 1, 2].map((dot) => (
                                <motion.span
                                  key={dot}
                                  animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
                                  transition={{
                                    duration: 0.75,
                                    repeat: Infinity,
                                    delay: dot * 0.14,
                                    ease: 'easeInOut',
                                  }}
                                  className="w-2 h-2 rounded-full bg-[#DC5537]"
                                />
                              ))}
                            </div>
                          ) : msg.isRateLimited ? (
                            <RateLimitCooldownCard
                              message={msg.text}
                              retryReadyAt={msg.retryReadyAt}
                              disabled={isProcessing}
                              onRetry={() => onRetryAiMessage(msg.id)}
                            />
                          ) : (
                            <div className="prose prose-stone prose-sm sm:prose-base max-w-none prose-p:leading-relaxed prose-p:text-[#241F1B] prose-headings:font-display prose-headings:text-[#1F1B18] prose-strong:text-[#1F1B18] prose-code:text-[#B94128] prose-code:bg-[#EDE6DA] prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded-md prose-code:before:content-none prose-code:after:content-none prose-a:text-[#2C6769] prose-a:font-medium">
                              <Markdown
                                remarkPlugins={[remarkGfm]}
                                rehypePlugins={[rehypeHighlight]}
                                components={{ pre: CodeBlockPre }}
                              >
                                {msg.text}
                              </Markdown>
                            </div>
                          )}

                          {safeSources.length > 0 && (
                            <div className="mt-3.5 pt-3 border-t border-[#1F1B18]/[0.08]">
                              <div className="text-[11px] font-medium text-[#6B6259] mb-2 flex items-center gap-1.5">
                                <Globe size={12} />
                                <span>Sources</span>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {safeSources.map((url, idx) => (
                                  <a
                                    key={idx}
                                    href={url.uri}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center px-3 py-1.5 rounded-xl clay-btn-soft text-xs font-medium text-[#2C6769] max-w-full"
                                    title={url.title}
                                  >
                                    <span className="truncate max-w-[220px]">
                                      {url.title || url.uri}
                                    </span>
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}

                          {msg.automationLogs && msg.automationLogs.length > 0 && (
                            <div className="mt-3.5 pt-3 border-t border-[#1F1B18]/[0.08] space-y-2">
                              <div className="text-[11px] font-medium text-[#6B6259] flex items-center gap-1.5">
                                <Zap size={12} className="text-[#C94B30]" />
                                <span>Automation Log</span>
                              </div>
                              {msg.automationLogs.map((log) => {
                                const tierLabel =
                                  log.tier === 'pc_bridge'
                                    ? 'PC Bridge'
                                    : log.tier === 'android'
                                      ? 'Android OS'
                                      : 'Web Action';
                                const statusLabel =
                                  log.status === 'success'
                                    ? 'Completed'
                                    : log.status === 'running'
                                      ? 'Running'
                                      : log.status === 'pending_confirm'
                                        ? 'Confirmation Required'
                                        : log.status === 'cancelled'
                                          ? 'Cancelled'
                                          : 'Failed';

                                return (
                                  <div
                                    key={log.id}
                                    className="rounded-2xl clay-surface-soft px-3.5 py-2.5 space-y-2"
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="min-w-0">
                                        <p className="text-[11px] text-[#6B6259] font-medium">
                                          <span>{tierLabel}</span>
                                          <span aria-hidden="true"> · </span>
                                          <span className="font-mono">{log.action}</span>
                                          <span aria-hidden="true"> · </span>
                                          <span
                                            className={
                                              log.status === 'success'
                                                ? 'text-[#2C6E63] font-semibold'
                                                : log.status === 'error'
                                                  ? 'text-[#B93232] font-semibold'
                                                  : log.status === 'pending_confirm'
                                                    ? 'text-[#B94B2A] font-semibold'
                                                    : 'text-[#6B6259]'
                                            }
                                          >
                                            {statusLabel}
                                          </span>
                                        </p>
                                        <p className="text-xs text-[#1F1B18] mt-0.5 leading-relaxed">
                                          {log.summary}
                                        </p>
                                      </div>
                                      <div className="shrink-0 mt-0.5">
                                        {log.status === 'success' ? (
                                          <CheckCircle2 size={15} className="text-[#2C6E63]" />
                                        ) : log.status === 'running' ? (
                                          <Loader2
                                            size={15}
                                            className="text-[#2C6769] animate-spin"
                                          />
                                        ) : log.status === 'pending_confirm' ? (
                                          <ShieldAlert size={15} className="text-[#C94B30]" />
                                        ) : (
                                          <XCircle size={15} className="text-[#B93232]" />
                                        )}
                                      </div>
                                    </div>

                                      {log.launchAction &&
                                        log.status === 'success' &&
                                        isSafeNativeLaunchUri(log.launchAction.uri) && (
                                          <div className="pt-1">
                                            <a
                                              href={log.launchAction.uri}
                                              onClick={() => haptics.medium()}
                                              className={`inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 rounded-xl text-xs font-semibold transition-transform active:scale-[0.98] ${
                                                log.launchAction.requiresTap
                                                  ? 'clay-btn-teal'
                                                  : 'clay-btn-soft text-[#1F1B18]'
                                              }`}
                                            >
                                              <ExternalLink size={13} className="shrink-0" />
                                              <span>{log.launchAction.label}</span>
                                            </a>
                                          </div>
                                        )}

                                    {log.status === 'pending_confirm' &&
                                      onConfirmAutomation &&
                                      onCancelAutomation && (
                                        <div className="flex items-center gap-2 pt-0.5">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              haptics.medium();
                                              onConfirmAutomation(msg.id, log);
                                            }}
                                            className="min-h-[38px] px-3.5 rounded-xl clay-btn-primary text-xs font-semibold"
                                          >
                                            Confirm &amp; Run
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              haptics.light();
                                              onCancelAutomation(msg.id, log.id);
                                            }}
                                            className="min-h-[38px] px-3.5 rounded-xl clay-btn-soft text-xs font-semibold text-[#5A5148]"
                                          >
                                            Cancel
                                          </button>
                                        </div>
                                      )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Action bar below every AI message (Listen/Stop + Retry + Copy) */}
                        {!isActivePending && !msg.isRateLimited && (
                          <div className="flex items-center gap-1 pl-1">
                            {!msg.isError && msg.text.trim() && onToggleSpeakMessage && (
                              <button
                                type="button"
                                onClick={() => {
                                  haptics.light();
                                  onToggleSpeakMessage(msg);
                                }}
                                aria-label={
                                  isSpeakingTts && speakingMessageId === msg.id
                                    ? 'Stop reading reply'
                                    : 'Listen to reply'
                                }
                                className={`min-h-[30px] px-2.5 rounded-xl text-[11px] font-medium flex items-center gap-1 transition-colors ${
                                  isSpeakingTts && speakingMessageId === msg.id
                                    ? 'bg-[#2C6769]/12 text-[#2C6769] font-semibold'
                                    : 'text-[#73685E] hover:text-[#2C6769] hover:bg-[#2C6769]/[0.07]'
                                }`}
                              >
                                {isSpeakingTts && speakingMessageId === msg.id ? (
                                  <>
                                    <Square size={10} fill="currentColor" />
                                    <span>Stop</span>
                                  </>
                                ) : (
                                  <>
                                    <Volume2 size={12} />
                                    <span>Listen</span>
                                  </>
                                )}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={isProcessing}
                              onClick={() => {
                                haptics.light();
                                setEditingMessageId(null);
                                onRetryAiMessage(msg.id);
                              }}
                              aria-label="Retry response"
                              className="min-h-[30px] px-2.5 rounded-xl text-[11px] font-medium text-[#73685E] hover:text-[#C94B30] hover:bg-[#C94B30]/[0.07] flex items-center gap-1 transition-colors disabled:opacity-40"
                            >
                              <RotateCcw size={11} />
                              <span>Retry</span>
                            </button>
                            {!msg.isError && msg.text.trim() && (
                              <button
                                type="button"
                                onClick={() => handleCopyAiReply(msg)}
                                aria-label="Copy response"
                                className="min-h-[30px] px-2.5 rounded-xl text-[11px] font-medium text-[#73685E] hover:text-[#1F1B18] hover:bg-[#1F1B18]/[0.05] flex items-center gap-1 transition-colors"
                              >
                                {copiedAiId === msg.id ? (
                                  <Check size={11} className="text-[#2C6E63]" />
                                ) : (
                                  <Copy size={11} />
                                )}
                                <span>{copiedAiId === msg.id ? 'Copied' : 'Copy'}</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}

        <AnimatePresence>
          {isProcessing && activeToolLabel && (
            <motion.div
              key="tool-status"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
              className="flex items-center gap-2.5 pl-11 text-xs font-medium text-[#2C6769]"
            >
              <Loader2 size={13} className="animate-spin shrink-0" />
              <span>{activeToolLabel}</span>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={endRef} />
      </div>

      {/* Scroll-to-Bottom Button when user reads upward during streaming */}
      <AnimatePresence>
        {showScrollBottom && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.9 }}
            whileTap={{ scale: 0.92 }}
            transition={SPRING_SNAPPY}
            onClick={scrollToBottom}
            aria-label="Scroll to latest message"
            className="absolute right-4 sm:right-6 bottom-24 z-20 min-h-[40px] min-w-[40px] rounded-full clay-btn-soft flex items-center justify-center text-[#1F1B18]"
          >
            <ArrowDown size={17} />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Bottom Sculpted Cotton Composer */}
      <div className="shrink-0 px-3 sm:px-6 pt-2.5 pb-3 border-t border-[#1F1B18]/[0.07] bg-[#F6F2EA]/90 backdrop-blur-md space-y-2.5">
        {/* Inline Media Notice Banner (e.g., 4 MB video payload limit notice) */}
        <AnimatePresence>
          {attachmentNotice && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              className="rounded-2xl bg-[#FCF5EC] border border-[#E7CCA8] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#5D3C1D]"
            >
              <AlertCircle size={15} className="text-[#C94B30] shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="leading-relaxed">{attachmentNotice.message}</p>
                {attachmentNotice.showSettingsCta && (
                  <button
                    type="button"
                    onClick={() => {
                      haptics.light();
                      onOpenSettings();
                    }}
                    className="min-h-[30px] px-2.5 rounded-xl clay-btn-soft text-[11px] font-semibold text-[#1F1B18] inline-flex items-center gap-1.5"
                  >
                    <Settings size={12} />
                    <span>Open Settings</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  onDismissAttachmentNotice();
                }}
                aria-label="Dismiss notice"
                className="p-1 rounded-lg text-[#7A634C] hover:text-[#1F1B18]"
              >
                <X size={14} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Attachment Preview Strip */}
        <AnimatePresence initial={false}>
          {(attachments.length > 0 || isPreparingMedia) && (
            <motion.div
              key="attachment-strip"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
              className="overflow-hidden"
            >
              <div className="flex items-center gap-2.5 overflow-x-auto pt-1.5 pb-0.5 custom-scrollbar">
                <AnimatePresence initial={false} mode="popLayout">
                  {attachments.map((att) => (
                    <motion.div
                      key={att.id}
                      layout
                      initial={{ opacity: 0, scale: 0.85, y: 6 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.8, y: 4 }}
                      transition={SPRING_SNAPPY}
                      className="relative shrink-0"
                    >
                      {att.kind === 'image' ? (
                        <div className="w-16 h-16 rounded-2xl clay-card p-1 overflow-hidden">
                          <img
                            src={att.previewUrl}
                            alt={att.name}
                            className="w-full h-full object-cover rounded-xl"
                          />
                        </div>
                      ) : (
                        <div className="w-24 h-16 rounded-2xl clay-card p-1 overflow-hidden relative bg-[#1C1917]">
                          <video
                            src={att.previewUrl}
                            muted
                            playsInline
                            preload="metadata"
                            className="w-full h-full object-cover rounded-xl"
                          />
                          <div className="absolute inset-x-1.5 bottom-1.5 px-1.5 py-0.5 rounded-md bg-black/65 text-[9px] font-mono text-white flex items-center justify-between gap-1">
                            <Film size={9} className="shrink-0" />
                            <span className="truncate">{formatFileSize(att.sizeBytes)}</span>
                          </div>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          haptics.light();
                          onRemoveAttachment(att.id);
                        }}
                        aria-label={`Remove ${att.name}`}
                        className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full clay-btn-soft text-[#1F1B18] flex items-center justify-center shadow-sm"
                      >
                        <X size={12} />
                      </button>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {isPreparingMedia && (
                  <div className="px-3 py-2 rounded-2xl clay-surface-soft text-xs font-medium text-[#5E544B] flex items-center gap-1.5 shrink-0">
                    <Loader2 size={13} className="animate-spin text-[#C94B30]" />
                    <span>Preparing media...</span>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          multiple
          onChange={handleFileInputChange}
          className="hidden"
          aria-hidden="true"
        />

        <div className="flex items-end gap-1.5 sm:gap-2 rounded-3xl clay-inset p-1.5">
          <button
            type="button"
            onClick={() => {
              haptics.light();
              fileInputRef.current?.click();
            }}
            disabled={isPreparingMedia}
            aria-label="Attach photo or video"
            title="Attach photo or video"
            className="min-h-[44px] min-w-[44px] rounded-2xl clay-btn-soft flex items-center justify-center text-[#5A5148] hover:text-[#C94B30] shrink-0 disabled:opacity-50"
          >
            <Paperclip size={18} />
          </button>

          <button
            type="button"
            onClick={() => {
              haptics.medium();
              onOpenCamera();
            }}
            aria-label="Open live camera"
            className="min-h-[44px] min-w-[44px] rounded-2xl clay-btn-soft flex items-center justify-center text-[#5A5148] hover:text-[#C94B30] shrink-0"
            title="Live Camera"
          >
            <Camera size={19} />
          </button>

          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => {
              onInputChange(e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = `${Math.min(e.target.scrollHeight, 112)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder={
              !isOnline
                ? 'Offline — connect to chat'
                : isListening
                  ? input || 'Listening...'
                  : 'Message JARVIS...'
            }
            className="flex-1 bg-transparent border-none outline-none text-[#1F1B18] placeholder-[#8A8075] font-sans text-[16px] px-2 py-2.5 resize-none min-h-[44px] max-h-[112px] overflow-y-auto leading-snug custom-scrollbar"
            rows={1}
            disabled={isListening}
          />

          <AnimatePresence mode="popLayout" initial={false}>
            {isProcessing ? (
              <motion.button
                key="stop-btn"
                type="button"
                initial={{ opacity: 0, scale: 0.84 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.84 }}
                whileTap={{ scale: 0.92 }}
                transition={SPRING_SNAPPY}
                onClick={() => {
                  haptics.light();
                  onStopGeneration();
                }}
                aria-label="Stop generating"
                className="min-h-[44px] min-w-[44px] rounded-2xl clay-btn-soft text-[#1F1B18] flex items-center justify-center shrink-0"
              >
                <Square size={15} fill="currentColor" />
              </motion.button>
            ) : hasSendablePayload ? (
              <motion.button
                key="send-btn"
                type="button"
                initial={{ opacity: 0, scale: 0.84 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.84 }}
                whileTap={{ scale: 0.92 }}
                transition={SPRING_SNAPPY}
                onClick={handleSubmit}
                disabled={isPreparingMedia}
                aria-label="Send message"
                className="min-h-[44px] min-w-[44px] rounded-2xl clay-btn-primary flex items-center justify-center shrink-0 disabled:opacity-50"
              >
                <Send size={18} />
              </motion.button>
            ) : (
              <motion.button
                key="mic-btn"
                type="button"
                initial={{ opacity: 0, scale: 0.84 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.84 }}
                whileTap={{ scale: 0.92 }}
                transition={SPRING_SNAPPY}
                onClick={onToggleListening}
                aria-label={isListening ? 'Stop voice input' : 'Voice dictation'}
                className={`min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center shrink-0 ${
                  isListening ? 'clay-btn-danger' : 'clay-btn-soft text-[#1F1B18]'
                }`}
              >
                <Mic size={19} />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
