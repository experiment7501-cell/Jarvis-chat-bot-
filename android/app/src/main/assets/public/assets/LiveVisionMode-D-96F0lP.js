import { r as reactExports, j as jsxRuntimeExports, m as motion, A as AnimatePresence } from "./vendor-motion-CMWHd819.js";
import { L as LiveAudioEngine } from "./liveAudioEngine-BOj3EshB.js";
import { i as isNativeApp, e as executeAutomationAction, g as getCustomApiKey, f as getLockedAssistantLanguage, j as connectDirectLiveSession, h as haptics, r as resolveWsUrl, E as EASE_OUT_EXPO, S as SPRING_SNAPPY, k as detectLanguageSwitchCommand, l as setLockedAssistantLanguage } from "./index-CUf8duqN.js";
import { X, _ as Flashlight, $ as FlashlightOff, S as SwitchCamera, g as RotateCcw, M as MicOff, a as Mic, a0 as Aperture, Y as PhoneOff } from "./vendor-icons-jsg86_wm.js";
import "./vendor-genai-DDA1pPv0.js";
import "./vendor-markdown-ByIrXuz_.js";
const MAX_RECONNECT_ATTEMPTS = 3;
function isFatalLiveReason(reason) {
  const lower = reason.toLowerCase();
  return lower.includes("api_key_invalid") || lower.includes("api key") || lower.includes("permission_denied") || lower.includes("403") || lower.includes("unauthorized") || lower.includes("not found") || lower.includes("404");
}
const LiveVisionMode = ({
  memoryContext,
  onClose,
  onCaptureToChat
}) => {
  const [status, setStatus] = reactExports.useState("connecting");
  const [errorMsg, setErrorMsg] = reactExports.useState(null);
  const [isMuted, setIsMuted] = reactExports.useState(false);
  const [facingMode, setFacingMode] = reactExports.useState("environment");
  const [torchEnabled, setTorchEnabled] = reactExports.useState(false);
  const [torchSupported, setTorchSupported] = reactExports.useState(true);
  const [torchBusy, setTorchBusy] = reactExports.useState(false);
  const [caption, setCaption] = reactExports.useState("");
  const videoRef = reactExports.useRef(null);
  const canvasRef = reactExports.useRef(null);
  const cameraStreamRef = reactExports.useRef(null);
  const frameIntervalRef = reactExports.useRef(null);
  const wsRef = reactExports.useRef(null);
  const directSessionRef = reactExports.useRef(null);
  const audioEngineRef = reactExports.useRef(null);
  const mountedRef = reactExports.useRef(true);
  const intentionalCloseRef = reactExports.useRef(false);
  const sessionReadyRef = reactExports.useRef(false);
  const isMutedRef = reactExports.useRef(false);
  const facingModeRef = reactExports.useRef("environment");
  const torchEnabledRef = reactExports.useRef(false);
  const torchUsedNativeFallbackRef = reactExports.useRef(false);
  const reconnectAttemptsRef = reactExports.useRef(0);
  const reconnectTimerRef = reactExports.useRef(null);
  const connectTimeoutRef = reactExports.useRef(null);
  const memoryContextRef = reactExports.useRef(memoryContext);
  const recentInputTranscriptRef = reactExports.useRef("");
  reactExports.useEffect(() => {
    memoryContextRef.current = memoryContext;
  }, [memoryContext]);
  const clearConnectTimeout = reactExports.useCallback(() => {
    if (connectTimeoutRef.current !== null) {
      window.clearTimeout(connectTimeoutRef.current);
      connectTimeoutRef.current = null;
    }
  }, []);
  const clearReconnectTimer = reactExports.useCallback(() => {
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  }, []);
  const closeTransportOnly = reactExports.useCallback(() => {
    clearConnectTimeout();
    sessionReadyRef.current = false;
    if (directSessionRef.current) {
      try {
        directSessionRef.current.close();
      } catch {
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
      }
      wsRef.current = null;
    }
  }, [clearConnectTimeout]);
  const turnOffTorchSilently = reactExports.useCallback(() => {
    var _a;
    const wasOn = torchEnabledRef.current;
    torchEnabledRef.current = false;
    if (mountedRef.current) {
      setTorchEnabled(false);
    }
    const videoTrack = (_a = cameraStreamRef.current) == null ? void 0 : _a.getVideoTracks()[0];
    if (wasOn && videoTrack && videoTrack.readyState === "live") {
      try {
        void videoTrack.applyConstraints({
          advanced: [{ torch: false }]
        }).catch(() => {
        });
      } catch {
      }
    }
    if (wasOn && torchUsedNativeFallbackRef.current && isNativeApp()) {
      torchUsedNativeFallbackRef.current = false;
      void executeAutomationAction("android_system_control", {
        command: "flashlight_off"
      }).catch(() => {
      });
    }
  }, []);
  const stopCameraTracks = reactExports.useCallback(() => {
    var _a;
    turnOffTorchSilently();
    if (frameIntervalRef.current !== null) {
      window.clearInterval(frameIntervalRef.current);
      frameIntervalRef.current = null;
    }
    (_a = cameraStreamRef.current) == null ? void 0 : _a.getTracks().forEach((t) => t.stop());
    cameraStreamRef.current = null;
  }, [turnOffTorchSilently]);
  const cleanupAll = reactExports.useCallback(() => {
    intentionalCloseRef.current = true;
    clearReconnectTimer();
    stopCameraTracks();
    closeTransportOnly();
    if (audioEngineRef.current) {
      audioEngineRef.current.dispose();
      audioEngineRef.current = null;
    }
  }, [clearReconnectTimer, stopCameraTracks, closeTransportOnly]);
  const startCameraFeed = reactExports.useCallback(
    async (mode) => {
      var _a;
      stopCameraTracks();
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      if (!mountedRef.current || intentionalCloseRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      cameraStreamRef.current = stream;
      const videoTrack = stream.getVideoTracks()[0];
      let trackHasTorch = false;
      try {
        const caps = (_a = videoTrack == null ? void 0 : videoTrack.getCapabilities) == null ? void 0 : _a.call(videoTrack);
        trackHasTorch = Boolean(caps == null ? void 0 : caps.torch);
      } catch {
        trackHasTorch = false;
      }
      setTorchSupported(mode === "environment" && (trackHasTorch || isNativeApp()));
      torchEnabledRef.current = false;
      setTorchEnabled(false);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {
        });
      }
      frameIntervalRef.current = window.setInterval(() => {
        if (!sessionReadyRef.current) return;
        const direct = directSessionRef.current;
        const ws = wsRef.current;
        const hasOpenTransport = Boolean(direct || ws && ws.readyState === WebSocket.OPEN);
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!hasOpenTransport) return;
        if (!video || !canvas || video.videoWidth === 0 || video.videoHeight === 0) return;
        const targetW = Math.min(768, video.videoWidth);
        const targetH = Math.round(video.videoHeight / video.videoWidth * targetW);
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(video, 0, 0, targetW, targetH);
        const base64 = canvas.toDataURL("image/jpeg", 0.72).split(",")[1];
        if (!base64) return;
        if (direct) {
          direct.sendVideo(base64);
        } else if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ video: base64 }));
        }
      }, 1e3);
    },
    [stopCameraTracks]
  );
  const openLiveConnection = reactExports.useCallback(
    (isRetry) => {
      clearReconnectTimer();
      closeTransportOnly();
      if (!mountedRef.current || intentionalCloseRef.current) return;
      setStatus(isRetry ? "reconnecting" : "connecting");
      if (!isRetry) setErrorMsg(null);
      let receivedFatalError = false;
      const scheduleReconnect = (fallbackReason) => {
        if (!mountedRef.current || intentionalCloseRef.current || receivedFatalError) return;
        if (reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
          const attempt = reconnectAttemptsRef.current + 1;
          reconnectAttemptsRef.current = attempt;
          const delayMs = attempt === 1 ? 1e3 : attempt === 2 ? 2500 : 5e3;
          setStatus("reconnecting");
          reconnectTimerRef.current = window.setTimeout(() => {
            openLiveConnection(true);
          }, delayMs);
        } else {
          setStatus("error");
          setErrorMsg(fallbackReason);
          haptics.error();
        }
      };
      const savedApiKey = getCustomApiKey();
      const latestMemoryContext = memoryContextRef.current;
      const lockedLanguage = getLockedAssistantLanguage();
      const handleCameraInputTranscript = (text) => {
        const merged = `${recentInputTranscriptRef.current}${text}`.slice(-200);
        recentInputTranscriptRef.current = merged;
        const detected = detectLanguageSwitchCommand(merged);
        if ((detected == null ? void 0 : detected.kind) === "switch") {
          setLockedAssistantLanguage(detected.language);
          recentInputTranscriptRef.current = "";
        }
      };
      const executeCameraTools = async (calls) => {
        const responses = [];
        for (const call of calls) {
          const name = call.name || "set_assistant_language";
          const result = await executeAutomationAction(name, call.args || {});
          responses.push({
            ...call.id ? { id: call.id } : {},
            name,
            response: result.response
          });
        }
        return responses;
      };
      if (savedApiKey) {
        connectTimeoutRef.current = window.setTimeout(() => {
          connectTimeoutRef.current = null;
          if (!sessionReadyRef.current) {
            closeTransportOnly();
            scheduleReconnect("Camera connection timed out. Please retry.");
          }
        }, 12e3);
        void connectDirectLiveSession({
          apiKey: savedApiKey,
          mode: "camera",
          memoryContext: latestMemoryContext,
          language: lockedLanguage,
          callbacks: {
            onConnected: () => {
              if (!mountedRef.current || intentionalCloseRef.current) return;
              clearConnectTimeout();
              sessionReadyRef.current = true;
              reconnectAttemptsRef.current = 0;
              setStatus("connected");
              setErrorMsg(null);
              haptics.success();
            },
            onAudio: (data) => {
              var _a;
              if (mountedRef.current) {
                (_a = audioEngineRef.current) == null ? void 0 : _a.enqueueOutputChunk(data);
              }
            },
            onInterrupted: () => {
              var _a;
              if (mountedRef.current) {
                (_a = audioEngineRef.current) == null ? void 0 : _a.interrupt();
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
                var _a;
                if (!mountedRef.current || intentionalCloseRef.current) return;
                (_a = directSessionRef.current) == null ? void 0 : _a.sendToolResponse(functionResponses);
              });
            },
            onError: (msg) => {
              if (!mountedRef.current) return;
              clearConnectTimeout();
              sessionReadyRef.current = false;
              receivedFatalError = true;
              setStatus("error");
              setErrorMsg(msg || "Live camera session failed.");
              haptics.error();
            },
            onClose: (reason) => {
              if (!mountedRef.current || intentionalCloseRef.current) return;
              clearConnectTimeout();
              sessionReadyRef.current = false;
              if (reason && isFatalLiveReason(reason)) {
                receivedFatalError = true;
                setStatus("error");
                setErrorMsg(reason);
                haptics.error();
              } else {
                scheduleReconnect(reason || "Camera session closed. Tap Retry to reconnect.");
              }
            }
          }
        }).then((controller) => {
          if (!mountedRef.current || intentionalCloseRef.current) {
            controller.close();
            return;
          }
          directSessionRef.current = controller;
        }).catch((err) => {
          if (!mountedRef.current || intentionalCloseRef.current) return;
          clearConnectTimeout();
          sessionReadyRef.current = false;
          receivedFatalError = true;
          setStatus("error");
          setErrorMsg(err instanceof Error ? err.message : "Live camera session failed.");
          haptics.error();
        });
        return;
      }
      const memParam = (latestMemoryContext == null ? void 0 : latestMemoryContext.trim()) ? `&memory=${encodeURIComponent(latestMemoryContext.trim().slice(0, 1200))}` : "";
      const langParam = `&lang=${encodeURIComponent(lockedLanguage)}`;
      const ws = new WebSocket(resolveWsUrl(`/api/live?mode=camera${langParam}${memParam}`));
      wsRef.current = ws;
      connectTimeoutRef.current = window.setTimeout(() => {
        connectTimeoutRef.current = null;
        if (!sessionReadyRef.current && ws.readyState !== WebSocket.CLOSED) {
          try {
            ws.close();
          } catch {
          }
          scheduleReconnect(
            "Live WebSocket bridge is unavailable here. Add your Gemini API key in Settings to use Live Camera on Vercel."
          );
        }
      }, 1e4);
      ws.onmessage = (event) => {
        var _a, _b;
        if (!mountedRef.current) return;
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === "connected") {
            clearConnectTimeout();
            sessionReadyRef.current = true;
            reconnectAttemptsRef.current = 0;
            setStatus("connected");
            setErrorMsg(null);
            haptics.success();
          } else if (msg.type === "audio" && msg.data) {
            (_a = audioEngineRef.current) == null ? void 0 : _a.enqueueOutputChunk(msg.data);
          } else if (msg.type === "interrupted") {
            (_b = audioEngineRef.current) == null ? void 0 : _b.interrupt();
          } else if (msg.type === "input_transcript" && msg.text) {
            handleCameraInputTranscript(msg.text);
          } else if (msg.type === "output_transcript" && msg.text) {
            setCaption((prev) => `${prev}${msg.text}`.slice(-220));
          } else if (msg.type === "tool_call" && Array.isArray(msg.calls)) {
            void executeCameraTools(msg.calls).then((functionResponses) => {
              if (!mountedRef.current || intentionalCloseRef.current) return;
              if (ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({ type: "tool_response", functionResponses }));
              }
            });
          } else if (msg.type === "error") {
            clearConnectTimeout();
            sessionReadyRef.current = false;
            receivedFatalError = true;
            setStatus("error");
            setErrorMsg(msg.message || "Live camera session failed.");
            haptics.error();
          } else if (msg.type === "closed") {
            clearConnectTimeout();
            sessionReadyRef.current = false;
            scheduleReconnect("Camera session closed. Tap Retry to reconnect.");
          }
        } catch {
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
          "Live camera server unavailable. Add your Gemini API key in Settings to enable Live Camera on Vercel."
        );
      };
    },
    [clearConnectTimeout, clearReconnectTimer, closeTransportOnly]
  );
  const startSession = reactExports.useCallback(async () => {
    intentionalCloseRef.current = false;
    reconnectAttemptsRef.current = 0;
    clearReconnectTimer();
    stopCameraTracks();
    closeTransportOnly();
    if (audioEngineRef.current) {
      audioEngineRef.current.dispose();
      audioEngineRef.current = null;
    }
    setStatus("connecting");
    setErrorMsg(null);
    setCaption("");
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
      const message = err instanceof DOMException && err.name === "NotAllowedError" ? "Camera or microphone permission was denied. Please enable access to use Live Camera." : err instanceof Error ? err.message : "Unable to start live camera.";
      setStatus("error");
      setErrorMsg(message);
      haptics.error();
    }
  }, [clearReconnectTimer, stopCameraTracks, closeTransportOnly, startCameraFeed, openLiveConnection, cleanupAll]);
  reactExports.useEffect(() => {
    mountedRef.current = true;
    void startSession();
    return () => {
      mountedRef.current = false;
      cleanupAll();
    };
  }, [startSession, cleanupAll]);
  const handleToggleTorch = async () => {
    var _a;
    if (facingModeRef.current !== "environment" || torchBusy) return;
    haptics.light();
    const nextOn = !torchEnabledRef.current;
    setTorchBusy(true);
    let toggled = false;
    const videoTrack = (_a = cameraStreamRef.current) == null ? void 0 : _a.getVideoTracks()[0];
    if (videoTrack && videoTrack.readyState === "live") {
      try {
        await videoTrack.applyConstraints({
          advanced: [{ torch: nextOn }]
        });
        torchUsedNativeFallbackRef.current = false;
        toggled = true;
      } catch {
        toggled = false;
      }
    }
    if (!toggled && isNativeApp()) {
      try {
        const res = await executeAutomationAction("android_system_control", {
          command: nextOn ? "flashlight_on" : "flashlight_off"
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
    const nextMode = facingModeRef.current === "environment" ? "user" : "environment";
    facingModeRef.current = nextMode;
    setFacingMode(nextMode);
    try {
      await startCameraFeed(nextMode);
    } catch {
      setErrorMsg("Unable to switch camera on this device.");
    }
  };
  const handleToggleMute = () => {
    var _a;
    haptics.light();
    const next = !isMuted;
    isMutedRef.current = next;
    setIsMuted(next);
    (_a = audioEngineRef.current) == null ? void 0 : _a.setMuted(next);
  };
  const handleCaptureSnapshot = () => {
    var _a;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.videoWidth === 0) return;
    haptics.success();
    const w = Math.min(1024, video.videoWidth);
    const h = Math.round(video.videoHeight / video.videoWidth * w);
    canvas.width = w;
    canvas.height = h;
    (_a = canvas.getContext("2d")) == null ? void 0 : _a.drawImage(video, 0, 0, w, h);
    const base64 = canvas.toDataURL("image/jpeg", 0.85).split(",")[1];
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
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    motion.div,
    {
      initial: { opacity: 0, scale: 0.985 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.985 },
      transition: { duration: 0.26, ease: EASE_OUT_EXPO },
      className: "fixed inset-0 z-[100] bg-[#181512] text-white flex flex-col justify-between overflow-hidden",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "video",
          {
            ref: videoRef,
            muted: true,
            playsInline: true,
            autoPlay: true,
            className: `absolute inset-0 w-full h-full object-cover ${facingMode === "user" ? "-scale-x-100" : ""}`
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("canvas", { ref: canvasRef, className: "hidden" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/75 via-black/35 to-transparent pointer-events-none" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-x-0 bottom-0 h-60 bg-gradient-to-t from-black/85 via-black/45 to-transparent pointer-events-none" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "relative z-10 pt-safe px-4 py-3 flex items-center justify-between", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            motion.button,
            {
              type: "button",
              whileTap: { scale: 0.92 },
              transition: SPRING_SNAPPY,
              onClick: handleClose,
              "aria-label": "Close live camera",
              className: "min-h-[44px] min-w-[44px] rounded-full clay-btn-soft text-[#1F1B18] dark:text-[#F4EEE6] flex items-center justify-center",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 20 })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-semibold tracking-wide text-[#FFFDF9] drop-shadow-sm", children: status === "connected" ? "Live Camera · Listening" : status === "reconnecting" ? "Reconnecting..." : status === "connecting" ? "Connecting camera..." : "Camera paused" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              motion.button,
              {
                type: "button",
                whileTap: facingMode === "environment" && torchSupported ? { scale: 0.92 } : void 0,
                transition: SPRING_SNAPPY,
                onClick: () => void handleToggleTorch(),
                disabled: facingMode !== "environment" || !torchSupported || torchBusy,
                "aria-label": torchEnabled ? "Turn flashlight off" : "Turn flashlight on",
                "aria-pressed": torchEnabled,
                className: `min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center transition-colors ${torchEnabled ? "clay-btn-primary text-white shadow-[0_0_20px_rgba(240,122,91,0.55)]" : facingMode === "environment" && torchSupported ? "clay-btn-soft text-[#1F1B18] dark:text-[#F4EEE6]" : "clay-btn-soft opacity-45 cursor-not-allowed text-[#6B6259] dark:text-[#9A8E80]"}`,
                children: torchEnabled ? /* @__PURE__ */ jsxRuntimeExports.jsx(Flashlight, { size: 19 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(FlashlightOff, { size: 19 })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              motion.button,
              {
                type: "button",
                whileTap: { scale: 0.92, rotate: 180 },
                transition: SPRING_SNAPPY,
                onClick: handleFlipCamera,
                "aria-label": "Flip camera",
                className: "min-h-[44px] min-w-[44px] rounded-full clay-btn-soft text-[#1F1B18] dark:text-[#F4EEE6] flex items-center justify-center",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(SwitchCamera, { size: 20 })
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: status === "error" && /* @__PURE__ */ jsxRuntimeExports.jsx(
          motion.div,
          {
            initial: { opacity: 0, y: 14, scale: 0.96 },
            animate: { opacity: 1, y: 0, scale: 1 },
            exit: { opacity: 0, y: 8, scale: 0.96 },
            transition: { duration: 0.26, ease: EASE_OUT_EXPO },
            className: "relative z-20 px-6 my-auto",
            children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "max-w-xs mx-auto rounded-3xl clay-card p-6 text-center space-y-4", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-base font-display font-semibold text-[#1F1B18] dark:text-[#F4EEE6]", children: "Camera unavailable" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-[#6B6259] dark:text-[#A89C8E] leading-relaxed", children: errorMsg }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-2.5 pt-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: handleClose,
                    className: "flex-1 min-h-[46px] rounded-2xl clay-btn-soft text-sm font-medium text-[#1F1B18] dark:text-[#F4EEE6]",
                    children: "Close"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      haptics.medium();
                      void startSession();
                    },
                    className: "flex-1 min-h-[46px] rounded-2xl clay-btn-primary text-sm font-semibold flex items-center justify-center gap-1.5",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(RotateCcw, { size: 15 }),
                      "Retry"
                    ]
                  }
                )
              ] })
            ] })
          }
        ) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("footer", { className: "relative z-10 pb-safe px-5 pb-7 pt-4 space-y-5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: caption && status === "connected" && /* @__PURE__ */ jsxRuntimeExports.jsx(
            motion.div,
            {
              initial: { opacity: 0, y: 10, scale: 0.98 },
              animate: { opacity: 1, y: 0, scale: 1 },
              exit: { opacity: 0, y: 6, scale: 0.98 },
              transition: { duration: 0.22, ease: EASE_OUT_EXPO },
              className: "max-w-md mx-auto rounded-3xl bg-[#FCFBF8]/95 dark:bg-[#231E1A]/95 text-[#1F1B18] dark:text-[#F4EEE6] shadow-xl px-4 py-3 border border-white/80 dark:border-[#3D342C]/80",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-medium leading-relaxed", children: caption })
            }
          ) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "max-w-xs mx-auto flex items-center justify-around", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              motion.button,
              {
                type: "button",
                whileTap: { scale: 0.92 },
                transition: SPRING_SNAPPY,
                onClick: handleToggleMute,
                "aria-label": isMuted ? "Unmute microphone" : "Mute microphone",
                className: "flex flex-col items-center gap-1.5",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "span",
                    {
                      className: `w-14 h-14 rounded-full flex items-center justify-center ${isMuted ? "clay-btn-primary" : "clay-btn-soft text-[#1F1B18] dark:text-[#F4EEE6]"}`,
                      children: isMuted ? /* @__PURE__ */ jsxRuntimeExports.jsx(MicOff, { size: 20 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Mic, { size: 20 })
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] font-medium text-white/90", children: isMuted ? "Unmute" : "Mute" })
                ]
              }
            ),
            onCaptureToChat && /* @__PURE__ */ jsxRuntimeExports.jsxs(
              motion.button,
              {
                type: "button",
                whileTap: { scale: 0.9 },
                transition: SPRING_SNAPPY,
                onClick: handleCaptureSnapshot,
                "aria-label": "Capture photo to chat",
                className: "flex flex-col items-center gap-1.5",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "w-16 h-16 rounded-full clay-btn-primary flex items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Aperture, { size: 26 }) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] text-white font-semibold", children: "Ask Photo" })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              motion.button,
              {
                type: "button",
                whileTap: { scale: 0.92 },
                transition: SPRING_SNAPPY,
                onClick: handleClose,
                "aria-label": "End live camera session",
                className: "flex flex-col items-center gap-1.5",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "w-14 h-14 rounded-full clay-btn-danger flex items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(PhoneOff, { size: 20 }) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] font-medium text-white/90", children: "End" })
                ]
              }
            )
          ] })
        ] })
      ]
    }
  );
};
export {
  LiveVisionMode
};
