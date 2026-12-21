import { expect, test } from 'bun:test'
import { cp, mkdir, mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { BlankProject } from './project/blank/blank'
import { constantCategories, ConstantIndex } from './project/constants'
import { DiskFiles, type ProjectFiles } from './project/files'
import { LayoutTable } from './project/layouts'
import { BlockGrid } from './project/map-bin'
import { MapGroups, readMap, reservedGroup, writeMap } from './project/maps'
import { decodeIndexedPng } from './project/png'
import { lineBreaksOf, textLines } from './project/scripts/document'
import { ScriptLibrary } from './project/scripts/library'
import { MacroCatalog } from './project/scripts/macros'
import { resynthesized } from './project/scripts/syntax'
import { SpriteTable } from './project/sprites'
import { corpus } from './project/testing'
import { Tileset, TilesetPair, TilesetTable } from './project/tilesets'

const labelDefinition = /^([A-Za-z_][A-Za-z0-9_]*)::?/gm
const scriptInclude = /^\t\.include "(data\/(?:maps|scripts|text)\/[^"]+)"$/gm
const groups = await MapGroups.load(corpus)
const maps = await Promise.all(groups.names.map((name) => readMap(corpus, name)))
const library = await ScriptLibrary.load(corpus)
const catalog = await MacroCatalog.load(corpus)
const blank = groups.groups[0].group === reservedGroup

async function corpusCopy(...paths: string[]) {
  const root = await mkdtemp(join(tmpdir(), 'map-builder-'))
  for (const path of paths) {
    await mkdir(dirname(join(root, path)), { recursive: true })
    await cp(join(corpus.root, path), join(root, path), { recursive: true })
  }
  return new DiskFiles(root)
}

async function scriptTexts(files: ProjectFiles) {
  const index = await files.readText('data/event_scripts.s')
  const included = [...index.matchAll(scriptInclude)].map((match) => match[1])
  return [index, ...(await Promise.all(included.map((path) => files.readText(path))))]
}

test('every grouped map has a map.json whose layout exists', async () => {
  const layouts = await LayoutTable.load(corpus)
  expect(maps.length).toBeGreaterThan(0)
  expect(maps.map((map) => map.name)).toEqual(groups.names)
  for (const map of maps) layouts.require(map.layout)
})

test('rewriting a map, the layouts and the groups leaves their bytes unchanged', async () => {
  const paths = [`data/maps/${groups.names[0]}/map.json`, 'data/layouts/layouts.json', 'data/maps/map_groups.json']
  const files = await corpusCopy(...paths)
  await writeMap(files, await readMap(files, groups.names[0]))
  await (await LayoutTable.load(files)).save()
  await (await MapGroups.load(files)).save()
  for (const path of paths) expect(await files.readText(path)).toBe(await corpus.readText(path))
})

test('every layout decodes and encodes to identical bytes', async () => {
  const layouts = await LayoutTable.load(corpus)
  for (const layout of layouts.all) {
    const bytes = await corpus.readBytes(layout.blockdata_filepath)
    expect(BlockGrid.decode(bytes, layout.width, layout.height).encode()).toEqual(bytes)
  }
})

test('every constant category has members, and the values maps use are in them', async () => {
  const constants = await ConstantIndex.load(corpus)
  expect(constantCategories.filter((category) => constants.category(category).length === 0)).toEqual([])
  for (const map of maps) {
    expect(constants.has('songs', String(map.music))).toBe(true)
    expect(constants.has('weathers', String(map.weather))).toBe(true)
    expect(constants.has('regionSections', String(map.region_map_section))).toBe(true)
  }
  expect(constants.category('behaviors').slice(0, 3)).toEqual(['MB_NORMAL', 'MB_SECRET_BASE_WALL', 'MB_TALL_GRASS'])
  expect(constants.search('species', 'treeck')).toEqual(['SPECIES_TREECKO'])
})

test('every object graphic used by a map has a decodable sprite', async () => {
  const sprites = await SpriteTable.load(corpus)
  const used = new Set(maps.flatMap((map) => (map.object_events ?? []).map((event) => String(event.graphics_id))))
  const missing = [...used].filter((graphics) => !sprites.find(graphics) && !graphics.startsWith('OBJ_EVENT_GFX_VAR_'))
  expect(missing.filter((graphics) => graphics !== 'OBJ_EVENT_GFX_BERRY_TREE')).toEqual([])
  expect((await sprites.sheet(corpus, 'OBJ_EVENT_GFX_YOUNGSTER')).length).toBeGreaterThan(100)
  expect(sprites.find('OBJ_EVENT_GFX_YOUNGSTER')).toMatchObject({ width: 16, height: 32 })
})

