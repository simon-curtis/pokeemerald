import { defineConfig, transformWithOxc } from 'vite-plus';
import type { Plugin, ViteDevServer } from 'vite-plus';
import tailwindcss from '@tailwindcss/vite';
import { createHash } from 'node:crypto';
import {
  statSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';
import { startServer } from './server.ts';
import { offerSkins } from './bundled-skins.ts';

const web = import.meta.dirname;
const repo = resolve(web, '..');
const staticDir = resolve(web, 'static');
const dist = resolve(web, 'dist');
const DEV_ROOM_PORT = 34721;

// SharedArrayBuffer (emulator threads) needs a cross-origin isolated page.
const isolation = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
  'Cross-Origin-Resource-Policy': 'same-origin',
};
const roomProxy: Record<string, { target: string; changeOrigin?: boolean; ws?: boolean }> = {
  // Keep the browser's Host header: the room server rejects cross-origin requests.
  '/api/': { target: `http://127.0.0.1:${DEV_ROOM_PORT}`, changeOrigin: false },
  // Exact match: a '/room' prefix would also capture the /room.ts module.
  '^/room$': { target: `ws://127.0.0.1:${DEV_ROOM_PORT}`, ws: true },
};

// Stage the patched emulator, the ROM and its manifest into static/ for dev and build.
// Static files ship untouched, so TypeScript meant for them is stripped to JS first.
async function stripTypes(source: string, target: string) {
  const { code } = await transformWithOxc(readFileSync(source, 'utf8'), source);
  writeFileSync(target, code);
}

function stageGame(): Plugin {
  let staged = false;
  return {
    name: 'emerald:stage-game',
    async configResolved() {
      if (staged) return;
      staged = true;
      const rom = join(repo, 'pokeemerald.gba');
      if (!existsSync(rom)) throw Error('Build the ROM first: run make in the repository root.');
      const vendor = join(staticDir, 'vendor');
      mkdirSync(vendor, { recursive: true });
      const pkg = join(web, 'node_modules/@thenick775/mgba-wasm/dist');
      let loader = readFileSync(join(pkg, 'mgba.js'), 'utf8');
      const patch = (needle: string, replacement: string) => {
        if (loader.split(needle).length !== 2)
          throw Error(`mGBA loader changed; cannot find ${needle}`);
        loader = loader.replace(needle, replacement);
      };
      // Expose the shared heap for the ROM's multiplayer mailbox.
      patch('var Module=moduleArg;', 'var Module=moduleArg;Module.getHeapU8=()=>HEAPU8;');
      // Report body progress while preserving streaming compilation.
      const wasmSize = readFileSync(join(pkg, 'mgba.wasm')).length;
      patch(
        'var response=fetch(binaryFile,{credentials:"same-origin"});',
        `var response=fetch(binaryFile,{credentials:"same-origin"}).then(response=>trackEmulatorResponse(response,${wasmSize},Module.onStartupPhase));`,
      );
      patch(
        'var instantiationResult=await WebAssembly.instantiateStreaming(response,imports);return instantiationResult',
        'var instantiationResult=await WebAssembly.instantiateStreaming(response,imports);Module.onStartupPhase?.("runtime");return instantiationResult',
      );
      writeFileSync(
        join(vendor, 'mgba.js'),
        "import {trackEmulatorResponse} from '../emulator-startup.mjs';\n" + loader,
      );
      copyFileSync(join(pkg, 'mgba.wasm'), join(vendor, 'mgba.wasm'));
      await stripTypes(
        join(web, 'src/emulator-startup.ts'),
        join(staticDir, 'emulator-startup.mjs'),
      );
      copyFileSync(join(web, 'node_modules/fflate/LICENSE'), join(staticDir, 'fflate-license.txt'));
      copyFileSync(rom, join(staticDir, 'game.gba'));
      const sha256 = createHash('sha256').update(readFileSync(rom)).digest('hex');
      const areas = JSON.parse(
        readFileSync(join(repo, 'src/data/region_map/region_map_sections.json'), 'utf8'),
      ).map_sections;
      writeFileSync(
        join(staticDir, 'build.json'),
        JSON.stringify({
          sha256,
          // When the ROM was built, so players can tell versions apart at a glance.
          romBuiltAt: statSync(rom).mtime.toISOString(),
          protocol: 2,
          areas: areas.map((area: { name: string }) => area.name),
        }),
      );
      console.log('Browser ROM SHA256:', sha256);
    },
    configureServer(server: ViteDevServer) {
      // Vite won't serve static JS as modules; the emulator, its worker and
      // startup helper must load untouched, exactly as they ship.
      server.middlewares.use((req, res, next) => {
        const path = decodeURIComponent((req.url ?? '').split('?')[0]);
        const file = join(staticDir, path);
        if (!/^\/(vendor\/[\w.-]+|emulator-startup\.mjs)$/.test(path) || !existsSync(file))
          return next();
        res.setHeader(
          'Content-Type',
          path.endsWith('.wasm') ? 'application/wasm' : 'text/javascript',
        );
        for (const [name, value] of Object.entries(isolation)) res.setHeader(name, value);
        res.end(readFileSync(file));
      });
    },
  };
}

