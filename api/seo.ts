import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { SITE_URL } from '../src/site-url.mjs';

const DEFAULT_API_URL = 'https://visual-klarrisa-fullap-76a3b552.koyeb.app/api';
const INDEX_FILE = 'dist/full_lap/browser/index.html';
const API_TIMEOUT_MS = 2_500;
const SITEMAP_TIMEOUT_MS = 20_000;
const PAGE_CACHE = 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400';
const SITEMAP_CACHE = 'public, max-age=0, s-maxage=21600, stale-while-revalidate=86400';
const FALLBACK_CACHE = 'public, max-age=0, s-maxage=60';
const NOT_FOUND_CACHE = 'public, max-age=0, s-maxage=600';
const API_CACHE_TTL_MS = { found: 60 * 60_000, notFound: 10 * 60_000, failed: 60_000 };
const API_CACHE_MAX_ENTRIES = 500;
const SLUG_PATTERN = /^[a-z0-9-]{1,200}$/;
const CATEGORY_KEY_PATTERN = /^[A-Za-z0-9_]{1,60}$/;
const WIKIDATA_PATTERN = /^Q[0-9]{1,12}$/;
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

export interface Category {
  name?: string | null;
  categoryShort?: string | null;
  country?: string | null;
  visiblePublicly?: boolean | null;
}

export interface Circuit {
  name?: string | null;
  slug?: string | null;
  description?: string | null;
  city?: string | null;
  country?: string | null;
  length?: number | null;
  qtdCurves?: number | null;
  yearInauguration?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  photoUrl?: string | null;
  layoutImageUrl?: string | null;
  wikidataId?: string | null;
  infoUpdatedAt?: string | null;
}

export interface RaceEvent {
  name?: string | null;
  slug?: string | null;
  description?: string | null;
  dateInitial?: string | null;
  dateFinal?: string | null;
  city?: string | null;
  country?: string | null;
  deleted?: boolean | null;
  season?: { year?: number | null } | null;
  category?: Category | null;
  circuit?: Circuit | null;
}

export interface PageMeta {
  title: string;
  description: string;
  path: string;
  type?: string;
  image?: string;
  robots?: string;
  jsonLd?: object[];
}

export interface SeoConfig {
  siteUrl?: string;
  apiUrl?: string;
  fetchImpl?: typeof fetch;
  readIndex?: () => Promise<string>;
  now?: () => Date;
}

type Route =
  | { kind: 'race'; slug: string }
  | { kind: 'circuit'; slug: string }
  | { kind: 'category'; key: string }
  | { kind: 'list'; name: ListName };

type ListName = keyof typeof LIST_PAGES;

export const LIST_PAGES = {
  categories: {
    path: '/categories',
    title: 'Categorias do automobilismo: F1, Stock Car, IndyCar, MotoGP e mais | FullLap',
    description: 'Todas as categorias do automobilismo em um só lugar: Fórmula 1, Stock Car, IndyCar, MotoGP, WEC, Nascar Brasil e mais. Calendário, horários e onde assistir.',
  },
  circuits: {
    path: '/circuits',
    title: 'Circuitos e autódromos do automobilismo: traçados e recordes | FullLap',
    description: 'Conheça os circuitos e autódromos do Brasil e do mundo: traçado, extensão, número de curvas, recorde da volta e as próximas corridas em cada pista.',
  },
  calendar: {
    path: '/calendar',
    title: 'Calendário do automobilismo: datas e horários das corridas | FullLap',
    description: 'Calendário completo das corridas de Fórmula 1, Stock Car, IndyCar, MotoGP e outras categorias, com datas, horários de Brasília e onde assistir ao vivo.',
  },
  'all-races': {
    path: '/all-races',
    title: 'Corridas da semana: horários de todas as categorias | FullLap',
    description: 'Todas as corridas desta semana no automobilismo: Fórmula 1, Stock Car, MotoGP e mais, com horários de Brasília, circuitos e onde assistir ao vivo.',
  },
  map: {
    path: '/mapa',
    title: 'Mapa do automobilismo: circuitos, corridas e categorias | FullLap',
    description: 'Explore no mapa os circuitos, autódromos, etapas da temporada e países ou estados de cada categoria do automobilismo no FullLap.',
  },
} as const;

