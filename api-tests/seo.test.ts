import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSeoHandler, buildSitemap, dateRange, escapeHtml, jsonForHtml, raceTitle } from '../api/seo.ts';
import { SITE_URL } from '../src/site-url.mjs';

const SITE = 'https://fullap.site';
const API = 'https://api.test/api';
const INDEX = `<!doctype html><html><head>
<title>FullLap padrão</title>
<meta name="description" content="Descrição
padrão">
<meta property="og:url" content="https://fullap.site/">
<link rel="canonical" href="https://fullap.site/">
</head><body><app-root></app-root></body></html>`;

const F1 = { name: 'Fórmula 1', categoryShort: 'FORMULA1', visiblePublicly: true };
const INTERLAGOS = {
  name: 'Autódromo José Carlos Pace', slug: 'interlagos', city: 'São Paulo', country: 'Brasil',
  length: 4.309, qtdCurves: 15, yearInauguration: 1940, latitude: -23.7, longitude: -46.69,
  photoUrl: 'https://img.test/interlagos.jpg', wikidataId: 'Q172371', infoUpdatedAt: '2026-12-09',
};
const RACE = {
  name: 'GP de São Paulo', slug: 'formula-1-gp-de-sao-paulo-2027', dateInitial: '2027-11-05', dateFinal: '2027-11-07',
  city: 'São Paulo', country: 'Brasil', season: { year: 2027 }, category: F1, circuit: INTERLAGOS,
};

interface Rewrite {
  source: string;
  destination: string;
}

const REWRITES: Rewrite[] = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')).rewrites;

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
      const target = new URL(names.reduce((dest, name, i) => dest.replace(':' + name, match[i + 1]), destination), incoming.origin);
      incoming.searchParams.forEach((value, key) => target.searchParams.append(key, value));
      return target.href;
    }
  }
  return url;
}

function fakeApi(routes: Record<string, unknown>, calls: string[] = []): typeof fetch {
  return (async (url: string) => {
    calls.push(url);
    const path = url.replace(API, '');
    if (!(path in routes)) return new Response('{"status":404}', { status: 404 });
    const body = routes[path];
    if (body instanceof Error) throw body;
    return Response.json(body);
  }) as typeof fetch;
}

function handler(routes: Record<string, unknown>, calls: string[] = []) {
  return createSeoHandler({
    siteUrl: SITE, apiUrl: API, fetchImpl: fakeApi(routes, calls),
    readIndex: async () => INDEX, now: () => new Date('2026-12-10T00:00:00Z'),
  });
}

async function get(path: string, routes: Record<string, unknown>, calls: string[] = []) {
  const response = await handler(routes, calls)(new Request(rewrite(SITE + path)));
  return { response, body: await response.text() };
}

