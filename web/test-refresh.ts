import { cp, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startServer } from './server.ts';
const root = await mkdtemp(join(tmpdir(), 'emerald-refresh-'));
await cp(new URL('./dist/', import.meta.url), root, { recursive: true });
await writeFile(
  join(root, 'stale-worker.mjs'),
  `self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('fetch',e=>{if(new URL(e.request.url).pathname==='/')e.respondWith(new Response('<h1>Old cached app</h1>',{headers:{'Content-Type':'text/html'}}));});`,
);
const app = await startServer({ port: 0, publicRoot: root }),
  browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
try {
  const context = await browser.newContext(),
    page = await context.newPage(),
    base = `http://127.0.0.1:${app.port}`;
  await page.goto(base);
  console.log('Launcher opened');
  await page.evaluate(() =>
    Promise.race([
      navigator.serviceWorker.ready.then(() => true),
      new Promise((_, reject) => setTimeout(() => reject(Error('Worker did not install')), 20000)),
    ]),
  );
  console.log('Worker ready');
  // Import a real native-game battery save and let mGBA persist it to IndexedDB.
  await page.setInputFiles('#save-file', process.env.SAVE_FIXTURE || '/tmp/returns-poc.sav');
  await page.click('#play');
  await page.waitForFunction(
    () => document.querySelector<HTMLElement>('#loading')!.hidden,
    {},
    { timeout: 60000 },
  );
  async function savedBytes() {
    return page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('/data');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      try {
        const file = await new Promise<{ contents: BufferSource } | undefined>(
          (resolve, reject) => {
            const request = db
              .transaction('FILE_DATA')
              .objectStore('FILE_DATA')
              .get('/data/saves/emerald.sav');
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          },
        );
        if (!file) throw Error('No battery save persisted');
        return Array.from(
          new Uint8Array(await crypto.subtle.digest('SHA-256', file.contents)),
        ).join(',');
      } finally {
        db.close();
      }
    });
  }
  console.log('Emulator started');
  const before = await savedBytes();
  console.log('Save fingerprint captured');
  await page.evaluate(async () => {
    localStorage.setItem('refresh-test-setting', 'kept');
    const changed = new Promise((resolve) =>
      navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }),
    );
    await navigator.serviceWorker.register('/stale-worker.mjs', { type: 'module' });
    await changed;
  });
  console.log('Stale worker installed');
  await page.reload();
  assert.equal(await page.locator('h1').textContent(), 'Old cached app');
  await page.goto(base + '/refresh.html');
  console.log('Refresh page reached');
  await page.click('#refresh');
  await page.locator('#open').waitFor({ state: 'visible', timeout: 60000 });
  assert.equal(await savedBytes(), before, 'refresh must preserve the actual mGBA battery save');
  assert.equal(await page.evaluate(() => localStorage.getItem('refresh-test-setting')), 'kept');
  await page.click('#open');
  await page.locator('#play').waitFor({ state: 'visible' });
  assert.equal(await page.locator('#menu-title').textContent(), 'Emerald Together');
  console.log(
    'PASS: stale worker bypassed; current app installed; actual battery-save bytes and settings preserved; updated launcher opens',
  );
} finally {
  await browser.close();
  await app.close();
  await rm(root, { recursive: true, force: true });
}
