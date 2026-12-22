import type { CreateEmulator, DownloadProgress, Emulator } from './emulator.ts';
import type { Build } from './protocol.ts';

/** ROM bytes: always a plain (non-shared) copy, as hashing requires. */
type Rom = Uint8Array<ArrayBuffer>;

export type GbaKey = 'a' | 'b' | 'up' | 'down' | 'left' | 'right' | 'l' | 'r' | 'start' | 'select';

export class Player {
  canvas: HTMLCanvasElement;
  onStatus: (text: string) => void;
  onProgress: (text: string, detail?: string, progress?: DownloadProgress) => void;
  onDownload: (received: number, total: number) => void;
  engine: Emulator | null;
  syncing: Promise<void> | null;
  loaded: boolean;
  romCached = false;
  saveTimer?: ReturnType<typeof setTimeout>;
  persistTimer?: ReturnType<typeof setInterval>;
  /** The running emulator; only valid once init() has finished. */
  get core(): Emulator {
    if (!this.engine) throw Error('The emulator has not started.');
    return this.engine;
  }
  constructor(
    canvas: HTMLCanvasElement,
    onStatus: Player['onStatus'] = () => {},
    onProgress: Player['onProgress'] = () => {},
    onDownload: Player['onDownload'] = () => {},
  ) {
    this.onDownload = onDownload;
    this.onProgress = onProgress;
    this.canvas = canvas;
    this.onStatus = onStatus;
    this.engine = null;
    this.syncing = null;
    this.loaded = false;
  }
  async init() {
    if (!crossOriginIsolated || typeof SharedArrayBuffer === 'undefined')
      throw Error(
        'This browser needs cross-origin isolation. Open this site directly in an up-to-date Safari or Chrome.',
      );
    this.onProgress(
      'Loading emulator files…',
      'Opening the local cache, or downloading files on your first visit.',
    );
    // The emulator spawns workers from its own URL, so it ships unbundled from static/vendor.
    const emulatorUrl = '/vendor/mgba.js'; // a variable keeps Vite's import analysis out
    const { default: mGBA } = (await import(/* @vite-ignore */ emulatorUrl)) as {
      default: CreateEmulator;
    };
    this.engine = await mGBA({
      canvas: this.canvas,
      onStartupPhase: (phase, progress) => {
        if (phase === 'download' && progress) {
          const { received, total } = progress;
          const mb = (n: number) => (n / 1048576).toFixed(1);
          this.onProgress(
            `Loading emulator · ${mb(received)} / ${mb(total)} MB (${Math.min(100, Math.floor((received / total) * 100))}%)`,
            'Reading the cached emulator, or downloading it on your first visit. Compilation runs alongside loading.',
            { received, total },
          );
        }
        if (phase === 'compile')
          this.onProgress(
            'Compiling emulator for this device…',
            'Emulator file loaded. Waiting for the browser to finish compilation and create the module.',
          );
        if (phase === 'runtime')
          this.onProgress(
            'Starting emulator runtime…',
            'Setting up memory and the emulator’s background workers.',
          );
      },
    });
    this.onProgress(
      'Restoring saved data…',
      'Reading this device’s saved files. Your adventure hasn’t started yet.',
    );
    await this.core.FSInit();
    this.core.setCoreSettings({
      frameSkip: 0,
      rewindBufferCapacity: 0,
      autoSaveStateEnable: false,
      restoreAutoSaveStateOnLoad: false,
    });
    this.core.toggleInput(false);
    this.core.addCoreCallbacks({
      saveDataUpdatedCallback: () => {
        clearTimeout(this.saveTimer);
        this.saveTimer = setTimeout(
          () =>
            this.persist()
              .then(() => {
                try {
                  localStorage.setItem('emerald-last-save', String(Date.now()));
                } catch {}
              })
              .then(() =>
                this.onStatus(
                  'In-game save stored on this device at ' +
                    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) +
                    '.',
                ),
              )
              .catch(() => {}),
          300,
        );
      },
    });
    return this;
  }
  async start(build: Build, romFile?: File, saveFile?: File, newGame = false) {
    this.onProgress(romFile ? 'Opening your ROM…' : 'Loading the game…');
    const bytes = romFile
      ? new Uint8Array(await romFile.arrayBuffer())
      : await this.cachedROM(build.sha256);
    this.onProgress(
      'Verifying game files…',
      'Checking the ROM’s fingerprint against this game version.',
    );
    const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('');
    if (hash !== build.sha256)
      throw Error('This ROM differs from the room build. Use the game included on this page.');
    await this.cacheROM(bytes, build.sha256);
    const fs = this.core.FS,
      save = '/data/saves/emerald.sav';
    if (newGame && fs.analyzePath(save).exists) {
      fs.writeFile('/data/saves/emerald-before-import.sav', fs.readFile(save));
      fs.unlink(save);
      await this.core.FSSync();
    }
    if (saveFile) {
      this.onProgress('Importing your Delta save…');
      const data = new Uint8Array(await saveFile.arrayBuffer());
      if (data.length !== 131072)
        throw Error('Import a 128 KB Emerald battery save (.sav), not a Delta save state.');
      if (fs.analyzePath(save).exists)
        fs.writeFile('/data/saves/emerald-before-import.sav', fs.readFile(save));
      fs.writeFile(save, data);
      await this.core.FSSync();
    }
    this.onProgress('Starting Emerald…', 'Loading the cartridge and opening the game screen.');
    fs.writeFile('/data/games/emerald.gba', bytes);
    if (!this.core.loadGame('/data/games/emerald.gba', save))
      throw Error('The emulator could not load the game.');
    this.loaded = true;
    this.core.setVolume(60);
    this.core.resumeAudio();
    this.persistTimer = setInterval(() => this.persist().catch(() => {}), 5000);
  }
  async digest(bytes: BufferSource): Promise<string> {
    return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('');
  }
  async cachedROM(hash: string): Promise<Rom> {
    this.romCached = false;
    this.onProgress('Opening cached game…');
    // Earlier builds already persisted the ROM alongside the battery save.
    const path = '/data/games/emerald.gba';
    if (this.core.FS.analyzePath(path).exists) {
      const bytes = this.core.FS.readFile(path) as Rom;
      if ((await this.digest(bytes)) === hash) {
        this.romCached = true;
        return bytes;
      }
    }
    try {
      const cache = await caches.open('emerald-roms-v1'),
        key = '/game.gba?build=' + hash;
      const response = await cache.match(key);
      if (response) {
        const bytes = new Uint8Array(await response.arrayBuffer());
        if ((await this.digest(bytes)) === hash) {
          this.romCached = true;
          return bytes;
        }
        await cache.delete(key);
      }
      // Migrate the old unversioned offline cache without downloading it again.
      const legacy = await caches.match('/game.gba');
      if (legacy) {
        const bytes = new Uint8Array(await legacy.arrayBuffer());
        if ((await this.digest(bytes)) === hash) return bytes;
      }
    } catch {
      /* A blocked cache must not prevent online play. */
    }
    this.onProgress('Downloading game…');
    return this.downloadROM(hash);
  }
  async cacheROM(bytes: Rom, hash: string) {
    try {
      const cache = await caches.open('emerald-roms-v1'),
        key = '/game.gba?build=' + hash;
      if (!(await cache.match(key)))
        await cache.put(
          key,
          new Response(bytes, {
            headers: {
              'Content-Type': 'application/octet-stream',
              'Content-Length': String(bytes.length),
            },
          }),
        );
      this.romCached = true;
      const old = (await cache.keys()).filter(
        (request) => new URL(request.url).searchParams.get('build') !== hash,
      );
      for (const request of old.slice(0, -1)) await cache.delete(request);
    } catch {
      /* IndexedDB persistence remains available if Cache Storage is full. */
    }
  }
  async downloadROM(hash: string): Promise<Rom> {
    const response = await fetch('./game.gba?build=' + hash);
    if (!response.ok) throw Error('The ROM download failed. Check your connection and try again.');
    const total = Number(response.headers.get('Content-Length')) || 0;
    if (total > 32 * 1024 * 1024) throw Error('The game download is unexpectedly large.');
    this.onDownload(0, total);
    if (!response.body) {
      const bytes = new Uint8Array(await response.arrayBuffer());
      this.onDownload(bytes.length, total || bytes.length);
      return bytes;
    }
    const reader = response.body.getReader(),
      chunks = [];
    let received = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.length;
        if (received > 32 * 1024 * 1024) throw Error('The game download is unexpectedly large.');
        chunks.push(value);
        this.onDownload(received, total);
      }
    } catch (error) {
      await reader.cancel().catch(() => {});
      throw error;
    } finally {
      reader.releaseLock();
    }
    if (total && received !== total)
      throw Error('The ROM download was interrupted. Please try again.');
    const bytes = new Uint8Array(received);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    this.onDownload(received, total || received);
    return bytes;
  }
  async persist() {
    if (!this.engine || !this.loaded) return;
    if (this.syncing) return this.syncing;
    this.syncing = this.core
      .FSSync()
      .catch((error) => {
        this.onStatus('Could not store your save on this device. Export a backup.');
        throw error;
      })
      .finally(() => (this.syncing = null));
    return this.syncing;
  }
  // Battery saves and the pre-import backup; settings and the cached ROM stay.
  async clearSaves() {
    this.pause();
    clearInterval(this.persistTimer);
    await this.syncing;
    const fs = this.core.FS;
    for (const dir of ['/data/saves', '/data/states', '/autosave'])
      if (fs.analyzePath(dir).exists)
        for (const name of fs.readdir(dir))
          if (name !== '.' && name !== '..') fs.unlink(dir + '/' + name);
    await this.core.FSSync();
  }
  async exportSave() {
    await this.persist();
    const data = this.core.getSave();
    if (!data) throw Error('Use SAVE in the game menu first, then export.');
    return data;
  }
  pause() {
    if (this.loaded) {
      this.release();
      this.core.pauseGame();
      this.core.pauseAudio();
      this.persist().catch(() => {});
    }
  }
  resume() {
    if (this.loaded) {
      this.core.resumeGame();
      this.core.resumeAudio();
    }
  }
  release() {
    if (this.engine)
      for (const key of ['a', 'b', 'up', 'down', 'left', 'right', 'l', 'r', 'start', 'select'])
        this.engine.buttonUnpress(key);
  }
  press(key: GbaKey) {
    if (this.loaded) this.core.buttonPress(key);
  }
  unpress(key: GbaKey) {
    if (this.loaded) this.core.buttonUnpress(key);
  }
}
