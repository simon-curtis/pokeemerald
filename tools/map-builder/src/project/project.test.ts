import { expect, test } from 'bun:test'
import { eventLists, withEvent } from './events'
import { InvalidNameError } from './names'
import { Project, ProjectError } from './project'
import { fixture, fixtureCopy } from './testing'

const copy = () => fixtureCopy().then((files) => new Project(files))

test('a map view carries cells, events, neighbors and the maps sharing its layout', async () => {
  const project = new Project(fixture)
  const view = await project.mapView('TownA')
  expect(view.cells).toHaveLength(view.layout.width * view.layout.height)
  expect(view.border).toHaveLength(4)
  expect(view.neighbors).toEqual([{ direction: 'up', offset: 0, name: 'RouteB' }])
  expect((await project.mapView('HouseC')).sharesLayoutWith).toEqual(['HouseD'])
  expect(project.mapView('../TownA')).rejects.toThrow(InvalidNameError)
})

test('painting changes only the named cells and keeps the rest of the block', async () => {
  const project = await copy()
  const before = await project.mapView('TownA')
  await project.paint('TownA', [{ x: 2, y: 3, metatile: 5 }])
  const after = await project.mapView('TownA')
  const index = 3 * before.layout.width + 2
  expect(after.cells[index]).toBe((before.cells[index] & 0xfc00) | 5)
  expect(after.cells.filter((cell, position) => cell !== before.cells[position])).toHaveLength(1)
  expect(project.paint('TownA', [{ x: 999, y: 0, metatile: 1 }])).rejects.toThrow(ProjectError)
})

test('resizing shifts events and both sides of every connection', async () => {
  const project = await copy()
  const before = await project.mapView('TownA')
  const plan = await project.resize('TownA', { left: 2, top: 3, right: 0, bottom: 0, outside: 'reject' })
  const after = await project.mapView('TownA')
  expect([plan.width, plan.height]).toEqual([before.layout.width + 2, before.layout.height + 3])
  expect(after.cells[3 * plan.width + 2]).toBe(before.cells[0])
  expect(after.events.object_events[0]).toMatchObject({ x: Number(before.events.object_events[0].x) + 2, y: Number(before.events.object_events[0].y) + 3 })
  expect(after.neighbors.map((neighbor) => neighbor.offset)).toEqual([2])
  const back = (await project.map('RouteB')).connections!.find((connection) => connection.map === 'MAP_TOWN_A')!
  expect(back.offset).toBe(-2)
})

test('a crop that strands events is blocked unless told to remove them', async () => {
  const project = await copy()
  const request = { left: 0, top: 0, right: -5, bottom: 0 }
  const plan = await project.planResize('TownA', { ...request, outside: 'reject' })
  expect(plan.blocked).toBe(true)
  expect(project.resize('TownA', { ...request, outside: 'reject' })).rejects.toThrow(ProjectError)
  const before = await project.mapView('TownA')
  await project.resize('TownA', { ...request, outside: 'remove' })
  const after = await project.mapView('TownA')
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
    group: 'gMapGroup_Towns',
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
      group: 'gMapGroup_Towns',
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
  expect(project.removeMap('TownA')).rejects.toThrow(/still used by/)
})

test('a new map takes its music and region section from the first map of its group', async () => {
  const project = await copy()
  await project.setProperties('TownA', { music: 'MUS_RUSTBORO' })
  const size = { width: 4, height: 4, primaryTileset: 'gTileset_General', secondaryTileset: 'gTileset_Petalburg' }
  expect(await project.createMap({ ...size, name: 'TownE', group: 'gMapGroup_Towns' })).toMatchObject({
    music: 'MUS_RUSTBORO',
    region_map_section: 'MAPSEC_TOWN_A',
  })
  expect(await project.createMap({ ...size, name: 'CaveF', group: 'gMapGroup_Towns', regionSection: 'MAPSEC_ROUTE_B' })).toMatchObject({
    region_map_section: 'MAPSEC_ROUTE_B',
  })
})

test('properties are checked against the game constants', async () => {
  const project = await copy()
  const map = await project.setProperties('TownA', { music: 'MUS_RUSTBORO', allow_running: false })
  expect([map.music, map.allow_running]).toEqual(['MUS_RUSTBORO', false])
  expect(Object.keys(map)).toEqual(Object.keys(await new Project(fixture).map('TownA')))
  expect(project.setProperties('TownA', { music: 'MUS_NOPE' })).rejects.toThrow(ProjectError)
})

