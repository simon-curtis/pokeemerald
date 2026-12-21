import { AsyncLocalStorage } from 'node:async_hooks'
import { watch, type FSWatcher } from 'node:fs'
import { join } from 'node:path'
import type { ProjectFiles } from '../project/files'

interface FileChange {
  readonly path: string
  readonly source?: string
  readonly live?: string
}

interface Attribution {
  readonly source: string
  readonly live?: string
}

type ChangeListener = (change: FileChange) => void

const watchedDirectories = ['data', 'include/constants', 'src/data', 'asm/macros']
const watchedExtensions = ['.json', '.bin', '.inc', '.pal', '.png', '.h', '.s']
const settleDelay = 120
const ownWriteWindow = 2000

class AttributedFiles implements ProjectFiles {
  private readonly written = new Map<string, { by: Attribution; at: number }>()
  private readonly attribution = new AsyncLocalStorage<Attribution>()

  constructor(private readonly inner: ProjectFiles) {}

  attributed<Result>(by: Attribution, work: () => Promise<Result>) {
    return this.attribution.run(by, work)
  }

  writer(path: string) {
    const record = this.written.get(path)
    return record && Date.now() - record.at < ownWriteWindow ? record.by : undefined
  }

  private noted(path: string) {
    this.written.set(path, { by: this.attribution.getStore() ?? { source: 'server' }, at: Date.now() })
  }

  readText = (path: string) => this.inner.readText(path)
  readBytes = (path: string) => this.inner.readBytes(path)
  exists = (path: string) => this.inner.exists(path)
  list = (directory: string) => this.inner.list(directory)
  walk = (directory: string) => this.inner.walk(directory)

  writeText(path: string, text: string) {
    this.noted(path)
    return this.inner.writeText(path, text)
  }

  writeBytes(path: string, bytes: Uint8Array) {
    this.noted(path)
    return this.inner.writeBytes(path, bytes)
  }

  remove(path: string) {
    this.noted(path)
    return this.inner.remove(path)
  }
}

class ProjectWatcher {
  private readonly watchers: FSWatcher[] = []
  private readonly settling = new Map<string, Timer>()
  private readonly listeners = new Set<ChangeListener>()

  constructor(
    private readonly root: string,
    private readonly files: AttributedFiles,
  ) {}

  start() {
    for (const directory of watchedDirectories) {
      const watcher = watch(join(this.root, directory), { recursive: true }, (_, name) => {
        if (name) this.noticed(`${directory}/${name.replaceAll('\\', '/')}`)
      })
      this.watchers.push(watcher)
    }
  }

  stop() {
    this.watchers.forEach((watcher) => watcher.close())
    this.settling.forEach((timer) => clearTimeout(timer))
  }

  subscribe(listener: ChangeListener) {
    this.listeners.add(listener)
    return () => void this.listeners.delete(listener)
  }

  private noticed(path: string) {
    if (path.endsWith('.tmp') || !watchedExtensions.some((extension) => path.endsWith(extension))) return
    clearTimeout(this.settling.get(path))
    this.settling.set(
      path,
      setTimeout(() => {
        this.settling.delete(path)
        const change = { path, ...this.files.writer(path) }
        this.listeners.forEach((listener) => listener(change))
      }, settleDelay),
    )
  }
}

export { AttributedFiles, ProjectWatcher, type FileChange }
