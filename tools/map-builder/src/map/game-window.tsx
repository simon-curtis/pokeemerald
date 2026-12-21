import { IconExternalLink, IconX } from '@tabler/icons-react'
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { persisted, usePersisted } from '../app/preferences'
import { control } from '../ui/styles'

interface Frame {
  readonly x: number
  readonly y: number
  readonly width: number
}

const [smallestWidth, titleHeight, edges, usualChrome] = [280, 28, 2, 72]
const screen = { width: 240, height: 160 }
const placement = persisted('map-builder.game-window', { x: 96, y: 96, width: 520 })
const icon = { size: 14, stroke: 2 }

const heightAt = (width: number, chrome: number) => titleHeight + chrome + edges + Math.round(((width - edges) * screen.height) / screen.width)
const widestAt = (chrome: number) => Math.floor(((innerHeight - titleHeight - chrome - edges) * screen.width) / screen.height) + edges

const farther = (one: number, other: number) => (Math.abs(one) > Math.abs(other) ? one : other)

function kept(frame: Frame, chrome: number): Frame {
  const width = Math.max(Math.min(frame.width, innerWidth, widestAt(chrome)), smallestWidth)
  return { width, x: Math.max(Math.min(frame.x, innerWidth - width), 0), y: Math.max(Math.min(frame.y, innerHeight - heightAt(width, chrome)), 0) }
}

function GameWindow({ onClose }: { onClose: () => void }) {
  const [chrome, setChrome] = useState(usualChrome)
  const frame = kept(usePersisted(placement), chrome)
  const game = useRef<HTMLIFrameElement>(null)
  const [dragging, setDragging] = useState(false)
  const held = useRef<{ x: number; y: number; frame: Frame } | null>(null)

  useEffect(() => {
    const measured = (event: MessageEvent<{ gameChrome?: number }>) => {
      if (event.source === game.current?.contentWindow && typeof event.data?.gameChrome === 'number') setChrome(event.data.gameChrome)
    }
    window.addEventListener('message', measured)
    return () => window.removeEventListener('message', measured)
  }, [])

  const grab = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest('button, a')) return
    event.currentTarget.setPointerCapture(event.pointerId)
    held.current = { x: event.clientX, y: event.clientY, frame }
    setDragging(true)
  }
  const dragged = (change: (from: Frame, dx: number, dy: number) => Frame) => (event: ReactPointerEvent<HTMLElement>) => {
    if (!held.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return
    placement.set(kept(change(held.current.frame, event.clientX - held.current.x, event.clientY - held.current.y), chrome))
  }
  const release = () => {
    held.current = null
    setDragging(false)
  }

  return (
    <section
      aria-label="Game"
      className="fixed z-40 flex flex-col overflow-hidden rounded-lg border border-edge bg-panel shadow-2xl"
      style={{ left: frame.x, top: frame.y, width: frame.width, height: heightAt(frame.width, chrome) }}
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
        ref={game}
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
        onPointerMove={dragged((from, dx, dy) => ({ ...from, width: from.width + farther(dx, (dy * screen.width) / screen.height) }))}
        onPointerUp={release}
        onPointerCancel={release}
      />
    </section>
  )
}

export { GameWindow }
