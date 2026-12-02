import {
  GoogleGenAI,
  ThinkingLevel,
  Type,
  type FunctionDeclaration,
} from '@google/genai';

const NATIVE_CAPACITOR_ORIGINS = new Set([
  'https://localhost',
  'http://localhost',
  'capacitor://localhost',
  'ionic://localhost',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]);

const CHAT_MODEL_CHAIN = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-4-hydrogen',
] as const;

const modelCooldownUntil = new Map<string, number>();

function getOrderedChatModels(): string[] {
  const now = Date.now();
  const ready: string[] = [];
  const cooling: Array<{ model: string; until: number }> = [];
  for (const model of CHAT_MODEL_CHAIN) {
    const until = modelCooldownUntil.get(model) ?? 0;
    if (until <= now) ready.push(model);
    else cooling.push({ model, until });
  }
  cooling.sort((a, b) => a.until - b.until);
  if (ready.length === 0 && cooling.length > 0) {
    return [cooling[0].model];
  }
  return [...ready, ...cooling.map((c) => c.model)];
}

function markModelCooldown(model: string, durationMs: number): void {
  modelCooldownUntil.set(model, Date.now() + durationMs);
}

const automationToolDeclarations: FunctionDeclaration[] = [
  {
    name: 'take_camera_snapshot',
    description:
      'Captures a live photo using the device camera to read text, scan QR codes, or inspect what is in front of the user.',
  },
  {
    name: 'get_gps_location',
    description:
      'Retrieves the user’s current GPS latitude, longitude, and accuracy from the device.',
  },
  {
    name: 'get_sensor_data',
    description:
      'Reads current accelerometer and gyroscope motion readings from the device.',
  },
  {
    name: 'open_url',
    description: 'Opens an https:// or http:// website URL in the browser or Android OS.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        url: { type: Type.STRING, description: 'Full website URL or domain to open.' },
      },
      required: ['url'],
    },
  },
  {
    name: 'search_youtube',
    description: 'Opens YouTube and searches for a song, video, tutorial, or channel.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'YouTube search query.' },
      },
      required: ['query'],
    },
  },
  {
    name: 'send_whatsapp',
    description: 'Opens WhatsApp to message a phone number or pre-fill a WhatsApp message.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        phone: { type: Type.STRING, description: 'Optional phone number with country code.' },
        message: { type: Type.STRING, description: 'Message text to pre-fill in WhatsApp.' },
      },
      required: ['message'],
    },
  },
  {
    name: 'make_call',
    description: 'Launches the phone dialer with a specified phone number.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        phoneNumber: { type: Type.STRING, description: 'Phone number to dial.' },
      },
      required: ['phoneNumber'],
    },
  },
  {
    name: 'send_sms',
    description: 'Opens the SMS app on Android/mobile with recipient number and optional message.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        phoneNumber: { type: Type.STRING, description: 'Recipient phone number.' },
        message: { type: Type.STRING, description: 'Optional SMS message body.' },
      },
      required: ['phoneNumber'],
    },
  },
  {
    name: 'navigate_maps',
    description: 'Starts Google Maps directions or Android turn-by-turn navigation to a place.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        destination: { type: Type.STRING, description: 'Destination address or landmark.' },
      },
      required: ['destination'],
    },
  },
  {
    name: 'copy_to_clipboard',
    description: 'Copies text directly to the user’s system clipboard.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        text: { type: Type.STRING, description: 'Text to copy.' },
      },
      required: ['text'],
    },
  },
  {
    name: 'set_timer_alarm',
    description: 'Sets a countdown timer or alarm (native Android Clock + in-app live timer).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        mode: { type: Type.STRING, description: 'Either "timer" or "alarm".' },
        durationSeconds: { type: Type.INTEGER, description: 'Timer duration in seconds.' },
        durationMinutes: { type: Type.NUMBER, description: 'Timer duration in minutes.' },
        hour: { type: Type.INTEGER, description: 'Alarm hour (0-23).' },
        minute: { type: Type.INTEGER, description: 'Alarm minute (0-59).' },
        label: { type: Type.STRING, description: 'Short label for the timer or alarm.' },
      },
      required: ['mode'],
    },
  },
  {
    name: 'open_android_app',
    description: 'Launches an installed Android mobile application by app name (e.g., WhatsApp, YouTube, Spotify, Instagram, Camera, Settings, Maps).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        appName: { type: Type.STRING, description: 'Human-readable Android app name.' },
        packageName: { type: Type.STRING, description: 'Optional Android package name.' },
      },
      required: ['appName'],
    },
  },
  {
    name: 'android_system_control',
    description: 'Controls Android mobile hardware or opens Android settings panels (flashlight_on, flashlight_off, volume_up, volume_down, mute, wifi_settings, bluetooth_settings, display_settings, sound_settings, location_settings, battery_settings, settings).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        command: {
          type: Type.STRING,
          description:
            'One of: flashlight_on, flashlight_off, volume_up, volume_down, mute, wifi_settings, bluetooth_settings, display_settings, sound_settings, location_settings, battery_settings, settings.',
        },
        value: { type: Type.STRING, description: 'Optional extra setting value.' },
      },
      required: ['command'],
    },
  },
  {
    name: 'open_pc_app',
    description: 'Launches a desktop application on the user’s PC via the Local OS Bridge (e.g., Chrome, VS Code, Notepad, Calculator, Spotify, Terminal).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        appName: { type: Type.STRING, description: 'Desktop application name to launch.' },
      },
      required: ['appName'],
    },
  },
  {
    name: 'system_control',
    description: 'Runs a PC OS control command via the Local OS Bridge: volume_up, volume_down, mute, screenshot, lock, shutdown, restart.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        command: {
          type: Type.STRING,
          description: 'One of: volume_up, volume_down, mute, screenshot, lock, shutdown, restart.',
        },
      },
      required: ['command'],
    },
  },
  {
    name: 'type_text',
    description: 'Types text into the currently focused desktop window via the Local OS Bridge.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        text: { type: Type.STRING, description: 'Text to type on the PC.' },
      },
      required: ['text'],
    },
  },
  {
    name: 'press_hotkey',
    description: 'Presses a desktop keyboard shortcut via the Local OS Bridge (e.g., ["ctrl", "c"] or ["alt", "tab"]).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        keys: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'List of keys to press simultaneously.',
        },
      },
      required: ['keys'],
    },
  },
  {
    name: 'run_custom_script',
    description: 'Runs a custom terminal/shell command on the user’s PC via the Local OS Bridge (the UI will require explicit user confirmation first).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        command: { type: Type.STRING, description: 'Shell command to execute on the PC.' },
      },
      required: ['command'],
    },
  },
  {
    name: 'get_system_stats',
    description: 'Reads desktop CPU, RAM, OS, and battery statistics via the Local OS Bridge.',
  },
];

