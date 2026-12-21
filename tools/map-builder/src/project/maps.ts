import type { ProjectFiles } from './files'
import { readJson, writeJson } from './json'
import { mapName } from './names'

const GROUPS_PATH = 'data/maps/map_groups.json'
const mapSlotsPath = 'include/constants/engine_map_slots.h'
const reservedGroup = 'gMapGroup_EngineReserved'

type Connection = { map: string; offset: number; direction: 'up' | 'down' | 'left' | 'right' | 'dive' | 'emerge' }
type EventRecord = Record<string, string | number | boolean>

type MapDocument = {
  id: string
  name: string
  layout: string
  connections: Connection[] | null
  object_events: EventRecord[]
  warp_events: EventRecord[]
  coord_events: EventRecord[]
  bg_events: EventRecord[]
  places?: EventRecord[]
  shared_events_map?: string
  shared_scripts_map?: string
  [property: string]: unknown
}

type GroupsDocument = { group_order: string[]; [group: string]: string[] }

const mapPath = (name: string) => `data/maps/${mapName(name)}/map.json`
const scriptsPath = (name: string) => `data/maps/${mapName(name)}/scripts.inc`

class UnknownMapError extends Error {
  constructor(name: string) {
    super(`No map is named ${name}`)
  }
}

class MapGroups {
  private constructor(
    private readonly files: ProjectFiles,
    private readonly document: GroupsDocument,
  ) {}

  static async load(files: ProjectFiles) {
    return new MapGroups(files, await readJson<GroupsDocument>(files, GROUPS_PATH))
  }

  get groups() {
    return this.document.group_order.map((group) => ({ group, maps: this.document[group] ?? [] }))
  }

  get names() {
    return this.groups.flatMap(({ maps }) => maps)
  }

  has(name: string) {
    return this.names.includes(name)
  }

  require(name: string) {
    if (!this.has(name)) throw new UnknownMapError(name)
    return name
  }

  withMap(group: string, name: string) {
    const order = this.document.group_order.includes(group) ? this.document.group_order : [...this.document.group_order, group]
    return new MapGroups(this.files, { ...this.document, group_order: order, [group]: [...(this.document[group] ?? []), mapName(name)] })
  }

  withoutMap(name: string) {
    const document: GroupsDocument = { ...this.document }
    for (const group of document.group_order) document[group] = (document[group] ?? []).filter((other) => other !== name)
    return new MapGroups(this.files, document)
  }

  save() {
    return writeJson(this.files, GROUPS_PATH, this.document)
  }
}

function readMap(files: ProjectFiles, name: string) {
  return readJson<MapDocument>(files, mapPath(name))
}

function writeMap(files: ProjectFiles, map: MapDocument) {
  return writeJson(files, mapPath(map.name), map)
}

export { mapSlotsPath, reservedGroup, type Connection, type EventRecord, type MapDocument, MapGroups, mapPath, readMap, scriptsPath, UnknownMapError, writeMap }