test('renaming a label follows it through scripts and events', async () => {
  const project = await copy()
  await project.renameLabel('TownA_EventScript_Sign', 'TownA_EventScript_Plaque')
  const view = await project.mapView('TownA')
  expect(view.events.bg_events.some((event) => event.script === 'TownA_EventScript_Plaque')).toBe(true)
  expect(await project.files.readText('data/maps/TownA/scripts.inc')).not.toContain('EventScript_Sign')
  expect((await project.scripts()).owner('TownA_EventScript_Plaque')).toBe('data/maps/TownA/scripts.inc')
})

test('custom new-game settings install and uninstall cleanly', async () => {
  const project = await copy()
  const sources = () => Promise.all(['src/new_game.c', 'src/overworld.c'].map((path) => project.files.readText(path)))
  const vanilla = await sources()
  const custom = {
    mode: 'custom' as const,
    mapName: 'TownA',
    x: 4,
    y: 3,
    facing: 'east' as const,
    respawn: 'HEAL_LOCATION_TOWN_A',
    flags: [{ flag: 'FLAG_STORY_ONLY', set: true }],
    variables: [{ variable: 'VAR_STORY_ONLY', value: 7 }],
  }
  expect(await project.newGame.read()).toEqual({ mode: 'default' })
  await project.setNewGame(custom)
  await project.setNewGame(custom)
  expect(await project.newGame.read()).toEqual(custom)
  const header = await project.files.readText('include/new_game_config.h')
  expect(header).toContain('#define NEW_GAME_START_MAP MAP_TOWN_A')
  expect(header).toContain('VarSet(VAR_STORY_ONLY, 7);')
  expect((await sources())[0].split('NEW_GAME_APPLY_STATE').length).toBe(2)
  expect(project.setNewGame({ ...custom, flags: [{ flag: 'FLAG_TEMP_1', set: true }] })).rejects.toThrow(/temporary flag/)
  expect(project.setNewGame({ ...custom, x: 120 })).rejects.toThrow(/outside/)
  await project.setNewGame({ mode: 'default' })
  expect(await sources()).toEqual(vanilla)
  expect(await project.files.exists('include/new_game_config.h')).toBe(false)
})

test('events edited in memory are saved to the map that owns them', async () => {
  const project = await copy()
  const view = await project.mapView('TownA')
  const [edited] = withEvent({ ...view.map, ...view.events }, 'warp', 1, 1)
  await project.setEvents('TownA', eventLists(edited))
  expect((await project.mapView('TownA')).events.warp_events).toHaveLength(view.events.warp_events.length + 1)
  expect(await project.map('TownA')).not.toHaveProperty('places')
  await project.setEvents('TownA', eventLists(withEvent(edited, 'place', 2, 3)[0]))
  expect((await project.map('TownA')).places).toEqual([{ place_id: expect.stringMatching(/^PLACE_TOWN_A_/), name: 'Place 1', x: 2, y: 3 }])
  await project.setEvents('TownA', eventLists(edited))
  expect(await project.map('TownA')).not.toHaveProperty('places')
})

test('a story-driven engine takes the custom start at its own entry points', async () => {
  const project = await copy()
  const edits: Record<string, [string, string][]> = {
    'src/new_game.c': [
      ['    SetWarpDestination(MAP_GROUP(MAP_INSIDE_OF_TRUCK), MAP_NUM(MAP_INSIDE_OF_TRUCK), WARP_ID_NONE, -1, -1);', '    StoryInitializeLocation();'],
    ],
    'src/overworld.c': [['gFieldCallback = ExecuteTruckSequence;', 'gFieldCallback = StoryNewGameFieldCallback;']],
  }
  for (const [path, replacements] of Object.entries(edits)) {
    const text = await project.files.readText(path)
    await project.files.writeText(
      path,
      replacements.reduce((source, [from, to]) => source.replace(from, to), text),
    )
  }
  const sources = () => Promise.all(Object.keys(edits).map((path) => project.files.readText(path)))
  const story = await sources()
  await project.setNewGame({ mode: 'custom', mapName: 'TownA', x: 4, y: 3, facing: 'south', respawn: 'HEAL_LOCATION_TOWN_A', flags: [], variables: [] })
  const [newGame, overworld] = await sources()
  expect(newGame).toContain('NEW_GAME_START_X, NEW_GAME_START_Y);\n    WarpIntoMap();\n#else\n    StoryInitializeLocation();\n#endif')
  expect(overworld).toContain('#else\n    gFieldCallback = StoryNewGameFieldCallback;\n#endif')
  await project.setNewGame({ mode: 'default' })
  expect(await sources()).toEqual(story)
})