function isAllowedOrigin(origin: string | null, hostHeader: string | null): boolean {
  if (!origin) return true;
  if (NATIVE_CAPACITOR_ORIGINS.has(origin)) return true;

  try {
    const parsedOrigin = new URL(origin);
    if (hostHeader && parsedOrigin.host === hostHeader) {
      return true;
    }
    if (process.env.APP_URL) {
      const appOrigin = new URL(process.env.APP_URL).origin;
      if (origin === appOrigin) return true;
    }
    if (process.env.ALLOWED_ORIGINS) {
      const extra = process.env.ALLOWED_ORIGINS.split(',').map((s) => s.trim());
      if (extra.includes(origin)) return true;
    }
  } catch {
    return false;
  }

  return false;
}

function buildCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const headers: Record<string, string> = {};

  if (origin && isAllowedOrigin(origin, host)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Vary'] = 'Origin';
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization, x-gemini-api-key';
    headers['Access-Control-Max-Age'] = '86400';
  }

  return headers;
}

function buildSystemInstruction(localTime?: string, memoryContext?: string): string {
  const timeInfo = localTime || new Date().toLocaleString();
  return [
    `Current local time: ${timeInfo}.`,
    'You are JARVIS, a sharp, reliable personal AI assistant.',
    'Style & Personality:',
    '- Warm, crisp, loyal, and direct—like a calm, ultra-capable chief of staff and trusted companion.',
    '- Addressing the user: If the user’s name is stored in the Persistent Memory Bank below (or if they tell you their name during the chat), address them naturally by their name. If no name is known yet, ALWAYS address them respectfully as "Sir" — never invent or guess a name.',
    '- Default language is natural Hinglish (Hindi grammar and verbs with natural English technical/everyday terms), or Benglish if requested. Avoid robotic pure-English replies unless asked.',
    '- Be concise, accurate, and cleanly formatted in Markdown. Never announce internal modes or use cheesy sci-fi filler.',
    '- When asked for entertainment (songs, shayari, jokes), share real, culturally grounded Bollywood/classic/popular content unless explicitly asked to compose something original.',
    '- Always respect and personalize replies using the Persistent Memory Bank below whenever relevant.',
    '- You have real browser, Android mobile, and Local PC OS automation tools. Whenever the user asks to open a site/app, search YouTube, send WhatsApp/SMS, place a call, navigate Maps, set a timer/alarm, copy text, control Android flashlight/volume/settings, or run PC actions, invoke the matching tool directly without asking redundant permission. (Sensitive PC commands like shutdown/scripts automatically prompt an inline confirmation button in the UI.)',
    '- If the Local PC Bridge responds offline, politely tell the user to start `jarvis_os_bridge.py` on their PC (downloadable from Settings -> Local OS Bridge).',
    memoryContext ? `\nPersistent Memory Bank & Relevant Context:\n${memoryContext}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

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
      message: 'Invalid Gemini API key. Check your saved key in Settings or Vercel Environment Variables.',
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
  if (raw.includes('STREAM_TIMEOUT')) {
    return {
      status: 504,
      message: 'Gemini took too long to respond. Please try again.',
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
  return (
    raw.includes('429') ||
    raw.includes('RESOURCE_EXHAUSTED') ||
    raw.toLowerCase().includes('quota') ||
    raw.toLowerCase().includes('rate limit')
  );
}

function isModelNotFoundError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return raw.includes('404') || raw.includes('NOT_FOUND') || raw.includes('is not found');
}

function parseRetryDelaySeconds(err: unknown, fallbackSeconds = 15): number {
  const raw = err instanceof Error ? err.message : String(err);
  const match = raw.match(/retryDelay["']?\s*[:=]\s*["']?(\d+(?:\.\d+)?)s/i);
  if (match) {
    const seconds = Number(match[1]);
    if (Number.isFinite(seconds) && seconds > 0) {
      return Math.min(90, Math.max(5, Math.ceil(seconds)));
    }
  }
  return fallbackSeconds;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeIncomingContents(body: Record<string, unknown>): unknown[] | null {
  if (Array.isArray(body.contents) && body.contents.length > 0) {
    return body.contents;
  }

  // Also accept simple { messages: [{ role, content/text, imageBase64, mimeType }] } payloads
  if (Array.isArray(body.messages) && body.messages.length > 0) {
    const converted = body.messages
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        const msg = item as {
          role?: string;
          content?: string;
          text?: string;
          imageBase64?: string;
          mimeType?: string;
        };
        const parts: Array<Record<string, unknown>> = [];
        const text = typeof msg.content === 'string' ? msg.content : msg.text;
        if (typeof text === 'string' && text.trim()) {
          parts.push({ text: text.trim() });
        }
        if (typeof msg.imageBase64 === 'string' && msg.imageBase64.trim()) {
          parts.push({
            inlineData: {
              mimeType: msg.mimeType || 'image/jpeg',
              data: msg.imageBase64.trim(),
            },
          });
        }
        if (parts.length === 0) return null;
        return {
          role: msg.role === 'assistant' || msg.role === 'model' ? 'model' : 'user',
          parts,
        };
      })
      .filter(Boolean);

    if (converted.length > 0) return converted;
  }

  return null;
}

export async function OPTIONS(request: Request): Promise<Response> {
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const allowed = Boolean(origin && isAllowedOrigin(origin, host));
  return new Response(null, {
    status: allowed ? 204 : 403,
    headers: buildCorsHeaders(request),
  });
}

export async function POST(request: Request): Promise<Response> {
  const corsHeaders = buildCorsHeaders(request);

  const headerKey = (request.headers.get('x-gemini-api-key') || '').trim();
  const apiKey = headerKey || (process.env.GEMINI_API_KEY || '').trim();

  if (!apiKey) {
    return new Response(
      JSON.stringify({
        error:
          'No Gemini API key configured. Add your key in Settings or set GEMINI_API_KEY in Vercel Environment Variables.',
      }),
      {
        status: 401,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          ...corsHeaders,
        },
      }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON request body.' }), {
      status: 400,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        ...corsHeaders,
      },
    });
  }

  const contents = normalizeIncomingContents(body);
  if (!contents) {
    return new Response(JSON.stringify({ error: 'Conversation contents are required.' }), {
      status: 400,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        ...corsHeaders,
      },
    });
  }

  const enableSearch = Boolean(body.enableSearch);
  const enableHardwareTools = body.enableHardwareTools !== false;
  const memoryContext = typeof body.memoryContext === 'string' ? body.memoryContext : '';
  const localTime = typeof body.localTime === 'string' ? body.localTime : undefined;

  const ai = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const buildChatConfig = (model: string, useSearch: boolean): Record<string, unknown> => {
    const isHydrogen = model === 'gemini-4-hydrogen';
    const isFlashLite = model === 'gemini-3.1-flash-lite';
    const tools: Array<Record<string, unknown>> = [];
    if (useSearch) {
      tools.push({ googleSearch: {} });
    }
    if (enableHardwareTools) {
      tools.push({ functionDeclarations: automationToolDeclarations });
    }

    const cfg: Record<string, unknown> = {
      systemInstruction: buildSystemInstruction(localTime, memoryContext),
    };

    if (isFlashLite) {
      cfg.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
    } else if (isHydrogen) {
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

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const writeRaw = (chunk: string) => {
        if (!closed && !request.signal.aborted) {
          controller.enqueue(encoder.encode(chunk));
        }
      };
      const writeEvent = (event: string, data: unknown) => {
        writeRaw(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      };

      const finish = () => {
        if (!closed) {
          closed = true;
          try {
            controller.close();
          } catch {
            // ignore already closed stream
          }
        }
      };

      writeRaw(': open\n\n');

      const executeStreamAttempt = async (model: string, useSearch: boolean) => {
        const attemptAbort = new AbortController();
        const onReqAbort = () => attemptAbort.abort();
        request.signal.addEventListener('abort', onReqAbort, { once: true });

        const raceWithTimeout = <T,>(promise: Promise<T>, ms: number, label: string): Promise<T> =>
          new Promise<T>((resolve, reject) => {
            const timer = setTimeout(() => {
              attemptAbort.abort();
              reject(new Error(`STREAM_TIMEOUT: ${label} after ${ms}ms`));
            }, ms);
            promise.then(
              (val) => {
                clearTimeout(timer);
                resolve(val);
              },
              (err) => {
                clearTimeout(timer);
                reject(err);
              }
            );
          });

        const cfg = buildChatConfig(model, useSearch);
        cfg.abortSignal = attemptAbort.signal;

        const groundingUrls: Array<{ uri: string; title: string }> = [];
        const seenUris = new Set<string>();
        const pendingCalls: Array<{ id?: string; name?: string; args?: Record<string, unknown> }> = [];
        const seenCallKeys = new Set<string>();
        const accumulatedModelParts: unknown[] = [];
        let emittedAnyDelta = false;

        try {
          const responseStream = await raceWithTimeout(
            ai.models.generateContentStream({
              model,
              contents: contents as any,
              config: cfg,
            }),
            15000,
            `${model} connect`
          );

          const iterator = responseStream[Symbol.asyncIterator]();
          while (true) {
            if (request.signal.aborted) {
              attemptAbort.abort();
              return;
            }

            const timeoutMs = emittedAnyDelta ? 20000 : 15000;
            const nextResult = await raceWithTimeout(iterator.next(), timeoutMs, `${model} chunk`);
            if (nextResult.done) break;
            const chunk = nextResult.value;

            if (request.signal.aborted) {
              attemptAbort.abort();
              return;
            }

            if (chunk.text) {
              emittedAnyDelta = true;
              writeEvent('delta', { text: chunk.text });
            }

            const candidateParts = chunk.candidates?.[0]?.content?.parts;
            if (Array.isArray(candidateParts) && candidateParts.length > 0) {
              for (const part of candidateParts) {
                const p = part as Record<string, unknown>;
                const hasText = typeof p.text === 'string' && p.text.length > 0;
                if (hasText || p.functionCall || p.thoughtSignature || p.inlineData) {
                  accumulatedModelParts.push(part);
                }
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
          if (emittedAnyDelta && streamErr && typeof streamErr === 'object') {
            (streamErr as { __emittedDelta?: boolean }).__emittedDelta = true;
          }
          throw streamErr;
        } finally {
          request.signal.removeEventListener('abort', onReqAbort);
        }

        if (request.signal.aborted) return;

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
      };

      const runWithResilience = async (useSearch: boolean, allowOneRetry = true) => {
        const modelsToTry = getOrderedChatModels();
        let lastErr: unknown;
        let searchDisabledFallbackTried = false;
        let lastViableModel: string | null = null;

        for (const model of modelsToTry) {
          if (request.signal.aborted) return;
          try {
            await executeStreamAttempt(model, useSearch);
            modelCooldownUntil.delete(model);
            return;
          } catch (err) {
            lastErr = err;
            if ((err as { __emittedDelta?: boolean })?.__emittedDelta) {
              throw err;
            }
            const errMsg = err instanceof Error ? err.message : String(err);
            const isTimeout = errMsg.includes('STREAM_TIMEOUT');
            const isInvalidArg = errMsg.includes('400') || errMsg.includes('INVALID_ARGUMENT');

            if (!isModelNotFoundError(err)) {
              lastViableModel = lastViableModel ?? model;
            }

            if (useSearch && !searchDisabledFallbackTried && (isQuotaError(err) || isInvalidArg)) {
              searchDisabledFallbackTried = true;
              return await runWithResilience(false, allowOneRetry);
            }

            if (isModelNotFoundError(err)) {
              markModelCooldown(model, 5 * 60 * 1000);
              continue;
            }
            if (isQuotaError(err)) {
              markModelCooldown(model, Math.min(20000, parseRetryDelaySeconds(err, 12) * 1000));
              continue;
            }
            if (isTimeout) {
              markModelCooldown(model, 15000);
              continue;
            }
            if (isTransientDemandError(err)) {
              markModelCooldown(model, 10000);
              continue;
            }
            if (isInvalidArg) {
              continue;
            }

            throw err;
          }
        }

        if (
          allowOneRetry &&
          lastViableModel &&
          (isTransientDemandError(lastErr) || isQuotaError(lastErr)) &&
          !request.signal.aborted
        ) {
          await sleep(1200);
          await executeStreamAttempt(lastViableModel, false);
          modelCooldownUntil.delete(lastViableModel);
          return;
        }

        throw lastErr;
      };

      try {
        await runWithResilience(enableSearch);
        if (!request.signal.aborted) {
          writeEvent('done', { ok: true });
        }
      } catch (err) {
        if (!request.signal.aborted) {
          const formatted = formatApiError(err);
          writeEvent('error', {
            message: formatted.message,
            status: formatted.status,
            ...(formatted.status === 429
              ? { retryAfterSeconds: parseRetryDelaySeconds(err, 15) }
              : {}),
          });
        }
      } finally {
        finish();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
      ...corsHeaders,
    },
  });
}
