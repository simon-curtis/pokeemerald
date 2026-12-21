import { words } from './binary'
import type { ProjectFiles } from './files'
import { decodeIndexedPng, encodeRgbaPng } from './png'

interface TilesetRecord {
  readonly label: string
  readonly secondary: boolean
  readonly tilesPath?: string
  readonly palettePaths: readonly string[]
  readonly packedPalettesPath?: string
  readonly metatilesPath?: string
  readonly attributesPath?: string
}

interface Atlas {
  readonly png: Uint8Array
  readonly metatileCounts: readonly [primary: number, secondary: number]
  readonly behaviors: readonly number[]
  readonly overhead: readonly number[]
}

class UnknownTilesetError extends Error {
  constructor(label: string) {
    super(`No tileset named ${label}`)
  }
}

const primaryMetatiles = 512
const primaryTiles = 512
const primaryPalettes = 6
const totalPalettes = 13
const metatileSize = 16
const tileSize = 8
const atlasColumns = 32
const atlasSide = atlasColumns * metatileSize
const tilesPerSheetRow = 16
const coveredLayer = 1
const subtilesPerLayer = 4

const sourcePaths = ['src/data/tilesets/headers.h', 'src/data/tilesets/metatiles.h', 'src/data/tilesets/graphics.h', 'src/graphics.c']

const headerPattern = /const struct Tileset (gTileset_\w+)\s*=\s*\{([^}]*)\}/g
const fieldPattern = /\.(\w+)\s*=\s*(\w+)/g
const graphicPattern = /const u32 (\w+)\[\]\s*=\s*INC\w+\("([^"]+)"/g
const paletteTablePattern = /const u16 (\w+)\[\]\[16\]\s*=\s*\{([^}]*)\}/g
const binaryPattern = /const u16 (\w+)\[\]\s*=\s*INCBIN_U16\("([^"]+)"\)/g
const quotedPath = /"([^"]+\.pal)"/g
const packedPalettesPattern = /const u16 (\w+)\[\]\[16\]\s*=\s*INCBIN_U16\("([^"]+\.gbapal)"\)/g
const packedTilesExtension = '.4bpp'
const packedTileBytes = 32
const colorsPerPalette = 16

function pathsByName(text: string, pattern: RegExp) {
  return new Map([...text.matchAll(pattern)].map((match) => [match[1], match[2]]))
}

function unpackedPalettes(bytes: Uint8Array) {
  const colors = words(bytes)
  const channel = (color: number, shift: number) => ((color >> shift) & 0x1f) << 3
  return Array.from({ length: Math.floor(colors.length / colorsPerPalette) }, (_, slot) =>
    Uint8Array.from(
      [...colors.subarray(slot * colorsPerPalette, (slot + 1) * colorsPerPalette)].flatMap((color) => [
        channel(color, 0),
        channel(color, 5),
        channel(color, 10),
      ]),
    ),
  )
}

function unpackedTiles(bytes: Uint8Array) {
  const count = Math.floor(bytes.length / packedTileBytes)
  const width = tilesPerSheetRow * tileSize
  const height = Math.ceil(count / tilesPerSheetRow) * tileSize
  const pixels = new Uint8Array(width * height)
  for (let index = 0; index < count * packedTileBytes * 2; index++) {
    const [tile, within] = [Math.floor(index / (packedTileBytes * 2)), index % (packedTileBytes * 2)]
    const x = (tile % tilesPerSheetRow) * tileSize + (within % tileSize)
    const y = Math.floor(tile / tilesPerSheetRow) * tileSize + Math.floor(within / tileSize)
    pixels[y * width + x] = (bytes[index >> 1] >> ((index & 1) * 4)) & 0xf
  }
  return { width, height, pixels }
}

function parsePalette(text: string) {
  const colors = text.trim().split(/\r?\n/).slice(3, 19)
  return Uint8Array.from(colors.flatMap((line) => line.trim().split(/\s+/).slice(0, 3).map(Number)))
}

