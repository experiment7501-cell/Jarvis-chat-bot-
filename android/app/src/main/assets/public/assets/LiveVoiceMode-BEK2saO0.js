import { r as reactExports, j as jsxRuntimeExports, m as motion, A as AnimatePresence } from "./vendor-motion-CMWHd819.js";
import { L as LiveAudioEngine } from "./liveAudioEngine-BOj3EshB.js";
import { i as isNativeApp, s as stopNativeScreenShare, h as haptics, a as startNativeScreenShare, e as executeAutomationAction, b as isSafeNativeLaunchUri, c as stopSpokenReply, d as setNativeHandsFreeBackgroundService, g as getCustomApiKey, f as getLockedAssistantLanguage, j as connectDirectLiveSession, r as resolveWsUrl, k as detectLanguageSwitchCommand, l as setLockedAssistantLanguage, p as playWakeAcknowledgementTone, m as subscribeNativeScreenFrames, n as subscribeNativeScreenShareState, o as getAutoScreenVisionEnabled, q as checkNativeAccessibilityEnabled, E as EASE_OUT_EXPO, J as JarvisMark, S as SPRING_SNAPPY, t as formatActionDisplayLabel, u as createStreamingSpeechSession, v as streamChat } from "./index-CUf8duqN.js";
import { K as Captions, N as ChevronDown, g as RotateCcw, Z as Zap, n as Settings, U as Users, E as ExternalLink, M as MicOff, a as Mic, O as Monitor, Q as MonitorOff, Y as PhoneOff, b as Camera } from "./vendor-icons-jsg86_wm.js";
import "./vendor-genai-DDA1pPv0.js";
import "./vendor-markdown-ByIrXuz_.js";
function getSpeechRecognitionCtor() {
  if (typeof window === "undefined") return null;
  const w = window;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}
