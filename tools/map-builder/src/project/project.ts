import { z } from 'zod'
import { words } from './binary'
import { ConstantIndex, type ConstantCategory } from './constants'
import { eventsOutside, withEventsShifted, withoutEvents } from './events'
import type { ProjectFiles } from './files'
import { LayoutTable, type Layout } from './layouts'
import { BlockGrid, unpackBlock, type Block } from './map-bin'
import {
  MapGroups,
  mapPath,
  mapSlotsPath,
  reservedGroup,
  readMap,
  scriptsPath,
  UnknownMapError,
  writeMap,
  type Connection,
  type EventRecord,
  type MapDocument,
} from './maps'
import type { UsualMovement } from './movement'
import { mapName, tilesetLabel, upperSnake } from './names'
import { NewGameSettings, type NewGame } from './new-game'
import { ScriptDocument } from './scripts/document'
import { ScriptLibrary } from './scripts/library'
import { MacroCatalog } from './scripts/macros'
import { IconTable } from './icons'
import { SpriteTable } from './sprites'
import { primaryMetatiles, TilesetPair, TilesetTable, type Atlas, type Drawn } from './tilesets'

interface Neighbor {
  readonly direction: Connection['direction']
  readonly offset: number
  readonly name: string
}

interface LayoutView {
  readonly name: string
  readonly layout: Layout
  readonly cells: readonly number[]
  readonly border: readonly number[]
}

interface MapView extends LayoutView {
  readonly map: MapDocument
  readonly events: Pick<MapDocument, 'object_events' | 'warp_events' | 'coord_events' | 'bg_events'>
  readonly eventsOwner: string
  readonly scriptsOwner: string
  readonly sharesLayoutWith: readonly string[]
  readonly neighbors: readonly Neighbor[]
}

interface BlockChange extends Partial<Block> {
  readonly x: number
  readonly y: number
}

interface ResizeRequest {
  readonly left: number
  readonly top: number
  readonly right: number
  readonly bottom: number
  readonly outside: 'reject' | 'remove'
}

interface ResizePlan {
  readonly width: number
  readonly height: number
  readonly affectedMaps: readonly string[]
  readonly outside: readonly { map: string; id: string; x: number; y: number }[]
  readonly blocked: boolean
}

interface NewMap {
  readonly name: string
  readonly group: string
  readonly width: number
  readonly height: number
  readonly primaryTileset: string
  readonly secondaryTileset: string
  readonly regionSection?: string
}

type MapProperties = Partial<Record<(typeof propertyKeys)[number], string | boolean>>

class ProjectError extends Error {}

type CombinedTiles = Readonly<Record<string, { readonly top: number; readonly ground: number }>>

const combinedSchema = z.record(z.string(), z.object({ top: z.number().int(), ground: z.number().int() }))

function combinedPath(metatilesPath: string) {
  return metatilesPath.replace(/[^/]+$/, 'combined.json')
}

const propertyKeys = [
  'music',
  'weather',
  'map_type',
  'region_map_section',
  'battle_scene',
  'requires_flash',
  'allow_cycling',
  'allow_escaping',
  'allow_running',
  'show_map_name',
] as const

const propertyCategories: Partial<Record<(typeof propertyKeys)[number], ConstantCategory>> = {
  music: 'songs',
  weather: 'weathers',
  map_type: 'mapTypes',
  region_map_section: 'regionSections',
  battle_scene: 'battleScenes',
}

const includesPath = 'data/event_scripts.s'
const standardScriptsEnd = 'gStdScripts_End::'
const largestSide = 255
const borderBlocks = 4
const horizontal: ReadonlySet<string> = new Set(['up', 'down'])
const vertical: ReadonlySet<string> = new Set(['left', 'right'])

function includeLine(name: string) {
  return `\t.include "${scriptsPath(name)}"`
}