export function createSeoHandler(config: SeoConfig = {}) {
  const siteUrl = trimSlash(config.siteUrl || SITE_URL);
  const apiUrl = trimSlash(config.apiUrl || DEFAULT_API_URL);
  const fetchImpl = config.fetchImpl ?? fetch;
  const readIndex = config.readIndex ?? readBuiltIndex;
  const now = config.now ?? (() => new Date());
  const getJson = cachedGetJson((path, timeoutMs) => fetchJson(fetchImpl, `${apiUrl}${path}`, timeoutMs), () => now().getTime());

  return async function handle(request: Request): Promise<Response> {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
    }
    const params = new URL(request.url).searchParams;
    switch (params.get('kind')) {
      case 'robots':
        return textResponse(buildRobots(siteUrl), 'text/plain; charset=utf-8', SITEMAP_CACHE);
      case 'sitemap':
        return sitemapResponse(siteUrl, getJson, now());
      case 'page':
        return pageResponse(siteUrl, parseRoute(params), getJson, readIndex, request);
      default:
        return new Response('Not found', { status: 404 });
    }
  };
}

export function buildRobots(siteUrl: string): string {
  return ['User-agent: *', 'Allow: /', 'Disallow: /api/', '', `Sitemap: ${siteUrl}/sitemap.xml`, ''].join('\n');
}

export function parseRoute(params: URLSearchParams): Route | null {
  const route = params.get('route');
  const slug = params.get('slug') ?? '';
  if (route === 'race' && SLUG_PATTERN.test(slug)) return { kind: 'race', slug };
  if (route === 'circuit' && SLUG_PATTERN.test(slug)) return { kind: 'circuit', slug };
  if (route === 'category' && CATEGORY_KEY_PATTERN.test(slug)) return { kind: 'category', key: slug };
  if (route && Object.hasOwn(LIST_PAGES, route)) return { kind: 'list', name: route as ListName };
  return null;
}

type GetJson = (path: string, timeoutMs: number) => Promise<ApiResult>;
type ApiResult = { ok: true; data: unknown } | { ok: false; notFound: boolean };

async function fetchJson(fetchImpl: typeof fetch, url: string, timeoutMs: number): Promise<ApiResult> {
  try {
    const response = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs), headers: { Accept: 'application/json' } });
    if (!response.ok) return { ok: false, notFound: response.status === 404 };
    return { ok: true, data: await response.json() };
  } catch {
    return { ok: false, notFound: false };
  }
}

interface CachedResult {
  expiresAt: number;
  result: Promise<ApiResult>;
}

// The key is the API path, built only from the route and slug, so extra query strings and repeated
// unknown slugs reuse one API call per instance instead of reaching the API on every request.
function cachedGetJson(load: GetJson, clock: () => number): GetJson {
  const cache = new Map<string, CachedResult>();
  return (path, timeoutMs) => {
    const hit = cache.get(path);
    if (hit && hit.expiresAt > clock()) return hit.result;
    const entry: CachedResult = { expiresAt: Infinity, result: load(path, timeoutMs) };
    remember(cache, path, entry);
    entry.result.then(result => { entry.expiresAt = clock() + cacheTtl(result); });
    return entry.result;
  };
}

function remember(cache: Map<string, CachedResult>, key: string, entry: CachedResult): void {
  cache.delete(key);
  if (cache.size >= API_CACHE_MAX_ENTRIES) cache.delete(cache.keys().next().value!);
  cache.set(key, entry);
}

function cacheTtl(result: ApiResult): number {
  if (result.ok) return API_CACHE_TTL_MS.found;
  return result.notFound ? API_CACHE_TTL_MS.notFound : API_CACHE_TTL_MS.failed;
}

async function sitemapResponse(siteUrl: string, getJson: GetJson, today: Date): Promise<Response> {
  const [categories, circuits, events] = await Promise.all(
    ['/categories', '/circuits?view=summary', '/events'].map(path => getJson(path, SITEMAP_TIMEOUT_MS)),
  );
  const xml = buildSitemap(siteUrl, {
    categories: listOf<Category>(categories),
    circuits: listOf<Circuit>(circuits),
    events: listOf<RaceEvent>(events),
  }, today);
  const complete = categories.ok && circuits.ok && events.ok;
  return textResponse(xml, 'application/xml; charset=utf-8', complete ? SITEMAP_CACHE : FALLBACK_CACHE);
}

