import { expect, test } from 'bun:test'
import { withEvent } from './events'
import { InvalidNameError } from './names'
import { Project, ProjectError } from './project'
import { projectCopy, repository } from './testing'

const shared = [
  'data/maps',
  'data/layouts',
  'data/event_scripts.s',
  'data/scripts',
  'data/text',
  'include/constants',
  'asm/macros',
  'asm/macros.inc',
  'src/data/heal_locations.json',
  'src/data/region_map/region_map_sections.json',
  'src/data/tilesets',
  'src/graphics.c',
  'src/new_game.c',
  'src/overworld.c',
]
const copy = () => projectCopy(...shared).then((files) => new Project(files))

test('a map view carries cells, events, neighbors and the maps sharing its layout', async () => {
  const project = new Project(repository)
  const view = await project.mapView('PetalburgCity')
  expect(view.cells).toHaveLength(view.layout.width * view.layout.height)
  expect(view.border).toHaveLength(4)
  expect(view.neighbors).toEqual([
    { direction: 'left', offset: -50, name: 'Route104' },
    { direction: 'right', offset: 10, name: 'Route102' },
  ])
  expect((await project.mapView('BattleFrontier_BattleTowerElevator')).sharesLayoutWith).toEqual(['TrainerHill_Elevator'])
  expect(project.mapView('../PetalburgCity')).rejects.toThrow(InvalidNameError)
})

test('painting changes only the named cells and keeps the rest of the block', async () => {
  const project = await copy()
  const before = await project.mapView('PetalburgCity')
  await project.paint('PetalburgCity', [{ x: 2, y: 3, metatile: 5 }])
  const after = await project.mapView('PetalburgCity')
  const index = 3 * before.layout.width + 2
  expect(after.cells[index]).toBe((before.cells[index] & 0xfc00) | 5)
  expect(after.cells.filter((cell, position) => cell !== before.cells[position])).toHaveLength(1)
  expect(project.paint('PetalburgCity', [{ x: 999, y: 0, metatile: 1 }])).rejects.toThrow(ProjectError)
})

test('resizing shifts events and both sides of every connection', async () => {
  const project = await copy()
  const before = await project.mapView('PetalburgCity')
  const plan = await project.resize('PetalburgCity', { left: 2, top: 3, right: 0, bottom: 0, outside: 'reject' })
  const after = await project.mapView('PetalburgCity')
  expect([plan.width, plan.height]).toEqual([before.layout.width + 2, before.layout.height + 3])
  expect(after.cells[3 * plan.width + 2]).toBe(before.cells[0])
  expect(after.events.object_events[0]).toMatchObject({ x: Number(before.events.object_events[0].x) + 2, y: Number(before.events.object_events[0].y) + 3 })
  expect(after.neighbors.map((neighbor) => neighbor.offset)).toEqual([-47, 13])
  const back = (await project.map('Route104')).connections!.find((connection) => connection.map === 'MAP_PETALBURG_CITY')!
  expect(back.offset).toBe(50 - 3)
})

test('a crop that strands events is blocked unless told to remove them', async () => {
  const project = await copy()
  const request = { left: 0, top: 0, right: -20, bottom: 0 }
  const plan = await project.planResize('PetalburgCity', { ...request, outside: 'reject' })
  expect(plan.blocked).toBe(true)
  expect(project.resize('PetalburgCity', { ...request, outside: 'reject' })).rejects.toThrow(ProjectError)
  const before = await project.mapView('PetalburgCity')
  await project.resize('PetalburgCity', { ...request, outside: 'remove' })
  const after = await project.mapView('PetalburgCity')
  const count = (view: typeof before) => Object.values(view.events).flat().length
  expect(count(after)).toBe(count(before) - plan.outside.length)
})

