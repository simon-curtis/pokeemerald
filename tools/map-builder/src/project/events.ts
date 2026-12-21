import type { EventRecord, MapDocument } from './maps'

type EventKind = 'object' | 'warp' | 'coord' | 'bg' | 'place'
type EventTemplate = 'object' | 'warp' | 'trigger' | 'weather' | 'sign' | 'hidden_item' | 'secret_base' | 'place'
type EventCollection = 'object_events' | 'warp_events' | 'coord_events' | 'bg_events' | 'places'
type EventLists = Readonly<Record<EventCollection, EventRecord[]>>

interface MapEvent {
  readonly id: string
  readonly kind: EventKind
  readonly index: number
  readonly record: EventRecord
}

class UnknownEventError extends Error {
  constructor(id: string) {
    super(`No event with id ${id}`)
  }
}

class SharedEventsError extends Error {
  constructor(map: string, owner: string) {
    super(`${map} takes its events from ${owner}; edit them there`)
  }
}

const collections: Readonly<Record<EventKind, EventCollection>> = {
  object: 'object_events',
  warp: 'warp_events',
  coord: 'coord_events',
  bg: 'bg_events',
  place: 'places',
}

function newPlaceId(map: MapDocument) {
  return `PLACE_${map.id.replace(/^MAP_/, '')}_${crypto.randomUUID().slice(0, 8).toUpperCase()}`
}

const templates: Readonly<Record<EventTemplate, { kind: EventKind; record: (x: number, y: number, map: MapDocument) => EventRecord }>> = {
  place: {
    kind: 'place',
    record: (x, y, map) => ({ place_id: newPlaceId(map), name: `Place ${(map.places?.length ?? 0) + 1}`, x, y }),
  },
  object: {
    kind: 'object',
    record: (x, y) => ({
      graphics_id: 'OBJ_EVENT_GFX_BOY_1',
      x,
      y,
      elevation: 3,
      movement_type: 'MOVEMENT_TYPE_FACE_DOWN',
      movement_range_x: 0,
      movement_range_y: 0,
      trainer_type: 'TRAINER_TYPE_NONE',
      trainer_sight_or_berry_tree_id: '0',
      script: 'NULL',
      flag: '0',
    }),
  },
  warp: { kind: 'warp', record: (x, y) => ({ x, y, elevation: 0, dest_map: 'MAP_DYNAMIC', dest_warp_id: '0' }) },
  trigger: {
    kind: 'coord',
    record: (x, y) => ({ type: 'trigger', x, y, elevation: 3, var: 'VAR_TEMP_0', var_value: '0', script: 'NULL' }),
  },
  weather: { kind: 'coord', record: (x, y) => ({ type: 'weather', x, y, elevation: 3, weather: 'COORD_EVENT_WEATHER_SUNNY' }) },
  sign: {
    kind: 'bg',
    record: (x, y) => ({ type: 'sign', x, y, elevation: 0, player_facing_dir: 'BG_EVENT_PLAYER_FACING_ANY', script: 'NULL' }),
  },
  hidden_item: {
    kind: 'bg',
    record: (x, y) => ({ type: 'hidden_item', x, y, elevation: 3, item: 'ITEM_POTION', flag: 'FLAG_TEMP_1' }),
  },
  secret_base: {
    kind: 'bg',
    record: (x, y) => ({ type: 'secret_base', x, y, elevation: 0, secret_base_id: 'SECRET_BASE_RED_CAVE1_1' }),
  },
}

function eventLists(map: MapDocument): EventLists {
  return Object.fromEntries(Object.values(collections).map((collection) => [collection, map[collection] ?? []])) as Record<EventCollection, EventRecord[]>
}

function eventId(kind: EventKind, index: number) {
  return `${kind}:${index}`
}

function locate(map: MapDocument, id: string) {
  const [kind, position] = id.split(':')
  const index = Number(position)
  if (!(kind in collections) || !Number.isInteger(index) || index < 0) throw new UnknownEventError(id)
  const collection = collections[kind as EventKind]
  if (index >= (map[collection]?.length ?? 0)) throw new UnknownEventError(id)
  return { kind: kind as EventKind, collection, index }
}

