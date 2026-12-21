import { call, type Edit } from '../app/api'
import { atlasFor, forgetAtlases, type Atlas } from '../app/graphics'
import type { OperationOutput } from '../operations/operations'
import { applied, withLayer, type CellChange, type CellLayer, type Region } from './cells'
import { MapHistory, stillHolding, type Step } from './history'
import { remembered, type Beneath, type Shift } from './lift'
import type { Placed } from './render'

type MapView = OperationOutput<'get_map'>
type EventLists = MapView['events']
type Properties = Parameters<typeof call<'set_properties'>>[1]['properties']

interface MapDocument {
  readonly cells: Uint16Array
  readonly events: EventLists
  readonly properties: Properties
}

interface MapState extends MapDocument {
  readonly view: MapView
  readonly atlas: Atlas
  readonly neighbors: readonly (Placed & { readonly name: string })[]
  readonly beneath: Beneath
  readonly bystanders: ReadonlySet<string>
  readonly canUndo: boolean
  readonly canRedo: boolean
  readonly saving: boolean
  readonly failure?: string
}

type Size = MapView['layout']
type RemoteCell = { readonly x: number; readonly y: number } & Partial<Record<CellLayer, number>>

const cellLayers: readonly CellLayer[] = ['metatile', 'collision', 'elevation']

const offsets: Partial<Record<string, (map: Size, neighbor: Size, offset: number) => [column: number, row: number]>> = {
  up: (_, neighbor, offset) => [offset, -neighbor.height],
  down: (map, _, offset) => [offset, map.height],
  left: (_, neighbor, offset) => [-neighbor.width, offset],
  right: (map, _, offset) => [map.width, offset],
}

async function loadNeighbors(view: MapView) {
  const placed = view.neighbors.map(async (neighbor) => {
    const place = offsets[neighbor.direction]
    if (!place) return []
    const { layout, cells } = await call('get_layout', { map: neighbor.name })
    const atlas = await atlasFor(layout.primary_tileset, layout.secondary_tileset)
    const [column, row] = place(view.layout, layout, neighbor.offset)
    return [{ name: neighbor.name, column, row, width: layout.width, height: layout.height, cells, atlas: atlas.image }]
  })
  return (await Promise.all(placed)).flat()
}