const LiveVoiceMode = ({
  memoryContext,
  voiceEngine = "piper",
  autoStartedFromUrl = false,
  presentationMode = "fullscreen",
  paused = false,
  backgroundKeepAlive = false,
  muteToggleSignal = 0,
  interruptSignal = 0,
  unlockAudioSignal = 0,
  onStatusSnapshot,
  onScheduleTimer,
  onOpenSettings,
  onOpenContacts,
  onClose,
  onEndCall,
  onSwitchToCamera
}) => {
  const [status, setStatus] = reactExports.useState(paused ? "paused" : "connecting");
  const [transportMode, setTransportMode] = reactExports.useState("live_api");
  const [errorMsg, setErrorMsg] = reactExports.useState(null);
  const [isMuted, setIsMuted] = reactExports.useState(false);
  const [showCaptions, setShowCaptions] = reactExports.useState(true);
  const [elapsedSeconds, setElapsedSeconds] = reactExports.useState(0);
  const [inputLevel, setInputLevel] = reactExports.useState(0);
  const [outputLevel, setOutputLevel] = reactExports.useState(0);
  const [userCaption, setUserCaption] = reactExports.useState("");
  const [aiCaption, setAiCaption] = reactExports.useState("");
  const [needsGestureOverlay, setNeedsGestureOverlay] = reactExports.useState(false);
  const [toolStatusBanner, setToolStatusBanner] = reactExports.useState(null);
  const [pendingLaunchAction, setPendingLaunchAction] = reactExports.useState(
    null
  );
  const [isScreenSharing, setIsScreenSharing] = reactExports.useState(false);
  const [screenShareMode, setScreenShareMode] = reactExports.useState("none");
  const wsRef = reactExports.useRef(null);
  const directSessionRef = reactExports.useRef(null);
  const audioEngineRef = reactExports.useRef(null);
  const webScreenStreamRef = reactExports.useRef(null);
  const webScreenVideoRef = reactExports.useRef(null);
  const webScreenTimerRef = reactExports.useRef(null);
  const nativeScreenStartedByCallRef = reactExports.useRef(false);
  const mountedRef = reactExports.useRef(true);
  const intentionalCloseRef = reactExports.useRef(false);
  const sessionReadyRef = reactExports.useRef(false);
  const isMutedRef = reactExports.useRef(false);
  const connectTimeoutRef = reactExports.useRef(null);
  const toolBannerTimerRef = reactExports.useRef(null);
  const launchActionTimerRef = reactExports.useRef(null);
  const lastMeterUpdateRef = reactExports.useRef(0);
  const lastInputMeterUpdateRef = reactExports.useRef(0);
  const memoryContextRef = reactExports.useRef(memoryContext);
  const voiceEngineRef = reactExports.useRef(voiceEngine);
  const onScheduleTimerRef = reactExports.useRef(onScheduleTimer);
  const onOpenSettingsRef = reactExports.useRef(onOpenSettings);
  const onOpenContactsRef = reactExports.useRef(onOpenContacts);
  const onStatusSnapshotRef = reactExports.useRef(onStatusSnapshot);
  const latestUserUtteranceRef = reactExports.useRef("");
  const pausedRef = reactExports.useRef(paused);
  const presentationModeRef = reactExports.useRef(presentationMode);
  const resumeTimerRef = reactExports.useRef(null);
  const hasEverStartedRef = reactExports.useRef(false);
  const prevMuteSignalRef = reactExports.useRef(muteToggleSignal);
  const prevInterruptSignalRef = reactExports.useRef(interruptSignal);
  const prevUnlockSignalRef = reactExports.useRef(unlockAudioSignal);
  const speechLoopActiveRef = reactExports.useRef(false);
  const loopRecRef = reactExports.useRef(null);
  const loopRecRunningRef = reactExports.useRef(false);
  const loopTurnInProgressRef = reactExports.useRef(false);
  const loopHistoryRef = reactExports.useRef([]);
  const loopChatAbortRef = reactExports.useRef(null);
  const loopSilenceTimerRef = reactExports.useRef(null);
  const loopRestartTimerRef = reactExports.useRef(null);
  const loopOutputMeterIntervalRef = reactExports.useRef(null);
  const loopInterimTextRef = reactExports.useRef("");
  const latestScreenFrameRef = reactExports.useRef(null);
  const isScreenSharingRef = reactExports.useRef(false);
  const dispatchSpokenTurnRef = reactExports.useRef(null);
  reactExports.useEffect(() => {
    isScreenSharingRef.current = isScreenSharing;
  }, [isScreenSharing]);
  reactExports.useEffect(() => {
    memoryContextRef.current = memoryContext;
  }, [memoryContext]);
  reactExports.useEffect(() => {
    voiceEngineRef.current = voiceEngine;
  }, [voiceEngine]);
  reactExports.useEffect(() => {
    onStatusSnapshotRef.current = onStatusSnapshot;
  }, [onStatusSnapshot]);
  reactExports.useEffect(() => {
    presentationModeRef.current = presentationMode;
  }, [presentationMode]);
  reactExports.useEffect(() => {
    onScheduleTimerRef.current = onScheduleTimer;
    onOpenSettingsRef.current = onOpenSettings;
    onOpenContactsRef.current = onOpenContacts;
  }, [onScheduleTimer, onOpenSettings, onOpenContacts]);
  const setOutputLevelThrottled = reactExports.useCallback((lvl) => {
    const now = performance.now();
    if (lvl === 0 || now - lastMeterUpdateRef.current >= 65) {
      lastMeterUpdateRef.current = now;
      if (mountedRef.current) setOutputLevel(lvl);
    }
  }, []);
  const setInputLevelThrottled = reactExports.useCallback((lvl) => {
    if (presentationModeRef.current === "background") return;
    const now = performance.now();
    if (lvl === 0 || now - lastInputMeterUpdateRef.current >= 65) {
      lastInputMeterUpdateRef.current = now;
      if (mountedRef.current) setInputLevel(lvl);
    }
  }, []);
  const showTransientToolBanner = reactExports.useCallback((text) => {
    if (!mountedRef.current) return;
    setToolStatusBanner(text);
    if (toolBannerTimerRef.current !== null) {
      window.clearTimeout(toolBannerTimerRef.current);
    }
    toolBannerTimerRef.current = window.setTimeout(() => {
      toolBannerTimerRef.current = null;
      if (mountedRef.current) {
        setToolStatusBanner(null);
      }
    }, 5200);
  }, []);
  const pushVideoFrameToLiveSession = reactExports.useCallback((imageBase64) => {
    if (!imageBase64 || !sessionReadyRef.current || speechLoopActiveRef.current) return;
    if (directSessionRef.current) {
      directSessionRef.current.sendVideo(imageBase64);
      return;
    }
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify({ video: imageBase64 }));
      } catch {
      }
    }
  }, []);
  const stopWebScreenShare = reactExports.useCallback(() => {
    if (webScreenTimerRef.current !== null) {
      window.clearInterval(webScreenTimerRef.current);
      webScreenTimerRef.current = null;
    }
    if (webScreenStreamRef.current) {
      webScreenStreamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
        }
      });
      webScreenStreamRef.current = null;
    }
    if (webScreenVideoRef.current) {
      try {
        webScreenVideoRef.current.srcObject = null;
      } catch {
      }
      webScreenVideoRef.current = null;
    }
  }, []);
  const stopAnyScreenShare = reactExports.useCallback(async () => {
    stopWebScreenShare();
    if (isNativeApp()) {
      nativeScreenStartedByCallRef.current = false;
      await stopNativeScreenShare();
    }
    if (mountedRef.current) {
      setIsScreenSharing(false);
      setScreenShareMode("none");
    }
  }, [stopWebScreenShare]);
  const toggleScreenShare = reactExports.useCallback(async () => {
    var _a;
    haptics.medium();
    if (isScreenSharing) {
      await stopAnyScreenShare();
      showTransientToolBanner("Screen sharing stopped");
      return;
    }
    if (isNativeApp()) {
      const res = await startNativeScreenShare("auto", 1400);
      if (res.success && mountedRef.current) {
        nativeScreenStartedByCallRef.current = true;
        setIsScreenSharing(true);
        setScreenShareMode(
          res.mode === "media_projection" ? "media_projection" : "accessibility"
        );
        showTransientToolBanner("Live Screen Vision active");
        haptics.success();
      } else {
        showTransientToolBanner(res.message || "Enable Screen Control or allow screen capture");
        haptics.error();
      }
      return;
    }
    if (!((_a = navigator.mediaDevices) == null ? void 0 : _a.getDisplayMedia)) {
      showTransientToolBanner("Screen sharing is not supported in this browser");
      haptics.error();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 2, max: 5 }, width: { ideal: 1280 } },
        audio: false
      });
      if (!mountedRef.current || intentionalCloseRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      webScreenStreamRef.current = stream;
      const video = document.createElement("video");
      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      webScreenVideoRef.current = video;
      await video.play();
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      const captureAndSend = () => {
        if (!ctx || !video.videoWidth || !video.videoHeight) return;
        const maxW = 960;
        const scale = Math.min(1, maxW / video.videoWidth);
        canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
        canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
        const comma = dataUrl.indexOf(",");
        if (comma > 0) {
          pushVideoFrameToLiveSession(dataUrl.slice(comma + 1));
        }
      };
      const track = stream.getVideoTracks()[0];
      if (track) {
        track.onended = () => {
          stopWebScreenShare();
          if (mountedRef.current) {
            setIsScreenSharing(false);
            setScreenShareMode("none");
          }
        };
      }
      setIsScreenSharing(true);
      setScreenShareMode("web");
      showTransientToolBanner("Live PC Screen sharing active");
      haptics.success();
      captureAndSend();
      webScreenTimerRef.current = window.setInterval(captureAndSend, 1500);
    } catch {
      stopWebScreenShare();
      showTransientToolBanner("Screen sharing cancelled");
    }
  }, [isScreenSharing, stopAnyScreenShare, showTransientToolBanner, pushVideoFrameToLiveSession, stopWebScreenShare]);
  const executeLiveToolCalls = reactExports.useCallback(
    async (calls) => {
      const responses = [];
      for (const call of calls) {
        const callName = call.name || "unknown_tool";
        const callArgs = call.args || {};
        const label = formatActionDisplayLabel(callName);
        showTransientToolBanner(`Executing ${label}...`);
        haptics.medium();
        const execResult = await executeAutomationAction(callName, callArgs, {
          onScheduleTimer: (durationSeconds, labelText) => {
            var _a;
            (_a = onScheduleTimerRef.current) == null ? void 0 : _a.call(onScheduleTimerRef, durationSeconds, labelText);
          },
          onOpenContacts: (query) => {
            var _a;
            (_a = onOpenContactsRef.current) == null ? void 0 : _a.call(onOpenContactsRef, query);
          },
          userUtterance: latestUserUtteranceRef.current
        });
        if (execResult.inlineImageBase64) {
          pushVideoFrameToLiveSession(execResult.inlineImageBase64);
        }
        showTransientToolBanner(`${label}: ${execResult.summary}`);
        const launchAct = execResult.launchAction;
        const isInAppLaunch = (launchAct == null ? void 0 : launchAct.actionType) === "open_settings" || (launchAct == null ? void 0 : launchAct.actionType) === "open_contacts";
        const shouldShowLaunchButton = Boolean(launchAct) && (isInAppLaunch || (launchAct == null ? void 0 : launchAct.requiresTap) !== false && isSafeNativeLaunchUri(launchAct == null ? void 0 : launchAct.uri));
        if (launchAct && shouldShowLaunchButton) {
          setPendingLaunchAction(launchAct);
          if (launchActionTimerRef.current !== null) {
            window.clearTimeout(launchActionTimerRef.current);
          }
          launchActionTimerRef.current = window.setTimeout(() => {
            launchActionTimerRef.current = null;
            if (mountedRef.current) {
              setPendingLaunchAction(null);
            }
          }, 15e3);
        }
        if (execResult.ok) {
          haptics.success();
        } else {
          haptics.error();
        }
        responses.push({
          id: call.id,
          name: callName,
          response: {
            ...execResult.response,
            status: execResult.ok ? execResult.response.status || "executed" : execResult.response.status || "failed",
            result: execResult.summary
          },
          ...execResult.inlineImageBase64 ? { inlineImageBase64: execResult.inlineImageBase64 } : {}
        });
      }
      return responses;
    },
    [showTransientToolBanner, pushVideoFrameToLiveSession]
  );
  const clearConnectTimeout = reactExports.useCallback(() => {
    if (connectTimeoutRef.current !== null) {
      window.clearTimeout(connectTimeoutRef.current);
      connectTimeoutRef.current = null;
    }
  }, []);
  const clearLoopTimers = reactExports.useCallback(() => {
    if (loopSilenceTimerRef.current !== null) {
      window.clearTimeout(loopSilenceTimerRef.current);
      loopSilenceTimerRef.current = null;
    }
    if (loopRestartTimerRef.current !== null) {
      window.clearTimeout(loopRestartTimerRef.current);
      loopRestartTimerRef.current = null;
    }
    if (loopOutputMeterIntervalRef.current !== null) {
      window.clearInterval(loopOutputMeterIntervalRef.current);
      loopOutputMeterIntervalRef.current = null;
    }
    if (toolBannerTimerRef.current !== null) {
      window.clearTimeout(toolBannerTimerRef.current);
      toolBannerTimerRef.current = null;
    }
    if (launchActionTimerRef.current !== null) {
      window.clearTimeout(launchActionTimerRef.current);
      launchActionTimerRef.current = null;
    }
  }, []);
  const stopLoopRecognition = reactExports.useCallback(() => {
    var _a;
    if (loopSilenceTimerRef.current !== null) {
      window.clearTimeout(loopSilenceTimerRef.current);
      loopSilenceTimerRef.current = null;
    }
    if (loopRestartTimerRef.current !== null) {
      window.clearTimeout(loopRestartTimerRef.current);
      loopRestartTimerRef.current = null;
    }
    const rec = loopRecRef.current;
    if (rec) {
      try {
        rec.onstart = null;
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        (_a = rec.abort) == null ? void 0 : _a.call(rec);
      } catch {
      }
      loopRecRef.current = null;
    }
    loopRecRunningRef.current = false;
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
  const suspendForPause = reactExports.useCallback(() => {
    var _a;
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
    const wasSpeakingInLoop = speechLoopActiveRef.current && loopTurnInProgressRef.current;
    intentionalCloseRef.current = true;
    speechLoopActiveRef.current = false;
    loopTurnInProgressRef.current = false;
    clearLoopTimers();
    stopLoopRecognition();
    (_a = loopChatAbortRef.current) == null ? void 0 : _a.abort();
    loopChatAbortRef.current = null;
    if (wasSpeakingInLoop) {
      stopSpokenReply();
    }
    closeTransportOnly();
    if (audioEngineRef.current) {
      audioEngineRef.current.dispose();
      audioEngineRef.current = null;
    }
    if (mountedRef.current) {
      setInputLevel(0);
      setOutputLevel(0);
      setStatus("paused");
    }
  }, [clearLoopTimers, stopLoopRecognition, closeTransportOnly]);
  const cleanupAll = reactExports.useCallback(() => {
    var _a;
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
    const wasSpeakingInLoop = speechLoopActiveRef.current && loopTurnInProgressRef.current;
    intentionalCloseRef.current = true;
    speechLoopActiveRef.current = false;
    loopTurnInProgressRef.current = false;
    clearLoopTimers();
    stopLoopRecognition();
    stopWebScreenShare();
    if (isNativeApp() && nativeScreenStartedByCallRef.current) {
      nativeScreenStartedByCallRef.current = false;
      void stopNativeScreenShare();
    }
    (_a = loopChatAbortRef.current) == null ? void 0 : _a.abort();
    loopChatAbortRef.current = null;
    if (wasSpeakingInLoop) {
      stopSpokenReply();
    }
    closeTransportOnly();
    if (audioEngineRef.current) {
      audioEngineRef.current.dispose();
      audioEngineRef.current = null;
    }
  }, [clearLoopTimers, stopLoopRecognition, stopWebScreenShare, closeTransportOnly]);
  const startSpeechLoopListening = reactExports.useCallback(() => {
    var _a;
    if (!mountedRef.current || intentionalCloseRef.current || !speechLoopActiveRef.current || isMutedRef.current || loopTurnInProgressRef.current) {
      return;
    }
    const dispatchSpokenTurn = async (spokenText) => {
      const cleaned = spokenText.trim();
      if (!cleaned || !mountedRef.current || intentionalCloseRef.current || !speechLoopActiveRef.current || loopTurnInProgressRef.current) {
        return;
      }
      loopTurnInProgressRef.current = true;
      loopInterimTextRef.current = "";
      stopLoopRecognition();
      if (isNativeApp() && document.visibilityState === "hidden") {
        void setNativeHandsFreeBackgroundService(true, "JARVIS speaking...", false, true);
      }
      setInputLevel(0);
      latestUserUtteranceRef.current = cleaned;
      setUserCaption(cleaned);
      setAiCaption("");
      const langCmd = detectLanguageSwitchCommand(cleaned);
      if ((langCmd == null ? void 0 : langCmd.kind) === "switch") {
        setLockedAssistantLanguage(langCmd.language);
      }
      const controller = new AbortController();
      loopChatAbortRef.current = controller;
      const userParts = [{ text: cleaned }];
      if (isScreenSharingRef.current && latestScreenFrameRef.current) {
        userParts.push({
          inlineData: {
            mimeType: "image/jpeg",
            data: latestScreenFrameRef.current
          }
        });
      }
      const userTurn = {
        role: "user",
        parts: userParts
      };
      const turnsForCall = [...loopHistoryRef.current.slice(-6), userTurn];
      let replyText = "";
      let detectedToolCalls = [];
      const startMeter = () => {
        if (loopOutputMeterIntervalRef.current !== null) return;
        loopOutputMeterIntervalRef.current = window.setInterval(() => {
          if (mountedRef.current) {
            setOutputLevel(0.28 + Math.random() * 0.42);
          }
        }, 110);
      };
      const stopMeter = () => {
        if (loopOutputMeterIntervalRef.current !== null) {
          window.clearInterval(loopOutputMeterIntervalRef.current);
          loopOutputMeterIntervalRef.current = null;
        }
        if (mountedRef.current) {
          setOutputLevel(0);
        }
      };
      const streamingSpeech = createStreamingSpeechSession(voiceEngineRef.current, {
        onStartSpeaking: startMeter,
        onStopSpeaking: stopMeter
      });
      try {
        await streamChat({
          contents: turnsForCall,
          enableSearch: false,
          enableHardwareTools: true,
          memoryContext: memoryContextRef.current,
          language: getLockedAssistantLanguage(),
          signal: controller.signal,
          onDelta: (chunk) => {
            if (!mountedRef.current || intentionalCloseRef.current) return;
            replyText += chunk;
            setAiCaption(replyText.slice(-260));
            streamingSpeech.pushStreamingText(replyText);
          },
          onToolCall: (calls) => {
            detectedToolCalls = [...detectedToolCalls, ...calls];
          }
        });
        if (!mountedRef.current || intentionalCloseRef.current || controller.signal.aborted) {
          streamingSpeech.cancel();
          return;
        }
        if (detectedToolCalls.length > 0) {
          const functionResponses = await executeLiveToolCalls(detectedToolCalls);
          const modelCallParts = [];
          if (replyText.trim()) {
            modelCallParts.push({ text: replyText.trim() });
          }
          for (const call of detectedToolCalls) {
            modelCallParts.push({
              functionCall: {
                id: call.id,
                name: call.name,
                args: call.args || {}
              }
            });
          }
          const functionResponseParts = [];
          for (const fr of functionResponses) {
            functionResponseParts.push({
              functionResponse: {
                id: fr.id,
                name: fr.name,
                response: fr.response
              }
            });
            if (fr.inlineImageBase64) {
              functionResponseParts.push({
                inlineData: {
                  mimeType: "image/jpeg",
                  data: fr.inlineImageBase64
                }
              });
            }
          }
          const followUpContents = [
            ...turnsForCall,
            { role: "model", parts: modelCallParts },
            { role: "user", parts: functionResponseParts }
          ];
          await streamChat({
            contents: followUpContents,
            enableSearch: false,
            enableHardwareTools: true,
            memoryContext: memoryContextRef.current,
            language: getLockedAssistantLanguage(),
            signal: controller.signal,
            onDelta: (chunk) => {
              if (!mountedRef.current || intentionalCloseRef.current) return;
              replyText += (replyText && !replyText.endsWith(" ") ? " " : "") + chunk;
              setAiCaption(replyText.slice(-260));
              streamingSpeech.pushStreamingText(replyText);
            }
          });
          if (!replyText.trim() && functionResponses.length > 0) {
            replyText = `Done sir, ${String(functionResponses[0].response.result || "action completed")}.`;
            setAiCaption(replyText);
            streamingSpeech.pushStreamingText(replyText);
          }
        }
        if (replyText.trim()) {
          loopHistoryRef.current = [
            ...turnsForCall,
            { role: "model", parts: [{ text: replyText.trim() }] }
          ];
          await streamingSpeech.finalizeAndAwait(replyText);
        } else {
          streamingSpeech.cancel();
        }
      } catch {
        streamingSpeech.cancel();
      } finally {
        stopMeter();
        if (loopChatAbortRef.current === controller) {
          loopChatAbortRef.current = null;
        }
        loopTurnInProgressRef.current = false;
        if (mountedRef.current && !intentionalCloseRef.current && speechLoopActiveRef.current && !isMutedRef.current && !pausedRef.current) {
          setUserCaption("");
          if (isNativeApp() && document.visibilityState === "hidden") {
            void setNativeHandsFreeBackgroundService(
              true,
              "JARVIS Continuous Voice Active",
              true,
              true
            );
          } else {
            loopRestartTimerRef.current = window.setTimeout(() => {
              startSpeechLoopListening();
            }, 180);
          }
        }
      }
    };
    dispatchSpokenTurnRef.current = dispatchSpokenTurn;
    if (isNativeApp() && document.visibilityState === "hidden") {
      stopLoopRecognition();
      void setNativeHandsFreeBackgroundService(true, "JARVIS Continuous Voice Active", true, true);
      return;
    }
    const SpeechRec = getSpeechRecognitionCtor();
    if (!SpeechRec) return;
    stopLoopRecognition();
    loopInterimTextRef.current = "";
    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = ((_a = navigator.language) == null ? void 0 : _a.startsWith("hi")) ? "hi-IN" : "en-IN";
    loopRecRef.current = rec;
    rec.onstart = () => {
      loopRecRunningRef.current = true;
      if (mountedRef.current) {
        setNeedsGestureOverlay(false);
      }
    };
    rec.onresult = (event) => {
      var _a2, _b;
      if (!mountedRef.current || isMutedRef.current || loopTurnInProgressRef.current) return;
      let interim = "";
      let finalChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const t = (((_b = (_a2 = event.results[i]) == null ? void 0 : _a2[0]) == null ? void 0 : _b.transcript) || "").trim();
        if (!t) continue;
        if (event.results[i].isFinal) {
          finalChunk += (finalChunk ? " " : "") + t;
        } else {
          interim += (interim ? " " : "") + t;
        }
      }
      const activeText = (finalChunk || interim).trim();
      if (activeText) {
        loopInterimTextRef.current = activeText;
        setUserCaption(activeText.slice(-180));
        setInputLevel(0.25 + Math.min(0.65, activeText.length % 12 * 0.05));
      }
      if (finalChunk) {
        void dispatchSpokenTurn(finalChunk);
        return;
      }
      if (loopSilenceTimerRef.current !== null) {
        window.clearTimeout(loopSilenceTimerRef.current);
      }
      if (activeText) {
        loopSilenceTimerRef.current = window.setTimeout(() => {
          loopSilenceTimerRef.current = null;
          const pending = loopInterimTextRef.current.trim();
          if (pending) {
            void dispatchSpokenTurn(pending);
          }
        }, 1250);
      }
    };
    rec.onerror = (event) => {
      loopRecRunningRef.current = false;
      if (mountedRef.current) setInputLevel(0);
      if (isNativeApp() && document.visibilityState === "hidden" && !isMutedRef.current && !pausedRef.current) {
        void setNativeHandsFreeBackgroundService(true, "JARVIS Continuous Voice Active", true, true);
        return;
      }
      if (autoStartedFromUrl && (event == null ? void 0 : event.error) && (event.error === "not-allowed" || event.error === "aborted")) {
        setNeedsGestureOverlay(true);
      }
    };
    rec.onend = () => {
      loopRecRunningRef.current = false;
      if (mountedRef.current) setInputLevel(0);
      if (!mountedRef.current || intentionalCloseRef.current || !speechLoopActiveRef.current || isMutedRef.current || loopTurnInProgressRef.current) {
        return;
      }
      const pending = loopInterimTextRef.current.trim();
      if (pending) {
        void dispatchSpokenTurn(pending);
        return;
      }
      if (isNativeApp() && document.visibilityState === "hidden") {
        void setNativeHandsFreeBackgroundService(true, "JARVIS Continuous Voice Active", true, true);
        return;
      }
      loopRestartTimerRef.current = window.setTimeout(() => {
        startSpeechLoopListening();
      }, 220);
    };
    try {
      rec.start();
    } catch {
      if (isNativeApp() && document.visibilityState === "hidden") {
        void setNativeHandsFreeBackgroundService(true, "JARVIS Continuous Voice Active", true, true);
      } else if (autoStartedFromUrl && mountedRef.current) {
        setNeedsGestureOverlay(true);
      }
    }
  }, [stopLoopRecognition, executeLiveToolCalls, autoStartedFromUrl]);
  const activateSpeechLoopFallback = reactExports.useCallback(
    (fallbackNotice) => {
      if (!mountedRef.current || intentionalCloseRef.current) return;
      if (speechLoopActiveRef.current) return;
      closeTransportOnly();
      if (audioEngineRef.current) {
        audioEngineRef.current.dispose();
        audioEngineRef.current = null;
      }
      const SpeechRec = getSpeechRecognitionCtor();
      if (!SpeechRec && !isNativeApp()) {
        setStatus("error");
        setErrorMsg(
          fallbackNotice || "Live Voice API is unavailable and SpeechRecognition is not supported in this browser."
        );
        haptics.error();
        return;
      }
      speechLoopActiveRef.current = true;
      sessionReadyRef.current = true;
      setTransportMode("speech_loop");
      setStatus("connected");
      setErrorMsg(null);
      haptics.success();
      window.setTimeout(() => {
        startSpeechLoopListening();
      }, 150);
    },
    [closeTransportOnly, startSpeechLoopListening]
  );
  const openLiveConnection = reactExports.useCallback(() => {
    closeTransportOnly();
    if (!mountedRef.current || intentionalCloseRef.current) return;
    setStatus("connecting");
    setErrorMsg(null);
    const savedApiKey = getCustomApiKey();
    const latestMemoryContext = memoryContextRef.current;
    const lockedLanguage = getLockedAssistantLanguage();
    if (savedApiKey) {
      connectTimeoutRef.current = window.setTimeout(() => {
        connectTimeoutRef.current = null;
        if (!sessionReadyRef.current) {
          activateSpeechLoopFallback();
        }
      }, 5500);
      void connectDirectLiveSession({
        apiKey: savedApiKey,
        mode: "voice",
        memoryContext: latestMemoryContext,
        language: lockedLanguage,
        callbacks: {
          onConnected: () => {
            if (!mountedRef.current || intentionalCloseRef.current) return;
            clearConnectTimeout();
            sessionReadyRef.current = true;
            setTransportMode("live_api");
            setStatus("connected");
            setErrorMsg(null);
            if (presentationModeRef.current === "fullscreen") {
              haptics.success();
            }
          },
          onAudio: (data) => {
            var _a, _b;
            if (!mountedRef.current) return;
            if ((_a = audioEngineRef.current) == null ? void 0 : _a.isAudioSuspended()) {
              setNeedsGestureOverlay(true);
            }
            (_b = audioEngineRef.current) == null ? void 0 : _b.enqueueOutputChunk(data, setOutputLevelThrottled);
          },
          onInterrupted: () => {
            var _a;
            if (!mountedRef.current) return;
            (_a = audioEngineRef.current) == null ? void 0 : _a.interrupt();
            setOutputLevel(0);
          },
          onInputTranscript: (text) => {
            if (mountedRef.current) {
              setUserCaption((prev) => {
                const next = `${prev}${text}`.slice(-180);
                latestUserUtteranceRef.current = next;
                const detected = detectLanguageSwitchCommand(next);
                if ((detected == null ? void 0 : detected.kind) === "switch") {
                  setLockedAssistantLanguage(detected.language);
                }
                return next;
              });
            }
          },
          onOutputTranscript: (text) => {
            if (mountedRef.current) {
              setAiCaption((prev) => `${prev}${text}`.slice(-240));
            }
          },
          onTurnComplete: () => {
            if (mountedRef.current) setUserCaption("");
          },
          onToolCall: (calls) => {
            if (!mountedRef.current || intentionalCloseRef.current) return;
            void executeLiveToolCalls(calls).then((functionResponses) => {
              var _a;
              if (!mountedRef.current || intentionalCloseRef.current) return;
              (_a = directSessionRef.current) == null ? void 0 : _a.sendToolResponse(
                functionResponses.map(({ id, name, response }) => ({ id, name, response }))
              );
            });
          },
          onError: (msg) => {
            if (!mountedRef.current || intentionalCloseRef.current) return;
            clearConnectTimeout();
            activateSpeechLoopFallback(msg);
          },
          onClose: (reason) => {
            if (!mountedRef.current || intentionalCloseRef.current) return;
            clearConnectTimeout();
            if (!speechLoopActiveRef.current) {
              activateSpeechLoopFallback(reason);
            }
          }
        }
      }).then((controller) => {
        if (!mountedRef.current || intentionalCloseRef.current || speechLoopActiveRef.current) {
          controller.close();
          return;
        }
        directSessionRef.current = controller;
      }).catch((err) => {
        if (!mountedRef.current || intentionalCloseRef.current) return;
        clearConnectTimeout();
        activateSpeechLoopFallback(err instanceof Error ? err.message : void 0);
      });
      return;
    }
    const memParam = (latestMemoryContext == null ? void 0 : latestMemoryContext.trim()) ? `&memory=${encodeURIComponent(latestMemoryContext.trim().slice(0, 1200))}` : "";
    const langParam = `&lang=${encodeURIComponent(lockedLanguage)}`;
    let ws;
    try {
      ws = new WebSocket(resolveWsUrl(`/api/live?mode=voice${langParam}${memParam}`));
      wsRef.current = ws;
    } catch {
      activateSpeechLoopFallback();
      return;
    }
    connectTimeoutRef.current = window.setTimeout(() => {
      connectTimeoutRef.current = null;
      if (!sessionReadyRef.current) {
        activateSpeechLoopFallback();
      }
    }, 4500);
    ws.onmessage = (event) => {
      var _a, _b, _c;
      if (!mountedRef.current || speechLoopActiveRef.current) return;
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "connected") {
          clearConnectTimeout();
          sessionReadyRef.current = true;
          setTransportMode("live_api");
          setStatus("connected");
          setErrorMsg(null);
          if (presentationModeRef.current === "fullscreen") {
            haptics.success();
          }
        } else if (msg.type === "audio" && msg.data) {
          if ((_a = audioEngineRef.current) == null ? void 0 : _a.isAudioSuspended()) {
            setNeedsGestureOverlay(true);
          }
          (_b = audioEngineRef.current) == null ? void 0 : _b.enqueueOutputChunk(msg.data, setOutputLevelThrottled);
        } else if (msg.type === "interrupted") {
          (_c = audioEngineRef.current) == null ? void 0 : _c.interrupt();
          setOutputLevel(0);
        } else if (msg.type === "input_transcript" && msg.text) {
          setUserCaption((prev) => {
            const next = `${prev}${msg.text}`.slice(-180);
            latestUserUtteranceRef.current = next;
            const detected = detectLanguageSwitchCommand(next);
            if ((detected == null ? void 0 : detected.kind) === "switch") {
              setLockedAssistantLanguage(detected.language);
            }
            return next;
          });
        } else if (msg.type === "output_transcript" && msg.text) {
          setAiCaption((prev) => `${prev}${msg.text}`.slice(-240));
        } else if (msg.type === "turn_complete") {
          setUserCaption("");
        } else if (msg.type === "tool_call" && Array.isArray(msg.calls)) {
          void executeLiveToolCalls(msg.calls).then((functionResponses) => {
            if (!mountedRef.current || intentionalCloseRef.current) return;
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(
                JSON.stringify({
                  type: "tool_response",
                  functionResponses: functionResponses.map(({ id, name, response }) => ({
                    id,
                    name,
                    response
                  }))
                })
              );
            }
          });
        } else if (msg.type === "error" || msg.type === "closed") {
          clearConnectTimeout();
          activateSpeechLoopFallback(msg.message);
        }
      } catch {
      }
    };
    ws.onerror = () => {
      clearConnectTimeout();
      if (!speechLoopActiveRef.current) {
        activateSpeechLoopFallback();
      }
    };
    ws.onclose = () => {
      clearConnectTimeout();
      if (!intentionalCloseRef.current && !speechLoopActiveRef.current) {
        activateSpeechLoopFallback();
      }
    };
  }, [clearConnectTimeout, closeTransportOnly, activateSpeechLoopFallback, executeLiveToolCalls]);
  const startSession = reactExports.useCallback(async () => {
    var _a;
    intentionalCloseRef.current = false;
    speechLoopActiveRef.current = false;
    loopTurnInProgressRef.current = false;
    clearLoopTimers();
    stopLoopRecognition();
    closeTransportOnly();
    if (audioEngineRef.current) {
      audioEngineRef.current.dispose();
      audioEngineRef.current = null;
    }
    setStatus("connecting");
    setTransportMode("live_api");
    setErrorMsg(null);
    setElapsedSeconds(0);
    setUserCaption("");
    setAiCaption("");
    try {
      const engine = new LiveAudioEngine();
      engine.ensureOutputContext();
      audioEngineRef.current = engine;
      await engine.startMic(
        (chunkBase64) => {
          if (!sessionReadyRef.current || speechLoopActiveRef.current) return;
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
          if (mountedRef.current && !speechLoopActiveRef.current) {
            setInputLevelThrottled(lvl);
          }
        }
      );
      if (!mountedRef.current || intentionalCloseRef.current) {
        engine.dispose();
        return;
      }
      if (engine.isAudioSuspended()) {
        setNeedsGestureOverlay(true);
      } else {
        setNeedsGestureOverlay(false);
      }
      engine.setMuted(isMutedRef.current);
      openLiveConnection();
    } catch (err) {
      if (!mountedRef.current) return;
      if (err instanceof DOMException && err.name === "NotAllowedError") {
        (_a = audioEngineRef.current) == null ? void 0 : _a.dispose();
        audioEngineRef.current = null;
        if (autoStartedFromUrl || presentationModeRef.current === "background") {
          setNeedsGestureOverlay(true);
          return;
        }
        cleanupAll();
        setStatus("error");
        setErrorMsg("Microphone access was denied. Allow mic permission to start a voice call.");
        haptics.error();
        return;
      }
      activateSpeechLoopFallback();
    }
  }, [
    clearLoopTimers,
    stopLoopRecognition,
    closeTransportOnly,
    cleanupAll,
    openLiveConnection,
    activateSpeechLoopFallback,
    autoStartedFromUrl,
    setInputLevelThrottled
  ]);
  const handleOneTapAutoplayUnlock = reactExports.useCallback(async () => {
    if (presentationModeRef.current === "fullscreen") {
      haptics.medium();
      playWakeAcknowledgementTone();
    }
    setNeedsGestureOverlay(false);
    if (audioEngineRef.current) {
      const unlocked = await audioEngineRef.current.unlockAudio();
      if (unlocked && (sessionReadyRef.current || status === "connecting")) {
        return;
      }
    }
    if (speechLoopActiveRef.current) {
      startSpeechLoopListening();
      return;
    }
    if (!pausedRef.current) {
      void startSession();
    }
  }, [startSession, startSpeechLoopListening, status]);
  reactExports.useEffect(() => {
    mountedRef.current = true;
    void setNativeHandsFreeBackgroundService(true, "Live Voice active", false);
    if (!pausedRef.current) {
      hasEverStartedRef.current = true;
      void startSession();
    }
    const handleVisibilityRecovery = () => {
      var _a;
      if (document.visibilityState !== "visible" || intentionalCloseRef.current || pausedRef.current) return;
      if ((_a = audioEngineRef.current) == null ? void 0 : _a.isAudioSuspended()) {
        void audioEngineRef.current.unlockAudio().catch(() => {
        });
      }
      if (speechLoopActiveRef.current && !isMutedRef.current && !loopTurnInProgressRef.current && !loopRecRunningRef.current) {
        window.setTimeout(() => {
          startSpeechLoopListening();
        }, 260);
      }
    };
    const unsubFrames = subscribeNativeScreenFrames((event) => {
      if (!mountedRef.current || intentionalCloseRef.current || pausedRef.current) return;
      pushVideoFrameToLiveSession(event.imageBase64);
    });
    const unsubShareState = subscribeNativeScreenShareState((event) => {
      if (!mountedRef.current) return;
      setIsScreenSharing(Boolean(event.active));
      setScreenShareMode(event.active ? event.mode : "none");
    });
    if (isNativeApp() && getAutoScreenVisionEnabled()) {
      void checkNativeAccessibilityEnabled().then((accOn) => {
        if (!accOn || !mountedRef.current || intentionalCloseRef.current) return;
        void startNativeScreenShare("accessibility", 1600).then((res) => {
          if (res.success && mountedRef.current) {
            nativeScreenStartedByCallRef.current = true;
            setIsScreenSharing(true);
            setScreenShareMode("accessibility");
          }
        });
      });
    }
    document.addEventListener("visibilitychange", handleVisibilityRecovery);
    window.addEventListener("pageshow", handleVisibilityRecovery);
    window.addEventListener("focus", handleVisibilityRecovery);
    return () => {
      mountedRef.current = false;
      unsubFrames();
      unsubShareState();
      document.removeEventListener("visibilitychange", handleVisibilityRecovery);
      window.removeEventListener("pageshow", handleVisibilityRecovery);
      window.removeEventListener("focus", handleVisibilityRecovery);
      cleanupAll();
      void setNativeHandsFreeBackgroundService(false);
    };
  }, [startSession, cleanupAll, startSpeechLoopListening, pushVideoFrameToLiveSession]);
  reactExports.useEffect(() => {
    const wasPaused = pausedRef.current;
    pausedRef.current = paused;
    if (paused) {
      if (!wasPaused || status !== "paused") {
        suspendForPause();
      }
      return;
    }
    if (wasPaused || !hasEverStartedRef.current) {
      if (resumeTimerRef.current !== null) {
        window.clearTimeout(resumeTimerRef.current);
      }
      const delayMs = hasEverStartedRef.current ? 320 : 0;
      resumeTimerRef.current = window.setTimeout(() => {
        resumeTimerRef.current = null;
        if (!mountedRef.current || pausedRef.current) return;
        hasEverStartedRef.current = true;
        void startSession();
      }, delayMs);
    }
    return () => {
      if (resumeTimerRef.current !== null) {
        window.clearTimeout(resumeTimerRef.current);
        resumeTimerRef.current = null;
      }
    };
  }, [paused, suspendForPause, startSession, status]);
  reactExports.useEffect(() => {
    if (presentationMode !== "background" || !needsGestureOverlay || paused) return;
    const onFirstGesture = () => {
      void handleOneTapAutoplayUnlock();
    };
    window.addEventListener("pointerdown", onFirstGesture, { capture: true, once: true, passive: true });
    window.addEventListener("keydown", onFirstGesture, { capture: true, once: true });
    return () => {
      window.removeEventListener("pointerdown", onFirstGesture, { capture: true });
      window.removeEventListener("keydown", onFirstGesture, { capture: true });
    };
  }, [presentationMode, needsGestureOverlay, paused, handleOneTapAutoplayUnlock]);
  const isAiSpeaking = outputLevel > 0.04;
  reactExports.useEffect(() => {
    var _a;
    (_a = onStatusSnapshotRef.current) == null ? void 0 : _a.call(onStatusSnapshotRef, {
      status: paused ? "paused" : status,
      transportMode,
      isMuted,
      isListening: !paused && status === "connected" && !isMuted && !isAiSpeaking,
      isSpeaking: !paused && status === "connected" && isAiSpeaking,
      userCaption,
      aiCaption,
      toolStatusBanner,
      needsAudioUnlock: needsGestureOverlay,
      errorMsg
    });
  }, [
    paused,
    status,
    transportMode,
    isMuted,
    isAiSpeaking,
    userCaption,
    aiCaption,
    toolStatusBanner,
    needsGestureOverlay,
    errorMsg
  ]);
  reactExports.useEffect(() => {
    if (status !== "connected" || presentationMode !== "fullscreen") return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1e3);
    return () => window.clearInterval(interval);
  }, [status, presentationMode]);
  const handleInterruptOrOrbTap = reactExports.useCallback(() => {
    var _a;
    if (speechLoopActiveRef.current) {
      if (loopTurnInProgressRef.current) {
        haptics.light();
        (_a = loopChatAbortRef.current) == null ? void 0 : _a.abort();
        stopSpokenReply();
        if (loopOutputMeterIntervalRef.current !== null) {
          window.clearInterval(loopOutputMeterIntervalRef.current);
          loopOutputMeterIntervalRef.current = null;
        }
        setOutputLevel(0);
        loopTurnInProgressRef.current = false;
        startSpeechLoopListening();
      }
      return;
    }
    if (audioEngineRef.current) {
      audioEngineRef.current.interrupt();
      setOutputLevel(0);
    }
  }, [startSpeechLoopListening]);
  const toggleMute = reactExports.useCallback(() => {
    var _a;
    haptics.light();
    const next = !isMutedRef.current;
    isMutedRef.current = next;
    setIsMuted(next);
    if (speechLoopActiveRef.current) {
      if (next) {
        stopLoopRecognition();
        setInputLevel(0);
        if (isNativeApp()) {
          void setNativeHandsFreeBackgroundService(true, "Live Voice muted", false, false);
        }
      } else if (!loopTurnInProgressRef.current) {
        startSpeechLoopListening();
      }
    } else {
      (_a = audioEngineRef.current) == null ? void 0 : _a.setMuted(next);
      if (next) setInputLevel(0);
    }
  }, [stopLoopRecognition, startSpeechLoopListening]);
  reactExports.useEffect(() => {
    if (muteToggleSignal !== prevMuteSignalRef.current) {
      prevMuteSignalRef.current = muteToggleSignal;
      toggleMute();
    }
  }, [muteToggleSignal, toggleMute]);
  reactExports.useEffect(() => {
    if (interruptSignal !== prevInterruptSignalRef.current) {
      prevInterruptSignalRef.current = interruptSignal;
      handleInterruptOrOrbTap();
    }
  }, [interruptSignal, handleInterruptOrOrbTap]);
  reactExports.useEffect(() => {
    if (unlockAudioSignal !== prevUnlockSignalRef.current) {
      prevUnlockSignalRef.current = unlockAudioSignal;
      void handleOneTapAutoplayUnlock();
    }
  }, [unlockAudioSignal, handleOneTapAutoplayUnlock]);
  const handleEndCall = () => {
    haptics.medium();
    cleanupAll();
    if (onEndCall) onEndCall();
    else onClose();
  };
  const handleMinimizeToBackground = () => {
    haptics.light();
    onClose();
  };
  const handleSwitchCamera = () => {
    haptics.medium();
    if (!backgroundKeepAlive) {
      cleanupAll();
    }
    if (onSwitchToCamera) onSwitchToCamera();
    else onClose();
  };
  const formatDuration = (total) => {
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };
  const activeLevel = Math.max(inputLevel, outputLevel);
  const bars = [0.42, 0.72, 1, 0.84, 0.56, 0.92, 0.68, 0.44];
  const statusText = status === "connecting" ? "Connecting live voice..." : status === "reconnecting" ? "Reconnecting automatically..." : isMuted ? "Microphone muted" : isAiSpeaking ? transportMode === "speech_loop" ? "JARVIS is speaking · Tap orb to interrupt" : "JARVIS is speaking" : transportMode === "speech_loop" ? "Listening · Continuous Voice Loop" : "Listening";
  if (presentationMode === "background") {
    return null;
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    motion.div,
    {
      initial: { opacity: 0, scale: 0.975 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.98 },
      transition: { duration: 0.28, ease: EASE_OUT_EXPO },
      className: "fixed inset-0 z-[100] cotton-canvas text-[#1F1B18] dark:text-[#F4EEE6] flex flex-col justify-between pt-safe pb-safe",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "px-5 pt-4 pb-3 flex items-center justify-between", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-9 rounded-2xl clay-card flex items-center justify-center text-[#C94B30] dark:text-[#F07A5B]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(JarvisMark, { size: 18 }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-display font-semibold text-base tracking-tight text-[#1F1B18] dark:text-[#F4EEE6]", children: "JARVIS" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
            isScreenSharing && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "px-2.5 py-1 rounded-xl bg-[#EAF5F2] dark:bg-[#192F2B] border border-[#A6D3C9] dark:border-[#2F5E56] text-[11px] font-semibold text-[#1E5950] dark:text-[#63BEB9] flex items-center gap-1.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "w-1.5 h-1.5 rounded-full bg-[#2C6E63] dark:bg-[#63BEB9] animate-pulse" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: screenShareMode === "web" ? "PC Screen" : "Screen Vision" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-mono tabular-nums font-medium text-[#6B6259] dark:text-[#A89C8E]", children: status === "connected" ? formatDuration(elapsedSeconds) : status === "reconnecting" ? "Reconnecting" : status === "connecting" ? "Connecting" : "Paused" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              motion.button,
              {
                type: "button",
                whileTap: { scale: 0.93 },
                transition: SPRING_SNAPPY,
                onClick: () => {
                  haptics.light();
                  setShowCaptions((v) => !v);
                },
                "aria-label": "Toggle live captions",
                className: `min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center ${showCaptions ? "clay-btn-teal" : "clay-btn-soft text-[#6B6259] dark:text-[#A89C8E]"}`,
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Captions, { size: 18 })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              motion.button,
              {
                type: "button",
                whileTap: { scale: 0.93 },
                transition: SPRING_SNAPPY,
                onClick: handleMinimizeToBackground,
                "aria-label": "Keep live voice running in background",
                className: "min-h-[44px] min-w-[44px] rounded-2xl clay-btn-soft text-[#1F1B18] dark:text-[#F4EEE6] flex items-center justify-center",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { size: 20 })
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("main", { className: "flex-1 flex flex-col items-center justify-center px-6", children: /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { mode: "wait", children: status === "error" ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.div,
          {
            initial: { opacity: 0, y: 12, scale: 0.96 },
            animate: { opacity: 1, y: 0, scale: 1 },
            exit: { opacity: 0, y: -8, scale: 0.96 },
            transition: { duration: 0.26, ease: EASE_OUT_EXPO },
            className: "max-w-xs w-full rounded-3xl clay-card p-6 text-center space-y-4",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-base font-display font-semibold text-[#1F1B18] dark:text-[#F4EEE6]", children: "Voice call unavailable" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-[#6B6259] dark:text-[#A89C8E] leading-relaxed", children: errorMsg }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-2.5 pt-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: handleEndCall,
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
            ]
          },
          "voice-error"
        ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.div,
          {
            initial: { opacity: 0, scale: 0.94 },
            animate: { opacity: 1, scale: 1 },
            exit: { opacity: 0, scale: 0.96 },
            transition: { duration: 0.34, ease: EASE_OUT_EXPO },
            className: "flex flex-col items-center w-full",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  onClick: handleInterruptOrOrbTap,
                  className: "relative flex items-center justify-center cursor-pointer",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "div",
                      {
                        "aria-hidden": "true",
                        style: {
                          transform: `translate3d(0, 0, 0) scale(${(1.04 + Math.min(0.24, activeLevel * 0.28)).toFixed(3)})`,
                          opacity: activeLevel > 0.03 ? 0.55 : 0.22
                        },
                        className: `absolute w-56 h-56 rounded-full border pointer-events-none transition-[transform,opacity] duration-100 ease-out will-change-transform ${isAiSpeaking ? "border-[#317474]/45 bg-[#317474]/8" : isMuted ? "border-[#8A8075]/20 bg-transparent" : "border-[#DC5537]/40 bg-[#DC5537]/8"}`
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-52 h-52 rounded-full clay-inset flex items-center justify-center p-5 relative z-10", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "div",
                      {
                        style: {
                          transform: `translate3d(0, 0, 0) scale(${(1 + Math.min(0.14, activeLevel * 0.16)).toFixed(3)})`
                        },
                        className: `w-full h-full rounded-full flex items-center justify-center transition-transform duration-75 ease-out will-change-transform ${isAiSpeaking ? "clay-btn-teal clay-orb-teal" : isMuted ? "clay-btn-soft clay-orb-soft" : "clay-btn-primary clay-orb"}`,
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center gap-1.5 h-16", children: bars.map((weight, i) => {
                          const barScale = Math.max(0.16, Math.min(1, 0.18 + activeLevel * 0.96 * weight));
                          return /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "div",
                            {
                              style: {
                                transform: `translate3d(0, 0, 0) scaleY(${barScale.toFixed(3)})`
                              },
                              className: `w-1.5 h-14 rounded-full origin-center transition-transform duration-75 ease-out will-change-transform ${isMuted ? "bg-[#8A8075]" : "bg-[#FFFDF9]"}`
                            },
                            i
                          );
                        }) })
                      }
                    ) })
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-7 h-5 flex items-center justify-center overflow-hidden relative", children: /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { mode: "popLayout", initial: false, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                motion.p,
                {
                  initial: { opacity: 0, y: 5 },
                  animate: { opacity: 1, y: 0 },
                  exit: { opacity: 0, y: -5 },
                  transition: { duration: 0.14, ease: EASE_OUT_EXPO },
                  className: "text-sm font-medium text-[#5E544B] dark:text-[#D4C9BC] transform-gpu",
                  children: statusText
                },
                statusText
              ) }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: toolStatusBanner && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                motion.div,
                {
                  initial: { opacity: 0, y: 6, scale: 0.96 },
                  animate: { opacity: 1, y: 0, scale: 1 },
                  exit: { opacity: 0, y: -4, scale: 0.96 },
                  transition: { duration: 0.2, ease: EASE_OUT_EXPO },
                  className: "mt-3 px-3.5 py-1.5 rounded-2xl clay-surface-soft text-[#1F1B18] dark:text-[#F4EEE6] text-xs font-medium flex items-center gap-1.5 max-w-xs text-center",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 13, className: "shrink-0 text-[#C94B30] dark:text-[#F07A5B]" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate", children: toolStatusBanner })
                  ]
                }
              ) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: pendingLaunchAction && (pendingLaunchAction.actionType === "open_settings" || pendingLaunchAction.actionType === "open_contacts" ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
                motion.button,
                {
                  type: "button",
                  onClick: () => {
                    var _a, _b;
                    haptics.medium();
                    const actType = pendingLaunchAction.actionType;
                    setPendingLaunchAction(null);
                    if (actType === "open_settings") {
                      (_a = onOpenSettingsRef.current) == null ? void 0 : _a.call(onOpenSettingsRef);
                    } else if (actType === "open_contacts") {
                      (_b = onOpenContactsRef.current) == null ? void 0 : _b.call(onOpenContactsRef);
                    }
                  },
                  initial: { opacity: 0, y: 8, scale: 0.95 },
                  animate: { opacity: 1, y: 0, scale: 1 },
                  exit: { opacity: 0, y: -4, scale: 0.95 },
                  transition: { duration: 0.2, ease: EASE_OUT_EXPO },
                  className: "mt-2.5 min-h-[42px] px-4 rounded-2xl clay-btn-teal text-xs font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.97]",
                  children: [
                    pendingLaunchAction.actionType === "open_settings" ? /* @__PURE__ */ jsxRuntimeExports.jsx(Settings, { size: 14, className: "shrink-0" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Users, { size: 14, className: "shrink-0" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: pendingLaunchAction.label })
                  ]
                },
                pendingLaunchAction.uri
              ) : isSafeNativeLaunchUri(pendingLaunchAction.uri) ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
                motion.a,
                {
                  href: pendingLaunchAction.uri,
                  onClick: () => {
                    haptics.medium();
                    setPendingLaunchAction(null);
                  },
                  initial: { opacity: 0, y: 8, scale: 0.95 },
                  animate: { opacity: 1, y: 0, scale: 1 },
                  exit: { opacity: 0, y: -4, scale: 0.95 },
                  transition: { duration: 0.2, ease: EASE_OUT_EXPO },
                  className: "mt-2.5 min-h-[42px] px-4 rounded-2xl clay-btn-teal text-xs font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.97]",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { size: 14, className: "shrink-0" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: pendingLaunchAction.label })
                  ]
                },
                pendingLaunchAction.uri
              ) : null) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: showCaptions && (userCaption || aiCaption) && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                motion.div,
                {
                  initial: { opacity: 0, y: 10, scale: 0.98 },
                  animate: { opacity: 1, y: 0, scale: 1 },
                  exit: { opacity: 0, y: 6, scale: 0.98 },
                  transition: { duration: 0.24, ease: EASE_OUT_EXPO },
                  className: "mt-6 w-full max-w-md rounded-3xl clay-card px-4 py-3.5 space-y-2 text-left",
                  children: [
                    userCaption && /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E] leading-relaxed", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold text-[#5E544B] dark:text-[#D4C9BC] mr-1.5", children: "You:" }),
                      userCaption
                    ] }),
                    aiCaption && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-[#1F1B18] dark:text-[#F4EEE6] font-medium leading-relaxed", children: aiCaption })
                  ]
                }
              ) })
            ]
          },
          "voice-active"
        ) }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("footer", { className: "px-5 pb-8 pt-4", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "max-w-sm mx-auto flex items-center justify-around", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.button,
            {
              type: "button",
              whileTap: { scale: 0.92 },
              transition: SPRING_SNAPPY,
              onClick: toggleMute,
              "aria-label": isMuted ? "Unmute microphone" : "Mute microphone",
              className: "flex flex-col items-center gap-2",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "span",
                  {
                    className: `w-14 h-14 rounded-full flex items-center justify-center ${isMuted ? "clay-btn-primary" : "clay-btn-soft text-[#1F1B18] dark:text-[#F4EEE6]"}`,
                    children: isMuted ? /* @__PURE__ */ jsxRuntimeExports.jsx(MicOff, { size: 20 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Mic, { size: 20 })
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-medium text-[#6B6259] dark:text-[#A89C8E]", children: isMuted ? "Unmute" : "Mute" })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.button,
            {
              type: "button",
              whileTap: { scale: 0.92 },
              transition: SPRING_SNAPPY,
              onClick: () => void toggleScreenShare(),
              "aria-label": isScreenSharing ? "Stop screen sharing" : "Share live screen",
              className: "flex flex-col items-center gap-2",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "span",
                  {
                    className: `w-14 h-14 rounded-full flex items-center justify-center ${isScreenSharing ? "clay-btn-teal" : "clay-btn-soft text-[#1F1B18] dark:text-[#F4EEE6]"}`,
                    children: isScreenSharing ? /* @__PURE__ */ jsxRuntimeExports.jsx(Monitor, { size: 20 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(MonitorOff, { size: 20 })
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-medium text-[#6B6259] dark:text-[#A89C8E]", children: isScreenSharing ? "Sharing" : "Screen" })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.button,
            {
              type: "button",
              whileTap: { scale: 0.92 },
              transition: SPRING_SNAPPY,
              onClick: handleEndCall,
              "aria-label": "End voice call",
              className: "flex flex-col items-center gap-2",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "w-16 h-16 rounded-full clay-btn-danger flex items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(PhoneOff, { size: 24 }) }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-medium text-[#6B6259] dark:text-[#A89C8E]", children: "End" })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.button,
            {
              type: "button",
              whileTap: { scale: 0.92 },
              transition: SPRING_SNAPPY,
              onClick: handleSwitchCamera,
              "aria-label": "Switch to live camera",
              className: "flex flex-col items-center gap-2",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "w-14 h-14 rounded-full clay-btn-soft text-[#1F1B18] dark:text-[#F4EEE6] flex items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Camera, { size: 20 }) }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-medium text-[#6B6259] dark:text-[#A89C8E]", children: "Camera" })
              ]
            }
          )
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: needsGestureOverlay && /* @__PURE__ */ jsxRuntimeExports.jsx(
          motion.div,
          {
            initial: { opacity: 0 },
            animate: { opacity: 1 },
            exit: { opacity: 0 },
            transition: { duration: 0.2, ease: EASE_OUT_EXPO },
            onClick: () => void handleOneTapAutoplayUnlock(),
            role: "button",
            tabIndex: 0,
            onKeyDown: (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                void handleOneTapAutoplayUnlock();
              }
            },
            "aria-label": "Tap anywhere to connect Jarvis",
            className: "fixed inset-0 z-[120] bg-[#F6F2EA]/96 dark:bg-[#191512]/96 flex flex-col items-center justify-center px-6 text-center cursor-pointer",
            children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
              motion.div,
              {
                initial: { scale: 0.92, opacity: 0 },
                animate: { scale: 1, opacity: 1 },
                transition: SPRING_SNAPPY,
                className: "max-w-xs w-full rounded-3xl clay-card p-6 space-y-4",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-20 h-20 mx-auto rounded-full clay-btn-primary clay-orb flex items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Mic, { size: 28 }) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-display text-lg font-semibold text-[#1F1B18] dark:text-[#F4EEE6]", children: "Tap anywhere to connect Jarvis" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#6B6259] dark:text-[#A89C8E] leading-relaxed", children: "Android blocked background autoplay audio. Tap once to unlock live microphone & speaker output." })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "min-h-[44px] rounded-2xl clay-btn-teal text-xs font-semibold flex items-center justify-center", children: "Connect Live Voice" })
                ]
              }
            )
          }
        ) })
      ]
    }
  );
};
export {
  LiveVoiceMode
};
