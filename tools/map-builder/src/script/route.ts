import type { Blueprint, Step } from '../project/scripts/blueprint'
import { entryId } from '../project/scripts/blueprint'
import type { ScriptDocument } from '../project/scripts/document'
import { offsetOf } from './phrases'

interface Tile {
  readonly x: number
  readonly y: number
}

interface Ground {
  readonly width: number
  readonly height: number
  readonly blocked: (x: number, y: number) => boolean
}

const turns = [
  { way: 'right', x: 1, y: 0 },
  { way: 'left', x: -1, y: 0 },
  { way: 'down', x: 0, y: 1 },
  { way: 'up', x: 0, y: -1 },
] as const

function routeBetween(ground: Ground, from: Tile, to: Tile): Tile[] | undefined {
  const index = (tile: Tile) => tile.y * ground.width + tile.x
  const inside = (tile: Tile) => tile.x >= 0 && tile.y >= 0 && tile.x < ground.width && tile.y < ground.height
  if (!inside(from) || !inside(to) || ground.blocked(to.x, to.y)) return undefined
  const cameFrom = new Map<number, Tile | null>([[index(from), null]])
  const queue = [from]
  for (let tile = queue.shift(); tile !== undefined; tile = queue.shift()) {
    if (tile.x === to.x && tile.y === to.y) {
      const route: Tile[] = []
      for (let step: Tile | null = tile; step; step = cameFrom.get(index(step)) ?? null) route.unshift(step)
      return route
    }
    const previous = cameFrom.get(index(tile))
    const straight = previous ? turns.find((turn) => turn.x === tile.x - previous.x && turn.y === tile.y - previous.y) : undefined
    for (const turn of [...(straight ? [straight] : []), ...turns.filter((each) => each !== straight)]) {
      const next = { x: tile.x + turn.x, y: tile.y + turn.y }
      if (!inside(next) || cameFrom.has(index(next)) || ground.blocked(next.x, next.y)) continue
      cameFrom.set(index(next), tile)
      queue.push(next)
    }
  }
  return undefined
}

function movesAlong(route: readonly Tile[], stem: string) {
  return route.slice(1).map((tile, at) => {
    const turn = turns.find((each) => each.x === tile.x - route[at].x && each.y === tile.y - route[at].y)!
    return `${stem}${turn.way}`
  })
}

function stepsBefore(blueprint: Blueprint, id: string): Step[] {
  const cameFrom = new Map<string, string | null>([[entryId, null]])
  const queue = [entryId]
  for (let at = queue.shift(); at !== undefined && at !== id; at = queue.shift())
    for (const next of Object.values(blueprint.step(at).outs)) {
      if (cameFrom.has(next)) continue
      cameFrom.set(next, at)
      queue.push(next)
    }
  const before: Step[] = []
  for (let at = cameFrom.get(id); at; at = cameFrom.get(at)) before.unshift(blueprint.step(at))
  return before
}

function travelledBefore(blueprint: Blueprint, document: ScriptDocument, id: string): Readonly<Record<string, Tile>> {
  const moved: Record<string, Tile> = {}
  for (const step of stepsBefore(blueprint, id)) {
    const [who, path] = step.operands
    if (step.name !== 'applymovement' || path === undefined || !document.has(path)) continue
    const offset = offsetOf(document.statements(path).map((statement) => statement.name))
    const so = moved[who] ?? { x: 0, y: 0 }
    moved[who] = { x: so.x + offset.x, y: so.y + offset.y }
  }
  return moved
}

export { movesAlong, routeBetween, travelledBefore, type Ground, type Tile }
