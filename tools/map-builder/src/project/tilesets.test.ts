import { expect, test } from 'bun:test'
import { LayoutTable } from './layouts'
import { decodeIndexedPng } from './png'
import { repository } from './testing'
import { TilesetPair, TilesetTable } from './tilesets'

test('every tileset a layout names resolves to source files, without build output', async () => {
  const [layouts, tilesets] = await Promise.all([LayoutTable.load(repository), TilesetTable.load(repository)])
  const labels = new Set(layouts.all.flatMap((layout) => [layout.primary_tileset, layout.secondary_tileset]))
  const unresolved = [...labels].filter((label) => !tilesets.find(label))
  expect(unresolved).toEqual(['0'])
  const used = tilesets.all.filter((record) => labels.has(record.label))
  expect(used.filter((record) => !record.tilesPath || !record.metatilesPath || !record.attributesPath || record.palettePaths.length < 13)).toEqual([])
  const sources = tilesets.all.flatMap((record) => [record.tilesPath, record.metatilesPath, record.attributesPath, ...record.palettePaths])
  expect(sources.filter((path) => path?.endsWith('.4bpp') || path?.endsWith('.gbapal'))).toEqual([])
})

test('the tile sheet decodes to palette indices', async () => {
  const sheet = decodeIndexedPng(await repository.readBytes('data/tilesets/primary/general/tiles.png'))
  expect([sheet.width, sheet.height]).toEqual([128, 256])
  expect(Math.max(...sheet.pixels)).toBe(15)
})

test('an atlas holds an under and an over layer for every metatile', async () => {
  const table = await TilesetTable.load(repository)
  const pair = await TilesetPair.load(repository, table, 'gTileset_General', 'gTileset_Petalburg')
  const atlas = pair.atlas()
  expect(atlas.metatileCounts[0]).toBe(512)
  expect(atlas.behaviors).toHaveLength(1024)
  expect(atlas.png.subarray(1, 4)).toEqual(new TextEncoder().encode('PNG'))
  await Bun.write(`${process.env.ATLAS_PREVIEW ?? '/dev/null'}`, atlas.png)
})

test('a layout without a secondary tileset still renders', async () => {
  const table = await TilesetTable.load(repository)
  const pair = await TilesetPair.load(repository, table, 'gTileset_General', '0')
  expect(pair.atlas().metatileCounts).toEqual([512, 0])
})
