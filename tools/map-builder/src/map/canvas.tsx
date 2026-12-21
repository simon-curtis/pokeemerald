import type { MovePoint } from '@ui-sdk/core'
import { usePart, usePrimitive, type PartProps } from '@ui-sdk/react/primitive'
import { useEffect, useMemo, useRef, type ReactNode, type Ref } from 'react'
import type { Peer } from '../app/api'
import { spriteUrl, type SpriteSize } from '../app/graphics'
import { peerColor } from './peers'
import { eventsOf, type MapEvent } from '../project/events'
import type { CellChange, CellLayer, Region, Stamp } from './cells'
import type { TileFacts } from './ground'
import type { Shift } from './lift'
import { drawOver, drawUnder, tile, type Overlay, type Scene, type SightLine } from './render'
import type { MapState } from './session'
import { tileMap, type Cell, type PlacedEvent, type Tool } from './tile-map'

type TileMapApi = ReturnType<typeof usePrimitive<typeof tileMap>>['api']

interface MapCanvasProps {
  state: MapState
  sprites: Readonly<Record<string, SpriteSize>>
  tool: Tool
  stamp: Stamp
  layers: readonly CellLayer[]
  overlays: readonly Overlay[]
  showEvents: boolean
  dimmed?: 'characters' | 'markers'
  peers: readonly Peer[]
  frame?: Region
  selected: string | null
  region: Region | null
  apiRef: Ref<TileMapApi>
  onSelectedChange: (id: string | null) => void
  onRegionChange: (region: Region | null) => void
  facts: TileFacts
  onPaint: (changes: readonly CellChange[]) => void
  onMoveRegion: (from: Region, shift: Shift, changes: readonly CellChange[]) => void
  onMoveRefused: () => void
  onPick: (cell: number) => void
  onPlace: (cell: Cell) => void
  onMove: (id: string, cell: Cell) => void
  onCursorChange: (cell: Cell | null) => void
  onLeave: (url: string) => void
  children?: ReactNode
}

const facings: Readonly<Record<string, { frame: number; mirrored: boolean; step: readonly [number, number] }>> = {
  DOWN: { frame: 0, mirrored: false, step: [0, 1] },
  UP: { frame: 1, mirrored: false, step: [0, -1] },
  LEFT: { frame: 2, mirrored: false, step: [-1, 0] },
  RIGHT: { frame: 2, mirrored: true, step: [1, 0] },
}
const badges: Readonly<Record<string, { letter: string; color: string }>> = {
  warp: { letter: 'W', color: 'bg-violet-500' },
  coord: { letter: 'T', color: 'bg-emerald-500' },
  bg: { letter: 'S', color: 'bg-amber-500' },
  place: { letter: 'P', color: 'bg-rose-500' },
}

const replyWindow = 250

function leaveSoon(url: string, leave: (url: string) => void) {
  setTimeout(() => leave(url), replyWindow)
}

function facingOf(event: MapEvent) {
  const direction = /_(DOWN|UP|LEFT|RIGHT)\b/.exec(String(event.record.movement_type))?.[1] ?? 'DOWN'
  return facings[direction]
}

function describe(event: MapEvent) {
  const { record, kind, index } = event
  const subject =
    kind === 'object'
      ? String(record.graphics_id).replace('OBJ_EVENT_GFX_', '')
      : kind === 'warp'
        ? `to ${String(record.dest_map).replace('MAP_', '')}`
        : String(record.type ?? record.name ?? '')
  return `${kind} ${index} ${subject} at ${record.x}, ${record.y}`.toLowerCase()
}

function sightLine(event: MapEvent): SightLine[] {
  const reach = Number(event.record.trainer_sight_or_berry_tree_id)
  if (event.kind !== 'object' || event.record.trainer_type === 'TRAINER_TYPE_NONE' || !(reach > 0)) return []
  const [dx, dy] = facingOf(event).step
  const [x, y] = [Number(event.record.x), Number(event.record.y)]
  return [
    { x: dx < 0 ? x - reach : x + Math.max(0, dx), y: dy < 0 ? y - reach : y + Math.max(0, dy), columns: dx === 0 ? 1 : reach, rows: dy === 0 ? 1 : reach },
  ]
}

