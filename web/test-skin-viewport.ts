import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { hasSkin } from './bundled-skins.ts';
if (!hasSkin('waveblue')) {
  console.log('SKIP: static/skins does not hold waveblue');
  process.exit();
}
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox'],
});
try {
  const context = await browser.newContext({
      viewport: { width: 393, height: 852 },
      serviceWorkers: 'block',
      reducedMotion: 'reduce',
    }),
    page = await context.newPage();
  await context.addInitScript(() => {
    window.__EMERALD_INSPECT__ = true;
  });
  await page.route('**/*.css', async (route) => {
    const r = await route.fetch();
    await route.fulfill({
      response: r,
      body: (await r.text()).replace(
        /env\(safe-area-inset-(top|right|bottom|left)\)/g,
        (_, side) => `var(--test-safe-${side},0px)`,
      ),
    });
  });
  await page.goto(process.env.WEB_TEST_URL || 'http://127.0.0.1:34720');
  await page.waitForFunction(() => window.inspectGame);
  await page.evaluate(async () => {
    document.querySelector<HTMLDialogElement>('#setup')!.close();
    await inspectGame().skins.select('waveblue');
  });
  // Safari may settle fixed-position bounds after its window resize event.
  // Change the host bounds separately: no synthetic resize after the change.
  await page.setViewportSize({ width: 852, height: 852 });
  await page.evaluate(() => {
    const host = document.querySelector<HTMLElement>('#skin-host')!;
    host.style.width = '393px';
    host.style.height = '852px';
    window.dispatchEvent(new Event('resize'));
  });
  await page.waitForFunction(() => inspectGame().skins.layout.orientation === 'portrait');
  await page.waitForTimeout(200);
  await page.evaluate(() => {
    const host = document.querySelector<HTMLElement>('#skin-host')!;
    host.style.width = '852px';
    host.style.height = '393px';
  });
  await page.waitForFunction(
    () => inspectGame().skins.layout.orientation === 'landscape',
    {},
    { timeout: 3000 },
  );
  const box = (await page.locator('#skin-stage').boundingBox())!;
  assert.ok(box.width <= 852 && box.height <= 393 && box.width > 840);
  await page.evaluate(() => document.querySelector('#skin-host')!.removeAttribute('style'));
  await page.setViewportSize({ width: 393, height: 852 });
  await page.evaluate(() => {
    const s = document.documentElement.style;
    s.setProperty('--test-safe-top', '59px');
    s.setProperty('--test-safe-bottom', '34px');
  });
  await page.waitForFunction(() => inspectGame().skins.layout.orientation === 'portrait');
  const portrait = (await page.locator('#skin-stage').boundingBox())!;
  assert.ok(
    portrait.width > 390 && portrait.height > 845,
    'portrait artwork must not be shrunk into the safe-area rectangle',
  );
  await page.screenshot({ path: '/tmp/skin-full-portrait.png' });
  await page.setViewportSize({ width: 852, height: 393 });
  await page.evaluate(() => {
    const s = document.documentElement.style;
    for (const [side, n] of Object.entries({ top: 0, bottom: 21, left: 59, right: 59 }))
      s.setProperty('--test-safe-' + side, n + 'px');
  });
  await page.waitForFunction(() => inspectGame().skins.layout.orientation === 'landscape');
  const landscape = (await page.locator('#skin-stage').boundingBox())!;
  assert.ok(landscape.width > 845 && landscape.height > 390);
  for (const key of ['a', 'b', 'dpad', 'start', 'select', 'menu']) {
    const hit = (await page.locator(`[data-skin-input="${key}"]`).boundingBox())!;
    assert.ok(hit.x >= 0 && hit.y >= 0 && hit.x + hit.width <= 852 && hit.y + hit.height <= 393);
  }
  await page.screenshot({ path: '/tmp/skin-full-landscape.png' });
  console.log(
    'PASS: delayed layout rotation switches artwork; iPhone safe areas do not shrink the skin; portrait and landscape fill the viewport without clipped controls',
  );
} finally {
  await browser.close();
}
