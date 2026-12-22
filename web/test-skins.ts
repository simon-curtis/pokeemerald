import { test } from 'vite-plus/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { zipSync, strToU8 } from 'fflate';
import { parseSkin } from './src/skins.ts';
test('supplied Delta GBA archives expose both orientations and original artwork/mappings', async () => {
  for (const name of ['waveblue', 'firered']) {
    const skin = parseSkin(
      new Uint8Array(await readFile(new URL(`./static/skins/${name}.deltaskin`, import.meta.url))),
    );
    assert.match(skin.name, /Atomic Advance/);
    const landscape = skin.layouts.find(
      (l) => l.style === 'edgeToEdge' && l.orientation === 'landscape',
    )!;
    assert.deepEqual(landscape.screen, { x: 234, y: 48, width: 430, height: 290 });
    assert.ok(landscape.items.some((i) => i.inputs.includes('start')));
    assert.ok(skin.layouts.some((l) => l.orientation === 'portrait'));
  }
});
test('invalid archives and other console skins fail before replacing a controller', () => {
  assert.throws(() => parseSkin(new Uint8Array([1, 2, 3])), /archive/);
  assert.throws(
    () =>
      parseSkin(
        zipSync({
          'info.json': strToU8(
            JSON.stringify({ gameTypeIdentifier: 'com.rileytestut.delta.game.ds' }),
          ),
        }),
      ),
    /Game Boy Advance/,
  );
  assert.throws(() => parseSkin(zipSync({ '../info.json': strToU8('{}') })), /archive/);
  assert.throws(
    () =>
      parseSkin(
        zipSync({
          'info.json': strToU8(
            JSON.stringify({
              gameTypeIdentifier: 'com.rileytestut.delta.game.gba',
              representations: {},
            }),
          ),
        }),
      ),
    /PNG artwork/,
  );
});
