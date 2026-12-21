import { layerValue, type CellChange, type Grid, type Region } from './cells'
import { GroundPuzzle, joining, plain, type TileFacts } from './ground'

interface Shift {
  readonly dx: number
  readonly dy: number
}

interface Covered {
  readonly original: number
  readonly written: number
  readonly by: Region
}

type Beneath = ReadonlyMap<number, Covered>

const commonShare = 0.15
const sceneryRepeats = 12
const tidyReach = 2

function within(region: Region, x: number, y: number) {
  return x >= region.x && y >= region.y && x < region.x + region.width && y < region.y + region.height
}

function shifted(region: Region, { dx, dy }: Shift): Region {
  return { ...region, x: region.x + dx, y: region.y + dy }
}

function keptInside(grid: Grid, region: Region, { dx, dy }: Shift): Shift {
  return {
    dx: Math.min(grid.width - region.width - region.x, Math.max(-region.x, dx)),
    dy: Math.min(grid.height - region.height - region.y, Math.max(-region.y, dy)),
  }
}

function tally(values: Iterable<number>) {
  const counts = new Map<number, number>()
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  return counts
}

function mostCommon(counts: ReadonlyMap<number, number>) {
  return [...counts].reduce((best, entry) => (entry[1] > best[1] ? entry : best))[0]
}

function around(grid: Grid, region: Region, reach: number) {
  const spots: { x: number; y: number; index: number; cell: number }[] = []
  for (let y = Math.max(0, region.y - reach); y < Math.min(grid.height, region.y + region.height + reach); y++)
    for (let x = Math.max(0, region.x - reach); x < Math.min(grid.width, region.x + region.width + reach); x++)
      if (!within(region, x, y)) spots.push({ x, y, index: y * grid.width + x, cell: grid.cells[y * grid.width + x] })
  return spots
}

function walkable(cell: number, { overhead, movement }: TileFacts) {
  const metatile = layerValue(cell, 'metatile')
  return layerValue(cell, 'collision') === 0 && ((movement[metatile] ?? 0) & 3) === 0 && !overhead.has(metatile)
}

function sameRegion(a: Region, b: Region) {
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height
}

function groundAround(grid: Grid, region: Region, facts: TileFacts): (x: number, y: number) => number {
  const edge = around(grid, region, 1)
  if (edge.length === 0) return () => mostCommon(tally(grid.cells))
  if (embedded(grid, region, facts)) return (x, y) => continued(grid, region, facts, x, y)
  const ground = edge.filter(({ cell }) => walkable(cell, facts))
  const counts = tally(ground.map(({ cell }) => cell))
  const usual = mostCommon(counts)
  const common = ground.filter(
    ({ cell }) => counts.get(cell)! >= Math.max(2, ground.length * commonShare) && plain(facts.neighbors, layerValue(cell, 'metatile')),
  )
  return (x, y) =>
    common.reduce((nearest, spot) => (distance(spot, x, y) < distance(nearest, x, y) ? spot : nearest), { x: Infinity, y: Infinity, cell: usual }).cell
}

function embedded(grid: Grid, region: Region, facts: TileFacts) {
  const edge = around(grid, region, 1)
  return edge.filter(({ cell }) => walkable(cell, facts)).length * 2 < edge.length
}

const outward = [
  { side: 'left', dx: -1, dy: 0 },
  { side: 'right', dx: 1, dy: 0 },
  { side: 'above', dx: 0, dy: -1 },
  { side: 'below', dx: 0, dy: 1 },
] as const

