import { expect, test } from 'bun:test'
import { fixtureCopy } from './testing'
import { UsualMovement } from './movement'
import { Project } from './project'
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

test('a tile is redrawn on other ground as a new tile of the secondary tileset, once', async () => {
  const files = await fixtureCopy()
  const [general, petalburg] = ['data/tilesets/primary/general', 'data/tilesets/secondary/petalburg']
  const sheet = new Uint8Array(4 * 32)
  sheet.fill(0x11, 32, 64)
  sheet.fill(0x22, 64, 96)
  sheet.fill(0x33, 96, 112)
  const [grass, cliff, roof] = [1, 2, 3]
  const metatiles = Uint16Array.of(
    grass,
    grass,
    grass,
    grass,
    0,
    0,
    0,
    0,
    cliff,
    cliff,
    cliff,
    cliff,
    0,
    0,
    0,
    0,
    grass,
    grass,
    grass,
    grass,
    roof,
    roof,
    roof,
    roof,
    grass,
    grass,
    grass,
    grass,
    cliff,
    cliff,
    cliff,
    cliff,
  )
  await files.writeBytes(`${general}/tiles.4bpp`, sheet)
  await files.writeBytes(`${general}/palettes.gbapal`, new Uint8Array(16 * 16 * 2))
  await files.writeBytes(`${general}/metatiles.bin`, new Uint8Array(metatiles.buffer))
  await files.writeBytes(`${general}/metatile_attributes.bin`, new Uint8Array(Uint16Array.of(0, 0, 7, 0).buffer))
  await files.writeBytes(`${petalburg}/metatiles.bin`, new Uint8Array(16))
  await files.writeBytes(`${petalburg}/metatile_attributes.bin`, new Uint8Array(2))
  await files.writeText(
    'src/data/tilesets/headers.h',
    'const struct Tileset gTileset_General =\n{\n    .isSecondary = FALSE,\n    .tiles = gTilesetTiles_General,\n    .palettes = gTilesetPalettes_General,\n    .metatiles = gMetatiles_General,\n    .metatileAttributes = gMetatileAttributes_General,\n};\nconst struct Tileset gTileset_Petalburg =\n{\n    .isSecondary = TRUE,\n    .metatiles = gMetatiles_Petalburg,\n    .metatileAttributes = gMetatileAttributes_Petalburg,\n};\n',
  )
  await files.writeText(
    'src/data/tilesets/graphics.h',
    `const u32 gTilesetTiles_General[] = INCBIN_U32("${general}/tiles.4bpp");\nconst u16 gTilesetPalettes_General[][16] = INCBIN_U16("${general}/palettes.gbapal");\n`,
  )
  await files.writeText(
    'src/data/tilesets/metatiles.h',
    `const u16 gMetatiles_General[] = INCBIN_U16("${general}/metatiles.bin");\nconst u16 gMetatileAttributes_General[] = INCBIN_U16("${general}/metatile_attributes.bin");\nconst u16 gMetatiles_Petalburg[] = INCBIN_U16("${petalburg}/metatiles.bin");\nconst u16 gMetatileAttributes_Petalburg[] = INCBIN_U16("${petalburg}/metatile_attributes.bin");\n`,
  )
  const project = new Project(files)
  const [plainGrass, plainCliff, roofOnGrass, cliffOverGrass] = [0, 1, 2, 3]
  const movement = new UsualMovement({})
  const first = await project.combineTiles(
    'TownA',
    [
      { top: roofOnGrass, ground: plainCliff },
      { top: roofOnGrass, ground: plainGrass },
      { top: roofOnGrass, ground: cliffOverGrass },
      { top: roofOnGrass, ground: roofOnGrass },
      { top: plainGrass, ground: plainCliff },
    ],
    movement,
  )
  expect(first).toEqual({ tiles: [513, roofOnGrass, 513, roofOnGrass, plainGrass], added: 1 })
  expect([...new Uint16Array((await files.readBytes(`${petalburg}/metatiles.bin`)).buffer).subarray(8)]).toEqual([
    cliff,
    cliff,
    cliff,
    cliff,
    roof,
    roof,
    roof,
    roof,
  ])
  expect([...new Uint16Array((await files.readBytes(`${petalburg}/metatile_attributes.bin`)).buffer)]).toEqual([0, 7])
  expect(await project.combineTiles('TownA', [{ top: roofOnGrass, ground: plainCliff }], movement)).toEqual({ tiles: [513], added: 0 })
  expect(await project.combinedTiles('gTileset_Petalburg')).toEqual({ 513: { top: roofOnGrass, ground: plainCliff } })
  expect(await project.combineTiles('TownA', [{ top: 513, ground: plainGrass }], movement)).toEqual({ tiles: [roofOnGrass], added: 0 })
})
