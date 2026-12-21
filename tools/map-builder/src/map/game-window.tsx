import { IconExternalLink, IconX } from '@tabler/icons-react'
import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { persisted, usePersisted } from '../app/preferences'
import { control } from '../ui/styles'

interface Frame {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

const [smallestWidth, smallestHeight, titleHeight] = [280, 240, 28]
const placement = persisted('map-builder.game-window', { x: 96, y: 96, width: 520, height: 420 })
const icon = { size: 14, stroke: 2 }

function kept(frame: Frame): Frame {
  const width = Math.min(Math.max(frame.width, smallestWidth), innerWidth)
  const height = Math.min(Math.max(frame.height, smallestHeight), innerHeight)
  return { width, height, x: Math.min(Math.max(frame.x, 0), innerWidth - width), y: Math.min(Math.max(frame.y, 0), innerHeight - titleHeight) }
}

function GameWindow({ onClose }: { onClose: () => void }) {
  const frame = kept(usePersisted(placement))
  const [dragging, setDragging] = useState(false)
  const held = useRef<{ x: number; y: number; frame: Frame } | null>(null)

  const grab = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest('button, a')) return
    event.currentTarget.setPointerCapture(event.pointerId)
    held.current = { x: event.clientX, y: event.clientY, frame }
    setDragging(true)
  }
  const dragged = (change: (from: Frame, dx: number, dy: number) => Frame) => (event: ReactPointerEvent<HTMLElement>) => {
    if (!held.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return
    placement.set(kept(change(held.current.frame, event.clientX - held.current.x, event.clientY - held.current.y)))
  }
  const release = () => {
    held.current = null
    setDragging(false)
  }

  return (
    <section
      aria-label="Game"
      className="fixed z-40 flex flex-col overflow-hidden rounded-lg border border-edge bg-panel shadow-2xl"
      style={{ left: frame.x, top: frame.y, width: frame.width, height: frame.height }}
    >
      <header
        className="flex shrink-0 cursor-move items-center gap-1 border-b border-edge pr-1 pl-2 text-xs font-medium select-none"
        style={{ height: titleHeight }}
        onPointerDown={grab}
        onPointerMove={dragged((from, dx, dy) => ({ ...from, x: from.x + dx, y: from.y + dy }))}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <span className="flex-1">Game</span>
        <a
          href="play.html"
          target="_blank"
          rel="noreferrer"
          aria-label="Open the game in a tab"
          title="Open the game in a tab"
          className={`${control} size-6 justify-center`}
        >
          <IconExternalLink {...icon} />
        </a>
        <button type="button" aria-label="Close the game" title="Close the game" className={`${control} size-6 justify-center`} onClick={onClose}>
          <IconX {...icon} />
        </button>
      </header>
      <iframe
        title="Game"
        src="play.html?build&embedded"
        allow="fullscreen; autoplay"
        className="min-h-0 flex-1 border-0"
        style={{ pointerEvents: dragging ? 'none' : undefined }}
        onLoad={(event) => event.currentTarget.focus()}
      />
      <span
        aria-hidden="true"
        className="absolute right-0 bottom-0 size-4 cursor-nwse-resize"
        onPointerDown={grab}
        onPointerMove={dragged((from, dx, dy) => ({ ...from, width: from.width + dx, height: from.height + dy }))}
        onPointerUp={release}
        onPointerCancel={release}
      />
    </section>
  )
}

export { GameWindow }
