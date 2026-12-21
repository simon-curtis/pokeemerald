import type { ProjectFiles } from './files'
import { LayoutTable } from './layouts'
import { BlockGrid } from './map-bin'

interface NeighborPairs {
  readonly right: readonly number[]
  readonly below: readonly number[]
}

type NeighborTable = Readonly<Record<string, NeighborPairs>>

const primaryMetatiles = 512
const metatiles = 1024

class NeighborCensus {
  private readonly tallies = new Map<string, { right: Map<number, number>; below: Map<number, number> }>()

  static async of(files: ProjectFiles) {
    const census = new NeighborCensus()
    for (const layout of (await LayoutTable.load(files)).all) {
      const grid = BlockGrid.decode(await files.readBytes(layout.blockdata_filepath), layout.width, layout.height)
      census.count(grid.cells, layout.width, layout.primary_tileset, layout.secondary_tileset)
    }
    return census
  }

  count(cells: Uint16Array, width: number, primary: string, secondary: string) {
    const tile = (index: number) => cells[index] & 0x3ff
    const seen = (direction: 'right' | 'below', first: number, second: number) => {
      const owner = first < primaryMetatiles && second < primaryMetatiles ? primary : secondary
      const tally = this.tallies.get(owner) ?? { right: new Map(), below: new Map() }
      this.tallies.set(owner, tally)
      tally[direction].set(first * metatiles + second, (tally[direction].get(first * metatiles + second) ?? 0) + 1)
    }
    for (let index = 0; index < cells.length; index++) {
      if (index % width < width - 1) seen('right', tile(index), tile(index + 1))
      if (index + width < cells.length) seen('below', tile(index), tile(index + width))
    }
  }

  get table(): NeighborTable {
    const listed = (tally: ReadonlyMap<number, number>) =>
      [...tally.keys()].sort((a, b) => a - b).flatMap((pair) => [Math.floor(pair / metatiles), pair % metatiles])
    const tilesets = [...this.tallies.keys()].sort()
    return Object.fromEntries(
      tilesets.map((tileset) => [tileset, { right: listed(this.tallies.get(tileset)!.right), below: listed(this.tallies.get(tileset)!.below) }]),
    )
  }
}

class UsualNeighbors {
  constructor(private readonly table: NeighborTable) {}

  forPair(primary: string, secondary: string): NeighborPairs {
    const [first, second] = [this.table[primary], this.table[secondary]]
    return { right: [...(first?.right ?? []), ...(second?.right ?? [])], below: [...(first?.below ?? []), ...(second?.below ?? [])] }
  }
}

export { NeighborCensus, UsualNeighbors, type NeighborPairs, type NeighborTable }
