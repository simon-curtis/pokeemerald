// A published app update reaches an already-open installed app without a reinstall:
// returning to the app finds it, the launcher reloads into it, and mid-game it waits for a restart.
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import type { Page } from 'playwright';
import { startServer } from './server.ts';

const root = await mkdtemp(join(tmpdir(), 'emerald-update-'));
await cp(new URL('./dist/', import.meta.url), root, { recursive: true });
const digest = (text: string) => createHash('sha256').update(text).digest('hex');

// Publish a new app version: change the page and its fingerprint in the worker, as a build would.
async function publish(marker: string) {
  const index = await readFile(join(root, 'index.html'), 'utf8');
  const updated = index.replace('</body>', `<!-- ${marker} --></body>`);
  const worker = await readFile(join(root, 'sw.mjs'), 'utf8');
  await writeFile(join(root, 'index.html'), updated);
  await writeFile(join(root, 'sw.mjs'), worker.replace(digest(index), digest(updated)));
}
// iOS resumes an installed app rather than reloading it; returning only fires visibilitychange.
const returnToApp = (page: Page) =>
  page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
const hasMarker = (page: Page, marker: string) =>
  page.evaluate((marker) => document.documentElement.innerHTML.includes(marker), marker);

const app = await startServer({ port: 0, publicRoot: root }),
  browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
try {
  const page = await browser.newPage(),
    base = `http://127.0.0.1:${app.port}`;
  await page.goto(base);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // now controlled from the start, like a returning player
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);

  await publish('update-one');
  await returnToApp(page);
  await page.waitForFunction(
    () => document.documentElement.innerHTML.includes('update-one'),
    undefined,
    { timeout: 20000 },
  );
  console.log('Launcher picked up the update on return, without a reinstall');

  await page.fill('#name', 'Updater');
  await page.click('#play');
  await page.waitForFunction(
    () => document.querySelector<HTMLElement>('#loading')?.hidden,
    undefined,
    { timeout: 90000 },
  );
  await page.evaluate(() => Object.assign(window, { stillHere: true }));
  await publish('update-two');
  await returnToApp(page);
  await page.click('#settings');
  await page.locator('#game-update').waitFor({ timeout: 20000 });
  assert.equal(
    await page.evaluate(() => 'stillHere' in window),
    true,
    'mid-game updates must not reload by themselves',
  );
  assert.equal(await hasMarker(page, 'update-two'), false);
  await page.click('#restart-update');
  await page.waitForFunction(
    () => document.documentElement.innerHTML.includes('update-two'),
    undefined,
    { timeout: 20000 },
  );
  console.log(
    'PASS: resumed app finds updates; launcher reloads into them; mid-game waits for Restart with update',
  );
} finally {
  await browser.close();
  await app.close();
  await rm(root, { recursive: true, force: true });
}
