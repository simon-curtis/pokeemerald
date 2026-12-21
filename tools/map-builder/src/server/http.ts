import type { Server, ServerWebSocket } from 'bun'
import { join, normalize, sep } from 'node:path'
import { ZodError } from 'zod'
import type { BuildState } from '../operations/builds'
import { operationNames, perform, type OperationName, type Services } from '../operations/operations'
import type { Access } from './access'
import type { AgentClient, AgentRelay } from './relay'
import type { AttributedFiles, FileChange, ProjectWatcher } from './watcher'

interface EditorServerOptions {
  readonly services: Services
  readonly files: AttributedFiles
  readonly watcher: ProjectWatcher
  readonly relay: AgentRelay
  readonly access: Access
  readonly port: number
  readonly projectName: string
  readonly staticDirectory: string
}

const pages: Readonly<Record<string, string>> = {
  '/': 'index.html',
  '/index.html': 'index.html',
  '/script.html': 'script.html',
  '/play.html': 'play.html',
}
const isolation = { 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp' }
const openPages: Readonly<Record<string, string>> = { '/login.html': 'login.html' }
const immutable = 'public, max-age=31536000, immutable'
const keepAliveInterval = 20_000
const encoder = new TextEncoder()

function json(value: unknown, status = 200) {
  return Response.json(value ?? null, { status, headers: { 'cache-control': 'no-store' } })
}

function failure(error: unknown) {
  if (error instanceof ZodError) return json({ error: error.issues.map((issue) => `${issue.path.join('.') || 'input'}: ${issue.message}`).join('; ') }, 400)
  if (error instanceof Error && error.name !== 'TypeError' && error.name !== 'RangeError') return json({ error: error.message }, 400)
  console.error(error)
  return json({ error: 'The server failed to handle the request' }, 500)
}

class EditorServer {
  private server?: Server<AgentClient>
  private readonly boot = crypto.randomUUID()

  constructor(private readonly options: EditorServerOptions) {}

  start() {
    this.server = Bun.serve<AgentClient>({
      hostname: '127.0.0.1',
      port: this.options.port,
      idleTimeout: 0,
      fetch: (request, server) => this.handle(request, server).catch(failure),
      websocket: {
        open: (socket) => this.options.relay.joined(socket),
        close: (socket) => this.options.relay.left(socket),
        message: (_: ServerWebSocket<AgentClient>, message) => this.options.relay.received(message),
      },
    })
    return this.server
  }

  stop() {
    return this.server?.stop(true)
  }

  private async handle(request: Request, server: Server<AgentClient>): Promise<Response | undefined> {
    const url = new URL(request.url)
    const { services, relay, access } = this.options
    if (!access.trusts(request)) return json({ error: 'Forbidden' }, 403)
    const routed = await access.route(request, url)
    if (routed) return routed
    const user = access.user(request)
    if (!url.pathname.startsWith('/api/')) return this.asset(url.pathname, user)
    if (user === undefined) return json({ error: 'Unauthorized', signIn: access.signInPage }, 401)
    const call = /^\/api\/call\/([a-z_]+)$/.exec(url.pathname)
    if (call && request.method === 'POST') return this.call(request, call[1])
    if (request.method === 'POST' && url.pathname === '/api/agent/call') {
      const { tool, input, client } = (await request.json()) as { tool: string; input: unknown; client?: string }
      return json(await relay.call(tool, input, client))
    }
    if (request.method !== 'GET') return json({ error: 'Not found' }, 404)
    if (url.pathname === '/api/session')
      return json({
        project: this.options.projectName,
        boot: this.boot,
        user,
        signedIn: access.signInPage !== undefined,
        build: this.summary(services.builds.state),
      })
    if (url.pathname === '/api/events') return this.events(request)
    if (url.pathname === '/api/agent/clients') return json(relay.clients)
    if (url.pathname === '/api/agent') {
      const data = { id: url.searchParams.get('client') ?? crypto.randomUUID(), page: url.searchParams.get('page') ?? '' }
      return server.upgrade(request, { data }) ? undefined : json({ error: 'Expected a WebSocket' }, 400)
    }
    if (url.pathname === '/api/atlas.png') {
      const atlas = await services.project.atlas(url.searchParams.get('primary') ?? '', url.searchParams.get('secondary') ?? '')
      return this.png(atlas.png, url.searchParams.has('v'))
    }
    if (url.pathname === '/api/rom.gba') {
      const rom = Bun.file(services.builds.romPath)
      if (!(await rom.exists())) return json({ error: 'The ROM has not been built yet' }, 404)
      return new Response(rom, { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'no-store', ...isolation } })
    }
    if (url.pathname === '/api/sprite.png') {
      const sprites = await services.project.sprites()
      return this.png(await sprites.sheet(services.project.files, url.searchParams.get('graphics') ?? ''), false)
    }
    return json({ error: 'Not found' }, 404)
  }

  private async call(request: Request, name: string) {
    if (!operationNames.includes(name as OperationName)) return json({ error: `No operation named ${name}` }, 404)
    if (!request.headers.get('content-type')?.startsWith('application/json')) return json({ error: 'Expected a JSON body' }, 415)
    const input: unknown = await request.json()
    const source = request.headers.get('x-editor-client') ?? 'server'
    return json(await this.options.files.attributed(source, () => perform(this.options.services, name as OperationName, input)))
  }

  private async asset(pathname: string, user: string | undefined) {
    const guarded = pages[pathname]
    const granted = guarded === undefined ? new Headers() : this.options.access.page(user)
    if (granted instanceof Response) return granted
    const page = guarded ?? openPages[pathname]
    const relative = normalize(page ?? pathname)
    const path = join(this.options.staticDirectory, relative)
    if (!path.startsWith(this.options.staticDirectory + sep)) return json({ error: 'Not found' }, 404)
    const file = Bun.file(path)
    if (!(await file.exists())) return json({ error: 'Not found' }, 404)
    Object.entries(isolation).forEach(([name, value]) => granted.set(name, value))
    granted.set('cache-control', page ? 'no-store' : pathname.startsWith('/assets/') ? immutable : 'no-cache')
    return new Response(file, { headers: granted })
  }

  private png(bytes: Uint8Array, versioned: boolean) {
    return new Response(bytes as Uint8Array<ArrayBuffer>, { headers: { 'content-type': 'image/png', 'cache-control': versioned ? immutable : 'no-cache' } })
  }

  private summary(state: BuildState) {
    return { status: state.status }
  }

  private events(request: Request) {
    const { watcher, services } = this.options
    const stream = new ReadableStream<Uint8Array>({
      start: (controller) => {
        const send = (event: string, data: unknown) => controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`))
        const stopWatching = watcher.subscribe((change: FileChange) => send('change', change))
        const stopBuilds = services.builds.subscribe((state, line) => send('build', { ...this.summary(state), ...(line === undefined ? {} : { line }) }))
        const keepAlive = setInterval(() => controller.enqueue(encoder.encode(': keep-alive\n\n')), keepAliveInterval)
        send('build', { ...this.summary(services.builds.state), lines: services.builds.state.lines })
        request.signal.addEventListener('abort', () => {
          stopWatching()
          stopBuilds()
          clearInterval(keepAlive)
          controller.close()
        })
      },
    })
    return new Response(stream, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store' } })
  }
}

export { EditorServer, type EditorServerOptions }
