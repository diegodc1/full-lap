import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { IMAGE_QUALITY, IMAGE_WIDTHS, responsiveImage } from '../src/app/utils/remote-image.utils.ts';

interface HeaderRule { source: string; headers: { key: string; value: string }[] }

const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
const IMMUTABLE = 'public, max-age=31536000, immutable';

/** Our sources are plain regular expressions, which Vercel's matcher reads the same way, ignoring case. */
function cacheControl(path: string): string[] {
  return (config.headers as HeaderRule[])
    .filter(rule => new RegExp(`^${rule.source}$`, 'i').test(path))
    .flatMap(rule => rule.headers.filter(h => h.key === 'Cache-Control').map(h => h.value));
}

test('files with a content hash in the name are cached for a year', () => {
  for (const path of ['/main-HRG5L27Q.js', '/chunk-2HF26LL3.js', '/polyfills-5CFQRCPP.js', '/styles-ECLWYHHT.css',
    '/media/material-symbols-rounded-426LU5VJ.woff2']) {
    assert.deepEqual(cacheControl(path), [IMMUTABLE], path);
  }
});

test('files without a hash are cached for a day and revalidated in the background', () => {
  for (const path of ['/assets/logos/logo-2.webp', '/assets/circuits/monza.png', '/icons/icon-192x192.png', '/favicon.ico']) {
    const [value, ...rest] = cacheControl(path);
    assert.equal(rest.length, 0, path);
    assert.equal(value, 'public, max-age=86400, stale-while-revalidate=3600', path);
  }
});

test('the page, the service worker and the SEO routes keep the default, so a new deploy shows at once', () => {
  for (const path of ['/', '/index.html', '/ngsw.json', '/ngsw-worker.js', '/safety-worker.js', '/worker-basic.min.js',
    '/theme-init.js', '/manifest.webmanifest', '/sitemap.xml', '/robots.txt', '/circuits/interlagos', '/race/gp-x', '/admin']) {
    assert.deepEqual(cacheControl(path), [], path);
  }
});

interface RemotePattern { protocol: string; hostname: string; pathname: string; search: string }

const patterns = config.images.remotePatterns as RemotePattern[];
const BUCKET = 'https://jenjqjjctlnbtekaehvz.supabase.co/storage/v1/object/public/category-images/';

/** Whether Vercel would resize this address: one pattern must match protocol, host, path and query. */
function optimizerAccepts(address: string): boolean {
  const url = new URL(address);
  return patterns.some(p => `${p.protocol}:` === url.protocol && new RegExp(p.hostname).test(url.hostname)
    && new RegExp(p.pathname).test(url.pathname) && p.search === url.search);
}

test('the image optimizer accepts exactly the widths and quality the site asks for', () => {
  assert.deepEqual(config.images.sizes, [...IMAGE_WIDTHS]);
  assert.deepEqual(config.images.qualities, [IMAGE_QUALITY]);
  assert.deepEqual(config.images.localPatterns, []);
});

test('the image optimizer accepts circuit and category photos only, and the site resizes exactly those', () => {
  const accepted = ['circuits/photos/a.jpg', 'a349dcfd-fed3-43fa-8bfa-dab999a1bbd2.jpg', 'x.jpeg', 'x.png', 'x.webp'];
  const refused = ['circuits/layouts/a.png', 'circuits%2Flayouts%2Fa.png', 'x%2E.jpg', 'categories/a.jpg', 'x.svg', 'x', 'x.jpg?v=2'];
  for (const file of accepted) {
    assert.ok(optimizerAccepts(BUCKET + file), file);
    assert.ok(responsiveImage(BUCKET + file), file);
  }
  for (const file of refused) {
    assert.ok(!optimizerAccepts(BUCKET + file), file);
    assert.equal(responsiveImage(BUCKET + file), null, file);
  }
  assert.ok(!optimizerAccepts('https://jenjqjjctlnbtekaehvz.supabase.co/storage/v1/object/public/other-bucket/a.jpg'));
  assert.ok(!optimizerAccepts('http://jenjqjjctlnbtekaehvz.supabase.co/storage/v1/object/public/category-images/a.jpg'));
});

test('the image optimizer accepts only the exact Supabase host and no query string', () => {
  for (const pattern of patterns) {
    const hostname = new RegExp(pattern.hostname);
    assert.ok(hostname.test('jenjqjjctlnbtekaehvz.supabase.co'));
    for (const host of ['jenjqjjctlnbtekaehvz.supabase.co.exemplo.com', 'xjenjqjjctlnbtekaehvz.supabase.co',
      'jenjqjjctlnbtekaehvzXsupabase.co']) {
      assert.ok(!hostname.test(host), host);
    }
    assert.equal(pattern.protocol, 'https');
    assert.equal(pattern.search, '');
  }
});
