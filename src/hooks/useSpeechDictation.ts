import { useEffect, useRef, useState, useCallback } from 'react';
import { isNativeApp } from '../lib/apiConfig';
import {
  isNativeDictationAvailable,
  setNativeAudioFocusAndCommMode,
  startNativeDictation,
  stopNativeDictation,
  subscribeNativeDictationEvents,
} from '../lib/automationBridge';
import {
  getSpeechRecognitionLocale,
  selectBestSpeechTranscript,
} from '../lib/speechConfidence';
import { transliterateIndicTranscriptToRoman } from '../lib/indicToRomanScript';
import { recordDiagnosticEvent } from '../lib/diagnosticCollector';

export interface SpeechDictationMeta {
  confidence: number;
  hasExplicitConfidence: boolean;
  isLowConfidence: boolean;
}

interface UseSpeechDictationOptions {
  onInterim?: (text: string) => void;
  onFinal: (text: string, meta?: SpeechDictationMeta) => void;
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
  const nativeDictationUnsubRef = useRef<(() => void) | null>(null);
  const usingNativeDictationRef = useRef(false);
  const nativeAvailableRef = useRef(false);
  const isListeningRef = useRef(false);
  const latestInterimRef = useRef('');
  const accumulatedFinalRef = useRef('');
  const lastMetaRef = useRef<SpeechDictationMeta>({
    confidence: 0.78,
    hasExplicitConfidence: false,
    isLowConfidence: false,
  });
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
    const hasWebSpeech = Boolean(getSpeechRecognitionConstructor());
    setIsSupported(hasWebSpeech);
    if (isNativeApp()) {
      void isNativeDictationAvailable().then((available) => {
        nativeAvailableRef.current = available;
        if (available) {
          setIsSupported(true);
        }
      });
    }
  }, []);

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const clearNativeListener = useCallback(() => {
    if (nativeDictationUnsubRef.current) {
      nativeDictationUnsubRef.current();
      nativeDictationUnsubRef.current = null;
    }
  }, []);

  const commitPendingTranscript = useCallback(() => {
    clearSilenceTimer();
    if (hasDispatchedRef.current) return;

    const combined = transliterateIndicTranscriptToRoman(
      `${accumulatedFinalRef.current} ${latestInterimRef.current}`
        .replace(/\s+/g, ' ')
        .trim()
    );

    if (combined) {
      hasDispatchedRef.current = true;
      latestInterimRef.current = '';
      accumulatedFinalRef.current = '';
      onFinalRef.current(combined, { ...lastMetaRef.current });
    }
  }, [clearSilenceTimer]);

  const stop = useCallback(() => {
    clearSilenceTimer();
    if (usingNativeDictationRef.current) {
      void stopNativeDictation();
      clearNativeListener();
      usingNativeDictationRef.current = false;
    }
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
    void setNativeAudioFocusAndCommMode({ active: false });
  }, [clearSilenceTimer, clearNativeListener, commitPendingTranscript]);

  const start = useCallback(() => {
    const SpeechRec = getSpeechRecognitionConstructor();
    const useNative = isNativeApp() && (nativeAvailableRef.current || !SpeechRec);

    if (!SpeechRec && !useNative) {
      onErrorRef.current?.('Speech recognition is not supported in this browser.');
      return;
    }

    clearSilenceTimer();
    clearNativeListener();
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
    lastMetaRef.current = {
      confidence: 0.78,
      hasExplicitConfidence: false,
      isLowConfidence: false,
    };
    hasDispatchedRef.current = false;

    void setNativeAudioFocusAndCommMode({ active: true, commMode: false, duckOnly: true });

    if (useNative) {
      usingNativeDictationRef.current = true;
      isListeningRef.current = true;
      setIsListening(true);

      nativeDictationUnsubRef.current = subscribeNativeDictationEvents((event) => {
        if (event.type === 'ready') {
          isListeningRef.current = true;
          setIsListening(true);
          return;
        }
        if (event.type === 'partial') {
          const selection = selectBestSpeechTranscript(
            event.alternatives && event.alternatives.length > 0
              ? event.alternatives
              : event.transcript
                ? [{ transcript: event.transcript }]
                : []
          );
          const normalized = transliterateIndicTranscriptToRoman(
            selection.transcript || event.transcript || ''
          );
          if (normalized) {
            latestInterimRef.current = normalized;
            lastMetaRef.current = {
              confidence: selection.confidence,
              hasExplicitConfidence: selection.hasExplicitConfidence,
              isLowConfidence: selection.isLowConfidence,
            };
            onInterimRef.current?.(normalized);
          }
          return;
        }
        if (event.type === 'final') {
          const selection = selectBestSpeechTranscript(
            event.alternatives && event.alternatives.length > 0
              ? event.alternatives
              : event.transcript
                ? [{ transcript: event.transcript }]
                : []
          );
          const normalized = transliterateIndicTranscriptToRoman(
            selection.transcript || event.transcript || ''
          );
          if (normalized && !selection.isLikelyNoisePhantom) {
            accumulatedFinalRef.current = normalized;
            latestInterimRef.current = '';
            lastMetaRef.current = {
              confidence: selection.confidence,
              hasExplicitConfidence: selection.hasExplicitConfidence,
              isLowConfidence: selection.isLowConfidence,
            };
          }
          clearNativeListener();
          usingNativeDictationRef.current = false;
          isListeningRef.current = false;
          setIsListening(false);
          void setNativeAudioFocusAndCommMode({ active: false });
          commitPendingTranscript();
          return;
        }
        if (event.type === 'error') {
          clearNativeListener();
          usingNativeDictationRef.current = false;
          isListeningRef.current = false;
          setIsListening(false);
          void setNativeAudioFocusAndCommMode({ active: false });
          const errMsg = event.errorMessage || '';
          if (errMsg === 'not-allowed') {
            recordDiagnosticEvent({
              category: 'audio_mic_error',
              source: 'nativeDictation',
              message: 'Microphone permission denied on Android native dictation.',
            });
            onErrorRef.current?.(
              'Microphone permission denied. Please allow mic access in Android settings.'
            );
          } else if (errMsg === 'no-speech') {
            commitPendingTranscript();
          } else if (errMsg && errMsg !== 'aborted') {
            recordDiagnosticEvent({
              category: 'speech_error',
              source: 'nativeDictation',
              message: `Native speech recognition error: ${errMsg}`,
            });
            commitPendingTranscript();
            if (!hasDispatchedRef.current) {
              onErrorRef.current?.(`Voice input error: ${errMsg}`);
            }
          }
          return;
        }
        if (event.type === 'end') {
          clearNativeListener();
          usingNativeDictationRef.current = false;
          isListeningRef.current = false;
          setIsListening(false);
          void setNativeAudioFocusAndCommMode({ active: false });
          commitPendingTranscript();
        }
      });

      void startNativeDictation(getSpeechRecognitionLocale()).then((res) => {
        if (!res.success) {
          clearNativeListener();
          usingNativeDictationRef.current = false;
          isListeningRef.current = false;
          setIsListening(false);
          void setNativeAudioFocusAndCommMode({ active: false });
          recordDiagnosticEvent({
            category: 'speech_error',
            source: 'startNativeDictation',
            message: res.message || 'Unable to start native speech dictation.',
          });
          // Fallback to Web SpeechRecognition if present
          if (SpeechRec) {
            // Re-run only web branch directly is avoided to prevent loops; surface message if not supported
            onErrorRef.current?.(res.message || 'Unable to start native voice input.');
          } else {
            onErrorRef.current?.(res.message || 'Native speech recognition is unavailable.');
          }
        }
      });
      return;
    }

    usingNativeDictationRef.current = false;
    const recognition = new SpeechRec!();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 5;
    recognition.lang = getSpeechRecognitionLocale();
    recognitionRef.current = recognition;

    recognition.onstart = () => {
      isListeningRef.current = true;
      setIsListening(true);
    };

    recognition.onresult = (event: any) => {
      let interim = '';
      let finalChunk = '';

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const res = event.results[i];
        const selection = selectBestSpeechTranscript(res);
        if (!selection.transcript) continue;
        const normalizedChunk = transliterateIndicTranscriptToRoman(selection.transcript);
        if (!normalizedChunk) continue;

        if (res.isFinal) {
          if (selection.isLikelyNoisePhantom) {
            continue;
          }
          finalChunk += (finalChunk ? ' ' : '') + normalizedChunk;
          lastMetaRef.current = {
            confidence: selection.confidence,
            hasExplicitConfidence: selection.hasExplicitConfidence,
            isLowConfidence: selection.isLowConfidence,
          };
        } else {
          interim += (interim ? ' ' : '') + normalizedChunk;
          if (!finalChunk) {
            lastMetaRef.current = {
              confidence: selection.confidence,
              hasExplicitConfidence: selection.hasExplicitConfidence,
              isLowConfidence: selection.isLowConfidence,
            };
          }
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

      const livePreview = transliterateIndicTranscriptToRoman(
        `${accumulatedFinalRef.current} ${latestInterimRef.current}`
          .replace(/\s+/g, ' ')
          .trim()
      );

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
      void setNativeAudioFocusAndCommMode({ active: false });
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        recordDiagnosticEvent({
          category: 'audio_mic_error',
          source: 'SpeechRecognition',
          message: `Microphone/speech permission denied (${event.error}).`,
        });
        onErrorRef.current?.(
          'Microphone permission denied. Please allow mic access in your browser or Android settings.'
        );
      } else if (event.error === 'no-speech') {
        commitPendingTranscript();
      } else if (event.error && event.error !== 'aborted') {
        recordDiagnosticEvent({
          category: event.error === 'audio-capture' ? 'audio_mic_error' : 'speech_error',
          source: 'SpeechRecognition',
          message: `Web SpeechRecognition error: ${event.error}`,
        });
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
      void setNativeAudioFocusAndCommMode({ active: false });
      commitPendingTranscript();
    };

    try {
      recognition.start();
    } catch (err) {
      recordDiagnosticEvent({
        category: 'speech_error',
        source: 'SpeechRecognition.start',
        message: err instanceof Error ? err.message : 'Failed to start Web SpeechRecognition.',
      });
      isListeningRef.current = false;
      setIsListening(false);
      void setNativeAudioFocusAndCommMode({ active: false });
    }
  }, [clearNativeListener, clearSilenceTimer, commitPendingTranscript]);

  useEffect(() => {
    return () => {
      clearSilenceTimer();
      clearNativeListener();
      if (usingNativeDictationRef.current) {
        void stopNativeDictation();
      }
      void setNativeAudioFocusAndCommMode({ active: false });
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
  }, [clearNativeListener, clearSilenceTimer]);

  const toggle = useCallback(() => {
    if (isListeningRef.current) stop();
    else start();
  }, [start, stop]);

  return { isListening, isSupported, start, stop, toggle };
}
