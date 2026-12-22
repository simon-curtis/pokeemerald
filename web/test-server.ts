import { test } from 'vite-plus/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import type { IncomingHttpHeaders } from 'node:http';
import { WebSocket } from 'ws';
import { startServer } from './server.ts';
const build = JSON.parse(await readFile(new URL('./dist/build.json', import.meta.url), 'utf8'));
type ServerMessage = { type: string } & Record<string, any>;
function client(url: string) {
  const ws = new WebSocket(url),
    messages: ServerMessage[] = [];
  ws.on('message', (s) => messages.push(JSON.parse((s as Buffer).toString())));
  return {
    ws,
    messages,
    send: (m: object) => ws.send(JSON.stringify(m)),
    wait: async (type: string) => {
      const end = Date.now() + 3000;
      while (Date.now() < end) {
        const i = messages.findIndex((m) => m.type === type);
        if (i >= 0) return messages.splice(i, 1)[0];
        await new Promise((r) => setTimeout(r, 10));
      }
      throw Error('No ' + type);
    },
  };
}
test('room protocol: build guard, movement, death deduplication, reconnect and capacity', async () => {
  const app = await startServer({ port: 0 }),
    base = `http://127.0.0.1:${app.port}`,
    clients: ReturnType<typeof client>[] = [];
  try {
    let res = await fetch(base + '/api/rooms', {
      method: 'POST',
      body: JSON.stringify({ build: 'old' }),
    });
    assert.equal(res.status, 409);
    res = await fetch(base + '/api/rooms', {
      method: 'POST',
      body: JSON.stringify({ build: build.sha256 }),
    });
    const { code } = await res.json();
    async function join(token?: string) {
      const c = client(base.replace('http', 'ws') + '/room');
      clients.push(c);
      await new Promise((r) => c.ws.once('open', r));
      c.send({ type: 'join', code, build: build.sha256, name: 'Trainer', token });
      return c;
    }
    const a = await join(),
      wa = await a.wait('welcome'),
      b = await join();
    await b.wait('welcome');
    a.messages.length = b.messages.length = 0;
    const position = {
      group: 0,
      map: 9,
      x: 160,
      y: 256,
      gender: 0,
      direction: 1,
      elevation: 3,
      active: true,
      moving: false,
    };
    a.send({ type: 'position', position });
    assert.deepEqual(
      (await b.wait('peers')).players.find((p: { id: string }) => p.id === wa.id).position,
      position,
    );
    const event = { key: 'one', area: 16, species: 133 };
    a.send({ type: 'death', event });
    assert.equal((await b.wait('death')).event.area, 16);
    await a.wait('ack');
    a.send({ type: 'death', event });
    await a.wait('ack');
    assert.equal(app.rooms.get(code)!.events.length, 1);
    a.ws.close();
    await new Promise((r) => a.ws.once('close', r));
    const resumed = await join(wa.token);
    assert.equal((await resumed.wait('welcome')).id, wa.id);
    await (await join()).wait('welcome');
    await (await join()).wait('welcome');
    assert.match((await (await join()).wait('error')).message, /four/);
    b.send({ type: 'position', position: { ...position, x: 999999 } });
    assert.match((await b.wait('error')).message, /Invalid position/);
  } finally {
    for (const c of clients) c.ws.terminate();
    await app.close();
  }
});

