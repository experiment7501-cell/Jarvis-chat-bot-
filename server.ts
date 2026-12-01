import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  type FunctionDeclaration,
  type LiveServerMessage,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check your API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildSystemInstruction(localTime?: string, memoryContext?: string): string {
  const timeInfo = localTime || new Date().toLocaleString();
  return [
    `Current local time: ${timeInfo}.`,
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

function parseInnerApiMessage(raw: string): string {
  let current = raw;
  for (let i = 0; i < 3; i++) {
    const trimmed = current.trim();
    if (!trimmed.startsWith('{')) break;
    try {
      const parsed = JSON.parse(trimmed) as { error?: { message?: string }; message?: string };
      const next = parsed?.error?.message || parsed?.message;
      if (typeof next === 'string' && next.trim()) {
        current = next;
      } else {
        break;
      }
    } catch {
      break;
    }
  }
  return current.trim();
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const clean = parseInnerApiMessage(raw);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'API key error. Please check your Gemini API key in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Rate limit reached. Please wait a moment and try again.',
    };
  }
  if (raw.includes('UNAVAILABLE') || raw.includes('503') || raw.includes('high demand')) {
    return {
      status: 503,
      message: 'Gemini is experiencing temporary high demand. Please try again in a moment.',
    };
  }
  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return {
      status: 404,
      message: 'Requested Gemini model is temporarily unavailable. Please try again.',
    };
  }
  return {
    status: 500,
    message: clean || 'Unable to reach Gemini service right now.',
  };
}

function isTransientDemandError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return (
    raw.includes('503') ||
    raw.includes('UNAVAILABLE') ||
    raw.includes('high demand') ||
    raw.includes('INTERNAL')
  );
}