const editableProperties = [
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

function propertiesOf(view: MapView) {
  return Object.fromEntries(editableProperties.map((key) => [key, view.map[key]])) as Properties
}

async function load(name: string) {
  const view = await call('get_map', { map: name })
  const [atlas, neighbors] = await Promise.all([atlasFor(view.layout.primary_tileset, view.layout.secondary_tileset), loadNeighbors(view)])
  return { view, atlas, neighbors, document: { cells: Uint16Array.from(view.cells), events: view.events, properties: propertiesOf(view) } }
}

type Loaded = Awaited<ReturnType<typeof load>>

class MapSession {
  private loaded: Loaded
  private document: MapDocument
  private current: MapState
  private readonly history = new MapHistory<EventLists, Properties>()
  private readonly listeners = new Set<() => void>()
  private queue: Promise<unknown> = Promise.resolve()
  private pendingSaves = 0
  private failure?: string
  private beneath: Beneath = new Map()
  private bystanders: ReadonlySet<string> = new Set()

  private constructor(loaded: Loaded) {
    this.loaded = loaded
    this.document = loaded.document
    this.current = this.snapshot()
  }

  static async open(name: string) {
    return new MapSession(await load(name))
  }

  get name() {
    return this.loaded.view.name
  }

  state = () => this.current

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => void this.listeners.delete(listener)
  }

  paint(changes: readonly CellChange[]) {
    if (changes.length === 0) return
    this.history.record({ kind: 'cells', changes })
    this.write(changes, 'after')
  }

  moveTiles(from: Region, shift: Shift, changes: readonly CellChange[], events: EventLists | null, bystanders: ReadonlySet<string>) {
    this.bystanders = bystanders
    const { width, height } = this.loaded.view.layout
    this.beneath = remembered(this.beneath, { width, height, cells: this.document.cells }, changes, from, shift)
    const steps: Step<EventLists, Properties>[] = [
      ...(changes.length > 0 ? [{ kind: 'cells' as const, changes }] : []),
      ...(events ? [{ kind: 'events' as const, before: this.document.events, after: events }] : []),
    ]
    if (steps.length === 0) return
    this.history.record({ kind: 'together', steps })
    this.write(changes, 'after')
    if (events) this.writeEvents(events)
  }

  setEvents(events: EventLists) {
    this.history.record({ kind: 'events', before: this.document.events, after: events })
    this.writeEvents(events)
  }

  editEvents(edit: (map: MapView['map']) => MapView['map']) {
    try {
      const { object_events, warp_events, coord_events, bg_events } = edit(this.map)
      this.setEvents({ object_events, warp_events, coord_events, bg_events })
    } catch (error) {
      this.failure = error instanceof Error ? error.message : String(error)
      this.publish()
    }
  }

  get map(): MapView['map'] {
    return { ...this.loaded.view.map, ...this.document.events }
  }

  setProperties(properties: Properties) {
    const after = { ...this.document.properties, ...properties }
    this.history.record({ kind: 'properties', before: this.document.properties, after })
    this.writeProperties(after)
  }

  undo() {
    const step = this.history.undo()
    if (step) this.replay(step, 'before')
  }

  redo() {
    const step = this.history.redo()
    if (step) this.replay(step, 'after')
  }

  receive(edit: Edit) {
    const input = edit.input as { map: string; changes?: readonly RemoteCell[]; events?: EventLists; properties?: Properties }
    if (input.map !== this.name) return
    if (edit.name === 'paint' && input.changes) this.document = { ...this.document, cells: this.painted(input.changes) }
    if (edit.name === 'set_events' && input.events) this.document = { ...this.document, events: input.events }
    if (edit.name === 'set_properties' && input.properties)
      this.document = { ...this.document, properties: { ...this.document.properties, ...input.properties } }
    this.publish()
  }

  async leave(url: string) {
    await this.queue
    location.assign(url)
  }

  depends(path: string) {
    const { layout, eventsOwner, name } = this.loaded.view
    const own = [
      `data/maps/${name}/map.json`,
      `data/maps/${eventsOwner}/map.json`,
      'data/layouts/layouts.json',
      layout.blockdata_filepath,
      layout.border_filepath,
    ]
    return own.includes(path) || path.startsWith('data/tilesets/')
  }

  async refreshAtlas() {
    const { primary_tileset, secondary_tileset } = this.loaded.view.layout
    this.loaded = { ...this.loaded, atlas: await atlasFor(primary_tileset, secondary_tileset) }
    this.publish()
  }

  async onGround(changes: readonly CellChange[]) {
    const redrawn = changes.filter((change) => (change.before & 0x3ff) !== (change.after & 0x3ff))
    if (redrawn.length === 0) return changes
    const pairs = redrawn.map((change) => ({ top: change.after & 0x3ff, ground: change.before & 0x3ff }))
    const { tiles, added } = await call('combine_tiles', { map: this.name, pairs })
    if (added > 0) {
      forgetAtlases()
      await this.refreshAtlas()
    }
    const tile = new Map(redrawn.map((change, index) => [change.index, tiles[index]]))
    return changes.map((change) => (tile.has(change.index) ? { ...change, after: (change.after & ~0x3ff) | tile.get(change.index)! } : change))
  }

  async reload() {
    await this.queue
    this.adopt(await load(this.name))
  }

  private adopt(loaded: Loaded) {
    this.loaded = loaded
    this.document = loaded.document
    this.beneath = new Map()
    this.bystanders = new Set()
    this.history.reset()
    this.publish()
  }

  private replay(step: Step<EventLists, Properties>, toward: 'before' | 'after'): void {
    if (step.kind === 'together') return step.steps.forEach((part) => this.replay(part, toward))
    if (step.kind === 'cells') return this.write(stillHolding(this.document.cells, step.changes, toward === 'before' ? 'after' : 'before'), toward)
    if (step.kind === 'events') return this.writeEvents(step[toward])
    this.writeProperties(step[toward])
  }

  private write(changes: readonly CellChange[], toward: 'before' | 'after') {
    const [map, width] = [this.name, this.loaded.view.layout.width]
    this.document = { ...this.document, cells: applied(this.document.cells, changes, toward) }
    const cells = changes.map((change) => {
      const cell = change[toward]
      return { x: change.index % width, y: Math.floor(change.index / width), metatile: cell & 0x3ff, collision: (cell >> 10) & 3, elevation: cell >> 12 }
    })
    if (cells.length > 0) this.save(() => call('paint', { map, changes: cells }))
    this.publish()
  }

  private writeEvents(events: EventLists) {
    const map = this.name
    this.document = { ...this.document, events }
    this.save(() => call('set_events', { map, events }))
    this.publish()
  }

  private writeProperties(properties: Properties) {
    const map = this.name
    this.document = { ...this.document, properties }
    this.save(() => call('set_properties', { map, properties }))
    this.publish()
  }

  private painted(changes: readonly RemoteCell[]) {
    const { width, height } = this.loaded.view.layout
    const cells = this.document.cells.slice()
    for (const change of changes) {
      if (change.x >= width || change.y >= height) continue
      const index = change.y * width + change.x
      cells[index] = cellLayers.reduce((cell, layer) => (change[layer] === undefined ? cell : withLayer(cell, layer, change[layer])), cells[index])
    }
    return cells
  }

  private save(write: () => Promise<unknown>) {
    this.pendingSaves++
    this.queue = this.queue.then(write).then(
      () => this.settled(),
      (error: unknown) => this.settled(error instanceof Error ? error.message : String(error)),
    )
  }

  private settled(failure?: string) {
    this.pendingSaves--
    this.failure = failure
    if (failure === undefined) return this.publish()
    void load(this.name).then((loaded) => this.adopt(loaded))
  }

  private snapshot(): MapState {
    const { view, atlas, neighbors } = this.loaded
    return {
      ...this.document,
      view,
      atlas,
      neighbors,
      beneath: this.beneath,
      bystanders: this.bystanders,
      canUndo: this.history.canUndo,
      canRedo: this.history.canRedo,
      saving: this.pendingSaves > 0,
      ...(this.failure === undefined ? {} : { failure: this.failure }),
    }
  }

  private publish() {
    this.current = this.snapshot()
    this.listeners.forEach((listener) => listener())
  }
}

export { MapSession, type EventLists, type MapDocument, type MapState, type MapView, type Properties }