function skinMenu(): Plugin {
  return { name: 'emerald:skin-menu', transformIndexHtml: (html) => offerSkins(html) };
}

// Fingerprint the built shell so service-worker updates are atomic, then
// compress the runtime once at build time rather than on the request path.
function offlineShell(): Plugin {
  const uncached =
    /^(sw\.mjs|build\.json|game\.gba|about\.html|refresh\.html|.*-license\.txt|.*\.br)$/;
  const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
    );
  return {
    name: 'emerald:offline-shell',
    apply: 'build',
    async closeBundle() {
      const assets: Record<string, string> = {};
      for (const file of walk(dist)) {
        const path = relative(dist, file);
        if (uncached.test(path)) continue;
        assets[path === 'index.html' ? '/' : '/' + path] = createHash('sha256')
          .update(readFileSync(file))
          .digest('hex');
      }
      const sorted = Object.fromEntries(
        Object.entries(assets).sort(([a], [b]) => a.localeCompare(b)),
      );
      const { code: template } = await transformWithOxc(
        readFileSync(join(web, 'sw-template.ts'), 'utf8'),
        'sw-template.ts',
      );
      // tools/stage_web.py reads this exact `const ASSETS = …;` line.
      writeFileSync(
        join(dist, 'sw.mjs'),
        template.replace('__ASSET_MANIFEST__', JSON.stringify(sorted)),
      );
      for (const name of ['mgba.wasm', 'mgba.js']) {
        const file = join(dist, 'vendor', name);
        writeFileSync(
          file + '.br',
          brotliCompressSync(readFileSync(file), {
            params: { [constants.BROTLI_PARAM_QUALITY]: 11 },
          }),
        );
      }
    },
  };
}

// In dev, the room API and WebSocket run on the real room server behind Vite's proxy.
function roomServer(): Plugin {
  return {
    name: 'emerald:room-server',
    apply: 'serve',
    async configureServer(server: ViteDevServer) {
      if (!server.httpServer) return; // Vitest's internal server needs no rooms.
      const app = await startServer({ port: DEV_ROOM_PORT, publicRoot: staticDir });
      server.httpServer?.once('close', () => app.close());
    },
  };
}

export default defineConfig({
  root: 'src',
  publicDir: '../static',
  plugins: [stageGame(), skinMenu(), tailwindcss(), offlineShell(), roomServer()],
  server: { headers: isolation, proxy: roomProxy },
  preview: { headers: isolation, proxy: roomProxy },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    rolldownOptions: {
      input: {
        index: resolve(web, 'src/index.html'),
        about: resolve(web, 'src/about.html'),
        refresh: resolve(web, 'src/refresh.html'),
      },
    },
  },
  test: {
    dir: web,
    include: ['test-server.ts', 'test-skins.ts', 'test-elements.ts'],
  },
  lint: {
    options: { typeAware: true, typeCheck: true },
    ignorePatterns: ['dist/**', 'static/vendor/**', 'static/emulator-startup.mjs'],
  },
  fmt: {
    singleQuote: true,
    ignorePatterns: [
      'dist/**',
      'static/vendor/**',
      'static/build.json',
      'static/emulator-startup.mjs',
      'package-lock.json',
      // HTML stays hand-formatted: reflowing it adds whitespace text nodes that
      // change textContent and the childNodes the app reads.
      '**/*.html',
    ],
  },
});
