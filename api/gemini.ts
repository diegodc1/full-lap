const GOOGLE_BASE_URL = 'https://generativelanguage.googleapis.com';
const ALLOWED_MODELS = new Set(['gemini-3.1-flash-lite']);
const TARGET_PATTERN = /^([a-z0-9.-]+):generateContent$/;
const PAGE_SIZE_PATTERN = /^[1-9][0-9]{0,2}$/;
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
    if (request.method !== 'POST' && request.method !== 'GET') {
      return errorResponse(405, 'Method not allowed', { Allow: 'GET, POST' });
    }
    const apiKey = config.apiKey?.trim();
    const proxySecret = config.proxySecret?.trim();
    if (!apiKey || !proxySecret) {
      return errorResponse(503, 'Proxy not configured');
    }
    if (!(await secretMatches(request.headers.get('x-proxy-secret'), proxySecret))) {
      return errorResponse(401, 'Unauthorized');
    }
    const upstream = { fetchImpl, apiKey, timeoutMs };
    return request.method === 'GET' ? listModels(request, upstream) : generateContent(request, upstream);
  };
}

interface Upstream {
  fetchImpl: typeof fetch;
  apiKey: string;
  timeoutMs: number;
}

async function listModels(request: Request, upstream: Upstream): Promise<Response> {
  const params = new URL(request.url).searchParams;
  if (params.has('target')) {
    return errorResponse(404, 'Not found');
  }
  const pageSize = params.get('pageSize');
  const query = pageSize && PAGE_SIZE_PATTERN.test(pageSize) ? `?pageSize=${pageSize}` : '';
  return forwardToGoogle(upstream, `/v1beta/models${query}`, { method: 'GET' });
}

async function generateContent(request: Request, upstream: Upstream): Promise<Response> {
  const model = allowedModel(new URL(request.url).searchParams.get('target'));
  if (!model) {
    return errorResponse(404, 'Model not allowed');
  }
  const body = await readLimitedBody(request);
  if (!body) {
    return errorResponse(413, 'Body too large');
  }
  return forwardToGoogle(upstream, `/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  });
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

async function readLimitedBody(request: Request): Promise<Uint8Array | null> {
  if (Number(request.headers.get('content-length') ?? '0') > MAX_BODY_BYTES) {
    return null;
  }
  if (!request.body) {
    return new Uint8Array();
  }
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (let read = await reader.read(); !read.done; read = await reader.read()) {
    size += read.value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(read.value);
  }
  return concat(chunks, size);
}

function concat(chunks: Uint8Array[], size: number): Uint8Array {
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

async function forwardToGoogle(upstream: Upstream, path: string, init: RequestInit): Promise<Response> {
  try {
    const response = await upstream.fetchImpl(`${GOOGLE_BASE_URL}${path}`, {
      ...init,
      headers: { ...(init.headers as Record<string, string>), 'x-goog-api-key': upstream.apiKey },
      signal: AbortSignal.timeout(upstream.timeoutMs),
    });
    return new Response(await response.arrayBuffer(), {
      status: response.status,
      headers: {
        'Content-Type': response.headers.get('content-type') ?? 'application/json',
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
