import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox'],
});
try {
  const context = await browser.newContext(),
    page = await context.newPage();
  await page.goto(process.env.WEB_TEST_URL || 'http://127.0.0.1:34720');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller)
      await new Promise((r) =>
        navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }),
      );
  });
  await page.click('#play');
  await page.waitForFunction(
    () => document.getElementById('loading')!.hidden,
    {},
    { timeout: 60000 },
  );
  await context.setOffline(true);
  await page.reload();
  await page.click('#play');
  await page.waitForFunction(
    () => document.getElementById('loading')!.hidden,
    {},
    { timeout: 60000 },
  );
  assert.equal(await page.locator('#message').textContent(), '');
  console.log('PASS: installed PWA starts the actual WASM ROM offline');
} finally {
  await browser.close();
}
