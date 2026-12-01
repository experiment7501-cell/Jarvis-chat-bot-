import React, { useRef, useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Camera,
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
} from 'lucide-react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import type { AutomationLogEntry, Message } from '../types';
import { haptics } from '../lib/haptics';
import { JarvisMark } from './JarvisMark';

interface ChatWorkspaceProps {
  messages: Message[];
  input: string;
  attachedImageBase64: string | null;
  isListening: boolean;
  isProcessing: boolean;
  activeToolLabel: string | null;
  isOnline: boolean;
  onInputChange: (val: string) => void;
  onSend: () => void;
  onStopGeneration: () => void;
  onToggleListening: () => void;
  onClearChat: () => void;
  onOpenCamera: () => void;
  onRemoveAttachment: () => void;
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

export const ChatWorkspace: React.FC<ChatWorkspaceProps> = ({
  messages,
  input,
  attachedImageBase64,
  isListening,
  isProcessing,
  activeToolLabel,
  isOnline,
  onInputChange,
  onSend,
  onStopGeneration,
  onToggleListening,
  onClearChat,
  onOpenCamera,
  onRemoveAttachment,
  onConfirmAutomation,
  onCancelAutomation,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const shouldAutoScrollRef = useRef(true);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const isNearBottom = distanceFromBottom < 96;
    shouldAutoScrollRef.current = isNearBottom;
    setShowScrollBottom(!isNearBottom && messages.length > 2);
  }, [messages.length]);

  useEffect(() => {
    if (shouldAutoScrollRef.current) {
      endRef.current?.scrollIntoView({ behavior: isProcessing ? 'auto' : 'smooth' });
    }
  }, [messages, isProcessing]);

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

  const handleSubmit = () => {
    if (!input.trim() && !attachedImageBase64) return;
    shouldAutoScrollRef.current = true;
    onSend();
    resetHeight();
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
              Ask anything in Hinglish or English, attach a live camera photo, or swipe right to use Voice Hub.
            </p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {messages.map((msg, msgIdx) => {
              const isActivePending =
                msg.role === 'ai' && !msg.text && isProcessing && msgIdx === messages.length - 1;
              const safeSources = (msg.groundingUrls || []).filter((u) => {
                try {
                  const parsed = new URL(u.uri);
                  return parsed.protocol === 'https:' || parsed.protocol === 'http:';
                } catch {
                  return false;
                }
              });

              return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className={`flex w-full ${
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
                  <div className="max-w-[86%] sm:max-w-[74%] space-y-2">
                    {msg.imagePreview && (
                      <img
                        src={`data:image/jpeg;base64,${msg.imagePreview}`}
                        alt="Captured frame"
                        className="w-48 h-36 object-cover rounded-2xl clay-card p-1 ml-auto"
                      />
                    )}
                    <div className="clay-btn-primary rounded-3xl rounded-tr-md px-4 py-3 text-[15px] leading-relaxed whitespace-pre-wrap shadow-md">
                      {msg.text}
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-3 max-w-[94%] sm:max-w-[85%] items-start">
                    <div className="w-8 h-8 rounded-xl clay-card flex items-center justify-center shrink-0 mt-0.5 text-[#C94B30]">
                      <JarvisMark size={15} />
                    </div>
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div
                        className={`rounded-3xl rounded-tl-md px-4 py-3.5 text-[15px] leading-relaxed ${
                          msg.isError
                            ? 'bg-[#FDF1EE] border border-[#E5A497] text-[#8E2A1C] shadow-sm'
                            : 'clay-card text-[#1F1B18]'
                        }`}
                      >
                        {isActivePending ? (
                          <div className="flex items-center gap-1.5 py-1.5 px-1" aria-label="JARVIS is typing">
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
                                        <Loader2 size={15} className="text-[#2C6769] animate-spin" />
                                      ) : log.status === 'pending_confirm' ? (
                                        <ShieldAlert size={15} className="text-[#C94B30]" />
                                      ) : (
                                        <XCircle size={15} className="text-[#B93232]" />
                                      )}
                                    </div>
                                  </div>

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
                    </div>
                  </div>
                )}
              </motion.div>
              );
            })}
          </AnimatePresence>
        )}

        {isProcessing && activeToolLabel && (
          <div className="flex items-center gap-2.5 pl-11 text-xs font-medium text-[#2C6769]">
            <span className="w-2 h-2 rounded-full bg-[#317474]" />
            <span>{activeToolLabel}</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Scroll-to-Bottom Button when user reads upward during streaming */}
      <AnimatePresence>
        {showScrollBottom && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            onClick={scrollToBottom}
            aria-label="Scroll to latest message"
            className="absolute right-4 sm:right-6 bottom-24 z-20 min-h-[40px] min-w-[40px] rounded-full clay-btn-soft flex items-center justify-center text-[#1F1B18]"
          >
            <ArrowDown size={17} />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Bottom Sculpted Cotton Composer */}
      <div className="shrink-0 px-3 sm:px-6 pt-2.5 pb-3 border-t border-[#1F1B18]/[0.07] bg-[#F6F2EA]/90 backdrop-blur-md">
        {attachedImageBase64 && (
          <div className="mb-2.5 flex items-center gap-2.5">
            <div className="relative inline-block">
              <img
                src={`data:image/jpeg;base64,${attachedImageBase64}`}
                alt="Attached camera frame"
                className="w-14 h-14 object-cover rounded-2xl clay-card p-0.5"
              />
              <button
                type="button"
                onClick={() => {
                  haptics.light();
                  onRemoveAttachment();
                }}
                aria-label="Remove attached image"
                className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full clay-btn-soft text-[#1F1B18] flex items-center justify-center"
              >
                <X size={12} />
              </button>
            </div>
            <span className="text-xs font-medium text-[#5E544B]">Photo ready to send</span>
          </div>
        )}

        <div className="flex items-end gap-2 rounded-3xl clay-inset p-1.5">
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
              if (e.key === 'Enter' && !e.shiftKey) {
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

          {isProcessing ? (
            <button
              type="button"
              onClick={() => {
                haptics.light();
                onStopGeneration();
              }}
              aria-label="Stop generating"
              className="min-h-[44px] min-w-[44px] rounded-2xl clay-btn-soft text-[#1F1B18] flex items-center justify-center shrink-0"
            >
              <Square size={15} fill="currentColor" />
            </button>
          ) : input.trim() || attachedImageBase64 ? (
            <button
              type="button"
              onClick={handleSubmit}
              aria-label="Send message"
              className="min-h-[44px] min-w-[44px] rounded-2xl clay-btn-primary flex items-center justify-center shrink-0"
            >
              <Send size={18} />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleListening}
              aria-label={isListening ? 'Stop voice input' : 'Voice dictation'}
              className={`min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center shrink-0 ${
                isListening ? 'clay-btn-danger' : 'clay-btn-soft text-[#1F1B18]'
              }`}
            >
              <Mic size={19} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
