import type { ServerWebSocket } from 'bun'

interface AgentClient {
  readonly id: string
  readonly page: string
}

type Pending = { resolve: (value: unknown) => void; reject: (error: Error) => void; timer: Timer }

class NoEditorError extends Error {
  constructor(clients: readonly AgentClient[], wanted?: string) {
    super(
      clients.length === 0
        ? 'No editor is connected. Open the map builder in a browser first.'
        : `Choose one editor with the client argument: ${wanted ? `${wanted} is not connected; ` : ''}${clients.map((client) => `${client.id} (${client.page})`).join(', ')}`,
    )
  }
}

const replyTimeout = 15_000
const joinWindow = 5_000

class AgentRelay {
  private readonly sockets = new Map<string, ServerWebSocket<AgentClient>>()
  private readonly pending = new Map<string, Pending>()

  get clients() {
    return [...this.sockets.values()].map((socket) => socket.data)
  }

  joined(socket: ServerWebSocket<AgentClient>) {
    this.sockets.set(socket.data.id, socket)
  }

  left(socket: ServerWebSocket<AgentClient>) {
    this.sockets.delete(socket.data.id)
  }

  received(message: string | Buffer) {
    const reply = JSON.parse(String(message)) as { id: string; result?: unknown; error?: string }
    const waiting = this.pending.get(reply.id)
    if (!waiting) return
    this.pending.delete(reply.id)
    clearTimeout(waiting.timer)
    if (reply.error === undefined) waiting.resolve(reply.result)
    else waiting.reject(new Error(reply.error))
  }

  async call(tool: string, input: unknown, client?: string) {
    const socket = await this.target(client)
    const id = crypto.randomUUID()
    return new Promise<unknown>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id)
        reject(new Error(`The editor did not answer ${tool} within ${replyTimeout / 1000} seconds`))
      }, replyTimeout)
      this.pending.set(id, { resolve, reject, timer })
      socket.send(JSON.stringify({ id, tool, input }))
    })
  }

  private async target(client?: string) {
    for (const deadline = Date.now() + joinWindow; ; await Bun.sleep(100)) {
      const socket = client === undefined && this.sockets.size === 1 ? [...this.sockets.values()][0] : this.sockets.get(client ?? '')
      if (socket) return socket
      if (this.sockets.size > 0 || Date.now() > deadline) throw new NoEditorError(this.clients, client)
    }
  }
}

export { AgentRelay, NoEditorError, type AgentClient }
