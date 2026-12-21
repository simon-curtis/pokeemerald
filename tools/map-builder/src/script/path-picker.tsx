import { DialogClose } from '@ui-sdk/react/dialog'
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { call } from '../app/api'
import { atlasFor, type Atlas } from '../app/graphics'
import { Frame } from '../ui/dialogs'
import { button, primaryButton, segment, segments } from '../ui/styles'
import type { Member } from './cards'
import { movesAlong, routeBetween, type Tile } from './route'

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
const paces = [
  { stem: 'walk_', label: 'Walk' },
  { stem: 'walk_fast_', label: 'Fast' },
] as const
const marks = { start: '#facc15', end: '#f43f5e' } as const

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
      <span className="absolute -top-3 left-0 rounded-sm px-1 py-0.5" style={{ background: color }}>
        {label}
      </span>
    </div>
  )
}

function PathPicker({
  map,
  cast,
  who,
  spot,
  travelled,
  onClose,
  onCommit,
}: {
  map: string
  cast: readonly Member[]
  who: string
  spot?: Tile
  travelled: Readonly<Record<string, Tile>>
  onClose: () => void
  onCommit: (moves: string[]) => void
}) {
  const mover = cast.find((member) => member.value === who)
  const placed = (member: Member | undefined, at: Tile | undefined) => {
    const moved = member && travelled[member.value]
    return at && moved ? { x: at.x + moved.x, y: at.y + moved.y } : at
  }
  const [terrain, setTerrain] = useState<Terrain>()
  const [failure, setFailure] = useState<string>()
  const [start, setStart] = useState<Tile | undefined>(placed(mover, mover?.at ?? spot))
  const [end, setEnd] = useState<Tile>()
  const [hover, setHover] = useState<Tile>()
  const [placing, setPlacing] = useState<'start' | 'end'>(start ? 'end' : 'start')
  const [stem, setStem] = useState<(typeof paces)[number]['stem']>('walk_')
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
  const others = useMemo(
    () => cast.flatMap((member) => (member !== mover && member.at ? [{ ...member, at: placed(member, member.at)! }] : [])),
    [cast, mover, travelled],
  )
  const route = useMemo(() => {
    if (!terrain || !start || !end) return undefined
    const blocked = (x: number, y: number) =>
      (terrain.cells[y * terrain.width + x] & collisionBits) !== 0 || others.some((member) => member.at.x === x && member.at.y === y)
    return routeBetween({ width: terrain.width, height: terrain.height, blocked }, start, end)
  }, [terrain, start, end, others])
  const tileAt = (event: MouseEvent<HTMLDivElement>): Tile => {
    const box = event.currentTarget.getBoundingClientRect()
    return { x: Math.floor((event.clientX - box.left) / side), y: Math.floor((event.clientY - box.top) / side) }
  }
  const place = (tile: Tile) => {
    if (placing === 'end') return setEnd(tile)
    setStart(tile)
    setPlacing('end')
  }
  const steps = route ? route.length - 1 : 0
  const status = failure
    ? failure
    : !start
      ? `Click the tile where ${mover?.label ?? 'they'} will be standing.`
      : !end
        ? 'Click the tile to walk to.'
        : !route
          ? 'There is no way through to that tile. Walls, water and other characters are in the way.'
          : steps === 0
            ? 'That is where they already are.'
            : `${steps} ${steps === 1 ? 'step' : 'steps'}. The route goes round anything in the way.`
  return (
    <Frame
      open
      title={`Where should ${mover?.label.replace(/^The /, 'the ') ?? 'they'} go?`}
      description="The yellow tile is where they start and the red tile is where they end up."
      width="w-fit max-w-[92vw]"
      onOpenChange={(open) => !open && onClose()}
      actions={
        <>
          <DialogClose className={button}>Cancel</DialogClose>
          <button
            type="button"
            className={primaryButton}
            disabled={!route || steps === 0}
            onClick={() => {
              onCommit(movesAlong(route!, stem))
              onClose()
            }}
          >
            Use this path
          </button>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <div role="group" aria-label="What a click sets" className={segments}>
          {(['start', 'end'] as const).map((each) => (
            <button
              key={each}
              type="button"
              aria-pressed={placing === each}
              data-pressed={placing === each ? '' : undefined}
              className={`${segment} gap-1.5 px-2 text-xs`}
              onClick={() => setPlacing(each)}
            >
              <span className="size-2 rounded-[2px]" style={{ background: marks[each] }} />
              {each === 'start' ? 'Set start' : 'Set destination'}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Speed" className={segments}>
          {paces.map((pace) => (
            <button
              key={pace.stem}
              type="button"
              aria-pressed={stem === pace.stem}
              data-pressed={stem === pace.stem ? '' : undefined}
              className={`${segment} px-2 text-xs`}
              onClick={() => setStem(pace.stem)}
            >
              {pace.label}
            </button>
          ))}
        </div>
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
            onClick={(event) => place(tileAt(event))}
          >
            <canvas ref={canvas} width={terrain.width * side} height={terrain.height * side} className="block" />
            {others.map((member) => (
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
            {route && route.length > 1 && (
              <svg className="pointer-events-none absolute inset-0" width={terrain.width * side} height={terrain.height * side}>
                <polyline
                  points={route.map((tile) => `${tile.x * side + side / 2},${tile.y * side + side / 2}`).join(' ')}
                  fill="none"
                  stroke="#fff"
                  strokeWidth={4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="1 9"
                />
              </svg>
            )}
            {hover && (
              <div className="pointer-events-none absolute bg-white/25" style={{ left: hover.x * side, top: hover.y * side, width: side, height: side }} />
            )}
            {start && <Mark at={start} color={marks.start} label="start" />}
            {end && <Mark at={end} color={marks.end} label="end" />}
          </div>
        )}
        {!terrain && <p className="p-6 text-xs text-muted">{failure ?? 'Loading the map…'}</p>}
      </div>
    </Frame>
  )
}

export { PathPicker }