function cached<T>(load: () => Promise<T>) {
  let value: Promise<T> | undefined
  return { get: () => (value ??= load()), clear: () => void (value = undefined) }
}

class Project {
  readonly newGame: NewGameSettings
  private readonly tilesetTable = cached(() => TilesetTable.load(this.files))
  private readonly constantIndex = cached(() => ConstantIndex.load(this.files))
  private readonly spriteTable = cached(() => SpriteTable.load(this.files))
  private readonly iconTable = cached(() => IconTable.load(this.files))
  private readonly macroCatalog = cached(() => MacroCatalog.load(this.files))
  private readonly scriptLibrary = cached(() => ScriptLibrary.load(this.files))
  private readonly mapIds = cached(() => this.loadMapIds())
  private readonly atlases = new Map<string, Promise<Atlas>>()

  constructor(readonly files: ProjectFiles) {
    this.newGame = new NewGameSettings(files)
  }

  tilesets = () => this.tilesetTable.get()
  constants = () => this.constantIndex.get()
  sprites = () => this.spriteTable.get()
  icons = () => this.iconTable.get()
  macros = () => this.macroCatalog.get()
  scripts = () => this.scriptLibrary.get()
  groups = () => MapGroups.load(this.files)
  layouts = () => LayoutTable.load(this.files)

  async changed(path: string) {
    if (path.startsWith('data/tilesets/') || path.startsWith('src/data/tilesets/')) {
      this.tilesetTable.clear()
      this.atlases.clear()
    }
    if (path.startsWith('include/constants/') || path.startsWith('src/data/')) this.constantIndex.clear()
    if (path.startsWith('src/data/object_events/') || path.startsWith('graphics/object_events/')) this.spriteTable.clear()
    if (path.startsWith('src/data/')) this.iconTable.clear()
    if (path.startsWith('asm/macros')) this.macroCatalog.clear()
    if (path.endsWith('map.json') || path.endsWith('map_groups.json')) this.mapIds.clear()
    if (path.endsWith('.inc') && path.startsWith('data/')) await (await this.scripts()).reload(this.files, path)
  }

  async map(name: string) {
    const groups = await this.groups()
    return readMap(this.files, groups.require(mapName(name)))
  }

  async layoutView(name: string): Promise<LayoutView> {
    const map = await this.map(name)
    const layout = (await this.layouts()).require(map.layout)
    const [grid, border] = await Promise.all([this.grid(layout), this.files.readBytes(layout.border_filepath)])
    return { name: map.name, layout, cells: [...grid.cells], border: [...words(border)] }
  }

  async mapView(name: string): Promise<MapView> {
    const [view, map, ids] = await Promise.all([this.layoutView(name), this.map(name), this.mapIds.get()])
    const eventsOwner = map.shared_events_map ?? map.name
    const owner = eventsOwner === map.name ? map : await this.map(eventsOwner)
    const sharing = [...ids.values()].filter((other) => other.layout === map.layout && other.name !== map.name)
    const neighbors = (map.connections ?? []).flatMap((connection): Neighbor[] => {
      const neighbor = ids.get(connection.map)
      return neighbor ? [{ direction: connection.direction, offset: connection.offset, name: neighbor.name }] : []
    })
    return {
      ...view,
      map,
      events: {
        object_events: owner.object_events ?? [],
        warp_events: owner.warp_events ?? [],
        coord_events: owner.coord_events ?? [],
        bg_events: owner.bg_events ?? [],
      },
      eventsOwner,
      scriptsOwner: map.shared_scripts_map ?? map.name,
      sharesLayoutWith: sharing.map((other) => other.name),
      neighbors,
    }
  }

