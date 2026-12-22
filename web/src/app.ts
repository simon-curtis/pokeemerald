import { Player } from './player.ts';
import type { GbaKey } from './player.ts';
import type { Build, Position } from './protocol.ts';
import { RoomBridge } from './bridge.ts';
import { RoomClient } from './room.ts';
import { DeltaSkins } from './skins.ts';
import { initInstallPrompt } from './install.ts';
import { $ } from './elements.ts';
initInstallPrompt();
const dialog = $('setup');
// Safari's reserved system area uses browser chrome/root colors, outside the
// dialog's painted box. Match it to the bottom navigation while paused.
const fullscreenMenu = matchMedia('(max-width: 719px), (max-height: 539px)');
function syncChromeColor() {
  const paused = fullscreenMenu.matches && dialog.open && dialog.classList.contains('playing');
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content = paused
    ? '#111419'
    : '#0a0c0f';
}
new MutationObserver(syncChromeColor).observe(dialog, {
  attributes: true,
  attributeFilter: ['open', 'class'],
});
fullscreenMenu.addEventListener('change', syncChromeColor);
syncChromeColor();

type Timer = ReturnType<typeof setTimeout>;
type PresenceState = 'you' | 'loading' | 'busy' | 'same map' | 'elsewhere';
interface PresenceEntry {
  name: string;
  slot: number;
  state: PresenceState;
}
type PanelId = 'room-panel' | 'save-panel' | 'skin-panel' | 'help-panel';
let skins: DeltaSkins;
// Set once the game has started; the menu and controls guard on them before then.
let player: Player | undefined,
  bridge: RoomBridge | undefined,
  room: RoomClient | undefined,
  build: Build | undefined,
  muted = localStorage.getItem('sound-muted') === 'true';
let joining = false,
  creating = false,
  joinTimer: Timer | undefined,
  noticeTimer: Timer | undefined,
  lastRoster = '',
  deaths = 0,
  status = 'Playing solo',
  playerCount = 0;
// iOS usually resumes an installed app instead of reloading it, so the browser's own
// update check (on page load) rarely runs. The app asks on start, on return and in
// the menu; registration replaces this once the worker is registered.
let checkForUpdate = () => {};
let knownPeers: Map<string, string> | null = null,
  joinAnnounce: string | null = null;
const held = new Map<string | number, GbaKey>();
// Browser tests opt in before load to observe live state; players never get the hook.
if (window.__EMERALD_INSPECT__)
  window.inspectGame = () => ({ player, bridge, room, build, held, skins });
// Confirmations fade on their own; errors stay until the next action.
let messageTimer: Timer | undefined;
// Handlers wired before the game starts but only reachable once it has.
function currentRoom(): RoomClient {
  if (!room) throw Error('The game has not started.');
  return room;
}
function currentPlayer(): Player {
  if (!player) throw Error('The game has not started.');
  return player;
}
const message = (text: string, error = false) => {
  clearTimeout(messageTimer);
  $('message').textContent = text;
  $('message').dataset.tone = error ? 'error' : 'info';
  if (text && !error) messageTimer = setTimeout(() => ($('message').textContent = ''), 4000);
};
// Join problems belong to the code field, not the room status.
function codeError(text = '') {
  $('code-error').textContent = text;
  $('code').toggleAttribute('aria-invalid', !!text);
  if (text) $('code-error').scrollIntoView({ block: 'nearest' });
}
type NoticeTone = 'info' | 'success' | 'warn' | 'danger';
function notify(text: string, tone: NoticeTone = 'info', person?: { name: string; slot: number }) {
  clearTimeout(noticeTimer);
  $(tone === 'danger' ? 'alerter' : 'announcer').textContent = text;
  if ($('room-pop').matches(':popover-open')) return; // the quick look already shows the room
  const badge = document.createElement('b');
  if (person) {
    badge.dataset.slot = String(person.slot);
    badge.textContent = badgeLetter(person.name);
  }
  $('notice-text').replaceChildren(...(person ? [badge] : []), text);
  $('notice').title = text;
  $('notice').dataset.tone = tone;
  $('notice').toggleAttribute('data-slot', !!person);
  if (person) $('notice').dataset.slot = String(person.slot);
  // Portrait phones with room under the screen show toasts there instead of over the game.
  const band = $('room-strip').getBoundingClientRect(),
    inBand = band.height >= 48 && !document.body.classList.contains('skin-mode');
  $('notice').classList.toggle('in-band', inBand);
  $('notice').style.top = inBand ? `${band.top + (band.height - 44) / 2}px` : '';
  $('notice').hidden = false;
  // Soulbond deaths stay until dismissed; everything else fades.
  if (tone !== 'danger')
    noticeTimer = setTimeout(
      () => ($('notice').hidden = true),
      tone === 'success' || tone === 'info' ? 4000 : 6000,
    );
}
$('notice-dismiss').onclick = () => {
  clearTimeout(noticeTimer);
  $('notice').hidden = true;
};
// Hovering or focusing a toast holds it open.
for (const type of ['pointerenter', 'focusin'])
  $('notice').addEventListener(type, () => clearTimeout(noticeTimer));
for (const type of ['pointerleave', 'focusout'])
  $('notice').addEventListener(type, () => {
    if ($('notice').dataset.tone !== 'danger')
      noticeTimer = setTimeout(() => ($('notice').hidden = true), 2500);
  });