const World = (props: PartProps<'div'>) => usePart(tileMap, 'world', {}, props, 'div')
const EventPart = ({ value, ...props }: { value: string } & Omit<PartProps<'div'>, 'value'>) => usePart(tileMap, 'event', { value }, props, 'div')

function Sprite({ event, size }: { event: MapEvent; size?: SpriteSize }) {
  const badge = badges[event.kind]
  if (badge)
    return (
      <span className={`relative grid size-full place-items-center rounded-sm text-[9px] font-bold text-white opacity-85 ${badge.color}`}>
        {badge.letter}
        {event.kind === 'place' && (
          <span className="pointer-events-none absolute top-full left-1/2 mt-px -translate-x-1/2 rounded-sm bg-black/75 px-0.5 text-[5px] leading-[7px] font-semibold whitespace-nowrap">
            {String(event.record.name)}
          </span>
        )}
      </span>
    )
  if (!size) return <span className="grid size-full place-items-center rounded-full bg-sky-500 text-[9px] font-bold text-white">?</span>
  const facing = facingOf(event)
  return (
    <span
      className="pixelated pointer-events-none absolute block"
      style={{
        left: (tile - size.width) / 2,
        top: tile - size.height,
        width: size.width,
        height: size.height,
        backgroundImage: `url(${spriteUrl(String(event.record.graphics_id))})`,
        backgroundPosition: `${-facing.frame * size.width}px 0`,
        transform: facing.mirrored ? 'scaleX(-1)' : undefined,
      }}
    />
  )
}

