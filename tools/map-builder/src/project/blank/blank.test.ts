import { expect, test } from 'bun:test'
import type { ProjectFiles } from '../files'
import { readJson } from '../json'
import { Project } from '../project'
import { fixtureCopy, projectCopy, repository } from '../testing'
import { BlankProject, BlankProjectError, type BlankProjectRequest } from './blank'
import { EnginePatchError } from './engine'

const request: BlankProjectRequest = {
  map: 'FirstTown',
  width: 8,
  height: 6,
  primaryTileset: 'gTileset_General',
  secondaryTileset: 'gTileset_Petalburg',
  x: 3,
  y: 2,
}
const labelDefinition = /^([A-Za-z_][A-Za-z0-9_]*)::?/gm
const scriptInclude = /^\t\.include "(data\/(?:maps|scripts|text)\/[^"]+)"$/gm

async function blank() {
  const files = await fixtureCopy()
  return { files, report: await new BlankProject(files).create(request) }
}

async function scriptTexts(files: ProjectFiles) {
  const index = await files.readText('data/event_scripts.s')
  const included = [...index.matchAll(scriptInclude)].map((match) => match[1])
  return [index, ...(await Promise.all(included.map((path) => files.readText(path))))]
}

test('every map is replaced by one first map behind a reserved group', async () => {
  const { files, report } = await blank()
  expect(await files.list('data/maps')).toEqual(['FirstTown', 'map_groups.json'])
  expect(await files.list('data/layouts')).toEqual(['EngineSlot', 'FirstTown', 'layouts.json'])
  expect(await readJson<unknown>(files, 'data/maps/map_groups.json')).toEqual({
    group_order: ['gMapGroup_EngineReserved', 'gMapGroup_World'],
    gMapGroup_EngineReserved: [],
    gMapGroup_World: ['FirstTown'],
    connections_include_order: [],
  })
  const view = await new Project(files).mapView('FirstTown')
  expect([view.layout.width, view.layout.height, view.map.region_map_section]).toEqual([8, 6, 'MAPSEC_FIRST_TOWN'])
  expect(report.removed).toMatchObject({ maps: 3, layouts: 2, mapScripts: 3 })
})

test('names the engine still uses become slots that mirror their old group and number', async () => {
  const { files, report } = await blank()
  const maps = await files.readText('include/constants/engine_map_slots.h')
  expect(maps).toContain('    MAP_TOWN_A = (0 | (64 << 8)),\n    MAP_ROUTE_B = (1 | (64 << 8)),\n};')
  expect(maps).not.toContain('MAP_HOUSE_C')
  expect(maps).toContain('#define ENGINE_FIRST_USER_MAP_GROUP 1')
  expect(await files.readText('include/constants/engine_event_id_slots.h')).toContain('#define LOCALID_TOWN_A_EXTRA 3\n#define LOCALID_TOWN_A_GUIDE 2')
  const layouts = await readJson<{ layouts: { id: string; width: number; blockdata_filepath: string }[] }>(files, 'data/layouts/layouts.json')
  expect(layouts.layouts.map((layout) => layout.id)).toEqual(['LAYOUT_HOUSE_C', 'LAYOUT_FIRST_TOWN'])
  expect(layouts.layouts[0]).toMatchObject({ width: 1, blockdata_filepath: 'data/layouts/EngineSlot/map.bin' })
  expect(report.slots).toEqual({ maps: 2, layouts: 1, localIds: 2, scriptLabels: 4, healLocations: 1 })
})

test('the engine headers and the warp code are wired to the slots', async () => {
  const { files } = await blank()
  expect(await files.readText('include/constants/maps.h')).toContain('#include "map_groups.h"\n#include "engine_map_slots.h"\n')
  expect(await files.readText('include/constants/event_objects.h')).toContain('#include "constants/engine_event_id_slots.h"\n')
  const overworld = await files.readText('src/overworld.c')
  expect(overworld).toContain('SetWarpData(&gSaveBlock1Ptr->location, ENGINE_FIRST_USER_MAP_GROUP, 0, WARP_ID_NONE, -1, -1);')
  expect(overworld.indexOf('static void SetWarpData(')).toBeLessThan(overworld.indexOf('void ApplyCurrentWarp(void)'))
  expect(overworld).toContain('        return gMapGroups[ENGINE_FIRST_USER_MAP_GROUP][0];\n    return gMapGroups[mapGroup][mapNum];')
})

