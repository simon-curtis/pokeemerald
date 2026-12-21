import { layerValue, type CellChange, type Grid, type Region } from './cells'
import { GroundPuzzle, type TileFacts } from './ground'

interface Shift {
  readonly dx: number
  readonly dy: number
}

const commonShare = 0.15
const sceneryRepeats = 12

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

function edgeAround(grid: Grid, region: Region) {
  const edge: { x: number; y: number; cell: number }[] = []
  for (let y = Math.max(0, region.y - 1); y <= Math.min(grid.height - 1, region.y + region.height); y++)
    for (let x = Math.max(0, region.x - 1); x <= Math.min(grid.width - 1, region.x + region.width); x++)
      if (!within(region, x, y)) edge.push({ x, y, cell: grid.cells[y * grid.width + x] })
  return edge
}

function groundAround(grid: Grid, region: Region): (x: number, y: number) => number {
  const edge = edgeAround(grid, region)
  if (edge.length === 0) return () => mostCommon(tally(grid.cells))
  const walkable = edge.filter(({ cell }) => layerValue(cell, 'collision') === 0)
  const ground = walkable.length > 0 ? walkable : edge
  const counts = tally(ground.map(({ cell }) => cell))
  const usual = mostCommon(counts)
  const common = ground.filter(({ cell }) => counts.get(cell)! >= Math.max(2, ground.length * commonShare))
  return (x, y) =>
    common.reduce((nearest, spot) => (distance(spot, x, y) < distance(nearest, x, y) ? spot : nearest), { x: Infinity, y: Infinity, cell: usual }).cell
}

function distance(spot: { x: number; y: number }, x: number, y: number) {
  return (spot.x - x) ** 2 + (spot.y - y) ** 2
}

function moved(grid: Grid, region: Region, shift: Shift, facts: TileFacts): CellChange[] {
  const target = shifted(region, shift)
  const ground = groundAround(grid, region)
  const after = new Map<number, number>()
  const nearest = new Map<number, number>()
  for (let y = region.y; y < region.y + region.height; y++)
    for (let x = region.x; x < region.x + region.width; x++) {
      if (!within(target, x, y)) nearest.set(y * grid.width + x, ground(x, y))
      after.set((y + shift.dy) * grid.width + x + shift.dx, grid.cells[y * grid.width + x])
    }
  const placed = { ...grid, cells: grid.cells.slice() }
  for (const [index, cell] of after) placed.cells[index] = cell
  for (const [index, cell] of new GroundPuzzle(placed, [...nearest.keys()], nearest, facts).solve() ?? nearest) after.set(index, cell)
  return [...after].map(([index, cell]) => ({ index, before: grid.cells[index], after: cell })).filter((change) => change.before !== change.after)
}

function structureAt(grid: Grid, { overhead }: TileFacts, x: number, y: number): Region | null {
  const repeats = tally(Array.from(grid.cells, (cell) => layerValue(cell, 'metatile')))
  const solid = (column: number, row: number) => {
    if (column < 0 || row < 0 || column >= grid.width || row >= grid.height) return false
    const cell = grid.cells[row * grid.width + column]
    const metatile = layerValue(cell, 'metatile')
    return repeats.get(metatile)! <= sceneryRepeats && (layerValue(cell, 'collision') !== 0 || overhead.has(metatile))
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

export { keptInside, moved, shifted, structureAt, within, type Shift }
