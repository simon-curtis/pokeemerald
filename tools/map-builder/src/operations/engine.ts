import { run } from './command'

interface EngineStatus {
  readonly tracked: boolean
  readonly upstream: string
  readonly behind: number
  readonly ahead: number
  readonly incoming: readonly string[]
}

interface EngineUpdate {
  readonly commit: string
  readonly applied: number
  readonly editorChanged: boolean
}

const editorDirectory = 'tools/map-builder'
const untracked: EngineStatus = { tracked: false, upstream: '', behind: 0, ahead: 0, incoming: [] }

class EngineUpdateError extends Error {}

class EngineUpdates {
  constructor(private readonly root: string) {}

  async status(): Promise<EngineStatus> {
    const upstream = await this.upstream()
    if (upstream === undefined) return untracked
    await this.git('fetch', '--quiet', upstream.remote)
    const [ahead, behind] = (await this.git('rev-list', '--left-right', '--count', `HEAD...${upstream.ref}`)).trim().split(/\s+/).map(Number)
    const incoming = (await this.git('log', '--format=%s', `HEAD..${upstream.ref}`)).split('\n').filter(Boolean)
    return { tracked: true, upstream: upstream.ref, behind, ahead, incoming }
  }

  async update(): Promise<EngineUpdate> {
    const status = await this.status()
    if (!status.tracked) throw new EngineUpdateError('This project does not follow an engine branch')
    if (status.behind === 0) throw new EngineUpdateError('This project already has the newest engine')
    if (status.ahead > 0) throw new EngineUpdateError(`This project has ${status.ahead} commits the engine does not, so it cannot fast-forward`)
    const before = (await this.git('rev-parse', 'HEAD')).trim()
    await this.git('merge', '--ff-only', '--quiet', status.upstream).catch((error: Error) => {
      throw new EngineUpdateError(`The engine update touches files with unsaved changes: ${error.message}`)
    })
    const changed = await this.git('diff', '--name-only', before, 'HEAD', '--', editorDirectory)
    return { commit: (await this.git('rev-parse', 'HEAD')).trim(), applied: status.behind, editorChanged: changed.trim() !== '' }
  }

  private async upstream() {
    const ref = await this.git('rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{upstream}').then(
      (output) => output.trim(),
      () => undefined,
    )
    if (ref === undefined) return undefined
    const branch = (await this.git('rev-parse', '--abbrev-ref', 'HEAD')).trim()
    return { ref, remote: (await this.git('config', `branch.${branch}.remote`)).trim() }
  }

  private git(...command: readonly string[]) {
    return run(['git', ...command], this.root)
  }
}

export { EngineUpdateError, EngineUpdates, type EngineStatus, type EngineUpdate }
