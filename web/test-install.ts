import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox'],
});
const base = process.env.WEB_TEST_URL || 'http://127.0.0.1:34720';
try {
  const context = await browser.newContext({
      serviceWorkers: 'block',
      viewport: { width: 390, height: 844 },
    }),
    page = await context.newPage();
  await page.goto(base);
  assert.equal(await page.locator('#install-card').isVisible(), true);
  await page.click('#install-action');
  assert.match((await page.locator('#install-instructions').textContent())!, /install/i);
  await page.click('#install-dismiss');
  await page.reload();
  assert.equal(await page.locator('#install-card').isVisible(), false);
  await page.click('#play');
  await page.waitForFunction(
    () => document.querySelector<HTMLElement>('#loading')!.hidden,
    {},
    { timeout: 60000 },
  );
  await page.click('#settings');
  await page.click('[data-panel=help-panel]');
  await page.click('#install-help');
  assert.equal(await page.locator('#install-card').isVisible(), true);
  await page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
      prompt?: () => Promise<void>;
      userChoice?: Promise<{ outcome: string }>;
    };
    window.promptCalls = 0;
    event.prompt = async () => {
      window.promptCalls!++;
    };
    event.userChoice = Promise.resolve({ outcome: 'dismissed' });
    window.dispatchEvent(event);
  });
  assert.equal(await page.locator('#install-action').textContent(), 'Install app');
  await page.click('#install-action');
  assert.equal(await page.evaluate(() => window.promptCalls), 1);
  assert.equal(await page.locator('#install-card').isVisible(), false);
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
  assert.equal(await page.locator('#install-help').isVisible(), false);
  const ios = await browser.newContext({
      serviceWorkers: 'block',
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1',
      viewport: { width: 390, height: 844 },
    }),
    phone = await ios.newPage();
  await phone.goto(base);
  assert.match(
    (await phone.locator('#install-instructions').textContent())!,
    /Share → Add to Home Screen → Add/,
  );
  await phone.screenshot({ path: '/tmp/emerald-install-iphone.png' });
  const standalone = await browser.newContext({ serviceWorkers: 'block' });
  await standalone.addInitScript(() =>
    Object.defineProperty(navigator, 'standalone', { value: true }),
  );
  const installed = await standalone.newPage();
  await installed.goto(base);
  assert.equal(await installed.locator('#install-card').isVisible(), false);
  console.log(
    'PASS: browser suggestion, per-tab dismissal, Help re-entry, native-prompt event handling, installation hides suggestion, iPhone instructions, standalone suppression',
  );
} finally {
  await browser.close();
}
