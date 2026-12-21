import { expect, test } from 'bun:test'
import { OutsideProjectError } from './files'
import { LayoutTable } from './layouts'
import { MapGroups, mapPath, readMap, writeMap } from './maps'
import { InvalidNameError } from './names'
import { projectCopy, repository } from './testing'

test('every grouped map has a map.json whose layout exists', async () => {
  const groups = await MapGroups.load(repository)
  const layouts = await LayoutTable.load(repository)
  for (const name of groups.names) {
    const map = await readMap(repository, name)
    expect(map.name).toBe(name)
    layouts.require(map.layout)
  }
  expect(groups.names.length).toBeGreaterThan(500)
})

test('rewriting a map, the layouts and the groups leaves their bytes unchanged', async () => {
  const files = await projectCopy('data/maps/PetalburgCity/map.json', 'data/layouts/layouts.json', 'data/maps/map_groups.json')
  await writeMap(files, await readMap(files, 'PetalburgCity'))
  await (await LayoutTable.load(files)).save()
  await (await MapGroups.load(files)).save()
  for (const path of ['data/maps/PetalburgCity/map.json', 'data/layouts/layouts.json', 'data/maps/map_groups.json']) {
    expect(await files.readText(path)).toBe(await repository.readText(path))
  }
})

test('names that could leave the maps directory are refused', () => {
  expect(() => mapPath('../../etc')).toThrow(InvalidNameError)
  expect(() => mapPath('Petalburg/City')).toThrow(InvalidNameError)
  expect(() => repository.readText('../outside')).toThrow(OutsideProjectError)
})

test('groups add and remove a map without touching other groups', async () => {
  const groups = await MapGroups.load(repository)
  const added = groups.withMap('gMapGroup_TownsAndRoutes', 'NewTown')
  expect(added.has('NewTown')).toBe(true)
  expect(added.withoutMap('NewTown').names).toEqual(groups.names)
})
