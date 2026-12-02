import React, { useEffect, useRef, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Mic, MicOff, PhoneOff, Camera, RotateCcw, Subtitles } from 'lucide-react';
import { LiveAudioEngine } from '../lib/liveAudioEngine';
import { haptics } from '../lib/haptics';
import { getCustomApiKey, resolveWsUrl } from '../lib/apiConfig';
import { connectDirectLiveSession, type DirectLiveController } from '../lib/directGemini';
import { EASE_OUT_EXPO, SPRING_SNAPPY } from '../lib/motion';
import { JarvisMark } from './JarvisMark';

interface LiveVoiceModeProps {
  memoryContext?: string;
  onClose: () => void;
  onSwitchToCamera?: () => void;
}

type ConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'error' | 'closed';

const MAX_RECONNECT_ATTEMPTS = 3;

function isFatalLiveReason(reason: string): boolean {
  const lower = reason.toLowerCase();
  return (
    lower.includes('api_key_invalid') ||
    lower.includes('api key') ||
    lower.includes('permission_denied') ||
    lower.includes('403') ||
    lower.includes('unauthorized') ||
    lower.includes('not found') ||
    lower.includes('404')
  );
}

export const LiveVoiceMode: React.FC<LiveVoiceModeProps> = ({
  memoryContext,
  onClose,
  onSwitchToCamera,
}) => {
  const [status, setStatus] = useState<ConnectionState>('connecting');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [inputLevel, setInputLevel] = useState(0);
  const [outputLevel, setOutputLevel] = useState(0);
  const [userCaption, setUserCaption] = useState('');
  const [aiCaption, setAiCaption] = useState('');

  const wsRef = useRef<WebSocket | null>(null);
  const directSessionRef = useRef<DirectLiveController | null>(null);
  const audioEngineRef = useRef<LiveAudioEngine | null>(null);
  const mountedRef = useRef(true);
  const intentionalCloseRef = useRef(false);
  const sessionReadyRef = useRef(false);
  const isMutedRef = useRef(false);
  const reconnectAttemptsRef = useRef(0);
  const reconnectTimerRef = useRef<number | null>(null);
  const connectTimeoutRef = useRef<number | null>(null);
  const memoryContextRef = useRef(memoryContext);

  useEffect(() => {
    memoryContextRef.current = memoryContext;
  }, [memoryContext]);

  const clearConnectTimeout = useCallback(() => {
    if (connectTimeoutRef.current !== null) {
      window.clearTimeout(connectTimeoutRef.current);
      connectTimeoutRef.current = null;
    }
  }, []);

  const clearReconnectTimer = useCallback(() => {
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  }, []);

  const closeTransportOnly = useCallback(() => {
    clearConnectTimeout();
    sessionReadyRef.current = false;
    if (directSessionRef.current) {
      try {
        directSessionRef.current.close();
      } catch {
        // ignore
      }
      directSessionRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.onopen = null;
        wsRef.current.onmessage = null;
        wsRef.current.onerror = null;
        wsRef.current.onclose = null;
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
  }, [clearConnectTimeout]);

  const cleanupAll = useCallback(() => {
    intentionalCloseRef.current = true;
    clearReconnectTimer();
    closeTransportOnly();
    if (audioEngineRef.current) {
      audioEngineRef.current.dispose();
      audioEngineRef.current = null;
    }
  }, [clearReconnectTimer, closeTransportOnly]);

  const openLiveConnection = useCallback(
    (isRetry: boolean) => {
      clearReconnectTimer();
      closeTransportOnly();

      if (!mountedRef.current || intentionalCloseRef.current) return;

      setStatus(isRetry ? 'reconnecting' : 'connecting');
      if (!isRetry) setErrorMsg(null);

      let receivedFatalError = false;

      const scheduleReconnect = (fallbackReason: string) => {
        if (!mountedRef.current || intentionalCloseRef.current || receivedFatalError) return;
        if (reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
          const attempt = reconnectAttemptsRef.current + 1;
          reconnectAttemptsRef.current = attempt;
          const delayMs = attempt === 1 ? 1000 : attempt === 2 ? 2500 : 5000;
          setStatus('reconnecting');
          reconnectTimerRef.current = window.setTimeout(() => {
            openLiveConnection(true);
          }, delayMs);
        } else {
          setStatus('error');
          setErrorMsg(fallbackReason);
          haptics.error();
        }
      };

      const savedApiKey = getCustomApiKey();
      const latestMemoryContext = memoryContextRef.current;

      // Smart Routing: Direct Gemini Live API when custom key is saved (works natively on Vercel & Android)
      if (savedApiKey) {
        connectTimeoutRef.current = window.setTimeout(() => {
          connectTimeoutRef.current = null;
          if (!sessionReadyRef.current) {
            closeTransportOnly();
            scheduleReconnect('Live voice connection timed out. Please retry.');
          }
        }, 12000);

        void connectDirectLiveSession({
          apiKey: savedApiKey,
          mode: 'voice',
          memoryContext: latestMemoryContext,
          callbacks: {
            onConnected: () => {
              if (!mountedRef.current || intentionalCloseRef.current) return;
              clearConnectTimeout();
              sessionReadyRef.current = true;
              reconnectAttemptsRef.current = 0;
              setStatus('connected');
              setErrorMsg(null);
              haptics.success();
            },
            onAudio: (data) => {
              if (!mountedRef.current) return;
              audioEngineRef.current?.enqueueOutputChunk(data, (lvl) => {
                if (mountedRef.current) setOutputLevel(lvl);
              });
            },
            onInterrupted: () => {
              if (!mountedRef.current) return;
              audioEngineRef.current?.interrupt();
              setOutputLevel(0);
            },
            onInputTranscript: (text) => {
              if (mountedRef.current) {
                setUserCaption((prev) => `${prev}${text}`.slice(-180));
              }
            },
            onOutputTranscript: (text) => {
              if (mountedRef.current) {
                setAiCaption((prev) => `${prev}${text}`.slice(-240));
              }
            },
            onTurnComplete: () => {
              if (mountedRef.current) setUserCaption('');
            },
            onError: (msg) => {
              if (!mountedRef.current) return;
              clearConnectTimeout();
              sessionReadyRef.current = false;
              receivedFatalError = true;
              setStatus('error');
              setErrorMsg(msg || 'Unable to connect live voice session.');
              haptics.error();
            },
            onClose: (reason) => {
              if (!mountedRef.current || intentionalCloseRef.current) return;
              clearConnectTimeout();
              sessionReadyRef.current = false;
              if (reason && isFatalLiveReason(reason)) {
                receivedFatalError = true;
                setStatus('error');
                setErrorMsg(reason);
                haptics.error();
              } else {
                scheduleReconnect(reason || 'Voice call disconnected. Tap Retry to reconnect.');
              }
            },
          },
        })
          .then((controller) => {
            if (!mountedRef.current || intentionalCloseRef.current) {
              controller.close();
              return;
            }
            directSessionRef.current = controller;
          })
          .catch((err) => {
            if (!mountedRef.current || intentionalCloseRef.current) return;
            clearConnectTimeout();
            sessionReadyRef.current = false;
            receivedFatalError = true;
            setStatus('error');
            setErrorMsg(
              err instanceof Error ? err.message : 'Unable to connect live voice session.'
            );
            haptics.error();
          });

        return;
      }

      // Default path when no custom key is saved: use server /api/live WebSocket bridge
      const memParam = latestMemoryContext?.trim()
        ? `&memory=${encodeURIComponent(latestMemoryContext.trim().slice(0, 1200))}`
        : '';
      const ws = new WebSocket(resolveWsUrl(`/api/live?mode=voice${memParam}`));
      wsRef.current = ws;

      connectTimeoutRef.current = window.setTimeout(() => {
        connectTimeoutRef.current = null;
        if (!sessionReadyRef.current && ws.readyState !== WebSocket.CLOSED) {
          try {
            ws.close();
          } catch {
            // ignore
          }
          scheduleReconnect(
            'Live WebSocket bridge is unavailable here. Add your Gemini API key in Settings to use Voice Call on Vercel.'
          );
        }
      }, 10000);

      ws.onmessage = (event) => {
        if (!mountedRef.current) return;
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'connected') {
            clearConnectTimeout();
            sessionReadyRef.current = true;
            reconnectAttemptsRef.current = 0;
            setStatus('connected');
            setErrorMsg(null);
            haptics.success();
          } else if (msg.type === 'audio' && msg.data) {
            audioEngineRef.current?.enqueueOutputChunk(msg.data, (lvl) => {
              if (mountedRef.current) setOutputLevel(lvl);
            });
          } else if (msg.type === 'interrupted') {
            audioEngineRef.current?.interrupt();
            setOutputLevel(0);
          } else if (msg.type === 'input_transcript' && msg.text) {
            setUserCaption((prev) => `${prev}${msg.text}`.slice(-180));
          } else if (msg.type === 'output_transcript' && msg.text) {
            setAiCaption((prev) => `${prev}${msg.text}`.slice(-240));
          } else if (msg.type === 'turn_complete') {
            setUserCaption('');
          } else if (msg.type === 'error') {
            clearConnectTimeout();
            sessionReadyRef.current = false;
            receivedFatalError = true;
            setStatus('error');
            setErrorMsg(msg.message || 'Unable to connect live voice session.');
            haptics.error();
          } else if (msg.type === 'closed') {
            clearConnectTimeout();
            sessionReadyRef.current = false;
            scheduleReconnect('Voice call disconnected. Tap Retry to reconnect.');
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onerror = () => {
        clearConnectTimeout();
        sessionReadyRef.current = false;
      };

      ws.onclose = () => {
        clearConnectTimeout();
        sessionReadyRef.current = false;
        scheduleReconnect(
          'Live voice server unavailable. Add your Gemini API key in Settings to enable Voice Call on Vercel.'
        );
      };
    },
    [clearConnectTimeout, clearReconnectTimer, closeTransportOnly]
  );

  const startSession = useCallback(async () => {
    intentionalCloseRef.current = false;
    reconnectAttemptsRef.current = 0;
    clearReconnectTimer();
    closeTransportOnly();
    if (audioEngineRef.current) {
      audioEngineRef.current.dispose();
      audioEngineRef.current = null;
    }

    setStatus('connecting');
    setErrorMsg(null);
    setElapsedSeconds(0);
    setUserCaption('');
    setAiCaption('');

    try {
      const engine = new LiveAudioEngine();
      engine.ensureOutputContext();
      audioEngineRef.current = engine;

      await engine.startMic(
        (chunkBase64) => {
          if (!sessionReadyRef.current) return;
          if (directSessionRef.current) {
            directSessionRef.current.sendAudio(chunkBase64);
            return;
          }
          const ws = wsRef.current;
          if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ audio: chunkBase64 }));
          }
        },
        (lvl) => {
          if (mountedRef.current) setInputLevel(lvl);
        }
      );

      if (!mountedRef.current || intentionalCloseRef.current) {
        engine.dispose();
        return;
      }

      engine.setMuted(isMutedRef.current);
      openLiveConnection(false);
    } catch (err) {
      if (!mountedRef.current) return;
      cleanupAll();
      const message =
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'Microphone access was denied. Allow mic permission to start a voice call.'
          : err instanceof Error
            ? err.message
            : 'Unable to start voice call.';
      setStatus('error');
      setErrorMsg(message);
      haptics.error();
    }
  }, [clearReconnectTimer, closeTransportOnly, cleanupAll, openLiveConnection]);

  useEffect(() => {
    mountedRef.current = true;
    void startSession();
    return () => {
      mountedRef.current = false;
      cleanupAll();
    };
  }, [startSession, cleanupAll]);

  useEffect(() => {
    if (status !== 'connected') return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [status]);

  const toggleMute = () => {
    haptics.light();
    const next = !isMuted;
    isMutedRef.current = next;
    setIsMuted(next);
    audioEngineRef.current?.setMuted(next);
    if (next) setInputLevel(0);
  };

  const handleEndCall = () => {
    haptics.medium();
    cleanupAll();
    onClose();
  };

  const handleSwitchCamera = () => {
    haptics.medium();
    cleanupAll();
    if (onSwitchToCamera) onSwitchToCamera();
    else onClose();
  };

  const formatDuration = (total: number) => {
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const activeLevel = Math.max(inputLevel, outputLevel);
  const isAiSpeaking = outputLevel > 0.04;
  const bars = [0.42, 0.72, 1.0, 0.84, 0.56, 0.92, 0.68, 0.44];

  const statusText =
    status === 'connecting'
      ? 'Connecting live voice...'
      : status === 'reconnecting'
        ? 'Reconnecting automatically...'
        : isMuted
          ? 'Microphone muted'
          : isAiSpeaking
            ? 'JARVIS is speaking'
            : 'Listening';

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.975 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
      className="fixed inset-0 z-[100] cotton-canvas text-[#1F1B18] flex flex-col justify-between pt-safe pb-safe"
    >
      {/* Top Call Header */}
      <header className="px-5 pt-4 pb-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl clay-card flex items-center justify-center text-[#C94B30]">
            <JarvisMark size={18} />
          </div>
          <span className="font-display font-semibold text-base tracking-tight text-[#1F1B18]">
            JARVIS
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-mono tabular-nums font-medium text-[#6B6259]">
            {status === 'connected'
              ? formatDuration(elapsedSeconds)
              : status === 'reconnecting'
                ? 'Reconnecting'
                : status === 'connecting'
                  ? 'Connecting'
                  : 'Paused'}
          </span>
          <motion.button
            type="button"
            whileTap={{ scale: 0.93 }}
            transition={SPRING_SNAPPY}
            onClick={() => {
              haptics.light();
              setShowCaptions((v) => !v);
            }}
            aria-label="Toggle live captions"
            className={`min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center ${
              showCaptions ? 'clay-btn-teal' : 'clay-btn-soft text-[#6B6259]'
            }`}
          >
            <Subtitles size={18} />
          </motion.button>
        </div>
      </header>

      {/* Center Sculpted Clay Voice Orb */}
      <main className="flex-1 flex flex-col items-center justify-center px-6">
        <AnimatePresence mode="wait">
          {status === 'error' ? (
            <motion.div
              key="voice-error"
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.26, ease: EASE_OUT_EXPO }}
              className="max-w-xs w-full rounded-3xl clay-card p-6 text-center space-y-4"
            >
              <p className="text-base font-display font-semibold text-[#1F1B18]">
                Voice call unavailable
              </p>
              <p className="text-sm text-[#6B6259] leading-relaxed">{errorMsg}</p>
              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleEndCall}
                  className="flex-1 min-h-[46px] rounded-2xl clay-btn-soft text-sm font-medium text-[#1F1B18]"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    haptics.medium();
                    void startSession();
                  }}
                  className="flex-1 min-h-[46px] rounded-2xl clay-btn-primary text-sm font-semibold flex items-center justify-center gap-1.5"
                >
                  <RotateCcw size={15} />
                  Retry
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="voice-active"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.34, ease: EASE_OUT_EXPO }}
              className="flex flex-col items-center w-full"
            >
              {/* Sculpted Cotton Cradle + Spring-Smoothed Amplitude-Reactive 3D Clay Orb */}
              <div className="relative flex items-center justify-center">
                <motion.div
                  aria-hidden="true"
                  animate={{
                    scale: 1.04 + Math.min(0.24, activeLevel * 0.28),
                    opacity: activeLevel > 0.03 ? 0.55 : 0.22,
                  }}
                  transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                  className={`absolute w-56 h-56 rounded-full border pointer-events-none ${
                    isAiSpeaking
                      ? 'border-[#317474]/45 bg-[#317474]/8'
                      : isMuted
                        ? 'border-[#8A8075]/20 bg-transparent'
                        : 'border-[#DC5537]/40 bg-[#DC5537]/8'
                  }`}
                />

                <div className="w-52 h-52 rounded-full clay-inset flex items-center justify-center p-5 relative z-10">
                  <motion.div
                    animate={{
                      scale: 1 + Math.min(0.14, activeLevel * 0.16),
                    }}
                    transition={{ type: 'spring', stiffness: 320, damping: 26, mass: 0.6 }}
                    className={`w-full h-full rounded-full flex items-center justify-center ${
                      isAiSpeaking
                        ? 'clay-btn-teal clay-orb-teal'
                        : isMuted
                          ? 'clay-btn-soft clay-orb-soft'
                          : 'clay-btn-primary clay-orb'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 h-16">
                      {bars.map((weight, i) => {
                        const barHeight = Math.max(8, Math.min(54, 10 + activeLevel * 52 * weight));
                        return (
                          <motion.div
                            key={i}
                            animate={{ height: barHeight }}
                            transition={{ type: 'spring', stiffness: 420, damping: 28, mass: 0.45 }}
                            className={`w-1.5 rounded-full ${
                              isMuted ? 'bg-[#8A8075]' : 'bg-[#FFFDF9]'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </motion.div>
                </div>
              </div>

              <div className="mt-7 h-5 flex items-center justify-center overflow-hidden">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.p
                    key={statusText}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                    className="text-sm font-medium text-[#5E544B]"
                  >
                    {statusText}
                  </motion.p>
                </AnimatePresence>
              </div>

              {/* Live Captions Card */}
              <AnimatePresence>
                {showCaptions && (userCaption || aiCaption) && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                    className="mt-7 w-full max-w-md rounded-3xl clay-card px-4 py-3.5 space-y-2 text-left"
                  >
                    {userCaption && (
                      <p className="text-xs text-[#6B6259] leading-relaxed">
                        <span className="font-semibold text-[#5E544B] mr-1.5">You:</span>
                        {userCaption}
                      </p>
                    )}
                    {aiCaption && (
                      <p className="text-sm text-[#1F1B18] font-medium leading-relaxed">{aiCaption}</p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Sculpted Clay Call Controls */}
      <footer className="px-6 pb-8 pt-4">
        <div className="max-w-xs mx-auto flex items-center justify-around">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            transition={SPRING_SNAPPY}
            onClick={toggleMute}
            aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
            className="flex flex-col items-center gap-2"
          >
            <span
              className={`w-14 h-14 rounded-full flex items-center justify-center ${
                isMuted ? 'clay-btn-primary' : 'clay-btn-soft text-[#1F1B18]'
              }`}
            >
              {isMuted ? <MicOff size={21} /> : <Mic size={21} />}
            </span>
            <span className="text-xs font-medium text-[#6B6259]">
              {isMuted ? 'Unmute' : 'Mute'}
            </span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            transition={SPRING_SNAPPY}
            onClick={handleEndCall}
            aria-label="End voice call"
            className="flex flex-col items-center gap-2"
          >
            <span className="w-16 h-16 rounded-full clay-btn-danger flex items-center justify-center">
              <PhoneOff size={24} />
            </span>
            <span className="text-xs font-medium text-[#6B6259]">End</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            transition={SPRING_SNAPPY}
            onClick={handleSwitchCamera}
            aria-label="Switch to live camera"
            className="flex flex-col items-center gap-2"
          >
            <span className="w-14 h-14 rounded-full clay-btn-soft text-[#1F1B18] flex items-center justify-center">
              <Camera size={21} />
            </span>
            <span className="text-xs font-medium text-[#6B6259]">Camera</span>
          </motion.button>
        </div>
      </footer>
    </motion.div>
  );
};
