import { GoogleGenAI } from '@google/genai';

const NATIVE_CAPACITOR_ORIGINS = new Set([
  'https://localhost',
  'http://localhost',
  'capacitor://localhost',
  'ionic://localhost',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]);

const ttsCache = new Map<string, { audio: string; mimeType: string }>();
const TTS_CACHE_MAX = 25;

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

  let body: { text?: unknown; voiceName?: unknown };
  try {
    body = (await request.json()) as { text?: unknown; voiceName?: unknown };
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON request body.' }), {
      status: 400,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        ...corsHeaders,
      },
    });
  }

  const text = typeof body.text === 'string' ? body.text : '';
  const voiceName = typeof body.voiceName === 'string' && body.voiceName.trim() ? body.voiceName.trim() : 'Puck';

  if (!text.trim()) {
    return new Response(JSON.stringify({ error: 'Text is required for speech synthesis.' }), {
      status: 400,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        ...corsHeaders,
      },
    });
  }

  const cleaned = text
    .replace(/```[\s\S]*?```/g, ' code snippet ')
    .replace(/https?:\/\/\S+/g, ' link ')
    .replace(/[#*_`>[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 600);

  if (!cleaned) {
    return new Response(JSON.stringify({ audio: null }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        ...corsHeaders,
      },
    });
  }

  const cacheKey = `${voiceName}:${cleaned}`;
  const cached = ttsCache.get(cacheKey);
  if (cached) {
    return new Response(JSON.stringify(cached), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        ...corsHeaders,
      },
    });
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const synthesize = async (withStyle: boolean) =>
      ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              withStyle
                ? ({
                    text: cleaned,
                    speechMetadata: {
                      style:
                        'Warm, crisp, calm British-Indian personal AI assistant speaking natural Hinglish',
                    },
                  } as any)
                : { text: cleaned },
            ],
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

    let response;
    try {
      response = await synthesize(true);
    } catch (styleErr) {
      const msg = styleErr instanceof Error ? styleErr.message : String(styleErr);
      if (msg.includes('400') || msg.includes('INVALID_ARGUMENT')) {
        response = await synthesize(false);
      } else {
        throw styleErr;
      }
    }

    const responseParts = response.candidates?.[0]?.content?.parts ?? [];
    const audioPart = responseParts.find((p) => Boolean(p?.inlineData?.data))?.inlineData;
    const base64Audio = audioPart?.data ?? null;
    const mimeType = audioPart?.mimeType || 'audio/wav';

    if (base64Audio) {
      if (ttsCache.size >= TTS_CACHE_MAX) {
        const firstKey = ttsCache.keys().next().value;
        if (firstKey) ttsCache.delete(firstKey);
      }
      ttsCache.set(cacheKey, { audio: base64Audio, mimeType });
    }

    return new Response(JSON.stringify({ audio: base64Audio, mimeType }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        ...corsHeaders,
      },
    });
  } catch (err) {
    const raw = err instanceof Error ? err.message : String(err);
    const status = raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')
      ? 429
      : raw.includes('403') || raw.includes('API_KEY_INVALID')
        ? 403
        : 500;
    return new Response(
      JSON.stringify({
        error:
          status === 403
            ? 'Invalid Gemini API key.'
            : status === 429
              ? 'Rate limit reached. Please wait a moment and try again.'
              : 'Unable to synthesize speech right now.',
      }),
      {
        status,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          ...corsHeaders,
        },
      }
    );
  }
}
