import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { createServer } from 'node:http'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { ViteDevServer } from 'vite-plus'
import { editorBridgePlugin } from './editor-bridge-plugin'

async function bridge() {
  let middleware: (req: IncomingMessage, res: ServerResponse, next: () => void) => void
  const eventResponses: ServerResponse[] = []
  const http = createServer((req, res) => {
    if (req.url?.includes('/events')) eventResponses.push(res)
    req.url = req.url?.replace('/api/editor', '')
    middleware(req, res, () => { res.writeHead(404); res.end() })
  })
  const configure = editorBridgePlugin().configureServer
  assert.equal(typeof configure, 'function')
  if (typeof configure !== 'function') throw new Error('Missing middleware')
  configure.call({} as ThisParameterType<typeof configure>, { httpServer: http, middlewares: { use: (_path: string, handler: typeof middleware) => { middleware = handler } } } as unknown as ViteDevServer)
  await new Promise<void>(resolve => http.listen(0, '127.0.0.1', resolve))
  const address = http.address()
  if (!address || typeof address === 'string') throw new Error('Missing address')
  const base = `http://127.0.0.1:${address.port}/api/editor`
  const connections: AbortController[] = []
  const post = (path: string, data: unknown, headers: Record<string, string> = {}) => fetch(`${base}/${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(data),
  })
  const connect = async () => {
    const controller = new AbortController()
    connections.push(controller)
    const response = await fetch(`${base}/events`, { signal: controller.signal })
    const reader = response.body!.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    const next = async (): Promise<Record<string, any>> => {
      while (true) {
        const end = buffer.indexOf('\n\n')
        if (end >= 0) {
          const event = buffer.slice(0, end)
          buffer = buffer.slice(end + 2)
          if (event.startsWith('data: ')) return JSON.parse(event.slice(6))
        } else {
          const { done, value } = await reader.read()
          if (done) throw new Error('Stream ended')
          buffer += decoder.decode(value, { stream: true })
        }
      }
    }
    const { clientId } = await next()
    await post('state', { clientId, state: { mapName: 'InsideOfTruck' } })
    return { clientId, next, disconnect: async () => { await reader.cancel(); controller.abort() } }
  }
  return {
    base, post, connect,
    disconnectEditors: () => eventResponses.forEach(response => response.destroy()),
    close: async () => {
      connections.forEach(controller => controller.abort())
      http.closeAllConnections()
      await new Promise<void>(resolve => http.close(() => resolve()))
    },
  }
}

test('live controls require a connected editor and explicit targeting when ambiguous', async () => {
  const server = await bridge()
  try {
    const command = { type: 'editor_control', action: 'set_zoom', zoom: 3 }
    assert.equal((await server.post('command', { command })).status, 409)
    const first = await server.connect()
    await server.connect()
    assert.equal((await server.post('command', { command })).status, 409)
    const request = server.post('command', { clientId: first.clientId, command })
    const received = await first.next()
    assert.deepEqual(received.command, command)
    // An unrelated browser cannot acknowledge the command.
    assert.equal((await server.post('ack', { clientId: 'wrong', id: received.id })).status, 404)
    await server.post('ack', { clientId: first.clientId, id: received.id, result: { mapZoom: 3 } })
    const response = await request
    assert.equal(response.status, 200)
    assert.deepEqual((await response.json()).result, { mapZoom: 3 })
  } finally { await server.close() }
})

test('disconnects and browser errors produce failures instead of false success', async () => {
  const server = await bridge()
  try {
    const client = await server.connect()
    const failed = server.post('command', { command: { type: 'navigate', mapName: 'Route101' } })
    const received = await client.next()
    await server.post('ack', { clientId: client.clientId, id: received.id, error: 'Navigation failed' })
    assert.equal((await failed).status, 400)
    const disconnected = server.post('command', { command: { type: 'navigate', mapName: 'Route101' } })
    await client.next()
    server.disconnectEditors()
    assert.match((await (await disconnected).json()).error, /disconnected/)
  } finally { await server.close() }
})

test('other origins and project checkouts cannot control this editor', async () => {
  const server = await bridge()
  try {
    assert.equal((await server.post('command', {}, { Origin: 'https://example.com' })).status, 403)
    assert.equal((await server.post('command', {}, { 'x-map-builder-project': '/another/project' })).status, 409)
    assert.equal((await server.post('command', { command: { type: 'unknown' } })).status, 409)
  } finally { await server.close() }
})
