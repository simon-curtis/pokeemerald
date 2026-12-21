import { usePart, usePrimitive } from '@ui-sdk/react/primitive'
import { useEffect, useMemo, useRef } from 'react'
import type { Atlas } from '../app/graphics'
import type { Region, Stamp } from './cells'
import { noFacts } from './ground'
import type { Beneath } from './lift'
import { drawOver, drawUnder, tile, type Scene } from './render'
import { tileMap } from './tile-map'

type PaletteFilter = 'all' | 'primary' | 'secondary' | 'used'

const columns = 8
const primaryMetatiles = 512
const nothingBeneath: Beneath = new Map()
const noCells: Stamp = { width: 1, height: 1, cells: [0] }

function metatilesFor(filter: PaletteFilter, atlas: Atlas, used: Uint16Array) {
  const [primary, secondary] = atlas.metatileCounts
  const first = Array.from({ length: primary }, (_, index) => index)
  const second = Array.from({ length: secondary }, (_, index) => primaryMetatiles + index)
  if (filter === 'primary') return first
  if (filter === 'secondary') return second
  if (filter === 'used') return [...new Set([...used].map((cell) => cell & 0x3ff))].sort((a, b) => a - b)
  return [...first, ...second]
}

function TilePalette({
  atlas,
  used,
  filter,
  zoom,
  picked,
  onPick,
}: {
  atlas: Atlas
  used: Uint16Array
  filter: PaletteFilter
  zoom: number
  picked: Stamp
  onPick: (stamp: Stamp) => void
}) {
  const metatiles = useMemo(() => metatilesFor(filter, atlas, used), [filter, atlas, filter === 'used' ? used : null])
  const rows = Math.max(1, Math.ceil(metatiles.length / columns))
  const cells = useMemo(() => Uint16Array.from({ length: rows * columns }, (_, index) => metatiles[index] ?? 0), [metatiles, rows])
  const region = useMemo<Region | null>(() => {
    const index = metatiles.indexOf(picked.cells[0] & 0x3ff)
    return index < 0 ? null : { x: index % columns, y: Math.floor(index / columns), width: picked.width, height: picked.height }
  }, [metatiles, picked])
  const handle = usePrimitive(tileMap, {
    width: columns,
    height: rows,
    cells,
    facts: noFacts,
    beneath: nothingBeneath,
    tool: 'select',
    stamp: noCells,
    layers: [],
    events: [],
    selected: null,
    region,
    fixed: true,
    onRegionChange: (next: Region | null) => {
      if (!next) return
      const ids = Array.from(
        { length: next.width * next.height },
        (_, index) => cells[(next.y + Math.floor(index / next.width)) * columns + next.x + (index % next.width)],
      )
      onPick({ width: next.width, height: next.height, cells: ids })
    },
  })
  const under = useRef<HTMLCanvasElement>(null)
  const over = useRef<HTMLCanvasElement>(null)
  const scene = useRef<Scene>(null)
  const draw = useRef(() => {})

  scene.current = {
    map: { width: columns, height: rows, cells, atlas: atlas.image },
    border: [],
    neighbors: [],
    behaviors: [],
    overlays: new Set(),
    preview: new Map(),
    sightLines: [],
    ...(region ? { selection: region } : {}),
  }

  useEffect(() => {
    let request = 0
    const paint = () => {
      const { cursor } = handle.api.state()
      if (!under.current || !over.current || !scene.current) return
      const viewport = { x: 0, y: 0, zoom }
      const full: Scene = { ...scene.current, ...(cursor ? { cursor: { ...cursor, width: 1, height: 1 } } : {}) }
      drawUnder(under.current, full, viewport)
      drawOver(over.current, full, viewport)
    }
    draw.current = () => {
      cancelAnimationFrame(request)
      request = requestAnimationFrame(paint)
    }
    handle.api.viewport.setViewport({ x: 0, y: 0, zoom })
    const unwatch = handle.api.watch(draw.current)
    return () => {
      cancelAnimationFrame(request)
      unwatch()
    }
  }, [handle, zoom])

  useEffect(() => draw.current())

  const canvasClass = 'pointer-events-none absolute inset-0 size-full'
  return usePart(
    handle,
    'frame',
    {},
    {
      'aria-label': 'Metatile palette',
      className: 'cursor-crosshair outline-none focus-visible:ring-2 focus-visible:ring-accent',
      style: { width: columns * tile * zoom, height: rows * tile * zoom, overflow: 'visible' },
      children: (
        <>
          <canvas ref={under} aria-hidden="true" className={canvasClass} />
          <canvas ref={over} aria-hidden="true" className={canvasClass} />
        </>
      ),
    },
    'div',
  )
}

export { TilePalette, type PaletteFilter }