function MapCanvas(props: MapCanvasProps) {
  const { state, sprites, overlays, showEvents, dimmed, peers, frame, selected, region, apiRef, children } = props
  const { layout } = state.view
  const events = useMemo(() => eventsOf({ ...state.view.map, ...state.events }), [state.view.map, state.events])
  const placed = useMemo<PlacedEvent[]>(
    () => events.map((event) => ({ id: event.id, label: describe(event), x: Number(event.record.x), y: Number(event.record.y) })),
    [events],
  )
  const handle = usePrimitive(tileMap, {
    width: layout.width,
    height: layout.height,
    cells: state.cells,
    facts: props.facts,
    beneath: state.beneath,
    tool: props.tool,
    stamp: props.stamp,
    layers: props.layers,
    events: placed,
    selected,
    region,
    onSelectedChange: props.onSelectedChange,
    onRegionChange: props.onRegionChange,
    onPaint: props.onPaint,
    onMoveRegion: props.onMoveRegion,
    onMoveRefused: props.onMoveRefused,
    onPick: props.onPick,
    onPlace: props.onPlace,
    onOpenMap: (name: string) => leaveSoon(`?map=${name}`, props.onLeave),
    onOpenScript: (label: string) => leaveSoon(`script.html?label=${label}`, props.onLeave),
    onPositionsChange: (positions: Record<string, MovePoint>) => {
      const moved = placed.find((event) => positions[event.id] && (positions[event.id].x !== event.x * tile || positions[event.id].y !== event.y * tile))
      if (moved) props.onMove(moved.id, { x: Math.round(positions[moved.id].x / tile), y: Math.round(positions[moved.id].y / tile) })
    },
  })
  const under = useRef<HTMLCanvasElement>(null)
  const over = useRef<HTMLCanvasElement>(null)
  const scene = useRef<Omit<Scene, 'preview' | 'cursor' | 'refused'>>(null)
  const draw = useRef(() => {})
  const fitted = useRef('')

  scene.current = {
    map: { width: layout.width, height: layout.height, cells: state.cells, atlas: state.atlas.image },
    border: state.view.border,
    neighbors: state.neighbors,
    behaviors: state.atlas.behaviors,
    overlays: new Set(overlays),
    sightLines: showEvents ? events.flatMap(sightLine) : [],
    ...(region ? { selection: region } : {}),
    ...(frame ? { frame } : {}),
  }

  useEffect(() => {
    if (typeof apiRef === 'function') apiRef(handle.api)
    else if (apiRef) apiRef.current = handle.api
  }, [apiRef, handle])

  useEffect(() => {
    let request = 0
    let lastCursor: Cell | null = null
    const paint = () => {
      const { viewport, preview, cursor, refused } = handle.api.state()
      if (!under.current || !over.current || !scene.current) return
      const full: Scene = {
        ...scene.current,
        preview: new Map(preview.map((change) => [change.index, change.after])),
        refused,
        ...(cursor ? { cursor: { x: cursor.x, y: cursor.y, width: props.stamp.width, height: props.stamp.height } } : {}),
      }
      drawUnder(under.current, full, viewport)
      drawOver(over.current, full, viewport)
      if (cursor !== lastCursor) props.onCursorChange((lastCursor = cursor))
    }
    draw.current = () => {
      cancelAnimationFrame(request)
      request = requestAnimationFrame(paint)
    }
    const resized = new ResizeObserver(draw.current)
    if (under.current) resized.observe(under.current)
    const unwatch = handle.api.watch(draw.current)
    return () => {
      cancelAnimationFrame(request)
      resized.disconnect()
      unwatch()
    }
  }, [handle])

  useEffect(() => draw.current())

  useEffect(() => {
    if (fitted.current === state.view.name) return
    fitted.current = state.view.name
    requestAnimationFrame(() => handle.api.fitMap())
  }, [handle, state.view.name])

  const canvasClass = 'pointer-events-none absolute inset-0 size-full'
  const cursors: Partial<Record<Tool, string>> = {
    pan: 'cursor-grab',
    pencil: 'cursor-crosshair',
    rectangle: 'cursor-crosshair',
    fill: 'cursor-crosshair',
    pick: 'cursor-crosshair',
    place: 'cursor-copy',
  }
  return usePart(
    handle,
    'frame',
    {},
    {
      'aria-label': `${state.view.name} map`,
      className: `min-h-0 flex-1 bg-surface outline-none data-panning:cursor-grabbing data-liftable:cursor-move ${cursors[props.tool] ?? ''}`,
      children: (
        <>
          <canvas ref={under} aria-hidden="true" className={canvasClass} />
          <World>
            {state.neighbors.map((neighbor) => (
              <a
                key={neighbor.name}
                href={`?map=${neighbor.name}`}
                className="pointer-events-auto absolute grid place-items-center text-ink/0 hover:bg-accent/15 hover:text-ink focus-visible:bg-accent/15 focus-visible:text-ink"
                style={{ left: neighbor.column * tile, top: neighbor.row * tile, width: neighbor.width * tile, height: neighbor.height * tile }}
              >
                <span className="rounded bg-panel/90 px-1.5 py-0.5 text-[9px]">{neighbor.name}</span>
              </a>
            ))}
            {peers.map((peer) => (
              <span
                key={peer.client}
                aria-label={`${peer.user} is here`}
                className="pointer-events-none absolute z-20 rounded-[1px] transition-[left,top] duration-100"
                style={{ left: (peer.x ?? 0) * tile, top: (peer.y ?? 0) * tile, width: tile, height: tile, boxShadow: `0 0 0 1.5px ${peerColor(peer.user)}` }}
              >
                <span
                  className="absolute bottom-full left-0 mb-0.5 rounded-sm px-0.5 text-[5px] leading-[7px] font-semibold whitespace-nowrap text-black"
                  style={{ background: peerColor(peer.user) }}
                >
                  {peer.user}
                </span>
              </span>
            ))}
            {showEvents &&
              events.map((event) => (
                <EventPart
                  key={event.id}
                  value={event.id}
                  aria-label={describe(event)}
                  data-kind={event.kind}
                  data-dimmed={dimmed === (event.kind === 'object' ? 'characters' : 'markers') ? '' : undefined}
                  className="outline-none data-dimmed:opacity-35 data-[kind=object]:z-10 data-selected:ring-2 data-selected:ring-yellow-300 data-dragging:opacity-60 focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <Sprite event={event} size={event.kind === 'object' ? sprites[String(event.record.graphics_id)] : undefined} />
                </EventPart>
              ))}
          </World>
          <canvas ref={over} aria-hidden="true" className={canvasClass} />
          {children}
        </>
      ),
    },
    'div',
  )
}

export { describe, MapCanvas, type MapCanvasProps, type TileMapApi }
