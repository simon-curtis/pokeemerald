type CellLayer = 'metatile' | 'collision' | 'elevation'

interface CellChange {
  readonly index: number
  readonly before: number
  readonly after: number
}

interface Stamp {
  readonly width: number
  readonly height: number
  readonly cells: readonly number[]
}

interface Region {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

interface Grid {
  readonly width: number
  readonly height: number
  readonly cells: Uint16Array
}

const layers: Readonly<Record<CellLayer, { shift: number; mask: number }>> = {
  metatile: { shift: 0, mask: 0x03ff },
  collision: { shift: 10, mask: 0x0c00 },
  elevation: { shift: 12, mask: 0xf000 },
}

const allLayers: readonly CellLayer[] = ['metatile', 'collision', 'elevation']

function layerValue(cell: number, layer: CellLayer) {
  return (cell & layers[layer].mask) >> layers[layer].shift
}

function withLayer(cell: number, layer: CellLayer, value: number) {
  const { shift, mask } = layers[layer]
  return (cell & ~mask) | ((value << shift) & mask)
}

function merged(cell: number, source: number, painted: readonly CellLayer[]) {
  return painted.reduce((result, layer) => withLayer(result, layer, layerValue(source, layer)), cell)
}

function regionBetween(ax: number, ay: number, bx: number, by: number): Region {
  return { x: Math.min(ax, bx), y: Math.min(ay, by), width: Math.abs(ax - bx) + 1, height: Math.abs(ay - by) + 1 }
}

function clipped(grid: Grid, region: Region): Region {
  const x = Math.max(0, region.x)
  const y = Math.max(0, region.y)
  return {
    x,
    y,
    width: Math.max(0, Math.min(grid.width, region.x + region.width) - x),
    height: Math.max(0, Math.min(grid.height, region.y + region.height) - y),
  }
}

function changesFor(grid: Grid, targets: Iterable<readonly [index: number, source: number]>, painted: readonly CellLayer[]) {
  const changes: CellChange[] = []
  for (const [index, source] of targets) {
    const before = grid.cells[index]
    const after = merged(before, source, painted)
    if (after !== before) changes.push({ index, before, after })
  }
  return changes
}

function stampAt(grid: Grid, stamp: Stamp, x: number, y: number, painted: readonly CellLayer[]) {
  return tiled(grid, stamp, { x, y, width: stamp.width, height: stamp.height }, painted)
}

function tiled(grid: Grid, stamp: Stamp, region: Region, painted: readonly CellLayer[]) {
  const area = clipped(grid, region)
  const targets: [number, number][] = []
  for (let row = area.y; row < area.y + area.height; row++) {
    for (let column = area.x; column < area.x + area.width; column++) {
      const source = stamp.cells[((row - region.y) % stamp.height) * stamp.width + ((column - region.x) % stamp.width)]
      targets.push([row * grid.width + column, source])
    }
  }
  return changesFor(grid, targets, painted)
}

function flooded(grid: Grid, stamp: Stamp, x: number, y: number, painted: readonly CellLayer[]) {
  if (x < 0 || y < 0 || x >= grid.width || y >= grid.height) return []
  const matches = (cell: number) => painted.every((layer) => layerValue(cell, layer) === layerValue(grid.cells[y * grid.width + x], layer))
  const seen = new Uint8Array(grid.cells.length)
  const pending = [y * grid.width + x]
  const targets: [number, number][] = []
  for (let index = pending.pop(); index !== undefined; index = pending.pop()) {
    if (seen[index] || !matches(grid.cells[index])) continue
    seen[index] = 1
    const [column, row] = [index % grid.width, Math.floor(index / grid.width)]
    const offsetX = (((column - x) % stamp.width) + stamp.width) % stamp.width
    const offsetY = (((row - y) % stamp.height) + stamp.height) % stamp.height
    targets.push([index, stamp.cells[offsetY * stamp.width + offsetX]])
    if (column > 0) pending.push(index - 1)
    if (column < grid.width - 1) pending.push(index + 1)
    if (row > 0) pending.push(index - grid.width)
    if (row < grid.height - 1) pending.push(index + grid.width)
  }
  return changesFor(grid, targets, painted)
}

function copied(grid: Grid, region: Region): Stamp {
  const area = clipped(grid, region)
  const cells = Array.from(
    { length: area.width * area.height },
    (_, index) => grid.cells[(area.y + Math.floor(index / area.width)) * grid.width + area.x + (index % area.width)],
  )
  return { width: area.width, height: area.height, cells }
}

function applied(cells: Uint16Array, changes: readonly CellChange[], direction: 'after' | 'before') {
  const next = cells.slice()
  for (const change of changes) next[change.index] = change[direction]
  return next
}

function combined(earlier: readonly CellChange[], later: readonly CellChange[]) {
  const byIndex = new Map(earlier.map((change) => [change.index, change]))
  for (const change of later)
    byIndex.set(change.index, { index: change.index, before: byIndex.get(change.index)?.before ?? change.before, after: change.after })
  return [...byIndex.values()].filter((change) => change.before !== change.after)
}

export {
  allLayers,
  applied,
  clipped,
  combined,
  copied,
  flooded,
  layerValue,
  regionBetween,
  stampAt,
  tiled,
  withLayer,
  type CellChange,
  type CellLayer,
  type Grid,
  type Region,
  type Stamp,
}
