import { DialogClose } from '@ui-sdk/react/dialog'
import { IconMapPin } from '@tabler/icons-react'
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { call } from '../app/api'
import { atlasFor, type Atlas } from '../app/graphics'
import { Frame } from '../ui/dialogs'
import { Icon } from '../ui/fields'
import { button, field, primaryButton } from '../ui/styles'
import type { Goal, Landmark, Tile, Travel } from './moves'
import { placedAt } from './route'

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
const placeColor = '#fbbf24'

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

function Mark({ at, color, label, below }: { at: Tile; color: string; label: string; below?: boolean }) {
  return (
    <div
      className="pointer-events-none absolute rounded-[3px] text-[9px] leading-none font-semibold text-black"
      style={{ left: at.x * side, top: at.y * side, width: side, height: side, boxShadow: `inset 0 0 0 3px ${color}` }}
    >
      <span
        className={`absolute rounded-sm px-1 py-0.5 whitespace-nowrap ${below ? 'top-full left-1/2 mt-px -translate-x-1/2' : '-top-3 left-0'}`}
        style={{ background: color }}
      >
        {label}
      </span>
    </div>
  )
}

const same = (a: Tile, b: Tile) => a.x === b.x && a.y === b.y

function LandmarkList({
  title,
  landmarks,
  picked,
  empty,
  onPick,
}: {
  title: string
  landmarks: readonly Landmark[]
  picked?: Tile | Landmark
  empty: string
  onPick: (landmark: Landmark) => void
}) {
  return (
    <section aria-label={title} className="flex flex-col gap-0.5">
      <h3 className="px-1.5 pb-0.5 text-[10px] font-semibold tracking-wide text-muted uppercase">{title}</h3>
      {landmarks.length === 0 && <p className="px-1.5 text-[11px] leading-4 text-muted">{empty}</p>}
      {landmarks.map((landmark) => {
        const chosen = picked !== undefined && 'kind' in picked && picked.value === landmark.value
        return (
          <button
            key={landmark.value}
            type="button"
            aria-pressed={chosen}
            onClick={() => onPick(landmark)}
            className={`flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-1.5 text-left text-xs outline-none focus-visible:ring-1 focus-visible:ring-accent ${chosen ? 'bg-accent text-accent-ink' : 'hover:bg-raised'}`}
          >
            <span className="flex size-5 shrink-0 items-center justify-center">
              {landmark.kind === 'place' ? <IconMapPin size={14} /> : <Icon src={landmark.icon} size={20} />}
            </span>
            <span className="truncate">{landmark.label}</span>
          </button>
        )
      })}
    </section>
  )
}

function NamedSpot({ onSave }: { onSave: (name: string) => Promise<void> }) {
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const ready = name.trim() !== '' && !saving
  const save = async () => {
    setSaving(true)
    await onSave(name.trim())
    setSaving(false)
  }
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        if (ready) void save()
      }}
    >
      <input
        aria-label="Name this spot"
        placeholder="Name this spot to reuse it, e.g. By the pond"
        maxLength={40}
        value={name}
        onChange={(event) => setName(event.target.value)}
        className={`${field} min-w-0 flex-1`}
      />
      <button type="submit" className={button} disabled={!ready}>
        Save as a place
      </button>
    </form>
  )
}

