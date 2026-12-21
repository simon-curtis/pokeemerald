import type { Blueprint, Step } from '../project/scripts/blueprint'
import { entryId } from '../project/scripts/blueprint'
import type { ScriptDocument } from '../project/scripts/document'
import { movesIn, travelled, type Landmark, type Tile, type Travel } from './moves'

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

function travelledBefore(blueprint: Blueprint, document: ScriptDocument, id: string, landmarks: readonly Landmark[]): Readonly<Record<string, Travel>> {
  const moved: Record<string, Travel> = {}
  for (const step of stepsBefore(blueprint, id)) {
    const [who, path] = step.operands
    if (step.name !== 'applymovement' || path === undefined || !document.has(path)) continue
    moved[who] = travelled(movesIn(document, path), landmarks, moved[who])
  }
  return moved
}

function placedAt(at: Tile | undefined, travelled: Travel | undefined): Tile | undefined {
  if (!travelled) return at
  if (travelled.kind === 'beside') return undefined
  if (travelled.kind === 'at') return { x: travelled.x, y: travelled.y }
  return at ? { x: at.x + travelled.x, y: at.y + travelled.y } : undefined
}

export { placedAt, travelledBefore }
