import { DialogClose } from '@ui-sdk/react/dialog'
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { call } from '../app/api'
import { atlasFor, type Atlas } from '../app/graphics'
import { Frame } from '../ui/dialogs'
import { button, primaryButton } from '../ui/styles'
import type { Member } from './cards'
import { placedAt, type Tile, type Travel } from './route'

interface Terrain {
  readonly width: number
  readonly height: number
  readonly cells: readonly number[]
  readonly atlas: Atlas
}

const side = 32
const source = 16
const atlasColumns = 32
const overLayer = atlasColumns * source
const metatileBits = 0x3ff
const collisionBits = 0x0c00
const destinationColor = '#f43f5e'
const otherStopColor = '#a3a3a3'

async function terrainOf(map: string): Promise<Terrain> {
  const view = await call('get_map', { map })
  const atlas = await atlasFor(view.layout.primary_tileset, view.layout.secondary_tileset)
  return { width: view.layout.width, height: view.layout.height, cells: [...view.cells], atlas }
}

function painted(canvas: HTMLCanvasElement, terrain: Terrain) {
  const context = canvas.getContext('2d')!
  context.imageSmoothingEnabled = false
  for (const layer of [0, overLayer])
    terrain.cells.forEach((cell, index) => {
      const id = cell & metatileBits
      const [column, row] = [index % terrain.width, Math.floor(index / terrain.width)]
      context.drawImage(
        terrain.atlas.image,
        (id % atlasColumns) * source,
        Math.floor(id / atlasColumns) * source + layer,
        source,
        source,
        column * side,
        row * side,
        side,
        side,
      )
    })
}

function Mark({ at, color, label }: { at: Tile; color: string; label: string }) {
  return (
    <div
      className="pointer-events-none absolute rounded-[3px] text-[9px] leading-none font-semibold text-black"
      style={{ left: at.x * side, top: at.y * side, width: side, height: side, boxShadow: `inset 0 0 0 3px ${color}` }}
    >
      <span className="absolute -top-3 left-0 rounded-sm px-1 py-0.5 whitespace-nowrap" style={{ background: color }}>
        {label}
      </span>
    </div>
  )
}

function PathPicker({
  map,
  cast,
  who,
  number,
  destination,
  stops = [],
  travelled,
  onClose,
  onCommit,
}: {
  map: string
  cast: readonly Member[]
  who: string
  number?: number
  destination?: Tile
  stops?: readonly (Tile & { readonly number: number })[]
  travelled: Readonly<Record<string, Travel>>
  onClose: () => void
  onCommit: (tile: Tile) => void
}) {
  const mover = cast.find((member) => member.value === who)
  const [terrain, setTerrain] = useState<Terrain>()
  const [failure, setFailure] = useState<string>()
  const [picked, setPicked] = useState<Tile | undefined>(destination)
  const [hover, setHover] = useState<Tile>()
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let wanted = true
    terrainOf(map).then(
      (loaded) => wanted && setTerrain(loaded),
      (error: Error) => wanted && setFailure(error.message),
    )
    return () => void (wanted = false)
  }, [map])
  useEffect(() => {
    if (terrain && canvas.current) painted(canvas.current, terrain)
  }, [terrain])
  const placed = useMemo(
    () =>
      cast.flatMap((member) => {
        const at = placedAt(member.at, travelled[member.value])
        return at ? [{ ...member, at }] : []
      }),
    [cast, travelled],
  )
  const others = useMemo(() => placed.filter((member) => member.value !== who), [placed, who])
  const inside = (tile: Tile) => terrain !== undefined && tile.x >= 0 && tile.y >= 0 && tile.x < terrain.width && tile.y < terrain.height
  const blocked = (tile: Tile) =>
    !inside(tile) ||
    (terrain!.cells[tile.y * terrain!.width + tile.x] & collisionBits) !== 0 ||
    others.some((member) => member.at.x === tile.x && member.at.y === tile.y)
  const valid = picked !== undefined && terrain !== undefined && !blocked(picked)
  const tileAt = (event: MouseEvent<HTMLDivElement>): Tile => {
    const box = event.currentTarget.getBoundingClientRect()
    return { x: Math.floor((event.clientX - box.left) / side), y: Math.floor((event.clientY - box.top) / side) }
  }
  const status = failure
    ? failure
    : !picked
      ? `Click the tile where ${mover?.label.replace(/^The /, 'the ') ?? 'they'} should walk.`
      : !valid
        ? 'That tile is blocked by a wall, water or another character.'
        : `Walk to (${picked.x}, ${picked.y}). The route goes round anything in the way.`
  return (
    <Frame
      open
      title={`Where should ${mover?.label.replace(/^The /, 'the ') ?? 'they'} go?`}
      description="Pick the tile to walk to. The game finds a walkable route from wherever they stand."
      width="w-fit max-w-[92vw]"
      onOpenChange={(open) => !open && onClose()}
      actions={
        <>
          <DialogClose className={button}>Cancel</DialogClose>
          <button
            type="button"
            className={primaryButton}
            disabled={!valid}
            onClick={() => {
              onCommit(picked!)
              onClose()
            }}
          >
            Use this destination
          </button>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span aria-live="polite" className="min-w-0 flex-1 text-muted">
          {status}
        </span>
      </div>
      <div className="sunken max-h-[62vh] overflow-auto rounded-lg bg-[#111]">
        {terrain && (
          <div
            role="application"
            aria-label="Map"
            className="relative cursor-crosshair"
            style={{ width: terrain.width * side, height: terrain.height * side }}
            onMouseMove={(event) => setHover(tileAt(event))}
            onMouseLeave={() => setHover(undefined)}
            onClick={(event) => setPicked(tileAt(event))}
          >
            <canvas ref={canvas} width={terrain.width * side} height={terrain.height * side} className="block" />
            {placed.map((member) => (
              <img
                key={member.value}
                src={member.icon}
                alt={member.label}
                draggable={false}
                onLoad={(event) => (event.currentTarget.style.width = `${event.currentTarget.naturalWidth * (side / source)}px`)}
                className="pointer-events-none absolute -translate-x-1/2 [image-rendering:pixelated]"
                style={{ left: member.at.x * side + side / 2, bottom: (terrain.height - member.at.y - 1) * side }}
              />
            ))}
            {hover && (
              <div className="pointer-events-none absolute bg-white/25" style={{ left: hover.x * side, top: hover.y * side, width: side, height: side }} />
            )}
            {stops.map((stop) => (
              <Mark key={stop.number} at={stop} color={otherStopColor} label={`stop ${stop.number}`} />
            ))}
            {picked && inside(picked) && <Mark at={picked} color={destinationColor} label={number === undefined ? 'destination' : `stop ${number}`} />}
          </div>
        )}
        {!terrain && <p className="p-6 text-xs text-muted">{failure ?? 'Loading the map…'}</p>}
      </div>
    </Frame>
  )
}

export { PathPicker }
