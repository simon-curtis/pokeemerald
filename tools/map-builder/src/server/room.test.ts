import { expect, test } from 'bun:test'
import { Room, type Peer } from './room'

function watched(room: Room) {
  const rosters: (readonly Peer[])[] = []
  room.subscribe((event) => event.kind === 'presence' && rosters.push(event.peers))
  return rosters
}

test('a connected editor appears where it says it is and moves', () => {
  const room = new Room()
  const rosters = watched(room)
  room.connected('a')
  room.moved('ada', { client: 'a', page: 'map', map: 'TownA', x: 1, y: 2 })
  room.moved('ada', { client: 'a', page: 'map', map: 'TownA', x: 3, y: 2 })
  expect(rosters.at(-1)).toEqual([{ client: 'a', user: 'ada', page: 'map', map: 'TownA', x: 3, y: 2 }])
  expect(rosters).toHaveLength(2)
})

test('an editor leaves when its last connection closes, and one that never connected is not listed', () => {
  const room = new Room()
  const rosters = watched(room)
  room.connected('a')
  room.connected('a')
  room.moved('ada', { client: 'a', page: 'map', map: 'TownA' })
  room.moved('bob', { client: 'ghost', page: 'map' })
  room.disconnected('a')
  expect(room.peers).toHaveLength(1)
  room.disconnected('a')
  expect(room.peers).toEqual([])
  expect(rosters.at(-1)).toEqual([])
  room.moved('ada', { client: 'a', page: 'map' })
  expect(room.peers).toEqual([])
})

test('an edit reaches every listener as it was made', () => {
  const room = new Room()
  const seen: unknown[] = []
  room.subscribe((event) => event.kind === 'edit' && seen.push(event.edit))
  room.edited({ source: 'a', user: 'ada', name: 'paint', input: { map: 'TownA' } })
  expect(seen).toEqual([{ source: 'a', user: 'ada', name: 'paint', input: { map: 'TownA' } }])
})