test('a created map is wired into groups, layouts and the script includes, and removal undoes all of it', async () => {
  const project = await copy()
  const texts = () =>
    Promise.all(['data/maps/map_groups.json', 'data/layouts/layouts.json', 'data/event_scripts.s'].map((path) => project.files.readText(path)))
  const before = await texts()
  const map = await project.createMap({
    name: 'SSAnneDeck2',
    group: 'gMapGroup_TownsAndRoutes',
    width: 12,
    height: 9,
    primaryTileset: 'gTileset_General',
    secondaryTileset: 'gTileset_Petalburg',
  })
  expect(map.id).toBe('MAP_SS_ANNE_DECK2')
  expect((await project.mapView('SSAnneDeck2')).cells).toHaveLength(108)
  expect((await project.scripts()).owner('SSAnneDeck2_MapScripts')).toBe('data/maps/SSAnneDeck2/scripts.inc')
  expect((await texts())[2]).toContain('\t.include "data/maps/SSAnneDeck2/scripts.inc"\n')
  expect(
    project.createMap({
      name: 'SSAnneDeck2',
      group: 'gMapGroup_TownsAndRoutes',
      width: 1,
      height: 1,
      primaryTileset: 'gTileset_General',
      secondaryTileset: 'gTileset_Petalburg',
    }),
  ).rejects.toThrow(ProjectError)
  await project.removeMap('SSAnneDeck2')
  expect(await texts()).toEqual(before)
  expect(await project.files.exists('data/maps/SSAnneDeck2')).toBe(false)
  expect(await project.files.exists('data/layouts/SSAnneDeck2')).toBe(false)
  expect(project.removeMap('PetalburgCity')).rejects.toThrow(/still used by/)
})

test('properties are checked against the game constants', async () => {
  const project = await copy()
  const map = await project.setProperties('PetalburgCity', { music: 'MUS_RUSTBORO', allow_running: false })
  expect([map.music, map.allow_running]).toEqual(['MUS_RUSTBORO', false])
  expect(Object.keys(map)).toEqual(Object.keys(await new Project(repository).map('PetalburgCity')))
  expect(project.setProperties('PetalburgCity', { music: 'MUS_NOPE' })).rejects.toThrow(ProjectError)
})

test('renaming a label follows it through scripts and events', async () => {
  const project = await copy()
  await project.renameLabel('PetalburgCity_EventScript_GymSign', 'PetalburgCity_EventScript_GymPlaque')
  const view = await project.mapView('PetalburgCity')
  expect(view.events.bg_events.some((event) => event.script === 'PetalburgCity_EventScript_GymPlaque')).toBe(true)
  expect(await project.files.readText('data/maps/PetalburgCity/scripts.inc')).not.toContain('EventScript_GymSign')
  expect((await project.scripts()).owner('PetalburgCity_EventScript_GymPlaque')).toBe('data/maps/PetalburgCity/scripts.inc')
})

test('custom new-game settings install and uninstall cleanly', async () => {
  const project = await copy()
  const sources = () => Promise.all(['src/new_game.c', 'src/overworld.c'].map((path) => project.files.readText(path)))
  const vanilla = await sources()
  const custom = {
    mode: 'custom' as const,
    mapName: 'LittlerootTown',
    x: 14,
    y: 9,
    facing: 'east' as const,
    respawn: 'HEAL_LOCATION_LITTLEROOT_TOWN_BRENDANS_HOUSE_2F',
    flags: [{ flag: 'FLAG_HIDE_LITTLEROOT_TOWN_MAYS_HOUSE_TRUCK', set: true }],
    variables: [{ variable: 'VAR_LITTLEROOT_INTRO_STATE', value: 7 }],
  }
  expect(await project.newGame.read()).toEqual({ mode: 'default' })
  await project.setNewGame(custom)
  await project.setNewGame(custom)
  expect(await project.newGame.read()).toEqual(custom)
  const header = await project.files.readText('include/new_game_config.h')
  expect(header).toContain('#define NEW_GAME_START_MAP MAP_LITTLEROOT_TOWN')
  expect(header).toContain('VarSet(VAR_LITTLEROOT_INTRO_STATE, 7);')
  expect((await sources())[0].split('NEW_GAME_APPLY_STATE').length).toBe(2)
  expect(project.setNewGame({ ...custom, flags: [{ flag: 'FLAG_TEMP_1', set: true }] })).rejects.toThrow(/temporary flag/)
  expect(project.setNewGame({ ...custom, x: 120 })).rejects.toThrow(/outside/)
  await project.setNewGame({ mode: 'default' })
  expect(await sources()).toEqual(vanilla)
  expect(await project.files.exists('include/new_game_config.h')).toBe(false)
})

test('events edited in memory are saved to the map that owns them', async () => {
  const project = await copy()
  const view = await project.mapView('PetalburgCity')
  const [edited] = withEvent({ ...view.map, ...view.events }, 'warp', 1, 1)
  await project.setEvents('PetalburgCity', {
    object_events: edited.object_events,
    warp_events: edited.warp_events,
    coord_events: edited.coord_events,
    bg_events: edited.bg_events,
  })
  expect((await project.mapView('PetalburgCity')).events.warp_events).toHaveLength(view.events.warp_events.length + 1)
})
