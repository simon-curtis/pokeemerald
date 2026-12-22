import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { startServer } from './server.ts';
const app = await startServer({ port: 0 }),
  rom = await readFile(new URL('./dist/game.gba', import.meta.url));
const wasm = await readFile(new URL('./dist/vendor/mgba.wasm', import.meta.url));
let attempts = 0;
const proxy = http.createServer((req, res) => {
  if (new URL(req.url!, 'http://local').pathname === '/vendor/mgba.wasm') {
    res.writeHead(200, { 'Content-Type': 'application/wasm', 'Content-Length': wasm.length });
    let offset = 0;
    const timer = setInterval(() => {
      const end = Math.min(offset + 65536, wasm.length);
      res.write(wasm.subarray(offset, end));
      offset = end;
      if (offset === wasm.length) {
        clearInterval(timer);
        res.end();
      }
    }, 40);
    res.on('close', () => clearInterval(timer));
    return;
  }
  if (new URL(req.url!, 'http://local').pathname === '/game.gba') {
    if (++attempts === 1) {
      res.writeHead(503);
      res.end();
      return;
    }
    res.writeHead(200, {
      'Content-Type': 'application/octet-stream',
      'Content-Length': rom.length,
    });
    let offset = 0;
    const timer = setInterval(() => {
      const end = Math.min(offset + 131072, rom.length);
      res.write(rom.subarray(offset, end));
      offset = end;
      if (offset === rom.length) {
        clearInterval(timer);
        res.end();
      }
    }, 25);
    res.on('close', () => clearInterval(timer));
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
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox'],
});
try {
  const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      serviceWorkers: 'block',
      reducedMotion: 'reduce',
    }),
    page = await context.newPage();
  await page.goto(`http://127.0.0.1:${(proxy.address() as AddressInfo).port}`);
  await page.evaluate(() => {
    window.startupMessages = [];
    new MutationObserver(() =>
      window.startupMessages!.push(document.querySelector('#download-status')!.textContent!),
    ).observe(document.querySelector('#download-status')!, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  });
  await page.click('#play');
  await page.waitForFunction(() => {
    const p = document.querySelector<HTMLProgressElement>('#load-progress')!;
    return (
      document.querySelector('#download-status')!.textContent!.startsWith('Loading emulator ·') &&
      p.value > 0 &&
      p.value < p.max
    );
  });
  const emulatorFirst = await page
    .locator('#load-progress')
    .evaluate((p: HTMLProgressElement) => p.value);
  await page.waitForFunction(
    (first) =>
      document.querySelector('#download-status')!.textContent!.startsWith('Loading emulator ·') &&
      document.querySelector<HTMLProgressElement>('#load-progress')!.value > first + 131072,
    emulatorFirst,
  );
  assert.match(
    (await page.locator('#startup-detail').textContent())!,
    /Compilation runs alongside/,
  );
  assert.ok(
    !(await page.evaluate(() => window.startupMessages!)).includes(
      'Compiling emulator for this device…',
    ),
    'Do not report download time as compilation',
  );
  await page.waitForFunction(
    () => document.querySelector('#message')!.textContent!.includes('download failed'),
    {},
    { timeout: 60000 },
  );
  assert.equal(await page.locator('#play').isEnabled(), true);
  const phases = await page.evaluate(() => window.startupMessages!);
  for (const phase of [
    'Loading emulator files…',
    'Compiling emulator for this device…',
    'Starting emulator runtime…',
    'Restoring saved data…',
  ])
    assert.ok(phases.includes(phase), 'Real startup phase: ' + phase);
  assert.equal(await page.locator('#startup-time').isVisible(), false);
  await page.click('#play');
  await page.waitForFunction(() => {
    const p = document.querySelector<HTMLProgressElement>('#load-progress')!;
    return (
      p.value > 0 &&
      p.value < p.max &&
      document.querySelector('#download-status')!.textContent!.includes('MB (')
    );
  });
  const first = await page.locator('#load-progress').evaluate((p: HTMLProgressElement) => p.value);
  await page.waitForFunction(
    (first) =>
      document.querySelector<HTMLProgressElement>('#load-progress')!.value > first + 1048576,
    first,
  );
  assert.match((await page.locator('#download-status').textContent())!, /\/ 16\.0 MB \(\d+%\)/);
  assert.match((await page.locator('#startup-time').textContent())!, /^Elapsed \d+s/);
  assert.match((await page.locator('#startup-detail').textContent())!, /cached/);
  await page.screenshot({ path: '/tmp/emerald-rom-download.png' });
  await page.waitForFunction(
    () => document.querySelector<HTMLElement>('#loading')!.hidden,
    {},
    { timeout: 30000 },
  );
  assert.equal(await page.locator('#load-progress').isVisible(), false);
  console.log(
    'PASS: failed ROM request recovers on retry; real streamed bytes advance the visible MB/percentage bar before the game starts',
  );
} finally {
  await browser.close();
  await new Promise((r) => proxy.close(r));
  await app.close();
}
