import http from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { readFile, stat, writeFile, rename, mkdir } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { resolve, extname, dirname } from 'node:path';
import { randomBytes } from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';
import type { Build, RoomDeath, RoomPlayer, ServerMessage } from './src/protocol.ts';

/** JSON from the network or disk; every field is validated before use. */
// oxlint-disable-next-line no-explicit-any
type Untrusted = any;
interface Player extends RoomPlayer {
  token: string;
  lastSeen: number;
  ws: WebSocket | null;
  progress?: { campaign: number; run: number; reached: number };
}
interface Room {
  code: string;
  players: Map<string, Player>;
  events: RoomDeath[];
  seen: Set<string>;
  deadAreas: Set<number>;
  touched: number;
  checkpointReleased?: number;
  campaign?: number;
}
export interface ServerOptions {
  port?: number;
  host?: string;
  publicRoot?: string;
  legacyRoot?: string;
  stateFile?: string | null;
}
// Codes are read aloud: no look-alike characters.
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';

export async function startServer({
  port = Number(process.env.PORT || 34720),
  host = '127.0.0.1',
  publicRoot = resolve(process.env.PUBLIC_ROOT || resolve(import.meta.dirname, 'dist')),
  legacyRoot = process.env.LEGACY_ROOT,
  stateFile = null,
}: ServerOptions = {}) {
  const build: Build = JSON.parse(await readFile(resolve(publicRoot, 'build.json'), 'utf8'));
  const rooms = new Map<string, Room>(),
    attempts = new Map<string, { count: number; at: number }>();
  let writes = Promise.resolve();
  if (stateFile) {
    try {
      const saved: Untrusted = JSON.parse(await readFile(stateFile, 'utf8'));
      for (const r of saved.rooms || [])
        rooms.set(r.code, {
          ...r,
          players: new Map(
            r.players.map((p: Player) => [p.id, { ...p, ws: null, position: null }]),
          ),
          seen: new Set(r.seen),
          deadAreas: new Set(r.deadAreas || []),
        });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }
  function persist() {
    if (!stateFile) return Promise.resolve();
    const data = JSON.stringify({
      rooms: [...rooms.values()].map((r) => ({
        code: r.code,
        touched: r.touched,
        checkpointReleased: r.checkpointReleased || 0,
        campaign: r.campaign,
        events: r.events,
        seen: [...r.seen],
        deadAreas: [...r.deadAreas],
        players: [...r.players.values()].map(({ id, token, name, lastSeen, progress }) => ({
          id,
          token,
          name,
          lastSeen,
          progress,
        })),
      })),
    });
    const next = writes
      .catch(() => {})
      .then(async () => {
        await mkdir(dirname(stateFile!), { recursive: true });
        await writeFile(stateFile + '.tmp', data, { mode: 0o600 });
        await rename(stateFile + '.tmp', stateFile);
      });
    writes = next;
    return next;
  }

  const headers = {
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Embedder-Policy': 'require-corp',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  };
  const json = (res: ServerResponse, status: number, data: unknown) => {
    res.writeHead(status, {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      ...headers,
    });
    res.end(JSON.stringify(data));
  };
  const sameOrigin = (req: IncomingMessage) =>
    !req.headers.origin || new URL(req.headers.origin).host === req.headers.host;
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://local');
      if (req.method === 'POST' && url.pathname === '/api/rooms') {
        if (!sameOrigin(req)) return json(res, 403, { error: 'Wrong origin' });
        const ip = req.socket.remoteAddress ?? '';
        const a = attempts.get(ip) || { count: 0, at: Date.now() };
        if (Date.now() - a.at > 3600000) {
          a.count = 0;
          a.at = Date.now();
        }
        attempts.set(ip, a);
        if (++a.count > 100 || rooms.size >= 100)
          return json(res, 429, { error: 'Too many rooms. Try again later.' });
        let body = '';
        for await (const part of req) {
          body += part;
          if (body.length > 2048) return json(res, 413, { error: 'Request too large' });
        }
        const data: Untrusted = JSON.parse(body || '{}');
        if (data.build !== build.sha256)
          return json(res, 409, { error: 'Update the game before creating a room.' });
        let code = '';
        while (code.length < 8)
          for (const byte of randomBytes(8))
            if (byte < 240 && code.length < 8) code += CODE_ALPHABET[byte % 30];
        rooms.set(code, {
          code,
          players: new Map(),
          events: [],
          seen: new Set(),
          deadAreas: new Set(),
          touched: Date.now(),
        });
        await persist();
        return json(res, 201, { code });
      }
      if (req.method !== 'GET' && req.method !== 'HEAD')
        return json(res, 405, { error: 'Method not allowed' });
      if (url.pathname === '/api/health')
        return json(res, 200, { ok: true, build: build.sha256, rooms: rooms.size });
      let path = decodeURIComponent(url.pathname);
      if (path === '/') path = '/index.html';
      let file = resolve(publicRoot, '.' + path);
      if (!file.startsWith(publicRoot + '/')) return json(res, 403, { error: 'Forbidden' });
      try {
        if (!(await stat(file)).isFile()) throw Error();
      } catch {
        if (legacyRoot && /^\/[^/]+\.gba$/.test(path)) file = resolve(legacyRoot, '.' + path);
        else return json(res, 404, { error: 'Not found' });
      }
      let info = await stat(file);
      let encoding: string | undefined;
      const acceptsBrotli = String(req.headers['accept-encoding'] || '')
        .split(',')
        .some((part) => {
          const [name, ...params] = part.trim().toLowerCase().split(';');
          const q = params.find((p) => p.trim().startsWith('q='));
          return name === 'br' && (!q || Number(q.trim().slice(2)) > 0);
        });
      const runtime =
        file.startsWith(resolve(publicRoot, 'vendor') + '/') &&
        ['.wasm', '.js', '.mjs'].includes(extname(file));
      const mime =
        (
          {
            '.html': 'text/html',
            '.mjs': 'text/javascript',
            '.js': 'text/javascript',
            '.wasm': 'application/wasm',
            '.json': 'application/json',
            '.webmanifest': 'application/manifest+json',
            '.css': 'text/css',
            '.svg': 'image/svg+xml',
            '.png': 'image/png',
            '.gba': 'application/octet-stream',
            '.txt': 'text/plain',
          } as Record<string, string>
        )[extname(file)] || 'application/octet-stream';
      if (runtime && acceptsBrotli) {
        try {
          const compressed = await stat(file + '.br');
          if (compressed.mtimeMs >= info.mtimeMs) {
            file += '.br';
            info = compressed;
            encoding = 'br';
          }
        } catch {
          /* Original remains available before a compressed build. */
        }
      }
      res.writeHead(200, {
        ...headers,
        'Content-Type': mime,
        'Content-Length': info.size,
        'Cache-Control': runtime ? 'no-cache, no-transform' : 'no-cache',
        ...(runtime ? { Vary: 'Accept-Encoding' } : {}),
        ...(encoding ? { 'Content-Encoding': encoding } : {}),
      });
      if (req.method === 'HEAD') res.end();
      else createReadStream(file).pipe(res);
    } catch {
      if (!res.headersSent) json(res, 400, { error: 'Invalid request' });
      else res.end();
    }
  });
  const wss = new WebSocketServer({ noServer: true, maxPayload: 4096, perMessageDeflate: false });
  server.on('upgrade', (req, socket, head) => {
    try {
      if (new URL(req.url ?? '/', 'http://local').pathname !== '/room' || !sameOrigin(req)) {
        socket.destroy();
        return;
      }
      wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
    } catch {
      socket.destroy();
    }
  });
  const send = (ws: WebSocket | null | undefined, data: ServerMessage) => {
    if (ws?.readyState === WebSocket.OPEN && ws.bufferedAmount < 65536)
      ws.send(JSON.stringify(data));
  };
  const snapshot = (room: Room): ServerMessage => ({
    type: 'peers',
    players: [...room.players.values()]
      .filter((p) => p.ws?.readyState === WebSocket.OPEN)
      .map((p) => ({ id: p.id, name: p.name, position: p.position })),
  });
  const broadcast = (room: Room, data: ServerMessage) => {
    for (const p of room.players.values()) send(p.ws, data);
  };
  function checkpoint(room: Room) {
    const players = [...room.players.values()];
    const reached = players.length ? Math.min(...players.map((p) => p.progress?.reached || 0)) : 0;
    room.checkpointReleased = Math.max(room.checkpointReleased || 0, reached);
    broadcast(room, {
      type: 'checkpoint',
      released: room.checkpointReleased,
      players: players.map((p) => ({
        id: p.id,
        name: p.name,
        reached: p.progress?.reached || 0,
        online: p.ws?.readyState === WebSocket.OPEN,
      })),
    });
  }
  function validPosition(p: Untrusted) {
    return (
      p &&
      Number.isInteger(p.group) &&
      p.group >= 0 &&
      p.group <= 255 &&
      Number.isInteger(p.map) &&
      p.map >= 0 &&
      p.map <= 255 &&
      ['x', 'y'].every((k) => Number.isInteger(p[k]) && p[k] >= -32 && p[k] <= 8192) &&
      [0, 1].includes(p.gender) &&
      [1, 2, 3, 4].includes(p.direction) &&
      Number.isInteger(p.elevation) &&
      p.elevation >= 0 &&
      p.elevation <= 15 &&
      typeof p.active === 'boolean'
    );
  }
  wss.on('connection', (ws) => {
    let room: Room | undefined,
      player: Player | undefined,
      count = 0,
      start = Date.now();
    const timer = setTimeout(() => ws.close(1008, 'Join required'), 10000);
    ws.on('message', async (raw) => {
      try {
        if (Date.now() - start > 1000) {
          count = 0;
          start = Date.now();
        }
        if (++count > 30) return;
        // ws delivers each message as one Buffer (its default binaryType).
        const msg: Untrusted = JSON.parse((raw as Buffer).toString());
        if (!player) {
          if (msg.type !== 'join' || msg.build !== build.sha256)
            throw Error('Use the latest game build.');
          room = rooms.get(String(msg.code).toUpperCase());
          if (!room)
            throw Error(
              'Room not found. Check the code, or ask your friend for a fresh invite link.',
            );
          // Names are shown to other players: strip control characters and markup.
          const name =
            String(msg.name || 'Trainer')
              // oxlint-disable-next-line no-control-regex
              .replace(/[\x00-\x1f<>]/g, '')
              .trim()
              .slice(0, 18) || 'Trainer';
          player = [...room.players.values()].find((p) => p.token === msg.token);
          if (!player) {
            if (room.players.size >= 4) throw Error('This room has four players.');
            const joined: Player = {
              id: randomBytes(8).toString('hex'),
              token: randomBytes(24).toString('hex'),
              name,
              position: null,
              lastSeen: Date.now(),
              ws: null,
            };
            player = joined;
            room.players.set(joined.id, joined);
          }
          if (player.ws && player.ws !== ws) player.ws.close(4001, 'Session resumed elsewhere');
          player.ws = ws;
          player.name = name;
          player.position = null;
          player.lastSeen = Date.now();
          room.touched = Date.now();
          clearTimeout(timer);
          await persist();
          send(ws, {
            type: 'welcome',
            id: player.id,
            token: player.token,
            code: room.code,
            events: room.events,
            deadAreas: [...room.deadAreas],
          });
          broadcast(room, snapshot(room));
          checkpoint(room);
          return;
        }
        room!.touched = Date.now();
        player.lastSeen = Date.now();
        if (msg.type === 'position') {
          if (!validPosition(msg.position)) throw Error('Invalid position');
          player.position = msg.position;
          broadcast(room!, snapshot(room!));
        } else if (msg.type === 'progress') {
          const progress = msg.progress;
          if (
            !progress ||
            !Number.isInteger(progress.campaign) ||
            progress.campaign < 1 ||
            progress.campaign > 65535 ||
            !Number.isInteger(progress.run) ||
            progress.run < 0 ||
            progress.run > 0xffffffff ||
            !Number.isInteger(progress.reached) ||
            progress.reached < 0 ||
            progress.reached > 255
          )
            throw Error('Invalid story progress');
          if (room!.campaign && room!.campaign !== progress.campaign)
            throw Error('Different story; create a new room.');
          if (player.progress && player.progress.run !== progress.run)
            throw Error('New run; create a new room.');
          room!.campaign = progress.campaign;
          player.progress = progress;
          checkpoint(room!);
          await persist();
        } else if (msg.type === 'leave') {
          room!.players.delete(player.id);
          player.ws = null;
          checkpoint(room!);
          broadcast(room!, snapshot(room!));
          await persist();
          ws.close(1000, 'Left room');
        } else if (msg.type === 'death') {
          const e = msg.event;
          if (
            !e ||
            typeof e.key !== 'string' ||
            e.key.length > 100 ||
            !Number.isInteger(e.area) ||
            e.area < 0 ||
            e.area > 255 ||
            !Number.isInteger(e.species) ||
            e.species < 1 ||
            e.species > 440
          )
            throw Error('Invalid event');
          const key = player.id + ':' + e.key;
          if (!room!.seen.has(key)) {
            room!.seen.add(key);
            room!.deadAreas.add(e.area);
            const event: RoomDeath = {
              key,
              playerId: player.id,
              name: player.name,
              area: e.area,
              species: e.species,
              time: Date.now(),
            };
            room!.events.push(event);
            if (room!.events.length > 100) {
              const old = room!.events.shift()!;
              room!.seen.delete(old.key);
            }
            await persist();
            broadcast(room!, { type: 'soulbond', deadAreas: [...room!.deadAreas] });
            broadcast(room!, { type: 'death', event });
          }
          await writes;
          send(ws, { type: 'ack', key: e.key });
        } else if (msg.type !== 'ping') throw Error('Unknown message');
      } catch (e) {
        send(ws, { type: 'error', message: (e as Error).message });
        ws.close(1008, 'Invalid request');
      }
    });
    ws.on('close', () => {
      clearTimeout(timer);
      if (player?.ws === ws) {
        player.ws = null;
        player.position = null;
        player.lastSeen = Date.now();
        broadcast(room!, snapshot(room!));
        checkpoint(room!);
      }
    });
    ws.on('error', () => {});
  });
  const sweep = setInterval(() => {
    for (const [code, room] of rooms) {
      for (const p of room.players.values())
        if (p.ws && Date.now() - p.lastSeen > 15000) p.ws.terminate();
      if (
        ![...room.players.values()].some((p) => p.ws) &&
        room.deadAreas.size === 0 &&
        !room.campaign &&
        Date.now() - room.touched > 1800000
      )
        rooms.delete(code);
    }
  }, 5000);
  sweep.unref();
  await new Promise<void>((resolve) => server.listen(port, host, resolve));
  return {
    server,
    wss,
    rooms,
    port: (server.address() as AddressInfo).port,
    close: async () => {
      clearInterval(sweep);
      await writes;
      for (const ws of wss.clients) ws.terminate();
      await new Promise<void>((r) => wss.close(() => r()));
      await writes;
      await new Promise<void>((r) => server.close(() => r()));
    },
  };
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const app = await startServer({
    stateFile: process.env.SOULBOND_STATE || resolve('web/.room-state.json'),
  });
  console.log(`Emerald Together listening on ${app.port}`);
}