  async combineTiles(name: string, pairs: readonly { top: number; ground: number }[], movement: UsualMovement) {
    const { primary_tileset: primary, secondary_tileset: secondary } = (await this.layouts()).require((await this.map(name)).layout)
    const table = await this.tilesets()
    const record = table.require(secondary)
    if (!record.secondary || record.metatilesPath === undefined || record.attributesPath === undefined)
      throw new ProjectError(`${secondary} has no metatile files to add tiles to`)
    const pair = await TilesetPair.load(this.files, table, primary, secondary)
    const made = await this.combinedTiles(secondary)
    const usual = movement.forPair(primary, secondary, pair.metatileCount - primaryMetatiles)
    const added: { drawn: Drawn; top: number; ground: number }[] = []
    const same = (a: Drawn, b: Drawn) => a.attribute === b.attribute && a.parts.every((part, index) => part === b.parts[index])
    const tiles = pairs.map(({ top, ground }) => {
      const source = made[top]?.top ?? top
      const drawn = pair.combined(source, ground, (metatile) => (usual[metatile] & 3) === 0)
      if (!drawn) return source
      const known = pair.find(drawn)
      if (known !== undefined) return known
      const waiting = added.findIndex((other) => same(other.drawn, drawn))
      return pair.metatileCount + (waiting >= 0 ? waiting : added.push({ drawn, top: source, ground }) - 1)
    })
    if (pair.metatileCount + added.length > primaryMetatiles * 2) throw new ProjectError(`${secondary} has no room for ${added.length} more tiles`)
    if (added.length === 0) return { tiles, added: 0 }
    const files = pair.extended(added.map(({ drawn }) => drawn))
    const origins = Object.fromEntries(added.map(({ top, ground }, index) => [pair.metatileCount + index, { top, ground }]))
    await this.files.writeBytes(record.metatilesPath, files.metatiles)
    await this.files.writeBytes(record.attributesPath, files.attributes)
    await this.files.writeText(combinedPath(record.metatilesPath), `${JSON.stringify({ ...made, ...origins }, null, 2)}\n`)
    this.atlases.clear()
    return { tiles, added: added.length }
  }

  async combinedTiles(secondary: string): Promise<CombinedTiles> {
    const path = (await this.tilesets()).find(secondary)?.metatilesPath
    if (path === undefined || !(await this.files.exists(combinedPath(path)))) return {}
    return combinedSchema.parse(JSON.parse(await this.files.readText(combinedPath(path))))
  }

  atlas(primary: string, secondary: string) {
    const key = `${primary}|${secondary}`
    const existing = this.atlases.get(key)
    if (existing) return existing
    const built = this.tilesets().then(async (table) => (await TilesetPair.load(this.files, table, primary, secondary)).atlas())
    this.atlases.set(key, built)
    return built
  }

  async paint(name: string, changes: readonly BlockChange[]) {
    const layout = (await this.layouts()).require((await this.map(name)).layout)
    const grid = await this.grid(layout)
    const outside = changes.find((change) => !grid.contains(change.x, change.y))
    if (outside) throw new ProjectError(`Cell ${outside.x}, ${outside.y} is outside ${name}`)
    const merged = changes.map((change) => ({ ...grid.at(change.x, change.y), ...change }))
    await this.files.writeBytes(layout.blockdata_filepath, grid.withBlocks(merged).encode())
  }

  async setEvents(name: string, events: MapView['events']) {
    const map = await this.map(name)
    const owner = map.shared_events_map === undefined ? map : await this.map(map.shared_events_map)
    await writeMap(this.files, { ...owner, ...events })
  }

  async editMap(name: string, edit: (map: MapDocument) => MapDocument) {
    const map = await this.map(name)
    const edited = edit(map)
    await writeMap(this.files, edited)
    return edited
  }

  async setProperties(name: string, properties: MapProperties) {
    const constants = await this.constants()
    for (const key of propertyKeys) {
      const value = properties[key]
      const category = propertyCategories[key]
      if (value === undefined) continue
      if (category ? typeof value !== 'string' || !constants.has(category, value) : typeof value !== 'boolean') {
        throw new ProjectError(`${JSON.stringify(value)} is not a valid ${key}`)
      }
    }
    const known = Object.fromEntries(propertyKeys.flatMap((key) => (properties[key] === undefined ? [] : [[key, properties[key]]])))
    return this.editMap(name, (map) => ({ ...map, ...known }))
  }

