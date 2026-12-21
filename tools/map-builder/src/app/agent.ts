import { createAgent } from '@ui-sdk/react/agent'
import { clientId } from './api'

interface AgentCall {
  readonly id: string
  readonly tool: 'snapshot' | 'act' | 'query'
  readonly input: unknown
}

const retryDelay = 2000

let connected = false

function connectAgent(page: string) {
  if (connected) return
  connected = true
  const agent = createAgent()
  const tools = {
    snapshot: async () => agent.snapshot(),
    act: (input: unknown) => agent.act(input as Parameters<typeof agent.act>[0]),
    query: (input: unknown) => agent.query(input as Parameters<typeof agent.query>[0]),
  }
  const answer = async (socket: WebSocket, call: AgentCall) => {
    const reply = await tools[call.tool](call.input).then(
      (result) => ({ id: call.id, result }),
      (error: unknown) => ({ id: call.id, error: error instanceof Error ? error.message : String(error) }),
    )
    socket.send(JSON.stringify(reply))
  }
  const open = () => {
    const socket = new WebSocket(
      `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/agent?client=${clientId}&page=${encodeURIComponent(page)}`,
    )
    socket.addEventListener('message', (message) => void answer(socket, JSON.parse(message.data)))
    socket.addEventListener('close', () => setTimeout(open, retryDelay))
  }
  open()
}

export { connectAgent }
