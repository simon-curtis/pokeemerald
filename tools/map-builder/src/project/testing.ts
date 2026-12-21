import { cp, mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { DiskFiles } from './files'

const fixtureRoot = resolve(import.meta.dir, '../../fixtures/engine')
const fixture = new DiskFiles(fixtureRoot)
const corpus = new DiskFiles(resolve(process.env.MAP_BUILDER_CORPUS ?? join(import.meta.dir, '../../../..')))

async function fixtureCopy() {
  const root = await mkdtemp(join(tmpdir(), 'map-builder-'))
  await cp(fixtureRoot, root, { recursive: true })
  return new DiskFiles(root)
}

export { corpus, fixture, fixtureCopy }