function listOf<T>(result: ApiResult): T[] {
  return result.ok && Array.isArray(result.data) ? (result.data as T[]) : [];
}

export function buildSitemap(
  siteUrl: string,
  data: { categories: Category[]; circuits: Circuit[]; events: RaceEvent[] },
  today: Date,
): string {
  const urls: SitemapUrl[] = [
    { path: '/', changefreq: 'daily', priority: '1.0' },
    ...Object.values(LIST_PAGES).map(page => ({ path: page.path, changefreq: 'weekly', priority: '0.8' })),
    ...data.categories.filter(isPublicCategory).map(categoryUrl),
    ...data.circuits.filter(c => isSlug(c.slug)).map(circuitUrl),
    ...data.events.filter(isPublicEvent).map(event => eventUrl(event, today)),
  ];
  const body = uniqueByPath(urls).map(url => sitemapEntry(siteUrl, url)).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}</urlset>\n`;
}

interface SitemapUrl {
  path: string;
  changefreq: string;
  priority: string;
  lastmod?: string;
}

function categoryUrl(category: Category): SitemapUrl {
  return { path: `/categories/${category.categoryShort}`, changefreq: 'weekly', priority: '0.8' };
}

function circuitUrl(circuit: Circuit): SitemapUrl {
  return { path: `/circuits/${circuit.slug}`, changefreq: 'monthly', priority: '0.6', lastmod: isoDate(circuit.infoUpdatedAt) };
}

function eventUrl(event: RaceEvent, today: Date): SitemapUrl {
  const end = isoDate(event.dateFinal);
  const past = end !== undefined && end < today.toISOString().slice(0, 10);
  return { path: `/race/${event.slug}`, changefreq: past ? 'yearly' : 'daily', priority: past ? '0.4' : '0.9', lastmod: past ? end : undefined };
}

function sitemapEntry(siteUrl: string, url: SitemapUrl): string {
  const lastmod = url.lastmod ? `<lastmod>${url.lastmod}</lastmod>` : '';
  return `  <url><loc>${escapeXml(siteUrl + url.path)}</loc>${lastmod}<changefreq>${url.changefreq}</changefreq><priority>${url.priority}</priority></url>\n`;
}

function uniqueByPath(urls: SitemapUrl[]): SitemapUrl[] {
  return [...new Map(urls.map(url => [url.path, url])).values()];
}

function isPublicCategory(category: Category): boolean {
  return category.visiblePublicly !== false && CATEGORY_KEY_PATTERN.test(category.categoryShort ?? '');
}

function isPublicEvent(event: RaceEvent): boolean {
  return event.deleted !== true && isSlug(event.slug) && (!event.category || isPublicCategory(event.category));
}

function isSlug(slug: string | null | undefined): slug is string {
  return SLUG_PATTERN.test(slug ?? '');
}

async function pageResponse(siteUrl: string, route: Route | null, getJson: GetJson, readIndex: () => Promise<string>, request: Request): Promise<Response> {
  const index = await loadIndex(readIndex, request);
  if (!index) return new Response('Service unavailable', { status: 503, headers: { 'Cache-Control': 'no-store' } });
  if (!route) return htmlResponse(index, 200, FALLBACK_CACHE);

  const result = await metaFor(route, siteUrl, getJson);
  if (result === 'not-found') {
    return htmlResponse(injectMeta(index, siteUrl, notFoundMeta()), 404, NOT_FOUND_CACHE);
  }
  if (!result) return htmlResponse(index, 200, FALLBACK_CACHE);
  return htmlResponse(injectMeta(index, siteUrl, result), 200, PAGE_CACHE);
}

async function loadIndex(readIndex: () => Promise<string>, request: Request): Promise<string | null> {
  try {
    return await readIndex();
  } catch {
    try {
      const response = await fetch(new URL('/index.html', request.url), { signal: AbortSignal.timeout(API_TIMEOUT_MS) });
      return response.ok ? await response.text() : null;
    } catch {
      return null;
    }
  }
}

function readBuiltIndex(): Promise<string> {
  return readFile(join(process.cwd(), INDEX_FILE), 'utf8');
}

async function metaFor(route: Route, siteUrl: string, getJson: GetJson): Promise<PageMeta | 'not-found' | null> {
  switch (route.kind) {
    case 'list':
      return listMeta(route.name, siteUrl);
    case 'race':
      return detailMeta(await getJson(`/events/slug/${route.slug}`, API_TIMEOUT_MS), data => raceMeta(data as RaceEvent, siteUrl));
    case 'circuit':
      return detailMeta(await getJson(`/circuits/slug/${route.slug}`, API_TIMEOUT_MS), data => circuitMeta(data as Circuit, siteUrl));
    case 'category':
      return categoryFromList(await getJson('/categories', API_TIMEOUT_MS), route.key, siteUrl);
  }
}

function detailMeta(result: ApiResult, build: (data: object) => PageMeta | null): PageMeta | 'not-found' | null {
  if (!result.ok) return result.notFound ? 'not-found' : null;
  return result.data && typeof result.data === 'object' ? build(result.data) : null;
}

function categoryFromList(result: ApiResult, key: string, siteUrl: string): PageMeta | 'not-found' | null {
  if (!result.ok || !Array.isArray(result.data)) return null;
  const wanted = key.toUpperCase();
  const category = (result.data as Category[]).find(c => c.categoryShort?.toUpperCase() === wanted && isPublicCategory(c));
  return category ? categoryMeta(category, siteUrl) : 'not-found';
}

function notFoundMeta(): PageMeta {
  return { title: 'Página não encontrada | FullLap', description: 'A página que você procurou não existe no FullLap.', path: '/', robots: 'noindex' };
}

function listMeta(name: ListName, siteUrl: string): PageMeta {
  const page = LIST_PAGES[name];
  return {
    ...page,
    jsonLd: [breadcrumb(siteUrl, [{ name: shortListName(name), path: page.path }])],
  };
}

function shortListName(name: ListName): string {
  return { categories: 'Categorias', circuits: 'Circuitos', calendar: 'Calendário', 'all-races': 'Corridas da semana', map: 'Mapa' }[name];
}

export function raceMeta(event: RaceEvent, siteUrl: string): PageMeta | null {
  if (!event.name || !isSlug(event.slug)) return null;
  const path = `/race/${event.slug}`;
  const category = event.category ?? null;
  const circuit = event.circuit ?? null;
  const place = racePlace(event);
  const image = circuit?.photoUrl || circuit?.layoutImageUrl || undefined;
  return {
    title: raceTitle(event),
    description: raceDescription(event),
    path,
    type: 'website',
    image: safeHttpUrl(image),
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'SportsEvent',
        name: withYear(raceName(event), raceYear(event)),
        description: raceDescription(event),
        url: siteUrl + path,
        sport: 'Automobilismo',
        startDate: isoDate(event.dateInitial),
        endDate: isoDate(event.dateFinal),
        eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        image: safeHttpUrl(image),
        location: place ? eventLocation(event, siteUrl) : undefined,
        organizer: category?.name ? categoryOrganization(category, siteUrl) : undefined,
      },
      breadcrumb(siteUrl, [
        ...(category?.name && isPublicCategory(category) ? [{ name: category.name, path: `/categories/${category.categoryShort}` }] : []),
        { name: raceName(event), path },
      ]),
    ],
  };
}

export function raceTitle(event: RaceEvent): string {
  const name = withYear(raceName(event), raceYear(event));
  const category = event.category?.name ? ` de ${event.category.name}` : '';
  const place = racePlace(event);
  return `${name}${category}${place ? ` em ${place}` : ''}: horários e programação | FullLap`;
}

export function raceDescription(event: RaceEvent): string {
  const dates = dateRange(event.dateInitial, event.dateFinal);
  const where = [event.circuit?.name, event.city || event.circuit?.city, event.country || event.circuit?.country].filter(Boolean);
  const category = event.category?.name ? ` de ${event.category.name}` : '';
  return clip(`Horários dos treinos, classificação e corrida do ${withYear(raceName(event), raceYear(event))}${category}${dates ? `, ${dates}` : ''}${where.length ? `, em ${distinct(where).join(', ')}` : ''}. Veja onde assistir ao vivo no FullLap.`);
}

function raceName(race: { name?: string | null; description?: string | null }): string {
  return race.description?.trim() || race.name?.trim() || '';
}

function circuitName(circuit: { name?: string | null; description?: string | null }): string {
  return circuit.description?.trim() || circuit.name?.trim() || '';
}

function racePlace(event: RaceEvent): string {
  return event.circuit?.name || event.city || event.circuit?.city || '';
}

function raceYear(event: RaceEvent): number | undefined {
  return event.season?.year ?? (Number(isoDate(event.dateInitial)?.slice(0, 4)) || undefined);
}

function withYear(name: string, year: number | undefined): string {
  return year && !name.includes(String(year)) ? `${name} ${year}` : name;
}

function eventLocation(event: RaceEvent, siteUrl: string): object {
  const circuit = event.circuit;
  return {
    '@type': 'SportsActivityLocation',
    name: racePlace(event),
    url: circuit && isSlug(circuit.slug) ? `${siteUrl}/circuits/${circuit.slug}` : undefined,
    address: postalAddress(event.city || circuit?.city, event.country || circuit?.country),
  };
}

export function circuitMeta(circuit: Circuit, siteUrl: string): PageMeta | null {
  if (!circuit.name || !isSlug(circuit.slug)) return null;
  const path = `/circuits/${circuit.slug}`;
  const image = safeHttpUrl(circuit.photoUrl || circuit.layoutImageUrl || undefined);
  const wikidata = WIKIDATA_PATTERN.test(circuit.wikidataId ?? '') ? `https://www.wikidata.org/wiki/${circuit.wikidataId}` : undefined;
  return {
    title: circuitTitle(circuit),
    description: circuitDescription(circuit),
    path,
    type: 'website',
    image,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'SportsActivityLocation',
        name: circuitName(circuit),
        alternateName: circuitName(circuit) !== circuit.name ? circuit.name : undefined,
        description: circuitDescription(circuit),
        url: siteUrl + path,
        image,
        address: postalAddress(circuit.city, circuit.country),
        geo: isFiniteNumber(circuit.latitude) && isFiniteNumber(circuit.longitude)
          ? { '@type': 'GeoCoordinates', latitude: circuit.latitude, longitude: circuit.longitude }
          : undefined,
        sameAs: wikidata,
      },
      breadcrumb(siteUrl, [{ name: 'Circuitos', path: '/circuits' }, { name: circuitName(circuit), path }]),
    ],
  };
}