class TilesetTable {
  private readonly byLabel: ReadonlyMap<string, TilesetRecord>

  private constructor(records: readonly TilesetRecord[]) {
    this.byLabel = new Map(records.map((record) => [record.label, record]))
  }

  static async load(files: ProjectFiles) {
    const [headers, metatiles, ...graphicSources] = await Promise.all(sourcePaths.map((path) => files.readText(path)))
    const graphics = graphicSources.join('\n')
    const tiles = pathsByName(graphics, graphicPattern)
    const palettes = pathsByName(graphics, paletteTablePattern)
    const binaries = pathsByName(metatiles, binaryPattern)
    const packedPalettes = pathsByName(graphics, packedPalettesPattern)
    const records = [...headers.matchAll(headerPattern)].map(([, label, body]): TilesetRecord => {
      const fields = pathsByName(body, fieldPattern)
      return {
        label,
        secondary: fields.get('isSecondary') === 'TRUE',
        tilesPath: tiles.get(fields.get('tiles') ?? ''),
        palettePaths: [...(palettes.get(fields.get('palettes') ?? '') ?? '').matchAll(quotedPath)].map((match) => match[1]),
        packedPalettesPath: packedPalettes.get(fields.get('palettes') ?? ''),
        metatilesPath: binaries.get(fields.get('metatiles') ?? ''),
        attributesPath: binaries.get(fields.get('metatileAttributes') ?? ''),
      }
    })
    return new TilesetTable(records)
  }

  get all() {
    return [...this.byLabel.values()]
  }

  find(label: string) {
    return this.byLabel.get(label)
  }

  require(label: string) {
    const record = this.find(label)
    if (!record) throw new UnknownTilesetError(label)
    return record
  }
}

class Tileset {
  private constructor(
    readonly record: TilesetRecord,
    private readonly sheet: { width: number; height: number; pixels: Uint8Array },
    private readonly palettes: readonly Uint8Array[],
    readonly metatiles: Uint16Array,
    readonly attributes: Uint16Array,
  ) {}

  static async load(files: ProjectFiles, record: TilesetRecord) {
    const bytes = async (path: string | undefined) => (path !== undefined && (await files.exists(path)) ? files.readBytes(path) : new Uint8Array())
    const [sheet, metatiles, attributes, packedPalettes, palettes] = await Promise.all([
      bytes(record.tilesPath),
      bytes(record.metatilesPath),
      bytes(record.attributesPath),
      bytes(record.packedPalettesPath),
      Promise.all(record.palettePaths.map(async (path) => parsePalette(await files.readText(path)))),
    ])
    const image =
      sheet.length === 0
        ? { width: 0, height: 0, pixels: new Uint8Array() }
        : record.tilesPath?.endsWith(packedTilesExtension)
          ? unpackedTiles(sheet)
          : decodeIndexedPng(sheet)
    return new Tileset(record, image, palettes.length > 0 ? palettes : unpackedPalettes(packedPalettes), words(metatiles), words(attributes))
  }

  static empty(label: string) {
    const record = { label, secondary: true, palettePaths: [] }
    return new Tileset(record, { width: 0, height: 0, pixels: new Uint8Array() }, [], new Uint16Array(), new Uint16Array())
  }

  drawsOverhead(index: number) {
    const covered = (this.attributes[index] ?? 0) >> 12 === coveredLayer
    return !covered && this.metatiles.slice(index * 8 + subtilesPerLayer, index * 8 + subtilesPerLayer * 2).some((subtile) => (subtile & 0x3ff) !== 0)
  }

  get metatileCount() {
    return this.metatiles.length >> 3
  }

  palette(slot: number) {
    return this.palettes[slot]
  }

  solid(tile: number) {
    for (let y = 0; y < tileSize; y++) for (let x = 0; x < tileSize; x++) if (this.pixel(tile, x, y) === 0) return false
    return true
  }

