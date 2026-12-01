import React from 'react';
import { motion } from 'motion/react';
import { Mic, MicOff, Phone, Camera, MessageSquare, ChevronRight, Volume2, Radio } from 'lucide-react';
import { haptics } from '../lib/haptics';

export interface SuggestionItem {
  label: string;
  prompt: string;
}

interface VoiceHubProps {
  isListening: boolean;
  isProcessing: boolean;
  liveTranscript: string;
  latestAiMessage?: string;
  hasConversation: boolean;
  isOnline: boolean;
  suggestions: SuggestionItem[];
  wakeWordEnabled?: boolean;
  wakeWordArmed?: boolean;
  wakeWordSupported?: boolean;
  isWakeActivated?: boolean;
  wakePreview?: string;
  onToggleWakeWord?: () => void;
  onToggleListening: () => void;
  onOpenLiveVoice: () => void;
  onOpenLiveVision: () => void;
  onOpenChat: () => void;
  onSelectSuggestion: (prompt: string) => void;
}

export const VoiceHub: React.FC<VoiceHubProps> = ({
  isListening,
  isProcessing,
  liveTranscript,
  latestAiMessage,
  hasConversation,
  isOnline,
  suggestions,
  wakeWordEnabled = false,
  wakeWordArmed = false,
  wakeWordSupported = false,
  isWakeActivated = false,
  wakePreview = '',
  onToggleWakeWord,
  onToggleListening,
  onOpenLiveVoice,
  onOpenLiveVision,
  onOpenChat,
  onSelectSuggestion,
}) => {
  const statusLabel = !isOnline
    ? 'Offline · Cached history ready'
    : isWakeActivated
      ? 'Wake word heard · Listening for command'
      : isListening
        ? 'Listening to your voice'
        : isProcessing
          ? 'Preparing your response'
          : wakeWordEnabled && wakeWordArmed
            ? 'Hands-free ready · Say “Hey Jarvis”'
            : 'Ready when you are';

  const activeCaption = liveTranscript || wakePreview;

  return (
    <div className="h-full w-full flex flex-col justify-between px-4 sm:px-6 pt-4 pb-4 overflow-y-auto custom-scrollbar">
      {/* Top Quick-Toggle Wake-Word Control */}
      {wakeWordSupported && onToggleWakeWord && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              haptics.light();
              onToggleWakeWord();
            }}
            aria-pressed={wakeWordEnabled}
            className={`min-h-[40px] px-3.5 rounded-2xl text-xs font-semibold flex items-center gap-2 transition-all whitespace-nowrap shrink-0 ${
              isWakeActivated
                ? 'clay-btn-primary text-white'
                : wakeWordEnabled
                  ? 'clay-btn-teal text-white'
                  : 'clay-btn-soft text-[#5A5148]'
            }`}
          >
            {wakeWordEnabled ? <Radio size={14} /> : <MicOff size={14} />}
            <span>
              {isWakeActivated
                ? 'Jarvis Awake'
                : wakeWordEnabled
                  ? '“Hey Jarvis” Active'
                  : 'Enable “Hey Jarvis”'}
            </span>
          </button>
        </div>
      )}

      {/* Center Focus: Sculpted Tactile Clay Voice Orb */}
      <div className="flex-1 flex flex-col items-center justify-center py-3">
        <div className="text-center mb-7">
          <h1 className="font-display text-2xl sm:text-[28px] font-semibold tracking-tight text-[#1F1B18] [text-wrap:balance]">
            Good to see you, Sir
          </h1>
          <p className="text-sm text-[#6B6259] mt-1">{statusLabel}</p>
        </div>

        {/* Sculpted Clay Recessed Well + Plush 3D Voice Trigger */}
        <div className="relative flex items-center justify-center">
          {/* Wake-Word Activation Halo Pulse */}
          {isWakeActivated && (
            <motion.div
              aria-hidden="true"
              initial={{ scale: 0.92, opacity: 0.7 }}
              animate={{ scale: [0.96, 1.18, 0.96], opacity: [0.7, 0.15, 0.7] }}
              transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute w-52 h-52 rounded-full border-2 border-[#DC5537]/50 bg-[#DC5537]/10 pointer-events-none"
            />
          )}

          {/* Outer Sculpted Clay Halo Cradle */}
          <div className="w-44 h-44 rounded-full clay-inset flex items-center justify-center p-4 relative z-10">
            <motion.div
              animate={
                isListening || isWakeActivated
                  ? { scale: [1, 1.06, 1] }
                  : isProcessing
                    ? { scale: [1, 1.03, 1] }
                    : { scale: 1 }
              }
              transition={{
                duration: isListening || isWakeActivated ? 1.1 : 1.8,
                repeat: isListening || isProcessing || isWakeActivated ? Infinity : 0,
                ease: 'easeInOut',
              }}
              className="w-full h-full rounded-full flex items-center justify-center"
            >
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                transition={{ duration: 0.14 }}
                onClick={() => {
                  haptics.medium();
                  onToggleListening();
                }}
                aria-label={isListening ? 'Stop listening' : 'Tap to speak'}
                className={`w-32 h-32 rounded-full flex flex-col items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D95336] focus-visible:ring-offset-4 focus-visible:ring-offset-[#F6F2EA] ${
                  isListening || isWakeActivated
                    ? 'clay-btn-danger clay-orb'
                    : isProcessing
                      ? 'clay-btn-teal clay-orb-teal'
                      : 'clay-btn-primary clay-orb'
                }`}
              >
                {isListening || isWakeActivated ? (
                  <div className="flex items-center gap-1.5 h-7">
                    {[0, 1, 2, 3, 4].map((bar) => (
                      <motion.span
                        key={bar}
                        animate={{ scaleY: [0.35, 1, 0.35] }}
                        transition={{
                          duration: 0.55,
                          repeat: Infinity,
                          delay: bar * 0.08,
                          ease: 'easeInOut',
                        }}
                        className="w-1.5 h-6 bg-[#FFFDF9] rounded-full origin-center"
                      />
                    ))}
                  </div>
                ) : (
                  <Mic size={30} strokeWidth={1.9} />
                )}
                <span className="mt-1.5 text-xs font-semibold tracking-tight text-white/95">
                  {isWakeActivated
                    ? 'Go Ahead'
                    : isListening
                      ? 'Listening'
                      : isProcessing
                        ? 'Thinking'
                        : 'Tap to Speak'}
                </span>
              </motion.button>
            </motion.div>
          </div>
        </div>

        {/* Live Transcript or Latest Reply Preview */}
        <div className="w-full max-w-md mt-7 min-h-[64px] flex items-center justify-center">
          {activeCaption ? (
            <div className="w-full rounded-2xl clay-card px-4 py-3 text-center">
              <p className="text-sm font-medium text-[#1F1B18] leading-relaxed">
                &ldquo;{activeCaption}&rdquo;
              </p>
            </div>
          ) : hasConversation && latestAiMessage ? (
            <button
              type="button"
              onClick={() => {
                haptics.light();
                onOpenChat();
              }}
              className="w-full text-left rounded-2xl clay-btn-soft px-4 py-3 flex items-center gap-3"
            >
              <div className="w-9 h-9 rounded-xl clay-inset flex items-center justify-center shrink-0 text-[#2C6769]">
                <Volume2 size={16} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-[#6B6259]">Latest reply · Swipe left for chat</p>
                <p className="text-sm font-medium text-[#1F1B18] truncate mt-0.5">
                  {latestAiMessage}
                </p>
              </div>
              <ChevronRight size={17} className="text-[#8A8075] shrink-0" />
            </button>
          ) : (
            <p className="text-xs text-[#7D7369] text-center">
              Swipe left for keyboard chat, or launch a live session below
            </p>
          )}
        </div>
      </div>

      {/* Thumb-Zone Sculpted Clay Actions */}
      <div className="w-full max-w-md mx-auto space-y-3.5 pt-2">
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              haptics.medium();
              onOpenLiveVoice();
            }}
            className="min-h-[62px] px-4 py-3 rounded-2xl clay-btn-teal flex items-center gap-3 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Phone size={17} strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate text-white">Voice Call</p>
              <p className="text-[11px] text-white/80 truncate">Live audio</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              haptics.medium();
              onOpenLiveVision();
            }}
            className="min-h-[62px] px-4 py-3 rounded-2xl clay-btn-soft flex items-center gap-3 text-left"
          >
            <div className="w-9 h-9 rounded-xl clay-inset flex items-center justify-center shrink-0 text-[#C94B30]">
              <Camera size={17} strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate text-[#1F1B18]">Live Camera</p>
              <p className="text-[11px] text-[#6B6259] truncate">Visual assist</p>
            </div>
          </button>
        </div>

        {/* Sculpted Starter Prompts List */}
        <div className="rounded-3xl clay-card divide-y divide-[#1F1B18]/[0.06] overflow-hidden">
          {suggestions.map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                haptics.light();
                onSelectSuggestion(item.prompt);
              }}
              className="w-full min-h-[48px] px-4 py-3 hover:bg-[#1F1B18]/[0.03] active:bg-[#1F1B18]/[0.06] flex items-center justify-between gap-3 text-left transition-colors"
            >
              <span className="text-sm font-medium text-[#2A2420] truncate">{item.label}</span>
              <ChevronRight size={15} className="text-[#8A8075] shrink-0" />
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            haptics.light();
            onOpenChat();
          }}
          className="lg:hidden w-full min-h-[44px] rounded-xl px-3 flex items-center justify-between text-xs font-medium text-[#6B6259] hover:text-[#1F1B18] transition-colors"
        >
          <span className="flex items-center gap-2">
            <MessageSquare size={15} />
            Open full conversation
          </span>
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
};
