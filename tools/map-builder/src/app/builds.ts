import { useEffect, useState } from 'react'
import { listen, type BuildEvent } from './api'

interface BuildView {
  readonly status: BuildEvent['status']
  readonly target: BuildEvent['target']
  readonly lines: readonly string[]
}

const kept = 2000

function useBuild(onFinished: (view: BuildView) => void) {
  const [view, setView] = useState<BuildView>({ status: 'idle', target: 'build', lines: [] })
  useEffect(() => {
    return listen({
      build: (event) =>
        setView((previous) => {
          const started = previous.status !== 'running' && event.status === 'running'
          const lines = event.lines ?? (event.line === undefined ? (started ? [] : previous.lines) : [...previous.lines, event.line].slice(-kept))
          const next = { status: event.status, target: event.target, lines }
          if (previous.status === 'running' && event.status !== 'running') queueMicrotask(() => onFinished(next))
          return next
        }),
    })
  }, [])
  return view
}

export { useBuild, type BuildView }