const run = (fn: () => unknown) => async () => {
  message('');
  try {
    await fn();
  } catch (caught) {
    const error = caught as Error;
    if (error.name === 'AbortError') return;
    const text =
      error instanceof TypeError
        ? 'Could not connect. Check your connection and try again.'
        : error.message;
    message(text, true);
    if (!dialog.open) notify(text, 'warn');
  }
};
// Accepts a bare code or an invite link; returns the code, or null if it isn't one.
function parseCode(code: string): string | null {
  code = code.trim();
  if (/^https?:\/\//i.test(code)) {
    try {
      code = new URL(code).hash.slice(1);
    } catch {}
  }
  code = code.replace(/^#/, '').replace(/\s/g, '').toUpperCase();
  return /^[A-Z0-9_-]{8}$/.test(code) ? code : null;
}
const codeHelp = (code: string) =>
  code.trim()
    ? 'Room codes are 8 characters, like ABCD1234.'
    : 'Enter the room code or paste the invite link from your friend.';
// A trainer's badge letter: the first visible character, so flags and other
// multi-part emoji stay whole.
const graphemes = new Intl.Segmenter();
const badgeLetter = (name: string) =>
  (graphemes.segment(name)[Symbol.iterator]().next().value?.segment ?? '?').toUpperCase();
// Codes display as two groups of four; copying and sharing keep the raw code.
const prettyCode = (code: string) => code.slice(0, 4) + '\u2009' + code.slice(4);
function showCode(element: HTMLElement, code: string) {
  const a = document.createElement('span'),
    b = document.createElement('span');
  a.textContent = code.slice(0, 4);
  b.textContent = code.slice(4);
  element.replaceChildren(a, b);
}
const slots = new Map<string, number>();
function slotOf(id: string): number {
  if (!slots.has(id)) {
    const used = new Set(slots.values());
    slots.set(id, [0, 1, 2, 3].find((n) => !used.has(n)) ?? 0);
  }
  return slots.get(id)!;
}
// One status model feeds the HUD chip, the pause header and the room card.
const wide = matchMedia('(min-aspect-ratio: 5 / 4)');
wide.addEventListener('change', () => paintStatus());
function connection(text: string) {
  status = text;
  paintStatus();
}
function paintStatus() {
  const state = /^Room [A-Z0-9_-]{8}$/.test(status)
    ? 'online'
    : /Connecting|Reconnecting|Paused/.test(status)
      ? 'waiting'
      : 'solo';
  const count = Math.max(playerCount, 1 + (room?.peers.length || 0));
  // Wide layouts have no room strip, so the solo chip doubles as the way into multiplayer.
  const summary =
    state === 'online'
      ? `${count}/4 trainers`
      : status === 'Playing solo'
        ? wide.matches
          ? 'Play with friends'
          : 'Solo'
        : status;
  $('connection').textContent = summary;
  $('connection-chip').title = state === 'online' ? `${status} · ${summary}` : summary;
  $('room-status').textContent = state === 'online' ? 'Connected' : status;
  $('connection-card').dataset.state = $('connection-chip').dataset.state = state;
  // Only a room has the quick-look popover; solo opens the menu.
  for (const [name, value] of [
    ['aria-haspopup', 'dialog'],
    ['aria-controls', 'room-pop'],
  ])
    if (state === 'online') $('connection-chip').setAttribute(name, value);
    else $('connection-chip').removeAttribute(name);
  if (dialog.classList.contains('playing'))
    $('menu-state').textContent =
      state === 'solo' ? 'Playing solo' : state === 'online' ? `${count} of 4 trainers` : summary;
}

function joinBusy(busy: boolean) {
  joining = busy;
  for (const id of ['create', 'join', 'code', 'room-name'] as const) $(id).disabled = busy;
  $('join').textContent = busy && !creating ? 'Joining…' : 'Join';
  $('create-label').textContent = busy && creating ? 'Hosting…' : 'Host a room';
  if (!busy) creating = false;
  clearTimeout(joinTimer);
  if (busy)
    joinTimer = setTimeout(() => {
      joinBusy(false);
      message('Still trying to connect. You can resume solo or leave the room and try again.');
    }, 12000);
}
function close() {
  if (!player?.loaded) return;
  message('');
  getSelection()?.removeAllRanges();
  dialog.close();
  player.resume();
  $('game').focus({ preventScroll: true });
}
function releaseAll() {
  skins?.release();
  held.clear();
  player?.release();
  paintKeys();
}
function openMenu() {
  releaseAll();
  checkForUpdate();
  player?.pause();
  message('');
  $('notice').hidden = true;
  if (!dialog.open) dialog.showModal();
  fetch('/build.json', { cache: 'no-store' })
    .then((response) => (response.ok ? response.json() : null))
    .then((value) => {
      if (value) {
        latestBuild = value;
        buildRequest = Promise.resolve(value);
        showGameUpdate();
      }
    })
    .catch(() => {});
}
$('close').onclick = close;
// The boxed desktop menu resumes when you click outside it.
dialog.addEventListener('click', (event) => {
  if (event.target === dialog && dialog.classList.contains('playing')) close();
});
$('settings').onclick = openMenu;
// In a room the chip opens a quick look that doesn't pause the game.
function openRoomMenu() {
  $('room-pop').hidePopover?.();
  openMenu();
  $('tab-room-panel').click();
}
$('connection-chip').onclick = (event) => {
  if ($('connection-chip').dataset.state !== 'online' || !$('room-pop').togglePopover)
    return openRoomMenu();
  clearTimeout(noticeTimer);
  $('notice').hidden = true;
  // With side gutters, open over the picture rather than the controls.
  const chip = $('connection-chip').getBoundingClientRect(),
    screen = document.querySelector('.screen-shell')!.getBoundingClientRect();
  const gutters =
    wide.matches &&
    !document.body.classList.contains('skin-mode') &&
    !document.body.classList.contains('keyboard-layout');
  const left = gutters ? Math.max(chip.left, screen.left + 8) : chip.left;
  Object.assign($('room-pop').style, {
    top: chip.bottom + 6 + 'px',
    left: Math.max(8, Math.min(left, innerWidth - 328)) + 'px',
  });
  showCode($('pop-code'), room!.code);
  $('room-pop').togglePopover(); // the chip is only 'online' with a room
  // Keyboard users land on the first action; pointer users keep playing.
  if (event.detail === 0 && $('room-pop').matches(':popover-open')) $('pop-invite').focus();
};
$('pop-menu').onclick = openRoomMenu;
$('room-pop').addEventListener('toggle', (event) => {
  $('connection-chip').setAttribute('aria-expanded', String(event.newState === 'open'));
  if (event.newState === 'closed' && $('room-pop').contains(document.activeElement))
    $('connection-chip').focus();
});
// Phones share the invite; desktops copy the link. Both buttons say which.
// Older browsers lack the Web Share API even though the DOM types always declare it.
const canShare = typeof navigator.share === 'function';
for (const id of ['pop-invite', 'invite'] as const) {
  $(id).lastChild!.textContent = canShare ? 'Share invite' : 'Copy invite link';
  if (!canShare)
    ($(id).firstChild as Element).outerHTML =
      '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4L12 5.6M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4L12 18.4"/></svg>';
}
// Portrait phones show the room between the screen and the controller.
function paintStrip(entries: PresenceEntry[] = []) {
  if (!entries.length) {
    const invite = document.createElement('button');
    invite.className = 'strip-invite';
    invite.innerHTML =
      '<svg class="icon size-4" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>Play with friends';
    invite.onclick = openRoomMenu;
    const caption = document.createElement('span');
    caption.className = 'strip-caption';
    caption.textContent = 'Host or join · up to 4 trainers';
    $('room-strip').replaceChildren(invite, caption);
    $('room-strip').removeAttribute('aria-hidden');
    return;
  }
  $('room-strip').setAttribute('aria-hidden', 'true');
  $('room-strip').replaceChildren(
    ...entries.map((p) => {
      const chip = document.createElement('span'),
        initial = document.createElement('b'),
        name = document.createElement('span');
      chip.className = 'strip-chip';
      chip.dataset.slot = String(p.slot);
      chip.dataset.state = p.state;
      initial.textContent = badgeLetter(p.name);
      name.textContent = p.state === 'you' ? 'You' : p.name;
      chip.append(initial, name);
      return chip;
    }),
  );
}
paintStrip();
$('pop-invite').onclick = async () => {
  const url = location.origin + '/#' + room!.code;
  try {
    if (canShare) await navigator.share({ title: 'Emerald Together', url });
    else {
      await navigator.clipboard.writeText(url);
      confirmButton($('pop-invite'), 'Link copied');
    }
  } catch {}
};
dialog.addEventListener('cancel', (event) => {
  event.preventDefault();
  close();
});
const tabs = [...document.querySelectorAll<HTMLButtonElement>('[data-panel]')];
const sidebar = matchMedia(
  '(min-width: 720px) and (min-height: 540px), (orientation: landscape) and (max-height: 539px)',
);
const paintNav = () =>
  document
    .querySelector('.menu-nav')!
    .setAttribute('aria-orientation', sidebar.matches ? 'vertical' : 'horizontal');
paintNav();
sidebar.addEventListener('change', paintNav);
for (const button of tabs) {
  button.onclick = () => {
    message('');
    for (const tab of tabs) {
      const selected = tab === button;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      $(tab.dataset.panel as PanelId).hidden = !selected;
    }
    dialog.scrollTop = 0;
    $(button.dataset.panel as PanelId).scrollTop = 0;
  };
  button.onkeydown = (event) => {
    const step = (
      { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 } as Record<string, number>
    )[event.key];
    if (!step) return;
    event.preventDefault();
    const next = tabs[(tabs.indexOf(button) + step + tabs.length) % tabs.length];
    next.click();
    next.focus();
  };
}
$('name').value = localStorage.getItem('trainer-name') || '';
const inviteCode = location.hash.slice(1).toUpperCase();
const invited = /^[A-Z0-9_-]{8}$/.test(inviteCode);
if (invited) {
  // Invited: the hero becomes the invitation, with a way back to solo play.
  $('code').value = inviteCode;
  $('play-friends').hidden = true;
  $('name').placeholder = 'Name your friends will see';
  $('launch-eyebrow').textContent = 'You’re invited';
  const strong = document.createElement('span');
  strong.className = 'invite-code';
  showCode(strong, inviteCode);
  $('launch').classList.add('invited');
  $('launch-title').replaceChildren('Join room ', strong);
  $('launch-tagline').textContent =
    'Enter your trainer name, then join. Soulbond applies: if a Pokémon dies, every trainer’s Pokémon caught in that area dies too.';
  $('have-code').textContent = 'Play solo instead';
  $('have-code').removeAttribute('aria-controls');
  $('have-code').removeAttribute('aria-expanded');
}
const lastSave = Number(localStorage.getItem('emerald-last-save')) || 0;
function playLabel(text?: string) {
  $('play-label').textContent =
    text ||
    ($('save-file').files?.[0]
      ? 'Import save & play'
      : invited || !$('launch-join').hidden
        ? 'Join room'
        : lastSave
          ? 'Continue'
          : 'Play');
}
playLabel();
$('save-file').onchange = () => playLabel();
for (const input of document.querySelectorAll<HTMLInputElement>('.file-picker input'))
  input.addEventListener('change', () => {
    input.parentElement!.querySelector('.file-name')!.textContent = input.files?.[0]?.name || '';
  });
$('have-code').onclick = () => {
  if (invited) {
    history.replaceState(null, '', location.pathname);
    location.reload();
    return;
  }
  const open = $('launch-join').hidden;
  $('launch-join').hidden = !open;
  $('play-friends').hidden = open;
  $('have-code').setAttribute('aria-expanded', String(open));
  $('have-code').textContent = open ? 'Play solo or host instead' : 'Have a code? Join a room';
  playLabel();
  if (open) $('launch-code').focus();
  else $('launch-code-error').textContent = '';
};
$('name').addEventListener('input', () => {
  $('name-error').textContent = '';
  $('name').removeAttribute('aria-invalid');
});
$('launch-code').addEventListener('input', () => {
  $('launch-code-error').textContent = '';
  $('launch-code').removeAttribute('aria-invalid');
});
$('launch-code').addEventListener('keydown', (event) => {
  if (event.key === 'Enter') $('play').click();
});
// Disclosures that open below the fold bring their content into view.
for (const details of document.querySelectorAll('details'))
  details.addEventListener('toggle', () => {
    if (details.open)
      requestAnimationFrame(() =>
        (details.querySelector('.disclosure-body') || details).scrollIntoView({
          block: 'nearest',
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        }),
      );
  });
// Menu panels fade at the bottom only while there's more to scroll.
for (const panel of document.querySelectorAll('#rooms > .panel')) {
  const paint = () =>
    panel.classList.toggle('more', panel.scrollHeight - panel.scrollTop > panel.clientHeight + 4);
  panel.addEventListener('scroll', paint, { passive: true });
  new ResizeObserver(paint).observe(panel);
  new MutationObserver(paint).observe(panel, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['hidden', 'open'],
  });
}
if (sessionStorage.getItem('open-import')) {
  sessionStorage.removeItem('open-import');
  document.querySelector<HTMLDetailsElement>('.import-options')!.open = true;
}
if (lastSave)
  $('save-status').textContent =
    `Last saved ${new Date(lastSave).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })}. Use START → SAVE in-game before exporting.`;
