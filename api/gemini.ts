const GOOGLE_BASE_URL = 'https://generativelanguage.googleapis.com';
const ALLOWED_MODELS = new Set(['gemini-3.1-flash-lite']);
const TARGET_PATTERN = /^([a-z0-9.-]+):generateContent$/;
const MAX_BODY_BYTES = 1024 * 1024;
const UPSTREAM_TIMEOUT_MS = 55_000;

export interface ProxyConfig {
  apiKey?: string;
  proxySecret?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export function createGeminiProxy(config: ProxyConfig) {
  const fetchImpl = config.fetchImpl ?? fetch;
  const timeoutMs = config.timeoutMs ?? UPSTREAM_TIMEOUT_MS;

  return async function handle(request: Request): Promise<Response> {
    if (request.method !== 'POST') {
      return errorResponse(405, 'Method not allowed', { Allow: 'POST' });
    }
    const apiKey = config.apiKey?.trim();
    const proxySecret = config.proxySecret?.trim();
    if (!apiKey || !proxySecret) {
      return errorResponse(503, 'Proxy not configured');
    }
    if (!(await secretMatches(request.headers.get('x-proxy-secret'), proxySecret))) {
      return errorResponse(401, 'Unauthorized');
    }
    const model = allowedModel(new URL(request.url).searchParams.get('target'));
    if (!model) {
      return errorResponse(404, 'Model not allowed');
    }
    const body = await readLimitedBody(request);
    if (!body) {
      return errorResponse(413, 'Body too large');
    }
    return forwardToGoogle(fetchImpl, model, apiKey, body, timeoutMs);
  };
}

async function secretMatches(provided: string | null, expected: string): Promise<boolean> {
  if (!provided) {
    return false;
  }
  const [a, b] = await Promise.all([sha256(provided), sha256(expected)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function sha256(value: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
}

function allowedModel(target: string | null): string | null {
  const model = target?.match(TARGET_PATTERN)?.[1];
  return model && ALLOWED_MODELS.has(model) ? model : null;
}

async function readLimitedBody(request: Request): Promise<ArrayBuffer | null> {
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (declared > MAX_BODY_BYTES) {
    return null;
  }
  const body = await request.arrayBuffer();
  return body.byteLength > MAX_BODY_BYTES ? null : body;
}

async function forwardToGoogle(fetchImpl: typeof fetch, model: string, apiKey: string,
                               body: ArrayBuffer, timeoutMs: number): Promise<Response> {
  try {
    const upstream = await fetchImpl(`${GOOGLE_BASE_URL}/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body,
      signal: AbortSignal.timeout(timeoutMs),
    });
    return new Response(await upstream.arrayBuffer(), {
      status: upstream.status,
      headers: {
        'Content-Type': upstream.headers.get('content-type') ?? 'application/json',
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === 'TimeoutError';
    return timedOut ? errorResponse(504, 'Upstream timeout') : errorResponse(502, 'Upstream unreachable');
  }
}

function errorResponse(status: number, message: string, headers: Record<string, string> = {}): Response {
  return Response.json({ error: { code: status, message } }, {
    status,
    headers: { 'Cache-Control': 'no-store', ...headers },
  });
}

export default {
  fetch(request: Request): Promise<Response> {
    return createGeminiProxy({
      apiKey: process.env['GEMINI_API_KEY'],
      proxySecret: process.env['GEMINI_PROXY_SECRET'],
    })(request);
  },
};