test('dead areas and player identity survive a server restart', async () => {
  const { mkdtemp, rm } = await import('node:fs/promises');
  const dir = await mkdtemp('/tmp/soulbond-server-'),
    stateFile = dir + '/rooms.json';
  let app = await startServer({ port: 0, stateFile });
  const clients: ReturnType<typeof client>[] = [];
  async function join(code: string, token?: string) {
    const c = client(`ws://127.0.0.1:${app.port}/room`);
    clients.push(c);
    await new Promise((r) => c.ws.once('open', r));
    c.send({ type: 'join', code, token, build: build.sha256, name: 'Trainer' });
    return [c, await c.wait('welcome')] as const;
  }
  try {
    const { code } = await (
      await fetch(`http://127.0.0.1:${app.port}/api/rooms`, {
        method: 'POST',
        body: JSON.stringify({ build: build.sha256 }),
      })
    ).json();
    const [a, w] = await join(code);
    a.send({ type: 'death', event: { key: 'fatal', area: 16, species: 133 } });
    assert.deepEqual((await a.wait('soulbond')).deadAreas, [16]);
    await a.wait('ack');
    await app.close();
    app = await startServer({ port: 0, stateFile });
    const [b, resumed] = await join(code, w.token);
    assert.equal(resumed.id, w.id);
    assert.deepEqual(resumed.deadAreas, [16]);
    b.send({ type: 'death', event: { key: 'fatal', area: 16, species: 133 } });
    await b.wait('ack');
    const [, late] = await join(code);
    assert.deepEqual(late.deadAreas, [16]);
    assert.equal(late.events.length, 1);
  } finally {
    for (const c of clients) c.ws.terminate();
    await app.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('precompressed runtime negotiates Brotli without changing WASM bytes or MIME', async () => {
  const { get } = await import('node:http');
  const { brotliDecompressSync } = await import('node:zlib');
  const app = await startServer({ port: 0 });
  const request = (encoding: string, method = 'GET') =>
    new Promise<{ headers: IncomingHttpHeaders; body: Buffer }>((resolve, reject) => {
      const req = get(
        {
          host: '127.0.0.1',
          port: app.port,
          path: '/vendor/mgba.wasm',
          method,
          headers: { 'Accept-Encoding': encoding },
        },
        (res) => {
          const chunks: Buffer[] = [];
          res.on('data', (c) => chunks.push(c));
          res.on('end', () => resolve({ headers: res.headers, body: Buffer.concat(chunks) }));
        },
      );
      req.on('error', reject);
    });
  try {
    const original = await readFile(new URL('./dist/vendor/mgba.wasm', import.meta.url));
    const br = await request('gzip, br');
    assert.equal(br.headers['content-encoding'], 'br');
    assert.equal(br.headers['content-type'], 'application/wasm');
    assert.equal(br.headers.vary, 'Accept-Encoding');
    assert.equal(Number(br.headers['content-length']), br.body.length);
    assert.ok(br.body.length < original.length);
    assert.deepEqual(brotliDecompressSync(br.body), original);
    const plain = await request('br;q=0, identity');
    assert.equal(plain.headers['content-encoding'], undefined);
    assert.deepEqual(plain.body, original);
    const head = await request('br', 'HEAD');
    assert.equal(head.body.length, 0);
    assert.equal(head.headers['content-length'], br.headers['content-length']);
  } finally {
    await app.close();
  }
});

test('story checkpoints wait for offline members, survive restart, and stay open for late joins', async () => {
  const { mkdtemp, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const path = await import('node:path');
  const dir = await mkdtemp(path.join(tmpdir(), 'story-gates-'));
  const options = { port: 0, stateFile: path.join(dir, 'rooms.json') };
  let app = await startServer(options);
  let base = 'http://127.0.0.1:' + app.port;
  const clients: ReturnType<typeof client>[] = [];
  const create = await fetch(base + '/api/rooms', {
    method: 'POST',
    body: JSON.stringify({ build: build.sha256 }),
  });
  const { code } = await create.json();
  async function enter(name: string, token?: string) {
    const c = client(base.replace('http', 'ws') + '/room');
    clients.push(c);
    await new Promise((r) => c.ws.once('open', r));
    c.send({ type: 'join', code, build: build.sha256, name, token });
    const welcome = await c.wait('welcome');
    return { c, token: welcome.token, id: welcome.id };
  }
  async function state(c: ReturnType<typeof client>, predicate: (s: ServerMessage) => boolean) {
    for (let n = 0; n < 20; n++) {
      const s = await c.wait('checkpoint');
      if (predicate(s)) return s;
    }
    throw Error('Expected checkpoint state not received');
  }
  const report = (c: ReturnType<typeof client>, reached: number) =>
    c.send({ type: 'progress', progress: { campaign: 2, run: 123, reached } });
  try {
    let a = await enter('A'),
      b = await enter('B');
    report(a.c, 1);
    let s = await state(a.c, (s) => s.players.some((p: any) => p.id === a.id && p.reached === 1));
    assert.equal(s.released, 0);
    b.c.ws.close();
    s = await state(a.c, (s) => s.players.some((p: any) => p.id === b.id && !p.online));
    assert.equal(s.released, 0, 'Disconnecting must not release the group');
    b = await enter('B', b.token);
    report(b.c, 1);
    s = await state(a.c, (s) => s.released === 1);
    assert.equal(s.players.length, 2);
    a.c.ws.close();
    b.c.ws.close();
    await app.close();
    app = await startServer(options);
    base = 'http://127.0.0.1:' + app.port;
    a = await enter('A', a.token);
    s = await state(a.c, (s) => s.released === 1);
    assert.equal(s.players.length, 2, 'Offline roster persisted');
    report(a.c, 2);
    s = await state(a.c, (s) => s.players.some((p: any) => p.id === a.id && p.reached === 2));
    assert.equal(s.released, 1);
    b = await enter('B', b.token);
    b.c.send({ type: 'leave' });
    await state(a.c, (s) => s.released === 2);
    const late = await enter('Late');
    s = await state(late.c, (s) => s.players.some((p: any) => p.id === late.id));
    assert.equal(s.released, 2, 'Late arrivals cannot close an unlocked checkpoint');
  } finally {
    for (const c of clients) c.ws.close();
    await app.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('browser bridge reads the version 3 ROM checkpoint and writes a run-bound grant', async () => {
  const { RoomBridge } = await import('./src/bridge.ts');
  const heap = new Uint8Array(new SharedArrayBuffer(4096));
  const view = new DataView(heap.buffer);
  // Wire contract from include/web_room.h; the live frame handshake still runs.
  view.setUint32(0, 0x4d524d45, true);
  view.setUint32(4, 0x31424557, true);
  view.setUint32(8, 3, true);
  view.setUint32(12, 312, true);
  view.setUint32(16, 1, true);
  view.setUint8(35, 1);
  view.setUint32(284, 123, true);
  view.setUint32(292, 2, true);
  view.setUint32(296, 1, true);
  const bridge = new RoomBridge({ getHeapU8: () => heap } as import('./src/emulator.ts').Emulator);
  assert.equal(bridge.read(), null);
  await new Promise((resolve) => setTimeout(resolve, 510));
  view.setUint32(16, 2, true);
  assert.equal(bridge.read()?.active, true);
  assert.deepEqual(bridge.progress(), { campaign: 2, run: 123, reached: 1 });
  bridge.checkpoint(true, 1);
  assert.equal(view.getUint32(300, true), 1);
  assert.equal(view.getUint32(304, true), 1);
  assert.equal(view.getUint32(308, true), 123);
  // Grant writes must not corrupt the existing Soulbond receipt.
  assert.equal(view.getUint32(284, true), 123);
  bridge.checkpoint(false, 0);
  assert.equal(view.getUint32(300, true), 0);
});
