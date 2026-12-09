import { test } from 'node:test';
import assert from 'node:assert/strict';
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
  assert.equal(new TextDecoder().decode(calls[0].init.body as ArrayBuffer), '{"contents":[]}');
});

test('rejects methods other than POST', async () => {
  const response = await proxy()(new Request(URL_OK, { headers: { 'X-Proxy-Secret': SECRET } }));

  assert.equal(response.status, 405);
  assert.equal(response.headers.get('allow'), 'POST');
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
