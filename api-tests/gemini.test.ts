import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGeminiProxy } from '../api/gemini.ts';

const SECRET = 'proxy-secret';
const API_KEY = 'server-key';
const URL_OK = 'https://site.test/api/gemini?target=gemini-3.1-flash-lite:generateContent';

interface Call {
  url: string;
  init: RequestInit;
}

function fakeFetch(response: Response | Error, calls: Call[] = []): typeof fetch {
  return (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    if (response instanceof Error) {
      throw response;
    }
    return response;
  }) as typeof fetch;
}

function proxy(fetchImpl: typeof fetch = fakeFetch(new Response('{}')), overrides = {}) {
  return createGeminiProxy({ apiKey: API_KEY, proxySecret: SECRET, fetchImpl, ...overrides });
}

interface Rewrite {
  source: string;
  destination: string;
}

const REWRITES: Rewrite[] = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')).rewrites;

// Applies vercel.json rewrites the way Vercel does: `:name` matches one path segment and the
// original query string is carried over to the destination.
function rewrite(url: string): string {
  const incoming = new URL(url);
  for (const { source, destination } of REWRITES) {
    const names: string[] = [];
    const pattern = new RegExp('^' + source.replace(/:(\w+)/g, (_, name) => {
      names.push(name);
      return '([^/]+)';
    }) + '$');
    const match = incoming.pathname.match(pattern);
    if (match) {
      const target = new URL(names.reduce((dest, name, i) => dest.replace(':' + name, match[i + 1]), destination),
        incoming.origin);
      incoming.searchParams.forEach((value, key) => target.searchParams.append(key, value));
      return target.href;
    }
  }
  return url;
}

function post(url = URL_OK, headers: Record<string, string> = { 'X-Proxy-Secret': SECRET }, body = '{"contents":[]}') {
  return new Request(url, { method: 'POST', headers, body });
}

test('forwards to Google with the server key and returns its status and body', async () => {
  const calls: Call[] = [];
  const upstream = new Response('{"error":{"message":"quota"}}', {
    status: 429,
    headers: { 'content-type': 'application/json; charset=UTF-8' },
  });
  const request = post(URL_OK, { 'X-Proxy-Secret': SECRET, 'x-goog-api-key': 'client-key' });

  const response = await proxy(fakeFetch(upstream, calls))(request);

  assert.equal(response.status, 429);
  assert.equal(await response.text(), '{"error":{"message":"quota"}}');
  assert.equal(response.headers.get('content-type'), 'application/json; charset=UTF-8');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url,
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent');
  const headers = calls[0].init.headers as Record<string, string>;
  assert.equal(headers['x-goog-api-key'], API_KEY);
  assert.equal(new TextDecoder().decode(calls[0].init.body as Uint8Array), '{"contents":[]}');
});

