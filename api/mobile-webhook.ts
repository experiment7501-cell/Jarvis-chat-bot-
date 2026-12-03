const ALLOWED_MACRODROID_HOST = 'trigger.macrodroid.com';
const DEVICE_ID_SEGMENT_REGEX = /^[a-zA-Z0-9_-]{8,80}$/;
const TRIGGER_DECODED_REGEX = /^[a-zA-Z0-9._~ -]{1,80}$/;
const ACTION_NAME_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
const APP_SLUG_REGEX = /^[a-zA-Z0-9._ -]{1,64}$/;
const PACKAGE_NAME_REGEX = /^(?:none|[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+)$/;
const DIRECTION_REGEX = /^(?:up|down|left|right)$/i;
const QUERY_KEY_REGEX = /^[a-zA-Z0-9_-]{1,32}$/;

const NATIVE_CAPACITOR_ORIGINS = new Set([
  'https://localhost',
  'http://localhost',
  'capacitor://localhost',
  'ionic://localhost',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]);

interface RelayRequestBody {
  fullWebhookUrl?: string;
  webhookUrl?: string;
  action?: string;
  app?: string;
  value?: string;
  text?: string;
  phone?: string;
  direction?: string;
  packageName?: string;
}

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

function getRequestHost(request: Request): string | null {
  const headerHost = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (headerHost) return headerHost;
  try {
    return new URL(request.url).host;
  } catch {
    return null;
  }
}

function buildCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('origin');
  const host = getRequestHost(request);
  const headers: Record<string, string> = {
    'Cache-Control': 'no-store',
  };

  if (origin && isAllowedOrigin(origin, host)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Vary'] = 'Origin';
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization, x-gemini-api-key';
    headers['Access-Control-Max-Age'] = '86400';
  }

  return headers;
}

function jsonResponse(
  request: Request,
  status: number,
  payload: Record<string, unknown>
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...buildCorsHeaders(request),
    },
  });
}

function sanitizeParamValue(raw: unknown, maxLen: number): string {
  return String(raw || '')
    .replace(/[\r\n\0]/g, ' ')
    .trim()
    .slice(0, maxLen);
}

/**
 * Encodes query parameters using RFC 3986 `%20` (instead of `+`) so MacroDroid
 * local variables `[lv=...]` never receive literal `+` characters in place of spaces.
 */
function encodeMacroDroidQuery(entries: Array<[string, string]>): string {
  return entries
    .filter(([k, v]) => k.length > 0 && v.length > 0)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
}

function validateAndEncodeTriggerSegment(rawSegment: string): string | null {
  let decoded = '';
  try {
    decoded = decodeURIComponent(rawSegment).trim();
  } catch {
    return null;
  }
  if (!decoded || decoded.includes('..') || decoded.includes('/') || decoded.includes('\\')) {
    return null;
  }
  if (!TRIGGER_DECODED_REGEX.test(decoded)) {
    return null;
  }
  return encodeURIComponent(decoded);
}

export async function OPTIONS(request: Request): Promise<Response> {
  const origin = request.headers.get('origin');
  const host = getRequestHost(request);
  const allowed = Boolean(origin && isAllowedOrigin(origin, host));
  return new Response(null, {
    status: allowed ? 204 : 403,
    headers: buildCorsHeaders(request),
  });
}