  async setTilesets(name: string, primary: string, secondary: string) {
    const [layouts, tilesets, map] = await Promise.all([this.layouts(), this.tilesets(), this.map(name)])
    const [first, second] = [tilesets.require(tilesetLabel(primary)), tilesets.require(tilesetLabel(secondary))]
    if (first.secondary || !second.secondary) throw new ProjectError(`${primary} must be a primary tileset and ${secondary} a secondary one`)
    await layouts.with({ ...layouts.require(map.layout), primary_tileset: primary, secondary_tileset: secondary }).save()
  }

  async planResize(name: string, request: ResizeRequest): Promise<ResizePlan> {
    return (await this.resizing(name, request)).plan
  }

  async resize(name: string, request: ResizeRequest) {
    const { plan, layouts, layout, grid, sharing, others } = await this.resizing(name, request)
    if (plan.blocked) throw new ProjectError(`${plan.outside.length} events would fall outside the map`)
    const fill = unpackBlock(words(await this.files.readBytes(layout.border_filepath))[0] ?? 0)
    const resized = grid.resized(plan.width, plan.height, request.left, request.top, fill)
    const ids = new Set(sharing.map((map) => map.id))
    const shifted = sharing.map((map) => {
      const moved = this.withConnectionsShifted(withEventsShifted(map, request.left, request.top), () => true, request.left, request.top)
      return withoutEvents(
        moved,
        eventsOutside(moved, plan.width, plan.height).map((event) => event.id),
      )
    })
    const reciprocal = others.flatMap((map) => {
      const moved = this.withConnectionsShifted(map, (connection) => ids.has(connection.map), -request.left, -request.top)
      return moved === map ? [] : [moved]
    })
    await this.files.writeBytes(layout.blockdata_filepath, resized.encode())
    await layouts.with({ ...layout, width: plan.width, height: plan.height }).save()
    for (const map of [...shifted, ...reciprocal]) await writeMap(this.files, map)
    this.mapIds.clear()
    return plan
  }

