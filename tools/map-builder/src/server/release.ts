import { join } from 'node:path'
import { run } from '../operations/command'

interface EditorRelease {
  apply(): Promise<boolean>
}

const restartDelay = 500

class UnsupervisedRelease implements EditorRelease {
  async apply() {
    return false
  }
}

class SupervisedRelease implements EditorRelease {
  constructor(private readonly options: { packageDirectory: string; restart: () => void }) {}

  async apply() {
    const { packageDirectory, restart } = this.options
    await run([process.execPath, 'install', '--frozen-lockfile'], packageDirectory)
    await run([join(packageDirectory, 'node_modules/.bin/vp'), 'build'], packageDirectory)
    setTimeout(restart, restartDelay)
    return true
  }
}

export { SupervisedRelease, UnsupervisedRelease, type EditorRelease }
