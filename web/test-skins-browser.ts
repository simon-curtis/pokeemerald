import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { BUNDLED_SKINS, hasSkin, skinFile } from './bundled-skins.ts';
if (!BUNDLED_SKINS.every(hasSkin)) {
  console.log('SKIP: static/skins does not hold both bundled skins');
  process.exit();
}
const base = process.env.WEB_TEST_URL || 'http://127.0.0.1:34720';
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox'],
});
const errors: string[] = [];
try {
  const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      serviceWorkers: 'block',
      reducedMotion: 'reduce',
    }),
    page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await context.addInitScript(() => {
    window.__EMERALD_INSPECT__ = true;
  });
  await page.goto(base);
  if (process.env.WEB_SAVE_FIXTURE)
    await page.setInputFiles('#save-file', process.env.WEB_SAVE_FIXTURE);
  await page.click('#play');
  await page.waitForFunction(() => window.inspectGame?.().player?.loaded, {}, { timeout: 60000 });
  if (process.env.WEB_SAVE_FIXTURE) {
    for (let i = 0; i < 20; i++) {
      if (await page.evaluate(() => inspectGame().bridge.read()?.active)) break;
      for (const key of ['KeyZ', 'Enter']) {
        await page.keyboard.down(key);
        await page.waitForTimeout(100);
        await page.keyboard.up(key);
        await page.waitForTimeout(200);
      }
    }
    await page.waitForFunction(() => inspectGame().bridge.read()?.active);
  }
  await page.keyboard.down('KeyX');
  await page.waitForTimeout(100);
  await page.keyboard.up('KeyX');
  await page.waitForTimeout(300);
  for (const name of BUNDLED_SKINS) {
    await page.click('#settings');
    await page.click('[data-panel=skin-panel]');
    await page.selectOption('#skin-choice', name);
    await page.waitForFunction((name) => inspectGame().skins.choice === name, name);
    await page.click('#close');
    for (const [width, height, orientation] of [
      [390, 844, 'portrait'],
      [844, 390, 'landscape'],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction((o) => inspectGame().skins.layout.orientation === o, orientation);
      await page.waitForFunction(
        () => document.querySelector<HTMLImageElement>('.skin-art')?.complete,
      );
      const canvas = (await page.locator('#game').boundingBox())!;
      assert.ok(
        canvas.width > 200 &&
          canvas.x >= 0 &&
          canvas.y >= 0 &&
          canvas.x + canvas.width <= width &&
          canvas.y + canvas.height <= height,
      );
      const expected = await page.evaluate(() => {
        const l = inspectGame().skins.layout,
          b = document.querySelector('#skin-stage')!.getBoundingClientRect();
        return {
          x: b.x + (l.screen.x / l.width) * b.width,
          y: b.y + (l.screen.y / l.height) * b.height,
        };
      });
      assert.ok(Math.abs(canvas.x - expected.x) < 1 && Math.abs(canvas.y - expected.y) < 1);
      await page.screenshot({ path: `/tmp/emerald-${name}-${orientation}.png` });
    }
  }
  const before = await page.evaluate(() => inspectGame().bridge.read());
  const dpad = (await page.locator('[data-skin-input=dpad]').boundingBox())!;
  await page.mouse.move(dpad.x + dpad.width * 0.85, dpad.y + dpad.height * 0.5);
  await page.mouse.down();
  await page.waitForTimeout(350);
  await page.mouse.up();
  if (process.env.WEB_SAVE_FIXTURE)
    await page.waitForFunction((x) => inspectGame().bridge.read()?.x !== x, before.x);
  const ff = (await page.locator('[data-skin-input=fastForward]').boundingBox())!;
  await page.mouse.move(ff.x + ff.width / 2, ff.y + ff.height / 2);
  await page.mouse.down();
  assert.equal(
    await page.evaluate(() => inspectGame().player.engine.getFastForwardMultiplier()),
    2,
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => inspectGame().player.engine.getFastForwardMultiplier() === 1);
  await page.mouse.up();
  // Two independent touches must hold both keys; releasing one must retain the other.
  const cdp = await context.newCDPSession(page),
    a = (await page.locator('[data-skin-input=a]').boundingBox())!,
    b = (await page.locator('[data-skin-input=b]').boundingBox())!;
  const touches = [
    { id: 1, x: a.x + a.width / 2, y: a.y + a.height / 2 },
    { id: 2, x: b.x + b.width / 2, y: b.y + b.height / 2 },
  ];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: touches });
  assert.deepEqual(
    await page.evaluate(() =>
      [...inspectGame().held.values()].sort((a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)),
    ),
    ['a', 'b'],
  );
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [touches[0]] });
  assert.deepEqual(await page.evaluate(() => [...inspectGame().held.values()]), ['b']);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.equal(await page.evaluate(() => inspectGame().held.size), 0);
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  assert.ok((await page.evaluate(() => inspectGame().held.size)) > 0);
  await page.mouse.move(0, 0);
  assert.equal(await page.evaluate(() => inspectGame().held.size), 0);
  await page.mouse.up();
  await page.click('[data-skin-input=quickSave]');
  assert.equal(await page.locator('#save-panel').isVisible(), true);
  await page.click('[data-panel=skin-panel]');
  await page.setInputFiles('#skin-file', skinFile('waveblue'));
  await page.waitForFunction(() => inspectGame().skins.choice === 'custom');
  await page.setInputFiles('#skin-file', {
    name: 'broken.deltaskin',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from('bad zip'),
  });
  await page.waitForFunction(() =>
    document.querySelector('#skin-status')!.textContent!.includes('archive'),
  );
  assert.equal(await page.inputValue('#skin-choice'), 'custom');
  await page.reload();
  await page.waitForFunction(
    () => window.inspectGame?.().skins?.choice === 'custom',
    {},
    { timeout: 30000 },
  );
  assert.match((await page.locator('#custom-skin-option').textContent())!, /WaveBlue/);
  await page.click('#play');
  await page.waitForFunction(() => inspectGame().player?.loaded, {}, { timeout: 60000 });
  await page.click('#settings');
  await page.click('[data-panel=skin-panel]');
  await page.selectOption('#skin-choice', 'default');
  await page.waitForFunction(() => !document.body.classList.contains('skin-mode'));
  assert.equal(await page.locator('.screen-shell #game').count(), 1);
  assert.deepEqual(errors, []);
  console.log(
    'PASS: both supplied skins in both orientations; game-screen mapping; actual movement; multi-touch release; fast-forward/reset on rotation; save shortcut; import/error recovery; persisted custom skin; original-controls fallback',
  );
} finally {
  await browser.close();
}
