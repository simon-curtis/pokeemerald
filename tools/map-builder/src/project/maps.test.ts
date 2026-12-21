import { expect, test } from 'bun:test'
import { OutsideProjectError } from './files'
import { MapGroups, mapPath } from './maps'
import { InvalidNameError } from './names'
import { fixture } from './testing'

test('names that could leave the maps directory are refused', () => {
  expect(() => mapPath('../../etc')).toThrow(InvalidNameError)
  expect(() => mapPath('Petalburg/City')).toThrow(InvalidNameError)
  expect(() => fixture.readText('../outside')).toThrow(OutsideProjectError)
})

test('groups add and remove a map without touching other groups', async () => {
  const groups = await MapGroups.load(fixture)
  const added = groups.withMap('gMapGroup_Towns', 'NewTown')
  expect(added.has('NewTown')).toBe(true)
  expect(added.withoutMap('NewTown').names).toEqual(groups.names)
})