export function circuitTitle(circuit: Circuit): string {
  const place = circuitPlace(circuit);
  return `${circuitName(circuit)}${place ? `, ${place}` : ''}: traçado, recorde e próximas corridas | FullLap`;
}

export function circuitDescription(circuit: Circuit): string {
  const facts = [
    isFiniteNumber(circuit.length) ? `${formatKm(circuit.length)} km` : '',
    isFiniteNumber(circuit.qtdCurves) ? `${circuit.qtdCurves} curvas` : '',
    isFiniteNumber(circuit.yearInauguration) ? `inaugurado em ${circuit.yearInauguration}` : '',
  ].filter(Boolean);
  const place = circuitPlace(circuit);
  return clip(`${circuitName(circuit)}${place ? `, ${place}` : ''}${facts.length ? `: ${facts.join(', ')}` : ''}. Veja o traçado, o recorde da volta, os últimos vencedores e as próximas corridas no circuito.`);
}

function circuitPlace(circuit: Circuit): string {
  return distinct([circuit.city, circuit.country].filter((part): part is string => Boolean(part))).join(', ');
}

export function categoryMeta(category: Category, siteUrl: string): PageMeta {
  const path = `/categories/${category.categoryShort}`;
  return {
    title: categoryTitle(category),
    description: categoryDescription(category),
    path,
    type: 'website',
    jsonLd: [
      { '@context': 'https://schema.org', ...categoryOrganization(category, siteUrl), description: categoryDescription(category) },
      breadcrumb(siteUrl, [{ name: 'Categorias', path: '/categories' }, { name: category.name ?? '', path }]),
    ],
  };
}

