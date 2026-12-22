import type {
  ClientMessage,
  CheckpointState,
  CheckpointProgress,
  LocalDeath,
  Position,
  RoomDeath,
  RoomPlayer,
  ServerMessage,
  Welcome,
} from './protocol.ts';

export interface RoomEvents {
  onCheckpoint?: (state: CheckpointState) => void;
  onStatus?: (text: string) => void;
  onPeers?: (players: RoomPlayer[]) => void;
  onDeath?: (event: RoomDeath) => void;
  onJoined?: (welcome: Welcome) => void;
  onError?: (message: string) => void;
  onSoulbond?: (areas: number[]) => void;
}

export class RoomClient {
  checkpointReleased = 0;
  onCheckpoint: (state: CheckpointState) => void;
  lastProgress = '';
  build: string;
  onStatus: (text: string) => void;
  onPeers: (players: RoomPlayer[]) => void;
  onDeath: (event: RoomDeath) => void;
  onJoined: (welcome: Welcome) => void;
  onError: (message: string) => void;
  onSoulbond: (areas: number[]) => void;
  ws: WebSocket | null;
  peers: RoomPlayer[];
  id: string | null;
  active: boolean;
  pending: Map<string, LocalDeath>;
  seen: Set<string>;
  generation: number;
  code = '';
  name = '';
  retry?: ReturnType<typeof setTimeout>;
  constructor(
    build: string,
    {
      onCheckpoint = () => {},
      onStatus = () => {},
      onPeers = () => {},
      onDeath = () => {},
      onJoined = () => {},
      onError = () => {},
      onSoulbond = () => {},
    }: RoomEvents = {},
  ) {
    this.onCheckpoint = onCheckpoint;
    this.build = build;
    this.onStatus = onStatus;
    this.onPeers = onPeers;
    this.onDeath = onDeath;
    this.onJoined = onJoined;
    this.onError = onError;
    this.onSoulbond = onSoulbond;
    this.ws = null;
    this.peers = [];
    this.id = null;
    this.active = false;
    this.pending = new Map();
    this.seen = new Set();
    this.generation = 0;
  }
  async create(): Promise<string> {
    const r = await fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ build: this.build }),
    });
    const d = await r.json();
    if (!r.ok) throw Error(d.error);
    return d.code;
  }
  join(code: string, name: string) {
    this.leave();
    this.code = code.trim().toUpperCase();
    try {
      for (const e of JSON.parse(localStorage.getItem('room-pending:' + this.code) || '[]'))
        if (e && typeof e.key === 'string') this.pending.set(e.key, e);
    } catch {}
    this.name = name.trim() || 'Trainer';
    this.active = true;
    this.connect();
  }
  connect() {
    if (!this.active || document.hidden) return;
    const generation = ++this.generation;
    this.onStatus('Connecting…');
    const ws = (this.ws = new WebSocket(
      `${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}/room`,
    ));
    ws.onopen = () =>
      ws.send(
        JSON.stringify({
          type: 'join',
          code: this.code,
          name: this.name,
          build: this.build,
          token: localStorage.getItem('room-token:' + this.code),
        }),
      );
    ws.onmessage = ({ data }) => {
      if (generation !== this.generation) return;
      const msg = JSON.parse(data) as ServerMessage;
      if (msg.type === 'welcome') {
        this.id = msg.id;
        localStorage.setItem('room-token:' + this.code, msg.token);
        this.onStatus(`Room ${msg.code}`);
        this.lastProgress = '';
        this.onJoined(msg);
        this.onSoulbond(msg.deadAreas || []);
        for (const e of msg.events) this.event(e);
        for (const e of this.pending.values()) this.send({ type: 'death', event: e });
      } else if (msg.type === 'checkpoint') {
        this.checkpointReleased = msg.released;
        this.onCheckpoint(msg);
      } else if (msg.type === 'peers') {
        this.peers = msg.players.filter((p) => p.id !== this.id);
        this.onPeers(msg.players);
      } else if (msg.type === 'death') this.event(msg.event);
      else if (msg.type === 'soulbond') this.onSoulbond(msg.deadAreas);
      else if (msg.type === 'ack') {
        this.pending.delete(msg.key);
        this.persistPending();
      } else if (msg.type === 'error') {
        this.onStatus(msg.message);
        this.active = false;
        this.onError(msg.message);
      }
    };
    ws.onclose = (e) => {
      if (generation !== this.generation) return;
      this.id = null;
      this.peers = [];
      this.onPeers([]);
      if (e.code === 4001) {
        this.active = false;
        this.onStatus('This room session is open in another tab.');
        this.onError('This room session is open in another tab.');
        return;
      }
      if (this.active) {
        this.onStatus(document.hidden ? 'Paused in background' : 'Reconnecting…');
        clearTimeout(this.retry);
        this.retry = setTimeout(() => this.connect(), 2000);
      }
    };
    ws.onerror = () => {};
  }
  event(e: RoomDeath) {
    if (this.seen.has(e.key)) return;
    this.seen.add(e.key);
    if (this.seen.size > 200) this.seen.delete(this.seen.values().next().value!);
    this.onDeath(e);
  }
  send(msg: ClientMessage) {
    if (this.id && this.ws?.readyState === WebSocket.OPEN && this.ws.bufferedAmount < 32768)
      this.ws.send(JSON.stringify(msg));
  }
  progress(progress: CheckpointProgress) {
    const key = JSON.stringify(progress);
    if (!this.id || key === this.lastProgress) return;
    this.send({ type: 'progress', progress });
    this.lastProgress = key;
  }
  position(position: Position) {
    this.send({ type: 'position', position });
  }
  death(event: LocalDeath) {
    if (!this.active) return;
    this.pending.set(event.key, event);
    this.persistPending();
    this.send({ type: 'death', event });
  }
  persistPending() {
    if (this.code)
      try {
        localStorage.setItem(
          'room-pending:' + this.code,
          JSON.stringify([...this.pending.values()]),
        );
      } catch {}
  }
  visibility() {
    if (document.hidden) {
      this.ws?.close(1000, 'Backgrounded');
      this.peers = [];
      this.onPeers([]);
    } else if (this.active && this.ws?.readyState !== WebSocket.OPEN) {
      clearTimeout(this.retry);
      this.connect();
    }
  }
  leave() {
    this.send({ type: 'leave' });
    this.checkpointReleased = 0;
    this.lastProgress = '';
    this.active = false;
    this.generation++;
    clearTimeout(this.retry);
    this.ws?.close(1000, 'Left room');
    this.ws = null;
    this.id = null;
    this.peers = [];
    this.pending.clear();
    this.onPeers([]);
  }
}
