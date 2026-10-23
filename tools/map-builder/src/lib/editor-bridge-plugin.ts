import type { Plugin } from 'vite'
import type { ServerResponse } from 'node:http'
import { randomUUID } from 'node:crypto'
import { getProjectRoot } from '../server/map-data'

export function editorBridgePlugin(): Plugin {
  return {
    name: 'editor-mcp-bridge',
    apply: 'serve',
    configureServer(server) {
      const clients = new Map<string, { response: ServerResponse; state: unknown }>()
      const pending = new Map<string, { clientId: string; resolve: (result: unknown) => void; reject: (error: Error) => void }>()
      server.middlewares.use('/api/editor', async (req, res, next) => {
        const url = new URL(req.url || '/', 'http://localhost')
        if (!['/events', '/state', '/command', '/ack'].includes(url.pathname)) return next()
        const json = (status: number, body: unknown) => {
          res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
          res.end(JSON.stringify(body))
        }
        // Local automation and the editor itself may access this bridge; other websites may not.
        const origin = req.headers.origin
        if (origin && new URL(origin).host !== req.headers.host) return json(403, { error: 'Cross-origin editor control is not allowed.' })
        const projectRoot = getProjectRoot()
        if (req.headers['x-map-builder-project'] && req.headers['x-map-builder-project'] !== projectRoot) return json(409, { error: 'This editor belongs to a different project.' })
        if (req.method === 'GET' && url.pathname === '/events') {
          const clientId = randomUUID()
          res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' })
          clients.set(clientId, { response: res, state: null })
          res.write(`data: ${JSON.stringify({ type: 'connected', clientId })}\n\n`)
          const heartbeat = setInterval(() => res.write(': heartbeat\n\n'), 15000)
          res.on('close', () => {
            clearInterval(heartbeat)
            clients.delete(clientId)
            for (const [id, request] of pending) {
              if (request.clientId === clientId) {
                pending.delete(id)
                request.reject(new Error('Editor disconnected before completing the command.'))
              }
            }
          })
          return
        }
        if (req.method === 'GET' && url.pathname === '/state') {
          return json(200, { projectRoot, clients: [...clients].filter(([, c]) => c.state !== null).map(([clientId, c]) => ({ clientId, state: c.state })) })
        }
        if (req.method !== 'POST') return json(405, { error: 'Method not allowed.' })
        if (!req.headers['content-type']?.startsWith('application/json')) return json(415, { error: 'JSON required.' })
        try {
          let body = ''
          for await (const chunk of req) {
            body += chunk.toString()
            if (body.length > 1_000_000) return json(413, { error: 'Request too large.' })
          }
          const payload = JSON.parse(body)
          if (url.pathname === '/state') {
            const client = clients.get(payload.clientId)
            if (!client) return json(404, { error: 'Editor connection no longer exists.' })
            client.state = payload.state
            return json(200, { ok: true })
          }
          if (url.pathname === '/ack') {
            const request = pending.get(payload.id)
            if (!request || request.clientId !== payload.clientId) return json(404, { error: 'Command no longer pending.' })
            pending.delete(payload.id)
            if (payload.error) request.reject(new Error(String(payload.error)))
            else request.resolve(payload.result)
            return json(200, { ok: true })
          }
          const ready = [...clients].filter(([, client]) => client.state !== null)
          const clientId = payload.clientId || (ready.length === 1 ? ready[0][0] : null)
          const client = clientId && clients.get(clientId)
          if (!client || client.state === null) return json(409, { error: ready.length > 1 ? 'Multiple editors are open. Choose clientId using get_editor_state.' : 'No editor is connected. Open http://localhost:3000 in a browser.' })
          if (!payload.command || !['navigate', 'editor_control', 'speak', 'stop_speech'].includes(payload.command.type)) return json(400, { error: 'Unknown editor command.' })
          const id = randomUUID()
          const result = await new Promise((resolve, reject) => {
            pending.set(id, { clientId, resolve, reject })
            const timer = setTimeout(() => {
              pending.delete(id)
              reject(new Error('Editor command timed out; its completion is unknown. Inspect get_editor_state before retrying.'))
            }, ['build_rom', 'run_game'].includes(payload.command.action) ? 310000 : 10000)
            const request = pending.get(id)!
            const finish = request.resolve
            const fail = request.reject
            request.resolve = value => { clearTimeout(timer); finish(value) }
            request.reject = error => { clearTimeout(timer); fail(error) }
            client.response.write(`data: ${JSON.stringify({ id, command: payload.command })}\n\n`)
          })
          return json(200, { ok: true, clientId, result })
        } catch (error) {
          return json(400, { error: error instanceof Error ? error.message : String(error) })
        }
      })
      server.httpServer?.on('close', () => {
        for (const client of clients.values()) client.response.end()
      })
    },
  }
}