test('the public generateContent path reaches the handler with the model', async () => {
  const calls: Call[] = [];
  const url = rewrite('https://site.test/gemini/v1beta/models/gemini-3.1-flash-lite:generateContent');

  const response = await proxy(fakeFetch(new Response('{}'), calls))(post(url));

  assert.equal(response.status, 200);
  assert.equal(calls[0].url,
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent');
});

test('the public model list path is forwarded to Google with the server key', async () => {
  const calls: Call[] = [];
  const url = rewrite('https://site.test/gemini/v1beta/models?pageSize=1');

  const response = await proxy(fakeFetch(new Response('{"models":[]}'), calls))(
    new Request(url, { headers: { 'X-Proxy-Secret': SECRET } }));

  assert.equal(response.status, 200);
  assert.equal(await response.text(), '{"models":[]}');
  assert.equal(calls[0].url, 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1');
  assert.equal(calls[0].init.method, 'GET');
  assert.equal((calls[0].init.headers as Record<string, string>)['x-goog-api-key'], API_KEY);
});

test('the model list needs the secret and forwards only a valid pageSize', async () => {
  const calls: Call[] = [];
  const handle = proxy(fakeFetch(new Response('{}'), calls));
  const list = (query: string, headers: Record<string, string> = { 'X-Proxy-Secret': SECRET }) =>
    handle(new Request('https://site.test/api/gemini' + query, { headers }));

  assert.equal((await list('?pageSize=1', {})).status, 401);
  assert.equal((await list('?pageSize=1', { 'X-Proxy-Secret': 'wrong' })).status, 401);
  assert.equal(calls.length, 0);
  assert.equal((await list('?target=gemini-3.1-flash-lite:generateContent')).status, 404);
  await list('?pageSize=1%26key=x');
  assert.equal(calls[0].url, 'https://generativelanguage.googleapis.com/v1beta/models');
});

test('rejects methods other than GET and POST', async () => {
  const response = await proxy()(new Request(URL_OK, { method: 'PUT', headers: { 'X-Proxy-Secret': SECRET } }));

  assert.equal(response.status, 405);
  assert.equal(response.headers.get('allow'), 'GET, POST');
});

test('rejects a missing or wrong secret without calling Google', async () => {
  const calls: Call[] = [];
  const handle = proxy(fakeFetch(new Response('{}'), calls));

  assert.equal((await handle(post(URL_OK, {}))).status, 401);
  assert.equal((await handle(post(URL_OK, { 'X-Proxy-Secret': 'wrong' }))).status, 401);
  assert.equal((await handle(post(URL_OK, { 'X-Proxy-Secret': SECRET + 'x' }))).status, 401);
  assert.equal(calls.length, 0);
});

test('refuses to run when the server secret or key is missing', async () => {
  assert.equal((await proxy(undefined, { proxySecret: '  ' })(post())).status, 503);
  assert.equal((await proxy(undefined, { apiKey: undefined })(post())).status, 503);
});

test('accepts only allowed models and generateContent', async () => {
  const handle = proxy();
  const base = 'https://site.test/api/gemini?target=';

  assert.equal((await handle(post(base + 'gemini-2.5-pro:generateContent'))).status, 404);
  assert.equal((await handle(post(base + 'gemini-3.1-flash-lite:streamGenerateContent'))).status, 404);
  assert.equal((await handle(post(base + '..%2Fgemini-3.1-flash-lite:generateContent'))).status, 404);
  assert.equal((await handle(post('https://site.test/api/gemini'))).status, 404);
});

test('rejects bodies over 1 MB', async () => {
  const calls: Call[] = [];
  const big = 'x'.repeat(1024 * 1024 + 1);

  const response = await proxy(fakeFetch(new Response('{}'), calls))(post(URL_OK, { 'X-Proxy-Secret': SECRET }, big));

  assert.equal(response.status, 413);
  assert.equal(calls.length, 0);
});

test('stops reading a chunked body once it passes 1 MB', async () => {
  const chunk = new Uint8Array(64 * 1024);
  let pulled = 0;
  const endless = new ReadableStream<Uint8Array>({
    pull(controller) {
      pulled++;
      controller.enqueue(chunk);
    },
  });
  const request = new Request(URL_OK, {
    method: 'POST',
    headers: { 'X-Proxy-Secret': SECRET },
    body: endless,
    duplex: 'half',
  } as RequestInit);

  const response = await proxy()(request);

  assert.equal(response.status, 413);
  assert.ok(pulled < 20, `read ${pulled} chunks`);
});

test('maps an upstream timeout to 504 and a network failure to 502', async () => {
  const timeout = new DOMException('timed out', 'TimeoutError');

  assert.equal((await proxy(fakeFetch(timeout))(post())).status, 504);
  assert.equal((await proxy(fakeFetch(new TypeError('fetch failed')))(post())).status, 502);
});

test('error responses never echo the key or the secret', async () => {
  const response = await proxy(fakeFetch(new TypeError(`fetch failed ${API_KEY}`)))(post());
  const text = await response.text();

  assert.ok(!text.includes(API_KEY));
  assert.ok(!text.includes(SECRET));
});