export function categoryTitle(category: Category): string {
  return `${category.name}: calendário, horários das corridas e onde assistir | FullLap`;
}

export function categoryDescription(category: Category): string {
  return clip(`Calendário completo da ${category.name}: datas e horários de treinos, classificação e corridas, onde assistir ao vivo, classificação do campeonato e notícias.`);
}

function categoryOrganization(category: Category, siteUrl: string): object {
  return {
    '@type': 'SportsOrganization',
    name: category.name,
    sport: 'Automobilismo',
    url: isPublicCategory(category) ? `${siteUrl}/categories/${category.categoryShort}` : undefined,
  };
}

function postalAddress(locality: string | null | undefined, country: string | null | undefined): object | undefined {
  if (!locality && !country) return undefined;
  return { '@type': 'PostalAddress', addressLocality: locality || undefined, addressCountry: country || undefined };
}

function breadcrumb(siteUrl: string, items: { name: string; path: string }[]): object {
  const all = [{ name: 'Início', path: '/' }, ...items];
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: all.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, item: siteUrl + item.path })),
  };
}

export function injectMeta(html: string, siteUrl: string, meta: PageMeta): string {
  const url = siteUrl + meta.path;
  const image = meta.image ?? `${siteUrl}/assets/logos/logo-2.png`;
  const tags = [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}">`,
    `<meta name="robots" content="${escapeHtml(meta.robots ?? 'index, follow')}">`,
    `<link rel="canonical" href="${escapeHtml(url)}">`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}">`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}">`,
    `<meta property="og:type" content="${escapeHtml(meta.type ?? 'website')}">`,
    `<meta property="og:url" content="${escapeHtml(url)}">`,
    `<meta property="og:image" content="${escapeHtml(image)}">`,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}">`,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}">`,
    `<meta name="twitter:image" content="${escapeHtml(image)}">`,
    ...(meta.jsonLd ?? []).map(data => `<script type="application/ld+json">${jsonForHtml(data)}</script>`),
  ];
  const block = `${tags.join('\n    ')}\n  </head>`;
  return stripReplacedTags(html).replace(/<\/head>/i, () => block);
}

