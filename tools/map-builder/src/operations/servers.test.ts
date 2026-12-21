import { afterAll, expect, test } from 'bun:test'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { announcementPath } from '../server/announcement'
import { ProjectServerError, ProjectServers } from './servers'

const announcementModule = join(import.meta.dir, '../server/announcement.ts')
const editor = `
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { parseArgs } from 'node:util'
import { announcementPath } from ${JSON.stringify(announcementModule)}

const { values } = parseArgs({ options: { root: { type: 'string' }, port: { type: 'string' }, dev: { type: 'boolean' } } })
const server = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: () => new Response(values.root) })
const url = \`http://127.0.0.1:\${server.port}\`
await mkdir(dirname(announcementPath(values.root)), { recursive: true })
await writeFile(announcementPath(values.root), JSON.stringify({ api: url, ui: url, token: 'token', root: values.root }))
`
const started: ProjectServers[] = []

async function servers(entrySource: string) {
  const directory = await mkdtemp(join(tmpdir(), 'map-builder-'))
  const entry = join(directory, 'entry.ts')
  await writeFile(entry, entrySource)
  const launcher = new ProjectServers({ entry, dev: false, firstPort: 3000, startTimeout: 10_000 })
  started.push(launcher)
  return { launcher, root: join(directory, 'project') }
}

afterAll(() => started.forEach((launcher) => launcher.stop()))

test('opening a project starts its editor once and returns the address it announces', async () => {
  const { launcher, root } = await servers(editor)
  const [first, second] = await Promise.all([launcher.open(root), launcher.open(root)])
  expect(second).toBe(first)
  expect(await (await fetch(first)).text()).toBe(root)
  expect(await launcher.open(root)).toBe(first)
})

test('an editor another process left running is found through its announcement', async () => {
  const { launcher, root } = await servers(editor)
  const url = await launcher.open(root)
  const other = new ProjectServers({ entry: '/nonexistent', dev: false, firstPort: 3000, startTimeout: 2000 })
  expect(await other.open(root)).toBe(url)
})

test('stopping ends the editors it started, and a stale announcement starts a new one', async () => {
  const { launcher, root } = await servers(editor)
  const url = await launcher.open(root)
  launcher.stop()
  await Bun.sleep(300)
  expect(fetch(url)).rejects.toThrow()
  expect(await Bun.file(announcementPath(root)).exists()).toBe(true)
  expect(await launcher.open(root)).not.toBe(url)
})

test('an editor that exits before announcing itself is an error', async () => {
  const { launcher, root } = await servers('process.exit(3)')
  expect(launcher.open(root)).rejects.toThrow(ProjectServerError)
})