test('every tileset a layout names has tiles, palettes, metatiles and attributes on disk', async () => {
  const [layouts, tilesets] = await Promise.all([LayoutTable.load(corpus), TilesetTable.load(corpus)])
  const labels = new Set(layouts.all.flatMap((layout) => [layout.primary_tileset, layout.secondary_tileset]))
  expect([...labels].filter((label) => !tilesets.find(label) && label !== '0')).toEqual([])
  const used = tilesets.all.filter((record) => labels.has(record.label))
  const incomplete = used.filter(
    (record) => !record.tilesPath || !record.metatilesPath || !record.attributesPath || (record.palettePaths.length < 13 && !record.packedPalettesPath),
  )
  expect(incomplete).toEqual([])
  const sources = used.flatMap((record) =>
    [record.tilesPath!, record.metatilesPath!, record.attributesPath!, ...record.palettePaths, record.packedPalettesPath ?? []].flat(),
  )
  const present = await Promise.all(sources.map((path) => corpus.exists(path)))
  expect(sources.filter((_, index) => !present[index])).toEqual([])
  for (const record of used) {
    const tileset = await Tileset.load(corpus, record)
    expect([record.label, tileset.metatileCount > 0, tileset.palette(record.secondary ? 6 : 0) !== undefined]).toEqual([record.label, true, true])
  }
})

test('a tile sheet decodes to palette indices and an atlas holds every metatile', async () => {
  const sheet = decodeIndexedPng(await corpus.readBytes('data/tilesets/primary/general/tiles.png'))
  expect([sheet.width, sheet.height]).toEqual([128, 256])
  expect(Math.max(...sheet.pixels)).toBe(15)
  const table = await TilesetTable.load(corpus)
  const atlas = (await TilesetPair.load(corpus, table, 'gTileset_General', 'gTileset_Petalburg')).atlas()
  expect(atlas.metatileCounts[0]).toBe(512)
  expect(atlas.behaviors).toHaveLength(1024)
  expect(atlas.png.subarray(1, 4)).toEqual(new TextEncoder().encode('PNG'))
  expect((await TilesetPair.load(corpus, table, 'gTileset_General', '0')).atlas().metatileCounts).toEqual([512, 0])
  await Bun.write(`${process.env.ATLAS_PREVIEW ?? '/dev/null'}`, atlas.png)
})

test('every script file prints back byte for byte', async () => {
  expect(library.paths.length).toBeGreaterThan(0)
  for (const path of library.paths) expect(library.document(path).print()).toBe(await corpus.readText(path))
})

test('no script line is beyond the lexer, and every macro is known with an operand count it accepts', () => {
  const lines = library.paths.flatMap((path) => library.document(path).lines)
  expect(lines.filter((line) => line.kind === 'opaque')).toEqual([])
  const rejected = lines
    .filter((line) => line.kind === 'statement' && !line.name.startsWith('.'))
    .filter((line) => line.kind === 'statement' && !catalog.accepts(line.name, line.operands.length))
    .map((line) => line.raw)
  expect(rejected).toEqual([])
})

test('statements rebuild from their parsed fields unless operands are column aligned', () => {
  const statements = library.paths.flatMap((path) => library.document(path).lines.filter((line) => line.kind === 'statement'))
  const differing = statements.filter((line) => resynthesized(line) !== line.raw)
  expect(differing.length).toBeLessThan(100)
  expect(differing.every((line) => / {2,}/.test(line.raw))).toBe(true)
})

test('every text is split into lines the same way throughout, so an edit keeps its shape', () => {
  const texts = library.paths.flatMap((path) => {
    const document = library.document(path)
    return document.labels
      .filter((label) => document.isText(label))
      .map((label) => document.statements(label).map((statement) => statement.operands[0].slice(1, -1)))
  })
  const reshaped = texts.filter((written) => JSON.stringify(textLines(written.join(''), lineBreaksOf(written))) !== JSON.stringify(written))
  expect(reshaped.length / texts.length).toBeLessThan(0.01)
})

test.skipIf(blank)(
  'a blank copy of the corpus leaves no script reference undefined and a slot for every map the engine names',
  async () => {
    const files = await corpusCopy('src', 'include', 'data', 'asm')
    const before = new Set((await scriptTexts(files)).flatMap((text) => [...text.matchAll(labelDefinition)].map((match) => match[1])))
    const report = await new BlankProject(files).create({
      map: 'FirstTown',
      width: 20,
      height: 20,
      primaryTileset: 'gTileset_General',
      secondaryTileset: 'gTileset_Petalburg',
      x: 3,
      y: 2,
    })
    const texts = await scriptTexts(files)
    const defined = new Set(texts.flatMap((text) => [...text.matchAll(labelDefinition)].map((match) => match[1])))
    const referenced = new Set(texts.flatMap((text) => text.match(/[A-Za-z_][A-Za-z0-9_]*/g) ?? []).filter((word) => before.has(word)))
    expect([...referenced].filter((label) => !defined.has(label))).toEqual([])
    expect(report.removed.maps).toBe(maps.length)
    expect(report.kept.sharedScripts).toContain('data/scripts/pkmn_center_nurse.inc')
    expect(report.removed.sharedScripts).toContain('data/scripts/new_game.inc')
    const slots = await files.readText('include/constants/engine_map_slots.h')
    const survivors = await Promise.all(['src/field_specials.c', 'src/region_map.c', 'src/secret_base.c'].map((path) => files.readText(path)))
    const named = new Set(survivors.flatMap((text) => [...text.matchAll(/MAP_(?:GROUP|NUM)\((MAP_[A-Z0-9_]+)\)/g)].map((match) => match[1])))
    expect(named.size).toBeGreaterThan(50)
    expect([...named].filter((id) => id !== 'MAP_UNDEFINED' && !slots.includes(`    ${id} = `))).toEqual([])
  },
  60_000,
)
