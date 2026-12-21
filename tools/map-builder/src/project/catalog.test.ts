import { expect, test } from 'bun:test'
import {
  eventLists,
  eventOf,
  eventsOf,
  eventsOutside,
  withEvent,
  withEventChanged,
  withEventsMoved,
  withEventsShifted,
  withoutEvent,
  SharedEventsError,
} from './events'
import { MapGroups, readMap } from './maps'
import { fixture } from './testing'

test('events are added, changed, shifted and removed by stable id', async () => {
  const map = await readMap(fixture, 'TownA')
  const [added, id] = withEvent(map, 'sign', 3, 4, { script: 'TownA_EventScript_Sign' })
  expect(id).toBe(`bg:${map.bg_events.length}`)
  expect(Object.keys(eventOf(added, id).record)).toEqual(Object.keys(map.bg_events[0]))
  expect(eventOf(withEventChanged(added, id, { x: 9 }), id).record.x).toBe(9)
  expect(() => withEventChanged(added, id, { nonsense: 1 })).toThrow()
  expect(withoutEvent(added, id)).toEqual(map)
  expect(eventsOf(withEventsShifted(map, 2, -1))[0].record).toMatchObject({ x: Number(map.object_events[0].x) + 2, y: Number(map.object_events[0].y) - 1 })
  expect(eventsOutside(map, 30, 30).length).toBe(0)
  expect(eventsOutside(map, 5, 5).length).toBeGreaterThan(0)
})

test('places get their own constants and move with the events', async () => {
  const map = await readMap(fixture, 'TownA')
  const [first] = withEvent(map, 'place', 3, 4, { name: 'By the pond' })
  const [both, id] = withEvent(first, 'place', 5, 6)
  expect(id).toBe('place:1')
  expect(both.places).toEqual([
    { place_id: expect.stringMatching(/^PLACE_TOWN_A_[0-9A-F]{8}$/), name: 'By the pond', x: 3, y: 4 },
    { place_id: expect.stringMatching(/^PLACE_TOWN_A_[0-9A-F]{8}$/), name: 'Place 2', x: 5, y: 6 },
  ])
  const [again] = withEvent(withoutEvent(both, id), 'place', 5, 6)
  expect(again.places?.[1].place_id).not.toBe(both.places?.[1].place_id)
  expect(withEventsMoved(both, [id], 2, 1).places?.[1]).toMatchObject({ x: 7, y: 7 })
  expect(eventLists(map).places).toEqual([])
})

test('maps that borrow their events refuse event edits', async () => {
  const groups = await MapGroups.load(fixture)
  const maps = await Promise.all(groups.names.map((name) => readMap(fixture, name)))
  const borrower = maps.find((map) => map.shared_events_map !== undefined)!
  expect(() => withEvent(borrower, 'warp', 0, 0)).toThrow(SharedEventsError)
  expect(eventsOf(borrower)).toEqual([])
})
