import { availableParallelism } from 'node:os'

type BuildTarget = 'build' | 'run'
type BuildStatus = 'idle' | 'running' | 'succeeded' | 'failed' | 'stopped'

interface BuildState {
  readonly status: BuildStatus
  readonly target: BuildTarget
  readonly lines: readonly string[]
}

interface BuildSettings {
  readonly root: string
  readonly emulator: readonly string[]
  readonly rom: string
}

type BuildListener = (state: BuildState, line?: string) => void

class BuildBusyError extends Error {
  constructor() {
    super('A build is already running')
  }
}

const keptLines = 2000

class BuildRunner {
  private current: BuildState = { status: 'idle', target: 'build', lines: [] }
  private abort = new AbortController()
  private readonly listeners = new Set<BuildListener>()

  constructor(private readonly settings: BuildSettings) {}

  get state() {
    return this.current
  }

  subscribe(listener: BuildListener) {
    this.listeners.add(listener)
    return () => void this.listeners.delete(listener)
  }

  start(target: BuildTarget) {
    if (this.current.status === 'running') throw new BuildBusyError()
    this.abort = new AbortController()
    this.publish({ status: 'running', target, lines: [] })
    void this.run(target, this.abort.signal)
    return this.current
  }

  stop() {
    this.abort.abort()
    return this.current
  }

  async finished() {
    if (this.current.status !== 'running') return this.current
    return new Promise<BuildState>((resolve) => {
      const unsubscribe = this.subscribe((state) => {
        if (state.status === 'running') return
        unsubscribe()
        resolve(state)
      })
    })
  }

  private async run(target: BuildTarget, signal: AbortSignal) {
    const built = await this.execute(['make', `-j${availableParallelism()}`], signal)
    const launched = built && target === 'run' ? await this.execute([...this.settings.emulator, this.settings.rom], signal) : built
    this.publish({ ...this.current, status: signal.aborted ? 'stopped' : launched ? 'succeeded' : 'failed' })
  }

  private async execute(command: string[], signal: AbortSignal) {
    this.append(`$ ${command.join(' ')}`)
    try {
      const child = Bun.spawn(command, { cwd: this.settings.root, stdout: 'pipe', stderr: 'pipe', stdin: 'ignore', signal })
      await Promise.all([this.pump(child.stdout), this.pump(child.stderr)])
      return (await child.exited) === 0
    } catch (error) {
      this.append(error instanceof Error ? error.message : String(error))
      return false
    }
  }

  private async pump(stream: ReadableStream<Uint8Array>) {
    const decoder = new TextDecoder()
    let pending = ''
    const reader = stream.getReader()
    for (let read = await reader.read(); !read.done; read = await reader.read()) {
      const lines = (pending + decoder.decode(read.value, { stream: true })).split('\n')
      pending = lines.pop() ?? ''
      lines.forEach((line) => this.append(line))
    }
    if (pending !== '') this.append(pending)
  }

  private append(line: string) {
    this.current = { ...this.current, lines: [...this.current.lines, line].slice(-keptLines) }
    this.listeners.forEach((listener) => listener(this.current, line))
  }

  private publish(state: BuildState) {
    this.current = state
    this.listeners.forEach((listener) => listener(state))
  }
}

export { BuildBusyError, BuildRunner, type BuildSettings, type BuildState, type BuildStatus, type BuildTarget }
