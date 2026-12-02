import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Mic, MicOff, Phone, Camera, MessageSquare, ChevronRight, Volume2, Radio } from 'lucide-react';
import { haptics } from '../lib/haptics';
import { EASE_OUT_EXPO, SPRING_GENTLE, SPRING_SNAPPY } from '../lib/motion';

export interface SuggestionItem {
  label: string;
  prompt: string;
}

interface VoiceHubProps {
  userName?: string | null;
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
  userName = null,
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
  const greetingName = userName?.trim() || 'Sir';
  const isActivelyHearing = isListening || isWakeActivated;

  return (
    <div className="h-full w-full flex flex-col justify-between px-4 sm:px-6 pt-4 pb-4 overflow-y-auto custom-scrollbar">
      {/* Top Quick-Toggle Wake-Word Control */}
      {wakeWordSupported && onToggleWakeWord && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.34, ease: EASE_OUT_EXPO }}
          className="flex justify-center"
        >
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            transition={SPRING_SNAPPY}
            onClick={() => {
              haptics.light();
              onToggleWakeWord();
            }}
            aria-pressed={wakeWordEnabled}
            className={`min-h-[40px] px-3.5 rounded-2xl text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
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
          </motion.button>
        </motion.div>
      )}

      {/* Center Focus: Sculpted Tactile Clay Voice Orb */}
      <div className="flex-1 flex flex-col items-center justify-center py-3">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, ease: EASE_OUT_EXPO }}
          className="text-center mb-7"
        >
          <h1 className="font-display text-2xl sm:text-[28px] font-semibold tracking-tight text-[#1F1B18] [text-wrap:balance]">
            Good to see you, {greetingName}
          </h1>
          <div className="h-5 mt-1 flex items-center justify-center overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={statusLabel}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                className="text-sm text-[#6B6259]"
              >
                {statusLabel}
              </motion.p>
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Sculpted Clay Recessed Well + Plush 3D Voice Trigger */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.44, delay: 0.04, ease: EASE_OUT_EXPO }}
          className="relative flex items-center justify-center"
        >
          {/* Ambient Subtle Breathing Ring when Idle */}
          {!isActivelyHearing && !isProcessing && (
            <div
              aria-hidden="true"
              className="absolute w-48 h-48 rounded-full border border-[#DC5537]/16 bg-radial from-[#EE7952]/10 to-transparent pointer-events-none orb-ambient-ring"
            />
          )}

          {/* Dual Acoustic Ripple Rings when Listening or Wake-Activated */}
          <AnimatePresence>
            {isActivelyHearing && (
              <>
                <motion.div
                  key="ripple-1"
                  aria-hidden="true"
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: [0.95, 1.24], opacity: [0.65, 0] }}
                  exit={{ opacity: 0, scale: 1.05 }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: EASE_OUT_EXPO }}
                  className="absolute w-48 h-48 rounded-full border-2 border-[#DC5537]/45 pointer-events-none"
                />
                <motion.div
                  key="ripple-2"
                  aria-hidden="true"
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: [0.95, 1.32], opacity: [0.45, 0] }}
                  exit={{ opacity: 0, scale: 1.05 }}
                  transition={{ duration: 1.5, delay: 0.55, repeat: Infinity, ease: EASE_OUT_EXPO }}
                  className="absolute w-48 h-48 rounded-full border border-[#DC5537]/30 pointer-events-none"
                />
              </>
            )}
            {isProcessing && !isActivelyHearing && (
              <motion.div
                key="processing-halo"
                aria-hidden="true"
                initial={{ scale: 0.94, opacity: 0 }}
                animate={{ scale: [0.98, 1.12, 0.98], opacity: [0.35, 0.65, 0.35] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute w-48 h-48 rounded-full border border-[#317474]/40 bg-[#317474]/8 pointer-events-none"
              />
            )}
          </AnimatePresence>

          {/* Outer Sculpted Clay Halo Cradle */}
          <div className="w-44 h-44 rounded-full clay-inset flex items-center justify-center p-4 relative z-10">
            <motion.div
              animate={
                isActivelyHearing
                  ? { scale: [1, 1.055, 1] }
                  : isProcessing
                    ? { scale: [1, 1.028, 1] }
                    : { scale: 1 }
              }
              transition={
                isActivelyHearing || isProcessing
                  ? {
                      duration: isActivelyHearing ? 1.05 : 1.75,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }
                  : SPRING_GENTLE
              }
              className="w-full h-full rounded-full flex items-center justify-center"
            >
              <motion.button
                type="button"
                whileHover={{ scale: 1.025 }}
                whileTap={{ scale: 0.935 }}
                transition={SPRING_SNAPPY}
                onClick={() => {
                  haptics.medium();
                  onToggleListening();
                }}
                aria-label={isListening ? 'Stop listening' : 'Tap to speak'}
                className={`w-32 h-32 rounded-full flex flex-col items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D95336] focus-visible:ring-offset-4 focus-visible:ring-offset-[#F6F2EA] ${
                  isActivelyHearing
                    ? 'clay-btn-danger clay-orb'
                    : isProcessing
                      ? 'clay-btn-teal clay-orb-teal'
                      : 'clay-btn-primary clay-orb'
                }`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {isActivelyHearing ? (
                    <motion.div
                      key="bars"
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                      className="flex items-center gap-1.5 h-7"
                    >
                      {[0, 1, 2, 3, 4].map((bar) => (
                        <motion.span
                          key={bar}
                          animate={{ scaleY: [0.32, 1, 0.32] }}
                          transition={{
                            duration: 0.56,
                            repeat: Infinity,
                            delay: bar * 0.08,
                            ease: 'easeInOut',
                          }}
                          className="w-1.5 h-6 bg-[#FFFDF9] rounded-full origin-center"
                        />
                      ))}
                    </motion.div>
                  ) : isProcessing ? (
                    <motion.div
                      key="thinking"
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                      className="flex items-center gap-1.5 h-7"
                    >
                      {[0, 1, 2].map((dot) => (
                        <motion.span
                          key={dot}
                          animate={{ y: [0, -4, 0], opacity: [0.45, 1, 0.45] }}
                          transition={{
                            duration: 0.72,
                            repeat: Infinity,
                            delay: dot * 0.14,
                            ease: 'easeInOut',
                          }}
                          className="w-2 h-2 rounded-full bg-[#FFFDF9]"
                        />
                      ))}
                    </motion.div>
                  ) : (
                    <motion.span
                      key="mic"
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                      className="flex items-center justify-center h-7"
                    >
                      <Mic size={30} strokeWidth={1.9} />
                    </motion.span>
                  )}
                </AnimatePresence>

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
        </motion.div>

        {/* Live Transcript or Latest Reply Preview */}
        <div className="w-full max-w-md mt-7 min-h-[64px] flex items-center justify-center">
          <AnimatePresence mode="wait" initial={false}>
            {activeCaption ? (
              <motion.div
                key="caption-card"
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                className="w-full rounded-2xl clay-card px-4 py-3 text-center"
              >
                <p className="text-sm font-medium text-[#1F1B18] leading-relaxed">
                  &ldquo;{activeCaption}&rdquo;
                </p>
              </motion.div>
            ) : hasConversation && latestAiMessage ? (
              <motion.button
                key="latest-reply"
                type="button"
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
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
              </motion.button>
            ) : (
              <motion.p
                key="idle-hint"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="text-xs text-[#7D7369] text-center"
              >
                Swipe left for keyboard chat, or launch a live session below
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Thumb-Zone Sculpted Clay Actions */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, delay: 0.08, ease: EASE_OUT_EXPO }}
        className="w-full max-w-md mx-auto space-y-3.5 pt-2"
      >
        <div className="grid grid-cols-2 gap-3">
          <motion.button
            type="button"
            whileTap={{ scale: 0.965 }}
            transition={SPRING_SNAPPY}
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
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.965 }}
            transition={SPRING_SNAPPY}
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
          </motion.button>
        </div>

        {/* Sculpted Starter Prompts List */}
        <div className="rounded-3xl clay-card divide-y divide-[#1F1B18]/[0.06] overflow-hidden">
          {suggestions.map((item, idx) => (
            <motion.button
              key={idx}
              type="button"
              whileTap={{ scale: 0.99 }}
              transition={SPRING_SNAPPY}
              onClick={() => {
                haptics.light();
                onSelectSuggestion(item.prompt);
              }}
              className="group w-full min-h-[48px] px-4 py-3 hover:bg-[#1F1B18]/[0.03] active:bg-[#1F1B18]/[0.06] flex items-center justify-between gap-3 text-left transition-colors"
            >
              <span className="text-sm font-medium text-[#2A2420] truncate">{item.label}</span>
              <ChevronRight
                size={15}
                className="text-[#8A8075] shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
              />
            </motion.button>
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
      </motion.div>
    </div>
  );
};
