import type { IncomingMessage, ServerResponse } from 'node:http';

const ALLOWED_MACRODROID_HOST = 'trigger.macrodroid.com';
const DEVICE_ID_PATH_REGEX = /^\/[a-zA-Z0-9_-]{8,80}$/;
const ACTION_NAME_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
const PACKAGE_NAME_REGEX = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$/;

interface RelayRequestBody {
  webhookUrl?: string;
  action?: string;
  value?: string;
  packageName?: string;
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
    const rawWebhookUrl = String(body.webhookUrl || '').trim().replace(/\/+$/, '');
    const action = String(body.action || '').trim();
    const value = String(body.value || '').trim().slice(0, 180);
    const packageName = String(body.packageName || '').trim().slice(0, 120);

    if (!rawWebhookUrl || !ACTION_NAME_REGEX.test(action)) {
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

    const queryParams = new URLSearchParams();
    queryParams.set('value', value);
    if (packageName && PACKAGE_NAME_REGEX.test(packageName)) {
      queryParams.set('package', packageName);
    }

    const targetUrl = `https://${ALLOWED_MACRODROID_HOST}${parsed.pathname}/${encodeURIComponent(action)}?${queryParams.toString()}`;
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
