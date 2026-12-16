import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { preloadInitialChunks } from '../scripts/preload-initial-chunks.mjs';

function fakeBuild(): string {
  const dist = mkdtempSync(join(tmpdir(), 'preload-'));
  writeFileSync(join(dist, 'index.html'),
    '<html><head><link rel="modulepreload" href="chunk-AAAA1111.js"><script src="main-MAIN0001.js" type="module"></script></head><body></body></html>');
  writeFileSync(join(dist, 'main-MAIN0001.js'),
    'import{a}from"./chunk-AAAA1111.js";import{b}from"./chunk-BBBB2222.js";import"./chunk-CCCC3333.js";const r=()=>import("./chunk-LAZY4444.js");');
  writeFileSync(join(dist, 'chunk-AAAA1111.js'), 'export const a=1;');
  writeFileSync(join(dist, 'chunk-BBBB2222.js'), 'import{c}from"./chunk-DDDD5555.js";export const b=c;');
  writeFileSync(join(dist, 'chunk-CCCC3333.js'), '');
  writeFileSync(join(dist, 'chunk-DDDD5555.js'), 'export const c=2;');
  writeFileSync(join(dist, 'chunk-LAZY4444.js'), 'export const l=3;');
  writeFileSync(join(dist, 'ngsw.json'), JSON.stringify({ hashTable: { '/index.html': 'old', '/main-MAIN0001.js': 'keep' } }));
  return dist;
}

test('preloads every statically imported chunk once, and no lazy chunk', () => {
  const dist = fakeBuild();
  try {
    assert.deepEqual(preloadInitialChunks(dist), ['chunk-BBBB2222.js', 'chunk-CCCC3333.js', 'chunk-DDDD5555.js']);
    const html = readFileSync(join(dist, 'index.html'), 'utf8');
    assert.equal(html.match(/href="chunk-AAAA1111\.js"/g)?.length, 1);
    assert.ok(html.includes('<link rel="modulepreload" href="chunk-DDDD5555.js"></head>'));
    assert.ok(!html.includes('chunk-LAZY4444.js'));
  } finally {
    rmSync(dist, { recursive: true, force: true });
  }
});

test('keeps the service worker hash of index.html in step', () => {
  const dist = fakeBuild();
  try {
    preloadInitialChunks(dist);
    const html = readFileSync(join(dist, 'index.html'));
    const manifest = JSON.parse(readFileSync(join(dist, 'ngsw.json'), 'utf8'));
    assert.equal(manifest.hashTable['/index.html'], createHash('sha1').update(html).digest('hex'));
    assert.equal(manifest.hashTable['/main-MAIN0001.js'], 'keep');
  } finally {
    rmSync(dist, { recursive: true, force: true });
  }
});

test('changes nothing when every initial chunk is already preloaded', () => {
  const dist = fakeBuild();
  try {
    preloadInitialChunks(dist);
    const before = readFileSync(join(dist, 'index.html'), 'utf8');
    assert.deepEqual(preloadInitialChunks(dist), []);
    assert.equal(readFileSync(join(dist, 'index.html'), 'utf8'), before);
  } finally {
    rmSync(dist, { recursive: true, force: true });
  }
});
