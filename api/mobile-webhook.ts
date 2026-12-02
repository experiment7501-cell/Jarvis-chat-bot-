import type { IncomingMessage, ServerResponse } from 'node:http';

const ALLOWED_MACRODROID_HOST = 'trigger.macrodroid.com';
const DEVICE_ID_PATH_REGEX = /^\/[a-zA-Z0-9_-]{8,80}$/;
const FULL_TRIGGER_PATH_REGEX = /^\/[a-zA-Z0-9_-]{8,80}\/[a-zA-Z0-9_-]{1,64}$/;
const ACTION_NAME_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
const APP_SLUG_REGEX = /^[a-zA-Z0-9 ._-]{1,64}$/;
const PACKAGE_NAME_REGEX = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$/;

interface RelayRequestBody {
  fullWebhookUrl?: string;
  webhookUrl?: string;
  action?: string;
  app?: string;
  value?: string;
  packageName?: string;
}

function sanitizeParamValue(raw: unknown, maxLen: number): string {
  return String(raw || '')
    .replace(/[\r\n\0]/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function buildAllowlistedQueryString(params: {
  action?: string;
  app?: string;
  value?: string;
  packageName?: string;
}): string {
  const qs = new URLSearchParams();
  if (params.action && ACTION_NAME_REGEX.test(params.action)) {
    qs.set('action', params.action);
  }
  if (params.app && APP_SLUG_REGEX.test(params.app)) {
    qs.set('app', params.app);
  }
  if (params.value) {
    qs.set('value', params.value);
  }
  if (params.packageName && PACKAGE_NAME_REGEX.test(params.packageName)) {
    qs.set('package', params.packageName);
  }
  return qs.toString();
}

function sendJson(res: ServerResponse, status: number, payload: Record<string, unknown>): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: IncomingMessage): Promise<RelayRequestBody> {
  const chunks: Buffer[] = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > 16 * 1024) {
      throw new Error('Payload too large');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as RelayRequestBody;
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const rawFullUrl = sanitizeParamValue(body.fullWebhookUrl, 512);
    const rawWebhookUrl = sanitizeParamValue(body.webhookUrl, 256).replace(/\/+$/, '');
    const bodyAction = sanitizeParamValue(body.action, 64);
    const bodyApp = sanitizeParamValue(body.app, 64);
    const bodyValue = sanitizeParamValue(body.value, 180);
    const bodyPackage = sanitizeParamValue(body.packageName, 120);

    let targetUrl = '';

    if (rawFullUrl) {
      let parsedFull: URL;
      try {
        parsedFull = new URL(rawFullUrl);
      } catch {
        sendJson(res, 400, { ok: false, error: 'Malformed fullWebhookUrl.' });
        return;
      }

      const cleanPath = parsedFull.pathname.replace(/\/+$/, '');
      if (
        parsedFull.protocol !== 'https:' ||
        parsedFull.hostname.toLowerCase() !== ALLOWED_MACRODROID_HOST ||
        parsedFull.port !== '' ||
        parsedFull.username !== '' ||
        parsedFull.password !== '' ||
        !FULL_TRIGGER_PATH_REGEX.test(cleanPath)
      ) {
        sendJson(res, 403, {
          ok: false,
          error:
            'Cloud relay only supports https://trigger.macrodroid.com/<device_id>/<trigger_name> URLs.',
        });
        return;
      }

      const action = bodyAction || sanitizeParamValue(parsedFull.searchParams.get('action'), 64);
      const app = bodyApp || sanitizeParamValue(parsedFull.searchParams.get('app'), 64);
      const value = bodyValue || sanitizeParamValue(parsedFull.searchParams.get('value'), 180);
      const packageName =
        bodyPackage || sanitizeParamValue(parsedFull.searchParams.get('package'), 120);

      const qs = buildAllowlistedQueryString({ action, app, value, packageName });
      targetUrl = `https://${ALLOWED_MACRODROID_HOST}${cleanPath}${qs ? `?${qs}` : ''}`;
    } else {
      if (!rawWebhookUrl || !ACTION_NAME_REGEX.test(bodyAction)) {
        sendJson(res, 400, { ok: false, error: 'Invalid webhookUrl or action name.' });
        return;
      }

      let parsed: URL;
      try {
        parsed = new URL(rawWebhookUrl);
      } catch {
        sendJson(res, 400, { ok: false, error: 'Malformed webhook URL.' });
        return;
      }

      if (
        parsed.protocol !== 'https:' ||
        parsed.hostname.toLowerCase() !== ALLOWED_MACRODROID_HOST ||
        parsed.port !== '' ||
        parsed.username !== '' ||
        parsed.password !== '' ||
        !DEVICE_ID_PATH_REGEX.test(parsed.pathname)
      ) {
        sendJson(res, 403, {
          ok: false,
          error: 'Cloud relay only supports https://trigger.macrodroid.com/<device_id> URLs.',
        });
        return;
      }

      const qs = buildAllowlistedQueryString({
        action: bodyAction,
        app: bodyApp,
        value: bodyValue,
        packageName: bodyPackage,
      });
      targetUrl = `https://${ALLOWED_MACRODROID_HOST}${parsed.pathname}/${encodeURIComponent(bodyAction)}${qs ? `?${qs}` : ''}`;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);

    try {
      const upstream = await fetch(targetUrl, {
        method: 'GET',
        redirect: 'error',
        signal: controller.signal,
      });
      const text = (await upstream.text().catch(() => '')).trim().slice(0, 240);
      sendJson(res, 200, {
        ok: upstream.ok,
        httpStatus: upstream.status,
        body: text,
      });
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    sendJson(res, isTimeout ? 504 : 502, {
      ok: false,
      httpStatus: isTimeout ? 504 : 502,
      error: isTimeout
        ? 'Timed out waiting for MacroDroid cloud webhook.'
        : 'Unable to reach MacroDroid cloud webhook.',
    });
  }
}
