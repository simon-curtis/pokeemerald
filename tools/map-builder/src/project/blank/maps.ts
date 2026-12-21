import type { ProjectFiles } from '../files'
import { readJson, writeJson } from '../json'
import type { Layout } from '../layouts'
import { readMap, type MapDocument } from '../maps'

const groupsPath = 'data/maps/map_groups.json'
const layoutsPath = 'data/layouts/layouts.json'
const mapsDirectory = 'data/maps'
const layoutsDirectory = 'data/layouts'
const slotLayoutDirectory = `${layoutsDirectory}/EngineSlot`
const mapSlotsPath = 'include/constants/engine_map_slots.h'
const eventSlotsPath = 'include/constants/engine_event_id_slots.h'
const reservedGroup = 'gMapGroup_EngineReserved'
const firstUserGroup = 1
const slotGroupBase = 0x40
const slotBlock = Uint8Array.of(0x01, 0x30)
const slotBorder = Uint8Array.of(0x01, 0x04, 0x01, 0x04, 0x01, 0x04, 0x01, 0x04)

type GroupsDocument = { group_order: string[]; connections_include_order?: string[]; [group: string]: string[] | undefined }
type LayoutsDocument = { layouts_table_label: string; layouts: Partial<Layout>[] }

interface MapPosition {
  readonly group: number
  readonly number: number
}

function guarded(name: string, lines: readonly string[]) {
  return [`#ifndef GUARD_CONSTANTS_${name}_H`, `#define GUARD_CONSTANTS_${name}_H`, '', ...lines, '', '#endif', ''].join('\n')
}

function isDirectory(name: string) {
  return !name.includes('.')
}

class RemovedWorld {
  private constructor(
    private readonly positions: ReadonlyMap<string, MapPosition>,
    private readonly localIds: ReadonlyMap<string, number>,
    private readonly layouts: LayoutsDocument,
  ) {}

  static async read(files: ProjectFiles) {
    const groups = await readJson<GroupsDocument>(files, groupsPath)
    const placed = groups.group_order.flatMap((group, groupNumber) => (groups[group] ?? []).map((name, number) => ({ name, group: groupNumber, number })))
    const maps = await Promise.all(placed.map(({ name }) => readMap(files, name)))
    const positions = new Map(maps.map((map, index) => [map.id, { group: placed[index].group, number: placed[index].number }]))
    return new RemovedWorld(positions, new Map(maps.flatMap(RemovedWorld.localIdsOf)), await readJson<LayoutsDocument>(files, layoutsPath))
  }

  private static localIdsOf(map: MapDocument) {
    return (map.object_events ?? []).flatMap((event, index): [string, number][] => (typeof event.local_id === 'string' ? [[event.local_id, index + 1]] : []))
  }

  get mapCount() {
    return this.positions.size
  }

  get layoutCount() {
    return this.layouts.layouts.length
  }

  async remove(files: ProjectFiles, userGroup: string) {
    const [maps, layouts] = await Promise.all([files.list(mapsDirectory), files.list(layoutsDirectory)])
    await Promise.all([
      ...maps.filter(isDirectory).map((name) => files.remove(`${mapsDirectory}/${name}`)),
      ...layouts.filter(isDirectory).map((name) => files.remove(`${layoutsDirectory}/${name}`)),
    ])
    await writeJson(files, groupsPath, { group_order: [reservedGroup, userGroup], [reservedGroup]: [], [userGroup]: [], connections_include_order: [] })
  }

  async writeSlots(files: ProjectFiles, words: ReadonlySet<string>) {
    const maps = [...this.positions].filter(([id]) => words.has(id)).sort(([, left], [, right]) => left.group - right.group || left.number - right.number)
    const localIds = [...this.localIds].filter(([name]) => words.has(name)).sort(([left], [right]) => left.localeCompare(right))
    const layouts = this.layouts.layouts.filter((layout): layout is Layout => layout.id !== undefined && words.has(layout.id))
    await files.writeText(
      mapSlotsPath,
      guarded('ENGINE_MAP_SLOTS', [
        'enum',
        '{',
        ...maps.map(([id, { group, number }]) => `    ${id} = (${number} | (${slotGroupBase + group} << 8)),`),
        '};',
        '',
        `#define ENGINE_FIRST_USER_MAP_GROUP ${firstUserGroup}`,
      ]),
    )
    await files.writeText(
      eventSlotsPath,
      guarded(
        'ENGINE_EVENT_ID_SLOTS',
        localIds.map(([name, id]) => `#define ${name} ${id}`),
      ),
    )
    await files.writeBytes(`${slotLayoutDirectory}/map.bin`, slotBlock)
    await files.writeBytes(`${slotLayoutDirectory}/border.bin`, slotBorder)
    const slots = layouts.map((layout) => ({
      ...layout,
      width: 1,
      height: 1,
      border_filepath: `${slotLayoutDirectory}/border.bin`,
      blockdata_filepath: `${slotLayoutDirectory}/map.bin`,
    }))
    await writeJson(files, layoutsPath, { ...this.layouts, layouts: slots })
    return { maps: maps.length, localIds: localIds.length, layouts: slots.length }
  }
}

export { eventSlotsPath, groupsPath, layoutsPath, mapSlotsPath, RemovedWorld }
