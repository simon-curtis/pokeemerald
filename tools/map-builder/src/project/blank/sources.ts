import type { ProjectFiles } from '../files'

const treeDirectories = ['src', 'include', 'data', 'asm']
const textExtensions = ['.c', '.h', '.s', '.inc', '.json', '.txt']
const generated: ReadonlySet<string> = new Set([
  'include/constants/map_groups.h',
  'include/constants/layouts.h',
  'include/constants/map_event_ids.h',
  'include/constants/wild_encounter.h',
  'include/constants/region_map_sections.h',
  'include/constants/heal_locations.h',
  'src/data/wild_encounters.h',
  'src/data/heal_locations.h',
  'src/data/region_map/region_map_entries.h',
  'data/maps/connections.inc',
  'data/maps/groups.inc',
  'data/maps/events.inc',
  'data/maps/headers.inc',
  'data/layouts/layouts.inc',
  'data/layouts/layouts_table.inc',
])
const identifier = /[A-Za-z_][A-Za-z0-9_]*/g
const readsAtOnce = 256

async function textPaths(files: ProjectFiles) {
  const listed = await Promise.all(treeDirectories.map((directory) => files.walk(directory)))
  return listed.flat().filter((path) => !generated.has(path) && textExtensions.some((extension) => path.endsWith(extension)))
}

async function readTexts(files: ProjectFiles, paths: readonly string[]) {
  const texts = new Map<string, string>()
  for (let start = 0; start < paths.length; start += readsAtOnce) {
    const batch = paths.slice(start, start + readsAtOnce)
    const contents = await Promise.all(batch.map((path) => files.readText(path)))
    batch.forEach((path, index) => texts.set(path, contents[index]))
  }
  return texts
}

function wordsOf(texts: Iterable<string>) {
  const words = new Set<string>()
  for (const text of texts) for (const word of text.match(identifier) ?? []) words.add(word)
  return words
}

export { readTexts, textPaths, wordsOf }