function isQuotaError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractErrorMessage(event: unknown, fallback: string): string {
  if (event instanceof Error && event.message) {
    return parseInnerApiMessage(event.message);
  }
  if (
    event &&
    typeof event === 'object' &&
    'message' in event &&
    typeof (event as { message?: unknown }).message === 'string' &&
    (event as { message: string }).message.trim()
  ) {
    return parseInnerApiMessage((event as { message: string }).message);
  }
  return fallback;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Health endpoint (reports readiness without ever exposing secrets)
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      apiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  // Streaming Chat endpoint (SSE) using gemini-4-hydrogen
  app.post('/api/chat', async (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let clientDisconnected = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientDisconnected = true;
      }
    });

    const writeEvent = (event: string, data: unknown) => {
      if (!clientDisconnected && !res.writableEnded) {
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      }
    };

    try {
      const {
        contents,
        enableSearch = false,
        enableHardwareTools = true,
        memoryContext = '',
        localTime,
      } = req.body ?? {};

      if (!Array.isArray(contents) || contents.length === 0) {
        writeEvent('error', { message: 'Conversation contents are required.' });
        res.end();
        return;
      }

      const ai = createGeminiClient();

      const buildChatConfig = (useSearch: boolean, isLiteFallback: boolean): Record<string, unknown> => {
        const tools: Array<Record<string, unknown>> = [];
        if (useSearch) {
          tools.push({ googleSearch: {} });
        }
        if (enableHardwareTools) {
          tools.push({ functionDeclarations: hardwareToolDeclarations });
        }

        const cfg: Record<string, unknown> = {
          systemInstruction: buildSystemInstruction(localTime, memoryContext),
        };

        if (!isLiteFallback) {
          cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        }
        if (tools.length > 0) {
          cfg.tools = tools;
        }
        if (useSearch && enableHardwareTools) {
          cfg.toolConfig = { includeServerSideToolInvocations: true };
        }
        return cfg;
      };

      const executeStreamAttempt = async (model: string, useSearch: boolean) => {
        const isLite = model === 'gemini-3.1-flash-lite';
        const stream = await ai.models.generateContentStream({
          model,
          contents,
          config: buildChatConfig(useSearch, isLite),
        });

        const groundingUrls: Array<{ uri: string; title: string }> = [];
        const seenUris = new Set<string>();
        const pendingCalls: Array<{ id?: string; name?: string; args?: Record<string, unknown> }> = [];
        const seenCallKeys = new Set<string>();
        const accumulatedModelParts: unknown[] = [];
        let emittedAnyDelta = false;

        try {
          for await (const chunk of stream) {
            if (clientDisconnected) {
              return { completed: true };
            }

            if (chunk.text) {
              emittedAnyDelta = true;
              writeEvent('delta', { text: chunk.text });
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
        } catch (streamErr) {
          if (emittedAnyDelta) {
            throw streamErr;
          }
          throw streamErr;
        }

        if (clientDisconnected) {
          return { completed: true };
        }

        if (groundingUrls.length > 0) {
          writeEvent('grounding', { urls: groundingUrls });
        }

        if (pendingCalls.length > 0) {
          writeEvent('tool_call', {
            calls: pendingCalls,
            modelContent:
              accumulatedModelParts.length > 0
                ? { role: 'model', parts: accumulatedModelParts }
                : null,
          });
        }

        return { completed: true };
      };

      const runWithResilience = async (useSearch: boolean) => {
        const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
        let lastErr: unknown;

        for (const model of modelsToTry) {
          const maxAttempts = model === 'gemini-4-hydrogen' ? 2 : 2;
          for (let attempt = 0; attempt < maxAttempts; attempt++) {
            if (clientDisconnected) return;
            try {
              await executeStreamAttempt(model, useSearch);
              return;
            } catch (err) {
              lastErr = err;
              if (useSearch && isQuotaError(err)) {
                return await runWithResilience(false);
              }
              if (isTransientDemandError(err)) {
                if (attempt < maxAttempts - 1) {
                  await sleep(500);
                  continue;
                }
                // Move to next fallback model when primary model stays under 503 high demand
                break;
              }
              throw err;
            }
          }
        }
        throw lastErr;
      };

      await runWithResilience(Boolean(enableSearch));

      if (!clientDisconnected) {
        writeEvent('done', { ok: true });
      }
      if (!res.writableEnded) res.end();
    } catch (err) {
      if (!clientDisconnected) {
        const formatted = formatApiError(err);
        writeEvent('error', { message: formatted.message, status: formatted.status });
      }
      if (!res.writableEnded) res.end();
    }
  });

  // Text-to-Speech endpoint using gemini-3.8-flash-lite-tts (returns complete 24kHz WAV base64)
  app.post('/api/tts', async (req, res) => {
    try {
      const { text, voiceName = 'Puck' } = req.body ?? {};
      if (typeof text !== 'string' || !text.trim()) {
        res.status(400).json({ error: 'Text is required for speech synthesis.' });
        return;
      }

      const cleaned = text
        .replace(/```[\s\S]*?```/g, ' code snippet ')
        .replace(/[#*_`>[\]()]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 600);

      if (!cleaned) {
        res.json({ audio: null });
        return;
      }

      const ai = createGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [{ text: cleaned }],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const audioPart = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      const base64Audio = audioPart?.data ?? null;
      const mimeType = audioPart?.mimeType || 'audio/wav';

      res.json({ audio: base64Audio, mimeType });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Embeddings endpoint using gemini-embedding-2 for semantic memory recall
  app.post('/api/embed', async (req, res) => {
    try {
      const { text } = req.body ?? {};
      if (typeof text !== 'string' || !text.trim()) {
        res.status(400).json({ error: 'Text is required for embedding.' });
        return;
      }

      const ai = createGeminiClient();
      const result = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: [text.slice(0, 2000)],
      });

      const values = result.embeddings?.[0]?.values ?? null;
      res.json({ embedding: values });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  const server = http.createServer(app);

  // Live API WebSocket Bridge (/api/live) using gemini-3.8-live with keepalive heartbeat
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 4 * 1024 * 1024, // 4MB cap for safety
  });

  server.on('upgrade', (request, socket, head) => {
    const url = new URL(request.url || '/', `http://${request.headers.host}`);
    if (url.pathname === '/api/live') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', async (clientWs: WebSocket, request) => {
    const url = new URL(request.url || '/', `http://${request.headers.host}`);
    const mode = url.searchParams.get('mode') === 'camera' ? 'camera' : 'voice';

    const sendSafe = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        try {
          clientWs.send(JSON.stringify(payload));
        } catch {
          // Ignore send failures on closing sockets
        }
      }
    };

    let liveSession: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
    let isClosing = false;
    let isAlive = true;

    // 25s ping/pong keepalive prevents carrier/proxy idle disconnects on mobile
    clientWs.on('pong', () => {
      isAlive = true;
    });

    const heartbeat = setInterval(() => {
      if (isClosing || clientWs.readyState !== WebSocket.OPEN) {
        clearInterval(heartbeat);
        return;
      }
      if (!isAlive) {
        clientWs.terminate();
        return;
      }
      isAlive = false;
      try {
        clientWs.ping();
      } catch {
        clientWs.terminate();
      }
    }, 25000);

    const cleanupSession = () => {
      if (isClosing) return;
      isClosing = true;
      clearInterval(heartbeat);
      try {
        liveSession?.close();
      } catch {
        // Ignore already-closed session
      }
      liveSession = null;
    };

    clientWs.on('close', cleanupSession);
    clientWs.on('error', cleanupSession);

    try {
      const ai = createGeminiClient();
      const systemInstruction =
        mode === 'camera'
          ? 'You are JARVIS in live camera vision mode for Rupam Sir. Speak in natural, concise Hinglish. Observe the live camera feed accurately and answer questions directly without sci-fi filler or fabricated telemetry.'
          : 'You are JARVIS on a live voice call with Rupam Sir. Speak in warm, natural, crisp Hinglish—conversational, fast, and helpful, like a real voice call with a sharp assistant.';

      const connectedSession = await ai.live.connect({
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
            // Connected signal emitted right after liveSession is assigned below
          },
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;
            if (!content) return;

            if (content.interrupted) {
              sendSafe({ type: 'interrupted' });
            }

            if (content.inputTranscription?.text) {
              sendSafe({
                type: 'input_transcript',
                text: content.inputTranscription.text,
              });
            }

            if (content.outputTranscription?.text) {
              sendSafe({
                type: 'output_transcript',
                text: content.outputTranscription.text,
              });
            }

            for (const part of content.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendSafe({ type: 'audio', data: part.inlineData.data });
              }
            }

            if (content.turnComplete) {
              sendSafe({ type: 'turn_complete' });
            }
          },
          onerror: (event: unknown) => {
            const msg = extractErrorMessage(
              event,
              'Live voice session encountered a connection error.'
            );
            sendSafe({ type: 'error', message: msg });
          },
          onclose: (event: unknown) => {
            if (!isClosing) {
              const reason =
                event &&
                typeof event === 'object' &&
                'reason' in event &&
                typeof (event as { reason?: unknown }).reason === 'string'
                  ? (event as { reason: string }).reason.trim()
                  : '';
              if (reason) {
                sendSafe({ type: 'error', message: reason });
              } else {
                sendSafe({ type: 'closed' });
              }
            }
          },
        },
      });

      if (isClosing) {
        try {
          connectedSession.close();
        } catch {
          // Ignore already-closed session
        }
        return;
      }

      liveSession = connectedSession;
      sendSafe({ type: 'connected', mode });
    } catch (err) {
      const formatted = formatApiError(err);
      sendSafe({ type: 'error', message: formatted.message });
      cleanupSession();
      try {
        clientWs.close();
      } catch {
        // ignore
      }
      return;
    }

    clientWs.on('message', (raw) => {
      if (!liveSession || isClosing) return;
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          audio?: string;
          video?: string;
          text?: string;
        };

        if (typeof msg.audio === 'string' && msg.audio.length > 0) {
          liveSession.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (typeof msg.video === 'string' && msg.video.length > 0) {
          liveSession.sendRealtimeInput({
            video: { data: msg.video, mimeType: 'image/jpeg' },
          });
        } else if (typeof msg.text === 'string' && msg.text.trim()) {
          liveSession.sendRealtimeInput({ text: msg.text });
        }
      } catch {
        // Ignore malformed client frames
      }
    });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`JARVIS server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start JARVIS server:', err);
  process.exit(1);
});