test('scripts keep the toolkit and what the engine reaches, and stub the rest by kind', async () => {
  const { files, report } = await blank()
  expect(report.kept.sharedScripts).toEqual([
    'data/scripts/std_msgbox.inc',
    'data/scripts/pkmn_center_nurse.inc',
    'data/scripts/engine_feature.inc',
    'data/text/pkmn_center_nurse.inc',
  ])
  expect(report.removed.sharedScripts).toEqual(['data/scripts/new_game.inc', 'data/scripts/plot.inc', 'data/text/plot.inc'])
  expect(await files.exists('data/scripts/plot.inc')).toBe(false)
  expect(await files.readText('data/scripts/engine_slots.inc')).toBe(
    [
      'EventScript_ResetAllMapFlags::\n\tend\n',
      'TownA_EventScript_EngineHook::\n\tend\n',
      'TownA_Movement_Walk::\n\tstep_end\n',
      'TownA_Text_Guide::\n\t.string "$"\n',
    ].join('\n'),
  )
  const index = await files.readText('data/event_scripts.s')
  expect(index).toContain('gStdScripts_End::\n\t.include "data/maps/FirstTown/scripts.inc"\n\n\t.include "data/scripts/engine_slots.inc"\n')
  expect(index).not.toContain('TownA/scripts.inc')
})

test('story data is emptied and what the engine names points at the first map', async () => {
  const { files, report } = await blank()
  const wild = await readJson<{ wild_encounter_groups: { encounters: unknown[] }[] }>(files, 'src/data/wild_encounters.json')
  expect(wild.wild_encounter_groups.map((group) => group.encounters.length)).toEqual([0, 1])
  const trainers = await files.readText('src/data/trainers.h')
  expect(trainers).toStartWith('const struct Trainer gTrainers[TRAINERS_COUNT] = {\n    [TRAINER_NONE] =')
  expect(trainers).not.toContain('TRAINER_RIVAL')
  expect(await files.readText('src/data/trainer_parties.h')).toBe('')
  const opponents = await files.readText('include/constants/opponents.h')
  expect([opponents.includes('TRAINER_RIVAL'), opponents.includes('TRAINER_YOUNGSTER'), report.removed.trainerIds]).toEqual([true, false, 1])
  expect(await readJson<unknown>(files, 'src/data/heal_locations.json')).toEqual({
    heal_locations: [
      { id: 'HEAL_LOCATION_FIRST_TOWN', map: 'MAP_FIRST_TOWN', x: 3, y: 2 },
      { id: 'HEAL_LOCATION_TOWN_A', map: 'MAP_FIRST_TOWN', x: 3, y: 2 },
    ],
  })
  const sections = await readJson<{ map_sections: unknown[] }>(files, 'src/data/region_map/region_map_sections.json')
  expect(sections.map_sections).toEqual([
    { id: 'MAPSEC_TOWN_A' },
    { id: 'MAPSEC_PALLET_TOWN', name: 'PALLET TOWN' },
    { id: 'MAPSEC_SPECIAL_AREA', name: 'SPECIAL AREA' },
    { id: 'MAPSEC_ROUTE_B' },
    { id: 'MAPSEC_FIRST_TOWN', name: 'FIRST TOWN', x: 4, y: 11, width: 1, height: 1 },
  ])
  const named = (await files.readText('src/data/region_map/region_map_layout.h')).match(/MAPSEC_(?!NONE)\w+/g)
  expect(named).toEqual(['MAPSEC_FIRST_TOWN'])
})

