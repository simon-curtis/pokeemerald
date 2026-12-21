import { cp, mkdir, mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { DiskFiles } from './files'

const repositoryRoot = resolve(import.meta.dir, '../../../..')
const repository = new DiskFiles(repositoryRoot)

async function projectCopy(...paths: string[]) {
  const root = await mkdtemp(join(tmpdir(), 'map-builder-'))
  for (const path of paths) {
    await mkdir(dirname(join(root, path)), { recursive: true })
    await cp(join(repositoryRoot, path), join(root, path), { recursive: true })
  }
  return new DiskFiles(root)
}

async function fixtureCopy() {
  const root = await mkdtemp(join(tmpdir(), 'map-builder-'))
  await cp(resolve(import.meta.dir, '../../fixtures/engine'), root, { recursive: true })
  return new DiskFiles(root)
}

export { fixtureCopy, projectCopy, repository, repositoryRoot }
