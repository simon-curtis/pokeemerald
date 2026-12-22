import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { readFile, cp, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import type { BinaryLike } from 'node:crypto';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { startServer } from './server.ts';
import { BUNDLED_SKINS, hasSkin } from './bundled-skins.ts';
// Exercise one immutable release even if another UI task edits the checkout.
const publicRoot = await mkdtemp(join(tmpdir(), 'emerald-cache-release-'));
await cp(new URL('./dist/', import.meta.url), publicRoot, { recursive: true });
const app = await startServer({ port: 0, publicRoot });
let rom = await readFile(join(publicRoot, 'game.gba'));
const manifest = JSON.parse(await readFile(join(publicRoot, 'build.json'), 'utf8'));
let downloads = 0,
  shellUpdate = false,
  slowBuild = false,
  delayedBuildReplies = 0;
const requests = new Map<string, number>();
// The app stylesheet has a content-hashed name; find it in the offline manifest.
const worker = await readFile(join(publicRoot, 'sw.mjs'), 'utf8');
const shell = Object.keys(JSON.parse(worker.match(/^const ASSETS = (.*);$/m)![1]));
const cssPath = shell.find((path) => /^\/assets\/app-.*\.css$/.test(path))!,
  appPath = shell.find((path) => /^\/assets\/index-.*\.js$/.test(path))!;
const css = await readFile(join(publicRoot, cssPath), 'utf8');
const updatedCSS = css + '\n:root { --cache-release-proof: updated; }\n';
const digest = (text: BinaryLike) => createHash('sha256').update(text).digest('hex');
const proxy = http.createServer((req, res) => {
  const path = new URL(req.url!, 'http://local').pathname;
  requests.set(path, (requests.get(path) || 0) + 1);
  if (shellUpdate && path === cssPath) {
    res.writeHead(200, { 'Content-Type': 'text/css', 'Cache-Control': 'no-store' });
    res.end(updatedCSS);
    return;
  }
  if (shellUpdate && path === '/sw.mjs') {
    res.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' });
    res.end(worker.replace(digest(css), digest(updatedCSS)));
    return;
  }
  if (path === '/game.gba') {
    downloads++;
    res.writeHead(200, {
      'Content-Type': 'application/octet-stream',
      'Content-Length': rom.length,
      'Cache-Control': 'no-store',
    });
    res.end(rom);
    return;
  }
  if (path === '/build.json' && slowBuild) {
    setTimeout(() => {
      delayedBuildReplies++;
      if (!res.destroyed) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ...manifest, sha256: digest(rom) }));
      }
    }, 8000).unref();
    return;
  }
  if (path === '/build.json') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(
      JSON.stringify({ ...manifest, sha256: createHash('sha256').update(rom).digest('hex') }),
    );
    return;
  }
  const upstream = http.request(
    { host: '127.0.0.1', port: app.port, path: req.url, method: req.method, headers: req.headers },
    (response) => {
      res.writeHead(response.statusCode!, response.headers);
      response.pipe(res);
    },
  );
  req.pipe(upstream);
});
await new Promise<void>((r) => proxy.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${(proxy.address() as AddressInfo).port}`;
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox'],
});
try {
  const context = await browser.newContext(),
    page = await context.newPage();
  context.on('console', (msg) => {
    if (msg.type() === 'error') console.error('Browser:', msg.text());
  });
  await page.goto(base);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  assert.equal(downloads, 0, 'installing/updating the app shell must not download the ROM');
  async function play() {
    await page.click('#play');
    await page.waitForFunction(
      () => document.querySelector<HTMLElement>('#loading')!.hidden,
      {},
      { timeout: 60000 },
    );
  }
  await play();
  assert.equal(downloads, 1);
  const cachedPaths = [
    '/',
    appPath,
    cssPath,
    '/vendor/mgba.js',
    '/vendor/mgba.wasm',
    ...BUNDLED_SKINS.filter(hasSkin).map((name) => `/skins/${name}.deltaskin`),
  ];
  const beforeWarm = new Map(requests);
  const warmStart = Date.now();
  await page.reload();
  await play();
  assert.equal(downloads, 1, 'same build must load without a ROM request');
  for (const path of cachedPaths)
    assert.equal(
      requests.get(path),
      beforeWarm.get(path),
      path + ' must load without a network request',
    );
  console.log(
    'Warm reload through running ROM:',
    Date.now() - warmStart,
    'ms; zero shell/runtime/ROM requests',
  );
  rom = Buffer.from(rom);
  rom[rom.length - 1] ^= 1; // Unused ROM padding: a distinct, still playable build.
  await page.reload();
  await play();
  assert.equal(downloads, 2, 'a changed build downloads exactly once');
  console.log('Changed ROM loaded');
  await page.reload();
  await play();
  assert.equal(downloads, 2);
  console.log('Testing shell update');
  shellUpdate = true;
  await page.evaluate(async () => {
    const changed = new Promise((resolve) =>
      navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }),
    );
    await (await navigator.serviceWorker.ready).update();
    await Promise.race([
      changed,
      new Promise((_, reject) =>
        setTimeout(() => reject(Error('Worker update did not activate')), 20000),
      ),
    ]);
  });
  await page.reload();
  await play();
  assert.equal(
    await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--cache-release-proof').trim(),
    ),
    'updated',
  );
  assert.equal(
    requests.get('/vendor/mgba.wasm'),
    beforeWarm.get('/vendor/mgba.wasm'),
    'shell update must reuse unchanged WASM',
  );
  assert.equal(
    requests.get('/vendor/mgba.js'),
    beforeWarm.get('/vendor/mgba.js'),
    'shell update must reuse unchanged loader',
  );
  // A delayed new version must not silently pin this tab to the cached cartridge.
  rom = Buffer.from(rom);
  rom[rom.length - 2] ^= 1;
  console.log('Testing delayed ROM update');
  slowBuild = true;
  await page.reload();
  await play();
  assert.equal(delayedBuildReplies, 0, 'slow update check must not block cached play');
  await page.waitForFunction(
    () => !document.querySelector<HTMLElement>('#game-update')!.hidden,
    {},
    { timeout: 20000 },
  );
  console.log('Update discovered');
  assert.equal(downloads, 2, 'background discovery must not replace a running cartridge');
  slowBuild = false;
  await page.click('#settings');
  await page.click('#restart-update');
  await page.waitForLoadState('load');
  await play();
  assert.equal(downloads, 3, 'explicit restart must load the newly discovered ROM');
  await context.setOffline(true);
  await page.reload();
  await play();
  assert.equal(downloads, 3);
  await context.close();
  // Existing installations have an unversioned offline copy. Preserve its value.
  const legacyContext = await browser.newContext(),
    legacy = await legacyContext.newPage();
  await legacy.goto(base);
  await legacy.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await legacy.evaluate(async () => {
    const response = await fetch('/game.gba');
    await (await caches.open('emerald-together-v2')).put('/game.gba', response);
  });
  const before = downloads;
  await legacy.click('#play');
  await legacy.waitForFunction(
    () => document.querySelector<HTMLElement>('#loading')!.hidden,
    {},
    { timeout: 60000 },
  );
  assert.equal(downloads, before, 'upgrade should reuse a matching legacy cache');
  console.log(
    'PASS: zero warm shell/runtime requests; atomic shell update reuses emulator; no ROM prefetch during shell install; one initial download; zero repeat requests; one download on build change; delayed update notification and explicit restart; offline launch; legacy-cache migration without download',
  );
} finally {
  await browser.close();
  proxy.closeAllConnections();
  await new Promise((r) => proxy.close(r));
  await app.close();
  await rm(publicRoot, { recursive: true, force: true });
}
