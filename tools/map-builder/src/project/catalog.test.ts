import { expect, test } from 'bun:test'
import { constantCategories, ConstantIndex } from './constants'
import { eventOf, eventsOf, eventsOutside, withEvent, withEventChanged, withEventsShifted, withoutEvent, SharedEventsError } from './events'
import { MapGroups, readMap } from './maps'
import { SpriteTable } from './sprites'
import { repository } from './testing'

test('every constant category has members, and the values maps use are in them', async () => {
  const constants = await ConstantIndex.load(repository)
  expect(constantCategories.filter((category) => constants.category(category).length === 0)).toEqual([])
  const map = await readMap(repository, 'PetalburgCity')
  expect(constants.has('songs', String(map.music))).toBe(true)
  expect(constants.has('weathers', String(map.weather))).toBe(true)
  expect(constants.has('regionSections', String(map.region_map_section))).toBe(true)
  expect(constants.has('flags', 'FLAG_HIDE_PETALBURG_CITY_WALLYS_MOM')).toBe(true)
  expect(constants.category('behaviors').slice(0, 3)).toEqual(['MB_NORMAL', 'MB_SECRET_BASE_WALL', 'MB_TALL_GRASS'])
  expect(constants.search('species', 'treeck')).toEqual(['SPECIES_TREECKO'])
})

test('every object graphic used by a map has a decodable sprite', async () => {
  const [sprites, groups] = await Promise.all([SpriteTable.load(repository), MapGroups.load(repository)])
  const maps = await Promise.all(groups.names.map((name) => readMap(repository, name)))
  const used = new Set(maps.flatMap((map) => (map.object_events ?? []).map((event) => String(event.graphics_id))))
  const missing = [...used].filter((graphics) => !sprites.find(graphics) && !graphics.startsWith('OBJ_EVENT_GFX_VAR_'))
  expect(missing).toEqual(['OBJ_EVENT_GFX_BERRY_TREE'])
  expect((await sprites.sheet(repository, 'OBJ_EVENT_GFX_YOUNGSTER')).length).toBeGreaterThan(100)
  expect(sprites.find('OBJ_EVENT_GFX_YOUNGSTER')).toMatchObject({ width: 16, height: 32 })
})

test('events are added, changed, shifted and removed by stable id', async () => {
  const map = await readMap(repository, 'PetalburgCity')
  const [added, id] = withEvent(map, 'sign', 3, 4, { script: 'PetalburgCity_EventScript_GymSign' })
  expect(id).toBe(`bg:${map.bg_events.length}`)
  expect(Object.keys(eventOf(added, id).record)).toEqual(Object.keys(map.bg_events[0]))
  expect(eventOf(withEventChanged(added, id, { x: 9 }), id).record.x).toBe(9)
  expect(() => withEventChanged(added, id, { nonsense: 1 })).toThrow()
  expect(withoutEvent(added, id)).toEqual(map)
  expect(eventsOf(withEventsShifted(map, 2, -1))[0].record).toMatchObject({ x: Number(map.object_events[0].x) + 2, y: Number(map.object_events[0].y) - 1 })
  expect(eventsOutside(map, 30, 30).length).toBe(0)
  expect(eventsOutside(map, 10, 10).length).toBeGreaterThan(0)
})

test('maps that borrow their events refuse event edits', async () => {
  const groups = await MapGroups.load(repository)
  const maps = await Promise.all(groups.names.map((name) => readMap(repository, name)))
  const borrower = maps.find((map) => map.shared_events_map !== undefined)!
  expect(() => withEvent(borrower, 'warp', 0, 0)).toThrow(SharedEventsError)
  expect(eventsOf(borrower)).toEqual([])
})
