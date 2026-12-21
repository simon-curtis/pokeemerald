import { useEffect, useState } from 'react'
import { call } from './api'
import type { OperationOutput } from '../operations/operations'

type EngineStatus = OperationOutput<'engine_status'>

const checkInterval = 10 * 60_000

function useEngine() {
  const [status, setStatus] = useState<EngineStatus | null>(null)
  const check = () =>
    void call('engine_status', {}).then(setStatus, () => {
      setStatus(null)
    })
  useEffect(() => {
    check()
    const timer = setInterval(check, checkInterval)
    return () => clearInterval(timer)
  }, [])
  const update = () => call('update_engine', {}).finally(check)
  return { status, update }
}

export { useEngine }
