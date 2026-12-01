import {
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  type FunctionDeclaration,
  type LiveServerMessage,
} from '@google/genai';
import type { ChatContentTurn, GroundingSource, ToolCallItem } from '../types';

const CHAT_MODEL_CHAIN = [
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
] as const;

const hardwareToolDeclarations: FunctionDeclaration[] = [
  {
    name: 'take_photo',
    description:
      'Captures a photo using the device camera to read text, scan QR codes, or inspect what is in front of the user.',
  },
  {
    name: 'get_location',
    description:
      'Retrieves the user’s current GPS latitude, longitude, and accuracy from the device.',
  },
  {
    name: 'get_sensor_data',
    description:
      'Reads current accelerometer and gyroscope motion readings from the device.',
  },
];

function buildChatSystemInstruction(memoryContext?: string): string {
  return [
    `Current local time: ${new Date().toLocaleString()}.`,
    'You are JARVIS, a sharp, reliable personal AI assistant created for Rupam Sir.',
    'Style & Personality:',
    '- Warm, crisp, loyal, and direct—like a calm, ultra-capable chief of staff and trusted friend.',
    '- Default language is natural Hinglish (Hindi grammar and verbs with natural English technical/everyday terms), or Benglish if requested. Avoid robotic pure-English replies unless asked.',
    '- Be concise, accurate, and cleanly formatted in Markdown. Never announce internal modes or use cheesy sci-fi filler.',
    '- When asked for entertainment (songs, shayari, jokes), share real, culturally grounded Bollywood/classic/popular content unless explicitly asked to compose something original.',
    '- When using hardware tools (`take_photo`, `get_location`, `get_sensor_data`), invoke them directly without asking for extra confirmation, then synthesize the result clearly.',
    '- If asked to scroll or tap inside external third-party mobile apps after launching them, clearly explain that web browser sandboxing restricts physical touch control inside other apps.',
    memoryContext ? `\nRelevant saved memory context:\n${memoryContext}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function formatDirectError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return 'Invalid Gemini API key. Please check your saved key in Settings.';
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return 'Rate limit reached. Please wait a moment and try again.';
  }
  if (raw.includes('UNAVAILABLE') || raw.includes('503') || raw.includes('high demand')) {
    return 'Gemini is experiencing temporary high demand. Please try again in a moment.';
  }
  return raw || 'Unable to reach Gemini right now.';
}

export interface DirectStreamChatOptions {
  contents: ChatContentTurn[];
  enableSearch: boolean;
  enableHardwareTools: boolean;
  memoryContext?: string;
  signal?: AbortSignal;
  onDelta: (textChunk: string) => void;
  onGrounding?: (urls: GroundingSource[]) => void;
  onToolCall?: (calls: ToolCallItem[], modelContent: ChatContentTurn | null) => void;
}

/**
 * Direct browser fallback used when /api/chat returns 404 and the user has saved
 * their own Gemini API key in Settings.
 */
export async function streamChatDirect(
  apiKey: string,
  options: DirectStreamChatOptions
): Promise<void> {
  const ai = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });

  let lastErr: unknown;
  for (const model of CHAT_MODEL_CHAIN) {
    if (options.signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    const isHydrogen = model === 'gemini-4-hydrogen';
    const isFlashLite = model === 'gemini-3.1-flash-lite';
    const tools: Array<Record<string, unknown>> = [];
    if (options.enableSearch) tools.push({ googleSearch: {} });
    if (options.enableHardwareTools) tools.push({ functionDeclarations: hardwareToolDeclarations });

    const cfg: Record<string, unknown> = {
      systemInstruction: buildChatSystemInstruction(options.memoryContext),
      ...(options.signal ? { abortSignal: options.signal } : {}),
    };
    if (isFlashLite) {
      cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
    } else if (isHydrogen) {
      cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
    }
    if (tools.length > 0) cfg.tools = tools;
    if (options.enableSearch && options.enableHardwareTools) {
      cfg.toolConfig = { includeServerSideToolInvocations: true };
    }

    let emittedAnyDelta = false;
    const groundingUrls: GroundingSource[] = [];
    const seenUris = new Set<string>();
    const pendingCalls: ToolCallItem[] = [];
    const seenCallKeys = new Set<string>();
    const accumulatedModelParts: unknown[] = [];

    try {
      const responseStream = await ai.models.generateContentStream({
        model,
        contents: options.contents as any,
        config: cfg,
      });

      for await (const chunk of responseStream) {
        if (options.signal?.aborted) {
          throw new DOMException('Aborted', 'AbortError');
        }

        if (chunk.text) {
          emittedAnyDelta = true;
          options.onDelta(chunk.text);
        }

        const candidateParts = chunk.candidates?.[0]?.content?.parts;
        if (Array.isArray(candidateParts) && candidateParts.length > 0) {
          for (const part of candidateParts) {
            accumulatedModelParts.push(part);
          }
        }

        const calls = chunk.functionCalls;
        if (calls && calls.length > 0) {
          for (const c of calls) {
            const key = c.id || `${c.name}:${JSON.stringify(c.args || {})}`;
            if (!seenCallKeys.has(key)) {
              seenCallKeys.add(key);
              pendingCalls.push({
                id: c.id,
                name: c.name,
                args: (c.args as Record<string, unknown>) || {},
              });
            }
          }
        }

        const chunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
        if (Array.isArray(chunks)) {
          for (const c of chunks) {
            const web = (c as { web?: { uri?: string; title?: string } }).web;
            if (web?.uri && !seenUris.has(web.uri)) {
              seenUris.add(web.uri);
              groundingUrls.push({ uri: web.uri, title: web.title || web.uri });
            }
          }
        }
      }

      if (groundingUrls.length > 0) {
        options.onGrounding?.(groundingUrls);
      }
      if (pendingCalls.length > 0) {
        options.onToolCall?.(
          pendingCalls,
          accumulatedModelParts.length > 0
            ? ({ role: 'model', parts: accumulatedModelParts } as ChatContentTurn)
            : null
        );
      }
      return;
    } catch (err) {
      if ((err as Error)?.name === 'AbortError' || options.signal?.aborted) {
        throw err;
      }
      if (emittedAnyDelta) {
        throw new Error(formatDirectError(err));
      }
      lastErr = err;
      const raw = err instanceof Error ? err.message : String(err);
      if (
        raw.includes('429') ||
        raw.includes('RESOURCE_EXHAUSTED') ||
        raw.includes('503') ||
        raw.includes('UNAVAILABLE') ||
        raw.includes('404')
      ) {
        continue;
      }
      throw new Error(formatDirectError(err));
    }
  }

  throw new Error(formatDirectError(lastErr));
}

export interface DirectLiveCallbacks {
  onConnected: () => void;
  onAudio: (base64Pcm24k: string) => void;
  onInterrupted: () => void;
  onInputTranscript?: (text: string) => void;
  onOutputTranscript?: (text: string) => void;
  onTurnComplete?: () => void;
  onError: (message: string) => void;
  onClose: (reason?: string) => void;
}

export interface DirectLiveController {
  sendAudio: (base64Pcm16k: string) => void;
  sendVideo: (base64Jpeg: string) => void;
  close: () => void;
}

/**
 * Direct client-side Gemini Live API session (gemini-3.8-live) used whenever the
 * user has saved a custom Gemini API key in Settings — enables Live Voice Call
 * and Live Camera natively on Vercel without a persistent WebSocket backend.
 */
export async function connectDirectLiveSession(params: {
  apiKey: string;
  mode: 'voice' | 'camera';
  callbacks: DirectLiveCallbacks;
}): Promise<DirectLiveController> {
  const { apiKey, mode, callbacks } = params;
  const ai = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });

  const systemInstruction =
    mode === 'camera'
      ? 'You are JARVIS in live camera vision mode for Rupam Sir. Speak in natural, concise Hinglish. Observe the live camera feed accurately and answer questions directly without sci-fi filler or fabricated telemetry.'
      : 'You are JARVIS on a live voice call with Rupam Sir. Speak in warm, natural, crisp Hinglish—conversational, fast, and helpful, like a real voice call with a sharp assistant.';

  let closed = false;
  let session: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;

  try {
    session = await ai.live.connect({
      model: 'gemini-3.8-live',
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } },
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        systemInstruction,
      },
      callbacks: {
        onopen: () => {
          // Signal ready once session reference is assigned below
        },
        onmessage: (message: LiveServerMessage) => {
          if (closed) return;
          const content = message.serverContent;
          if (!content) return;

          if (content.interrupted) {
            callbacks.onInterrupted();
          }
          if (content.inputTranscription?.text) {
            callbacks.onInputTranscript?.(content.inputTranscription.text);
          }
          if (content.outputTranscription?.text) {
            callbacks.onOutputTranscript?.(content.outputTranscription.text);
          }
          for (const part of content.modelTurn?.parts ?? []) {
            if (part.inlineData?.data) {
              callbacks.onAudio(part.inlineData.data);
            }
          }
          if (content.turnComplete) {
            callbacks.onTurnComplete?.();
          }
        },
        onerror: (event: unknown) => {
          if (closed) return;
          const msg =
            event instanceof Error
              ? formatDirectError(event)
              : event &&
                  typeof event === 'object' &&
                  'message' in event &&
                  typeof (event as { message?: unknown }).message === 'string'
                ? formatDirectError((event as { message: string }).message)
                : 'Live Gemini connection encountered an error.';
          callbacks.onError(msg);
        },
        onclose: (event: unknown) => {
          if (closed) return;
          const reason =
            event &&
            typeof event === 'object' &&
            'reason' in event &&
            typeof (event as { reason?: unknown }).reason === 'string'
              ? (event as { reason: string }).reason.trim()
              : '';
          callbacks.onClose(reason || undefined);
        },
      },
    });
  } catch (err) {
    throw new Error(formatDirectError(err));
  }

  if (closed) {
    try {
      session.close();
    } catch {
      // ignore
    }
    return {
      sendAudio: () => {},
      sendVideo: () => {},
      close: () => {},
    };
  }

  callbacks.onConnected();

  return {
    sendAudio: (base64Pcm16k: string) => {
      if (closed || !session || !base64Pcm16k) return;
      try {
        session.sendRealtimeInput({
          audio: { data: base64Pcm16k, mimeType: 'audio/pcm;rate=16000' },
        });
      } catch {
        // ignore transient send errors during disconnect
      }
    },
    sendVideo: (base64Jpeg: string) => {
      if (closed || !session || !base64Jpeg) return;
      try {
        session.sendRealtimeInput({
          video: { data: base64Jpeg, mimeType: 'image/jpeg' },
        });
      } catch {
        // ignore transient send errors during disconnect
      }
    },
    close: () => {
      if (closed) return;
      closed = true;
      try {
        session?.close();
      } catch {
        // ignore
      }
      session = null;
    },
  };
}
