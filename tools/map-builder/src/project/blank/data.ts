import type { ProjectFiles } from '../files'
import { readJson, writeJson } from '../json'

const wildPath = 'src/data/wild_encounters.json'
const trainersPath = 'src/data/trainers.h'
const partiesPath = 'src/data/trainer_parties.h'
const opponentsPath = 'include/constants/opponents.h'
const sectionsPath = 'src/data/region_map/region_map_sections.json'
const sectionRangesPath = 'src/data/region_map/region_map_sections.constants.json.txt'
const regionLayoutPath = 'src/data/region_map/region_map_layout.h'
const healPath = 'src/data/heal_locations.json'

const noTrainer = /^ {4}\[TRAINER_NONE\] =\n {4}\{\n[\s\S]*?\n {4}\},\n/m
const trainerId = /^#define (TRAINER_[A-Z0-9_]+)\s+\d+$/
const kantoStart = /#define KANTO_MAPSEC_START\s+(\w+)/
const kantoEnd = /#define KANTO_MAPSEC_END\s+(\w+)/
const regionRow = /^ {4}\{(.*)\},$/gm
const regionCell = { x: 4, y: 11 }

type WildDocument = { wild_encounter_groups: { for_maps?: boolean; encounters: unknown[]; [field: string]: unknown }[] }
type Section = { id: string; name?: string; x?: number; y?: number; width?: number; height?: number; [field: string]: unknown }
type HealLocation = { id: string; map: string; x: number; y: number }

interface Anchor {
  readonly mapId: string
  readonly sectionId: string
  readonly healId: string
  readonly displayName: string
  readonly x: number
  readonly y: number
}

class EngineDataError extends Error {}

async function emptyWildEncounters(files: ProjectFiles) {
  const document = await readJson<WildDocument>(files, wildPath)
  const groups = document.wild_encounter_groups.map((group) => (group.for_maps ? { ...group, encounters: [] } : group))
  await writeJson(files, wildPath, { ...document, wild_encounter_groups: groups })
}

async function emptyTrainers(files: ProjectFiles) {
  const none = noTrainer.exec(await files.readText(trainersPath))
  if (!none) throw new EngineDataError(`${trainersPath} has no TRAINER_NONE entry`)
  await files.writeText(trainersPath, `const struct Trainer gTrainers[TRAINERS_COUNT] = {\n${none[0]}};\n`)
  await files.writeText(partiesPath, '')
}

async function dropUnusedTrainerIds(files: ProjectFiles, words: ReadonlySet<string>) {
  const lines = (await files.readText(opponentsPath)).split('\n')
  const kept = lines.filter((line) => {
    const id = trainerId.exec(line)?.[1]
    return id === undefined || id === 'TRAINER_NONE' || words.has(id)
  })
  await files.writeText(opponentsPath, kept.join('\n'))
  return lines.length - kept.length
}

async function blankRegionMap(files: ProjectFiles, anchor: Anchor) {
  const ranges = await files.readText(sectionRangesPath)
  const [first, last] = [kantoStart.exec(ranges)?.[1], kantoEnd.exec(ranges)?.[1]]
  const document = await readJson<{ map_sections: Section[] }>(files, sectionsPath)
  const ids = document.map_sections.map((section) => section.id)
  const [from, to] = [ids.indexOf(first ?? ''), ids.indexOf(last ?? '')]
  if (from < 0 || to < from) throw new EngineDataError(`${sectionsPath} does not hold the section range named in ${sectionRangesPath}`)
  const slots = document.map_sections.map((section, index): Section => (index >= from && index <= to ? section : { id: section.id }))
  const home: Section = { id: anchor.sectionId, name: anchor.displayName, ...regionCell, width: 1, height: 1 }
  await writeJson(files, sectionsPath, { ...document, map_sections: [...slots, home] })

  const layout = await files.readText(regionLayoutPath)
  let row = 0
  const blanked = layout.replace(regionRow, (_, cells: string) => {
    const width = cells.split(',').length
    const names = Array.from({ length: width }, (_, column) => (column === regionCell.x && row === regionCell.y ? anchor.sectionId : 'MAPSEC_NONE'))
    row += 1
    return `    {${names.join(', ')}},`
  })
  if (row <= regionCell.y) throw new EngineDataError(`${regionLayoutPath} has fewer rows than expected`)
  await files.writeText(regionLayoutPath, blanked)
}

async function anchorHealLocations(files: ProjectFiles, anchor: Anchor) {
  const document = await readJson<{ heal_locations: HealLocation[] }>(files, healPath)
  const here = { map: anchor.mapId, x: anchor.x, y: anchor.y }
  const slots = document.heal_locations.map(({ id }): HealLocation => ({ id, ...here }))
  await writeJson(files, healPath, { ...document, heal_locations: [{ id: anchor.healId, ...here }, ...slots] })
  return slots.length
}

export { anchorHealLocations, blankRegionMap, dropUnusedTrainerIds, emptyTrainers, emptyWildEncounters, EngineDataError, type Anchor }
