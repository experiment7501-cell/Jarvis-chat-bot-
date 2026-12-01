import type { ChatContentTurn, GroundingSource, ToolCallItem } from '../types';
import {
  getApiRequestHeaders,
  getCustomApiKey,
  resolveApiUrl,
} from '../lib/apiConfig';
import { extractLearnedMemoriesDirect, streamChatDirect } from '../lib/directGemini';
import type { LearnedMemoryCandidate } from '../lib/memoryBank';

export class ChatApiError extends Error {
  status?: number;
  retryAfterSeconds?: number;

  constructor(message: string, status?: number, retryAfterSeconds?: number) {
    super(message);
    this.name = 'ChatApiError';
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export interface StreamChatOptions {
  contents: ChatContentTurn[];
  enableSearch: boolean;
  enableHardwareTools: boolean;
  memoryContext?: string;
  forceDirect?: boolean;
  signal?: AbortSignal;
  onDelta: (textChunk: string) => void;
  onGrounding?: (urls: GroundingSource[]) => void;
  onToolCall?: (calls: ToolCallItem[], modelContent: ChatContentTurn | null) => void;
}

function wrapChatError(err: unknown): Error {
  if (err instanceof ChatApiError) return err;
  if ((err as Error)?.name === 'AbortError') return err as Error;
  const typed = err as Error & { status?: number; retryAfterSeconds?: number };
  const msg = typed?.message || 'Unable to reach JARVIS right now.';
  const is429 =
    typed?.status === 429 ||
    msg.includes('429') ||
    msg.toLowerCase().includes('rate limit') ||
    msg.includes('RESOURCE_EXHAUSTED');
  if (is429) {
    return new ChatApiError(msg, 429, typed?.retryAfterSeconds ?? 15);
  }
  return new ChatApiError(msg, typed?.status, typed?.retryAfterSeconds);
}

export async function streamChat(options: StreamChatOptions): Promise<void> {
  // When using Gemini Files API URIs uploaded with the user's own key,
  // stream directly via that key to guarantee file ownership and avoid serverless limits.
  if (options.forceDirect) {
    const customKey = getCustomApiKey();
    if (customKey) {
      try {
        await streamChatDirect(customKey, options);
        return;
      } catch (err) {
        throw wrapChatError(err);
      }
    }
  }

  const localController = new AbortController();
  let timedOut = false;
  let inactivityTimer: ReturnType<typeof setTimeout> | null = null;

  const resetWatchdog = (ms: number) => {
    if (inactivityTimer) clearTimeout(inactivityTimer);
    inactivityTimer = setTimeout(() => {
      timedOut = true;
      localController.abort();
    }, ms);
  };

  const clearWatchdog = () => {
    if (inactivityTimer) {
      clearTimeout(inactivityTimer);
      inactivityTimer = null;
    }
  };

  const onExternalAbort = () => localController.abort();
  if (options.signal) {
    if (options.signal.aborted) {
      localController.abort();
    } else {
      options.signal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  resetWatchdog(35000);

  let fallbackToDirect = false;

  try {
    const response = await fetch(resolveApiUrl('/api/chat'), {
      method: 'POST',
      headers: getApiRequestHeaders({ 'Content-Type': 'application/json' }),
      signal: localController.signal,
      body: JSON.stringify({
        contents: options.contents,
        enableSearch: options.enableSearch,
        enableHardwareTools: options.enableHardwareTools,
        memoryContext: options.memoryContext || '',
        localTime: new Date().toLocaleString(),
      }),
    });

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    const isMissingBackend = response.status === 404 || contentType.includes('text/html');

    if (isMissingBackend && getCustomApiKey()) {
      fallbackToDirect = true;
    } else if (!response.ok || !response.body) {
      let message = `Request failed (${response.status})`;
      let retryAfterSeconds: number | undefined;
      try {
        const json = await response.json();
        if (json?.error || json?.message) message = json.error || json.message;
        if (typeof json?.retryAfterSeconds === 'number') {
          retryAfterSeconds = json.retryAfterSeconds;
        }
      } catch {
        // keep default message
      }
      if (response.status === 413) {
        message =
          'Attachment exceeds the 4 MB server payload limit. Trim your video under 3 MB or add a Gemini API key in Settings.';
      } else if (response.status === 404) {
        message =
          'Backend /api/chat route not found (404). Save your Gemini API key in Settings for automatic direct fallback.';
      }
      throw new ChatApiError(
        message,
        response.status,
        response.status === 429 ? retryAfterSeconds ?? 15 : retryAfterSeconds
      );
    } else {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      const dispatchEvent = (rawEvent: string) => {
        const lines = rawEvent.split('\n');
        let eventName = 'message';
        const dataLines: string[] = [];

        for (const line of lines) {
          if (line.startsWith('event:')) {
            eventName = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            dataLines.push(line.slice(5).trim());
          }
        }

        if (dataLines.length === 0) return;
        const payloadStr = dataLines.join('\n');

        let payload: any;
        try {
          payload = JSON.parse(payloadStr);
        } catch {
          return;
        }

        if (eventName === 'delta' && typeof payload.text === 'string') {
          options.onDelta(payload.text);
        } else if (eventName === 'grounding' && Array.isArray(payload.urls)) {
          options.onGrounding?.(payload.urls);
        } else if (eventName === 'tool_call' && Array.isArray(payload.calls)) {
          options.onToolCall?.(payload.calls, payload.modelContent || null);
        } else if (eventName === 'error') {
          const status = typeof payload.status === 'number' ? payload.status : undefined;
          const retrySec =
            typeof payload.retryAfterSeconds === 'number'
              ? payload.retryAfterSeconds
              : status === 429
                ? 15
                : undefined;
          throw new ChatApiError(
            payload.message || 'Streaming response failed.',
            status,
            retrySec
          );
        }
      };

      try {
        while (true) {
          resetWatchdog(35000);
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');

          let separatorIdx = buffer.indexOf('\n\n');
          while (separatorIdx !== -1) {
            const chunk = buffer.slice(0, separatorIdx).trim();
            buffer = buffer.slice(separatorIdx + 2);
            if (chunk) dispatchEvent(chunk);
            separatorIdx = buffer.indexOf('\n\n');
          }
        }

        if (buffer.trim()) {
          dispatchEvent(buffer.trim());
        }
      } finally {
        reader.releaseLock();
      }
    }
  } catch (err) {
    if (timedOut && !options.signal?.aborted) {
      throw new ChatApiError('Connection timed out. Please try again.', 504);
    }
    throw wrapChatError(err);
  } finally {
    clearWatchdog();
    if (options.signal) {
      options.signal.removeEventListener('abort', onExternalAbort);
    }
  }

  if (fallbackToDirect) {
    const customKey = getCustomApiKey();
    if (!customKey) {
      throw new ChatApiError(
        'Backend /api/chat route not found (404). Add your Gemini API key in Settings to enable direct chat.',
        404
      );
    }
    try {
      await streamChatDirect(customKey, options);
    } catch (err) {
      throw wrapChatError(err);
    }
  }
}

export async function fetchEmbedding(text: string): Promise<number[] | null> {
  if (!text.trim()) return null;
  try {
    const res = await fetch(resolveApiUrl('/api/embed'), {
      method: 'POST',
      headers: getApiRequestHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ text }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data.embedding) ? data.embedding : null;
  } catch {
    return null;
  }
}

export async function extractLearnedMemories(params: {
  userText: string;
  aiText?: string;
  existingMemories?: string[];
}): Promise<LearnedMemoryCandidate[]> {
  if (!params.userText.trim()) return [];

  try {
    const res = await fetch(resolveApiUrl('/api/learn'), {
      method: 'POST',
      headers: getApiRequestHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        userText: params.userText,
        aiText: params.aiText || '',
        existingMemories: params.existingMemories || [],
      }),
    });

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if ((res.status === 404 || contentType.includes('text/html')) && getCustomApiKey()) {
      return extractLearnedMemoriesDirect(getCustomApiKey(), params);
    }
    if (!res.ok) return [];
    const data = (await res.json()) as { memories?: LearnedMemoryCandidate[] };
    return Array.isArray(data.memories) ? data.memories : [];
  } catch {
    const customKey = getCustomApiKey();
    if (customKey) {
      return extractLearnedMemoriesDirect(customKey, params);
    }
    return [];
  }
}

// Clean WAV Audio TTS player with instant cancellation, playback-end Promise,
// silent 429 cooldown, and seamless browser speechSynthesis fallback.
let activeAudioElement: HTMLAudioElement | null = null;
let activeTtsAbort: AbortController | null = null;
let activePlaybackResolver: (() => void) | null = null;
let activePlaybackWatchdog: ReturnType<typeof setTimeout> | null = null;
let ttsRateLimitedUntil = 0;

function clearPlaybackWatchdog(): void {
  if (activePlaybackWatchdog !== null) {
    clearTimeout(activePlaybackWatchdog);
    activePlaybackWatchdog = null;
  }
}

function resolveActivePlayback(): void {
  clearPlaybackWatchdog();
  if (activePlaybackResolver) {
    const fn = activePlaybackResolver;
    activePlaybackResolver = null;
    fn();
  }
}

export function stopSpokenReply(): void {
  clearPlaybackWatchdog();
  if (activeTtsAbort) {
    activeTtsAbort.abort();
    activeTtsAbort = null;
  }
  if (activeAudioElement) {
    activeAudioElement.onended = null;
    activeAudioElement.onerror = null;
    activeAudioElement.pause();
    activeAudioElement.src = '';
    activeAudioElement = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  resolveActivePlayback();
}

function speakWithBrowserSynthesis(cleanText: string): Promise<void> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return Promise.resolve();
  }
  const spoken = cleanText
    .replace(/```[\s\S]*?```/g, ' code snippet ')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/[#*_`>[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 400);

  if (!spoken) return Promise.resolve();

  return new Promise<void>((resolve) => {
    let settled = false;
    const utterance = new SpeechSynthesisUtterance(spoken);
    utterance.lang = 'en-IN';
    utterance.rate = 1.02;

    const done = () => {
      if (settled) return;
      settled = true;
      clearPlaybackWatchdog();
      if (activePlaybackResolver === done) activePlaybackResolver = null;
      resolve();
    };

    activePlaybackResolver = done;
    utterance.onend = done;
    utterance.onerror = done;

    // Chrome speechSynthesis occasionally stalls without firing onend; guarantee Wake-Word resumes
    const watchdogMs = Math.max(8000, Math.min(35000, spoken.length * 110));
    clearPlaybackWatchdog();
    activePlaybackWatchdog = setTimeout(() => {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
      done();
    }, watchdogMs);

    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      done();
    }
  });
}

export async function speakReply(text: string): Promise<void> {
  stopSpokenReply();
  const cleanText = text.trim();
  if (!cleanText) return;

  // If cloud TTS recently hit HTTP 429, silently use browser speechSynthesis during cooldown
  if (Date.now() < ttsRateLimitedUntil) {
    await speakWithBrowserSynthesis(cleanText);
    return;
  }

  const controller = new AbortController();
  activeTtsAbort = controller;

  try {
    const res = await fetch(resolveApiUrl('/api/tts'), {
      method: 'POST',
      headers: getApiRequestHeaders({ 'Content-Type': 'application/json' }),
      signal: controller.signal,
      body: JSON.stringify({ text: cleanText, voiceName: 'Puck' }),
    });

    if (res.status === 429) {
      // Silently back off cloud TTS for 60s and fall back to browser speechSynthesis
      ttsRateLimitedUntil = Date.now() + 60_000;
      if (!controller.signal.aborted) {
        await speakWithBrowserSynthesis(cleanText);
      }
      return;
    }

    if (!res.ok) {
      if (!controller.signal.aborted) {
        await speakWithBrowserSynthesis(cleanText);
      }
      return;
    }

    const data = await res.json();
    if (controller.signal.aborted) return;

    if (data?.audio) {
      await new Promise<void>((resolve) => {
        let settled = false;
        const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audio}`);
        activeAudioElement = audio;
        const done = () => {
          if (settled) return;
          settled = true;
          clearPlaybackWatchdog();
          if (activeAudioElement === audio) {
            audio.onended = null;
            audio.onerror = null;
            activeAudioElement = null;
          }
          if (activePlaybackResolver === done) activePlaybackResolver = null;
          resolve();
        };
        activePlaybackResolver = done;
        audio.onended = done;
        audio.onerror = done;

        clearPlaybackWatchdog();
        activePlaybackWatchdog = setTimeout(() => {
          try {
            audio.pause();
            audio.src = '';
          } catch {
            // ignore
          }
          done();
        }, 60_000);

        audio.play().catch(done);
      });
      return;
    }

    // No audio returned -> silently use browser synthesis
    if (!controller.signal.aborted) {
      await speakWithBrowserSynthesis(cleanText);
    }
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') return;
    // Silent fallback to browser speech synthesis when offline or TTS unavailable
    await speakWithBrowserSynthesis(cleanText);
  }
}
