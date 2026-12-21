import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js'
import { agentTools } from '@ui-sdk/core/agent'
import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { z } from 'zod'
import { BuildRunner } from '../operations/builds'
import { EngineUpdates } from '../operations/engine'
import { GameProjects } from '../operations/projects'
import { ProjectServers } from '../operations/servers'
import { operationNames, operations, perform, type OperationName, type Services } from '../operations/operations'
import { DiskFiles } from '../project/files'
import { UsualMovement } from '../project/movement'
import { UsualNeighbors } from '../project/neighbors'
import usualMovement from '../project/usual-movement.json'
import usualNeighbors from '../project/usual-neighbors.json'
import { Project } from '../project/project'
import { findProjectRoot } from '../project/root'
import { announcementPath, packageDirectory, type Announcement } from '../server/announcement'
import { UnsupervisedRelease } from '../server/release'

const editorPrefix = 'editor_'
const clientProperty = { client: { type: 'string', description: 'Which editor tab to address when several are open.' } }

class EditorOfflineError extends Error {
  constructor() {
    super('The map builder is not running. Start it with `bun run dev` in tools/map-builder, then open it in a browser.')
  }
}

async function callEditor(tool: string, input: Record<string, unknown>) {
  const announcement = await readFile(announcementPath(root), 'utf8').then(
    (text) => JSON.parse(text) as Announcement,
    () => undefined,
  )
  if (!announcement) throw new EditorOfflineError()
  const { client, ...rest } = input
  const response = await fetch(`${announcement.api}/api/agent/call`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${announcement.token}` },
    body: JSON.stringify({ tool, input: rest, client }),
  }).catch(() => {
    throw new EditorOfflineError()
  })
  const body: unknown = await response.json()
  if (!response.ok) throw new Error((body as { error: string }).error)
  return body
}

const { values } = parseArgs({ options: { root: { type: 'string' } } })
const root = await findProjectRoot(resolve(values.root ?? packageDirectory))
const services: Services = {
  project: new Project(new DiskFiles(root)),
  projects: new GameProjects(root),
  engine: new EngineUpdates(root),
  movement: new UsualMovement(usualMovement),
  neighbors: new UsualNeighbors(usualNeighbors),
  release: new UnsupervisedRelease(),
  servers: new ProjectServers({ entry: join(packageDirectory, 'src/server/main.ts'), dev: true, firstPort: 3000 }),
  builds: new BuildRunner({
    root,
    rom: process.env.MAP_BUILDER_ROM ?? 'pokeemerald.gba',
  }),
}

const fileTools = operationNames
  .filter((name) => operations[name].tool)
  .map((name) => ({ name, description: operations[name].description, inputSchema: z.toJSONSchema(operations[name].input, { io: 'input' }) }))
const editorTools = agentTools.map((tool) => ({
  name: `${editorPrefix}${tool.name}`,
  description: `${tool.description} Acts on the map builder open in the browser.`,
  inputSchema: { ...tool.inputSchema, properties: { ...tool.inputSchema.properties, ...clientProperty } },
}))

const server = new Server({ name: 'map-builder', version: '1.0.0' }, { capabilities: { tools: {} } })

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: [...fileTools, ...editorTools] }))

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: input = {} } = request.params
  try {
    const known = operationNames.includes(name as OperationName) && operations[name as OperationName].tool
    if (!known && !name.startsWith(editorPrefix)) throw new Error(`No tool named ${name}`)
    const result = known ? await perform(services, name as OperationName, input) : await callEditor(name.slice(editorPrefix.length), input)
    return { content: [{ type: 'text', text: JSON.stringify(result, null, 1) }] }
  } catch (error) {
    const message = error instanceof z.ZodError ? z.prettifyError(error) : error instanceof Error ? error.message : String(error)
    return { isError: true, content: [{ type: 'text', text: message }] }
  }
})

function shutDown() {
  services.servers.stop()
  process.exit(0)
}

process.on('SIGINT', shutDown)
process.on('SIGTERM', shutDown)
process.stdin.once('close', shutDown)

await server.connect(new StdioServerTransport())