function PathPicker({
  map,
  landmarks,
  who,
  number,
  goal,
  stops,
  travelled,
  onPlaced,
  onClose,
  onCommit,
}: {
  map: string
  landmarks: readonly Landmark[]
  who: string
  number: number
  goal?: Goal
  stops: readonly (Tile & { readonly number: number })[]
  travelled: Readonly<Record<string, Travel>>
  onPlaced: () => void
  onClose: () => void
  onCommit: (target: Tile | Landmark) => void
}) {
  const mover = landmarks.find((landmark) => landmark.value === who)
  const mine = mover?.label.replace(/^The /, 'the ') ?? 'they'
  const [terrain, setTerrain] = useState<Terrain>()
  const [failure, setFailure] = useState<string>()
  const [picked, setPicked] = useState<Tile | Landmark | undefined>(goal?.kind === 'tile' ? goal.at : goal?.missing ? undefined : goal)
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
      landmarks.flatMap((member) => {
        const at = member.kind === 'character' ? placedAt(member.at, travelled[member.value]) : undefined
        return at ? [{ ...member, at }] : []
      }),
    [landmarks, travelled],
  )
  const places = landmarks.filter((landmark) => landmark.kind === 'place')
  const others = useMemo(() => placed.filter((member) => member.value !== who), [placed, who])
  const inside = (tile: Tile) => terrain !== undefined && tile.x >= 0 && tile.y >= 0 && tile.x < terrain.width && tile.y < terrain.height
  const blocked = (tile: Tile) =>
    !inside(tile) ||
    (terrain!.cells[tile.y * terrain!.width + tile.x] & collisionBits) !== 0 ||
    others.some((member) => member.at.x === tile.x && member.at.y === tile.y)
  const pickedAt = !picked
    ? undefined
    : !('kind' in picked)
      ? picked
      : picked.kind === 'place'
        ? picked.at
        : placed.find((member) => member.value === picked.value)?.at
  const solid = pickedAt !== undefined && terrain !== undefined && blocked(pickedAt)
  const reached =
    pickedAt === undefined ||
    !solid ||
    [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ].some(([dx, dy]) => !blocked({ x: pickedAt.x + dx, y: pickedAt.y + dy }))
  const valid = picked !== undefined && terrain !== undefined && reached
  const chosenAt = (tile: Tile): Tile | Landmark =>
    others.find((member) => same(member.at, tile)) ?? places.find((place) => place.at && same(place.at, tile)) ?? tile
  const save = (tile: Tile) => async (name: string) => {
    try {
      const made: Readonly<Record<string, unknown>> = await call('place_event', { map, template: 'place', ...tile, values: { name } })
      setFailure(undefined)
      setPicked({ kind: 'place', value: String(made.place_id), label: name, at: tile })
      onPlaced()
    } catch (error) {
      setFailure((error as Error).message)
    }
  }
  const tileAt = (event: MouseEvent<HTMLDivElement>): Tile => {
    const box = event.currentTarget.getBoundingClientRect()
    return { x: Math.floor((event.clientX - box.left) / side), y: Math.floor((event.clientY - box.top) / side) }
  }
  const status = failure
    ? failure
    : !picked
      ? `Pick a place or a character, or click the tile where ${mine} should walk.`
      : !valid
        ? 'Nothing next to that tile can be walked on.'
        : 'kind' in picked && picked.kind === 'character'
          ? `Walk up to ${picked.label}, wherever they stand, and face them.`
          : `Walk ${solid ? 'up to' : 'to'} ${'kind' in picked ? picked.label : `(${picked.x}, ${picked.y})`}.${solid ? ' Something solid is there, so they stop next to it and face it.' : ' The route goes round anything in the way.'}`
  return (
    <Frame
      open
      title={`Where should ${mine} go?`}
      description="The game finds a walkable route from wherever they stand."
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
      {picked && !('kind' in picked) && valid && <NamedSpot key={`${picked.x},${picked.y}`} onSave={save(picked)} />}
      <div className="flex min-h-0 gap-3">
        <div className="flex max-h-[62vh] w-44 shrink-0 flex-col gap-3 overflow-y-auto">
          <LandmarkList title="Places" landmarks={places} picked={picked} empty="None yet. Click a tile and name it." onPick={setPicked} />
          <LandmarkList
            title="Characters"
            landmarks={landmarks.filter((landmark) => landmark.kind === 'character' && landmark.value !== who)}
            picked={picked}
            empty="Nobody else is on this map."
            onPick={setPicked}
          />
        </div>
        <div className="sunken max-h-[62vh] min-w-0 overflow-auto rounded-lg bg-[#111]">
          {terrain && (
            <div
              role="application"
              aria-label="Map"
              className="relative cursor-crosshair"
              style={{ width: terrain.width * side, height: terrain.height * side }}
              onMouseMove={(event) => setHover(tileAt(event))}
              onMouseLeave={() => setHover(undefined)}
              onClick={(event) => {
                setFailure(undefined)
                setPicked(chosenAt(tileAt(event)))
              }}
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
              {places.map((place) => place.at && <Mark key={place.value} at={place.at} color={placeColor} label={place.label} below />)}
              {stops.map((stop) => (
                <Mark key={stop.number} at={stop} color={otherStopColor} label={`step ${stop.number}`} />
              ))}
              {pickedAt && inside(pickedAt) && <Mark at={pickedAt} color={destinationColor} label={`step ${number}`} />}
            </div>
          )}
          {!terrain && <p className="p-6 text-xs text-muted">{failure ?? 'Loading the map…'}</p>}
        </div>
      </div>
    </Frame>
  )
}

export { PathPicker }
