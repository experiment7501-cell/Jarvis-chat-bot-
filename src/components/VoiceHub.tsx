import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Mic, MicOff, Phone, Camera, MessageSquare, ChevronRight, Volume2, Radio, Download } from 'lucide-react';
import { haptics } from '../lib/haptics';
import { EASE_OUT_EXPO, SPRING_SNAPPY } from '../lib/motion';
import {
  PIPER_VOICE_ID,
  getPiperEngineSnapshot,
  subscribePiperEngine,
  type PiperEngineSnapshot,
} from '../lib/piperTts';
import type { LiveVoiceBackgroundSnapshot } from './LiveVoiceMode';

export interface SuggestionItem {
  label: string;
  prompt: string;
}

interface VoiceHubProps {
  userName?: string | null;
  isListening: boolean;
  isProcessing: boolean;
  isSpeakingTts?: boolean;
  liveTranscript: string;
  latestAiMessage?: string;
  hasConversation: boolean;
  isOnline: boolean;
  suggestions: SuggestionItem[];
  wakeWordEnabled?: boolean;
  backgroundVoice?: LiveVoiceBackgroundSnapshot | null;
  onToggleWakeWord?: () => void;
  onToggleBackgroundMute?: () => void;
  onInterruptBackgroundVoice?: () => void;
  onUnlockBackgroundAudio?: () => void;
  onToggleListening: () => void;
  onStopSpeaking?: () => void;
  onOpenLiveVoice: () => void;
  onOpenLiveVision: () => void;
  onOpenChat: () => void;
  onSelectSuggestion: (prompt: string) => void;
}