// Fetched once: readiness uses it now and Play reuses it. The worker bounds
// this to 800 ms when a cached copy exists. A failure is retried by Play.
let buildRequest: Promise<Build> | null | undefined, latestBuild: Build | undefined;
// Short ROM fingerprint plus build time, so players can confirm they have the newest game.
function versionLabel(version: Build) {
  const built = version.romBuiltAt
    ? ` · built ${new Date(version.romBuiltAt).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`
    : '';
  return version.sha256.slice(0, 7) + built;
}
function paintVersion() {
  const newest = latestBuild ?? build;
  if (newest) $('launch-version').textContent = `Game ${newest.sha256.slice(0, 7)}`;
  if (!build) {
    if (newest) $('game-version').textContent = versionLabel(newest);
    return;
  }
  const current = !latestBuild || latestBuild.sha256 === build.sha256;
  $('game-version').textContent =
    `${versionLabel(build)} · ${current ? 'latest' : 'update available'}`;
  $('game-version').dataset.state = current ? 'ready' : 'update';
}
function showGameUpdate() {
  paintVersion();
  if (!player?.loaded || !latestBuild || latestBuild.sha256 === build?.sha256) return;
  if ($('game-update').hidden)
    notify(
      'New game version ready. Save in-game, then open Menu to restart with the update.',
      'warn',
    );
  $('game-update').hidden = false;
}
navigator.serviceWorker?.addEventListener('message', (event) => {
  if (event.data?.type !== 'game-build' || !/^[a-f0-9]{64}$/.test(event.data.build?.sha256 || ''))
    return;
  const update: Build = event.data.build;
  latestBuild = update;
  buildRequest = Promise.resolve(update);
  showGameUpdate();
});
$('restart-update').onclick = run(async () => {
  $('restart-update').disabled = true;
  try {
    player?.pause();
    await player?.persist();
    location.reload();
  } catch (error) {
    $('restart-update').disabled = false;
    throw error;
  }
});
const loadBuild = () =>
  (buildRequest ??= fetch('/build.json')
    .then((response) => {
      if (!response.ok) throw Error('The game is unavailable. Please try again shortly.');
      return response.json();
    })
    .then((value) => {
      latestBuild ??= value;
      return value;
    })
    .catch((error) => {
      buildRequest = null;
      throw error;
    }));