  async createMap(request: NewMap) {
    const name = mapName(request.name)
    const [groups, layouts, tilesets] = await Promise.all([this.groups(), this.layouts(), this.tilesets()])
    const layoutId = `LAYOUT_${upperSnake(name)}`
    if (groups.has(name) || layouts.find(layoutId) || (await this.files.exists(`data/maps/${name}`))) throw new ProjectError(`${name} already exists`)
    if (!/^gMapGroup_[A-Za-z0-9_]+$/.test(request.group)) throw new ProjectError(`${request.group} is not a map group name`)
    if (request.group === reservedGroup) throw new ProjectError(`${reservedGroup} is kept empty for the engine`)
    this.requireSize(request.width, request.height)
    const [primary, secondary] = [tilesets.require(tilesetLabel(request.primaryTileset)), tilesets.require(tilesetLabel(request.secondaryTileset))]
    if (primary.secondary || !secondary.secondary) throw new ProjectError('Tilesets must be one primary and one secondary')
    const layout: Layout = {
      id: layoutId,
      name: `${name}_Layout`,
      width: request.width,
      height: request.height,
      primary_tileset: primary.label,
      secondary_tileset: secondary.label,
      border_filepath: `data/layouts/${name}/border.bin`,
      blockdata_filepath: `data/layouts/${name}/map.bin`,
    }
    const fill: Block = { metatile: 1, collision: 0, elevation: 3 }
    const sibling = groups.groups.find((entry) => entry.group === request.group)?.maps[0]
    const setting = sibling === undefined ? undefined : await this.map(sibling)
    const map: MapDocument = {
      id: `MAP_${upperSnake(name)}`,
      name,
      layout: layoutId,
      music: setting?.music ?? 'MUS_LITTLEROOT',
      region_map_section: request.regionSection ?? setting?.region_map_section ?? 'MAPSEC_LITTLEROOT_TOWN',
      requires_flash: false,
      weather: 'WEATHER_SUNNY',
      map_type: 'MAP_TYPE_TOWN',
      allow_cycling: true,
      allow_escaping: false,
      allow_running: true,
      show_map_name: true,
      battle_scene: 'MAP_BATTLE_SCENE_NORMAL',
      connections: null,
      object_events: [],
      warp_events: [],
      coord_events: [],
      bg_events: [],
    }
    const includes = await this.files.readText(includesPath)
    const lastInclude = includes.lastIndexOf('\t.include "data/maps/')
    const anchor = lastInclude >= 0 ? lastInclude : includes.indexOf(standardScriptsEnd)
    if (anchor < 0) throw new ProjectError(`${includesPath} has no place for map script includes`)
    const lineEnd = includes.indexOf('\n', anchor)
    await this.files.writeBytes(layout.blockdata_filepath, BlockGrid.filled(request.width, request.height, fill).encode())
    await this.files.writeBytes(layout.border_filepath, BlockGrid.filled(borderBlocks, 1, { ...fill, collision: 1 }).encode())
    await writeMap(this.files, map)
    const scripts = ScriptDocument.parse(`${name}_MapScripts::\n\t.byte 0\n`)
    await (await this.scripts()).save(this.files, scriptsPath(name), scripts)
    await this.files.writeText(includesPath, `${includes.slice(0, lineEnd)}\n${includeLine(name)}${includes.slice(lineEnd)}`)
    await layouts.with(layout).save()
    await groups.withMap(request.group, name).save()
    this.mapIds.clear()
    return map
  }

  async removeMap(name: string) {
    const [groups, layouts, ids, map] = await Promise.all([this.groups(), this.layouts(), this.mapIds.get(), this.map(name)])
    const referrers = [...ids.values()].filter((other) => other.name !== name && this.refersTo(other, map)).map((other) => other.name)
    if (referrers.length > 0) throw new ProjectError(`${name} is still used by ${referrers.join(', ')}`)
    if (await this.isSlotFallback(groups, name)) throw new ProjectError(`${name} is where warps to missing maps land, so it has to stay`)
    const layoutShared = [...ids.values()].some((other) => other.name !== name && other.layout === map.layout)
    const includes = await this.files.readText(includesPath)
    await groups.withoutMap(name).save()
    await this.files.writeText(includesPath, includes.replace(`${includeLine(name)}\n`, ''))
    ;(await this.scripts()).forget(scriptsPath(name))
    await this.files.remove(`data/maps/${name}`)
    if (!layoutShared) {
      await layouts.without(map.layout).save()
      await this.files.remove(`data/layouts/${name}`)
    }
    this.mapIds.clear()
  }

  private async isSlotFallback(groups: MapGroups, name: string) {
    const [reserved, first] = groups.groups
    return reserved?.group === reservedGroup && first?.maps[0] === name && (await this.files.exists(mapSlotsPath))
  }

  async renameLabel(label: string, replacement: string) {
    const [library, ids] = await Promise.all([this.scripts(), this.mapIds.get()])
    if (library.owner(replacement) !== undefined) throw new ProjectError(`${replacement} already exists`)
    const owner = library.owner(label)
    if (owner === undefined) throw new ProjectError(`No label named ${label}`)
    for (const path of library.paths) {
      const document = library.document(path)
      const renamed = path === owner ? document.withLabelRenamed(label, replacement) : document.withReferencesRenamed(label, replacement)
      if (renamed.print() !== document.print()) await library.save(this.files, path, renamed)
    }
    for (const map of ids.values()) {
      const renamed = this.withScriptRenamed(map, label, replacement)
      if (renamed !== map) await writeMap(this.files, renamed)
    }
    this.mapIds.clear()
  }

