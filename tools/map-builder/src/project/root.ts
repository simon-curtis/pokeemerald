import { stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'

class NoProjectError extends Error {
  constructor(start: string) {
    super(`No pokeemerald project found at or above ${start}`)
  }
}

const markers = ['Makefile', 'data/maps/map_groups.json']

async function isProjectRoot(directory: string) {
  const found = await Promise.all(
    markers.map((path) =>
      stat(join(directory, path)).then(
        () => true,
        () => false,
      ),
    ),
  )
  return found.every(Boolean)
}

async function findProjectRoot(start: string, directory = start): Promise<string> {
  if (await isProjectRoot(directory)) return directory
  if (dirname(directory) === directory) throw new NoProjectError(start)
  return findProjectRoot(start, dirname(directory))
}

export { findProjectRoot, NoProjectError }