loadBuild()
  .then(async (build) => {
    paintVersion();
    const cached = await caches
      .open('emerald-roms-v1')
      .then((cache) => cache.match('/game.gba?build=' + build.sha256))
      .catch(() => null);
    const when =
      lastSave &&
      new Date(lastSave).toLocaleString([], {
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    $('ready-status').textContent = cached
      ? when
        ? `Ready offline · last saved ${when}`
        : 'Ready offline'
      : 'First play downloads the game once, then it works offline.';
    $('ready-status').dataset.state = cached ? 'ready' : 'download';
    $('ready-status').hidden = false;
  })
  .catch(() => {});
// The launcher is open in the HTML so it is the first paint; upgrade it to a
// modal in the same task, before the browser can render in between.
dialog.close();
dialog.showModal();
// Invited players need a name before anything else; returning players just press Play.
if (invited && !$('name').value) $('name').focus();
else (document.activeElement as HTMLElement | null)?.blur();
// Enter starts the game from the launcher without a focus ring on Play at rest.
dialog.addEventListener('keydown', (event) => {
  if (
    event.key === 'Enter' &&
    !dialog.classList.contains('playing') &&
    (event.target === dialog || event.target === document.body)
  ) {
    event.preventDefault();
    $('play').click();
  }
});
let createAfterLoad = false;
if (matchMedia('(hover: hover) and (pointer: fine)').matches)
  $('install-pitch').textContent = 'Opens in its own window and works offline.';
if (new URLSearchParams(location.search).has('dev')) $('dev-rom').hidden = false;
$('play-friends').onclick = () => {
  createAfterLoad = true;
  $('play').click();
};
let startNewGame = false;
$('new-game').onclick = () => {
  if (
    !confirm(
      'Start a new adventure? Your existing in-game save will be backed up. Export it from Menu → Saves before starting another new game.',
    )
  )
    return;
  startNewGame = true;
  $('save-file').value = '';
  $('play').click();
  startNewGame = false;
};
$('play').onclick = run(async () => {
  const newGame = startNewGame;
  // Rooms show names to everyone, so hosting or joining needs one; solo play doesn't.
  if ((invited || createAfterLoad || !$('launch-join').hidden) && !$('name').value.trim()) {
    createAfterLoad = false;
    $('name-error').textContent = 'Add a trainer name so friends know who you are.';
    $('name').setAttribute('aria-invalid', 'true');
    $('name').focus();
    return;
  }
  if (!$('launch-join').hidden) {
    const code = parseCode($('launch-code').value);
    if (!code) {
      $('launch-code-error').textContent = codeHelp($('launch-code').value);
      $('launch-code').setAttribute('aria-invalid', 'true');
      $('launch-code').focus();
      return;
    }
    $('code').value = code;
  }
  const saveFile = $('save-file').files?.[0];
  if (saveFile && saveFile.size !== 131072)
    throw Error('Choose a 128 KB battery save (.sav) exported from Delta. Save states won’t work.');
  $('new-game').disabled = $('play').disabled = $('play-friends').disabled = true;
  playLabel('Starting…');
  $('launch').classList.add('launch-busy');
  $('load-progress').hidden = false;
  $('load-progress').removeAttribute('value');
  $('download-status').hidden = false;
  $('download-status').textContent = 'Preparing game…';
  const startupAt = performance.now();
  let stageAt = startupAt,
    stageKey = '';
  let failed = false;
  $('startup-detail').hidden = $('startup-time').hidden = false;
  $('startup-detail').textContent = '';
  $('startup-time').textContent = 'Elapsed 0s';
  const startupClock = setInterval(() => {
    const seconds = Math.floor((performance.now() - startupAt) / 1000);
    $('startup-time').textContent =
      `Elapsed ${seconds}s · This step ${Math.floor((performance.now() - stageAt) / 1000)}s` +
      (seconds >= 8 ? ' · Keep this screen open while startup finishes.' : '');
  }, 1000);
  try {
    const buildRequest = loadBuild();
    if (!player)
      player = new Player(
        $('game'),
        (text) => ($('save-status').textContent = text),
        (text, detail = '', progress) => {
          const key = text.split(' · ')[0];
          if (key !== stageKey) {
            stageKey = key;
            stageAt = performance.now();
          }
          $('download-status').textContent = text;
          $('startup-detail').textContent = detail;
          if (progress) {
            $('load-progress').max = progress.total;
            $('load-progress').value = progress.received;
          } else $('load-progress').removeAttribute('value');
        },
        (received, total) => {
          $('startup-detail').textContent = 'This download is cached for future visits.';
          const mb = (n: number) => (n / 1048576).toFixed(1);
          if (total) {
            $('load-progress').max = total;
            $('load-progress').value = received;
            $('download-status').textContent =
              `Downloading game · ${mb(received)} / ${mb(total)} MB (${Math.min(100, Math.floor((received / total) * 100))}%)`;
          } else {
            $('load-progress').removeAttribute('value');
            $('download-status').textContent = `Downloading game · ${mb(received)} MB received`;
          }
        },
      );
    const [requested] = await Promise.all([
      buildRequest,
      player.engine ? Promise.resolve() : player.init(),
    ]);
    // A background version check may finish while WASM starts.
    const gameBuild = (build = latestBuild || requested);
    paintVersion();
    let checkpointNotified = 0;
    const client = (room = new RoomClient(gameBuild.sha256, {
      onStatus: connection,
      onCheckpoint: (state) => {
        const labels = ['Departure from Haven', 'Patrol briefing'];
        if (state.released > checkpointNotified) {
          checkpointNotified = state.released;
          notify(
            'Team ready: ' +
              (labels[state.released - 1] || 'story checkpoint') +
              '. Speak to the checkpoint character to continue.',
            'success',
          );
        }
        const next = state.released + 1;
        const waiting = state.players.filter((p) => p.reached < next);
        $('checkpoint-status').textContent =
          next > 2
            ? 'All current story checkpoints complete.'
            : labels[next - 1] +
              ': waiting for ' +
              waiting.map((p) => p.name + (p.online ? '' : ' (offline)')).join(', ') +
              '.';
      },
      onSoulbond: (areas) => bridge?.linkAreas(areas),
      onJoined: () => {
        checkpointNotified = 0;
        history.replaceState(null, '', '#' + client.code);
        showCode($('room-code'), client.code);
        const wasJoining = joining,
          wasCreating = creating;
        joinBusy(false);
        codeError('');
        $('room-panel').classList.add('connected');
        $('room-panel').classList.remove('editing');
        $('switch-room').setAttribute('aria-expanded', 'false');
        $('switch-room').textContent = 'Switch room';
        $('invite').hidden = false;
        $('copy-code').hidden = false;
        $('leave').hidden = false;
        // Hosts stay in the menu with the invite ready; guests go straight into the game.
        if (wasCreating) {
          $('tab-room-panel').click();
          $('invite').focus();
        } else if (wasJoining) {
          close();
          joinAnnounce = client.code;
        }
      },
      onError: (text) => {
        $('room-panel').classList.remove('connected');
        joinBusy(false);
        $('invite').hidden = true;
        $('copy-code').hidden = true;
        $('leave').hidden = true;
        history.replaceState(null, '', location.pathname);
        connection('Playing solo');
        codeError(text);
        if (!dialog.open) notify(text, 'warn');
      },
      onPeers: (players) => {
        playerCount = players.length;
        paintStatus();
        $('room-count').textContent = players.length
          ? `${players.length} / 4 players connected`
          : 'Create a room or join a friend.';
        const others = players.filter((p) => p.id !== client.id);
        // Announce arrivals and departures, but not the list we receive on (re)connecting.
        if (!players.length) knownPeers = null;
        else {
          if (joinAnnounce)
            notify(
              others.length
                ? `Joined room ${prettyCode(joinAnnounce)} with ${others.map((p) => p.name).join(', ')}.`
                : `Joined room ${prettyCode(joinAnnounce)}. Nobody else is here yet.`,
              'success',
            );
          else if (knownPeers) {
            const ids = new Set(others.map((p) => p.id));
            const peers = knownPeers,
              arrived = others.filter((p) => !peers.has(p.id)),
              left = [...peers].filter(([id]) => !ids.has(id));
            if (arrived.length)
              notify(
                `${arrived.map((p) => p.name).join(', ')} joined · ${players.length}/4 trainers`,
                'success',
                { name: arrived[0].name, slot: slotOf(arrived[0].id) },
              );
            else if (left.length)
              notify(`${left.map(([, name]) => name).join(', ')} left the room`, 'info', {
                name: left[0][1],
                slot: slotOf(left[0][0]),
              });
          }
          joinAnnounce = null;
          knownPeers = new Map(others.map((p) => [p.id, p.name]));
        }
        const own = bridge?.read();
        const labels: Record<PresenceState, string> = {
          you: 'You',
          loading: 'Starting up…',
          busy: 'In a menu, battle or intro',
          'same map': 'On your map',
          elsewhere: 'Elsewhere in Hoenn',
        };
        const entries = players.map((p): PresenceEntry => ({
          name: p.name,
          slot: slotOf(p.id),
          state:
            p.id === client.id
              ? 'you'
              : !p.position
                ? 'loading'
                : !p.position.active
                  ? 'busy'
                  : own && p.position.group === own.group && p.position.map === own.map
                    ? 'same map'
                    : 'elsewhere',
        }));
        const key = JSON.stringify(entries);
        if (key === lastRoster) return;
        lastRoster = key;
        const open = players.length ? 4 - players.length : 0;
        $('roster').setAttribute('aria-label', `Trainers in this room, ${players.length} of 4`);
        $('roster').replaceChildren(
          ...entries.map((p) => {
            const row = document.createElement('span'),
              initial = document.createElement('b'),
              name = document.createElement('strong'),
              state = document.createElement('small');
            row.setAttribute('role', 'listitem');
            row.dataset.state = p.state;
            row.dataset.slot = String(p.slot);
            initial.textContent = badgeLetter(p.name);
            name.textContent = p.name;
            state.textContent = labels[p.state];
            row.append(initial, name, state);
            return row;
          }),
          ...(open
            ? [
                (() => {
                  const row = document.createElement('span'),
                    seat = document.createElement('b'),
                    label = document.createElement('strong'),
                    invite = document.createElement('button');
                  row.setAttribute('role', 'listitem');
                  row.dataset.state = 'open';
                  seat.textContent = '+';
                  label.textContent = open === 1 ? '1 open seat' : `${open} open seats`;
                  invite.className = 'link';
                  invite.textContent = 'Invite';
                  invite.onclick = () => $('invite').click();
                  row.append(seat, label, invite);
                  return row;
                })(),
              ]
            : []),
        );
        $('pop-seats').textContent = open
          ? open === 1
            ? '1 open seat'
            : `${open} open seats`
          : 'Room is full';
        $('connection-names').textContent = players.length
          ? `Room, ${players.length} of 4 trainers: ${entries.map((p) => p.name).join(', ')}. `
          : 'Room: ';
        paintStrip(entries);
        $('pop-roster').replaceChildren(
          ...[...($('roster').children as HTMLCollectionOf<HTMLElement>)]
            .filter((row) => row.dataset.state !== 'open')
            .map((row) => row.cloneNode(true)),
        );
        $('hud-peers').replaceChildren(
          ...entries
            .filter((p) => p.state !== 'you')
            .map((p) => {
              const face = document.createElement('i');
              face.dataset.slot = String(p.slot);
              face.toggleAttribute('data-near', p.state === 'same map');
              face.textContent = badgeLetter(p.name);
              return face;
            }),
        );
      },
      onDeath: (event) => {
        const area = gameBuild.areas[event.area],
          text = `${area ? `${event.name}'s ${area} Pokémon` : `One of ${event.name}'s Pokémon`} died. Linked Pokémon will die automatically.`;
        $('empty-log')?.remove();
        const li = document.createElement('li');
        li.textContent = text;
        $('log').prepend(li);
        if ($('log').children.length > 100) $('log').lastChild?.remove();
        $('death-count').textContent = String(++deaths);
        notify(text, 'danger');
      },
    }));
    const roomBridge = (bridge = new RoomBridge(
      player.core,
      (event) => client.death(event),
      (result) => {
        const area = gameBuild.areas[result.area] || 'linked area';
        const text =
          result.count === 1
            ? `Soulbond: your ${area} Pokémon died automatically.`
            : `Soulbond: ${result.count} linked Pokémon died automatically.`;
        const li = document.createElement('li');
        li.textContent = text;
        $('empty-log')?.remove();
        $('log').prepend(li);
        $('death-count').textContent = String(++deaths);
        notify(text, 'danger');
      },
      () => {
        if (client.active) {
          $('leave').click();
          notify('New run detected. Create a new room for this Soulbond run.', 'warn');
        }
      },
    ));
    await player.start(gameBuild, $('rom-file').files?.[0], saveFile, newGame);
    showGameUpdate();
    player.core.setVolume(muted ? 0 : 60);
    $('offline-status').textContent = player.romCached
      ? navigator.serviceWorker?.controller
        ? 'Game downloaded to this device. Ready for offline solo play.'
        : 'Downloaded. Ready offline from your next launch.'
      : 'The game could not be cached. Keep a connection for your next launch.';
    $('room-name').value = $('name').value.trim() || 'Trainer';
    localStorage.setItem('trainer-name', $('room-name').value);
    $('launch').hidden = true;
    $('rooms').hidden = false;
    $('close').hidden = false;
    // The canvas is blank until the core draws; keep the cover up for the first frames.
    setTimeout(() => ($('loading').hidden = true), 700);
    dialog.classList.add('playing');
    $('menu-title').textContent = 'Paused';
    $('rooms').append($('message'));
    paintStatus();
    $('backup').hidden = !player.core.FS.analyzePath('/data/saves/emerald-before-import.sav')
      .exists;
    message('');
    close();
    setInterval(() => {
      if (document.hidden) return;
      const position = roomBridge.read();
      const progress = roomBridge.progress();
      if (progress) client.progress(progress);
      roomBridge.checkpoint(client.active, client.checkpointReleased);
      if (position) {
        if (dialog.open) position.active = false;
        client.position(position);
      } else client.send({ type: 'ping' });
      roomBridge.write(
        client.peers.map((p) => p.position).filter((p): p is Position => p !== null),
        client.id !== null && !dialog.open,
      );
      $('soulbond-sync-status').textContent = roomBridge.soulPending
        ? 'Deaths queued. They apply when you’re back on the map.'
        : playerCount > 1
          ? `Linked with ${playerCount - 1} other trainer${playerCount > 2 ? 's' : ''}.`
          : 'Linked with everyone who joins this room.';
    }, 100);
    navigator.storage?.persist?.().catch(() => {});
    if ($('code').value) {
      openMenu();
      joined($('code').value);
    } else if (createAfterLoad) {
      openMenu();
      $('create').click();
    }
  } catch (error) {
    failed = true;
    createAfterLoad = false;
    throw error;
  } finally {
    clearInterval(startupClock);
    $('startup-detail').hidden = $('startup-time').hidden = true;
    $('new-game').disabled = $('play').disabled = $('play-friends').disabled = false;
    $('launch').classList.remove('launch-busy');
    playLabel(failed && !player?.loaded ? 'Try again' : undefined);
    $('load-progress').hidden = true;
    $('download-status').hidden = true;
  }
});
function joined(input: string) {
  const code = parseCode(input);
  if (!code) {
    codeError(codeHelp(input));
    $('code').focus();
    return;
  }
  codeError('');
  $('code').value = code;
  joinBusy(true);
  $('leave').hidden = false;
  localStorage.setItem('trainer-name', $('room-name').value.trim() || 'Trainer');
  currentRoom().join(code, $('room-name').value);
}
$('create').onclick = run(async () => {
  creating = true;
  joinBusy(true);
  codeError('');
  try {
    const code = await currentRoom().create();
    joined(code);
  } catch (error) {
    joinBusy(false);
    throw error;
  }
});
$('code').addEventListener('input', () => {
  codeError('');
  // A typed code makes Join the main action.
  const ready = !!parseCode($('code').value);
  $('join').classList.toggle('btn-primary', ready);
  $('create').classList.toggle('btn-primary', !ready);
});
$('join').onclick = run(async () => joined($('code').value));
$('code').addEventListener('keydown', (event) => {
  if (event.key === 'Enter') $('join').click();
});
$('switch-room').onclick = () => {
  const editing = $('room-panel').classList.toggle('editing');
  $('switch-room').setAttribute('aria-expanded', String(editing));
  $('switch-room').textContent = editing ? 'Cancel' : 'Switch room';
  if (editing) $('code').focus();
};
let rejoinTimer: Timer | undefined;
$('leave').onclick = () => {
  const lastCode = currentRoom().code;
  clearTimeout(rejoinTimer);
  history.replaceState(null, '', location.pathname);
  $('room-panel').classList.remove('connected', 'editing');
  $('switch-room').setAttribute('aria-expanded', 'false');
  $('switch-room').textContent = 'Switch room';
  playerCount = 0;
  slots.clear();
  currentRoom().leave();
  joinBusy(false);
  connection('Playing solo');
  $('invite').hidden = true;
  $('copy-code').hidden = true;
  $('leave').hidden = true;
  message('');
  const rejoin = document.createElement('button');
  rejoin.className = 'link ml-2 min-h-0';
  rejoin.textContent = 'Rejoin';
  rejoin.onclick = () => {
    message('');
    joined(lastCode);
  };
  $('message').replaceChildren('You left the room. Your game and save are unchanged.', rejoin);
  $('message').dataset.tone = 'info';
  rejoinTimer = setTimeout(() => {
    if (rejoin.isConnected) message('');
  }, 8000);
};
// Copy feedback lands on the button that was pressed.
type ConfirmableButton = HTMLButtonElement & { restoreTimer?: Timer; original?: string | null };
function confirmButton(button: ConfirmableButton, text: string) {
  // Icon-only buttons confirm through their accessible name.
  const label = [...button.childNodes].find((node) => node.nodeType === Node.TEXT_NODE),
    restore = label ? label.textContent : button.getAttribute('aria-label');
  clearTimeout(button.restoreTimer);
  button.original ??= restore;
  if (label) label.textContent = text;
  else button.setAttribute('aria-label', text);
  button.classList.add('confirmed');
  button.restoreTimer = setTimeout(() => {
    if (label) label.textContent = button.original ?? '';
    else button.setAttribute('aria-label', button.original ?? '');
    button.classList.remove('confirmed');
  }, 2000);
}
$('copy-code').onclick = async () => {
  try {
    await navigator.clipboard.writeText(currentRoom().code);
    confirmButton($('copy-code'), 'Copied');
    $('announcer').textContent = 'Room code copied.';
  } catch {
    message('Press and hold the room code above to copy it.');
  }
};
$('invite').onclick = run(async () => {
  const url = location.origin + '/#' + currentRoom().code;
  if (canShare) await navigator.share({ title: 'Emerald Together', url });
  else {
    await navigator.clipboard.writeText(url);
    confirmButton($('invite'), 'Link copied');
    $('announcer').textContent = 'Invite link copied. Send it to your friends.';
  }
});
function download(data: Uint8Array<ArrayBuffer>, name: string) {
  const url = URL.createObjectURL(new Blob([data], { type: 'application/octet-stream' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
$('export').onclick = run(async () => {
  download(
    (await currentPlayer().exportSave()) as Uint8Array<ArrayBuffer>,
    `emerald-${new Date().toISOString().replace(/[:.]/g, '-')}.sav`,
  );
  message('Save exported. Keep this copy to restore your progress later.');
});
$('backup').onclick = run(async () => {
  download(
    currentPlayer().core.FS.readFile(
      '/data/saves/emerald-before-import.sav',
    ) as Uint8Array<ArrayBuffer>,
    'emerald-before-import.sav',
  );
  message('Pre-import backup exported.');
});
$('goto-import').onclick = () => {
  sessionStorage.setItem('open-import', '1');
  room?.leave();
  location.replace(location.pathname);
};
// Deleting asks twice, then restarts so the running game can't write the old save back.
function confirmClear(open: boolean) {
  $('clear-confirm').hidden = !open;
  $('clear-save').hidden = open;
  $(open ? 'clear-cancel' : 'clear-save').focus();
}
$('clear-save').onclick = () => confirmClear(true);
$('clear-cancel').onclick = () => confirmClear(false);
$('clear-confirm-yes').onclick = run(async () => {
  $('clear-confirm-yes').disabled = $('clear-cancel').disabled = true;
  $('clear-confirm-yes').textContent = 'Deleting…';
  try {
    room?.leave();
    await currentPlayer().clearSaves();
    for (const key of Object.keys(localStorage))
      if (key === 'emerald-last-save' || key.startsWith('soulbond-areas:'))
        localStorage.removeItem(key);
    location.replace(location.pathname);
  } catch (error) {
    $('clear-confirm-yes').disabled = $('clear-cancel').disabled = false;
    $('clear-confirm-yes').textContent = 'Delete save';
    throw error;
  }
});
function paintSound() {
  for (const id of ['sound', 'menu-sound'] as const) {
    $(id).setAttribute(id === 'sound' ? 'aria-pressed' : 'aria-checked', String(!muted));
  }
}
paintSound();
$('sound').onclick = () => {
  muted = !muted;
  localStorage.setItem('sound-muted', String(muted));
  player?.engine?.setVolume(muted ? 0 : 60);
  paintSound();
};
$('menu-sound').onclick = () => $('sound').click();
// With a mouse and keyboard the on-screen controller is optional and off by default.
const keyboardLayout = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1024px)');
function paintLayout() {
  const touch = localStorage.getItem('touch-controls') === 'on';
  const narrow = !wide.matches; // narrow windows always show the controller
  $('touch-controls').setAttribute('aria-checked', String(touch || narrow));
  $('touch-controls').toggleAttribute('aria-disabled', narrow);
  $('touch-controls').disabled = narrow;
  document.body.classList.toggle('keyboard-layout', keyboardLayout.matches && !touch);
}
paintLayout();
keyboardLayout.addEventListener('change', paintLayout);
wide.addEventListener('change', paintLayout);
$('touch-controls-slot').hidden = !matchMedia('(hover: hover) and (pointer: fine)').matches;
$('touch-controls').onclick = () => {
  localStorage.setItem(
    'touch-controls',
    localStorage.getItem('touch-controls') === 'on' ? 'off' : 'on',
  );
  paintLayout();
};
function paintKeys() {
  for (const button of document.querySelectorAll<HTMLElement>('[data-key]'))
    button.classList.toggle('pressed', [...held.values()].includes(button.dataset.key as GbaKey));
}
function press(source: string | number, key: GbaKey) {
  if (!player?.loaded || dialog.open || held.get(source) === key) return;
  release(source);
  held.set(source, key);
  player.press(key);
  paintKeys();
}
function release(source: string | number) {
  const key = held.get(source);
  held.delete(source);
  if (key && ![...held.values()].includes(key)) player?.unpress(key);
  paintKeys();
}
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-key]')) {
  const key = button.dataset.key as GbaKey;
  button.onpointerdown = (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    press(event.pointerId, key);
  };
  button.onpointermove = (event) => {
    if (!button.hasPointerCapture(event.pointerId)) return;
    if (!button.closest('.pad')) {
      const bounds = button.getBoundingClientRect();
      if (
        event.clientX < bounds.left ||
        event.clientX > bounds.right ||
        event.clientY < bounds.top ||
        event.clientY > bounds.bottom
      )
        release(event.pointerId);
      else press(event.pointerId, key);
      return;
    }
    const target = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>('.pad [data-key]');
    if (target) press(event.pointerId, target.dataset.key as GbaKey);
    else release(event.pointerId);
  };
  button.onkeydown = (event) => {
    if (event.code === 'Space' || event.code === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      press('control:' + key, key);
    }
  };
  button.onkeyup = (event) => {
    if (event.code === 'Space' || event.code === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      release('control:' + key);
    }
  };
  button.onpointerup =
    button.onpointercancel =
    button.onlostpointercapture =
      (event) => release(event.pointerId);
}
const keys: Record<string, GbaKey> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyZ: 'a',
  KeyX: 'b',
  Enter: 'start',
  ShiftLeft: 'select',
  ShiftRight: 'select',
  KeyQ: 'l',
  KeyE: 'r',
};
window.addEventListener('keydown', (event) => {
  if (event.code === 'Escape' && !dialog.open) {
    if (!$('room-pop').matches(':popover-open')) openMenu();
    return;
  }
  if (event.code === 'Enter' && (event.target as Element | null)?.closest?.('button')) return;
  if (keys[event.code] && !dialog.open) {
    event.preventDefault();
    if (!event.repeat) press(event.code, keys[event.code]);
  }
});
window.addEventListener('keyup', (event) => release(event.code));
window.addEventListener('blur', releaseAll);
window.addEventListener('resize', releaseAll);
// Safari's loupe ignores user-select and pointerdown cancellation. Cancel the
// native touch gesture only on controls handled by our pointer input system.
for (const type of ['touchstart', 'touchmove'])
  document.addEventListener(
    type,
    (event) => {
      if (
        (event.target as Element | null)?.closest?.('[data-key], .skin-control') &&
        event.cancelable
      )
        event.preventDefault();
    },
    { passive: false },
  );
document.addEventListener('contextmenu', (event) => {
  if ((event.target as Element | null)?.closest?.('.console, #skin-host, .hud, button, img'))
    event.preventDefault();
});
document.addEventListener('dragstart', (event) => {
  if ((event.target as Element | null)?.closest?.('.console, #skin-host, .hud, .launch-art'))
    event.preventDefault();
});
document.addEventListener('visibilitychange', () => {
  releaseAll();
  if (!document.hidden) checkForUpdate();
  if (document.hidden) {
    player?.pause();
    bridge?.write([], false);
  } else if (!dialog.open) player?.resume();
  room?.visibility();
});
// The offline row's dot turns green once solo play works without a connection.
new MutationObserver(
  () =>
    ($('offline-status').dataset.state = /Ready for offline/.test($('offline-status').textContent)
      ? 'ready'
      : /next launch/.test($('offline-status').textContent)
        ? 'pending'
        : 'download'),
).observe($('offline-status'), { childList: true });
// A new app version has taken over this page. Before play nothing can be lost, so load
// it now; mid-game, offer the restart so unsaved progress isn't thrown away.
function appUpdateReady() {
  if (!player?.loaded) {
    location.reload();
    return;
  }
  $('game-update-title').textContent = 'An app update is ready';
  if ($('game-update').hidden)
    notify('App update ready. Save in-game, then open Menu to restart with the update.', 'warn');
  $('game-update').hidden = false;
}
if ('serviceWorker' in navigator) {
  // Only a worker replacing an earlier one is an update; the first install isn't.
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) appUpdateReady();
    if (player?.loaded && player.romCached)
      $('offline-status').textContent =
        'Game downloaded to this device. Ready for offline solo play.';
  });
  navigator.serviceWorker
    .register('/sw.mjs', { type: 'module', updateViaCache: 'none' })
    .then((registration) => {
      // A failed or unavailable check must never get in the way of the menu or play.
      checkForUpdate = () => {
        try {
          registration?.update().catch(() => {});
        } catch {
          /* checked again on the next return to the app */
        }
      };
      checkForUpdate();
      return navigator.serviceWorker.ready;
    })
    .then(() => {
      if (player?.loaded && player.romCached)
        $('offline-status').textContent =
          'Game downloaded to this device. Ready for offline solo play.';
      else if (!player?.loaded)
        $('offline-status').textContent =
          'App installed. Start the game once to save it for offline play.';
    })
    .catch(
      () =>
        ($('offline-status').textContent =
          'Offline setup couldn’t finish. Keep a connection and reopen the app to try again.'),
    );
} else
  $('offline-status').textContent = 'This browser needs an internet connection to load the game.';

