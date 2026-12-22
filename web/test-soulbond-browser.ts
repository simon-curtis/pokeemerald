import { chromium } from 'playwright';
import type { Page } from 'playwright';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
const symbols = new Map(
  execFileSync('arm-none-eabi-nm', ['pokeemerald.elf'], { encoding: 'utf8' })
    .trim()
    .split('\n')
    .map((line) => {
      const [address, , name] = line.trim().split(/\s+/);
      return [name, parseInt(address, 16)];
    }),
);
const partyDelta = symbols.get('gPlayerParty')! - symbols.get('gWebRoom')!;
import { startServer } from './server.ts';
const app = process.env.WEB_TEST_URL ? null : await startServer({ port: 0 });
const base = process.env.WEB_TEST_URL || `http://127.0.0.1:${app!.port}`;
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  headless: true,
  args: ['--no-sandbox', '--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader'],
});
const errors: string[] = [];
async function press(page: Page, key: string) {
  await page.evaluate((k) => inspectGame().player.press(k), key);
  await page.waitForTimeout(100);
  await page.evaluate((k) => inspectGame().player.unpress(k), key);
  await page.waitForTimeout(350);
}
async function boot(page: Page) {
  await page.click('#play');
  await page.waitForFunction(() => window.inspectGame?.().player?.loaded, {}, { timeout: 60000 });
  for (let i = 0; i < 20; i++) {
    if (await page.evaluate(() => inspectGame().bridge.read()?.active)) break;
    await press(page, 'a');
    await press(page, 'start');
  }
  await page.waitForFunction(() => inspectGame().bridge.runReady);
  await press(page, 'b');
}
async function launch(name: string) {
  const ctx = await browser.newContext({ serviceWorkers: 'block' }),
    p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  await ctx.addInitScript(() => {
    window.__EMERALD_INSPECT__ = true;
  });
  await p.goto(base);
  await p.fill('#name', name);
  await p.setInputFiles('#save-file', '/tmp/emerald-linked-fixture.sav');
  await boot(p);
  return p;
}
async function state(p: Page) {
  return p.evaluate((delta) => {
    const b = inspectGame().bridge,
      v = new DataView(b.heap().buffer),
      party = b.offset + delta;
    return {
      dead: !!(v.getUint8(party + 19) & 16),
      survivor: !!(v.getUint8(party + 119) & 16),
      hp: v.getUint16(party + 86, true),
      kills: v.getUint32(b.offset + 280, true),
      outgoing: v.getUint32(b.offset + 40, true),
      run: b.runId,
    };
  }, partyDelta);
}
try {
  const a = await launch('Alice'),
    b = await launch('Bob');
  assert.equal((await state(b)).dead, false);
  await a.click('#settings');
  await a.click('#create');
  await a.waitForFunction(() => inspectGame().room.id);
  const code = await a.inputValue('#code');
  await b.click('#settings');
  await b.fill('#code', code);
  await b.click('#join');
  await b.waitForFunction(() => inspectGame().room.peers.length === 1);
  // Kill Route 101 through the real game menu, rather than injecting a network death.
  await press(a, 'start');
  for (let i = 0; i < 4; i++) await press(a, 'down');
  await press(a, 'a');
  await press(a, 'down');
  await press(a, 'a');
  await press(a, 'a');
  await press(a, 'a');
  await press(a, 'b');
  await a.screenshot({ path: '/tmp/soulbond-source.png' });
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline && !(await state(b)).dead) await b.waitForTimeout(200);
  console.log('Source', await state(a), 'Partner', await state(b));
  assert.equal((await state(b)).dead, true);
  assert.equal((await state(b)).survivor, false);
  assert.equal((await state(b)).outgoing, 0);
  assert.equal((await state(b)).kills, 3);
  // Reload a pre-death save with local death memory removed: room catch-up must enforce it.
  await b.evaluate(() => localStorage.removeItem('soulbond-areas:' + inspectGame().bridge.runId));
  await b.reload();
  await b.setInputFiles('#save-file', '/tmp/emerald-linked-fixture.sav');
  await boot(b);
  const until = Date.now() + 15000;
  while (Date.now() < until && !(await state(b)).dead) await b.waitForTimeout(200);
  assert.equal((await state(b)).dead, true);
  assert.equal((await state(b)).survivor, false);
  assert.equal((await state(b)).outgoing, 0);
  assert.deepEqual(errors, []);
  console.log(
    'PASS: real Soulbond menu death automatically kills matching party/PC/daycare in second WASM game; no echo; different-area survivor lives; stale save reconnect catches up',
  );
} finally {
  await browser.close();
  await app?.close();
}
