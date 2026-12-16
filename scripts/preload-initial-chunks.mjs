// The Angular build writes modulepreload for at most 10 initial chunks; the biggest one
// (@angular/core, ~180 kB) was left out and only started after main.js arrived. This adds the
// missing ones and updates the service worker's hash of index.html, which it checks.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const STATIC_IMPORT = /(?:from|import)\s*"\.\/(chunk-[A-Z0-9]+\.js)"/g;

function staticImports(dist, file) {
  const code = readFileSync(join(dist, file), 'utf8');
  return [...code.matchAll(STATIC_IMPORT)].map(match => match[1]);
}

function initialChunks(dist, entry) {
  const found = new Set();
  const queue = [entry];
  while (queue.length) {
    for (const chunk of staticImports(dist, queue.shift())) {
      if (!found.has(chunk)) {
        found.add(chunk);
        queue.push(chunk);
      }
    }
  }
  return [...found];
}

function updateServiceWorkerHash(dist, html) {
  const manifestPath = join(dist, 'ngsw.json');
  if (!existsSync(manifestPath)) return;
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  manifest.hashTable['/index.html'] = createHash('sha1').update(html).digest('hex');
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
}

/** Returns the chunks it added. */
export function preloadInitialChunks(dist) {
  const indexPath = join(dist, 'index.html');
  const html = readFileSync(indexPath, 'utf8');
  const main = html.match(/<script src="(main-[A-Z0-9]+\.js)" type="module">/)?.[1];
  if (!main) throw new Error(`main-*.js not found in ${indexPath}`);

  const missing = initialChunks(dist, main).filter(chunk => !html.includes(`href="${chunk}"`));
  if (!missing.length) return missing;
  const links = missing.map(chunk => `<link rel="modulepreload" href="${chunk}">`).join('');
  const updated = html.replace('</head>', `${links}</head>`);
  writeFileSync(indexPath, updated);
  updateServiceWorkerHash(dist, updated);
  return missing;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const added = preloadInitialChunks(process.argv[2] ?? 'dist/full_lap/browser');
  console.log(`modulepreload added for ${added.length} initial chunk(s)`);
}
