import { expect, test } from 'bun:test'
import { cp, mkdtemp, readlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { DiskFiles } from '../project/files'
import { Project, ProjectError } from '../project/project'
import { GameProjectError, GameProjects, type GameProjectRequest } from './projects'

const request: GameProjectRequest = {
  name: 'my-game',
  map: 'FirstTown',
  width: 8,
  height: 6,
  primaryTileset: 'gTileset_General',
  secondaryTileset: 'gTileset_Petalburg',
  x: 3,
  y: 2,
}
const identity = ['-c', 'user.name=Map Builder Tests', '-c', 'user.email=tests@example.invalid']

async function git(cwd: string, ...args: string[]) {
  const child = Bun.spawn(['git', ...identity, ...args], { cwd, stdout: 'pipe', stderr: 'pipe' })
  const [stdout, code] = await Promise.all([new Response(child.stdout).text(), child.exited])
  if (code !== 0) throw new Error(`git ${args.join(' ')} failed`)
  return stdout.trim()
}

async function engineRepository() {
  const root = join(await mkdtemp(join(tmpdir(), 'map-builder-')), 'engine')
  await cp(resolve(import.meta.dir, '../../fixtures/engine'), root, { recursive: true })
  await writeFile(join(root, '.gitignore'), 'tools/agbcc\n')
  await git(root, 'init', '--quiet', '--initial-branch=main')
  await git(root, 'config', 'user.name', 'Map Builder Tests')
  await git(root, 'config', 'user.email', 'tests@example.invalid')
  await git(root, 'add', '--all')
  await git(root, 'commit', '--quiet', '--message', 'add(engine): fixture')
  await cp(resolve(import.meta.dir, '../../fixtures/engine/src/data/tilesets'), join(root, 'tools/agbcc'), { recursive: true })
  return root
}

const worktrunk = Bun.which('wt') !== null

test.skipIf(!worktrunk)('a project is a committed blank game on its own branch and worktree', async () => {
  const root = await engineRepository()
  const projects = new GameProjects(root)
  const created = await projects.create(request)
  expect(created).toMatchObject({ name: 'my-game', branch: 'game/my-game', path: `${root}.my-game` })
  expect(await git(created.path, 'status', '--porcelain')).toBe('')
  expect(await git(created.path, 'log', '--format=%s', '-1')).toBe('add(project): blank project my-game')
  expect(await git(created.path, 'rev-parse', 'HEAD')).toBe(created.commit)
  expect(await readlink(join(created.path, 'tools/agbcc'))).toBe(join(root, 'tools/agbcc'))
  expect((await new Project(new DiskFiles(created.path)).groups()).names).toEqual(['FirstTown'])
  expect((await new Project(new DiskFiles(root)).groups()).names).toEqual(['TownA', 'RouteB', 'HouseC', 'HouseD'])
  expect(await git(root, 'status', '--porcelain')).toBe('')
  expect(await projects.list()).toEqual({ source: root, projects: [{ name: 'my-game', branch: 'game/my-game', path: created.path, current: false }] })
  expect((await new GameProjects(created.path).list()).projects[0].current).toBe(true)
  expect(await projects.find('my-game')).toMatchObject({ path: created.path })
  expect(projects.find('other')).rejects.toThrow('No project named other')
  expect(projects.create(request)).rejects.toThrow('already exists')
})

test.skipIf(!worktrunk)('uncommitted changes in the source project refuse creation', async () => {
  const root = await engineRepository()
  await writeFile(join(root, 'src/engine.c'), '// edited\n')
  const projects = new GameProjects(root)
  expect(projects.create(request)).rejects.toThrow(GameProjectError)
  expect((await projects.list()).projects).toEqual([])
})

test.skipIf(!worktrunk)('a failed creation leaves no branch or worktree behind', async () => {
  const root = await engineRepository()
  const projects = new GameProjects(root)
  expect(projects.create({ ...request, primaryTileset: 'gTileset_Petalburg' })).rejects.toThrow('one primary and one secondary')
  expect(await git(root, 'branch', '--list', 'game/*')).toBe('')
  expect(await new DiskFiles(`${root}.my-game`).exists('.')).toBe(false)
  expect(projects.create({ ...request, name: 'My Game' })).rejects.toThrow()
})

test.skipIf(!worktrunk)('the first map of a blank project and its reserved group are protected', async () => {
  const created = await new GameProjects(await engineRepository()).create(request)
  const project = new Project(new DiskFiles(created.path))
  expect(project.removeMap('FirstTown')).rejects.toThrow(ProjectError)
  const second = { name: 'SecondTown', width: 4, height: 4, primaryTileset: 'gTileset_General', secondaryTileset: 'gTileset_Petalburg' }
  expect(project.createMap({ ...second, group: 'gMapGroup_EngineReserved' })).rejects.toThrow(ProjectError)
  await project.createMap({ ...second, group: 'gMapGroup_World' })
  await project.removeMap('SecondTown')
  expect((await project.groups()).names).toEqual(['FirstTown'])
})