  pixel(tile: number, x: number, y: number) {
    const column = (tile % tilesPerSheetRow) * tileSize + x
    const row = Math.floor(tile / tilesPerSheetRow) * tileSize + y
    return row < this.sheet.height && column < this.sheet.width ? this.sheet.pixels[row * this.sheet.width + column] : 0
  }
}

interface Drawn {
  readonly parts: readonly number[]
  readonly attribute: number
}

function empty(part: number) {
  return (part & 0x3ff) === 0
}

class TilesetPair {
  private plain?: readonly { readonly metatile: number; readonly parts: readonly number[] }[]

  constructor(
    readonly primary: Tileset,
    readonly secondary: Tileset,
  ) {}

  static async load(files: ProjectFiles, table: TilesetTable, primaryLabel: string, secondaryLabel: string) {
    const secondary = table.find(secondaryLabel)
    return new TilesetPair(
      await Tileset.load(files, table.require(primaryLabel)),
      secondary ? await Tileset.load(files, secondary) : Tileset.empty(secondaryLabel),
    )
  }

  get metatileCount() {
    return primaryMetatiles + this.secondary.metatileCount
  }

  find(drawn: Drawn) {
    for (let metatile = 0; metatile < this.metatileCount; metatile++) {
      if (metatile === this.primary.metatileCount) metatile = primaryMetatiles
      if (this.attributeOf(metatile) === drawn.attribute && this.partsOf(metatile).every((part, index) => part === drawn.parts[index])) return metatile
    }
    return undefined
  }

  combined(top: number, ground: number, isGround: (metatile: number) => boolean): Drawn | null {
    const parts = this.partsOf(top)
    const backdrop = this.backdropOf(top, isGround)
    const under = this.groundOf(ground)
    if (!backdrop.some(Boolean) || backdrop.some((replaced, quarter) => replaced && under[quarter] === undefined)) return null
    const lower = parts.slice(0, subtilesPerLayer).map((part, quarter) => (backdrop[quarter] ? under[quarter]! : part))
    if (lower.every((part, quarter) => part === parts[quarter])) return null
    return { parts: [...lower, ...parts.slice(subtilesPerLayer)], attribute: this.attributeOf(top) }
  }

  extended(drawn: readonly Drawn[]) {
    const metatiles = Uint16Array.from([...this.secondary.metatiles, ...drawn.flatMap(({ parts }) => parts)])
    const attributes = Uint16Array.from([...this.secondary.attributes.subarray(0, this.secondary.metatileCount), ...drawn.map(({ attribute }) => attribute)])
    return { metatiles: new Uint8Array(metatiles.buffer), attributes: new Uint8Array(attributes.buffer) }
  }

  private partsOf(metatile: number) {
    const [tileset, index] = metatile < primaryMetatiles ? [this.primary, metatile] : [this.secondary, metatile - primaryMetatiles]
    return Array.from({ length: subtilesPerLayer * 2 }, (_, part) => tileset.metatiles[index * 8 + part] ?? 0)
  }

  private attributeOf(metatile: number) {
    return (metatile < primaryMetatiles ? this.primary.attributes[metatile] : this.secondary.attributes[metatile - primaryMetatiles]) ?? 0
  }

  private plainTiles() {
    return (this.plain ??= Array.from({ length: this.metatileCount }, (_, metatile) => ({ metatile, parts: this.partsOf(metatile) })).filter(
      ({ parts }) => parts.slice(subtilesPerLayer).every(empty) && !parts.slice(0, subtilesPerLayer).every(empty),
    ))
  }

  private backdropOf(metatile: number, isGround: (metatile: number) => boolean) {
    const parts = this.partsOf(metatile)
    const nothing = [false, false, false, false]
    if (parts.slice(subtilesPerLayer).every(empty)) return nothing
    const shared = (plain: readonly number[]) => plain.slice(0, subtilesPerLayer).map((part, quarter) => part === parts[quarter])
    const count = (flags: readonly boolean[]) => flags.filter(Boolean).length
    return this.plainTiles()
      .filter((plain) => isGround(plain.metatile))
      .reduce((best, plain) => (count(shared(plain.parts)) > count(best) ? shared(plain.parts) : best), nothing)
  }

