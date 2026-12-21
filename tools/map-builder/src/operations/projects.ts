import { lstat, mkdir, symlink } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { z } from 'zod'
import { BlankProject, blankProjectSchema, type BlankProjectReport } from '../project/blank/blank'
import { DiskFiles } from '../project/files'

const branchPrefix = 'game/'
const sharedDirectories = ['tools/map-builder/node_modules', 'tools/agbcc']

const gameProjectSchema = blankProjectSchema.extend({ name: z.string().regex(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/) })

type GameProjectRequest = z.input<typeof gameProjectSchema>

interface GameProject {
  readonly name: string
  readonly branch: string
  readonly path: string
}

interface GameProjectList {
  readonly source: string
  readonly projects: readonly (GameProject & { readonly current: boolean })[]
}

interface CreatedGameProject extends GameProject {
  readonly commit: string
  readonly report: BlankProjectReport
}

class GameProjectError extends Error {}

class CommandError extends Error {
  constructor(command: readonly string[], output: string) {
    super(`${command.join(' ')} failed: ${output.trim()}`)
  }
}

async function run(command: readonly string[], cwd: string) {
  const child = Bun.spawn([...command], { cwd, stdout: 'pipe', stderr: 'pipe', stdin: 'ignore' })
  const [stdout, stderr, code] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited])
  if (code !== 0) throw new CommandError(command, stderr || stdout)
  return stdout
}

async function present(path: string) {
  return lstat(path).then(
    () => true,
    () => false,
  )
}

class GameProjects {
  private readonly root: string

  constructor(root: string) {
    this.root = resolve(root)
  }

  async list(): Promise<GameProjectList> {
    const [listing, source] = await Promise.all([run(['git', 'worktree', 'list', '--porcelain'], this.root), this.mainCheckout()])
    const projects = listing
      .split('\n\n')
      .map((entry) => ({ path: /^worktree (.+)$/m.exec(entry)?.[1], branch: /^branch refs\/heads\/(.+)$/m.exec(entry)?.[1] }))
      .flatMap(({ path, branch }) =>
        path !== undefined && branch?.startsWith(branchPrefix) ? [{ name: branch.slice(branchPrefix.length), branch, path, current: path === this.root }] : [],
      )
    return { source, projects }
  }

  async find(name: string): Promise<GameProject> {
    const project = (await this.list()).projects.find((entry) => entry.name === name)
    if (!project) throw new GameProjectError(`No project named ${name}`)
    return project
  }

  async create(input: GameProjectRequest): Promise<CreatedGameProject> {
    const { name, ...request } = gameProjectSchema.parse(input)
    const branch = `${branchPrefix}${name}`
    const path = `${await this.mainCheckout()}.${name}`
    if ((await run(['git', 'status', '--porcelain'], this.root)).trim() !== '')
      throw new GameProjectError('Commit or discard the changes in this project first: a new project starts from the last commit')
    if ((await run(['git', 'branch', '--list', branch], this.root)).trim() !== '') throw new GameProjectError(`A project named ${name} already exists`)
    if (await present(path)) throw new GameProjectError(`${path} already exists`)

    await run(['wt', 'switch', '--create', branch, '--base', '@', '--path', path, '--no-cd', '--yes'], this.root)
    try {
      const report = await new BlankProject(new DiskFiles(path)).create(request)
      await run(['git', 'add', '--all'], path)
      await run(['git', 'commit', '--quiet', '--message', `add(project): blank project ${name}`], path)
      await this.shareDirectories(path)
      return { name, branch, path, commit: (await run(['git', 'rev-parse', 'HEAD'], path)).trim(), report }
    } catch (error) {
      await run(['wt', 'remove', branch, '--force', '--force-delete', '--foreground', '--yes'], this.root)
      throw error
    }
  }

  private async mainCheckout() {
    const common = (await run(['git', 'rev-parse', '--path-format=absolute', '--git-common-dir'], this.root)).trim()
    return dirname(common)
  }

  private async shareDirectories(path: string) {
    for (const directory of sharedDirectories) {
      const [source, link] = [join(this.root, directory), join(path, directory)]
      if (!(await present(source)) || (await present(link))) continue
      await mkdir(dirname(link), { recursive: true })
      await symlink(source, link)
    }
  }
}

export { type CreatedGameProject, type GameProject, type GameProjectList, GameProjectError, type GameProjectRequest, GameProjects, gameProjectSchema }