function continued(grid: Grid, region: Region, facts: TileFacts, x: number, y: number) {
  const inside = (column: number, row: number) => column >= 0 && row >= 0 && column < grid.width && row < grid.height
  const fixed = outward.flatMap(({ side, dx, dy }) =>
    inside(x + dx, y + dy) && !within(region, x + dx, y + dy) ? [{ side, tile: layerValue(grid.cells[(y + dy) * grid.width + x + dx], 'metatile') }] : [],
  )
  const alongside = tally(Array.from({ length: grid.width }, (_, column) => grid.cells[y * grid.width + column]))
  const fits = (cell: number) =>
    fixed.filter(({ side, tile }) => facts.neighbors[side].get(layerValue(cell, 'metatile'))?.has(tile)).length * grid.width + (alongside.get(cell) ?? 0)
  const reached = outward.flatMap(({ dx, dy }) => {
    let [column, row] = [x + dx, y + dy]
    while (within(region, column, row)) [column, row] = [column + dx, row + dy]
    return inside(column, row) ? [grid.cells[row * grid.width + column]] : []
  })
  return reached.reduce((best, cell) => (fits(cell) > fits(best) ? cell : best), reached[0] ?? grid.cells[y * grid.width + x])
}

function distance(spot: { x: number; y: number }, x: number, y: number) {
  return (spot.x - x) ** 2 + (spot.y - y) ** 2
}

function moved(grid: Grid, region: Region, shift: Shift, facts: TileFacts, beneath: Beneath = new Map()) {
  return relocated(grid, region, shifted(region, shift), facts, beneath)
}

function cleared(grid: Grid, region: Region, facts: TileFacts, beneath: Beneath = new Map()) {
  return relocated(grid, region, nowhere, facts, beneath)
}

const nowhere: Region = { x: 0, y: 0, width: 0, height: 0 }

function relocated(grid: Grid, region: Region, target: Region, facts: TileFacts, beneath: Beneath): CellChange[] {
  const shift = { dx: target.x - region.x, dy: target.y - region.y }
  const ground = groundAround(grid, region, facts)
  const covered = (index: number) => {
    const under = beneath.get(index)
    return under && under.written === grid.cells[index] && sameRegion(under.by, region) ? under.original : undefined
  }
  const placed = { ...grid, cells: grid.cells.slice() }
  const left = new Map<number, number>()
  for (let y = region.y; y < region.y + region.height; y++)
    for (let x = region.x; x < region.x + region.width; x++)
      if (!within(target, x, y)) left.set(y * grid.width + x, covered(y * grid.width + x) ?? ground(x, y))
  for (const [index, cell] of left) placed.cells[index] = cell
  for (let y = target.y; y < target.y + target.height; y++)
    for (let x = target.x; x < target.x + target.width; x++) placed.cells[y * grid.width + x] = grid.cells[(y - shift.dy) * grid.width + x - shift.dx]

  const beside = around(placed, region, tidyReach).filter(({ x, y }) => !within(target, x, y))
  const uncovered = beside.flatMap(({ index }) => (covered(index) === undefined ? [] : [[index, covered(index)!] as const]))
  const stranded = beside
    .filter(({ index, cell }) => covered(index) === undefined && walkable(cell, facts) && joining(facts.neighbors, layerValue(cell, 'metatile')))
    .map(({ index, cell }) => [index, cell] as const)
  const leaving = embedded(grid, region, facts) ? uncovered : [...left, ...stranded, ...uncovered]
  redraw(placed, new Map(leaving), facts, new Set([...stranded, ...uncovered].map(([index]) => index)))
  const arriving = around(placed, target, tidyReach).filter(({ cell }) => walkable(cell, facts))
  redraw(placed, new Map(arriving.map(({ index, cell }) => [index, cell])), facts)
  return Array.from(placed.cells, (cell, index) => ({ index, before: grid.cells[index], after: cell })).filter((change) => change.before !== change.after)
}

function obstructed(grid: Grid, region: Region, shift: Shift, facts: TileFacts) {
  const target = shifted(region, shift)
  const surrounding = new Set(around(grid, region, 1).map(({ cell }) => layerValue(cell, 'metatile')))
  return around(grid, region, Math.max(Math.abs(shift.dx), Math.abs(shift.dy))).some(
    ({ x, y, cell }) => within(target, x, y) && !walkable(cell, facts) && !surrounding.has(layerValue(cell, 'metatile')),
  )
}