export async function POST(request: Request): Promise<Response> {
  let body: RelayRequestBody;
  try {
    const rawText = await request.text();
    if (rawText.length > 16 * 1024) {
      return jsonResponse(request, 413, {
        ok: false,
        httpStatus: 413,
        error: 'Request payload too large.',
      });
    }
    body = rawText.trim() ? (JSON.parse(rawText) as RelayRequestBody) : {};
  } catch {
    return jsonResponse(request, 400, {
      ok: false,
      httpStatus: 400,
      error: 'Invalid JSON request body.',
    });
  }

  const rawFullUrl = sanitizeParamValue(body.fullWebhookUrl, 512);
  const rawWebhookUrl = sanitizeParamValue(body.webhookUrl, 256).replace(/\/+$/, '');
  const bodyAction = sanitizeParamValue(body.action, 64);
  const bodyApp = sanitizeParamValue(body.app, 64);
  const bodyValue = sanitizeParamValue(body.value, 240);
  const bodyText = sanitizeParamValue(body.text, 240);
  const bodyPhone = sanitizeParamValue(body.phone, 40).replace(/[^\d+]/g, '');
  const bodyDirection = sanitizeParamValue(body.direction, 16).toLowerCase();
  const bodyPackage = sanitizeParamValue(body.packageName, 120);

  let targetUrl = '';

  if (rawFullUrl) {
    let parsedFull: URL;
    try {
      parsedFull = new URL(rawFullUrl);
    } catch {
      return jsonResponse(request, 400, {
        ok: false,
        httpStatus: 400,
        error: 'Malformed fullWebhookUrl.',
      });
    }

    const segments = parsedFull.pathname
      .replace(/\/+$/, '')
      .split('/')
      .filter(Boolean);

    if (
      (parsedFull.protocol !== 'https:' && parsedFull.protocol !== 'http:') ||
      parsedFull.hostname.toLowerCase() !== ALLOWED_MACRODROID_HOST ||
      parsedFull.port !== '' ||
      parsedFull.username !== '' ||
      parsedFull.password !== '' ||
      segments.length !== 2 ||
      !DEVICE_ID_SEGMENT_REGEX.test(segments[0])
    ) {
      return jsonResponse(request, 403, {
        ok: false,
        httpStatus: 403,
        error:
          'Cloud relay only supports https://trigger.macrodroid.com/<device_id>/<trigger_name> URLs.',
      });
    }

    const encodedTrigger = validateAndEncodeTriggerSegment(segments[1]);
    if (!encodedTrigger) {
      return jsonResponse(request, 403, {
        ok: false,
        httpStatus: 403,
        error: 'Invalid MacroDroid trigger identifier in URL.',
      });
    }

    // Preserve up to 8 safe user-supplied query params from fullWebhookUrl, then apply explicit body params
    const paramMap = new Map<string, string>();
    let customCount = 0;
    for (const [key, val] of parsedFull.searchParams.entries()) {
      if (customCount >= 8) break;
      const cleanKey = sanitizeParamValue(key, 32);
      const cleanVal = sanitizeParamValue(val, 180);
      if (QUERY_KEY_REGEX.test(cleanKey) && cleanVal) {
        paramMap.set(cleanKey, cleanVal);
        customCount += 1;
      }
    }

    if (bodyAction && ACTION_NAME_REGEX.test(bodyAction)) {
      paramMap.set('action', bodyAction);
    }
    if (bodyApp && APP_SLUG_REGEX.test(bodyApp)) {
      paramMap.set('app', bodyApp);
    }
    if (bodyValue) {
      paramMap.set('value', bodyValue);
    }
    if (bodyText) {
      paramMap.set('text', bodyText);
    }
    if (bodyPhone) {
      paramMap.set('phone', bodyPhone);
    }
    if (bodyDirection && DIRECTION_REGEX.test(bodyDirection)) {
      paramMap.set('direction', bodyDirection);
    }
    if (bodyPackage && PACKAGE_NAME_REGEX.test(bodyPackage)) {
      paramMap.set('package', bodyPackage);
    } else if (bodyAction) {
      // Always overwrite MacroDroid's persistent [lv=package] so prior apps (e.g. Chrome/YouTube) never relaunch
      paramMap.set('package', 'none');
    }

    const qs = encodeMacroDroidQuery(Array.from(paramMap.entries()));
    targetUrl = `https://${ALLOWED_MACRODROID_HOST}/${segments[0]}/${encodedTrigger}${qs ? `?${qs}` : ''}`;
  } else {
    if (!rawWebhookUrl || !ACTION_NAME_REGEX.test(bodyAction)) {
      return jsonResponse(request, 400, {
        ok: false,
        httpStatus: 400,
        error: 'Invalid webhookUrl or action name.',
      });
    }

    let parsed: URL;
    try {
      parsed = new URL(rawWebhookUrl);
    } catch {
      return jsonResponse(request, 400, {
        ok: false,
        httpStatus: 400,
        error: 'Malformed webhook URL.',
      });
    }

    const segments = parsed.pathname
      .replace(/\/+$/, '')
      .split('/')
      .filter(Boolean);

    if (
      (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') ||
      parsed.hostname.toLowerCase() !== ALLOWED_MACRODROID_HOST ||
      parsed.port !== '' ||
      parsed.username !== '' ||
      parsed.password !== '' ||
      segments.length !== 1 ||
      !DEVICE_ID_SEGMENT_REGEX.test(segments[0])
    ) {
      return jsonResponse(request, 403, {
        ok: false,
        httpStatus: 403,
        error: 'Cloud relay only supports https://trigger.macrodroid.com/<device_id> URLs.',
      });
    }

    const queryEntries: Array<[string, string]> = [['action', bodyAction]];
    if (bodyApp && APP_SLUG_REGEX.test(bodyApp)) {
      queryEntries.push(['app', bodyApp]);
    }
    if (bodyValue) {
      queryEntries.push(['value', bodyValue]);
    }
    if (bodyText) {
      queryEntries.push(['text', bodyText]);
    }
    if (bodyPhone) {
      queryEntries.push(['phone', bodyPhone]);
    }
    if (bodyDirection && DIRECTION_REGEX.test(bodyDirection)) {
      queryEntries.push(['direction', bodyDirection]);
    }
    if (bodyPackage && PACKAGE_NAME_REGEX.test(bodyPackage)) {
      queryEntries.push(['package', bodyPackage]);
    } else {
      queryEntries.push(['package', 'none']);
    }

    const qs = encodeMacroDroidQuery(queryEntries);
    targetUrl = `https://${ALLOWED_MACRODROID_HOST}/${segments[0]}/${encodeURIComponent(bodyAction)}${qs ? `?${qs}` : ''}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);

  try {
    const upstream = await fetch(targetUrl, {
      method: 'GET',
      redirect: 'error',
      signal: controller.signal,
    });
    const text = (await upstream.text().catch(() => '')).trim().slice(0, 240);
    return jsonResponse(request, 200, {
      ok: upstream.ok,
      httpStatus: upstream.status,
      body: text,
      dispatchedUrl: targetUrl,
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return jsonResponse(request, isTimeout ? 504 : 502, {
      ok: false,
      httpStatus: isTimeout ? 504 : 502,
      error: isTimeout
        ? 'Timed out waiting for MacroDroid cloud webhook.'
        : 'Unable to reach MacroDroid cloud webhook.',
      dispatchedUrl: targetUrl,
    });
  } finally {
    clearTimeout(timer);
  }
}
