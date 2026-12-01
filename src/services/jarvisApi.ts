import type { ChatContentTurn, GroundingSource, ToolCallItem } from '../types';
import {
  getApiRequestHeaders,
  getCustomApiKey,
  resolveApiUrl,
} from '../lib/apiConfig';
import { extractLearnedMemoriesDirect, streamChatDirect } from '../lib/directGemini';
import type { LearnedMemoryCandidate } from '../lib/memoryBank';

export interface StreamChatOptions {
  contents: ChatContentTurn[];
  enableSearch: boolean;
  enableHardwareTools: boolean;
  memoryContext?: string;
  signal?: AbortSignal;
  onDelta: (textChunk: string) => void;
  onGrounding?: (urls: GroundingSource[]) => void;
  onToolCall?: (calls: ToolCallItem[], modelContent: ChatContentTurn | null) => void;
}

export async function streamChat(options: StreamChatOptions): Promise<void> {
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

  resetWatchdog(30000);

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
      try {
        const json = await response.json();
        if (json?.error || json?.message) message = json.error || json.message;
      } catch {
        // keep default message
      }
      if (response.status === 404) {
        message =
          'Backend /api/chat route not found (404). Save your Gemini API key in Settings for automatic direct fallback.';
      }
      throw new Error(message);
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
          throw new Error(payload.message || 'Streaming response failed.');
        }
      };

      try {
        while (true) {
          resetWatchdog(30000);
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
      throw new Error('Connection timed out. Please try again.');
    }
    throw err;
  } finally {
    clearWatchdog();
    if (options.signal) {
      options.signal.removeEventListener('abort', onExternalAbort);
    }
  }

  if (fallbackToDirect) {
    const customKey = getCustomApiKey();
    if (!customKey) {
      throw new Error(
        'Backend /api/chat route not found (404). Add your Gemini API key in Settings to enable direct chat.'
      );
    }
    await streamChatDirect(customKey, options);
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

// Clean WAV Audio TTS player with instant cancellation, playback-end Promise, and browser fallback
let activeAudioElement: HTMLAudioElement | null = null;
let activeTtsAbort: AbortController | null = null;
let activePlaybackResolver: (() => void) | null = null;

function resolveActivePlayback(): void {
  if (activePlaybackResolver) {
    const fn = activePlaybackResolver;
    activePlaybackResolver = null;
    fn();
  }
}

export function stopSpokenReply(): void {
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

export async function speakReply(text: string): Promise<void> {
  stopSpokenReply();
  const cleanText = text.trim();
  if (!cleanText) return;

  const controller = new AbortController();
  activeTtsAbort = controller;

  try {
    const res = await fetch(resolveApiUrl('/api/tts'), {
      method: 'POST',
      headers: getApiRequestHeaders({ 'Content-Type': 'application/json' }),
      signal: controller.signal,
      body: JSON.stringify({ text: cleanText, voiceName: 'Puck' }),
    });

    if (!res.ok) throw new Error('TTS request failed');
    const data = await res.json();
    if (controller.signal.aborted) return;

    if (data?.audio) {
      await new Promise<void>((resolve) => {
        const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audio}`);
        activeAudioElement = audio;
        const done = () => {
          if (activeAudioElement === audio) activeAudioElement = null;
          if (activePlaybackResolver === done) activePlaybackResolver = null;
          resolve();
        };
        activePlaybackResolver = done;
        audio.onended = done;
        audio.onerror = done;
        audio.play().catch(done);
      });
      return;
    }
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') return;
    // Graceful fallback to browser speech synthesis when offline or TTS unavailable
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      await new Promise<void>((resolve) => {
        const utterance = new SpeechSynthesisUtterance(
          cleanText.replace(/[#*_`]/g, '').slice(0, 350)
        );
        utterance.lang = 'en-IN';
        const done = () => {
          if (activePlaybackResolver === done) activePlaybackResolver = null;
          resolve();
        };
        activePlaybackResolver = done;
        utterance.onend = done;
        utterance.onerror = done;
        window.speechSynthesis.speak(utterance);
      });
    }
  }
}
