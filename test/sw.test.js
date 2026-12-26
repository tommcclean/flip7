import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

test('every file the page needs is saved for offline use', () => {
  const list = readFileSync('public/sw.js', 'utf8').match(/const FILES = \[([^\]]*)\]/)[1].match(/'[^']+'/g).map(s => s.slice(1, -1));
  const skip = new Set(['_headers', 'sw.js', 'social.png', 'index.html']);
  const files = readdirSync('public', { recursive: true, withFileTypes: true }).filter(f => f.isFile())
    .map(f => `${f.parentPath}/${f.name}`.replaceAll('\\', '/').replace('public/', '')).filter(f => !skip.has(f) && !f.endsWith('.txt'));
  assert.deepEqual([...list].sort(), ['/', ...files.map(f => '/' + f)].sort());
});
