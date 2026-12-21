import type { OperationInput, OperationName, OperationOutput } from '../operations/operations'

interface FileChange {
  readonly path: string
  readonly source?: string
}

interface BuildEvent {
  readonly status: 'idle' | 'running' | 'succeeded' | 'failed' | 'stopped'
  readonly target: 'build' | 'run'
  readonly line?: string
  readonly lines?: readonly string[]
}

class ApiError extends Error {}

const clientId = crypto.randomUUID()

async function call<Name extends OperationName>(name: Name, input: OperationInput<Name>): Promise<OperationOutput<Name>> {
  const response = await fetch(`/api/call/${name}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-editor-client': clientId },
    body: JSON.stringify(input),
  })
  const body = await response.json()
  if (!response.ok) throw new ApiError(body.error)
  return body
}

function listen(handlers: { change?: (change: FileChange) => void; build?: (event: BuildEvent) => void }) {
  const source = new EventSource('/api/events')
  source.addEventListener('change', (event) => {
    const change: FileChange = JSON.parse(event.data)
    if (change.source !== clientId) handlers.change?.(change)
  })
  source.addEventListener('build', (event) => handlers.build?.(JSON.parse(event.data)))
  return () => source.close()
}

function loadImage(url: string) {
  return fetch(url)
    .then((response) => (response.ok ? response.blob() : Promise.reject(new ApiError(`Could not load ${url}`))))
    .then((blob) => createImageBitmap(blob))
}

export { ApiError, call, clientId, listen, loadImage, type BuildEvent, type FileChange }
