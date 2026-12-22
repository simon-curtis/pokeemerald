// Shapes shared by the browser, the emulator bridge and the room server.

/** An avatar's place on the map, as the ROM's multiplayer mailbox reports it. */
export interface Position {
  group: number;
  map: number;
  x: number;
  y: number;
  gender: number;
  direction: number;
  elevation: number;
  active: boolean;
  moving: boolean;
}

/** A Pokémon death the local game reported; `key` is unique per run. */
export interface LocalDeath {
  key: string;
  species: number;
  area: number;
}

/** A death as the room records and rebroadcasts it. */
export interface RoomDeath extends LocalDeath {
  playerId: string;
  name: string;
  time: number;
}

export interface RoomPlayer {
  id: string;
  name: string;
  position: Position | null;
}

export interface Build {
  sha256: string;
  /** ISO time the ROM file was built; absent in builds made before this was recorded. */
  romBuiltAt?: string;
  protocol: number;
  areas: string[];
}

export interface Welcome {
  type: 'welcome';
  id: string;
  token: string;
  code: string;
  events: RoomDeath[];
  deadAreas: number[];
}

export type ServerMessage =
  | Welcome
  | CheckpointState
  | { type: 'peers'; players: RoomPlayer[] }
  | { type: 'death'; event: RoomDeath }
  | { type: 'soulbond'; deadAreas: number[] }
  | { type: 'ack'; key: string }
  | { type: 'error'; message: string };

export type ClientMessage =
  | { type: 'join'; code: string; name: string; build: string; token: string | null }
  | { type: 'position'; position: Position }
  | { type: 'death'; event: LocalDeath }
  | { type: 'progress'; progress: CheckpointProgress }
  | { type: 'leave' }
  | { type: 'ping' };

export interface CheckpointProgress {
  campaign: number;
  run: number;
  reached: number;
}
export interface CheckpointState {
  type: 'checkpoint';
  released: number;
  players: { id: string; name: string; reached: number; online: boolean }[];
}
