import { getProjectRoot } from '../server/map-data'

const editorUrl = process.env.MAP_BUILDER_EDITOR_URL || 'http://localhost:3000'

async function request(path: string, body?: unknown) {
  try {
    const response = await fetch(new URL(`/api/editor/${path}`, editorUrl), {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'Content-Type': 'application/json', 'x-map-builder-project': getProjectRoot() },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(320000),
    })
    const result = await response.json()
    if (!response.ok) throw new Error(result.error || `Editor returned HTTP ${response.status}`)
    if (result.projectRoot && result.projectRoot !== getProjectRoot()) throw new Error('The connected editor belongs to a different project.')
    return result
  } catch (error) {
    throw new Error(`Editor bridge: ${error instanceof Error ? error.message : String(error)}. Start the editor with bun run dev in tools/map-builder if it is not running.`)
  }
}

export const getEditorState = () => request('state')
export const sendEditorCommand = (command: Record<string, unknown>, clientId?: string) => request('command', { command, clientId })
