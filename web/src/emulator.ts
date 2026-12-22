export type StartupPhase = 'download' | 'compile' | 'runtime';
export interface DownloadProgress {
  received: number;
  total: number;
}

/** Download progress arrives with 'download'; the other phases carry none. */
export type StartupReporter = (phase: StartupPhase, progress?: DownloadProgress) => void;

/** The emulator module plus what our patched loader adds (see vite.config.ts). */
export type Emulator = import('@thenick775/mgba-wasm').mGBAEmulator & { getHeapU8(): Uint8Array };

export type CreateEmulator = (options: {
  canvas: HTMLCanvasElement;
  onStartupPhase?: StartupReporter;
}) => Promise<Emulator>;
