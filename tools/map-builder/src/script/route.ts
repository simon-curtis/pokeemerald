import type { Blueprint, Step } from '../project/scripts/blueprint'
import { entryId } from '../project/scripts/blueprint'
import type { ScriptDocument } from '../project/scripts/document'
import { offsetOf } from './phrases'

interface Tile {
  readonly x: number
  readonly y: number
}

type Travel = { readonly kind: 'offset'; readonly x: number; readonly y: number } | { readonly kind: 'at'; readonly x: number; readonly y: number }

const nonNegative = /^\d+$/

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

function travelledBefore(blueprint: Blueprint, document: ScriptDocument, id: string): Readonly<Record<string, Travel>> {
  const moved: Record<string, Travel> = {}
  for (const step of stepsBefore(blueprint, id)) {
    if (step.name === 'walkto') {
      const [who, x, y] = step.operands
      if (who !== undefined && nonNegative.test(x ?? '') && nonNegative.test(y ?? '')) moved[who] = { kind: 'at', x: Number(x), y: Number(y) }
      continue
    }
    const [who, path] = step.operands
    if (step.name !== 'applymovement' || path === undefined || !document.has(path)) continue
    const offset = offsetOf(document.statements(path).map((statement) => statement.name))
    const so = moved[who]
    moved[who] =
      so?.kind === 'at' ? { kind: 'at', x: so.x + offset.x, y: so.y + offset.y } : { kind: 'offset', x: (so?.x ?? 0) + offset.x, y: (so?.y ?? 0) + offset.y }
  }
  return moved
}

function placedAt(at: Tile | undefined, travelled: Travel | undefined): Tile | undefined {
  if (!travelled) return at
  if (travelled.kind === 'at') return { x: travelled.x, y: travelled.y }
  return at ? { x: at.x + travelled.x, y: at.y + travelled.y } : undefined
}

export { placedAt, travelledBefore, type Tile, type Travel }
