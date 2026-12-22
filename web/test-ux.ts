import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { hasSkin } from './bundled-skins.ts';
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
  await page.goto(base);
  // The start screen shows which ROM it will load before anyone presses Play.
  await page.waitForFunction(() =>
    /^Game [0-9a-f]{7}$/.test(document.querySelector('#launch-version')?.textContent ?? ''),
  );
  await page.screenshot({ path: '/tmp/emerald-ux-welcome.png' });
  const title = (await page.locator('#launch-title').boundingBox())!;
  await page.mouse.move(title.x + 2, title.y + title.height / 2);
  await page.mouse.down();
  await page.mouse.move(title.x + title.width - 2, title.y + title.height / 2, { steps: 12 });
  await page.mouse.up();
  assert.equal(await page.evaluate(() => getSelection()!.toString()), '');
  await page.fill('#name', 'Alice');
  await page.locator('#name').evaluate((input: HTMLInputElement) => input.select());
  assert.equal(
    await page
      .locator('#name')
      .evaluate((input: HTMLInputElement) => input.selectionEnd! - input.selectionStart!),
    5,
  );

  // Hosting needs a name everyone can see; nothing loads until there is one.
  await page.fill('#name', '');
  await page.click('#play-friends');
  assert.match((await page.locator('#name-error').textContent())!, /trainer name/);
  assert.equal(await page.locator('#load-progress').isVisible(), false);
  await page.fill('#name', 'Alice');
  assert.equal(await page.locator('#name-error').textContent(), '');
  // Joining from the launcher validates the code before loading anything.
  await page.click('#have-code');
  assert.equal(await page.locator('#play-label').textContent(), 'Join room');
  assert.equal(await page.locator('#play-friends').isVisible(), false);
  await page.fill('#launch-code', 'nope');
  await page.click('#play');
  assert.match((await page.locator('#launch-code-error').textContent())!, /8 characters/);
  assert.equal(await page.locator('#load-progress').isVisible(), false);
  await page.click('#have-code');
  assert.equal(await page.locator('#launch-join').isVisible(), false);
  await page.setInputFiles('#save-file', {
    name: 'wrong.sav',
    mimeType: 'application/octet-stream',
    buffer: Buffer.alloc(32),
  });
  await page.click('#play');
  await page.waitForFunction(() =>
    document.querySelector('#message')!.textContent!.includes('128 KB'),
  );
  assert.equal(await page.locator('#play').isEnabled(), true);
  await page.setInputFiles('#save-file', []);
  await page.fill('#name', 'Alice');
  await page.click('#play');
  await page.waitForFunction(
    () => document.querySelector<HTMLElement>('#loading')!.hidden,
    {},
    { timeout: 60000 },
  );
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [568, 320],
    [844, 390],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      `horizontal overflow ${width}`,
    );
    // Keyboard desktops hide the on-screen controller by default.
    const keyboard = width >= 1024;
    await page
      .waitForFunction(
        (expected) => document.body.classList.contains('keyboard-layout') === expected,
        keyboard,
        { timeout: 2000 },
      )
      .catch(() => assert.fail(`keyboard layout at ${width}`));
    if (keyboard) {
      assert.equal(await page.locator('[data-key=a]').isVisible(), false);
      await page.screenshot({ path: `/tmp/emerald-ux-${width}.png` });
      continue;
    }
    for (const selector of ['[data-key=up]', '[data-key=a]', '[data-key=start]', '#settings']) {
      const box = (await page.locator(selector).boundingBox())!;
      assert.ok(
        box.x >= 0 && box.x + box.width <= width && box.y >= 0 && box.y + box.height <= height,
        `${selector} outside ${width}×${height}: ${JSON.stringify(box)}`,
      );
    }
    const down = (await page.locator('[data-key=down]').boundingBox())!,
      start = (await page.locator('[data-key=start]').boundingBox())!;
    assert.ok(
      down.x + down.width <= start.x ||
        start.x + start.width <= down.x ||
        down.y + down.height <= start.y ||
        start.y + start.height <= down.y,
      `D-pad overlaps Start at ${width}×${height}`,
    );
    await page.screenshot({ path: `/tmp/emerald-ux-${width}.png` });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(
    await page
      .locator('#game')
      .evaluate((canvas) =>
        canvas.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })),
      ),
    false,
  );
  await page.locator('[data-key=a]').click({ button: 'right' });
  assert.equal(await page.locator('.pressed').count(), 0);
  await page.locator('[data-key=a]').focus();
  await page.keyboard.down('Space');
  assert.match((await page.locator('[data-key=a]').getAttribute('class'))!, /pressed/);
  await page.keyboard.up('Space');
  assert.equal(await page.locator('.pressed').count(), 0);
  const up = (await page.locator('[data-key=up]').boundingBox())!,
    right = (await page.locator('[data-key=right]').boundingBox())!;
  await page.mouse.move(up.x + up.width / 2, up.y + up.height / 2);
  await page.mouse.down();
  assert.match((await page.locator('[data-key=up]').getAttribute('class'))!, /pressed/);
  await page.mouse.move(right.x + right.width / 2, right.y + right.height / 2);
  assert.doesNotMatch((await page.locator('[data-key=up]').getAttribute('class'))!, /pressed/);
  assert.match((await page.locator('[data-key=right]').getAttribute('class'))!, /pressed/);
  await page.mouse.up();
  assert.equal(await page.locator('.pressed').count(), 0);
  await page.keyboard.down('ArrowUp');
  await page.click('#settings');
  assert.equal(await page.locator('.pressed').count(), 0);
  await page.keyboard.up('ArrowUp');
  for (const [width, height] of [
    [390, 844],
    [390, 720],
    [320, 640],
  ]) {
    await page.setViewportSize({ width, height });
    const menu = (await page.locator('#setup').boundingBox())!,
      nav = (await page.locator('.menu-nav').boundingBox())!;
    assert.equal(menu.y, 0, 'Mobile menu starts at viewport top');
    assert.equal(menu.height, height, 'Mobile menu fills viewport height');
    assert.ok(
      Math.abs(nav.y + nav.height - height) < 1,
      'Navigation paints through viewport bottom',
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.fill('#code', 'ZZZZZZZZ');
  await page.click('#join');
  await page.waitForFunction(() =>
    document.querySelector('#code-error')!.textContent!.includes('Room not found'),
  );
  assert.equal(await page.locator('#leave').isVisible(), false);
  assert.equal(await page.locator('#connection').textContent(), 'Solo');
  assert.equal(await page.locator('#setup').isVisible(), true);
  assert.equal(await page.locator('#join').isEnabled(), true);
  await page.click('[data-panel=save-panel]');
  assert.equal(await page.locator('#export').isVisible(), true);
  assert.equal(await page.locator('#code').isVisible(), false);
  await page.click('[data-panel=help-panel]');
  // Settings names the running ROM and confirms it is the newest build.
  assert.match(
    (await page.locator('#game-version').textContent()) ?? '',
    /^[0-9a-f]{7} · built .+ · latest$/,
  );
  assert.equal(await page.locator('#help-panel').isVisible(), true);
  await page.click('#menu-sound');
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'), 'false');
  assert.equal(await page.locator('#menu-sound').getAttribute('aria-checked'), 'false');
  await page.setViewportSize({ width: 568, height: 320 });
  await page.locator('#setup').evaluate((d) => (d.scrollTop = d.scrollHeight));
  const resume = (await page.locator('#close').boundingBox())!;
  assert.ok(
    resume.y >= 0 && resume.y + resume.height <= 320,
    'Resume remains reachable when the menu scrolls',
  );
  await page.screenshot({ path: '/tmp/emerald-ux-scrolled-menu.png' });
  await page.setViewportSize({ width: 390, height: 844 });

  // Hosts stay in the menu with the invite ready to share.
  await page.click('[data-panel=room-panel]');
  await page.click('#create');
  await page.locator('#invite').waitFor();
  assert.equal(await page.locator('#setup').isVisible(), true);
  assert.equal(await page.evaluate(() => document.activeElement!.id), 'invite');
  await page.locator('#room-code').dblclick();
  assert.match(await page.evaluate(() => getSelection()!.toString().trim()), /^[A-Z0-9_-]{8}$/);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.click('#copy-code');
  await page.waitForFunction(
    () => document.querySelector('#copy-code')!.getAttribute('aria-label') === 'Copied',
  );
  const code = await page.inputValue('#code');
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), code);
  assert.equal(new URL(page.url()).hash, '#' + code);
  await page.screenshot({ path: '/tmp/emerald-ux-room.png' });
  const guestContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      serviceWorkers: 'block',
      reducedMotion: 'reduce',
    }),
    guest = await guestContext.newPage();
  guest.on('pageerror', (e) => errors.push(e.message));
  await guest.goto(base + '/#' + code);
  assert.equal(await guest.locator('#launch-title').textContent(), 'Join room ' + code);
  assert.equal(await guest.locator('#have-code').textContent(), 'Play solo instead');
  await guest.fill('#name', 'Bob');
  await guest.click('#play');
  await guest.waitForFunction(
    () => document.querySelector<HTMLElement>('#connection-chip')!.dataset.state === 'online',
    {},
    { timeout: 60000 },
  );
  await guest.waitForFunction(() => !document.querySelector<HTMLDialogElement>('#setup')!.open);
  await page.waitForFunction(
    () => document.querySelector('#room-count')!.textContent === '2 / 4 players connected',
  );
  await guest.click('#notice-dismiss');
  assert.equal(await guest.locator('#notice').isVisible(), false);
  // The HUD chip's quick look lists the room without pausing the game.
  await guest.click('#connection-chip');
  assert.equal(await guest.locator('#room-pop').isVisible(), true);
  assert.equal(await guest.locator('#setup').isVisible(), false);
  assert.equal(await guest.locator('#pop-roster > span').count(), 2);
  await guest.keyboard.press('Escape');
  assert.equal(await guest.locator('#room-pop').isVisible(), false);
  assert.equal(await guest.locator('#setup').isVisible(), false);
  await guest.click('#settings');
  await guest.click('#leave');
  await guest.fill('#code', base + '/#' + code.toLowerCase());
  await guest.click('#join');
  await guest.waitForFunction(() => !document.querySelector<HTMLDialogElement>('#setup')!.open);
  assert.equal(await guest.inputValue('#code'), code);
  await guest.waitForFunction(
    () => document.querySelector('#connection')!.textContent === '2/4 trainers',
  );
  await guest.click('#settings');
  await guest.click('[data-panel=skin-panel]');
  if (hasSkin('waveblue')) {
    await guest.selectOption('#skin-choice', 'waveblue');
    await guest.waitForFunction(() => document.body.classList.contains('skin-mode'));
  }
  await guest.click('[data-panel=room-panel]');
  assert.equal(await guest.locator('#roster').isVisible(), true);
  assert.equal(await guest.locator('#roster > span:not([data-state=open])').count(), 2);
  assert.equal(
    await guest.locator('#roster > [data-state=open]').textContent(),
    '+2 open seatsInvite',
  );
  // Deleting the save asks first, then restarts on a fresh launcher.
  await page.evaluate(() => localStorage.setItem('emerald-last-save', String(Date.now())));
  await page.click('[data-panel=save-panel]');
  await page.click('#clear-save');
  assert.equal(await page.locator('#clear-confirm').isVisible(), true);
  await page.click('#clear-cancel');
  assert.equal(await page.locator('#clear-confirm').isVisible(), false);
  assert.equal(await page.locator('#clear-save').isVisible(), true);
  await page.click('#clear-save');
  await Promise.all([page.waitForURL((url) => !url.hash), page.click('#clear-confirm-yes')]);
  await page.waitForLoadState();
  assert.equal(await page.locator('#play-label').textContent(), 'Play');
  assert.equal(await page.evaluate(() => localStorage.getItem('emerald-last-save')), null);
  assert.equal(await page.evaluate(() => localStorage.getItem('trainer-name')), 'Alice');
  // Installed iPhones: only an app drawn under the status bar (WebKit 301108) gets a
  // screen-tall document; below an opaque status bar the page must fit the viewport.
  assert.equal(await page.evaluate(() => document.documentElement.style.minHeight), '');
  const iphone = await browser.newContext({
    viewport: { width: 393, height: 793 },
    screen: { width: 393, height: 852 },
    serviceWorkers: 'block',
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1',
  });
  await iphone.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  const underStatusBar = await iphone.newPage();
  await underStatusBar.addInitScript(() => Object.assign(window, { __EMERALD_SAFE_TOP__: 59 }));
  await underStatusBar.goto(base);
  assert.equal(
    await underStatusBar.evaluate(() => document.documentElement.style.minHeight),
    '852px',
  );
  assert.equal(
    await underStatusBar.evaluate(() => document.documentElement.classList.contains('ios-app')),
    true,
  );
  const opaque = await iphone.newPage();
  await opaque.goto(base);
  assert.equal(await opaque.evaluate(() => document.documentElement.style.minHeight), '');
  await opaque.fill('#name', 'Fits');
  await opaque.click('#play');
  await opaque.waitForFunction(
    () => document.querySelector<HTMLElement>('#loading')?.hidden,
    undefined,
    { timeout: 60000 },
  );
  const fit = await opaque.evaluate(() => ({
    controls: document.querySelector('.controls')!.getBoundingClientRect().bottom,
    scrolls: document.documentElement.scrollHeight > innerHeight,
  }));
  assert.ok(fit.controls <= 793, `controller ends at ${fit.controls}, below the 793px viewport`);
  assert.equal(fit.scrolls, false, 'the game page must not scroll');
  await iphone.close();
  assert.deepEqual(errors, []);
  console.log(
    'PASS: selection-free shell with editable inputs; context-menu suppression; keyboard controls; reachable scrolled Resume; sound and clipboard actions; invalid save recovery; layouts at 320/390/568/844/1280; held-key feedback and D-pad sliding; pause clears keys; failed join stays open; menu sections; invite starts and joins in one flow',
  );
} finally {
  await browser.close();
}