export const VoiceHub: React.FC<VoiceHubProps> = React.memo(({
  userName = null,
  isListening,
  isProcessing,
  isSpeakingTts = false,
  liveTranscript,
  latestAiMessage,
  hasConversation,
  isOnline,
  suggestions,
  wakeWordEnabled = false,
  backgroundVoice = null,
  onToggleWakeWord,
  onToggleBackgroundMute,
  onInterruptBackgroundVoice,
  onUnlockBackgroundAudio,
  onToggleListening,
  onStopSpeaking,
  onOpenLiveVoice,
  onOpenLiveVision,
  onOpenChat,
  onSelectSuggestion,
}) => {
  const [piperState, setPiperState] = useState<PiperEngineSnapshot>(() =>
    getPiperEngineSnapshot()
  );

  useEffect(() => {
    return subscribePiperEngine(setPiperState);
  }, []);

  const bgActive = Boolean(wakeWordEnabled && backgroundVoice && backgroundVoice.status !== 'closed');
  const bgPaused = Boolean(wakeWordEnabled && backgroundVoice?.status === 'paused');
  const bgConnecting = Boolean(
    wakeWordEnabled &&
      (backgroundVoice?.status === 'connecting' ||
        backgroundVoice?.status === 'reconnecting' ||
        !backgroundVoice)
  );
  const bgConnected = Boolean(wakeWordEnabled && backgroundVoice?.status === 'connected');
  const bgMuted = Boolean(bgConnected && backgroundVoice?.isMuted);
  const bgSpeaking = Boolean(bgConnected && backgroundVoice?.isSpeaking);
  const bgListening = Boolean(bgConnected && backgroundVoice?.isListening);
  const bgNeedsAudioUnlock = Boolean(wakeWordEnabled && backgroundVoice?.needsAudioUnlock && !bgPaused);

  const statusLabel = !isOnline
    ? 'Offline · Cached history ready'
    : isListening
      ? 'Listening to your voice'
      : isSpeakingTts
        ? 'JARVIS is speaking · Tap orb to interrupt'
        : isProcessing
          ? 'Preparing your response'
          : bgSpeaking
            ? 'Live Voice speaking · Tap orb to interrupt'
            : bgMuted
              ? 'Background Live Voice muted · Tap orb to unmute'
              : bgListening
                ? 'Live Voice active in background · Just speak'
                : bgPaused
                  ? 'Background Live Voice paused · Auto-resumes'
                  : bgConnecting
                    ? 'Connecting background Live Voice...'
                    : piperState.status === 'downloading'
                      ? `Caching offline voice (${piperState.progressPercent}%) · Cloud TTS active`
                      : 'Ready when you are';

  const bgCaption =
    bgActive && !bgPaused
      ? backgroundVoice?.aiCaption || backgroundVoice?.userCaption || backgroundVoice?.toolStatusBanner || ''
      : '';
  const activeCaption = liveTranscript || bgCaption;
  const greetingName = userName?.trim() || 'Sir';
  const isActivelyHearing = isListening || bgListening;
  const isActivelySpeaking = isSpeakingTts || bgSpeaking;

  return (
    <div className="h-full w-full flex flex-col justify-between px-4 sm:px-6 pt-4 pb-4 overflow-y-auto custom-scrollbar">
      {/* Top Quick-Toggle Background Live Voice Control + Offline Voice Download Progress Bar */}
      <div className="flex flex-col items-center gap-2">
        {onToggleWakeWord && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, ease: EASE_OUT_EXPO }}
            className="flex items-center justify-center gap-2 flex-wrap"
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
                bgSpeaking
                  ? 'clay-btn-primary text-white'
                  : wakeWordEnabled && !bgPaused && !bgMuted
                    ? 'clay-btn-teal text-white'
                    : 'clay-btn-soft text-[#5A5148] dark:text-[#D4C9BC]'
              }`}
            >
              {wakeWordEnabled ? <Radio size={14} /> : <MicOff size={14} />}
              <span>
                {!wakeWordEnabled
                  ? 'Enable “Hey Jarvis”'
                  : bgPaused
                    ? 'Live Voice Paused'
                    : bgConnecting
                      ? 'Connecting Live Voice…'
                      : bgMuted
                        ? 'Live Voice Muted'
                        : bgSpeaking
                          ? 'JARVIS Speaking'
                          : '“Hey Jarvis” Live'}
              </span>
            </motion.button>

            {wakeWordEnabled && !bgPaused && onToggleBackgroundMute && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.93 }}
                transition={SPRING_SNAPPY}
                onClick={() => {
                  haptics.light();
                  onToggleBackgroundMute();
                }}
                aria-label={bgMuted ? 'Unmute background live voice' : 'Mute background live voice'}
                aria-pressed={bgMuted}
                className={`min-h-[40px] min-w-[40px] px-2.5 rounded-2xl text-xs font-semibold flex items-center justify-center transition-colors shrink-0 ${
                  bgMuted
                    ? 'clay-btn-primary text-white'
                    : 'clay-btn-soft text-[#5A5148] dark:text-[#D4C9BC]'
                }`}
              >
                {bgMuted ? <MicOff size={15} /> : <Mic size={15} />}
              </motion.button>
            )}
          </motion.div>
        )}

        <AnimatePresence initial={false}>
          {bgNeedsAudioUnlock && onUnlockBackgroundAudio && (
            <motion.button
              key="bg-voice-audio-unlock"
              type="button"
              initial={{ opacity: 0, y: -4, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.96 }}
              transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
              onClick={() => {
                haptics.medium();
                onUnlockBackgroundAudio();
              }}
              className="min-h-[36px] px-3.5 rounded-2xl clay-btn-primary text-[11px] font-semibold text-white flex items-center gap-1.5"
            >
              <Volume2 size={13} />
              <span>Tap to enable Live Voice speaker</span>
            </motion.button>
          )}
        </AnimatePresence>

        <AnimatePresence initial={false}>
          {piperState.status === 'downloading' && (
            <motion.div
              key="voice-bar-piper-progress"
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
              className="w-full max-w-xs rounded-2xl clay-card px-3.5 py-2 space-y-1.5 transform-gpu"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#1F1B18] dark:text-[#F4EEE6]">
                <span className="flex items-center gap-1.5 truncate">
                  <Download size={12} className="text-[#2C6769] dark:text-[#63BEB9] shrink-0" />
                  <span className="truncate">Caching {PIPER_VOICE_ID}</span>
                </span>
                <span className="font-mono tabular-nums text-[#2C6769] dark:text-[#63BEB9] shrink-0">
                  {piperState.progressPercent}%
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#1F1B18]/10 dark:bg-[#F4EEE6]/12 overflow-hidden">
                <motion.div
                  initial={{ scaleX: 0.03 }}
                  animate={{ scaleX: Math.max(0.03, piperState.progressPercent / 100) }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  className="w-full h-full rounded-full clay-btn-teal origin-left will-change-transform"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Center Focus: Sculpted Tactile Clay Voice Orb */}
      <div className="flex-1 flex flex-col items-center justify-center py-3">
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
          className="text-center mb-7 transform-gpu"
        >
          <h1 className="font-display text-2xl sm:text-[28px] font-semibold tracking-tight text-[#1F1B18] dark:text-[#F4EEE6] [text-wrap:balance]">
            Good to see you, {greetingName}
          </h1>
          <div className="h-5 mt-1 flex items-center justify-center overflow-hidden relative">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.p
                key={statusLabel}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
                className="text-sm text-[#6B6259] dark:text-[#A89C8E] transform-gpu"
              >
                {statusLabel}
              </motion.p>
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Sculpted Clay Recessed Well + Plush 3D Voice Trigger */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
          className="relative flex items-center justify-center transform-gpu"
        >
          {/* Ambient Subtle Breathing Ring when Idle */}
          {!isActivelyHearing && !isProcessing && !isActivelySpeaking && (
            <div
              aria-hidden="true"
              className="absolute w-48 h-48 rounded-full border border-[#DC5537]/16 bg-radial from-[#EE7952]/10 to-transparent pointer-events-none orb-ambient-ring"
            />
          )}

          {/* Dual Acoustic Ripple Rings when Listening or Speaking (Pure GPU CSS Compositor) */}
          {(isActivelyHearing || isActivelySpeaking) && (
            <>
              <div
                aria-hidden="true"
                className={`absolute w-48 h-48 rounded-full border-2 pointer-events-none orb-ripple-1 ${
                  isActivelySpeaking ? 'border-[#317474]/45' : 'border-[#DC5537]/45'
                }`}
              />
              <div
                aria-hidden="true"
                className={`absolute w-48 h-48 rounded-full border pointer-events-none orb-ripple-2 ${
                  isActivelySpeaking ? 'border-[#317474]/30' : 'border-[#DC5537]/30'
                }`}
              />
            </>
          )}
          {(isProcessing || bgConnecting) && !isActivelyHearing && !isActivelySpeaking && (
            <div
              aria-hidden="true"
              className="absolute w-48 h-48 rounded-full border border-[#317474]/40 bg-[#317474]/8 pointer-events-none orb-processing-halo"
            />
          )}

          {/* Outer Sculpted Clay Halo Cradle */}
          <div className="w-44 h-44 rounded-full clay-inset flex items-center justify-center p-4 relative z-10">
            <div
              className={`w-full h-full rounded-full flex items-center justify-center ${
                isActivelyHearing || isActivelySpeaking
                  ? 'orb-core-pulse-active'
                  : isProcessing || bgConnecting
                    ? 'orb-core-pulse-thinking'
                    : ''
              }`}
            >
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.94 }}
                transition={SPRING_SNAPPY}
                onClick={() => {
                  haptics.medium();
                  if (bgNeedsAudioUnlock && onUnlockBackgroundAudio) {
                    onUnlockBackgroundAudio();
                    return;
                  }
                  if (bgSpeaking && onInterruptBackgroundVoice) {
                    onInterruptBackgroundVoice();
                    return;
                  }
                  if (wakeWordEnabled && !bgPaused && onToggleBackgroundMute) {
                    onToggleBackgroundMute();
                    return;
                  }
                  if (isSpeakingTts && onStopSpeaking) {
                    onStopSpeaking();
                  }
                  onToggleListening();
                }}
                aria-label={
                  bgNeedsAudioUnlock
                    ? 'Enable live voice speaker'
                    : bgSpeaking
                      ? 'Interrupt Jarvis'
                      : wakeWordEnabled && !bgPaused
                        ? bgMuted
                          ? 'Unmute background live voice'
                          : 'Mute background live voice'
                        : isListening
                          ? 'Stop listening'
                          : isSpeakingTts
                            ? 'Interrupt and speak'
                            : 'Tap to speak'
                }
                className={`w-32 h-32 rounded-full flex flex-col items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D95336] focus-visible:ring-offset-4 focus-visible:ring-offset-[#F6F2EA] dark:focus-visible:ring-offset-[#191512] ${
                  isListening
                    ? 'clay-btn-danger clay-orb'
                    : isActivelySpeaking || bgListening || isProcessing || bgConnecting
                      ? 'clay-btn-teal clay-orb-teal'
                      : 'clay-btn-primary clay-orb'
                }`}
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  {isActivelyHearing || isActivelySpeaking ? (
                    <motion.div
                      key="bars"
                      initial={{ opacity: 0, scale: 0.88 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.88 }}
                      transition={{ duration: 0.12, ease: EASE_OUT_EXPO }}
                      className="flex items-center gap-1.5 h-7"
                    >
                      {[0, 1, 2, 3, 4].map((bar) => (
                        <span
                          key={bar}
                          style={{ animationDelay: `${bar * 60}ms` }}
                          className="w-1.5 h-6 bg-[#FFFDF9] rounded-full origin-center orb-eq-bar"
                        />
                      ))}
                    </motion.div>
                  ) : isProcessing || bgConnecting ? (
                    <motion.div
                      key="thinking"
                      initial={{ opacity: 0, scale: 0.88 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.88 }}
                      transition={{ duration: 0.12, ease: EASE_OUT_EXPO }}
                      className="flex items-center gap-1.5 h-7"
                    >
                      {[0, 1, 2].map((dot) => (
                        <span
                          key={dot}
                          style={{ animationDelay: `${dot * 110}ms` }}
                          className="w-2 h-2 rounded-full bg-[#FFFDF9] orb-thinking-dot"
                        />
                      ))}
                    </motion.div>
                  ) : (
                    <motion.span
                      key="mic"
                      initial={{ opacity: 0, scale: 0.88 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.88 }}
                      transition={{ duration: 0.12, ease: EASE_OUT_EXPO }}
                      className="flex items-center justify-center h-7"
                    >
                      {bgMuted ? <MicOff size={28} strokeWidth={1.9} /> : <Mic size={30} strokeWidth={1.9} />}
                    </motion.span>
                  )}
                </AnimatePresence>

                <span className="mt-1.5 text-xs font-semibold tracking-tight text-white/95">
                  {bgNeedsAudioUnlock
                    ? 'Tap Audio'
                    : bgSpeaking
                      ? 'Speaking'
                      : bgMuted
                        ? 'Muted'
                        : bgListening
                          ? 'Live Active'
                          : bgConnecting
                            ? 'Connecting'
                            : isListening
                              ? 'Listening'
                              : isSpeakingTts
                                ? 'Speaking'
                                : isProcessing
                                  ? 'Thinking'
                                  : 'Tap to Speak'}
                </span>
              </motion.button>
            </div>
          </div>
        </motion.div>

        {/* Live Transcript or Latest Reply Preview */}
        <div className="w-full max-w-md mt-7 min-h-[64px] flex items-center justify-center">
          <AnimatePresence mode="popLayout" initial={false}>
            {activeCaption ? (
              <motion.div
                key="caption-card"
                initial={{ opacity: 0, y: 6, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.985 }}
                transition={{ duration: 0.15, ease: EASE_OUT_EXPO }}
                className="w-full rounded-2xl clay-card px-4 py-3 text-center transform-gpu"
              >
                <p className="text-sm font-medium text-[#1F1B18] dark:text-[#F4EEE6] leading-relaxed">
                  &ldquo;{activeCaption}&rdquo;
                </p>
              </motion.div>
            ) : hasConversation && latestAiMessage ? (
              <motion.button
                key="latest-reply"
                type="button"
                initial={{ opacity: 0, y: 6, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.985 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.15, ease: EASE_OUT_EXPO }}
                onClick={() => {
                  haptics.light();
                  onOpenChat();
                }}
                className="w-full text-left rounded-2xl clay-btn-soft px-4 py-3 flex items-center gap-3 transform-gpu"
              >
                <div className="w-9 h-9 rounded-xl clay-inset flex items-center justify-center shrink-0 text-[#2C6769] dark:text-[#63BEB9]">
                  <Volume2 size={16} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-[#6B6259] dark:text-[#A89C8E]">Latest reply · Swipe left for chat</p>
                  <p className="text-sm font-medium text-[#1F1B18] dark:text-[#F4EEE6] truncate mt-0.5">
                    {latestAiMessage}
                  </p>
                </div>
                <ChevronRight size={17} className="text-[#8A8075] dark:text-[#8E8275] shrink-0" />
              </motion.button>
            ) : (
              <motion.p
                key="idle-hint"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                className="text-xs text-[#7D7369] dark:text-[#9A8E80] text-center"
              >
                Swipe left for keyboard chat, or launch a live session below
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Thumb-Zone Sculpted Clay Actions */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
        className="w-full max-w-md mx-auto space-y-3.5 pt-2 transform-gpu"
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
            <div className="w-9 h-9 rounded-xl clay-inset flex items-center justify-center shrink-0 text-[#C94B30] dark:text-[#F07A5B]">
              <Camera size={17} strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate text-[#1F1B18] dark:text-[#F4EEE6]">Live Camera</p>
              <p className="text-[11px] text-[#6B6259] dark:text-[#A89C8E] truncate">Visual assist</p>
            </div>
          </motion.button>
        </div>

        {/* Sculpted Starter Prompts List */}
        <div className="rounded-3xl clay-card divide-y divide-[#1F1B18]/[0.06] dark:divide-[#F4EEE6]/[0.08] overflow-hidden">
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
              className="group w-full min-h-[48px] px-4 py-3 hover:bg-[#1F1B18]/[0.03] active:bg-[#1F1B18]/[0.06] dark:hover:bg-[#F4EEE6]/[0.05] dark:active:bg-[#F4EEE6]/[0.08] flex items-center justify-between gap-3 text-left transition-colors"
            >
              <span className="text-sm font-medium text-[#2A2420] dark:text-[#EAE2D7] truncate">{item.label}</span>
              <ChevronRight
                size={15}
                className="text-[#8A8075] dark:text-[#8E8275] shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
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
          className="lg:hidden w-full min-h-[44px] rounded-xl px-3 flex items-center justify-between text-xs font-medium text-[#6B6259] hover:text-[#1F1B18] dark:text-[#A89C8E] dark:hover:text-[#F4EEE6] transition-colors"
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
});

VoiceHub.displayName = 'VoiceHub';
