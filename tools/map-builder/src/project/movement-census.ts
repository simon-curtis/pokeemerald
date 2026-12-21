import { writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { DiskFiles } from './files'
import { MovementCensus } from './movement'

const [tree] = process.argv.slice(2)
if (!tree) {
  console.error('Usage: bun run movement-census <game tree with its maps>')
  process.exit(1)
}

const census = await MovementCensus.of(new DiskFiles(resolve(tree)))
await writeFile(join(import.meta.dir, 'usual-movement.json'), `${JSON.stringify(census.table, null, 2)}\n`)
const { layouts, cells, agreeing, collisionAgreeing, tiles, contested } = census.report
const percent = (part: number) => `${((part / cells) * 100).toFixed(1)}%`
console.log(`${layouts} layouts, ${cells} cells, ${tiles} tiles`)
console.log(`${percent(collisionAgreeing)} of cells have their tile's usual collision, ${percent(agreeing)} its usual collision and elevation`)
console.log(`${contested} tiles are painted with their usual movement less than nine times in ten`)
