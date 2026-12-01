import { useEffect, useRef, useState, useCallback } from 'react';
import { playWakeChime } from '../lib/soundEffects';
import { haptics } from '../lib/haptics';

interface UseWakeWordOptions {
  enabled: boolean;
  isPaused: boolean;
  onCommand: (commandText: string) => void;
}

interface SpeechRecLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

const WAKE_WORD_REGEX = /\b(?:hey\s+|ok\s+|okay\s+|hello\s+)?(?:jarvis|jarvish|jarvas|jarves)\b[,:\s-]*(.*)/i;

function getSpeechRecognitionCtor(): (new () => SpeechRecLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecLike;
    webkitSpeechRecognition?: new () => SpeechRecLike;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function useWakeWord({ enabled, isPaused, onCommand }: UseWakeWordOptions) {
  const [isSupported] = useState(() => Boolean(getSpeechRecognitionCtor()));
  const [isArmed, setIsArmed] = useState(false);
  const [isWakeActivated, setIsWakeActivated] = useState(false);
  const [heardCommandPreview, setHeardCommandPreview] = useState('');
  const [permissionDenied, setPermissionDenied] = useState(false);

  const recRef = useRef<SpeechRecLike | null>(null);
  const onCommandRef = useRef(onCommand);
  const enabledRef = useRef(enabled);
  const pausedRef = useRef(isPaused);
  const awaitingFollowUpRef = useRef(false);
  const followUpTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const restartTimerRef = useRef<number | null>(null);
  const backoffRef = useRef(350);

  useEffect(() => {
    onCommandRef.current = onCommand;
  }, [onCommand]);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  const clearTimers = useCallback(() => {
    if (followUpTimerRef.current !== null) {
      window.clearTimeout(followUpTimerRef.current);
      followUpTimerRef.current = null;
    }
    if (pulseTimerRef.current !== null) {
      window.clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = null;
    }
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  }, []);

  const stopEngine = useCallback(() => {
    clearTimers();
    awaitingFollowUpRef.current = false;
    setIsArmed(false);
    setIsWakeActivated(false);
    setHeardCommandPreview('');
    if (recRef.current) {
      try {
        recRef.current.onstart = null;
        recRef.current.onresult = null;
        recRef.current.onerror = null;
        recRef.current.onend = null;
        recRef.current.abort();
      } catch {
        // ignore abort errors
      }
      recRef.current = null;
    }
  }, [clearTimers]);

  const triggerCommandDispatch = useCallback((command: string) => {
    const clean = command.trim();
    if (!clean) return;
    awaitingFollowUpRef.current = false;
    if (followUpTimerRef.current !== null) {
      window.clearTimeout(followUpTimerRef.current);
      followUpTimerRef.current = null;
    }
    setHeardCommandPreview('');
    setIsWakeActivated(true);
    if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = window.setTimeout(() => {
      setIsWakeActivated(false);
    }, 1800);

    onCommandRef.current(clean);
  }, []);

  useEffect(() => {
    if (!enabled || isPaused || !isSupported) {
      stopEngine();
      return;
    }

    let cancelled = false;

    const startListening = () => {
      if (cancelled || !enabledRef.current || pausedRef.current) return;
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) return;

      try {
        const rec = new Ctor();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = 'en-IN';
        recRef.current = rec;

        rec.onstart = () => {
          if (cancelled) return;
          backoffRef.current = 350;
          setPermissionDenied(false);
          setIsArmed(true);
        };

        rec.onresult = (event: any) => {
          if (cancelled || pausedRef.current) return;

          let latestFinal = '';
          let latestInterim = '';

          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const res = event.results[i];
            const transcript = String(res[0]?.transcript || '').trim();
            if (!transcript) continue;
            if (res.isFinal) {
              latestFinal += (latestFinal ? ' ' : '') + transcript;
            } else {
              latestInterim += (latestInterim ? ' ' : '') + transcript;
            }
          }

          // Case 1: Already wake-activated and awaiting the user's command phrase
          if (awaitingFollowUpRef.current) {
            if (latestInterim) {
              setHeardCommandPreview(latestInterim);
            }
            if (latestFinal) {
              // Strip repeated wake word if the user said "Jarvis ..." again
              const stripped = latestFinal.replace(WAKE_WORD_REGEX, '$1').trim() || latestFinal;
              triggerCommandDispatch(stripped);
            }
            return;
          }

          // Case 2: Scan final or interim speech for "Jarvis" / "Hey Jarvis"
          const candidate = latestFinal || latestInterim;
          if (!candidate) return;

          const match = candidate.match(WAKE_WORD_REGEX);
          if (!match) return;

          const trailingCommand = (match[1] || '').trim();

          if (latestFinal) {
            playWakeChime();
            haptics.medium();

            if (trailingCommand.length >= 2) {
              triggerCommandDispatch(trailingCommand);
            } else {
              awaitingFollowUpRef.current = true;
              setIsWakeActivated(true);
              setHeardCommandPreview('Listening for your command...');
              if (followUpTimerRef.current !== null) {
                window.clearTimeout(followUpTimerRef.current);
              }
              followUpTimerRef.current = window.setTimeout(() => {
                awaitingFollowUpRef.current = false;
                setIsWakeActivated(false);
                setHeardCommandPreview('');
              }, 6500);
            }
          } else if (!awaitingFollowUpRef.current) {
            // Instant visual glow as soon as "Jarvis" is heard mid-sentence
            setIsWakeActivated(true);
            if (trailingCommand) {
              setHeardCommandPreview(trailingCommand);
            }
          }
        };

        rec.onerror = (event: any) => {
          if (cancelled) return;
          const code = String(event?.error || '');
          if (code === 'not-allowed' || code === 'service-not-allowed') {
            setPermissionDenied(true);
            setIsArmed(false);
            cancelled = true;
            return;
          }
          if (code === 'aborted') return;
          backoffRef.current = Math.min(4000, backoffRef.current * 1.6);
        };

        rec.onend = () => {
          setIsArmed(false);
          if (!awaitingFollowUpRef.current) {
            setIsWakeActivated(false);
            setHeardCommandPreview('');
          }
          if (cancelled || !enabledRef.current || pausedRef.current) return;
          restartTimerRef.current = window.setTimeout(() => {
            startListening();
          }, backoffRef.current);
        };

        rec.start();
      } catch {
        setIsArmed(false);
      }
    };

    startListening();

    return () => {
      cancelled = true;
      stopEngine();
    };
  }, [enabled, isPaused, isSupported, stopEngine, triggerCommandDispatch]);

  return {
    isSupported,
    isArmed,
    isWakeActivated,
    heardCommandPreview,
    permissionDenied,
    suspendImmediately: stopEngine,
  };
}