function stripReplacedTags(html: string): string {
  return html
    .replace(/<title>[\s\S]*?<\/title>\s*/i, '')
    .replace(/<meta\s+name="(?:description|robots|twitter:title|twitter:description|twitter:image)"[^>]*>\s*/gi, '')
    .replace(/<meta\s+property="og:(?:title|description|type|url|image)"[^>]*>\s*/gi, '')
    .replace(/<link\s+rel="canonical"[^>]*>\s*/gi, '');
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!);
}

function escapeXml(value: string): string {
  return escapeHtml(value).replace(/&#39;/g, '&apos;');
}

export function jsonForHtml(data: object): string {
  return JSON.stringify(data).replace(/[<>&\u2028\u2029]/g, ch => `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`);
}

function safeHttpUrl(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function isoDate(value: string | null | undefined): string | undefined {
  return value && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : undefined;
}

export function dateRange(start: string | null | undefined, end: string | null | undefined): string {
  const from = isoDate(start);
  const to = isoDate(end) ?? from;
  if (!from || !to) return '';
  const [fy, fm, fd] = from.split('-').map(Number);
  const [ty, tm, td] = to.split('-').map(Number);
  if (from === to) return `${td} de ${MONTHS[tm - 1]} de ${ty}`;
  if (fy === ty && fm === tm) return `${fd} a ${td} de ${MONTHS[tm - 1]} de ${ty}`;
  if (fy === ty) return `${fd} de ${MONTHS[fm - 1]} a ${td} de ${MONTHS[tm - 1]} de ${ty}`;
  return `${fd} de ${MONTHS[fm - 1]} de ${fy} a ${td} de ${MONTHS[tm - 1]} de ${ty}`;
}

function formatKm(value: number): string {
  return value.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function distinct(parts: string[]): string[] {
  return [...new Set(parts)];
}

function clip(text: string, max = 300): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

function trimSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

function textResponse(body: string, contentType: string, cache: string): Response {
  return new Response(body, { status: 200, headers: { 'Content-Type': contentType, 'Cache-Control': cache } });
}

function htmlResponse(body: string, status: number, cache: string): Response {
  return new Response(body, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': cache } });
}

let handler: ((request: Request) => Promise<Response>) | undefined;

export default {
  fetch(request: Request): Promise<Response> {
    handler ??= createSeoHandler({ siteUrl: process.env['SITE_URL'], apiUrl: process.env['SEO_API_URL'] });
    return handler(request);
  },
};