  private groundOf(metatile: number) {
    const parts = this.partsOf(metatile)
    return Array.from({ length: subtilesPerLayer }, (_, quarter) => {
      const [lower, upper] = [parts[quarter], parts[quarter + subtilesPerLayer]]
      if (empty(upper)) return lower
      return this.sheetOf(upper).solid((upper & 0x3ff) % primaryTiles) ? upper : undefined
    })
  }

  private sheetOf(part: number) {
    return (part & 0x3ff) < primaryTiles ? this.primary : this.secondary
  }

  get behaviors() {
    return [...this.attributesOf(this.primary), ...this.attributesOf(this.secondary)].map((attribute) => attribute & 0xff)
  }

  get overhead() {
    return [this.primary, this.secondary].flatMap((tileset, half) =>
      Array.from({ length: Math.min(tileset.metatileCount, primaryMetatiles) }, (_, index) => index)
        .filter((index) => tileset.drawsOverhead(index))
        .map((index) => half * primaryMetatiles + index),
    )
  }

  atlas(): Atlas {
    const rgba = new Uint8Array(atlasSide * atlasSide * 2 * 4)
    this.paint(rgba, this.primary, 0)
    this.paint(rgba, this.secondary, primaryMetatiles)
    return {
      png: encodeRgbaPng(atlasSide, atlasSide * 2, rgba),
      metatileCounts: [this.primary.metatileCount, this.secondary.metatileCount],
      behaviors: this.behaviors,
      overhead: this.overhead,
    }
  }

  private attributesOf(tileset: Tileset) {
    return Array.from({ length: primaryMetatiles }, (_, index) => tileset.attributes[index] ?? 0)
  }

  private paint(rgba: Uint8Array, tileset: Tileset, firstId: number) {
    for (let index = 0; index < Math.min(tileset.metatileCount, primaryMetatiles); index++) {
      const left = ((firstId + index) % atlasColumns) * metatileSize
      const top = Math.floor((firstId + index) / atlasColumns) * metatileSize
      const covered = (tileset.attributes[index] ?? 0) >> 12 === coveredLayer
      this.fillBlack(rgba, left, top)
      for (let subtile = 0; subtile < subtilesPerLayer * 2; subtile++) {
        const over = subtile >= subtilesPerLayer && !covered
        const x = left + (subtile % 2) * tileSize
        const y = top + (over ? atlasSide : 0) + ((subtile >> 1) % 2) * tileSize
        this.blit(rgba, tileset.metatiles[index * 8 + subtile], x, y)
      }
    }
  }

  private fillBlack(rgba: Uint8Array, left: number, top: number) {
    for (let y = top; y < top + metatileSize; y++) {
      for (let x = left; x < left + metatileSize; x++) rgba[(y * atlasSide + x) * 4 + 3] = 255
    }
  }

  private blit(rgba: Uint8Array, subtile: number, left: number, top: number) {
    const tile = subtile & 0x3ff
    const [flipX, flipY, slot] = [(subtile & 0x400) !== 0, (subtile & 0x800) !== 0, subtile >> 12]
    const sheet = this.sheetOf(subtile)
    const palette = slot < totalPalettes ? (slot < primaryPalettes ? this.primary : this.secondary).palette(slot) : undefined
    if (!palette) return
    for (let y = 0; y < tileSize; y++) {
      for (let x = 0; x < tileSize; x++) {
        const color = sheet.pixel(tile % primaryTiles, flipX ? tileSize - 1 - x : x, flipY ? tileSize - 1 - y : y)
        if (color === 0) continue
        const target = ((top + y) * atlasSide + left + x) * 4
        rgba.set(palette.subarray(color * 3, color * 3 + 3), target)
        rgba[target + 3] = 255
      }
    }
  }
}

export { primaryMetatiles, Tileset, TilesetPair, TilesetTable, UnknownTilesetError, type Atlas, type Drawn, type TilesetRecord }
