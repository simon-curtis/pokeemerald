import {
  createChange,
  createMove,
  createViewport,
  css,
  definePrimitive,
  live,
  type ChangeDetails,
  type MoveDraft,
  type MovePoint,
  type Viewport,
} from '@ui-sdk/core'
import { combined, flooded, regionBetween, stampAt, tiled, type CellChange, type CellLayer, type Grid, type Region, type Stamp } from './cells'
import type { TileFacts } from './ground'
import { keptInside, moved, obstructed, shifted, structureAt, within, type Beneath, type Shift } from './lift'
import { tile } from './render'

type Tool = 'select' | 'pencil' | 'rectangle' | 'fill' | 'pick' | 'place' | 'pan'

interface Cell {
  readonly x: number
  readonly y: number
}

interface PlacedEvent extends Cell {
  readonly id: string
  readonly label: string
}

interface TileMapOptions {
  width: number
  height: number
  cells: Uint16Array
  facts: TileFacts
  beneath: Beneath
  tool: Tool
  stamp: Stamp
  layers: readonly CellLayer[]
  events: readonly PlacedEvent[]
  selected: string | null
  region: Region | null
  fixed?: boolean
  onPositionsChange?: (value: Record<string, MovePoint>, details: ChangeDetails<string>) => void
  onSelectedChange?: (value: string | null, details: ChangeDetails<string>) => void
  onRegionChange?: (value: Region | null, details: ChangeDetails<string>) => void
  onPaint?: (changes: readonly CellChange[]) => void
  onMoveRegion?: (from: Region, shift: Shift, changes: readonly CellChange[]) => void
  onMoveRefused?: () => void
  onPick?: (cell: number) => void
  onPlace?: (cell: Cell) => void
  onOpenMap?: (name: string) => void
  onOpenScript?: (label: string) => void
}

interface TileMapState {
  viewport: Viewport
  positions: Record<string, MovePoint>
  moving: MoveDraft | null
  selected: string | null
  region: Region | null
  cursor: Cell | null
  anchor: Cell | null
  lifted: Region | null
  refused: boolean
  preview: readonly CellChange[]
}

const arrows: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}
const zoomLimits = [0.5, 6] as const
const revealPadding = 48
const dragTools: ReadonlySet<Tool> = new Set<Tool>(['select', 'pencil', 'rectangle'])

function pixelPositions(events: readonly PlacedEvent[]) {
  return Object.fromEntries(events.map((event) => [event.id, { x: event.x * tile, y: event.y * tile }]))
}

function lineBetween(from: Cell, to: Cell) {
  const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y))
  return Array.from({ length: steps }, (_, index) => ({
    x: Math.round(from.x + ((to.x - from.x) * (index + 1)) / steps),
    y: Math.round(from.y + ((to.y - from.y) * (index + 1)) / steps),
  }))
}