function jsonLd(html: string): any[] {
  return [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(m => JSON.parse(m[1]));
}

test('race page gets its own title, description, canonical and SportsEvent JSON-LD', async () => {
  const { response, body } = await get('/race/formula-1-gp-de-sao-paulo-2027', { '/events/slug/formula-1-gp-de-sao-paulo-2027': RACE });

  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type')!, /text\/html/);
  assert.match(response.headers.get('cache-control')!, /s-maxage=3600/);
  assert.match(body, /<title>GP de São Paulo 2027 de Fórmula 1 em Autódromo José Carlos Pace: horários e programação \| FullLap<\/title>/);
  assert.match(body, /<link rel="canonical" href="https:\/\/fullap.site\/race\/formula-1-gp-de-sao-paulo-2027">/);
  assert.match(body, /<meta property="og:url" content="https:\/\/fullap.site\/race\/formula-1-gp-de-sao-paulo-2027">/);
  assert.match(body, /5 a 7 de novembro de 2027/);
  assert.equal(body.match(/<title>/g)!.length, 1);
  assert.equal(body.match(/rel="canonical"/g)!.length, 1);
  assert.equal(body.match(/name="description"/g)!.length, 1);
  assert.ok(!body.includes('FullLap padrão'));

  const [event, crumbs] = jsonLd(body);
  assert.equal(event['@type'], 'SportsEvent');
  assert.equal(event.startDate, '2027-11-05');
  assert.equal(event.endDate, '2027-11-07');
  assert.equal(event.location['@type'], 'SportsActivityLocation');
  assert.equal(event.location.url, 'https://fullap.site/circuits/interlagos');
  assert.equal(event.location.address.addressLocality, 'São Paulo');
  assert.equal(event.organizer.url, 'https://fullap.site/categories/FORMULA1');
  assert.deepEqual(crumbs.itemListElement.map((i: any) => i.item), [
    'https://fullap.site/', 'https://fullap.site/categories/FORMULA1', 'https://fullap.site/race/formula-1-gp-de-sao-paulo-2027',
  ]);
});

test('circuit page gets a SportsActivityLocation with geo and wikidata', async () => {
  const { response, body } = await get('/circuits/interlagos', { '/circuits/slug/interlagos': INTERLAGOS });

  assert.equal(response.status, 200);
  assert.match(body, /<title>Autódromo José Carlos Pace, São Paulo, Brasil: traçado, recorde e próximas corridas \| FullLap<\/title>/);
  assert.match(body, /4,309 km, 15 curvas, inaugurado em 1940/);
  assert.match(body, /<meta property="og:image" content="https:\/\/img.test\/interlagos.jpg">/);
  const [place, crumbs] = jsonLd(body);
  assert.equal(place['@type'], 'SportsActivityLocation');
  assert.deepEqual(place.geo, { '@type': 'GeoCoordinates', latitude: -23.7, longitude: -46.69 });
  assert.equal(place.sameAs, 'https://www.wikidata.org/wiki/Q172371');
  assert.equal(crumbs.itemListElement[1].item, 'https://fullap.site/circuits');
});

test('category page finds the category by key, case-insensitive, and uses its canonical key', async () => {
  const { body } = await get('/categories/formula1', { '/categories': [F1] });

  assert.match(body, /<title>Fórmula 1: calendário, horários das corridas e onde assistir \| FullLap<\/title>/);
  assert.match(body, /<link rel="canonical" href="https:\/\/fullap.site\/categories\/FORMULA1">/);
  assert.equal(jsonLd(body)[0]['@type'], 'SportsOrganization');
});

test('list pages get fixed meta without calling the API', async () => {
  const calls: string[] = [];
  const { body } = await get('/circuits', {}, calls);

  assert.match(body, /<title>Circuitos e autódromos/);
  assert.match(body, /<link rel="canonical" href="https:\/\/fullap.site\/circuits">/);
  assert.deepEqual(calls, []);
});

test('an unknown race answers 404 with noindex', async () => {
  const { response, body } = await get('/race/nao-existe', {});

  assert.equal(response.status, 404);
  assert.match(body, /<meta name="robots" content="noindex">/);
  assert.match(body, /<app-root><\/app-root>/);
});

test('falls back to the plain index.html with a short cache when the API fails', async () => {
  const { response, body } = await get('/race/gp', { '/events/slug/gp': new Error('down') });

  assert.equal(response.status, 200);
  assert.equal(body, INDEX);
  assert.match(response.headers.get('cache-control')!, /s-maxage=60/);
});

test('route names that exist on every object answer the plain page, never 500', async () => {
  for (const route of ['constructor', '__proto__', 'toString', 'hasOwnProperty']) {
    const response = await handler({})(new Request(`${SITE}/api/seo?kind=page&route=${route}`));
    assert.equal(response.status, 200, route);
    assert.equal(await response.text(), INDEX, route);
  }
});

function clockedHandler(routes: Record<string, unknown>, calls: string[]) {
  const clock = { now: new Date('2026-12-10T00:00:00Z').getTime() };
  const handle = createSeoHandler({
    siteUrl: SITE, apiUrl: API, fetchImpl: fakeApi(routes, calls),
    readIndex: async () => INDEX, now: () => new Date(clock.now),
  });
  return { clock, get: (path: string) => handle(new Request(rewrite(SITE + path))) };
}

test('a query string does not bypass the cache of API answers', async () => {
  const calls: string[] = [];
  const { get } = clockedHandler({ '/circuits/slug/interlagos': INTERLAGOS }, calls);

  for (const query of ['', '?x=1', '?x=2', '?utm_source=a']) {
    assert.equal((await get(`/circuits/interlagos${query}`)).status, 200);
  }
  assert.deepEqual(calls, [`${API}/circuits/slug/interlagos`]);
});

test('an unknown slug is cached as missing for 10 minutes', async () => {
  const calls: string[] = [];
  const { clock, get } = clockedHandler({}, calls);

  const first = await get('/race/nao-existe');
  await get('/race/nao-existe?x=1');
  clock.now += 9 * 60_000;
  await get('/race/nao-existe');
  assert.equal(calls.length, 1);
  assert.equal(first.status, 404);
  assert.match(first.headers.get('cache-control')!, /s-maxage=600/);

  clock.now += 2 * 60_000;
  await get('/race/nao-existe');
  assert.equal(calls.length, 2);
});

test('a failed API call is retried after a minute', async () => {
  const calls: string[] = [];
  const { clock, get } = clockedHandler({ '/events/slug/gp': new Error('down') }, calls);

  await get('/race/gp');
  await get('/race/gp');
  clock.now += 61_000;
  await get('/race/gp');
  assert.equal(calls.length, 2);
});

test('the static index.html points to the same site URL as the function and the app', () => {
  const index = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');
  const urls = [...index.matchAll(/(?:href|content)="(https:\/\/[^"/]*full?ap\.[^"]*)"/g)].map(m => m[1]);

  assert.ok(urls.length >= 3);
  for (const url of urls) assert.ok(url.startsWith(`${SITE_URL}/`), url);
  assert.equal(SITE, SITE_URL);
});

test('the static index.html preconnects to the production API the app calls', () => {
  const index = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');
  const env = readFileSync(new URL('../src/environments/environment.ts', import.meta.url), 'utf8');
  const apiOrigin = new URL(env.match(/production \? '([^']+)'/)![1]).origin;

  assert.ok(index.includes(`<link rel="preconnect" href="${apiOrigin}" crossorigin>`), apiOrigin);
});

test('a slug outside the allowed pattern never reaches the API', async () => {
  const calls: string[] = [];
  const { body } = await get('/race/..%2Fadmin', {}, calls);

  assert.deepEqual(calls, []);
  assert.equal(body, INDEX);
});

test('API text is escaped in HTML and cannot close the JSON-LD script', async () => {
  const evil = { ...RACE, slug: 'gp', name: '</script><script>alert(1)</script>"><img src=x onerror=alert(1)> $& $\'' };
  const { body } = await get('/race/gp', { '/events/slug/gp': evil });

  assert.ok(!body.includes('<script>alert(1)'));
  assert.ok(!body.includes('<img src=x'));
  assert.match(body, /&lt;\/script&gt;&lt;script&gt;alert\(1\)/);
  assert.match(body, /\$&amp; \$&#39;/);
  assert.equal(jsonLd(body)[0].name, `${evil.name} 2027`);
});

test('escapeHtml and jsonForHtml neutralise markup characters', () => {
  assert.equal(escapeHtml(`<a href="x" title='y'>&</a>`), '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;');
  assert.equal(jsonForHtml({ a: '</script>&\u2028' }), '{"a":"\\u003c/script\\u003e\\u0026\\u2028"}');
});

test('robots.txt points to the sitemap on the site URL and has no crawl delay', async () => {
  const { response, body } = await get('/robots.txt', {});

  assert.match(response.headers.get('content-type')!, /text\/plain/);
  assert.match(body, /^Sitemap: https:\/\/fullap.site\/sitemap.xml$/m);
  assert.match(body, /^Disallow: \/api\/$/m);
  assert.ok(!/crawl-delay/i.test(body));
});

test('sitemap lists fixed pages, public categories, circuits and events with lastmod', async () => {
  const hidden = { name: 'Oculta', categoryShort: 'OCULTA', visiblePublicly: false };
  const routes = {
    '/categories': [F1, hidden],
    '/circuits?view=summary': [INTERLAGOS, { name: 'Sem slug', slug: null }],
    '/events': [
      RACE,
      { ...RACE, slug: 'formula-1-gp-2025', dateInitial: '2025-03-21', dateFinal: '2025-03-23' },
      { ...RACE, slug: 'apagada', deleted: true },
      { ...RACE, slug: 'de-categoria-oculta', category: hidden },
    ],
  };
  const { response, body } = await get('/sitemap.xml', routes);

  assert.match(response.headers.get('content-type')!, /application\/xml/);
  assert.match(response.headers.get('cache-control')!, /s-maxage=21600/);
  const locs = [...body.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
  assert.deepEqual(locs, [
    'https://fullap.site/', 'https://fullap.site/categories', 'https://fullap.site/circuits', 'https://fullap.site/calendar',
    'https://fullap.site/all-races', 'https://fullap.site/mapa', 'https://fullap.site/categories/FORMULA1', 'https://fullap.site/circuits/interlagos',
    'https://fullap.site/race/formula-1-gp-de-sao-paulo-2027', 'https://fullap.site/race/formula-1-gp-2025',
  ]);
  assert.match(body, /circuits\/interlagos<\/loc><lastmod>2026-12-09<\/lastmod>/);
  assert.match(body, /formula-1-gp-2025<\/loc><lastmod>2025-03-23<\/lastmod>/);
});

test('sitemap still answers, with a short cache, when the API fails', async () => {
  const { response, body } = await get('/sitemap.xml', { '/categories': new Error('down') });

  assert.equal(response.status, 200);
  assert.match(body, /<loc>https:\/\/fullap.site\/<\/loc>/);
  assert.match(response.headers.get('cache-control')!, /s-maxage=60/);
});

test('buildSitemap escapes XML in URLs', () => {
  const xml = buildSitemap('https://a.test/?x=1&y=2', { categories: [], circuits: [], events: [] }, new Date());
  assert.match(xml, /<loc>https:\/\/a.test\/\?x=1&amp;y=2\/<\/loc>/);
});

test('titles use the full name the page shows in its h1', () => {
  assert.match(raceTitle({ ...RACE, description: 'Grande Prêmio de São Paulo' }), /^Grande Prêmio de São Paulo 2027 de Fórmula 1/);
});

test('raceTitle does not repeat the year already in the name', () => {
  assert.equal(raceTitle({ name: 'GP 2027', season: { year: 2027 }, city: 'Sakhir' }), 'GP 2027 em Sakhir: horários e programação | FullLap');
});

test('dateRange formats dates in Portuguese', () => {
  assert.equal(dateRange('2027-03-12', '2027-03-14'), '12 a 14 de março de 2027');
  assert.equal(dateRange('2027-03-30', '2027-04-01'), '30 de março a 1 de abril de 2027');
  assert.equal(dateRange('2027-12-31', '2028-01-01'), '31 de dezembro de 2027 a 1 de janeiro de 2028');
  assert.equal(dateRange(null, null), '');
});

test('only GET and HEAD are allowed', async () => {
  const response = await handler({})(new Request(`${SITE}/api/seo?kind=robots`, { method: 'POST' }));
  assert.equal(response.status, 405);
});

test('the app shows the same titles and descriptions the function writes into the HTML', async () => {
  const app = await import('../src/app/core/services/seo-text.ts');
  const api = await import('../api/seo.ts');
  const race = { ...RACE, slug: undefined };
  const noCircuit = { name: 'GP', city: 'Sakhir', country: 'Barém', dateInitial: '2027-03-12', dateFinal: '2027-03-14', category: F1 };

  for (const event of [race, noCircuit, { ...race, description: 'Grande Prêmio de São Paulo' }]) {
    assert.equal(app.raceTitle(event), api.raceTitle(event));
    assert.equal(app.raceDescription(event), api.raceDescription(event));
  }
  for (const circuit of [INTERLAGOS, { ...INTERLAGOS, description: 'Interlagos' }]) {
    assert.equal(app.circuitTitle(circuit), api.circuitTitle(circuit));
    assert.equal(app.circuitDescription(circuit), api.circuitDescription(circuit));
  }
  assert.equal(app.categoryTitle(F1), api.categoryTitle(F1));
  assert.equal(app.categoryDescription(F1), api.categoryDescription(F1));

  for (const name of ['categories', 'circuits', 'calendar', 'all-races', 'map'] as const) {
    const { body } = await get(api.LIST_PAGES[name].path, {});
    assert.ok(body.includes(`<title>${app.LIST_PAGES[name].title}</title>`), name);
    assert.ok(body.includes(`content="${app.LIST_PAGES[name].description}"`), name);
  }
  const index = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');
  assert.ok(index.includes(`<title>${app.HOME_PAGE.title}</title>`));
  assert.ok(index.includes(`<meta name="description" content="${app.HOME_PAGE.description}">`));
});
