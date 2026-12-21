import { writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { DiskFiles } from './files'
import { NeighborCensus } from './neighbors'

const [tree] = process.argv.slice(2)
if (!tree) {
  console.error('Usage: bun run neighbor-census <game tree with its maps>')
  process.exit(1)
}

const { table } = await NeighborCensus.of(new DiskFiles(resolve(tree)))
const lines = Object.entries(table).map(([tileset, pairs]) => `  ${JSON.stringify(tileset)}: ${JSON.stringify(pairs)}`)
await writeFile(join(import.meta.dir, 'usual-neighbors.json'), `{\n${lines.join(',\n')}\n}\n`)
const pairs = Object.values(table).reduce((total, tileset) => total + (tileset.right.length + tileset.below.length) / 2, 0)
console.log(`${Object.keys(table).length} tilesets, ${pairs} pairs of tiles seen side by side or stacked`)