test('flags and vars nothing names are freed, and numbered ranges stay whole', async () => {
  const { files, report } = await blank()
  const flags = await files.readText('include/constants/flags.h')
  expect(flags).toContain('#define FLAG_UNUSED_0x050   0x50 // Unused Flag\n#define FLAG_UNUSED_0x051   0x51 // Unused Flag\n')
  expect(flags).toContain('#define FLAG_UNUSED_0x1F6               (FLAG_HIDDEN_ITEMS_START + 0x02) // Unused Flag')
  for (const kept of ['FLAG_TEMP_1', 'FLAG_RANGE_1', 'FLAG_RANGE_2', 'FLAG_RANGE_3', 'FLAG_ALIASED', 'FLAG_BADGE01_GET', 'FLAG_SYS_KEPT'])
    expect(flags).toContain(`${kept} `)
  const vars = await files.readText('include/constants/vars.h')
  expect(vars).toContain('#define VAR_UNUSED_0x4011   0x4011 // Unused Var')
  for (const kept of ['VAR_TEMP_0', 'VAR_KEPT', 'VAR_0x8000']) expect(vars).toContain(`${kept} `)
  expect(report.freed).toEqual({ flags: 3, vars: 1 })
})

test('a new game starts on the first map and respawns there', async () => {
  const { files } = await blank()
  const header = await files.readText('include/new_game_config.h')
  expect(header).toContain('#define NEW_GAME_START_MAP MAP_FIRST_TOWN')
  expect(header).toContain('SetLastHealLocationWarp(HEAL_LOCATION_FIRST_TOWN);')
  expect(await new Project(files).newGame.read()).toMatchObject({ mode: 'custom', mapName: 'FirstTown', x: 3, y: 2, facing: 'south' })
})

test('creation is refused before anything changes when the request cannot work', async () => {
  const files = await fixtureCopy()
  const project = new BlankProject(files)
  expect(project.create({ ...request, x: 8 })).rejects.toThrow(BlankProjectError)
  expect(project.create({ ...request, primaryTileset: 'gTileset_Petalburg' })).rejects.toThrow(BlankProjectError)
  expect(project.create({ ...request, map: 'first town' })).rejects.toThrow()
  expect(await files.list('data/maps')).toContain('TownA')
  await project.create(request)
  expect(project.create(request)).rejects.toThrow('already blank')
})

test('an engine whose warp code differs is reported, not patched blindly', async () => {
  const files = await fixtureCopy()
  await files.writeText('src/overworld.c', (await files.readText('src/overworld.c')).replace('void ApplyCurrentWarp(void)', 'void ApplyWarp(void)'))
  expect(new BlankProject(files).create(request)).rejects.toThrow(EnginePatchError)
  expect(await files.list('data/maps')).toContain('TownA')
})

test.skipIf(!(await repository.exists('data/maps/PetalburgCity/map.json')))(
  'a blank copy of the full engine leaves no script reference undefined',
  async () => {
    const files = await projectCopy('src', 'include', 'data', 'asm')
    const before = new Set((await scriptTexts(files)).flatMap((text) => [...text.matchAll(labelDefinition)].map((match) => match[1])))
    const report = await new BlankProject(files).create({ ...request, width: 20, height: 20 })
    const texts = await scriptTexts(files)
    const defined = new Set(texts.flatMap((text) => [...text.matchAll(labelDefinition)].map((match) => match[1])))
    const referenced = new Set(texts.flatMap((text) => text.match(/[A-Za-z_][A-Za-z0-9_]*/g) ?? []).filter((word) => before.has(word)))
    expect([...referenced].filter((label) => !defined.has(label))).toEqual([])
    expect(report.removed).toMatchObject({ maps: 518, mapScripts: 468 })
    expect(report.kept.sharedScripts).toContain('data/scripts/pkmn_center_nurse.inc')
    expect(report.removed.sharedScripts).toContain('data/scripts/new_game.inc')
    const slots = await files.readText('include/constants/engine_map_slots.h')
    const survivors = await Promise.all(['src/field_specials.c', 'src/region_map.c', 'src/secret_base.c'].map((path) => files.readText(path)))
    const named = new Set(survivors.flatMap((text) => [...text.matchAll(/MAP_(?:GROUP|NUM)\((MAP_[A-Z0-9_]+)\)/g)].map((match) => match[1])))
    expect(named.size).toBeGreaterThan(50)
    expect([...named].filter((id) => id !== 'MAP_UNDEFINED' && !slots.includes(`    ${id} = `))).toEqual([])
  },
  60_000,
)