function redraw(grid: Grid, wanted: ReadonlyMap<number, number>, facts: TileFacts, replaceable?: ReadonlySet<number>) {
  for (const [index, cell] of new GroundPuzzle(grid, [...wanted.keys()], wanted, facts, replaceable).solve() ?? wanted) grid.cells[index] = cell
}

function remembered(beneath: Beneath, grid: Grid, changes: readonly CellChange[], from: Region, shift: Shift): Beneath {
  const target = shifted(from, shift)
  const next = new Map(beneath)
  for (const { index, before, after } of changes) {
    const [x, y] = [index % grid.width, Math.floor(index / grid.width)]
    const earlier = beneath.get(index)
    next.delete(index)
    const arriving = within(target, x, y) || (!within(from, x, y) && within(grown(target, tidyReach), x, y))
    if (arriving) next.set(index, { original: earlier?.written === before ? earlier.original : before, written: after, by: target })
  }
  return next
}

function grown(region: Region, by: number): Region {
  return { x: region.x - by, y: region.y - by, width: region.width + by * 2, height: region.height + by * 2 }
}

interface Standing {
  readonly id: string
  readonly x: number
  readonly y: number
}

function lifted(events: readonly Standing[], from: Region, shift: Shift, bystanders: ReadonlySet<string>) {
  const target = shifted(from, shift)
  const marked = ({ id, x, y }: Standing) => `${id}@${x},${y}`
  const carried = events.filter((event) => within(from, event.x, event.y) && !bystanders.has(marked(event)))
  const riding = new Set(carried.map(({ id }) => id))
  const covered = events.filter((event) => !riding.has(event.id) && within(target, event.x, event.y))
  return { carried: carried.map(({ id }) => id), bystanders: new Set(covered.map(marked)) }
}

function structureAt(grid: Grid, facts: TileFacts, x: number, y: number): Region | null {
  const repeats = tally(Array.from(grid.cells, (cell) => layerValue(cell, 'metatile')))
  const solid = (column: number, row: number) => {
    if (column < 0 || row < 0 || column >= grid.width || row >= grid.height) return false
    const cell = grid.cells[row * grid.width + column]
    const metatile = layerValue(cell, 'metatile')
    return repeats.get(metatile)! <= sceneryRepeats && !walkable(cell, facts)
  }
  const built = (column: number, row: number) => solid(column, row) || (solid(column - 1, row) && solid(column + 1, row) && solid(column, row - 1))
  const all = (region: Region) =>
    Array.from({ length: region.width * region.height }, (_, index) =>
      built(region.x + (index % region.width), region.y + Math.floor(index / region.width)),
    ).every(Boolean)
  if (!built(x, y)) return null
  let found: Region = { x, y, width: 1, height: 1 }
  for (let grown = true; grown;) {
    grown = false
    for (const side of sides) {
      const [next, strip] = side(found)
      if (!all(strip)) continue
      found = next
      grown = true
    }
  }
  return found
}

const sides: readonly ((region: Region) => [grown: Region, strip: Region])[] = [
  (region) => [
    { ...region, x: region.x - 1, width: region.width + 1 },
    { ...region, x: region.x - 1, width: 1 },
  ],
  (region) => [
    { ...region, width: region.width + 1 },
    { ...region, x: region.x + region.width, width: 1 },
  ],
  (region) => [
    { ...region, y: region.y - 1, height: region.height + 1 },
    { ...region, y: region.y - 1, height: 1 },
  ],
  (region) => [
    { ...region, height: region.height + 1 },
    { ...region, y: region.y + region.height, height: 1 },
  ],
]

export { cleared, keptInside, lifted, moved, obstructed, remembered, shifted, structureAt, within, type Beneath, type Shift }
