import React, { useEffect, useRef, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  Mic,
  MicOff,
  SwitchCamera,
  Aperture,
  PhoneOff,
  RotateCcw,
  Flashlight,
  FlashlightOff,
} from 'lucide-react';
import type { ToolCallItem } from '../types';
import { LiveAudioEngine } from '../lib/liveAudioEngine';
import { haptics } from '../lib/haptics';
import { getCustomApiKey, isNativeApp, resolveWsUrl } from '../lib/apiConfig';
import { connectDirectLiveSession, type DirectLiveController } from '../lib/directGemini';
import { executeAutomationAction } from '../lib/automationBridge';
import {
  detectLanguageSwitchCommand,
  getLockedAssistantLanguage,
  setLockedAssistantLanguage,
} from '../lib/assistantPersonality';
import { EASE_OUT_EXPO, SPRING_SNAPPY } from '../lib/motion';

interface LiveVisionModeProps {
  memoryContext?: string;
  onClose: () => void;
  onCaptureToChat?: (base64Jpeg: string) => void;
}

type SessionState = 'connecting' | 'connected' | 'reconnecting' | 'error';

const MAX_RECONNECT_ATTEMPTS = 3;
const TRANSPARENT_VIDEO_POSTER =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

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

export const LiveVisionMode: React.FC<LiveVisionModeProps> = ({
  memoryContext,
  onClose,
  onCaptureToChat,
}) => {
  const [status, setStatus] = useState<SessionState>('connecting');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [torchSupported, setTorchSupported] = useState(true);
  const [torchBusy, setTorchBusy] = useState(false);
  const [caption, setCaption] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const frameIntervalRef = useRef<number | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const directSessionRef = useRef<DirectLiveController | null>(null);
  const audioEngineRef = useRef<LiveAudioEngine | null>(null);
  const mountedRef = useRef(true);
  const intentionalCloseRef = useRef(false);
  const sessionReadyRef = useRef(false);
  const isMutedRef = useRef(false);
  const facingModeRef = useRef<'environment' | 'user'>('environment');
  const torchEnabledRef = useRef(false);
  const torchUsedNativeFallbackRef = useRef(false);
  const reconnectAttemptsRef = useRef(0);
  const reconnectTimerRef = useRef<number | null>(null);
  const connectTimeoutRef = useRef<number | null>(null);
  const memoryContextRef = useRef(memoryContext);
  const recentInputTranscriptRef = useRef('');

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

  const turnOffTorchSilently = useCallback(() => {
    const wasOn = torchEnabledRef.current;
    torchEnabledRef.current = false;
    if (mountedRef.current) {
      setTorchEnabled(false);
    }
    const videoTrack = cameraStreamRef.current?.getVideoTracks()[0];
    if (wasOn && videoTrack && videoTrack.readyState === 'live') {
      try {
        void videoTrack.applyConstraints({
          advanced: [{ torch: false } as MediaTrackConstraintSet],
        }).catch(() => {});
      } catch {
        // ignore unsupported torch constraint
      }
    }
    if (wasOn && torchUsedNativeFallbackRef.current && isNativeApp()) {
      torchUsedNativeFallbackRef.current = false;
      void executeAutomationAction('android_system_control', {
        command: 'flashlight_off',
      }).catch(() => {});
    }
  }, []);

  const stopCameraTracks = useCallback(() => {
    turnOffTorchSilently();
    if (mountedRef.current) {
      setIsCameraReady(false);
    }
    if (frameIntervalRef.current !== null) {
      window.clearInterval(frameIntervalRef.current);
      frameIntervalRef.current = null;
    }
    cameraStreamRef.current?.getTracks().forEach((t) => t.stop());
    cameraStreamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, [turnOffTorchSilently]);

  const cleanupAll = useCallback(() => {
    intentionalCloseRef.current = true;
    clearReconnectTimer();
    stopCameraTracks();
    closeTransportOnly();
    if (audioEngineRef.current) {
      audioEngineRef.current.dispose();
      audioEngineRef.current = null;
    }
  }, [clearReconnectTimer, stopCameraTracks, closeTransportOnly]);

  const startCameraFeed = useCallback(
    async (mode: 'environment' | 'user') => {
      stopCameraTracks();
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }

      if (!mountedRef.current || intentionalCloseRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      cameraStreamRef.current = stream;

      // Detect hardware torch capability on rear camera (or allow native Android fallback)
      const videoTrack = stream.getVideoTracks()[0];
      let trackHasTorch = false;
      try {
        const caps = videoTrack?.getCapabilities?.() as { torch?: boolean } | undefined;
        trackHasTorch = Boolean(caps?.torch);
      } catch {
        trackHasTorch = false;
      }
      setTorchSupported(mode === 'environment' && (trackHasTorch || isNativeApp()));
      torchEnabledRef.current = false;
      setTorchEnabled(false);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
        if (
          mountedRef.current &&
          !intentionalCloseRef.current &&
          videoRef.current &&
          videoRef.current.readyState >= 2 &&
          videoRef.current.videoWidth > 0
        ) {
          setIsCameraReady(true);
        }
      }

      // Stream JPEG frames at 1 FPS once Gemini Live handshake is ready
      frameIntervalRef.current = window.setInterval(() => {
        if (!sessionReadyRef.current) return;
        const direct = directSessionRef.current;
        const ws = wsRef.current;
        const hasOpenTransport = Boolean(direct || (ws && ws.readyState === WebSocket.OPEN));
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!hasOpenTransport) return;
        if (!video || !canvas || video.videoWidth === 0 || video.videoHeight === 0) return;

        const targetW = Math.min(768, video.videoWidth);
        const targetH = Math.round((video.videoHeight / video.videoWidth) * targetW);
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(video, 0, 0, targetW, targetH);
        const base64 = canvas.toDataURL('image/jpeg', 0.72).split(',')[1];
        if (!base64) return;
        if (direct) {
          direct.sendVideo(base64);
        } else if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ video: base64 }));
        }
      }, 1000);
    },
    [stopCameraTracks]
  );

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
      const lockedLanguage = getLockedAssistantLanguage();

      const handleCameraInputTranscript = (text: string) => {
        const merged = `${recentInputTranscriptRef.current}${text}`.slice(-200);
        recentInputTranscriptRef.current = merged;
        const detected = detectLanguageSwitchCommand(merged);
        if (detected?.kind === 'switch') {
          setLockedAssistantLanguage(detected.language);
          recentInputTranscriptRef.current = '';
        }
      };

      const executeCameraTools = async (calls: ToolCallItem[]) => {
        const responses: Array<{ id?: string; name: string; response: Record<string, unknown> }> = [];
        for (const call of calls) {
          const name = (call.name || '').trim();
          if (!name) continue;
          const result = await executeAutomationAction(name, call.args || {});
          responses.push({
            ...(call.id ? { id: call.id } : {}),
            name,
            response: result.response,
          });
        }
        return responses;
      };

      // Smart Routing: Direct Gemini Live API when custom key is saved (works natively on Vercel & Android)
      if (savedApiKey) {
        connectTimeoutRef.current = window.setTimeout(() => {
          connectTimeoutRef.current = null;
          if (!sessionReadyRef.current) {
            closeTransportOnly();
            scheduleReconnect('Camera connection timed out. Please retry.');
          }
        }, 12000);

        void connectDirectLiveSession({
          apiKey: savedApiKey,
          mode: 'camera',
          memoryContext: latestMemoryContext,
          language: lockedLanguage,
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
              if (mountedRef.current) {
                audioEngineRef.current?.enqueueOutputChunk(data);
              }
            },
            onInterrupted: () => {
              if (mountedRef.current) {
                audioEngineRef.current?.interrupt();
              }
            },
            onInputTranscript: (text) => {
              if (mountedRef.current) {
                handleCameraInputTranscript(text);
              }
            },
            onOutputTranscript: (text) => {
              if (mountedRef.current) {
                setCaption((prev) => `${prev}${text}`.slice(-220));
              }
            },
            onToolCall: (calls) => {
              if (!mountedRef.current || intentionalCloseRef.current) return;
              void executeCameraTools(calls).then((functionResponses) => {
                if (!mountedRef.current || intentionalCloseRef.current) return;
                directSessionRef.current?.sendToolResponse(functionResponses);
              });
            },
            onError: (msg) => {
              if (!mountedRef.current || intentionalCloseRef.current) return;
              clearConnectTimeout();
              sessionReadyRef.current = false;
              const reason = msg || 'Live camera session failed.';
              if (isFatalLiveReason(reason)) {
                receivedFatalError = true;
                setStatus('error');
                setErrorMsg(reason);
                haptics.error();
              } else {
                closeTransportOnly();
                scheduleReconnect(reason);
              }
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
                scheduleReconnect(reason || 'Camera session closed. Tap Retry to reconnect.');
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
            const reason = err instanceof Error ? err.message : 'Live camera session failed.';
            if (isFatalLiveReason(reason)) {
              receivedFatalError = true;
              setStatus('error');
              setErrorMsg(reason);
              haptics.error();
            } else {
              scheduleReconnect(reason);
            }
          });

        return;
      }

      // Default path when no custom key is saved: use server /api/live WebSocket bridge
      const memParam = latestMemoryContext?.trim()
        ? `&memory=${encodeURIComponent(latestMemoryContext.trim().slice(0, 1200))}`
        : '';
      const langParam = `&lang=${encodeURIComponent(lockedLanguage)}`;
      const ws = new WebSocket(resolveWsUrl(`/api/live?mode=camera${langParam}${memParam}`));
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
            'Live WebSocket bridge is unavailable here. Add your Gemini API key in Settings to use Live Camera on Vercel.'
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
            audioEngineRef.current?.enqueueOutputChunk(msg.data);
          } else if (msg.type === 'interrupted') {
            audioEngineRef.current?.interrupt();
          } else if (msg.type === 'input_transcript' && msg.text) {
            handleCameraInputTranscript(msg.text);
          } else if (msg.type === 'output_transcript' && msg.text) {
            setCaption((prev) => `${prev}${msg.text}`.slice(-220));
          } else if (msg.type === 'tool_call' && Array.isArray(msg.calls)) {
            void executeCameraTools(msg.calls as ToolCallItem[]).then((functionResponses) => {
              if (!mountedRef.current || intentionalCloseRef.current) return;
              if (ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({ type: 'tool_response', functionResponses }));
              }
            });
          } else if (msg.type === 'error') {
            clearConnectTimeout();
            sessionReadyRef.current = false;
            const reason = msg.message || 'Live camera session failed.';
            if (isFatalLiveReason(reason)) {
              receivedFatalError = true;
              setStatus('error');
              setErrorMsg(reason);
              haptics.error();
            } else {
              closeTransportOnly();
              scheduleReconnect(reason);
            }
          } else if (msg.type === 'closed') {
            clearConnectTimeout();
            sessionReadyRef.current = false;
            scheduleReconnect('Camera session closed. Tap Retry to reconnect.');
          }
        } catch {
          // ignore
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
          'Live camera server unavailable. Add your Gemini API key in Settings to enable Live Camera on Vercel.'
        );
      };
    },
    [clearConnectTimeout, clearReconnectTimer, closeTransportOnly]
  );

  const startSession = useCallback(async () => {
    intentionalCloseRef.current = false;
    reconnectAttemptsRef.current = 0;
    clearReconnectTimer();
    stopCameraTracks();
    closeTransportOnly();
    if (audioEngineRef.current) {
      audioEngineRef.current.dispose();
      audioEngineRef.current = null;
    }

    setStatus('connecting');
    setErrorMsg(null);
    setCaption('');

    try {
      await startCameraFeed(facingModeRef.current);

      const engine = new LiveAudioEngine();
      engine.ensureOutputContext();
      audioEngineRef.current = engine;

      await engine.startMic((chunkBase64) => {
        if (!sessionReadyRef.current) return;
        if (directSessionRef.current) {
          directSessionRef.current.sendAudio(chunkBase64);
          return;
        }
        const ws = wsRef.current;
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ audio: chunkBase64 }));
        }
      });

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
          ? 'Camera or microphone permission was denied. Please enable access to use Live Camera.'
          : err instanceof Error
            ? err.message
            : 'Unable to start live camera.';
      setStatus('error');
      setErrorMsg(message);
      haptics.error();
    }
  }, [clearReconnectTimer, stopCameraTracks, closeTransportOnly, startCameraFeed, openLiveConnection, cleanupAll]);

  useEffect(() => {
    mountedRef.current = true;
    void startSession();
    return () => {
      mountedRef.current = false;
      cleanupAll();
    };
  }, [startSession, cleanupAll]);

  const handleToggleTorch = async () => {
    if (facingModeRef.current !== 'environment' || torchBusy) return;
    haptics.light();
    const nextOn = !torchEnabledRef.current;
    setTorchBusy(true);

    let toggled = false;
    const videoTrack = cameraStreamRef.current?.getVideoTracks()[0];
    if (videoTrack && videoTrack.readyState === 'live') {
      try {
        await videoTrack.applyConstraints({
          advanced: [{ torch: nextOn } as MediaTrackConstraintSet],
        });
        torchUsedNativeFallbackRef.current = false;
        toggled = true;
      } catch {
        toggled = false;
      }
    }

    if (!toggled && isNativeApp()) {
      try {
        const res = await executeAutomationAction('android_system_control', {
          command: nextOn ? 'flashlight_on' : 'flashlight_off',
        });
        if (res.ok) {
          torchUsedNativeFallbackRef.current = nextOn;
          toggled = true;
        }
      } catch {
        toggled = false;
      }
    }

    if (mountedRef.current) {
      setTorchBusy(false);
      if (toggled) {
        torchEnabledRef.current = nextOn;
        setTorchEnabled(nextOn);
      } else {
        setTorchSupported(false);
        haptics.error();
      }
    }
  };

  const handleFlipCamera = async () => {
    haptics.light();
    turnOffTorchSilently();
    const nextMode = facingModeRef.current === 'environment' ? 'user' : 'environment';
    facingModeRef.current = nextMode;
    setFacingMode(nextMode);
    try {
      await startCameraFeed(nextMode);
    } catch {
      setErrorMsg('Unable to switch camera on this device.');
    }
  };

  const handleToggleMute = () => {
    haptics.light();
    const next = !isMuted;
    isMutedRef.current = next;
    setIsMuted(next);
    audioEngineRef.current?.setMuted(next);
  };

  const handleCaptureSnapshot = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.videoWidth === 0) return;

    haptics.success();
    const w = Math.min(1024, video.videoWidth);
    const h = Math.round((video.videoHeight / video.videoWidth) * w);
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d')?.drawImage(video, 0, 0, w, h);
    const base64 = canvas.toDataURL('image/jpeg', 0.85).split(',')[1];
    if (base64 && onCaptureToChat) {
      cleanupAll();
      onCaptureToChat(base64);
    }
  };

  const handleClose = () => {
    haptics.medium();
    cleanupAll();
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.985 }}
      transition={{ duration: 0.26, ease: EASE_OUT_EXPO }}
      className="fixed inset-0 z-[100] bg-[#181512] text-white flex flex-col justify-between overflow-hidden"
    >
      {/* Edge-to-Edge Live Camera Preview */}
      <video
        ref={videoRef}
        poster={TRANSPARENT_VIDEO_POSTER}
        muted
        playsInline
        autoPlay
        controls={false}
        disablePictureInPicture
        onLoadedData={() => {
          if (videoRef.current && videoRef.current.videoWidth > 0) {
            setIsCameraReady(true);
          }
        }}
        onPlaying={() => {
          setIsCameraReady(true);
        }}
        className={`absolute inset-0 w-full h-full object-cover pointer-events-none ${
          facingMode === 'user' ? '-scale-x-100' : ''
        }`}
      />
      <div
        aria-hidden="true"
        className={`absolute inset-0 bg-[#181512] pointer-events-none transition-opacity duration-200 ease-out ${
          isCameraReady ? 'opacity-0' : 'opacity-100'
        }`}
      />
      <canvas ref={canvasRef} className="hidden" />

      {/* Measured Contrast Scrims (Top & Bottom) */}
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/75 via-black/35 to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-60 bg-gradient-to-t from-black/85 via-black/45 to-transparent pointer-events-none" />

      {/* Top Native Bar with Sculpted Clay Triggers */}
      <header className="relative z-10 pt-safe px-4 py-3 flex items-center justify-between">
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          transition={SPRING_SNAPPY}
          onClick={handleClose}
          aria-label="Close live camera"
          className="min-h-[44px] min-w-[44px] rounded-full clay-btn-soft text-[#1F1B18] dark:text-[#F4EEE6] flex items-center justify-center"
        >
          <X size={20} />
        </motion.button>

        <span className="text-xs font-semibold tracking-wide text-[#FFFDF9] drop-shadow-sm">
          {status === 'connected'
            ? 'Live Camera · Listening'
            : status === 'reconnecting'
              ? 'Reconnecting...'
              : status === 'connecting'
                ? 'Connecting camera...'
                : 'Camera paused'}
        </span>

        <div className="flex items-center gap-2">
          <motion.button
            type="button"
            whileTap={facingMode === 'environment' && torchSupported ? { scale: 0.92 } : undefined}
            transition={SPRING_SNAPPY}
            onClick={() => void handleToggleTorch()}
            disabled={facingMode !== 'environment' || !torchSupported || torchBusy}
            aria-label={torchEnabled ? 'Turn flashlight off' : 'Turn flashlight on'}
            aria-pressed={torchEnabled}
            className={`min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center transition-colors ${
              torchEnabled
                ? 'clay-btn-primary text-white shadow-[0_0_20px_rgba(240,122,91,0.55)]'
                : facingMode === 'environment' && torchSupported
                  ? 'clay-btn-soft text-[#1F1B18] dark:text-[#F4EEE6]'
                  : 'clay-btn-soft opacity-45 cursor-not-allowed text-[#6B6259] dark:text-[#9A8E80]'
            }`}
          >
            {torchEnabled ? <Flashlight size={19} /> : <FlashlightOff size={19} />}
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.92, rotate: 180 }}
            transition={SPRING_SNAPPY}
            onClick={handleFlipCamera}
            aria-label="Flip camera"
            className="min-h-[44px] min-w-[44px] rounded-full clay-btn-soft text-[#1F1B18] dark:text-[#F4EEE6] flex items-center justify-center"
          >
            <SwitchCamera size={20} />
          </motion.button>
        </div>
      </header>

      {/* Warm Clay Error Recovery Overlay */}
      <AnimatePresence>
        {status === 'error' && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.26, ease: EASE_OUT_EXPO }}
            className="relative z-20 px-6 my-auto"
          >
            <div className="max-w-xs mx-auto rounded-3xl clay-card p-6 text-center space-y-4">
              <p className="text-base font-display font-semibold text-[#1F1B18] dark:text-[#F4EEE6]">Camera unavailable</p>
              <p className="text-sm text-[#6B6259] dark:text-[#A89C8E] leading-relaxed">{errorMsg}</p>
              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 min-h-[46px] rounded-2xl clay-btn-soft text-sm font-medium text-[#1F1B18] dark:text-[#F4EEE6]"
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
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Floating Caption & Sculpted Clay Controls */}
      <footer className="relative z-10 pb-safe px-5 pb-7 pt-4 space-y-5">
        <AnimatePresence>
          {caption && status === 'connected' && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.98 }}
              transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
              className="max-w-md mx-auto rounded-3xl bg-[#FCFBF8]/95 dark:bg-[#231E1A]/95 text-[#1F1B18] dark:text-[#F4EEE6] shadow-xl px-4 py-3 border border-white/80 dark:border-[#3D342C]/80"
            >
              <p className="text-sm font-medium leading-relaxed">{caption}</p>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="max-w-xs mx-auto flex items-center justify-around">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            transition={SPRING_SNAPPY}
            onClick={handleToggleMute}
            aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
            className="flex flex-col items-center gap-1.5"
          >
            <span
              className={`w-14 h-14 rounded-full flex items-center justify-center ${
                isMuted ? 'clay-btn-primary' : 'clay-btn-soft text-[#1F1B18] dark:text-[#F4EEE6]'
              }`}
            >
              {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
            </span>
            <span className="text-[11px] font-medium text-white/90">
              {isMuted ? 'Unmute' : 'Mute'}
            </span>
          </motion.button>

          {onCaptureToChat && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              transition={SPRING_SNAPPY}
              onClick={handleCaptureSnapshot}
              aria-label="Capture photo to chat"
              className="flex flex-col items-center gap-1.5"
            >
              <span className="w-16 h-16 rounded-full clay-btn-primary flex items-center justify-center">
                <Aperture size={26} />
              </span>
              <span className="text-[11px] text-white font-semibold">Ask Photo</span>
            </motion.button>
          )}

          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            transition={SPRING_SNAPPY}
            onClick={handleClose}
            aria-label="End live camera session"
            className="flex flex-col items-center gap-1.5"
          >
            <span className="w-14 h-14 rounded-full clay-btn-danger flex items-center justify-center">
              <PhoneOff size={20} />
            </span>
            <span className="text-[11px] font-medium text-white/90">End</span>
          </motion.button>
        </div>
      </footer>
    </motion.div>
  );
};
