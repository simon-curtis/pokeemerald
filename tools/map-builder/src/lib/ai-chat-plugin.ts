import type { Plugin } from 'vite'
import { spawn } from 'node:child_process'
import { join, dirname } from 'node:path'

const MODEL = 'gpt-6-luna'

/** SSE event types sent to the client */
export type SSEEvent =
  | { type: 'text'; text: string }
  | { type: 'tool_use'; name: string; input: Record<string, unknown> }
  | { type: 'tool_result'; name: string; result: string }
  | { type: 'navigate'; mapName: string }
  | { type: 'editor_control'; action: string; [key: string]: unknown }
  | { type: 'speak'; text: string; lang?: string; rate?: number; pitch?: number; voice?: string }
  | { type: 'stop_speech' }
  | { type: 'error'; message: string }
  | { type: 'done'; didMutate?: boolean }

const MCP_SERVER_PATH = join(dirname(new URL(import.meta.url).pathname), '..', 'mcp', 'server.ts')
const MAP_BUILDER_ROOT = join(dirname(new URL(import.meta.url).pathname), '..', '..')

const SYSTEM_PROMPT = `You are an AI assistant embedded in a Pokémon Emerald map editor based on pokeemerald.

You can inspect and change maps and control the live editor through MCP tools. When the user asks for an action, carry it out with those tools instead of only describing how to do it. Do not write project files directly.

When the user asks to go to, open, or switch to a location, use list_maps to find the exact map name and then call navigate_to_map. The editor will switch maps automatically; never claim that you cannot navigate it. For Littleroot Town homes, Brendan's house is the male protagonist's home and May's house is the female protagonist's home. If the protagonist's gender is unclear, ask which house they mean.

You can also control the canvas, panels, overlays, selection, tileset palette, zoom, theme, scripts, resizing, builds, and emulator through control_editor. Use list_events to find/select map events, move_event to reposition one, paint_metatiles to place tiles or set collision/elevation, create_map/remove_map for map lifecycle, and speak_text/stop_speech for browser speech synthesis. For a tile change, inspect available metatiles first with get_tileset_info. Before creating a map, use list_map_groups to choose a valid group; choose sensible dimensions and tilesets, then open the new map.

## New-game opening
For a different game opening, use get_new_game_config and inspect the intro maps with get_scripts, then set_new_game_config. Custom mode bypasses the hardcoded truck animation and sets the map, tile position, facing, respawn and initial flags/variables. Map scripts still run, so choose story state deliberately. Use list_game_constants to discover valid flags, variables, respawn and objectGraphics symbols. Existing cardboard-box artwork is OBJ_EVENT_GFX_MOVING_BOX; it can be placed with place_event. Changes are saved immediately, but engine/startup changes need control_editor build_rom and a NEW GAME in the emulator. Continuing an old save will not test a new opening. Do not claim these startup capabilities are unavailable.

## Coordinate system
- Origin (0,0) is top-left. X increases rightward, Y increases downward.
- Each cell is one 16x16 metatile.

## Event types
- npc: Regular NPC (object_events)
- trainer: Trainer NPC with sight range (object_events)
- item: Item ball on ground (object_events)
- warp: Warp pad/door (warp_events)
- trigger: Script trigger zone (coord_events)
- sign: Signpost (bg_events)
- hidden: Hidden item (bg_events)

## Workflow
1. Use get_map_info to inspect the current map state
2. Use place_event, edit_event, or delete_event to make changes
3. Use get_scripts to read existing scripts, create_script to build new ones
4. Always explain what you are doing and why

## Script building
Use create_script to build event scripts. Provide nodes in execution order.
For simple linear scripts, omit edges — nodes connect automatically.
For branching, provide explicit edges with sourceHandle (e.g. "flow_true", "flow_false").

IMPORTANT: Always use typed nodes — NEVER use raw_macro for things that have a dedicated node type.
Use lock_release for lock/lockall/release/releaseall, wild_battle for setwildbattle+dowildbattle,
trainer_battle for trainerbattle, msgbox for messages, set_flag/set_var for state, etc.
The raw_macro node is ONLY for obscure commands with no dedicated node (e.g. waitstate, special2).

Common patterns:
- NPC dialogue: lock_release(lock,all) → faceplayer → msgbox → lock_release(release,all) → end
- Wild battle trap: lock_release(lock,all) → msgbox → wild_battle(species,level) → lock_release(release,all) → end
- Item giver with flag check: lock_release(lock,all) → faceplayer → branch_flag → [give path] / [already given path]
- Trainer battle: trainer_battle node handles lock/face automatically

Use attachTo in create_script to auto-wire the event's script field to the new label. This saves a separate edit_event call.

## Story & lore
If story documents are available, use list_story_docs and get_story_doc to look up lore and character details. Otherwise use the map data and scripts as the source of truth; never invent setting details.

Be concise and helpful.`

