import { test } from 'vite-plus/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { zipSync, strToU8 } from 'fflate';
import { parseSkin } from './src/skins.ts';
import { BUNDLED_SKINS, hasSkin, offerSkins, skinFile } from './bundled-skins.ts';
for (const name of BUNDLED_SKINS)
  test.skipIf(!hasSkin(name))(
    `the ${name} archive exposes both orientations and original artwork/mappings`,
    async () => {
      const skin = parseSkin(new Uint8Array(await readFile(skinFile(name))));
      assert.match(skin.name, /Atomic Advance/);
      const landscape = skin.layouts.find(
        (l) => l.style === 'edgeToEdge' && l.orientation === 'landscape',
      )!;
      assert.deepEqual(landscape.screen, { x: 234, y: 48, width: 430, height: 290 });
      assert.ok(landscape.items.some((i) => i.inputs.includes('start')));
      assert.ok(skin.layouts.some((l) => l.orientation === 'portrait'));
    },
  );
test('the menu offers only the skins that are present', async () => {
  const page = await readFile(new URL('./src/index.html', import.meta.url), 'utf8');
  const offered = (available: string[]) =>
    [
      ...offerSkins(page, (name) => available.includes(name)).matchAll(/<option value="(\w+)"/g),
    ].map((option) => option[1]);
  assert.deepEqual(offered(BUNDLED_SKINS), ['default', ...BUNDLED_SKINS, 'custom']);
  assert.deepEqual(offered(['firered']), ['default', 'firered', 'custom']);
  assert.deepEqual(offered([]), ['default', 'custom']);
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
