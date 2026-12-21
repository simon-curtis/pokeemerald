import { z } from 'zod'

const whereSchema = z.strictObject({
  client: z.string().min(1).max(64),
  page: z.enum(['map', 'script', 'play']),
  map: z.string().max(64).optional(),
  mode: z.string().max(32).optional(),
  x: z.number().int().min(0).max(255).optional(),
  y: z.number().int().min(0).max(255).optional(),
})

type Where = z.output<typeof whereSchema>

interface Peer extends Where {
  readonly user: string
}

interface Edit {
  readonly source: string
  readonly user: string
  readonly name: string
  readonly input: unknown
}

type RoomEvent = { readonly kind: 'presence'; readonly peers: readonly Peer[] } | { readonly kind: 'edit'; readonly edit: Edit }
type RoomListener = (event: RoomEvent) => void

class Room {
  private readonly present = new Map<string, Peer>()
  private readonly connections = new Map<string, number>()
  private readonly listeners = new Set<RoomListener>()

  get peers(): readonly Peer[] {
    return [...this.present.values()]
  }

  subscribe(listener: RoomListener) {
    this.listeners.add(listener)
    return () => void this.listeners.delete(listener)
  }

  connected(client: string) {
    this.connections.set(client, (this.connections.get(client) ?? 0) + 1)
  }

  disconnected(client: string) {
    const remaining = (this.connections.get(client) ?? 1) - 1
    if (remaining > 0) return void this.connections.set(client, remaining)
    this.connections.delete(client)
    if (this.present.delete(client)) this.announce()
  }

  moved(user: string, where: Where) {
    if (!this.connections.has(where.client)) return
    this.present.set(where.client, { ...where, user })
    this.announce()
  }

  edited(edit: Edit) {
    this.listeners.forEach((listener) => listener({ kind: 'edit', edit }))
  }

  private announce() {
    const peers = this.peers
    this.listeners.forEach((listener) => listener({ kind: 'presence', peers }))
  }
}

export { Room, whereSchema, type Edit, type Peer, type Where }
