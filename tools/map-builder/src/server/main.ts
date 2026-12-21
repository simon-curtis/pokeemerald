import { spawn } from 'node:child_process'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { basename, dirname, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { BuildRunner } from '../operations/builds'
import { EngineUpdates } from '../operations/engine'
import { GameProjects } from '../operations/projects'
import { ProjectServers } from '../operations/servers'
import { DiskFiles } from '../project/files'
import { UsualMovement } from '../project/movement'
import { UsualNeighbors } from '../project/neighbors'
import usualMovement from '../project/usual-movement.json'
import usualNeighbors from '../project/usual-neighbors.json'
import { Project } from '../project/project'
import { findProjectRoot } from '../project/root'
import { LocalAccess, PublicAccess } from './access'
import { Accounts, Sessions, defaultAccountsPath } from './accounts'
import { EditorServer } from './http'
import { AgentRelay } from './relay'
import { Room } from './room'
import { SupervisedRelease, UnsupervisedRelease } from './release'
import { announcementPath, packageDirectory, type Announcement } from './announcement'
import { AttributedFiles, ProjectWatcher } from './watcher'

const firstPort = 3000

function portIsFree(port: number) {
  return new Promise<boolean>((done) => {
    const probe = createServer()
    probe.once('error', () => done(false))
    probe.listen(port, '127.0.0.1', () => probe.close(() => done(true)))
  })
}

async function freePort(from: number): Promise<number> {
  return (await portIsFree(from)) ? from : freePort(from + 1)
}

const { values } = parseArgs({
  options: {
    dev: { type: 'boolean', default: false },
    root: { type: 'string' },
    port: { type: 'string' },
    'public-origin': { type: 'string' },
    accounts: { type: 'string', default: defaultAccountsPath },
    supervised: { type: 'boolean', default: false },
  },
})
if (values.dev && values['public-origin']) throw new Error('A public origin serves the built pages; leave out --dev')
const root = await findProjectRoot(resolve(values.root ?? packageDirectory))
const uiPort = await freePort(Number(values.port ?? firstPort))
const apiPort = values.dev ? await freePort(uiPort + 1) : uiPort
const uiUrl = `http://127.0.0.1:${uiPort}`
const token = crypto.randomUUID()

const files = new AttributedFiles(new DiskFiles(root))
const project = new Project(files)
const builds = new BuildRunner({
  root,
  rom: process.env.MAP_BUILDER_ROM ?? 'pokeemerald.gba',
})
const watcher = new ProjectWatcher(root, files)
const relay = new AgentRelay()
const room = new Room()
const access = values['public-origin']
  ? new PublicAccess({
      origin: values['public-origin'],
      token,
      port: apiPort,
      accounts: new Accounts(values.accounts),
      sessions: await Sessions.load(join(dirname(values.accounts), 'sessions.json')),
    })
  : new LocalAccess({ token, port: apiPort, trustedOrigins: values.dev ? [uiUrl, `http://localhost:${uiPort}`] : [] })
const servers = new ProjectServers({ entry: join(packageDirectory, 'src/server/main.ts'), dev: values.dev, firstPort: apiPort + 1 })
const release = values.supervised ? new SupervisedRelease({ packageDirectory, restart: () => void shutDown() }) : new UnsupervisedRelease()
const server = new EditorServer({
  services: {
    project,
    builds,
    projects: new GameProjects(root),
    servers,
    engine: new EngineUpdates(root),
    movement: new UsualMovement(usualMovement),
    neighbors: new UsualNeighbors(usualNeighbors),
    release,
  },
  files,
  watcher,
  relay,
  room,
  access,
  port: apiPort,
  projectName: basename(root),
  staticDirectory: join(packageDirectory, 'dist'),
})

watcher.subscribe((change) => void project.changed(change.path))
watcher.start()
server.start()

const ui = values.dev
  ? spawn(join(packageDirectory, 'node_modules/.bin/vp'), ['dev', '--host', '127.0.0.1', '--port', String(uiPort), '--strictPort'], {
      cwd: packageDirectory,
      env: { ...process.env, MAP_BUILDER_API: `http://127.0.0.1:${apiPort}`, MAP_BUILDER_TOKEN: token },
      stdio: 'inherit',
      detached: true,
    })
  : undefined

await mkdir(dirname(announcementPath(root)), { recursive: true })
const announcement: Announcement = { api: `http://127.0.0.1:${apiPort}`, ui: uiUrl, token, root }
await writeFile(announcementPath(root), `${JSON.stringify(announcement, null, 2)}\n`, { mode: 0o600 })
console.log(`Map builder for ${root}\n  ${values['public-origin'] ?? uiUrl}`)

async function shutDown() {
  if (ui?.pid !== undefined && ui.exitCode === null) process.kill(-ui.pid, 'SIGTERM')
  servers.stop()
  builds.stop()
  watcher.stop()
  await server.stop()
  await rm(announcementPath(root), { force: true })
  process.exit(0)
}

ui?.once('exit', shutDown)
process.on('SIGINT', shutDown)
process.on('SIGTERM', shutDown)