  async setNewGame(config: NewGame) {
    const start = config.mode === 'custom' && (await this.groups()).has(config.mapName) ? await this.map(config.mapName) : undefined
    const layout = start && (await this.layouts()).require(start.layout)
    return this.newGame.write(config, start && layout ? { map: start, layout } : undefined, await this.constants())
  }

  async mapNamed(id: string) {
    const map = (await this.mapIds.get()).get(id)
    if (!map) throw new UnknownMapError(id)
    return map.name
  }

  async mapIdentifiers() {
    return [...(await this.mapIds.get()).keys()]
  }

  private async loadMapIds() {
    const names = (await this.groups()).names
    const maps = await Promise.all(names.map((name) => readMap(this.files, name)))
    return new Map(maps.map((map) => [map.id, map]))
  }

  private async grid(layout: Layout) {
    return BlockGrid.decode(await this.files.readBytes(layout.blockdata_filepath), layout.width, layout.height)
  }

  private requireSize(width: number, height: number) {
    const valid = [width, height].every((side) => Number.isInteger(side) && side >= 1 && side <= largestSide)
    if (!valid) throw new ProjectError(`A map must be between 1 and ${largestSide} cells on each side`)
  }

  private async resizing(name: string, request: ResizeRequest) {
    const [layouts, ids, map] = await Promise.all([this.layouts(), this.mapIds.get(), this.map(name)])
    const layout = layouts.require(map.layout)
    const [width, height] = [layout.width + request.left + request.right, layout.height + request.top + request.bottom]
    this.requireSize(width, height)
    const all = [...ids.values()]
    const sharing = all.filter((other) => other.layout === layout.id)
    const outside = sharing.flatMap((other) =>
      eventsOutside(withEventsShifted(other, request.left, request.top), width, height).map((event) => ({
        map: other.name,
        id: event.id,
        x: Number(event.record.x),
        y: Number(event.record.y),
      })),
    )
    const plan: ResizePlan = {
      width,
      height,
      affectedMaps: sharing.map((other) => other.name),
      outside,
      blocked: outside.length > 0 && request.outside === 'reject',
    }
    return { plan, layouts, layout, grid: await this.grid(layout), sharing, others: all.filter((other) => other.layout !== layout.id) }
  }

  private withConnectionsShifted(map: MapDocument, applies: (connection: Connection) => boolean, columns: number, rows: number) {
    const shift = (connection: Connection) => (horizontal.has(connection.direction) ? columns : vertical.has(connection.direction) ? rows : 0)
    if (!map.connections?.some((connection) => applies(connection) && shift(connection) !== 0)) return map
    const connections = map.connections.map((connection) =>
      applies(connection) ? { ...connection, offset: connection.offset + shift(connection) } : connection,
    )
    return { ...map, connections }
  }

  private refersTo(other: MapDocument, target: MapDocument) {
    const connected = other.connections?.some((connection) => connection.map === target.id) ?? false
    const warped = other.warp_events?.some((warp) => warp.dest_map === target.id) ?? false
    return connected || warped || other.shared_events_map === target.name || other.shared_scripts_map === target.name
  }

  private withScriptRenamed(map: MapDocument, label: string, replacement: string) {
    const collections = ['object_events', 'coord_events', 'bg_events'] as const
    if (!collections.some((collection) => map[collection]?.some((event) => event.script === label))) return map
    const renamed = (events: EventRecord[] | undefined) => events?.map((event) => (event.script === label ? { ...event, script: replacement } : event))
    return { ...map, ...Object.fromEntries(collections.flatMap((collection) => (map[collection] ? [[collection, renamed(map[collection])]] : []))) }
  }
}

export {
  mapPath,
  Project,
  ProjectError,
  propertyKeys,
  type BlockChange,
  type LayoutView,
  type MapProperties,
  type MapView,
  type NewMap,
  type ResizePlan,
  type ResizeRequest,
}
