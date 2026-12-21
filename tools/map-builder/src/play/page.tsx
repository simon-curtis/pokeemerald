import { IconArrowLeft, IconMaximize, IconPlayerPause, IconPlayerPlay, IconPlayerTrackNext, IconRefresh, IconVolume, IconVolumeOff } from '@tabler/icons-react'
import { useEffect, useRef, useState } from 'react'
import { announce, call, listen, type BuildEvent } from '../app/api'
import { testing } from '../app/preferences'
import { Bar, BarButton, BarSeparator } from '../ui/toolbar'
import { control, keycap } from '../ui/styles'
import { GameConsole } from './console'

type Stage =
  | { readonly kind: 'building'; readonly line: string }
  | { readonly kind: 'loading' }
  | { readonly kind: 'playing' }
  | { readonly kind: 'failed'; readonly reason: string; readonly lines: readonly string[] }

const icon = { size: 18, stroke: 2 }
const shownLines = 12
const legend: readonly (readonly [keys: string, does: string])[] = [
  ['W A S D', 'Move'],
  ['O', 'A'],
  ['K', 'B'],
  ['V', 'Select'],
  ['B', 'Start'],
  ['Q', 'L'],
  ['P', 'R'],
  ['Shift', '2× speed'],
]

function buildFinished(onLine: (line: string) => void) {
  return new Promise<BuildEvent & { lines: readonly string[] }>((finished) => {
    const lines: string[] = []
    const stop = listen({
      build: (event) => {
        lines.push(...(event.lines ?? (event.line === undefined ? [] : [event.line])))
        if (event.line !== undefined) onLine(event.line)
        if (event.status === 'running') return
        stop()
        finished({ ...event, lines })
      },
    })
  })
}

const embedded = new URLSearchParams(location.search).has('embedded')
const address = (build: boolean) => `play.html${build || embedded ? '?' : ''}${[...(build ? ['build'] : []), ...(embedded ? ['embedded'] : [])].join('&')}`

async function requestBuild() {
  if (!new URLSearchParams(location.search).has('build')) return
  history.replaceState(null, '', address(false))
  await call('build', { wait: false, skipIntro: testing.get().skipIntro }).catch(() => undefined)
}

