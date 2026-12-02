import { useEffect, useRef, useState, useCallback } from 'react';

interface UseSpeechDictationOptions {
  onInterim?: (text: string) => void;
  onFinal: (text: string) => void;
  onError?: (message: string) => void;
}

const SILENCE_COMMIT_MS = 1350;

function getSpeechRecognitionConstructor(): (new () => any) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => any;
    webkitSpeechRecognition?: new () => any;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function useSpeechDictation({ onInterim, onFinal, onError }: UseSpeechDictationOptions) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);

  const recognitionRef = useRef<any>(null);
  const isListeningRef = useRef(false);
  const latestInterimRef = useRef('');
  const accumulatedFinalRef = useRef('');
  const hasDispatchedRef = useRef(false);
  const silenceTimerRef = useRef<number | null>(null);

  const onInterimRef = useRef(onInterim);
  const onFinalRef = useRef(onFinal);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onInterimRef.current = onInterim;
    onFinalRef.current = onFinal;
    onErrorRef.current = onError;
  }, [onInterim, onFinal, onError]);

  useEffect(() => {
    setIsSupported(Boolean(getSpeechRecognitionConstructor()));
  }, []);

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const commitPendingTranscript = useCallback(() => {
    clearSilenceTimer();
    if (hasDispatchedRef.current) return;

    const combined = `${accumulatedFinalRef.current} ${latestInterimRef.current}`
      .replace(/\s+/g, ' ')
      .trim();

    if (combined) {
      hasDispatchedRef.current = true;
      latestInterimRef.current = '';
      accumulatedFinalRef.current = '';
      onFinalRef.current(combined);
    }
  }, [clearSilenceTimer]);

  const stop = useCallback(() => {
    clearSilenceTimer();
    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    }
    commitPendingTranscript();
    isListeningRef.current = false;
    setIsListening(false);
  }, [clearSilenceTimer, commitPendingTranscript]);

  const start = useCallback(() => {
    const SpeechRec = getSpeechRecognitionConstructor();
    if (!SpeechRec) {
      onErrorRef.current?.('Speech recognition is not supported in this browser.');
      return;
    }

    // Cleanly tear down any previous instance before creating a fresh session
    clearSilenceTimer();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onstart = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.abort?.();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }

    latestInterimRef.current = '';
    accumulatedFinalRef.current = '';
    hasDispatchedRef.current = false;

    const recognition = new SpeechRec();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = navigator.language?.startsWith('hi') ? 'hi-IN' : 'en-IN';
    recognitionRef.current = recognition;

    recognition.onstart = () => {
      isListeningRef.current = true;
      setIsListening(true);
    };

    recognition.onresult = (event: any) => {
      let interim = '';
      let finalChunk = '';

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcript = (event.results[i]?.[0]?.transcript || '').trim();
        if (!transcript) continue;
        if (event.results[i].isFinal) {
          finalChunk += (finalChunk ? ' ' : '') + transcript;
        } else {
          interim += (interim ? ' ' : '') + transcript;
        }
      }

      if (finalChunk) {
        accumulatedFinalRef.current = `${accumulatedFinalRef.current} ${finalChunk}`
          .replace(/\s+/g, ' ')
          .trim();
        latestInterimRef.current = '';
      }

      if (interim) {
        latestInterimRef.current = interim;
      }

      const livePreview = `${accumulatedFinalRef.current} ${latestInterimRef.current}`
        .replace(/\s+/g, ' ')
        .trim();

      if (livePreview) {
        onInterimRef.current?.(livePreview);
      }

      // If final result arrived on single-utterance mode, commit immediately
      if (finalChunk && !interim) {
        commitPendingTranscript();
        try {
          recognition.stop();
        } catch {
          // ignore
        }
        return;
      }

      // Auto-commit after 1.35s of silence if mobile WebView/Chrome holds interim results without firing isFinal
      clearSilenceTimer();
      if (livePreview) {
        silenceTimerRef.current = window.setTimeout(() => {
          silenceTimerRef.current = null;
          commitPendingTranscript();
          try {
            recognition.stop();
          } catch {
            // ignore
          }
        }, SILENCE_COMMIT_MS);
      }
    };

    recognition.onerror = (event: { error?: string }) => {
      clearSilenceTimer();
      isListeningRef.current = false;
      setIsListening(false);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        onErrorRef.current?.(
          'Microphone permission denied. Please allow mic access in your browser or Android settings.'
        );
      } else if (event.error === 'no-speech') {
        commitPendingTranscript();
      } else if (event.error && event.error !== 'aborted') {
        commitPendingTranscript();
        if (!hasDispatchedRef.current) {
          onErrorRef.current?.(`Voice input error: ${event.error}`);
        }
      }
    };

    recognition.onend = () => {
      clearSilenceTimer();
      isListeningRef.current = false;
      setIsListening(false);
      // Critical fix for mobile Chrome / Android WebView:
      // If recognition ended while interim speech was captured, commit it rather than dropping it!
      commitPendingTranscript();
    };

    try {
      recognition.start();
    } catch {
      isListeningRef.current = false;
      setIsListening(false);
    }
  }, [clearSilenceTimer, commitPendingTranscript]);

  useEffect(() => {
    return () => {
      clearSilenceTimer();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          recognitionRef.current.abort?.();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
      }
    };
  }, [clearSilenceTimer]);

  const toggle = useCallback(() => {
    if (isListeningRef.current) stop();
    else start();
  }, [start, stop]);

  return { isListening, isSupported, start, stop, toggle };
}
