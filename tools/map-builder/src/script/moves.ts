import type { ScriptDocument } from '../project/scripts/document'

interface Tile {
  readonly x: number
  readonly y: number
}

type Travel = Tile & { readonly kind: 'offset' | 'at' }

interface Move {
  readonly name: string
  readonly operands: readonly string[]
}

interface Run extends Move {
  readonly count: number
}

const walkTo = 'walk_to'
const furthest = 255
const strides: readonly (readonly [RegExp, number])[] = [
  [/^jump_2_/, 2],
  [/^(walk(_slow|_fast|_faster)?|slide|player_run|jump|jump_special|ride_water_current)_(up|down|left|right)$/, 1],
]
const arrows: Readonly<Record<string, string>> = { up: '↑', down: '↓', left: '←', right: '→' }

const wayOf = (name: string) => /_(up|down|left|right)$/.exec(name)?.[1]

function movesIn(document: ScriptDocument, label: string): Move[] {
  return document
    .statements(label)
    .filter((statement) => statement.name !== 'step_end')
    .map(({ name, operands }) => ({ name, operands: [...operands] }))
}

function walkingTo(tile: Tile): Move {
  return { name: walkTo, operands: [String(tile.x), String(tile.y)] }
}

function destinationOf(move: Move): Tile | undefined {
  if (move.name !== walkTo || !move.operands.every((operand) => /^\d+$/.test(operand))) return undefined
  return { x: Number(move.operands[0]), y: Number(move.operands[1]) }
}

function runsOf(moves: readonly Move[]) {
  const runs: Run[] = []
  for (const move of moves) {
    const last = runs.at(-1)
    if (last?.name === move.name && move.operands.length === 0) runs[runs.length - 1] = { ...last, count: last.count + 1 }
    else runs.push({ ...move, count: 1 })
  }
  return runs
}

function movesOf(runs: readonly Run[]): Move[] {
  return runs.flatMap(({ name, operands, count }) => Array.from({ length: count }, () => ({ name, operands })))
}

function travelled(moves: readonly Move[], from: Travel = { kind: 'offset', x: 0, y: 0 }): Travel {
  return moves.reduce((so, move): Travel => {
    const destination = destinationOf(move)
    if (destination) return { kind: 'at', ...destination }
    const stride = strides.find(([pattern]) => pattern.test(move.name))?.[1] ?? 0
    const way = wayOf(move.name)
    const across = way === 'left' ? -stride : way === 'right' ? stride : 0
    const along = way === 'up' ? -stride : way === 'down' ? stride : 0
    return { ...so, x: so.x + across, y: so.y + along }
  }, from)
}

function travelOf(moves: readonly Move[]) {
  const { kind, x, y } = travelled(moves)
  if (kind === 'at') return `Ends on (${x}, ${y})`
  const parts = [x !== 0 && `${Math.abs(x)} ${x > 0 ? 'right' : 'left'}`, y !== 0 && `${Math.abs(y)} ${y > 0 ? 'down' : 'up'}`].filter(Boolean)
  return parts.length === 0 ? 'Ends where it started' : `Ends ${parts.join(', ')} of where it started`
}

function moveName(name: string) {
  const [first, ...rest] = name.split('_')
  return [first[0].toUpperCase() + first.slice(1), ...rest].join(' ')
}

function runSummary(run: Run) {
  if (run.name === walkTo) return `(${run.operands.join(', ')})`
  const arrow = arrows[wayOf(run.name) ?? ''] ?? '·'
  return `${run.name.startsWith('face_') ? 'face ' : ''}${arrow}${run.count > 1 ? run.count : ''}`
}

function moveSummary(moves: readonly Move[]) {
  const runs = runsOf(moves)
  const shown = runs.slice(0, 5).map(runSummary)
  return `${shown.join(' › ')}${runs.length > shown.length ? ' …' : ''}` || 'No moves yet'
}

export {
  destinationOf,
  furthest,
  moveName,
  movesIn,
  movesOf,
  moveSummary,
  runsOf,
  travelled,
  travelOf,
  walkingTo,
  walkTo,
  wayOf,
  type Move,
  type Run,
  type Tile,
  type Travel,
}