function PlayPage() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const game = useRef<GameConsole | null>(null)
  const screen = useRef<HTMLElement>(null)
  const [stage, setStage] = useState<Stage>({ kind: 'building', line: '' })
  const [paused, setPaused] = useState(false)
  const [muted, setMuted] = useState(false)
  const [fast, setFast] = useState(false)
  const [shifted, setShifted] = useState(false)
  const hurried = fast !== shifted

  useEffect(() => {
    if (!embedded || !screen.current) return
    const around = new ResizeObserver(() =>
      parent.postMessage({ gameChrome: document.documentElement.clientHeight - screen.current!.clientHeight }, location.origin),
    )
    around.observe(screen.current)
    return () => around.disconnect()
  }, [])
  useEffect(() => announce({ page: 'play' }), [stage.kind])
  useEffect(() => {
    if (game.current) game.current.hurried = hurried
  }, [hurried, stage.kind])
  useEffect(() => {
    const shift = (event: KeyboardEvent) => event.key === 'Shift' && setShifted(event.type === 'keydown')
    const settle = () => setShifted(false)
    window.addEventListener('keydown', shift)
    window.addEventListener('keyup', shift)
    window.addEventListener('blur', settle)
    return () => {
      window.removeEventListener('keydown', shift)
      window.removeEventListener('keyup', shift)
      window.removeEventListener('blur', settle)
    }
  }, [])
  useEffect(() => {
    const abort = new AbortController()
    const start = async () => {
      await requestBuild()
      const build = await buildFinished((line) => setStage({ kind: 'building', line }))
      if (abort.signal.aborted) return
      if (build.status === 'failed' || build.status === 'stopped')
        return setStage({
          kind: 'failed',
          reason: build.status === 'failed' ? 'The build failed' : 'The build was stopped',
          lines: build.lines.slice(-shownLines),
        })
      setStage({ kind: 'loading' })
      game.current = await GameConsole.start(canvas.current!)
      await game.current.load(abort.signal)
      setStage({ kind: 'playing' })
      canvas.current?.focus()
    }
    start().catch((error: Error) => abort.signal.aborted || setStage({ kind: 'failed', reason: error.message, lines: [] }))
    return () => {
      abort.abort()
      game.current?.stop()
    }
  }, [])

  const playing = stage.kind === 'playing'
  const togglePause = () => {
    if (game.current) game.current.paused = !paused
    setPaused(!paused)
  }
  const toggleMute = () => {
    if (game.current) game.current.muted = !muted
    setMuted(!muted)
  }

  return (
    <div className="flex h-full flex-col">
      <Bar label="Game">
        {!embedded && (
          <>
            <a href="/" className={`${control} px-2`}>
              <IconArrowLeft {...icon} />
              Editor
            </a>
            <BarSeparator />
          </>
        )}
        <BarButton
          label="Build again and restart"
          icon={<IconRefresh {...icon} />}
          text="Rebuild"
          tone="raised"
          onPress={() => location.assign(address(true))}
        />
        <BarButton
          label={paused ? 'Resume' : 'Pause'}
          icon={paused ? <IconPlayerPlay {...icon} /> : <IconPlayerPause {...icon} />}
          disabled={!playing}
          onPress={togglePause}
        />
        <BarButton
          label={muted ? 'Sound on' : 'Sound off'}
          icon={muted ? <IconVolumeOff {...icon} /> : <IconVolume {...icon} />}
          disabled={!playing}
          onPress={toggleMute}
        />
        <BarButton label="Full screen" icon={<IconMaximize {...icon} />} disabled={!playing} onPress={() => void canvas.current?.requestFullscreen()} />
        <span className="flex-1" />
        <span className={`items-center gap-3 text-xs text-muted ${embedded ? 'hidden' : 'flex'}`}>
          {legend.map(([keys, does]) => (
            <span key={does} className="flex items-center gap-1">
              <kbd className={keycap}>{keys}</kbd>
              {does}
            </span>
          ))}
        </span>
        <BarButton
          label={fast ? 'Usual speed' : 'Double speed'}
          shortcut="Hold Shift"
          icon={<IconPlayerTrackNext {...icon} />}
          text={hurried ? '2×' : '1×'}
          tone={fast ? 'raised' : 'plain'}
          disabled={!playing}
          onPress={() => setFast(!fast)}
        />
      </Bar>
      <main ref={screen} className={`relative grid min-h-0 flex-1 place-items-center bg-black ${embedded ? '' : 'p-4'}`}>
        <canvas
          ref={canvas}
          tabIndex={0}
          aria-label="Game screen"
          width={240}
          height={160}
          className={`pixelated outline-none ${embedded ? 'size-full' : 'aspect-[3/2] h-full max-h-full w-auto max-w-full'}`}
          style={{ visibility: playing ? 'visible' : 'hidden' }}
        />
        {!playing && (
          <div role="status" className="absolute inset-0 grid place-items-center p-6 text-center text-ink">
            {stage.kind === 'failed' ? (
              <div className="flex max-w-3xl flex-col gap-3">
                <p className="text-base font-semibold text-danger">{stage.reason}</p>
                {stage.lines.length > 0 && (
                  <pre className="overflow-x-auto rounded-md border border-edge bg-panel p-3 text-left font-mono text-[11px] text-muted">
                    {stage.lines.join('\n')}
                  </pre>
                )}
              </div>
            ) : (
              <div className="flex max-w-xl flex-col gap-2">
                <p className="text-base font-semibold">{stage.kind === 'building' ? 'Building the game…' : 'Starting the game…'}</p>
                {stage.kind === 'building' && <p className="truncate font-mono text-[11px] text-muted">{stage.line}</p>}
              </div>
            )}
          </div>
        )}
      </main>
      {embedded && (
        <footer className="flex shrink-0 flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-edge px-2 py-1 text-[11px] text-muted">
          {legend.map(([keys, does]) => (
            <span key={does} className="flex items-center gap-1">
              <kbd className={keycap}>{keys}</kbd>
              {does}
            </span>
          ))}
        </footer>
      )}
    </div>
  )
}

export { PlayPage }