const tileMap = definePrimitive({
  name: 'tile-map',
  options: {
    width: 'value',
    height: 'value',
    cells: 'value',
    facts: 'value',
    beneath: 'value',
    tool: 'value',
    stamp: 'value',
    layers: 'value',
    events: 'value',
    selected: 'value',
    region: 'value',
    fixed: 'value',
    onPositionsChange: 'callback',
    onSelectedChange: 'callback',
    onRegionChange: 'callback',
    onPaint: 'callback',
    onMoveRegion: 'callback',
    onMoveRefused: 'callback',
    onPick: 'callback',
    onPlace: 'callback',
    onOpenMap: 'callback',
    onOpenScript: 'callback',
  },
  state: (options: TileMapOptions): TileMapState => ({
    viewport: { x: 0, y: 0, zoom: 2 },
    positions: pixelPositions(options.events),
    moving: null,
    selected: options.selected,
    region: options.region,
    cursor: null,
    anchor: null,
    lifted: null,
    refused: false,
    preview: [],
  }),
  live: ['viewport', 'moving', 'cursor', 'preview', 'anchor', 'lifted', 'refused'],
  controlled: ['selected', 'region'],
  sync: (options) => ({ positions: pixelPositions(options.events), selected: options.selected, region: options.region }),
  api: (context) => {
    const change = createChange(context)
    const state = () => context.store.get()
    const options = () => context.options()
    const grid = (): Grid => ({ width: options().width, height: options().height, cells: options().cells })
    const inside = (cell: Cell) => cell.x >= 0 && cell.y >= 0 && cell.x < options().width && cell.y < options().height
    const clamped = (cell: Cell): Cell => ({ x: Math.min(options().width - 1, Math.max(0, cell.x)), y: Math.min(options().height - 1, Math.max(0, cell.y)) })

    const viewport = createViewport(context, {
      key: 'viewport',
      surface: () => context.element('frame') ?? null,
      minZoom: () => zoomLimits[0],
      maxZoom: () => zoomLimits[1],
    })
    const move = createMove(context, {
      key: 'positions',
      draft: 'moving',
      set: (value, details) => change('positions', value, details),
      step: () => tile,
      scale: () => state().viewport.zoom,
      snap: ({ dx, dy }) => ({ dx: Math.round(dx / tile) * tile, dy: Math.round(dy / tile) * tile }),
      label: (key) => context.element('event', key)?.getAttribute('aria-label') ?? key,
    })

    const cellAt = (clientX: number, clientY: number): Cell => {
      const point = viewport.toCanvas(clientX, clientY)
      return { x: Math.floor(point.x / tile), y: Math.floor(point.y / tile) }
    }
    const scrollTo = (cell: Cell) => {
      const scroller = context.element('frame')?.parentElement
      if (!scroller) return
      const size = tile * state().viewport.zoom
      const [top, bottom] = [cell.y * size, (cell.y + 1) * size]
      if (top < scroller.scrollTop) scroller.scrollTop = top
      else if (bottom > scroller.scrollTop + scroller.clientHeight) scroller.scrollTop = bottom - scroller.clientHeight
    }
    const reveal = (cell: Cell) => {
      if (options().fixed) return scrollTo(cell)
      const [left, top] = [cell.x * tile, cell.y * tile]
      viewport.reveal({ left, top, right: left + tile, bottom: top + tile }, { padding: revealPadding })
    }
    const stamped = (cell: Cell) => stampAt(grid(), options().stamp, cell.x, cell.y, options().layers)
    const boxed = (from: Cell, to: Cell) => tiled(grid(), options().stamp, regionBetween(from.x, from.y, to.x, to.y), options().layers)
    const setRegion = (region: Region | null, event?: Event) => change('region', region, { reason: 'imperative', event })
    const select = (key: string | null, event?: Event) => change('selected', key, { reason: 'item-press', event })
    const carry = (from: Region, shift: Shift, event?: Event) => {
      const kept = keptInside(grid(), from, shift)
      const refused = obstructed(grid(), from, kept, options().facts)
      context.store.set({ refused, preview: refused ? [] : moved(grid(), from, kept, options().facts, options().beneath) })
      setRegion(shifted(from, kept), event)
      return kept
    }
    const drop = (from: Region, shift: Shift) => {
      const { preview: changes, refused } = state()
      context.store.set({ preview: [], anchor: null, lifted: null, refused: false })
      if (refused) {
        setRegion(from)
        return options().onMoveRefused?.()
      }
      if (shift.dx !== 0 || shift.dy !== 0) options().onMoveRegion?.(from, shift, changes)
    }
    const movable = () => options().tool === 'select' && options().onMoveRegion !== undefined
    const liftable = (cell: Cell) => {
      const region = state().region
      return movable() && region !== null && within(region, cell.x, cell.y)
    }
    const commit = (changes: readonly CellChange[]) => {
      context.store.set({ preview: [], anchor: null })
      if (changes.length > 0) options().onPaint?.(changes)
    }

    const begin = (cell: Cell, event?: Event) => {
      const tool = options().tool
      context.store.set({ cursor: inside(cell) ? cell : state().cursor })
      if (tool === 'fill') return commit(flooded(grid(), options().stamp, cell.x, cell.y, options().layers))
      if (!inside(cell)) return tool === 'select' ? void setRegion(null, event) : undefined
      if (tool === 'pick') return options().onPick?.(options().cells[cell.y * options().width + cell.x])
      if (tool === 'place') return options().onPlace?.(cell)
      if (tool === 'pencil') context.store.set({ anchor: cell, preview: stamped(cell) })
      if (tool === 'rectangle') context.store.set({ anchor: cell, preview: boxed(cell, cell) })
      if (liftable(cell)) return context.store.set({ anchor: cell, lifted: state().region })
      if (tool === 'select') {
        context.store.set({ anchor: cell })
        select(null, event)
        setRegion({ x: cell.x, y: cell.y, width: 1, height: 1 }, event)
      }
    }
    const extend = (cell: Cell, event?: Event) => {
      const { anchor, cursor, preview } = state()
      const tool = options().tool
      const target = clamped(cell)
      if (!anchor || (cursor && cursor.x === target.x && cursor.y === target.y)) return
      context.store.set({ cursor: target })
      const lifted = state().lifted
      if (lifted) return void carry(lifted, { dx: target.x - anchor.x, dy: target.y - anchor.y }, event)
      if (tool === 'pencil') {
        const strokes = lineBetween(cursor ?? anchor, target).reduce((all, step) => combined(all, stamped(step)), preview)
        context.store.set({ preview: strokes })
      }
      if (tool === 'rectangle') context.store.set({ preview: boxed(anchor, target) })
      if (tool === 'select') setRegion(regionBetween(anchor.x, anchor.y, target.x, target.y), event)
    }
    const end = (event?: Event) => {
      const { lifted, cursor, anchor } = state()
      if (lifted && anchor) {
        const shift = keptInside(grid(), lifted, { dx: (cursor ?? anchor).x - anchor.x, dy: (cursor ?? anchor).y - anchor.y })
        drop(lifted, shift)
        if (shift.dx === 0 && shift.dy === 0) setRegion({ x: anchor.x, y: anchor.y, width: 1, height: 1 }, event)
        return
      }
      if (options().tool === 'select') return context.store.set({ anchor: null })
      commit(state().preview)
    }
    const nudge = (dx: number, dy: number, event: Event) => {
      const region = state().region
      if (!region || !movable()) return
      drop(region, carry(region, { dx, dy }, event))
    }
    const selectStructure = (cell: Cell, event?: Event) => {
      const structure = movable() && inside(cell) ? structureAt(grid(), options().facts, cell.x, cell.y) : null
      if (structure) setRegion(structure, event)
    }
    const cancel = () => {
      context.store.set({ preview: [], anchor: null, lifted: null, refused: false })
      setRegion(null)
    }

    const stepCursor = (dx: number, dy: number, extending: boolean, event: Event) => {
      const current = state().cursor ?? { x: 0, y: 0 }
      const next = clamped({ x: current.x + dx, y: current.y + dy })
      const anchor = extending ? (state().anchor ?? current) : state().anchor
      if (extending) {
        context.store.set({ anchor, cursor: next })
        setRegion(regionBetween(anchor!.x, anchor!.y, next.x, next.y), event)
      } else if (anchor && dragTools.has(options().tool)) extend(next, event)
      else context.store.set({ cursor: next })
      reveal(next)
    }
    const activate = (event: Event) => {
      const { cursor, anchor } = state()
      if (!cursor) return
      if (anchor && dragTools.has(options().tool)) return end()
      begin(cursor, event)
      if (options().tool === 'pencil') end()
    }

    return {
      viewport,
      move,
      events: () => options().events,
      tool: () => options().tool,
      fixed: () => options().fixed === true,
      state,
      watch: (listener: () => void) => context.store.subscribe(listener),
      cellAt,
      begin,
      hover: (cell: Cell) => {
        const cursor = state().cursor
        if (inside(cell) && (cursor?.x !== cell.x || cursor.y !== cell.y)) context.store.set({ cursor: cell })
      },
      liftable,
      selectStructure,
      extend,
      end,
      cancel,
      select,
      setRegion,
      keydown: (event: KeyboardEvent) => {
        const arrow = arrows[event.key]
        if (arrow && event.altKey && !event.metaKey && !event.ctrlKey) {
          event.preventDefault()
          return nudge(arrow[0], arrow[1], event)
        }
        if (arrow && !event.altKey && !event.metaKey && !event.ctrlKey) {
          event.preventDefault()
          return stepCursor(arrow[0], arrow[1], event.shiftKey, event)
        }
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          return activate(event)
        }
        if (event.key === 'Escape') return cancel()
        if (!options().fixed) viewport.keydown(event)
      },
      fitMap: () => viewport.fit({ left: 0, top: 0, right: options().width * tile, bottom: options().height * tile }, { padding: 32, maxZoom: 3 }),
      zoomBy: (factor: number) => viewport.zoomBy(factor),
      revealCell: (x: number, y: number) => {
        context.store.set({ cursor: clamped({ x, y }) })
        reveal(clamped({ x, y }))
      },
      paintAt: (x: number, y: number) => commit(stamped({ x, y })),
      paintRectangle: (x: number, y: number, toX: number, toY: number) => commit(boxed({ x, y }, { x: toX, y: toY })),
      fillAt: (x: number, y: number) => commit(flooded(grid(), options().stamp, x, y, options().layers)),
      selectRegion: (x: number, y: number, width: number, height: number) => setRegion({ x, y, width, height }),
      selectStructureAt: (x: number, y: number) => selectStructure({ x, y }),
      moveRegionBy: (dx: number, dy: number) => {
        const region = state().region
        if (region) drop(region, carry(region, { dx, dy }))
      },
      selectEvent: (key: string) => select(key),
      moveEvent: (key: string, x: number, y: number) => move.moveTo(key, { x: x * tile, y: y * tile }),
      placeAt: (x: number, y: number) => options().onPlace?.({ x, y }),
      openMap: (name: string) => options().onOpenMap?.(name),
      openScript: (label: string) => options().onOpenScript?.(label),
    }
  },
  slots: (slot) => ({
    frame: slot({
      role: 'application',
      focus: 'tab-stop',
      keys: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' ', 'Escape', '+', '-', '0'],
      attrs: () => ({
        tabindex: '0',
        style: css({ position: 'relative', overflow: 'clip', 'touch-action': 'none', 'user-select': 'none' }),
      }),
      live: live((state, { api }) => ({ 'data-liftable': state.cursor && api.liftable(state.cursor) ? '' : undefined })),
      on: {
        wheel: (event, { api }) => {
          if (!api.fixed()) api.viewport.wheel(event)
        },
        pointerdown: (event, { el, api }) => {
          if (!el || event.button !== 0 || (event.target as HTMLElement).closest('[data-slot="tile-map-event"]')) return
          if (api.tool() === 'pan') return api.viewport.pointerdown(event)
          el.setPointerCapture(event.pointerId)
          api.begin(api.cellAt(event.clientX, event.clientY), event)
        },
        pointermove: (event, { el, api }) => {
          if (el?.hasPointerCapture(event.pointerId)) return api.extend(api.cellAt(event.clientX, event.clientY), event)
          api.hover(api.cellAt(event.clientX, event.clientY))
        },
        pointerup: (event, { el, api }) => {
          if (!el?.hasPointerCapture(event.pointerId)) return
          el.releasePointerCapture(event.pointerId)
          api.end(event)
        },
        pointercancel: (_event, { api }) => api.cancel(),
        dblclick: (event, { api }) => api.selectStructure(api.cellAt(event.clientX, event.clientY), event),
        keydown: (event, { el, api }) => {
          if (event.target === el) api.keydown(event)
        },
      },
      bind: (el, { api }) => (api.fixed() ? undefined : api.viewport.bindPan(el)),
    }),
    world: slot({
      attrs: () => ({ style: css({ position: 'absolute', left: '0', top: '0', 'pointer-events': 'none' }) }),
      live: live((state, { api }) => ({ style: api.viewport.style(state) })),
    }),
    event: slot<{ value: string }>({
      role: 'button',
      focus: 'native',
      props: { value: 'string' },
      attrs: (state, { key }) => ({
        tabindex: '0',
        'aria-pressed': String(state.selected === key),
        'data-selected': state.selected === key ? '' : undefined,
        style: css({
          position: 'absolute',
          left: `${state.positions[key]?.x ?? 0}px`,
          top: `${state.positions[key]?.y ?? 0}px`,
          width: `${tile}px`,
          height: `${tile}px`,
          'touch-action': 'none',
          'pointer-events': 'auto',
        }),
      }),
      live: live((state, { api, key }) => ({
        'data-dragging': api.move.dragging(state, key) ? '' : undefined,
        style: api.move.style(state, key),
      })),
      press: ({ api, key }, event) => {
        api.select(key, event)
      },
      on: {
        keydown: (event, { api, key }) => {
          api.move.keydown(event, key)
        },
        pointerdown: (event, { el, api, key }) => {
          if (event.button !== 0) return
          api.select(key, event)
          api.move.pointerdown(event, key, el!)
        },
        focus: (_event, { el, api }) => api.viewport.reveal(api.viewport.rectOf(el!), { padding: revealPadding }),
      },
    }),
  }),
  agent: {
    actions: [
      'paintAt',
      'paintRectangle',
      'fillAt',
      'selectRegion',
      'selectStructureAt',
      'moveRegionBy',
      'selectEvent',
      'moveEvent',
      'placeAt',
      'openMap',
      'openScript',
      'revealCell',
      'fitMap',
    ],
    items: (api) => api.events(),
  },
})

export { tileMap, type Cell, type PlacedEvent, type TileMapOptions, type TileMapState, type Tool }
