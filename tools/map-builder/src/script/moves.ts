import type { ScriptDocument } from '../project/scripts/document'

interface Tile {
  readonly x: number
  readonly y: number
}

interface Landmark {
  readonly kind: 'place' | 'character'
  readonly value: string
  readonly label: string
  readonly icon?: string
  readonly at?: Tile
}

type Goal = { readonly kind: 'tile'; readonly at: Tile } | (Landmark & { readonly missing?: boolean })

type Travel =
  | (Tile & { readonly kind: 'offset' | 'at'; readonly place?: string })
  | { readonly kind: 'beside'; readonly label: string; readonly moved: boolean }

interface Move {
  readonly name: string
  readonly operands: readonly string[]
}

interface Run extends Move {
  readonly count: number
}

const walkTo = 'walk_to'
const walkToCharacter = 'walk_to_object'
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

function walkingTo(target: Tile | Landmark): Move {
  if (!('kind' in target)) return { name: walkTo, operands: [String(target.x), String(target.y)] }
  return { name: target.kind === 'place' ? walkTo : walkToCharacter, operands: [target.value] }
}

function goalOf({ name, operands }: Move, landmarks: readonly Landmark[]): Goal | undefined {
  if (name === walkTo && operands.length === 2 && operands.every((operand) => /^\d+$/.test(operand)))
    return { kind: 'tile', at: { x: Number(operands[0]), y: Number(operands[1]) } }
  if ((name !== walkTo && name !== walkToCharacter) || operands.length !== 1) return undefined
  const kind = name === walkTo ? 'place' : 'character'
  const known = landmarks.find((landmark) => landmark.kind === kind && landmark.value === operands[0])
  return known ?? { kind, value: operands[0], label: kind === 'place' ? 'a missing place' : 'a missing character', missing: true }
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

function travelled(moves: readonly Move[], landmarks: readonly Landmark[], from: Travel = { kind: 'offset', x: 0, y: 0 }): Travel {
  return moves.reduce((so, move): Travel => {
    const goal = goalOf(move, landmarks)
    if (goal?.kind === 'tile') return { kind: 'at', ...goal.at }
    if (goal?.kind === 'place' && goal.at) return { kind: 'at', ...goal.at, place: goal.label }
    if (goal) return { kind: 'beside', label: goal.label, moved: false }
    const stride = strides.find(([pattern]) => pattern.test(move.name))?.[1] ?? 0
    if (stride === 0) return so
    if (so.kind === 'beside') return { ...so, moved: true }
    const way = wayOf(move.name)
    const across = way === 'left' ? -stride : way === 'right' ? stride : 0
    const along = way === 'up' ? -stride : way === 'down' ? stride : 0
    return { kind: so.kind, x: so.x + across, y: so.y + along }
  }, from)
}

function travelOf(moves: readonly Move[], landmarks: readonly Landmark[]) {
  const end = travelled(moves, landmarks)
  if (end.kind === 'beside') return `Ends ${end.moved ? 'near' : 'next to'} ${end.label}`
  const { kind, x, y, place } = end
  if (kind === 'at') return place === undefined ? `Ends on (${x}, ${y})` : `Ends at ${place}`
  const parts = [x !== 0 && `${Math.abs(x)} ${x > 0 ? 'right' : 'left'}`, y !== 0 && `${Math.abs(y)} ${y > 0 ? 'down' : 'up'}`].filter(Boolean)
  return parts.length === 0 ? 'Ends where it started' : `Ends ${parts.join(', ')} of where it started`
}

function moveName(name: string) {
  const [first, ...rest] = name.split('_')
  return [first[0].toUpperCase() + first.slice(1), ...rest].join(' ')
}

function runSummary(run: Run, landmarks: readonly Landmark[]) {
  const goal = goalOf(run, landmarks)
  if (goal) return goal.kind === 'tile' ? `(${goal.at.x}, ${goal.at.y})` : goal.label
  const arrow = arrows[wayOf(run.name) ?? ''] ?? '·'
  return `${run.name.startsWith('face_') ? 'face ' : ''}${arrow}${run.count > 1 ? run.count : ''}`
}

function moveSummary(moves: readonly Move[], landmarks: readonly Landmark[]) {
  const runs = runsOf(moves)
  const shown = runs.slice(0, 5).map((run) => runSummary(run, landmarks))
  return `${shown.join(' › ')}${runs.length > shown.length ? ' …' : ''}` || 'No moves yet'
}

export {
  furthest,
  goalOf,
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
  type Goal,
  type Landmark,
  type Move,
  type Run,
  type Tile,
  type Travel,
}