// Skin actions reuse the same emulator input and pause/save flows as standard controls.
skins = new DeltaSkins($('game'), {
  input: (source, key, down) => (down ? press('skin:' + source, key) : release('skin:' + source)),
  action: (action, down) => {
    if (action === 'fastForward') {
      if (player?.loaded) player.core.setFastForwardMultiplier(down && !dialog.open ? 2 : 1);
      return;
    }
    if (!down) return;
    openMenu();
    if (action === 'quickSave' || action === 'quickLoad') {
      document.querySelector<HTMLButtonElement>('[data-panel="save-panel"]')!.click();
      message(
        action === 'quickSave'
          ? 'Use SAVE in the game menu, then export a backup here.'
          : 'Delta save states aren’t supported. To import a battery save, reopen the app and choose “Import a Delta save” before playing.',
      );
    }
  },
  changed: (choice, name) => {
    if (choice === 'custom-name') {
      $('custom-skin-option').hidden = false;
      $('custom-skin-option').textContent = name;
      return;
    }
    $('skin-choice').value = choice;
    document.querySelector<HTMLElement>('.skin-guidance')!.hidden = choice === 'default';
    $('skin-status').textContent =
      choice === 'default'
        ? 'Original controls selected.'
        : name + ' selected. Rotate your device to switch layouts.';
  },
  error: (text) => ($('skin-status').textContent = text),
});
async function changeSkin(action: () => Promise<void>) {
  releaseAll();
  $('skin-choice').disabled = true;
  $('skin-file').disabled = true;
  $('skin-status').textContent = 'Loading skin…';
  try {
    await action();
  } catch (error) {
    $('skin-status').textContent = (error as Error).message;
    $('skin-choice').value = skins.choice;
  } finally {
    $('skin-choice').disabled = false;
    $('skin-file').disabled = false;
    $('skin-file').value = '';
    $('skin-file').dispatchEvent(new Event('change'));
  }
}
$('skin-choice').onchange = () => changeSkin(() => skins.select($('skin-choice').value));
$('skin-file').onchange = () => {
  const file = $('skin-file').files?.[0];
  if (file) void changeSkin(() => skins.import(file));
};
await skins.restore();
document.querySelector<HTMLElement>('.skin-guidance')!.hidden =
  $('skin-choice').value === 'default';

