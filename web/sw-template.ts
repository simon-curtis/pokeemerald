// Generated asset fingerprints keep each app release coherent while reusing
// unchanged emulator, skin and shell files across releases.
/// <reference lib="webworker" />
/** Replaced at build time with path → SHA-256 for every offline shell file. */
declare const __ASSET_MANIFEST__: Record<string, string>;
const ASSETS = __ASSET_MANIFEST__;
const sw = self as unknown as ServiceWorkerGlobalScope;
const CACHE = 'emerald-assets-v3';
const META = 'emerald-metadata-v1';
const key = (path: string) => '/__cached_asset/' + ASSETS[path];
sw.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.all(
        Object.keys(ASSETS).map(async (path) => {
          if (await cache.match(key(path))) return;
          const response = await fetch(path, { cache: 'reload' });
          if (!response.ok) throw Error('Could not cache ' + path);
          // Never label a partially deployed or changed file with the wrong fingerprint.
          const hash = [
            ...new Uint8Array(
              await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer()),
            ),
          ]
            .map((n) => n.toString(16).padStart(2, '0'))
            .join('');
          if (hash !== ASSETS[path]) throw Error('App changed during installation');
          await cache.put(key(path), response);
        }),
      );
      const response = await fetch('/build.json');
      if (!response.ok) throw Error('Could not cache game version');
      await (await caches.open(META)).put('/build.json', response);
      await sw.skipWaiting();
    })(),
  ),
);
sw.addEventListener('activate', (event) => event.waitUntil(sw.clients.claim()));
sw.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== 'GET' ||
    url.origin !== location.origin ||
    url.pathname.startsWith('/api/') ||
    url.pathname === '/room'
  )
    return;
  if (url.pathname === '/build.json') {
    // Check for a new ROM, but a slow connection must not hold cached play hostage.
    const fresh = fetch(event.request, { cache: 'no-store' }).then(async (response) => {
      if (!response.ok) throw Error('Game version unavailable');
      await (await caches.open(META)).put('/build.json', response.clone());
      const build = await response.clone().json();
      for (const client of await sw.clients.matchAll({ type: 'window', includeUncontrolled: true }))
        client.postMessage({ type: 'game-build', build });
      return response;
    });
    event.waitUntil(fresh.catch(() => {}));
    event.respondWith(
      (async () => {
        const cached = await (await caches.open(META)).match('/build.json');
        if (!cached) return fresh;
        let timer: ReturnType<typeof setTimeout> | undefined;
        try {
          return await Promise.race([
            fresh.catch(() => cached),
            new Promise<Response>((resolve) => {
              timer = setTimeout(() => resolve(cached), 800);
            }),
          ]);
        } finally {
          clearTimeout(timer);
        }
      })(),
    );
    return;
  }
  if (url.pathname === '/game.gba') {
    event.respondWith(
      (async () => {
        const hash = url.searchParams.get('build');
        if (/^[a-f0-9]{64}$/.test(hash || '')) {
          const cached = await (
            await caches.open('emerald-roms-v1')
          ).match('/game.gba?build=' + hash);
          if (cached) return cached;
        }
        return fetch(event.request);
      })(),
    );
    return;
  }
  const path = url.pathname === '/index.html' ? '/' : url.pathname;
  if (ASSETS[path])
    event.respondWith(
      (async () => {
        const cached = await (await caches.open(CACHE)).match(key(path));
        return cached || fetch(event.request);
      })(),
    );
});
