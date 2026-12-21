import { expect, test } from 'bun:test'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { run } from './command'
import { EngineUpdateError, EngineUpdates } from './engine'

const identity = ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid']

async function commit(root: string, path: string, content: string) {
  await Bun.write(join(root, path), content)
  await run(['git', 'add', '--all'], root)
  await run(['git', ...identity, 'commit', '--quiet', '--message', `change ${path}`], root)
}

async function engineAndProject() {
  const base = await mkdtemp(join(tmpdir(), 'engine-'))
  const [engine, project] = [join(base, 'engine'), join(base, 'project')]
  await run(['git', 'init', '--quiet', '--initial-branch', 'blank-engine', engine], base)
  await commit(engine, 'src/main.c', 'one\n')
  await run(['git', 'clone', '--quiet', engine, project], base)
  return { engine, project }
}

test('a project level with its engine has nothing to take', async () => {
  const { project } = await engineAndProject()
  const updates = new EngineUpdates(project)
  expect(await updates.status()).toEqual({ tracked: true, upstream: 'origin/blank-engine', behind: 0, ahead: 0, incoming: [] })
  expect(updates.update()).rejects.toBeInstanceOf(EngineUpdateError)
})

test('new engine commits are reported and fast-forwarded over unsaved work in other files', async () => {
  const { engine, project } = await engineAndProject()
  await commit(engine, 'src/main.c', 'two\n')
  await commit(engine, 'tools/map-builder/package.json', '{}\n')
  await writeFile(join(project, 'map.json'), 'unsaved\n')
  const updates = new EngineUpdates(project)
  expect(await updates.status()).toMatchObject({ behind: 2, ahead: 0, incoming: ['change tools/map-builder/package.json', 'change src/main.c'] })
  expect(await updates.update()).toMatchObject({ applied: 2, editorChanged: true })
  expect(await Bun.file(join(project, 'src/main.c')).text()).toBe('two\n')
  expect(await Bun.file(join(project, 'map.json')).text()).toBe('unsaved\n')
  expect((await updates.status()).behind).toBe(0)
})

test('an update that would overwrite unsaved work is refused and leaves the work alone', async () => {
  const { engine, project } = await engineAndProject()
  await commit(engine, 'src/main.c', 'two\n')
  await writeFile(join(project, 'src/main.c'), 'unsaved\n')
  expect(new EngineUpdates(project).update()).rejects.toBeInstanceOf(EngineUpdateError)
  expect(await Bun.file(join(project, 'src/main.c')).text()).toBe('unsaved\n')
})

test('a project with commits of its own does not fast-forward', async () => {
  const { engine, project } = await engineAndProject()
  await commit(engine, 'src/main.c', 'two\n')
  await commit(project, 'map.json', 'mine\n')
  const updates = new EngineUpdates(project)
  expect(await updates.status()).toMatchObject({ behind: 1, ahead: 1 })
  expect(updates.update()).rejects.toThrow('cannot fast-forward')
})

test('a tree that follows no branch reports that it is not tracked', async () => {
  const root = await mkdtemp(join(tmpdir(), 'engine-'))
  await run(['git', 'init', '--quiet', root], root)
  await commit(root, 'src/main.c', 'one\n')
  expect((await new EngineUpdates(root).status()).tracked).toBe(false)
})