// Read geometry inside the installed app; desktop emulation cannot reproduce
// iOS's standalone web-view frame or install-time status-bar configuration.
$('copy-display-diagnostics').onclick = async () => {
  const probe = document.createElement('div');
  probe.style.cssText =
    'position:fixed;visibility:hidden;pointer-events:none;height:100dvh;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  document.body.append(probe);
  const style = getComputedStyle(probe);
  const rect = (element: Element | null) => {
    if (!element) return null;
    const r = element.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, width: r.width, height: r.height };
  };
  const data = {
    diagnosticVersion: 3,
    documentMinHeight: document.documentElement.style.minHeight || null,
    userAgent: navigator.userAgent,
    standalone: navigator.standalone === true || matchMedia('(display-mode: standalone)').matches,
    screen: { width: screen.width, height: screen.height },
    inner: { width: innerWidth, height: innerHeight },
    visualViewport: visualViewport && {
      width: visualViewport.width,
      height: visualViewport.height,
      offsetTop: visualViewport.offsetTop,
      scale: visualViewport.scale,
    },
    safeArea: {
      top: style.paddingTop,
      bottom: style.paddingBottom,
      left: style.paddingLeft,
      right: style.paddingRight,
    },
    dvh: style.height,
    root: rect(document.documentElement),
    dialog: rect(dialog),
    navigation: rect(document.querySelector('.menu-nav')),
    // The play surface, to see whether the game layout outgrows the visible screen.
    body: rect(document.body),
    hud: rect(document.querySelector('.hud')),
    console: rect(document.querySelector('.console')),
    roomStrip: rect(document.querySelector('#room-strip')),
    controls: rect(document.querySelector('.controls')),
    scroll: { y: scrollY, height: document.documentElement.scrollHeight },
    statusBarMeta:
      document.querySelector<HTMLMetaElement>('meta[name="apple-mobile-web-app-status-bar-style"]')
        ?.content ?? 'absent',
  };
  probe.remove();
  const text = JSON.stringify(data, null, 2);
  $('display-diagnostics').value = text;
  $('display-diagnostics').hidden = false;
  try {
    await navigator.clipboard.writeText(text);
    $('copy-display-diagnostics').textContent = 'Copied';
  } catch {
    $('display-diagnostics').focus();
    $('display-diagnostics').select();
  }
};
