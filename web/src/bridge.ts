import type { Emulator } from './emulator.ts';
import type { LocalDeath, Position } from './protocol.ts';

const MAGIC = [0x4d524d45, 0x31424557];
const SIZE = 312;
export class RoomBridge {
  engine: Emulator;
  onDeath: (event: LocalDeath) => void;
  onLinkedDeath: (result: { count: number; area: number }) => void;
  onRunChange: () => void;
  runId: number | null;
  runReady: boolean;
  linkedAreas: Set<number>;
  unboundAreas: Set<number>;
  soulSequence: number;
  lastSoulSent: string | null;
  linkedCount: number;
  offset: number;
  candidates: Map<number, number>;
  nextScan: number;
  lastFrame: number;
  epoch: string;
  deathCount: number;
  sequence: number;
  heartbeat: number;
  constructor(
    engine: Emulator,
    onDeath: RoomBridge['onDeath'] = () => {},
    onLinkedDeath: RoomBridge['onLinkedDeath'] = () => {},
    onRunChange = () => {},
  ) {
    this.engine = engine;
    this.onDeath = onDeath;
    this.onLinkedDeath = onLinkedDeath;
    this.onRunChange = onRunChange;
    this.runId = null;
    this.runReady = false;
    this.linkedAreas = new Set();
    this.unboundAreas = new Set();
    this.soulSequence = 0;
    this.lastSoulSent = null;
    this.linkedCount = 0;
    this.offset = -1;
    this.candidates = new Map();
    this.nextScan = 0;
    this.lastFrame = 0;
    this.epoch = crypto.randomUUID();
    this.deathCount = 0;
    this.sequence = 0;
    this.heartbeat = 0;
  }
  heap() {
    return this.engine.getHeapU8();
  }
  find() {
    const heap = this.heap(),
      words = new Uint32Array(heap.buffer);
    const now = performance.now();
    if (
      this.offset >= 0 &&
      words[this.offset / 4] === MAGIC[0] &&
      words[this.offset / 4 + 1] === MAGIC[1]
    )
      return true;
    this.offset = -1;
    if (now < this.nextScan) return false;
    this.nextScan = now + 500;
    for (let i = 0; i < words.length - Math.ceil(SIZE / 4); i++)
      if (
        words[i] === MAGIC[0] &&
        words[i + 1] === MAGIC[1] &&
        words[i + 2] === 3 &&
        words[i + 3] === SIZE
      ) {
        const frame = words[i + 4],
          previous = this.candidates.get(i);
        if (previous !== undefined && frame > previous && frame - previous < 600) {
          this.offset = i * 4;
          this.lastFrame = frame;
          return true;
        }
        this.candidates.set(i, frame);
      }
    return false;
  }
  position(view: DataView, at: number): Position {
    return {
      group: view.getUint16(at, true),
      map: view.getUint16(at + 2, true),
      x: view.getInt16(at + 4, true),
      y: view.getInt16(at + 6, true),
      gender: view.getUint8(at + 8) & 1,
      direction: view.getUint8(at + 9) || 1,
      elevation: view.getUint8(at + 10) & 15,
      active: !!view.getUint8(at + 11),
      moving: !!view.getUint8(at + 12),
    };
  }
  read(): Position | null {
    if (!this.find()) return null;
    const heap = this.heap(),
      v = new DataView(heap.buffer),
      at = this.offset;
    const frame = v.getUint32(at + 16, true);
    if (frame < this.lastFrame) {
      this.epoch = crypto.randomUUID();
      this.deathCount = 0;
      this.runReady = false;
      this.lastSoulSent = null;
      this.linkedCount = 0;
    }
    this.lastFrame = frame;
    const seq = v.getUint32(at + 20, true);
    if (seq & 1) return null;
    const pos = this.position(v, at + 24);
    if (v.getUint32(at + 20, true) !== seq) return null;
    if (pos.active) this.bindRun(v.getUint32(at + 284, true));
    const linkedCount = v.getUint32(at + 280, true);
    if (linkedCount < this.linkedCount) this.linkedCount = 0;
    if (linkedCount > this.linkedCount) {
      this.onLinkedDeath({
        count: linkedCount - this.linkedCount,
        area: v.getUint32(at + 288, true),
      });
      this.linkedCount = linkedCount;
    }
    const count = v.getUint32(at + 40, true);
    if (count < this.deathCount) {
      this.epoch = crypto.randomUUID();
      this.deathCount = 0;
    }
    for (let n = Math.max(this.deathCount + 1, count - 7); n <= count; n++) {
      const e = at + 44 + ((n - 1) % 8) * 16;
      if (v.getUint32(e, true) !== n) continue;
      const event = {
        key: `${this.epoch}:${n}`,
        species: v.getUint16(e + 8, true),
        area: v.getUint16(e + 10, true),
      };
      if (v.getUint32(e, true) === n) {
        this.onDeath(event);
        this.deathCount = n;
      }
    }
    return pos;
  }
  bindRun(id: number) {
    if (this.runId !== id) {
      if (this.runId !== null) {
        this.unboundAreas.clear();
        this.onRunChange();
      }
      this.runId = id;
      this.linkedAreas = new Set();
      this.lastSoulSent = null;
      try {
        const saved = JSON.parse(localStorage.getItem('soulbond-areas:' + id) || '[]');
        for (const area of saved)
          if (Number.isInteger(area) && area >= 0 && area < 256) this.linkedAreas.add(area);
      } catch {}
    }
    this.runReady = true;
    if (this.unboundAreas.size) {
      for (const area of this.unboundAreas) this.linkedAreas.add(area);
      this.unboundAreas.clear();
      this.persistLinks();
    }
  }
  linkAreas(areas: Iterable<number>) {
    const target = this.runReady ? this.linkedAreas : this.unboundAreas;
    for (const area of areas)
      if (Number.isInteger(area) && area >= 0 && area < 256) target.add(area);
    if (this.runReady) this.persistLinks();
  }
  persistLinks() {
    try {
      localStorage.setItem('soulbond-areas:' + this.runId, JSON.stringify([...this.linkedAreas]));
    } catch {}
  }
  writeSoulbond() {
    if (!this.runReady || this.offset < 0) return;
    const areas = [...this.linkedAreas].sort((a, b) => a - b),
      key = this.runId + ':' + areas.join(',');
    if (key === this.lastSoulSent) return;
    const heap = this.heap(),
      v = new DataView(heap.buffer),
      at = this.offset,
      words = new Uint32Array(heap.buffer);
    const sequence = (this.soulSequence += 2) >>> 0;
    Atomics.store(words, (at + 236) / 4, sequence - 1);
    v.setUint32(at + 240, this.runId!, true);
    heap.fill(0, at + 244, at + 276);
    for (const area of areas) heap[at + 244 + (area >> 3)] |= 1 << (area & 7);
    Atomics.store(words, (at + 236) / 4, sequence);
    this.lastSoulSent = key;
  }
  get soulPending() {
    if (this.unboundAreas.size) return true;
    return (
      this.linkedAreas.size > 0 &&
      this.offset >= 0 &&
      new DataView(this.heap().buffer).getUint32(this.offset + 276, true) !== this.soulSequence
    );
  }
  progress() {
    if (!this.runReady || this.offset < 0) return null;
    const v = new DataView(this.heap().buffer),
      at = this.offset;
    const seq = v.getUint32(at + 20, true);
    if (seq & 1) return null;
    const progress = {
      campaign: v.getUint32(at + 292, true),
      run: v.getUint32(at + 284, true),
      reached: v.getUint32(at + 296, true),
    };
    return seq === v.getUint32(at + 20, true) && progress.campaign ? progress : null;
  }
  checkpoint(active: boolean, released: number) {
    if (this.offset < 0) return;
    const v = new DataView(this.heap().buffer),
      at = this.offset;
    // Clear a stale run grant before publishing room membership.
    v.setUint32(at + 304, 0, true);
    v.setUint32(at + 308, this.runId ?? 0, true);
    v.setUint32(at + 304, released, true);
    v.setUint32(at + 300, active ? 1 : 0, true);
  }
  write(peers: Position[], enabled = true) {
    if (!this.find()) return;
    const heap = this.heap(),
      v = new DataView(heap.buffer),
      at = this.offset;
    const seq = (this.sequence += 2) >>> 0;
    v.setUint32(at + 172, seq - 1, true);
    v.setUint32(at + 176, ++this.heartbeat, true);
    v.setUint32(at + 180, enabled ? 1 : 0, true);
    heap.fill(0, at + 184, at + 232);
    peers.slice(0, 3).forEach((p, i) => {
      const a = at + 184 + i * 16;
      v.setUint16(a, p.group, true);
      v.setUint16(a + 2, p.map, true);
      v.setInt16(a + 4, p.x, true);
      v.setInt16(a + 6, p.y, true);
      v.setUint8(a + 8, p.gender);
      v.setUint8(a + 9, p.direction);
      v.setUint8(a + 10, p.elevation);
      v.setUint8(a + 11, p.active ? 1 : 0);
      v.setUint8(a + 12, p.moving ? 1 : 0);
    });
    v.setUint32(at + 172, seq, true);
    this.writeSoulbond();
  }
}