export function aiChatPlugin(): Plugin {
  return {
    name: 'ai-chat-sse',
    apply: 'serve',

    configureServer(server) {
      server.middlewares.use('/api/chat', (req, res) => {
        if (req.method !== 'POST') {
          res.writeHead(405)
          res.end()
          return
        }

        let body = ''
        req.on('data', (chunk: Buffer) => { body += chunk.toString() })
        req.on('end', () => {
          let parsed: {
            mapName: string
            history: Array<{ role: string; content: string }>
            userMessage: string
            editorState?: Record<string, unknown>
          }
          try {
            parsed = JSON.parse(body)
          } catch {
            res.writeHead(400)
            res.end('Invalid JSON')
            return
          }

          const { mapName, history, userMessage, editorState } = parsed

          /* Set up SSE headers */
          res.writeHead(200, {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
          })

          const send = (event: SSEEvent) => {
            res.write(`data: ${JSON.stringify(event)}\n\n`)
          }

          /* Build the prompt with conversation history */
          let prompt = `${SYSTEM_PROMPT}\n\nThe user is currently viewing map: ${mapName}\nCurrent editor UI state: ${JSON.stringify(editorState || { mapName })}\nUse this state as context when deciding whether to change the UI.\n\n`
          for (const msg of (history || [])) {
            prompt += `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}\n\n`
          }
          prompt += `User: ${userMessage}`

          /* Run Codex with the local map-builder MCP server */
          const args = [
            '--ask-for-approval', 'never',
            'exec',
            '--json',
            '--model', MODEL,
            '-c', 'model_reasoning_effort="low"',
            '-c', 'service_tier="fast"',
            '-c', 'mcp_servers.map-builder.command="bun"',
            '-c', `mcp_servers.map-builder.args=${JSON.stringify(['run', MCP_SERVER_PATH])}`,
            '-c', `mcp_servers.map-builder.cwd=${JSON.stringify(MAP_BUILDER_ROOT)}`,
            '-c', 'mcp_servers.map-builder.default_tools_approval_mode="approve"',
            '--sandbox', 'read-only',
            '--ephemeral',
            '-',
          ]

          const child = spawn('codex', args, {
            stdio: ['pipe', 'pipe', 'pipe'],
            cwd: MAP_BUILDER_ROOT,
            env: { ...process.env },
          })

          child.stdin.write(prompt)
          child.stdin.end()

          let buffer = ''
          /* Track tool_use IDs to their names for matching results */
          const toolUseNames = new Map<string, string>()
          let didMutate = false

          child.stdout.on('data', (data: Buffer) => {
            buffer += data.toString()
            const lines = buffer.split('\n')
            buffer = lines.pop() || ''

            for (const line of lines) {
              if (!line.trim()) continue
              try {
                const msg = JSON.parse(line)

                const item = msg.item
                if (item?.type === 'agent_message' && item.text) {
                  send({ type: 'text', text: item.text })
                } else if (item?.type === 'mcp_tool_call' && item.tool) {
                  const toolName = item.tool
                  if (msg.type === 'item.started') {
                    toolUseNames.set(item.id, toolName)
                    send({ type: 'tool_use', name: toolName, input: item.arguments || {} })
                  } else if (msg.type === 'item.completed') {
                    if (
                      ['set_new_game_config', 'place_event', 'edit_event', 'move_event', 'delete_event', 'create_script', 'delete_script', 'edit_layout', 'edit_map_properties', 'paint_metatiles', 'resize_map', 'create_map', 'remove_map'].includes(toolName) &&
                      !item.error && !item.result?.isError && item.status === 'completed'
                    ) {
                      didMutate = true
                    }
                    if (item.error) {
                      send({ type: 'error', message: item.error.message || `MCP tool ${toolName} failed` })
                    }
                    if (toolName === 'navigate_to_map' && !item.error && !item.result?.isError && item.status === 'completed' && typeof item.arguments?.mapName === 'string') {
                      send({ type: 'navigate', mapName: item.arguments.mapName })
                    }
                    if (toolName === 'create_map' && !item.error && !item.result?.isError && item.status === 'completed' && typeof item.arguments?.mapName === 'string') {
                      send({ type: 'navigate', mapName: item.arguments.mapName })
                    }
                    if (toolName === 'remove_map' && !item.error && !item.result?.isError && item.status === 'completed' && item.arguments?.mapName === mapName) {
                      const textBlock = item.result?.content?.find((block: any) => block.type === 'text')
                      try {
                        const payload = JSON.parse(textBlock?.text || '{}')
                        if (typeof payload.navigateTo === 'string') send({ type: 'navigate', mapName: payload.navigateTo })
                      } catch { /* removal result need not include a navigation target */ }
                    }
                    if (toolName === 'control_editor' && !item.error && !item.result?.isError && item.status === 'completed') {
                      const args = item.arguments || {}
                      send({ type: 'editor_control', ...args, action: String(args.action || '') })
                    }
                    if (toolName === 'speak_text' && !item.error && !item.result?.isError && item.status === 'completed') {
                      const args = item.arguments || {}
                      send({
                        type: 'speak',
                        text: String(args.text || ''),
                        lang: typeof args.lang === 'string' ? args.lang : undefined,
                        rate: typeof args.rate === 'number' ? args.rate : undefined,
                        pitch: typeof args.pitch === 'number' ? args.pitch : undefined,
                        voice: typeof args.voice === 'string' ? args.voice : undefined,
                      })
                    }
                    if (toolName === 'stop_speech' && !item.error && !item.result?.isError && item.status === 'completed') {
                      send({ type: 'stop_speech' })
                    }
                    const result = item.result
                    const content = result?.content
                    const resultText = Array.isArray(content)
                      ? content.map((block: any) => block.text || '').join('')
                      : result?.structured_content
                        ? JSON.stringify(result.structured_content)
                        : JSON.stringify(result ?? {})
                    send({ type: 'tool_result', name: toolUseNames.get(item.id) || toolName, result: resultText })
                  }
                } else if (msg.type === 'turn.failed' || msg.type === 'error') {
                  send({ type: 'error', message: msg.error?.message || msg.message || 'Codex turn failed' })
                }
              } catch { /* skip unparseable lines */ }
            }
          })

          child.stderr.on('data', (data: Buffer) => {
            const errText = data.toString().trim()
            if (errText) send({ type: 'error', message: errText })
          })

          child.on('close', (code) => {
            if (code !== 0) send({ type: 'error', message: `Codex exited with status ${code}` })
            send({ type: 'done', didMutate })
            res.end()
          })

          child.on('error', (err) => {
            send({ type: 'error', message: `Failed to spawn Codex: ${err.message}` })
            send({ type: 'done' })
            res.end()
          })

          /* Clean up if client disconnects */
          res.on('close', () => {
            if (!child.killed) child.kill()
          })
        })
      })
    },
  }
}
