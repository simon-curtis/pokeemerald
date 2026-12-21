import type { Blueprint, Step } from '../project/scripts/blueprint'
import { entryId } from '../project/scripts/blueprint'
import type { ScriptDocument } from '../project/scripts/document'
import { offsetOf } from './phrases'

interface Tile {
  readonly x: number
  readonly y: number
}

type Travel = { readonly kind: 'offset'; readonly x: number; readonly y: number } | { readonly kind: 'at'; readonly x: number; readonly y: number }

interface Stop {
  readonly x: string
  readonly y: string
  readonly facing: string
}

const nonNegative = /^\d+$/
const noFacing = 'DIR_NONE'
const facings = [
  { value: noFacing, label: 'Keep the way they walked', mark: '' },
  { value: 'DIR_SOUTH', label: 'Face down', mark: '↓' },
  { value: 'DIR_NORTH', label: 'Face up', mark: '↑' },
  { value: 'DIR_WEST', label: 'Face left', mark: '←' },
  { value: 'DIR_EAST', label: 'Face right', mark: '→' },
] as const

function stopsOf(operands: readonly string[]): Stop[] {
  const stops: Stop[] = []
  for (let at = 1; at < operands.length; at += 3) stops.push({ x: operands[at], y: operands[at + 1] ?? '0', facing: operands[at + 2] ?? noFacing })
  return stops
}

function walkOperands(who: string, stops: readonly Stop[]) {
  const flat = stops.flatMap((stop) => [stop.x, stop.y, stop.facing])
  return [who, ...(stops.at(-1)?.facing === noFacing ? flat.slice(0, -1) : flat)]
}

function tileOf(stop: Stop | undefined): Tile | undefined {
  return stop && nonNegative.test(stop.x) && nonNegative.test(stop.y) ? { x: Number(stop.x), y: Number(stop.y) } : undefined
}

function stopSummary(stops: readonly Stop[]) {
  return stops.map((stop) => `(${stop.x}, ${stop.y})${facings.find((facing) => facing.value === stop.facing)?.mark ?? ''}`).join(' › ')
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

function travelledBefore(blueprint: Blueprint, document: ScriptDocument, id: string): Readonly<Record<string, Travel>> {
  const moved: Record<string, Travel> = {}
  for (const step of stepsBefore(blueprint, id)) {
    if (step.name === 'walkto') {
      const end = tileOf(stopsOf(step.operands).at(-1))
      if (end) moved[step.operands[0]] = { kind: 'at', ...end }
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

export { facings, noFacing, placedAt, stopSummary, stopsOf, tileOf, travelledBefore, walkOperands, type Stop, type Tile, type Travel }
