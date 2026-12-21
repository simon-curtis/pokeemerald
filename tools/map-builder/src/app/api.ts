import type { OperationInput, OperationName, OperationOutput } from '../operations/operations'

interface FileChange {
  readonly path: string
  readonly source?: string
  readonly live?: string
}

interface Where {
  readonly page: 'map' | 'script' | 'play'
  readonly map?: string
  readonly mode?: string
  readonly x?: number
  readonly y?: number
}

interface Peer extends Where {
  readonly client: string
  readonly user: string
}

interface Edit {
  readonly source: string
  readonly user: string
  readonly name: string
  readonly input: unknown
}

interface BuildEvent {
  readonly status: 'idle' | 'running' | 'succeeded' | 'failed' | 'stopped'
  readonly line?: string
  readonly lines?: readonly string[]
}

class ApiError extends Error {}

const clientId = crypto.randomUUID()

async function call<Name extends OperationName>(name: Name, input: OperationInput<Name>): Promise<OperationOutput<Name>> {
  const response = await fetch(`/api/call/${name}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-editor-client': clientId },
    body: JSON.stringify(input),
  })
  const body = await response.json()
  if (response.status === 401 && body.signIn) location.assign(body.signIn)
  if (!response.ok) throw new ApiError(body.error)
  return body
}

interface Visitor {
  readonly project: string
  readonly boot: string
  readonly user: string
  readonly signedIn: boolean
}

function visitor(): Promise<Visitor> {
  return fetch('/api/session').then((response) => response.json())
}

function signOut() {
  return fetch('/api/logout', { method: 'POST' }).then((response) => location.assign(response.url))
}

const restartPoll = 1000

async function restarted(previousBoot: string) {
  const boot = () =>
    visitor().then(
      (session) => session.boot,
      () => previousBoot,
    )
  while ((await boot()) === previousBoot) await new Promise((done) => setTimeout(done, restartPoll))
}

interface Handlers {
  readonly change?: (change: FileChange) => void
  readonly build?: (event: BuildEvent) => void
  readonly presence?: (peers: readonly Peer[]) => void
  readonly edit?: (edit: Edit) => void
}

function listen(handlers: Handlers) {
  const source = new EventSource(`/api/events?client=${clientId}`)
  source.addEventListener('open', () => whereabouts && send(whereabouts))
  source.addEventListener('change', (event) => {
    const change: FileChange = JSON.parse(event.data)
    if (change.source !== clientId) handlers.change?.(change)
  })
  source.addEventListener('build', (event) => handlers.build?.(JSON.parse(event.data)))
  source.addEventListener('presence', (event) => handlers.presence?.((JSON.parse(event.data) as Peer[]).filter((peer) => peer.client !== clientId)))
  source.addEventListener('edit', (event) => {
    const edit: Edit = JSON.parse(event.data)
    if (edit.source !== clientId) handlers.edit?.(edit)
  })
  return () => source.close()
}

const announceInterval = 120
let announced = 0
let waiting: ReturnType<typeof setTimeout> | undefined
let whereabouts: Where | undefined

function send(where: Where) {
  announced = Date.now()
  void fetch('/api/presence', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...where, client: clientId }) }).catch(
    () => undefined,
  )
}

function announce(where: Where) {
  clearTimeout(waiting)
  whereabouts = where
  const due = announced + announceInterval - Date.now()
  if (due <= 0) return send(where)
  waiting = setTimeout(() => send(where), due)
}

function loadImage(url: string) {
  return fetch(url)
    .then((response) => (response.ok ? response.blob() : Promise.reject(new ApiError(`Could not load ${url}`))))
    .then((blob) => createImageBitmap(blob))
}

export {
  ApiError,
  announce,
  restarted,
  call,
  clientId,
  listen,
  loadImage,
  signOut,
  visitor,
  type BuildEvent,
  type Edit,
  type FileChange,
  type Peer,
  type Visitor,
}