function editable(map: MapDocument) {
  if (map.shared_events_map !== undefined) throw new SharedEventsError(map.name, map.shared_events_map)
  return map
}

function eventsOf(map: MapDocument): MapEvent[] {
  return (Object.keys(collections) as EventKind[]).flatMap((kind) =>
    (map[collections[kind]] ?? []).map((record, index) => ({ id: eventId(kind, index), kind, index, record })),
  )
}

function eventOf(map: MapDocument, id: string): MapEvent {
  const { kind, collection, index } = locate(map, id)
  return { id, kind, index, record: map[collection]![index] }
}

function withEvent(map: MapDocument, template: EventTemplate, x: number, y: number, values: EventRecord = {}): [MapDocument, string] {
  const { kind, record } = templates[template]
  const collection = collections[kind]
  const events = [...(editable(map)[collection] ?? []), { ...record(x, y, map), ...values }]
  return [{ ...map, [collection]: events }, eventId(kind, events.length - 1)]
}

function withEventChanged(map: MapDocument, id: string, values: EventRecord): MapDocument {
  const { collection, index } = locate(editable(map), id)
  const unknown = Object.keys(values).filter((key) => !(key in map[collection]![index]))
  if (unknown.length > 0) throw new UnknownEventError(`${id}.${unknown.join(', ')}`)
  return { ...map, [collection]: map[collection]!.map((record, position) => (position === index ? { ...record, ...values } : record)) }
}

function withoutEvent(map: MapDocument, id: string): MapDocument {
  const { collection, index } = locate(editable(map), id)
  return { ...map, [collection]: map[collection]!.filter((_, position) => position !== index) }
}

function withEventsShifted(map: MapDocument, columns: number, rows: number): MapDocument {
  const shifted = (records: EventRecord[] | undefined) => records?.map((record) => ({ ...record, x: Number(record.x) + columns, y: Number(record.y) + rows }))
  const entries = Object.values(collections).flatMap((collection) => (map[collection] ? [[collection, shifted(map[collection])]] : []))
  return { ...map, ...Object.fromEntries(entries) }
}

function withEventsMoved(map: MapDocument, ids: readonly string[], columns: number, rows: number): MapDocument {
  const carried = new Set(ids)
  const entries = (Object.keys(collections) as EventKind[]).flatMap((kind) => {
    const collection = collections[kind]
    const moved = editable(map)[collection]?.map((record, index) =>
      carried.has(eventId(kind, index)) ? { ...record, x: Number(record.x) + columns, y: Number(record.y) + rows } : record,
    )
    return moved ? [[collection, moved]] : []
  })
  return { ...map, ...Object.fromEntries(entries) }
}

function eventsOutside(map: MapDocument, width: number, height: number) {
  return eventsOf(map).filter(({ record }) => {
    const [x, y] = [Number(record.x), Number(record.y)]
    return x < 0 || y < 0 || x >= width || y >= height
  })
}

function withoutEvents(map: MapDocument, ids: readonly string[]): MapDocument {
  const doomed = new Set(ids)
  const entries = (Object.keys(collections) as EventKind[]).flatMap((kind) => {
    const collection = collections[kind]
    return map[collection] ? [[collection, map[collection].filter((_, index) => !doomed.has(eventId(kind, index)))]] : []
  })
  return { ...map, ...Object.fromEntries(entries) }
}

const eventTemplates = Object.keys(templates) as EventTemplate[]

export {
  eventId,
  eventLists,
  eventOf,
  eventsOf,
  eventsOutside,
  eventTemplates,
  SharedEventsError,
  UnknownEventError,
  withEvent,
  withEventChanged,
  withEventsMoved,
  withEventsShifted,
  withoutEvent,
  withoutEvents,
  type EventKind,
  type EventLists,
  type EventTemplate,
  type MapEvent,
}
