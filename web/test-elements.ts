import { test } from 'vite-plus/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { elementTags } from './src/elements.ts';

test('the typed element map matches every id in index.html', async () => {
  const html = await readFile(new URL('./src/index.html', import.meta.url), 'utf8');
  const tags = Object.fromEntries(
    [...html.matchAll(/<([a-z0-9]+)\b[^>]*?\bid="([^"]+)"/g)].map(([, tag, id]) => [id, tag]),
  );
  assert.deepEqual(tags, elementTags);
});
