import type { Subprocess } from 'bun'
import { readFile, rm } from 'node:fs/promises'
import { announcementPath, type Announcement } from '../server/announcement'

interface ProjectServersOptions {
  readonly entry: string
  readonly dev: boolean
  readonly firstPort: number
  readonly startTimeout?: number
}

class ProjectServerError extends Error {}

const pollInterval = 150

async function announced(root: string) {
  return readFile(announcementPath(root), 'utf8').then(
    (text) => JSON.parse(text) as Announcement,
    () => undefined,
  )
}

async function serving(url: string) {
  return fetch(url, { signal: AbortSignal.timeout(1000) }).then(
    (response) => response.ok,
    () => false,
  )
}

class ProjectServers {
  private readonly started = new Map<string, Subprocess>()
  private readonly opening = new Map<string, Promise<string>>()

  constructor(private readonly options: ProjectServersOptions) {}

  open(root: string): Promise<string> {
    const pending = this.opening.get(root) ?? this.start(root).finally(() => this.opening.delete(root))
    this.opening.set(root, pending)
    return pending
  }

  stop() {
    for (const child of this.started.values()) child.kill()
    this.started.clear()
  }

  private async start(root: string) {
    const running = await announced(root)
    if (running && (await serving(running.ui))) return running.ui
    await rm(announcementPath(root), { force: true })
    const { entry, dev, firstPort, startTimeout = 30_000 } = this.options
    const child = Bun.spawn(['bun', entry, '--root', root, '--port', String(firstPort), ...(dev ? ['--dev'] : [])], {
      stdin: 'ignore',
      stdout: 'inherit',
      stderr: 'inherit',
    })
    this.started.set(root, child)
    const deadline = Date.now() + startTimeout
    while (Date.now() < deadline) {
      if (child.exitCode !== null) throw new ProjectServerError(`The editor for ${root} stopped with exit code ${child.exitCode}`)
      const ready = await announced(root)
      if (ready && (await serving(ready.ui))) return ready.ui
      await Bun.sleep(pollInterval)
    }
    child.kill()
    throw new ProjectServerError(`The editor for ${root} did not start within ${startTimeout / 1000} seconds`)
  }
}

export { ProjectServerError, ProjectServers, type ProjectServersOptions }
