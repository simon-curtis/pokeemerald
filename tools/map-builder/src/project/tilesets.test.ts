import { expect, test } from 'bun:test'
import { fixtureCopy } from './testing'
import { Tileset, TilesetTable } from './tilesets'

test('a tileset shipped as packed tiles and one packed palette file is read without its sources', async () => {
  const files = await fixtureCopy()
  const directory = 'data/tilesets/secondary/packed'
  const tiles = new Uint8Array(64)
  tiles[32] = 0x21
  tiles[63] = 0xf0
  const palettes = new Uint8Array(16 * 16 * 2)
  new DataView(palettes.buffer).setUint16((6 * 16 + 2) * 2, 0x7c1f, true)
  await files.writeBytes(`${directory}/tiles.4bpp`, tiles)
  await files.writeBytes(`${directory}/palettes.gbapal`, palettes)
  await files.writeBytes(`${directory}/metatiles.bin`, new Uint8Array(32))
  await files.writeBytes(`${directory}/metatile_attributes.bin`, new Uint8Array(4))
  await files.writeText(
    'src/data/tilesets/headers.h',
    'const struct Tileset gTileset_Packed =\n{\n    .isSecondary = TRUE,\n    .tiles = gTilesetTiles_Packed,\n    .palettes = gTilesetPalettes_Packed,\n    .metatiles = gMetatiles_Packed,\n    .metatileAttributes = gMetatileAttributes_Packed,\n};\n',
  )
  await files.writeText(
    'src/data/tilesets/graphics.h',
    `const u32 gTilesetTiles_Packed[] = INCBIN_U32("${directory}/tiles.4bpp");\nconst u16 gTilesetPalettes_Packed[][16] = INCBIN_U16("${directory}/palettes.gbapal");\n`,
  )
  await files.writeText(
    'src/data/tilesets/metatiles.h',
    `const u16 gMetatiles_Packed[] = INCBIN_U16("${directory}/metatiles.bin");\nconst u16 gMetatileAttributes_Packed[] = INCBIN_U16("${directory}/metatile_attributes.bin");\n`,
  )
  const record = (await TilesetTable.load(files)).require('gTileset_Packed')
  expect(record).toMatchObject({ tilesPath: `${directory}/tiles.4bpp`, palettePaths: [], packedPalettesPath: `${directory}/palettes.gbapal` })
  const tileset = await Tileset.load(files, record)
  expect([tileset.pixel(1, 0, 0), tileset.pixel(1, 1, 0), tileset.pixel(1, 7, 7), tileset.pixel(0, 3, 3)]).toEqual([1, 2, 15, 0])
  expect([...tileset.palette(6).subarray(6, 9)]).toEqual([248, 0, 248])
  expect(tileset.metatileCount).toBe(2)
})
