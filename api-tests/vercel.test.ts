import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { IMAGE_QUALITY, IMAGE_WIDTHS } from '../src/app/utils/remote-image.utils.ts';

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

test('the image optimizer accepts exactly the widths and quality the site asks for, and only circuit photos', () => {
  assert.deepEqual(config.images.sizes, [...IMAGE_WIDTHS]);
  assert.deepEqual(config.images.qualities, [IMAGE_QUALITY]);
  assert.deepEqual(config.images.localPatterns, []);
  const [pattern] = config.images.remotePatterns;
  assert.equal(config.images.remotePatterns.length, 1);
  assert.equal(pattern.protocol, 'https');
  assert.ok(new RegExp(pattern.pathname).test('/storage/v1/object/public/category-images/circuits/photos/a.jpg'));
  assert.ok(!new RegExp(pattern.pathname).test('/storage/v1/object/public/category-images/categories/a.jpg'));
});

test('the image optimizer accepts only the exact Supabase host and no query string', () => {
  const [pattern] = config.images.remotePatterns;
  const hostname = new RegExp(pattern.hostname);
  assert.ok(hostname.test('jenjqjjctlnbtekaehvz.supabase.co'));
  for (const host of ['jenjqjjctlnbtekaehvz.supabase.co.exemplo.com', 'xjenjqjjctlnbtekaehvz.supabase.co',
    'jenjqjjctlnbtekaehvzXsupabase.co']) {
    assert.ok(!hostname.test(host), host);
  }
  assert.equal(pattern.search, '');
});
