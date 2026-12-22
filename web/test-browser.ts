// Real WASM clients; test-only instrumentation observes the production closure.
import { chromium } from 'playwright';
import type { Page } from 'playwright';
import assert from 'node:assert/strict';
const base = process.env.WEB_TEST_URL || 'http://127.0.0.1:34720';
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  headless: true,
  args: ['--no-sandbox', '--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader'],
});
const errors: string[] = [];
try {
  async function launch(name: string) {
    const context = await browser.newContext({ serviceWorkers: 'block' }),
      page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await context.addInitScript(() => {
      window.__EMERALD_INSPECT__ = true;
    });
    await page.goto(base);
    await page.fill('#name', name);
    if (process.env.WEB_SAVE_FIXTURE)
      await page.setInputFiles('#save-file', process.env.WEB_SAVE_FIXTURE);
    await page.click('#play');
    await page.waitForFunction(() => window.inspectGame?.().player?.loaded, {}, { timeout: 60000 });
    await page.waitForFunction(
      () => window.inspectGame().bridge.offset >= 0,
      {},
      { timeout: 20000 },
    );
    return { context, page };
  }
  const a = await launch('Alice'),
    b = await launch('Bob');
  // The mailbox must belong to live emulated RAM, and its frame must advance.
  const f = await a.page.evaluate(
    () => inspectGame().bridge.read() && inspectGame().bridge.lastFrame,
  );
  await a.page.waitForTimeout(500);
  assert.ok((await a.page.evaluate(() => inspectGame().bridge.lastFrame)) > f);
  await a.page.click('#settings');
  await a.page.click('#create');
  await a.page.waitForFunction(() => inspectGame().room.id);
  const originalPlayerId = await a.page.evaluate(() => inspectGame().room.id);
  const code = await a.page.inputValue('#code');
  await b.page.click('#settings');
  await b.page.fill('#code', code);
  await b.page.click('#join');
  await b.page.waitForFunction(() => inspectGame().room.peers.length === 1);
  await a.page.waitForFunction(() => inspectGame().room.peers.length === 1);
  console.log('PASS: two real WASM games join one room and exchange live mailbox positions');
  if (process.env.WEB_SAVE_FIXTURE) {
    async function press(page: Page, key: string, ms = 100) {
      await page.keyboard.down(key);
      await page.waitForTimeout(ms);
      await page.keyboard.up(key);
      await page.waitForTimeout(250);
    }
    for (const { page } of [a, b]) {
      for (let n = 0; n < 16; n++) {
        if (await page.evaluate(() => inspectGame().bridge.read()?.active)) break;
        await press(page, 'KeyZ');
        await press(page, 'Enter');
      }
      await page.waitForFunction(() => inspectGame().bridge.read()?.active, {}, { timeout: 20000 });
      await page.waitForFunction(() => {
        const b = inspectGame().bridge;
        return new DataView(b.heap().buffer).getUint32(b.offset + 232, true) > 0;
      });
    }
    const before = await a.page.evaluate(() => inspectGame().bridge.read());
    await press(a.page, 'ArrowRight', 400);
    await b.page.waitForFunction((x) => inspectGame().room.peers[0]?.position.x !== x, before.x);
    await a.page.screenshot({ path: '/tmp/emerald-web-multiplayer.png' });
    await a.page.click('#settings');
    const save = await a.page.evaluate(async () =>
      Array.from(await inspectGame().player.exportSave()),
    );
    assert.equal(save.length, 131072);
    await a.page.reload();
    await a.page.click('#play');
    await a.page.waitForFunction(() => inspectGame().player?.loaded, {}, { timeout: 60000 });
    await a.page.waitForFunction((id) => inspectGame().room.id === id, originalPlayerId, {
      timeout: 15000,
    });
    assert.deepEqual(
      await a.page.evaluate(() =>
        Array.from(inspectGame().player.engine.FS.readFile('/data/saves/emerald.sav')),
      ),
      save,
    );
    console.log(
      'PASS: battery-save import, overworld heartbeat acknowledgment, movement relay and save persistence across reload',
    );
  }
  await b.page.click('#settings');
  await b.page.click('#leave');
  await a.page.waitForFunction(() => inspectGame().room.peers.length === 0);
  console.log('PASS: leaving removes remote presence');
  assert.deepEqual(errors, []);
  await a.page.setViewportSize({ width: 390, height: 844 });
  await a.page.screenshot({ path: '/tmp/emerald-web-mobile.png' });
} finally {
  await browser.close();
}
