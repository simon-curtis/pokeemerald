import type { ProjectFiles } from './files'
import { LayoutTable } from './layouts'
import { BlockGrid } from './map-bin'

interface CensusReport {
  readonly layouts: number
  readonly cells: number
  readonly agreeing: number
  readonly collisionAgreeing: number
  readonly tiles: number
  readonly contested: number
}

type MovementTable = Readonly<Record<string, string>>

const primaryMetatiles = 512
const movementShift = 10
const movements = 64
const walkableGround = 3 << 2
const unseen = '..'
const contestedBelow = 0.9

class MovementCensus {
  private readonly tallies = new Map<string, Uint32Array[]>()
  private layouts = 0

  static async of(files: ProjectFiles) {
    const census = new MovementCensus()
    for (const layout of (await LayoutTable.load(files)).all) {
      const grid = BlockGrid.decode(await files.readBytes(layout.blockdata_filepath), layout.width, layout.height)
      census.count(grid.cells, layout.primary_tileset, layout.secondary_tileset)
    }
    return census
  }

  count(cells: Uint16Array, primary: string, secondary: string) {
    this.layouts++
    for (const cell of cells) {
      const metatile = cell & 0x3ff
      const [tileset, index] = metatile < primaryMetatiles ? [primary, metatile] : [secondary, metatile - primaryMetatiles]
      const tallies = this.tallies.get(tileset) ?? []
      this.tallies.set(tileset, tallies)
      tallies[index] ??= new Uint32Array(movements)
      tallies[index][cell >> movementShift]++
    }
  }

  get table(): MovementTable {
    const tilesets = [...this.tallies.keys()].sort()
    return Object.fromEntries(tilesets.map((tileset) => [tileset, this.usual(tileset)]))
  }

  get report(): CensusReport {
    const counted = [...this.tallies.values()]
      .flatMap((tallies) => tallies.filter(Boolean))
      .map((tally) => ({ total: sum(tally), top: tally[usualOf(tally)], sameCollision: Math.max(...walkableAndBlocked(tally)) }))
    return {
      layouts: this.layouts,
      cells: sum(counted.map((tile) => tile.total)),
      agreeing: sum(counted.map((tile) => tile.top)),
      collisionAgreeing: sum(counted.map((tile) => tile.sameCollision)),
      tiles: counted.length,
      contested: counted.filter((tile) => tile.top / tile.total < contestedBelow).length,
    }
  }

  private usual(tileset: string) {
    const tallies = this.tallies.get(tileset) ?? []
    return Array.from(tallies, (tally) => (tally ? usualOf(tally).toString(16).padStart(2, '0') : unseen)).join('')
  }
}

function blocked(movement: number) {
  return (movement & 3) !== 0
}

function walkableAndBlocked(tally: Uint32Array) {
  const counts = [0, 0]
  tally.forEach((count, movement) => (counts[Number(blocked(movement))] += count))
  return counts
}

function usualOf(tally: Uint32Array) {
  const [walkable, blockedCount] = walkableAndBlocked(tally)
  const wanted = blockedCount > walkable
  return tally.reduce((best, count, movement) => (blocked(movement) === wanted && (best < 0 || count > tally[best]) ? movement : best), -1)
}

function sum(values: Iterable<number>) {
  let total = 0
  for (const value of values) total += value
  return total
}

class UsualMovement {
  constructor(private readonly table: MovementTable) {}

  forPair(primary: string, secondary: string, secondaryCount: number) {
    return [...this.of(primary, primaryMetatiles), ...this.of(secondary, secondaryCount)]
  }

  private of(tileset: string, count: number) {
    const encoded = this.table[tileset] ?? ''
    return Array.from({ length: count }, (_, index) => {
      const entry = encoded.slice(index * 2, index * 2 + 2)
      return entry === '' || entry === unseen ? walkableGround : Number.parseInt(entry, 16)
    })
  }
}

export { MovementCensus, UsualMovement, walkableGround, type CensusReport, type MovementTable }
