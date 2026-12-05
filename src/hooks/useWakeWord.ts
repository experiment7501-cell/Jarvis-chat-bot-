import { useEffect, useRef, useState, useCallback } from 'react';
import { playWakeAcknowledgementTone } from '../lib/soundEffects';
import { haptics } from '../lib/haptics';
import { isNativeApp } from '../lib/apiConfig';
import {
  setNativeHandsFreeBackgroundService,
  subscribeNativeBackgroundCommands,
} from '../lib/automationBridge';
import {
  getSpeechRecognitionLocale,
  selectBestSpeechTranscript,
  shouldAcceptBackgroundUtterance,
  WAKE_PHRASE_MULTILINGUAL_RE,
} from '../lib/speechConfidence';
import {
  getLockedAssistantLanguage,
  subscribeAssistantLanguage,
} from '../lib/assistantPersonality';
import { transliterateIndicTranscriptToRoman } from '../lib/indicToRomanScript';
import type { SpeechDictationMeta } from './useSpeechDictation';

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence?: number;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionResultList {
  length: number;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives?: number;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getRecognitionConstructor(): SpeechRecognitionConstructor | undefined {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition;
}

// Match Roman, Devanagari, and Bengali wake phrases
const WAKE_REGEX = WAKE_PHRASE_MULTILINGUAL_RE;

// Phrases that explicitly end the multi-turn follow-up conversation window and return to standby
const SLEEP_PHRASE_REGEX =
  /^(?:stop\s+listening|go\s+to\s+sleep|sleep\s+now|thank\s+you(?:\s+jarvis)?|thanks(?:\s+jarvis)?|shukriya(?:\s+jarvis)?|dhanyawad(?:\s+jarvis)?|bas(?:\s+jarvis)?|bye(?:\s+jarvis)?|band\s+karo|ruk\s+jao)[\s.!?,]*$/i;

// Duration of active Gemini-style follow-up window after wake word or after JARVIS finishes speaking
const FOLLOW_UP_WINDOW_MS = 9000;
// Silence commit delay when browser emits interim speech but delays isFinal on mobile WebViews
const INTERIM_SILENCE_COMMIT_MS = 1250;

export interface UseWakeWordOptions {
  enabled: boolean;
  keepAwake?: boolean;
  isPaused: boolean;
  onCommand: (commandText: string, meta?: SpeechDictationMeta) => void;
  onWakeOnly?: () => void;
}

export function useWakeWord({
  enabled,
  keepAwake = true,
  isPaused,
  onCommand,
  onWakeOnly,
}: UseWakeWordOptions) {
  const [isSupported, setIsSupported] = useState(() =>
    typeof window !== 'undefined' ? Boolean(getRecognitionConstructor()) : false
  );
  const [isArmed, setIsArmed] = useState(false);
  const [isWakeActivated, setIsWakeActivated] = useState(false);
  const [isFollowUpMode, setIsFollowUpMode] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [heardCommandPreview, setHeardCommandPreview] = useState('');
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [assistantLang, setAssistantLang] = useState(() => getLockedAssistantLanguage());

  useEffect(() => {
    return subscribeAssistantLanguage((nextLang) => {
      setAssistantLang(nextLang);
    });
  }, []);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const isRunningRef = useRef(false);
  const restartTimerRef = useRef<number | null>(null);
  const followUpTimerRef = useRef<number | null>(null);
  const interimCommitTimerRef = useRef<number | null>(null);
  const awaitingFollowUpRef = useRef(false);
  // Tracks whether the current turn was initiated via Hands-Free so we auto-open a follow-up window after TTS finishes
  const activeConversationSessionRef = useRef(false);
  const wasPausedRef = useRef(isPaused);
  const lastDispatchedRef = useRef<{ text: string; time: number }>({ text: '', time: 0 });
  const latestInterimCommandRef = useRef<string>('');
  const latestInterimMetaRef = useRef<SpeechDictationMeta | undefined>(undefined);
  const hasStartedOnceRef = useRef(false);
  const backgroundSuspendedRef = useRef(false);
  const wakeLockRef = useRef<{
    released?: boolean;
    release: () => Promise<void>;
    addEventListener?: (type: string, listener: () => void) => void;
  } | null>(null);
  const keepAliveAudioCtxRef = useRef<AudioContext | null>(null);
  const keepAliveOscRef = useRef<OscillatorNode | null>(null);

  const enabledRef = useRef(enabled);
  const isPausedRef = useRef(isPaused);
  const onCommandRef = useRef(onCommand);
  const onWakeOnlyRef = useRef(onWakeOnly);

  useEffect(() => {
    enabledRef.current = enabled;
    if (!enabled) {
      setPermissionDenied(false);
      activeConversationSessionRef.current = false;
      setIsFollowUpMode(false);
    }
  }, [enabled]);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    onCommandRef.current = onCommand;
    onWakeOnlyRef.current = onWakeOnly;
  }, [onCommand, onWakeOnly]);

  useEffect(() => {
    setIsSupported(Boolean(getRecognitionConstructor()));
  }, []);

  const clearTimers = useCallback(() => {
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (followUpTimerRef.current !== null) {
      window.clearTimeout(followUpTimerRef.current);
      followUpTimerRef.current = null;
    }
    if (interimCommitTimerRef.current !== null) {
      window.clearTimeout(interimCommitTimerRef.current);
      interimCommitTimerRef.current = null;
    }
  }, []);

  const armFollowUpTimeout = useCallback((durationMs = FOLLOW_UP_WINDOW_MS) => {
    if (followUpTimerRef.current !== null) {
      window.clearTimeout(followUpTimerRef.current);
    }
    followUpTimerRef.current = window.setTimeout(() => {
      awaitingFollowUpRef.current = false;
      activeConversationSessionRef.current = false;
      latestInterimCommandRef.current = '';
      setIsWakeActivated(false);
      setIsFollowUpMode(false);
      setHeardCommandPreview('');
    }, durationMs);
  }, []);

  const triggerCommandDispatch = useCallback(
    (rawCommand: string, meta?: SpeechDictationMeta) => {
      const cleaned = rawCommand.replace(/^[,\s.:;!?-]+/, '').trim();
      if (!cleaned) return;

      if (interimCommitTimerRef.current !== null) {
        window.clearTimeout(interimCommitTimerRef.current);
        interimCommitTimerRef.current = null;
      }
      latestInterimCommandRef.current = '';
      latestInterimMetaRef.current = undefined;

      // Check if user asked JARVIS to stop listening / thank you / go to sleep
      if (SLEEP_PHRASE_REGEX.test(cleaned)) {
        awaitingFollowUpRef.current = false;
        activeConversationSessionRef.current = false;
        if (followUpTimerRef.current !== null) {
          window.clearTimeout(followUpTimerRef.current);
          followUpTimerRef.current = null;
        }
        setIsWakeActivated(false);
        setIsFollowUpMode(false);
        setHeardCommandPreview('');
        haptics.light();
        return;
      }

      const now = Date.now();
      if (
        lastDispatchedRef.current.text.toLowerCase() === cleaned.toLowerCase() &&
        now - lastDispatchedRef.current.time < 2400
      ) {
        return;
      }

      lastDispatchedRef.current = { text: cleaned, time: now };
      awaitingFollowUpRef.current = false;
      // Keep activeConversationSessionRef = true so when JARVIS finishes speaking its reply,
      // Hands-Free automatically re-opens the microphone for the user's follow-up turn!
      activeConversationSessionRef.current = true;

      if (followUpTimerRef.current !== null) {
        window.clearTimeout(followUpTimerRef.current);
        followUpTimerRef.current = null;
      }

      setHeardCommandPreview(cleaned);
      haptics.success();

      // Release Wake-Word recognition immediately before dispatching so TTS/processing doesn't collide
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }

      window.setTimeout(() => {
        setIsWakeActivated(false);
        setIsFollowUpMode(false);
        setHeardCommandPreview('');
      }, 420);

      onCommandRef.current(cleaned, meta);
    },
    []
  );

  const scheduleInterimSilenceCommit = useCallback(
    (candidateText: string, meta?: SpeechDictationMeta) => {
      const cleaned = candidateText.replace(/^[,\s.:;!?-]+/, '').trim();
      if (!cleaned) return;
      latestInterimCommandRef.current = cleaned;
      latestInterimMetaRef.current = meta;

      // Refresh follow-up window while user is actively speaking
      if (awaitingFollowUpRef.current) {
        armFollowUpTimeout(FOLLOW_UP_WINDOW_MS);
      }

      if (interimCommitTimerRef.current !== null) {
        window.clearTimeout(interimCommitTimerRef.current);
      }
      interimCommitTimerRef.current = window.setTimeout(() => {
        interimCommitTimerRef.current = null;
        const pending = latestInterimCommandRef.current.trim();
        const pendingMeta = latestInterimMetaRef.current;
        if (pending && !isPausedRef.current && enabledRef.current) {
          triggerCommandDispatch(pending, pendingMeta);
        }
      }, INTERIM_SILENCE_COMMIT_MS);
    },
    [armFollowUpTimeout, triggerCommandDispatch]
  );

  const activateImmediateListen = useCallback(() => {
    awaitingFollowUpRef.current = true;
    activeConversationSessionRef.current = true;
    latestInterimCommandRef.current = '';
    setIsWakeActivated(true);
    setIsFollowUpMode(true);
    setHeardCommandPreview('');
    playWakeAcknowledgementTone();
    haptics.medium();
    onWakeOnlyRef.current?.();
    armFollowUpTimeout(12000);

    if (recognitionRef.current && !isRunningRef.current && !isPausedRef.current) {
      try {
        recognitionRef.current.start();
      } catch {
        // ignore InvalidStateError if already started
      }
    }
  }, [armFollowUpTimeout]);

  // Background Keep-Alive: Screen Wake Lock + silent Web Audio session + MediaSession + Android Foreground Service
  const shouldKeepAlive = enabled || keepAwake;
  useEffect(() => {
    if (!shouldKeepAlive) {
      void setNativeHandsFreeBackgroundService(false);
      setWakeLockActive(false);
      if (wakeLockRef.current) {
        void wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
      if (keepAliveOscRef.current) {
        try {
          keepAliveOscRef.current.stop();
          keepAliveOscRef.current.disconnect();
        } catch {
          // ignore
        }
        keepAliveOscRef.current = null;
      }
      if (keepAliveAudioCtxRef.current) {
        void keepAliveAudioCtxRef.current.close().catch(() => {});
        keepAliveAudioCtxRef.current = null;
      }
      return;
    }

    // 1. Start Native Android Foreground Service (if running inside Capacitor APK)
    // When app is visible, WebView owns the mic (nativeListen=false). When app switches to background,
    // we hand off the mic to native JarvisVoiceService (nativeListen=true) so it keeps hearing "Hey Jarvis"!
    if (enabled) {
      const isHiddenNow =
        typeof document !== 'undefined' && document.visibilityState === 'hidden';
      void setNativeHandsFreeBackgroundService(
        true,
        isFollowUpMode
          ? 'All-Time Voice active — speak anytime'
          : 'All-Time Listening active — no wake word needed',
        isNativeApp() && isHiddenNow,
        true,
        getSpeechRecognitionLocale()
      );
    }

    // 2. Acquire Screen Wake Lock on supported mobile/desktop browsers
    const requestWakeLock = async () => {
      try {
        const nav = navigator as unknown as {
          wakeLock?: {
            request: (type: 'screen') => Promise<{
              released?: boolean;
              release: () => Promise<void>;
              addEventListener?: (type: string, listener: () => void) => void;
            }>;
          };
        };
        if (!nav.wakeLock || document.visibilityState !== 'visible') return;
        if (wakeLockRef.current && !wakeLockRef.current.released) {
          setWakeLockActive(true);
          return;
        }
        const sentinel = await nav.wakeLock.request('screen');
        wakeLockRef.current = sentinel;
        setWakeLockActive(true);
        sentinel.addEventListener?.('release', () => {
          if (wakeLockRef.current === sentinel) {
            wakeLockRef.current = null;
            setWakeLockActive(false);
          }
        });
      } catch {
        // Ignore wakeLock permission errors on unsupported browsers
        setWakeLockActive(false);
      }
    };
    void requestWakeLock();

    // 3. Silent Web Audio oscillator + MediaSession handler so Android treats Jarvis as an active media/voice session
    const ensureAudioAndMediaSession = () => {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx && !keepAliveAudioCtxRef.current) {
          const ctx = new AudioCtx();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = 1; // 1 Hz sub-audible keep-alive pulse
          gain.gain.value = 0.00005;
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          keepAliveAudioCtxRef.current = ctx;
          keepAliveOscRef.current = osc;
        }
        if (keepAliveAudioCtxRef.current?.state === 'suspended') {
          void keepAliveAudioCtxRef.current.resume().catch(() => {});
        }
        if ('mediaSession' in navigator && navigator.mediaSession) {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: 'JARVIS Voice Assistant',
            artist: isFollowUpMode
              ? 'Listening for command · Speak Now'
              : enabled
                ? 'All-Time Listening Active · No Wake Word'
                : 'Keep-Awake Active · Ready',
            album: 'JARVIS AI Assistant',
          });
          navigator.mediaSession.playbackState = 'playing';
          try {
            navigator.mediaSession.setActionHandler('play', () => {
              if (keepAliveAudioCtxRef.current?.state === 'suspended') {
                void keepAliveAudioCtxRef.current.resume().catch(() => {});
              }
              activateImmediateListen();
            });
            navigator.mediaSession.setActionHandler('pause', () => {
              // Keep session alive even if system sends pause
              if (keepAliveAudioCtxRef.current?.state === 'suspended') {
                void keepAliveAudioCtxRef.current.resume().catch(() => {});
              }
            });
          } catch {
            // Ignore unsupported mediaSession action handlers
          }
        }
      } catch {
        // Ignore Web Audio restrictions until user gesture
      }
    };
    ensureAudioAndMediaSession();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        backgroundSuspendedRef.current = false;
        void requestWakeLock();
        ensureAudioAndMediaSession();
        if (enabled && isNativeApp()) {
          void setNativeHandsFreeBackgroundService(
            true,
            'All-Time Voice ready — speak anytime',
            false,
            true,
            getSpeechRecognitionLocale()
          );
        }
      } else if (document.visibilityState === 'hidden') {
        backgroundSuspendedRef.current = true;
        if (enabled && isNativeApp()) {
          // Stop WebView SpeechRecognition cleanly so native JarvisVoiceService gets exclusive mic access
          try {
            recognitionRef.current?.stop();
          } catch {
            // ignore
          }
          isRunningRef.current = false;
          void setNativeHandsFreeBackgroundService(
            true,
            'All-Time Listening active — no wake word needed',
            true,
            true,
            getSpeechRecognitionLocale()
          );
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);
    window.addEventListener('pageshow', handleVisibilityOrFocus);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      window.removeEventListener('pageshow', handleVisibilityOrFocus);
    };
  }, [shouldKeepAlive, enabled, isFollowUpMode, activateImmediateListen, assistantLang]);

  // Subscribe to native Android background SpeechRecognizer commands (when running inside APK)
  useEffect(() => {
    if (!enabled || !isNativeApp()) return;
    return subscribeNativeBackgroundCommands((commandText, meta) => {
      if (!enabledRef.current) return;
      if (
        !shouldAcceptBackgroundUtterance(commandText, {
          mediaActive: meta?.mediaActive,
          confidence: meta?.confidence,
          hasExplicitConfidence: meta?.hasExplicitConfidence,
          isLowConfidence: meta?.isLowConfidence,
          rawTranscript: meta?.rawTranscript,
        })
      ) {
        return;
      }
      triggerCommandDispatch(transliterateIndicTranscriptToRoman(commandText), meta);
    });
  }, [enabled, triggerCommandDispatch]);

  // Gemini-Style Multi-Turn Follow-Up Window:
  // When JARVIS finishes processing & speaking its reply (`isPaused` transitions true -> false)
  // after a Hands-Free turn (`activeConversationSessionRef.current === true`), automatically open
  // the microphone in follow-up mode so the user doesn't have to say "Hey Jarvis" again!
  useEffect(() => {
    const previouslyPaused = wasPausedRef.current;
    wasPausedRef.current = isPaused;

    if (previouslyPaused && !isPaused && enabled && activeConversationSessionRef.current) {
      awaitingFollowUpRef.current = true;
      latestInterimCommandRef.current = '';
      setIsWakeActivated(true);
      setIsFollowUpMode(true);
      setHeardCommandPreview('');
      playWakeAcknowledgementTone();
      armFollowUpTimeout(FOLLOW_UP_WINDOW_MS);
    }
  }, [isPaused, enabled, armFollowUpTimeout]);

  useEffect(() => {
    const Ctor = getRecognitionConstructor();
    if (!Ctor) return;

    if (!enabled || isPaused || permissionDenied) {
      clearTimers();
      if (!enabled) {
        awaitingFollowUpRef.current = false;
        activeConversationSessionRef.current = false;
        setIsWakeActivated(false);
        setIsFollowUpMode(false);
        setHeardCommandPreview('');
      }
      setIsArmed(false);
      if (recognitionRef.current && isRunningRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      return;
    }

    let unmounted = false;
    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 5;
    recognition.lang = getSpeechRecognitionLocale();
    recognitionRef.current = recognition;

    const safeStart = () => {
      if (
        unmounted ||
        !enabledRef.current ||
        isPausedRef.current ||
        isRunningRef.current
      ) {
        return;
      }
      // On Native APK, when app is in background, native JarvisVoiceService owns the microphone
      if (isNativeApp() && document.visibilityState === 'hidden') {
        return;
      }
      try {
        recognition.start();
      } catch {
        // Ignore InvalidStateError if already started
      }
    };

    recognition.onstart = () => {
      isRunningRef.current = true;
      hasStartedOnceRef.current = true;
      backgroundSuspendedRef.current = false;
      if (!unmounted) {
        setIsArmed(true);
        setPermissionDenied(false);
      }
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      if (!enabledRef.current || isPausedRef.current) return;

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const selection = selectBestSpeechTranscript(result, {
          wakeRegex: WAKE_REGEX,
          maxCandidates: 5,
        });
        const transcript = selection.transcript;
        if (!transcript) continue;

        const speechMeta: SpeechDictationMeta = {
          confidence: selection.confidence,
          hasExplicitConfidence: selection.hasExplicitConfidence,
          isLowConfidence: selection.isLowConfidence,
        };

        // Case 1: Already in active wake / Gemini-style multi-turn follow-up window
        if (awaitingFollowUpRef.current) {
          if (result.isFinal && selection.isLikelyNoisePhantom) {
            continue;
          }

          // Strip optional redundant "hey jarvis" if the user still said it during follow-up
          const matchInFollowUp = transcript.match(WAKE_REGEX);
          const effectiveFollowUp =
            matchInFollowUp && matchInFollowUp[1]?.trim()
              ? matchInFollowUp[1].trim()
              : matchInFollowUp
                ? ''
                : transcript;

          if (!effectiveFollowUp) {
            armFollowUpTimeout(FOLLOW_UP_WINDOW_MS);
            continue;
          }

          const romanFollowUp = transliterateIndicTranscriptToRoman(effectiveFollowUp);
          setHeardCommandPreview(romanFollowUp);
          if (result.isFinal) {
            triggerCommandDispatch(romanFollowUp, speechMeta);
            return;
          } else {
            scheduleInterimSilenceCommit(romanFollowUp, speechMeta);
          }
          continue;
        }

        // Case 2: All-Time Listening (no wake word required — strip optional "Hey Jarvis" prefix if spoken)
        const match = transcript.match(WAKE_REGEX);
        if (match) {
          const trailingCommand = (match[1] || '').trim();

          if (!awaitingFollowUpRef.current) {
            playWakeAcknowledgementTone();
            haptics.medium();
            setIsWakeActivated(true);
            setIsFollowUpMode(false);
            onWakeOnlyRef.current?.();
          }

          if (trailingCommand.length >= 2) {
            const romanTrailing = transliterateIndicTranscriptToRoman(trailingCommand);
            setHeardCommandPreview(romanTrailing);
            if (result.isFinal) {
              triggerCommandDispatch(romanTrailing, speechMeta);
              return;
            } else {
              awaitingFollowUpRef.current = true;
              scheduleInterimSilenceCommit(romanTrailing, speechMeta);
            }
          } else {
            // User said just "Hey Jarvis" or "Jarvis" — open follow-up window
            awaitingFollowUpRef.current = true;
            activeConversationSessionRef.current = true;
            setHeardCommandPreview('');
            armFollowUpTimeout(FOLLOW_UP_WINDOW_MS);
          }
          continue;
        }

        // Direct all-time command detection without wake word (filtered against ambient chatter/media lyrics)
        if (result.isFinal && selection.isLikelyNoisePhantom) {
          continue;
        }
        const acceptsAllTime = shouldAcceptBackgroundUtterance(transcript, {
          confidence: selection.confidence,
          hasExplicitConfidence: selection.hasExplicitConfidence,
          isLowConfidence: selection.isLowConfidence,
          withinRecentInteraction: activeConversationSessionRef.current,
          rawTranscript: transcript,
        });
        if (!acceptsAllTime) {
          continue;
        }

        const romanCommand = transliterateIndicTranscriptToRoman(transcript);
        setIsWakeActivated(true);
        setHeardCommandPreview(romanCommand);
        if (result.isFinal) {
          triggerCommandDispatch(romanCommand, speechMeta);
          return;
        } else {
          awaitingFollowUpRef.current = true;
          scheduleInterimSilenceCommit(romanCommand, speechMeta);
        }
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      const isHidden = document.visibilityState === 'hidden';
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        isRunningRef.current = false;
        setIsArmed(false);
        // Critical fix for Android Chrome PWA: switching to another app causes Chrome to fire
        // 'not-allowed' or 'service-not-allowed' while hidden. Never lock out hands-free permanently
        // when hidden or after mic permission was already granted — auto-recover on return!
        if (isHidden || (event.error === 'service-not-allowed' && hasStartedOnceRef.current)) {
          backgroundSuspendedRef.current = true;
        } else {
          setPermissionDenied(true);
        }
      } else if (event.error === 'aborted' || event.error === 'audio-capture') {
        isRunningRef.current = false;
        if (isHidden) {
          backgroundSuspendedRef.current = true;
          setIsArmed(false);
        }
      }
    };

    recognition.onend = () => {
      isRunningRef.current = false;
      if (unmounted || !enabledRef.current || isPausedRef.current) {
        setIsArmed(false);
        return;
      }

      // If there was a pending interim command when mobile SpeechRecognition ended, commit it immediately!
      const pendingInterim = latestInterimCommandRef.current.trim();
      const pendingMeta = latestInterimMetaRef.current;
      if (pendingInterim && awaitingFollowUpRef.current) {
        triggerCommandDispatch(pendingInterim, pendingMeta);
        return;
      }

      // If the tab/app is currently backgrounded, wait for visibilitychange/focus instead of hot-looping
      if (document.visibilityState === 'hidden') {
        backgroundSuspendedRef.current = true;
        setIsArmed(false);
        return;
      }

      // Automatically re-arm continuous wake-word listening with minimal gap
      if (restartTimerRef.current !== null) {
        window.clearTimeout(restartTimerRef.current);
      }
      restartTimerRef.current = window.setTimeout(() => {
        safeStart();
      }, 160);
    };

    safeStart();

    // Watchdog + Visibility Recovery: Ensure SpeechRecognition recovers smoothly on app return
    const watchdogInterval = window.setInterval(() => {
      if (
        !unmounted &&
        enabledRef.current &&
        !isPausedRef.current &&
        !isRunningRef.current &&
        document.visibilityState === 'visible'
      ) {
        safeStart();
      }
    }, 2600);

    const handleResumeCheck = () => {
      if (document.visibilityState !== 'visible') return;
      backgroundSuspendedRef.current = false;
      if (
        !unmounted &&
        enabledRef.current &&
        !isPausedRef.current &&
        !isRunningRef.current
      ) {
        // Brief delay on Android return so OS releases previous app's audio focus cleanly
        if (restartTimerRef.current !== null) {
          window.clearTimeout(restartTimerRef.current);
        }
        restartTimerRef.current = window.setTimeout(() => {
          safeStart();
        }, 280);
      }
    };

    document.addEventListener('visibilitychange', handleResumeCheck);
    window.addEventListener('focus', handleResumeCheck);
    window.addEventListener('pageshow', handleResumeCheck);

    return () => {
      unmounted = true;
      window.clearInterval(watchdogInterval);
      document.removeEventListener('visibilitychange', handleResumeCheck);
      window.removeEventListener('focus', handleResumeCheck);
      window.removeEventListener('pageshow', handleResumeCheck);
      clearTimers();
      try {
        recognition.onend = null;
        recognition.stop();
      } catch {
        // ignore
      }
      isRunningRef.current = false;
    };
  }, [
    enabled,
    isPaused,
    permissionDenied,
    assistantLang,
    clearTimers,
    triggerCommandDispatch,
    armFollowUpTimeout,
    scheduleInterimSilenceCommit,
  ]);

  const suspendImmediately = useCallback(() => {
    clearTimers();
    awaitingFollowUpRef.current = false;
    activeConversationSessionRef.current = false;
    latestInterimCommandRef.current = '';
    setIsWakeActivated(false);
    setIsFollowUpMode(false);
    setHeardCommandPreview('');
    if (recognitionRef.current && isRunningRef.current) {
      isRunningRef.current = false;
      try {
        if (typeof recognitionRef.current.abort === 'function') {
          recognitionRef.current.abort();
        } else {
          recognitionRef.current.stop();
        }
      } catch {
        // ignore
      }
    }
  }, [clearTimers]);

  return {
    isSupported,
    isArmed,
    isWakeActivated,
    isFollowUpMode,
    permissionDenied,
    heardCommandPreview,
    wakeLockActive,
    activateImmediateListen,
    suspendImmediately,
  };
}
