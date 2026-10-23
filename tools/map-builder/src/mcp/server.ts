#!/usr/bin/env bun
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod/v3'
import {
  findLayoutForMap,
  parseMapBin,
  loadMapJson,
  saveMapJson,
  getMapNames,
  getProjectRoot,
  tilesetLabelToDir,
  loadLayoutsJson,
  saveLayoutsJson,
  invalidateGridCache,
  mapIdToName,
  clearMapDataCaches,
} from '#/server/map-data'
import { buildObjectData, buildMetatileInfo } from '#/server/metadata'
import { loadTilesetData, clearTilesetCache } from '#/server/tileset'
import { generateScript } from '#/lib/script-builder/codegen'
import { NODE_SCHEMAS } from '#/lib/script-builder/node-registry'
import { autoLayout } from '#/lib/script-builder/auto-layout'
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { getEditorState, sendEditorCommand } from './editor-client'
import { constantFiles, listGameConstants, newGameConfigSchema, readNewGameConfig, writeNewGameConfig } from '#/server/new-game-config'

const server = new McpServer({
  name: 'map-builder',
  version: '1.0.0',
}, {
  instructions: 'Control the Pokemon map editor directly. Use get_editor_state to inspect connected browsers and their current map, selection, zoom and build state. Use navigate_to_map/control_editor for live UI actions; these wait for browser acknowledgement. If multiple editors are open, pass clientId. File tools also work with the browser closed. Inspect map and tileset data before editing. Build/run through control_editor. Custom new-game changes require rebuilding and selecting NEW GAME.',
})

server.tool(
  'get_editor_state',
  'Read connected editor browsers and their current map, UI, selection, zoom, script editor, and latest build result. Use clientId to target controls if multiple browsers are connected.',
  async () => {
    try {
      return { content: [{ type: 'text' as const, text: JSON.stringify(await getEditorState(), null, 2) }] }
    } catch (error) {
      return { content: [{ type: 'text' as const, text: String(error) }], isError: true }
    }
  },
)

async function navigateAfterFileChange(mapName: string, clientId?: string): Promise<string> {
  try {
    await sendEditorCommand({ type: 'navigate', mapName }, clientId)
    return ` Editor opened ${mapName}.`
  } catch (error) {
    return ` Files saved; editor navigation was not applied: ${String(error)}`
  }
}

server.tool(
  'get_new_game_config',
  'Inspect the new-game spawn/intro configuration and the scripts that govern the standard opening. Custom starts bypass the truck animation; map scripts still run. Existing saves are unaffected.',
  async () => ({ content: [{ type: 'text' as const, text: JSON.stringify({
    config: readNewGameConfig(getProjectRoot()),
    startup: ['src/new_game.c: NewGameInitData', 'src/overworld.c: CB2_NewGame'],
    introMaps: ['InsideOfTruck', 'LittlerootTown', 'LittlerootTown_BrendansHouse_1F', 'LittlerootTown_MaysHouse_1F'],
    notes: 'Use get_scripts to inspect intro state checks, list_game_constants for symbols, and set_new_game_config to set spawn and initial story state. Use create_script for custom map events. Build with control_editor(build_rom), then start a NEW GAME; continuing a save keeps its old state.',
  }, null, 2) }] }),
)

server.tool(
  'list_game_constants',
  'Find valid initial flags, variables, respawn locations, or object sprite symbols. Filter by a substring, e.g. LITTLEROOT or BOX. OBJ_EVENT_GFX_MOVING_BOX is existing cardboard-box artwork usable with place_event.',
  {
    kind: z.enum(['flags', 'variables', 'respawns', 'objectGraphics']),
    query: z.string().default(''),
  },
  async ({ kind, query }) => ({ content: [{ type: 'text' as const, text: JSON.stringify({
    source: `include/constants/${constantFiles[kind]}`,
    constants: listGameConstants(getProjectRoot(), kind, query),
  }, null, 2) }] }),
)

server.tool(
  'set_new_game_config',
  `Replace the new-game configuration. mode=default removes startup hooks and restores the original truck opening. mode=custom installs engine hooks, sets map, tile coordinates, facing and respawn and BYPASSES the truck animation. The project remains vanilla until a custom opening is explicitly requested. Initial flags/variables apply after the normal game reset, before map scripts run. Inspect get_scripts for relevant intro state first; this does not automatically skip every story event. Only persistent variables are allowed. No existing save changes. Rebuild the ROM and start a NEW GAME to test.`,
  { config: newGameConfigSchema },
  async ({ config }) => {
    try {
      const saved = writeNewGameConfig(getProjectRoot(), config)
      return { content: [{ type: 'text' as const, text: `Saved new-game configuration:\n${JSON.stringify(saved, null, 2)}\nRebuild with control_editor(action="build_rom"), then start a NEW GAME.` }] }
    } catch (error) {
      return { content: [{ type: 'text' as const, text: `Configuration unchanged: ${error instanceof Error ? error.message : String(error)}` }], isError: true }
    }
  },
)

/* ------------------------------------------------------------------ */
/*  list_maps                                                         */
/* ------------------------------------------------------------------ */
server.tool(
  'list_maps',
  'List all available map names in the project',
  async () => {
    const names = getMapNames()
    return { content: [{ type: 'text' as const, text: names.join('\n') }] }
  },
)

server.tool(
  'list_map_groups',
  'List valid map groups and the maps currently assigned to each group. Use the group name when creating a map.',
  async () => {
    const groupsPath = join(getProjectRoot(), 'data', 'maps', 'map_groups.json')
    const groupsData = JSON.parse(readFileSync(groupsPath, 'utf-8')) as Record<string, unknown>
    const groupOrder = Array.isArray(groupsData.group_order) ? groupsData.group_order as string[] : []
    const groups = groupOrder.map((name) => ({
      name,
      maps: Array.isArray(groupsData[name]) ? groupsData[name] : [],
    }))
    return { content: [{ type: 'text' as const, text: JSON.stringify(groups, null, 2) }] }
  },
)

/* ------------------------------------------------------------------ */
/*  navigate_to_map                                                   */
/* ------------------------------------------------------------------ */
server.tool(
  'navigate_to_map',
  'Navigate the map editor to a map. Use list_maps to find the exact map folder name. Call this whenever the user asks to go to, open, or switch to a location.',
  {
    mapName: z.string().describe('Exact map folder name from list_maps, e.g. "LittlerootTown_BrendansHouse_1F"'),
    clientId: z.string().optional().describe('Editor connection from get_editor_state; required if multiple editors are open'),
  },
  async ({ mapName, clientId }) => {
    if (!getMapNames().includes(mapName)) {
      return {
        content: [{ type: 'text' as const, text: `Map not found: ${mapName}. Use list_maps to find an available map name.` }],
        isError: true,
      }
    }
    const result = await sendEditorCommand({ type: 'navigate', mapName }, clientId)
    return { content: [{ type: 'text' as const, text: JSON.stringify(result) }] }
  },
)

/* ------------------------------------------------------------------ */
/*  create_map / remove_map                                           */
/* ------------------------------------------------------------------ */
server.tool(
  'create_map',
  'Create a new blank map, layout, binary tile grid, scripts files, and map-group entry. The editor opens the new map after creation.',
  {
    mapName: z.string().regex(/^[A-Za-z][A-Za-z0-9_]*$/).describe('Unique map folder name, e.g. "ForestClearing"'),
    width: z.number().int().min(1).max(200).describe('Map width in metatiles'),
    height: z.number().int().min(1).max(200).describe('Map height in metatiles'),
    group: z.string().default('gMapGroup_SpecialArea').describe('Existing map group from data/maps/map_groups.json'),
    templateMap: z.string().default('Route101').describe('Existing map whose music and general map properties to copy'),
    primaryTileset: z.string().default('gTileset_General').describe('Primary tileset label'),
    secondaryTileset: z.string().default('gTileset_Petalburg').describe('Secondary tileset label'),
    fillMetatileId: z.number().int().min(0).max(1023).default(0).describe('Initial metatile ID for every cell'),
    clientId: z.string().optional().describe('Editor to open the new map in; use get_editor_state if multiple editors are connected'),
  },
  async ({ mapName, width, height, group, templateMap, primaryTileset, secondaryTileset, fillMetatileId, clientId }) => {
    const root = getProjectRoot()
    const mapsDir = join(root, 'data', 'maps')
    const mapDir = join(mapsDir, mapName)
    const groupsPath = join(mapsDir, 'map_groups.json')
    const groupsData = JSON.parse(readFileSync(groupsPath, 'utf-8')) as Record<string, any>
    const names = getMapNames()
    const layoutsData = loadLayoutsJson()
    const mapSlug = mapName.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toUpperCase()
    const mapId = `MAP_${mapSlug}`
    const layoutId = `LAYOUT_${mapSlug}`
    const layoutDir = join(root, 'data', 'layouts', mapName)

    if (names.includes(mapName) || existsSync(mapDir)) {
      return { content: [{ type: 'text' as const, text: `Map already exists: ${mapName}` }], isError: true }
    }
    if (!names.includes(templateMap)) {
      return { content: [{ type: 'text' as const, text: `Template map not found: ${templateMap}. Use list_maps to choose an existing map.` }], isError: true }
    }
    if (names.some((existingName) => loadMapJson(existingName).id === mapId)) {
      return { content: [{ type: 'text' as const, text: `Map ID already exists: ${mapId}. Choose a distinct map name.` }], isError: true }
    }
    if (!groupsData.group_order?.includes(group) || !Array.isArray(groupsData[group])) {
      return { content: [{ type: 'text' as const, text: `Unknown map group: ${group}.` }], isError: true }
    }
    if (groupsData[group].length >= 255) {
      return { content: [{ type: 'text' as const, text: `Map group ${group} is full.` }], isError: true }
    }
    if (layoutsData.layouts.some((layout) => layout.id === layoutId) || existsSync(layoutDir)) {
      return { content: [{ type: 'text' as const, text: `Layout already exists: ${layoutId}` }], isError: true }
    }
    if (!tilesetLabelToDir(primaryTileset) || !tilesetLabelToDir(secondaryTileset)) {
      return { content: [{ type: 'text' as const, text: 'Unknown tileset label. Use list_tilesets to choose valid labels.' }], isError: true }
    }
    const tilesetData = loadTilesetData(primaryTileset, secondaryTileset)
    if (fillMetatileId >= tilesetData.primaryMetatiles.length + tilesetData.secondaryMetatiles.length) {
      return { content: [{ type: 'text' as const, text: `Metatile ${fillMetatileId} is not present in the selected tilesets.` }], isError: true }
    }

    const template = loadMapJson(templateMap)
    const { layout: templateLayout } = findLayoutForMap(templateMap)
    const borderPath = templateLayout.border_filepath.startsWith('/')
      ? templateLayout.border_filepath
      : join(root, templateLayout.border_filepath)
    const canReuseBorder = primaryTileset === templateLayout.primary_tileset && secondaryTileset === templateLayout.secondary_tileset
    const border = canReuseBorder && existsSync(borderPath) ? readFileSync(borderPath) : Buffer.alloc(8)
    const blockdata = Buffer.alloc(width * height * 2)
    for (let offset = 0; offset < blockdata.length; offset += 2) blockdata.writeUInt16LE(fillMetatileId, offset)

    const layoutName = `${mapName}_Layout`
    const newLayout = {
      id: layoutId,
      name: layoutName,
      width,
      height,
      primary_tileset: primaryTileset,
      secondary_tileset: secondaryTileset,
      border_filepath: `data/layouts/${mapName}/border.bin`,
      blockdata_filepath: `data/layouts/${mapName}/map.bin`,
    }
    const mapData = {
      ...template,
      id: mapId,
      name: mapName,
      layout: layoutId,
      connections: [],
      object_events: [],
      warp_events: [],
      coord_events: [],
      bg_events: [],
    }

    mkdirSync(mapDir, { recursive: true })
    mkdirSync(layoutDir, { recursive: true })
    writeFileSync(join(layoutDir, 'border.bin'), border)
    writeFileSync(join(layoutDir, 'map.bin'), blockdata)
    writeFileSync(join(mapDir, 'map.json'), JSON.stringify(mapData, null, 2) + '\n')
    writeFileSync(join(mapDir, 'scripts.inc'), '')
    writeFileSync(join(mapDir, 'scripts.graph.json'), JSON.stringify({ nodes: [], edges: [] }, null, 2) + '\n')
    layoutsData.layouts.push(newLayout)
    saveLayoutsJson(layoutsData)
    groupsData[group].push(mapName)
    writeFileSync(groupsPath, JSON.stringify(groupsData, null, 2) + '\n')
    clearMapDataCaches()

    return {
      content: [{ type: 'text' as const, text: `Created ${mapName} (${width}×${height}) in ${group}. Map ID: ${mapId}; layout: ${layoutId}.` + await navigateAfterFileChange(mapName, clientId) }],
    }
  },
)

server.tool(
  'remove_map',
  'Remove a map from map_groups.json and delete its map folder. Deletes its layout files only if no other maps use that layout; removes warp and connection references from other maps.',
  { mapName: z.string().regex(/^[A-Za-z][A-Za-z0-9_]*$/).describe('Exact map folder name to remove') },
  async ({ mapName }) => {
    const root = getProjectRoot()
    const mapsDir = join(root, 'data', 'maps')
    const groupsPath = join(mapsDir, 'map_groups.json')
    const groupsData = JSON.parse(readFileSync(groupsPath, 'utf-8')) as Record<string, any>
    const mapNames = getMapNames()
    if (!mapNames.includes(mapName)) {
      return { content: [{ type: 'text' as const, text: `Map not found: ${mapName}.` }], isError: true }
    }
    if (mapNames.length <= 1) {
      return { content: [{ type: 'text' as const, text: 'Cannot remove the last map in the project.' }], isError: true }
    }
    const containingGroup = (groupsData.group_order as string[]).find((group) => groupsData[group].includes(mapName))
    if (containingGroup && groupsData[containingGroup].length <= 1) {
      return { content: [{ type: 'text' as const, text: `Cannot remove the last map in ${containingGroup}.` }], isError: true }
    }
    const mapData = loadMapJson(mapName)
    const mapId = mapData.id
    const { layout } = findLayoutForMap(mapName)

    for (const group of groupsData.group_order as string[]) {
      groupsData[group] = groupsData[group].filter((name: string) => name !== mapName)
    }
    if (Array.isArray(groupsData.connections_include_order)) {
      groupsData.connections_include_order = groupsData.connections_include_order.filter((name: string) => name !== mapName)
    }
    writeFileSync(groupsPath, JSON.stringify(groupsData, null, 2) + '\n')

    const changedReferences: string[] = []
    for (const otherName of mapNames) {
      if (otherName === mapName) continue
      const other = loadMapJson(otherName)
      let changed = false
      const beforeConnections = other.connections.length
      other.connections = other.connections.filter((connection: any) => connection.map !== mapId)
      if (other.connections.length !== beforeConnections) changed = true
      for (const warp of other.warp_events || []) {
        if (warp.dest_map === mapId) {
          warp.dest_map = 'MAP_NONE'
          warp.dest_warp_id = '0'
          changed = true
        }
      }
      for (const event of other.object_events || []) {
        if (event.target_map === mapId) {
          event.target_map = 'MAP_NONE'
          changed = true
        }
      }
      if (changed) {
        saveMapJson(otherName, other)
        changedReferences.push(otherName)
      }
    }

    rmSync(join(mapsDir, mapName), { recursive: true, force: true })
    const layoutsData = loadLayoutsJson()
    const layoutStillUsed = mapNames.some((otherName) => otherName !== mapName && loadMapJson(otherName).layout === layout.id)
    if (!layoutStillUsed) {
      layoutsData.layouts = layoutsData.layouts.filter((entry) => entry.id !== layout.id)
      saveLayoutsJson(layoutsData)
      const layoutDir = join(root, 'data', 'layouts', layout.name.replace(/_Layout$/, ''))
      rmSync(layoutDir, { recursive: true, force: true })
    }

    clearMapDataCaches()
    const navigateTo = getMapNames()[0]
    let editorNavigation = ''
    try {
      const { clients } = await getEditorState()
      for (const client of clients) {
        if (client.state.mapName === mapName) editorNavigation += await navigateAfterFileChange(navigateTo, client.clientId)
      }
    } catch { /* File editing also works with the editor closed. */ }
    return {
      content: [{ type: 'text' as const, text: JSON.stringify({ removed: mapName, layoutRemoved: !layoutStillUsed, changedReferences, navigateTo, editorNavigation }) }],
    }
  },
)

/* ------------------------------------------------------------------ */
/*  control_editor                                                    */
/* ------------------------------------------------------------------ */
server.tool(
  'control_editor',
  `Control the live editor UI: tools, panels, overlays, zoom, selection, camera, scripts, resize mode, theme, and ROM build/run/stop.
Use one action per call. Map-specific actions accept mapName and automatically open that map. center_on uses integer metatile coordinates; pan_canvas uses camera pixel offsets.`,
  {
    clientId: z.string().optional().describe('Editor connection from get_editor_state; required if multiple editors are open'),
    action: z.enum([
      'set_tool', 'set_panel', 'set_left_panel', 'set_overlay', 'set_zoom',
      'set_tilemap_filter', 'select_event', 'select_cells', 'select_metatile',
      'set_resize_mode', 'set_theme', 'open_script_editor', 'close_script_editor',
      'center_on', 'pan_canvas', 'set_tilemap_zoom', 'set_panel_width', 'clear_selection',
      'build_rom', 'run_game', 'stop_game',
    ]),
    mapName: z.string().optional().describe('Map to open before a map-specific control action'),
    tool: z.enum(['select', 'object', 'pan', 'paint']).optional().describe('Active map-canvas tool for set_tool'),
    panel: z.enum(['tilemap', 'build', 'properties', 'ai', 'script-properties', 'maps', 'entities', 'script-nodes', 'none']).optional().describe('Panel for set_panel or set_left_panel; none closes the right panel'),
    open: z.boolean().optional().describe('Whether a left panel should be open'),
    side: z.enum(['left', 'right']).optional().describe('Panel side for set_panel_width'),
    panelWidth: z.number().int().optional().describe('Panel width in pixels for set_panel_width (left: 140–500, right: 200–700)'),
    overlay: z.enum(['grid', 'collision', 'ids', 'category', 'provenance', 'sprites', 'events']).optional().describe('Map overlay for set_overlay'),
    visible: z.boolean().optional().describe('Whether the selected overlay is visible'),
    zoom: z.number().min(1).max(4).optional().describe('Canvas zoom level for set_zoom'),
    tilemapZoom: z.number().int().min(2).max(4).optional().describe('Tileset palette zoom for set_tilemap_zoom (2x, 3x, or 4x)'),
    filter: z.enum(['all', 'primary', 'secondary', 'used']).optional().describe('Tileset palette filter'),
    eventArray: z.enum(['object_events', 'warp_events', 'coord_events', 'bg_events']).optional().describe('Event array for select_event'),
    eventIndex: z.number().int().min(0).optional().describe('Index within eventArray'),
    x1: z.number().int().optional().describe('Selection left edge, in metatiles'),
    y1: z.number().int().optional().describe('Selection top edge, in metatiles'),
    x2: z.number().int().optional().describe('Selection right edge, in metatiles'),
    y2: z.number().int().optional().describe('Selection bottom edge, in metatiles'),
    metatileId: z.number().int().min(0).max(1023).optional().describe('Metatile to select in the tileset palette'),
    enabled: z.boolean().optional().describe('Whether resize mode should be enabled'),
    theme: z.enum(['dark', 'light']).optional().describe('Editor theme'),
    label: z.string().optional().describe('Script label to open in the node editor'),
    x: z.number().optional().describe('Tile coordinate for center_on, pixel offset for pan_canvas'),
    y: z.number().optional().describe('Tile coordinate for center_on, pixel offset for pan_canvas'),
  },
  async (args) => {
    const required: Record<string, string[]> = {
      set_tool: ['tool'], set_panel: ['panel'], set_left_panel: ['panel', 'open'],
      set_overlay: ['overlay', 'visible'], set_zoom: ['zoom'], set_tilemap_filter: ['filter'],
      select_event: ['mapName', 'eventArray', 'eventIndex'], select_cells: ['mapName', 'x1', 'y1', 'x2', 'y2'],
      select_metatile: ['mapName', 'metatileId'], set_resize_mode: ['enabled'], set_theme: ['theme'],
      open_script_editor: ['mapName', 'label'], center_on: ['mapName', 'x', 'y'], pan_canvas: ['mapName', 'x', 'y'],
      set_tilemap_zoom: ['tilemapZoom'], set_panel_width: ['side', 'panelWidth'],
    }
    const missing = (required[args.action] || []).filter((key) => (args as any)[key] === undefined)
    if (missing.length) {
      return { content: [{ type: 'text' as const, text: `Missing required fields for ${args.action}: ${missing.join(', ')}` }], isError: true }
    }
    if (args.mapName && !getMapNames().includes(args.mapName)) {
      return { content: [{ type: 'text' as const, text: `Map not found: ${args.mapName}` }], isError: true }
    }
    if (args.action === 'set_panel' && (args.panel === 'maps' || args.panel === 'entities' || args.panel === 'script-nodes')) {
      return { content: [{ type: 'text' as const, text: 'Use set_left_panel to open or close maps, entities, and script-nodes panels.' }], isError: true }
    }
    if (args.action === 'set_left_panel' && !['maps', 'entities', 'script-nodes'].includes(args.panel || '')) {
      return { content: [{ type: 'text' as const, text: 'set_left_panel accepts maps, entities, or script-nodes.' }], isError: true }
    }
    if (args.action === 'set_panel_width') {
      const minWidth = args.side === 'left' ? 140 : 200
      const maxWidth = args.side === 'left' ? 500 : 700
      if (args.panelWidth! < minWidth || args.panelWidth! > maxWidth) {
        return { content: [{ type: 'text' as const, text: `Panel width must be between ${minWidth} and ${maxWidth} pixels for the ${args.side} side.` }], isError: true }
      }
    }
    if (args.action === 'set_tilemap_zoom' && (args.tilemapZoom! < 2 || args.tilemapZoom! > 4)) {
      return { content: [{ type: 'text' as const, text: 'Tileset palette zoom must be 2, 3, or 4.' }], isError: true }
    }
    if (args.mapName && ['center_on', 'select_cells', 'select_event'].includes(args.action)) {
      const { layout, mapData } = findLayoutForMap(args.mapName)
      if (args.action === 'center_on' && (args.x! < 0 || args.x! >= layout.width || args.y! < 0 || args.y! >= layout.height)) {
        return { content: [{ type: 'text' as const, text: `Coordinates are outside ${args.mapName} (${layout.width}×${layout.height}).` }], isError: true }
      }
      if (args.action === 'center_on' && (!Number.isInteger(args.x) || !Number.isInteger(args.y))) {
        return { content: [{ type: 'text' as const, text: 'center_on requires integer metatile coordinates.' }], isError: true }
      }
      if (args.action === 'select_cells' && (args.x1! < 0 || args.y1! < 0 || args.x2! >= layout.width || args.y2! >= layout.height || args.x1! > args.x2! || args.y1! > args.y2!)) {
        return { content: [{ type: 'text' as const, text: `Selection is outside ${args.mapName} (${layout.width}×${layout.height}) or has reversed bounds.` }], isError: true }
      }
      if (args.action === 'select_event') {
        const events = (mapData as any)[args.eventArray!]
        if (!Array.isArray(events) || args.eventIndex! >= events.length) {
          return { content: [{ type: 'text' as const, text: `${args.eventArray}[${args.eventIndex}] does not exist on ${args.mapName}.` }], isError: true }
        }
      }
    }
    const result = await sendEditorCommand({ type: 'editor_control', ...args }, args.clientId)
    return { content: [{ type: 'text' as const, text: JSON.stringify(result) }] }
  },
)

server.tool(
  'speak_text',
  'Speak text aloud in the editor browser using SpeechSynthesis. An optional voice name/URI can choose a browser voice.',
  {
    clientId: z.string().optional(),
    text: z.string().min(1).max(2000),
    lang: z.string().optional().describe('BCP-47 language tag, e.g. en-GB'),
    rate: z.number().min(0.5).max(2).optional(),
    pitch: z.number().min(0).max(2).optional(),
    voice: z.string().optional().describe('Browser speech voice name or URI'),
  },
  async args => ({ content: [{ type: 'text' as const, text: JSON.stringify(await sendEditorCommand({ type: 'speak', ...args }, args.clientId)) }] }),
)

server.tool(
  'stop_speech',
  'Stop any speech currently playing in the editor browser.',
  { clientId: z.string().optional() },
  async ({ clientId }) => ({ content: [{ type: 'text' as const, text: JSON.stringify(await sendEditorCommand({ type: 'stop_speech' }, clientId)) }] }),
)

/* ------------------------------------------------------------------ */
/*  get_map_info                                                      */
/* ------------------------------------------------------------------ */
server.tool(
  'get_map_info',
  'Get map dimensions, properties, collision grid, and all events/objects',
  { mapName: z.string().describe('Map folder name, e.g. "Route101"') },
  async ({ mapName }) => {
    const { layout, mapData } = findLayoutForMap(mapName)
    const w = layout.width
    const h = layout.height
    const grid = parseMapBin(layout.blockdata_filepath, w, h)
    const objects = buildObjectData(mapData)

    const collisionRows: string[] = []
    for (let y = 0; y < h; y++) {
      let row = ''
      for (let x = 0; x < w; x++) {
        const [, collision] = grid[y][x]
        row += collision ? 'X' : '.'
      }
      collisionRows.push(row)
    }

    const skip = new Set(['object_events', 'warp_events', 'coord_events', 'bg_events', 'connections'])
    const props = Object.fromEntries(
      Object.entries(mapData).filter(([k]) => !skip.has(k)),
    )

    const eventSummary = objects.map((o) => ({
      eventArray: o.eventArray,
      eventIndex: o.eventIndex,
      kind: o.kind,
      x: o.x,
      y: o.y,
      gfx: o.gfx,
      label: o.label || null,
      raw: o.rawData,
    }))

    const result = {
      mapName,
      width: w,
      height: h,
      primaryTileset: layout.primary_tileset,
      secondaryTileset: layout.secondary_tileset,
      properties: props,
      events: eventSummary,
      collisionGrid: collisionRows,
    }

    return { content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }] }
  },
)

server.tool(
  'list_events',
  'List map events with stable array/index selectors, coordinates, kind, label, graphics, and script. Use this before selecting or editing a specific event.',
  {
    mapName: z.string(),
    eventArray: z.enum(['object_events', 'warp_events', 'coord_events', 'bg_events']).optional(),
  },
  async ({ mapName, eventArray }) => {
    const mapData = loadMapJson(mapName)
    const arrays = eventArray ? [eventArray] : ['object_events', 'warp_events', 'coord_events', 'bg_events']
    const events = arrays.flatMap((arrayName) => ((mapData as any)[arrayName] || []).map((event: any, eventIndex: number) => ({
      eventArray: arrayName,
      eventIndex,
      kind: arrayName === 'object_events' ? event.trainer_type !== 'TRAINER_TYPE_NONE' ? 'trainer' : event.graphics_id === 'OBJ_EVENT_GFX_ITEM_BALL' ? 'item' : 'npc' : arrayName,
      x: event.x,
      y: event.y,
      label: event.local_id || null,
      graphics: event.graphics_id || null,
      script: event.script || null,
      raw: event,
    })))
    return { content: [{ type: 'text' as const, text: JSON.stringify({ mapName, events }, null, 2) }] }
  },
)

/* ------------------------------------------------------------------ */
/*  list_tilesets                                                     */
/* ------------------------------------------------------------------ */
server.tool(
  'list_tilesets',
  'List all available tilesets with their C label, directory, and whether they are primary or secondary',
  async () => {
    const root = getProjectRoot()
    const headersPath = join(root, 'src', 'data', 'tilesets', 'headers.h')
    const content = readFileSync(headersPath, 'utf-8')

    const tilesets: Array<{ label: string; dir: string | null; type: string }> = []
    let currentLabel: string | null = null
    let currentType: string | null = null

    for (const line of content.split('\n')) {
      const labelMatch = line.match(/^const struct Tileset (\w+)/)
      if (labelMatch) {
        currentLabel = labelMatch[1]
        currentType = null
      }
      const secMatch = line.match(/\.isSecondary\s*=\s*(\w+)/)
      if (secMatch && currentLabel) {
        currentType = secMatch[1] === 'TRUE' ? 'secondary' : 'primary'
      }
      /* End of struct → emit entry */
      if (line.match(/^\};/) && currentLabel) {
        tilesets.push({
          label: currentLabel,
          dir: tilesetLabelToDir(currentLabel),
          type: currentType || 'unknown',
        })
        currentLabel = null
      }
    }

    return { content: [{ type: 'text' as const, text: JSON.stringify(tilesets, null, 2) }] }
  },
)

/* ------------------------------------------------------------------ */
/*  get_tileset_info                                                  */
/* ------------------------------------------------------------------ */
server.tool(
  'get_tileset_info',
  `Get all metatiles available for a map's tilesets, grouped by behavior category.
Each metatile shows its ID, category (grass, water, ledge, door, sand, ice, cave, normal, unknown),
whether it is empty (visually blank — all subtiles reference tile 0), and how many times it's used on the current map.
IMPORTANT: When painting, only use metatile IDs where empty=false. Empty metatiles render as white blocks.`,
  { mapName: z.string().describe('Map folder name, e.g. "Route101"') },
  async ({ mapName }) => {
    const { layout } = findLayoutForMap(mapName)
    const w = layout.width
    const h = layout.height
    const grid = parseMapBin(layout.blockdata_filepath, w, h)
    const ts = loadTilesetData(layout.primary_tileset, layout.secondary_tileset)
    const metatiles = buildMetatileInfo(grid, ts)

    /* Detect empty metatiles (all subtiles reference tile 0) */
    function isEmptyMetatile(subtiles: import('#/server/tileset').Subtile[]): boolean {
      return subtiles.every((s) => s.tileId === 0 && s.paletteNum === 0)
    }

    /* Tag each metatile with empty flag and tileset source */
    const priCount = ts.primaryMetatiles.length
    const tagged = metatiles.map((mt) => {
      const isPrimary = mt.id < 512
      const subtiles = isPrimary
        ? ts.primaryMetatiles[mt.id]
        : ts.secondaryMetatiles[mt.id - 512]
      return {
        id: mt.id,
        category: mt.category,
        source: isPrimary ? 'primary' : 'secondary',
        empty: subtiles ? isEmptyMetatile(subtiles) : true,
        used: mt.count,
      }
    })

    /* Group by category for compact output */
    const byCategory: Record<string, Array<{ id: number; source: string; used: number }>> = {}
    let emptyCount = 0
    for (const mt of tagged) {
      if (mt.empty) { emptyCount++; continue }
      if (!byCategory[mt.category]) byCategory[mt.category] = []
      byCategory[mt.category].push({ id: mt.id, source: mt.source, used: mt.used })
    }

    const result = {
      mapName,
      primaryTileset: layout.primary_tileset,
      secondaryTileset: layout.secondary_tileset,
      primaryMetatileCount: priCount,
      secondaryMetatileCount: ts.secondaryMetatiles.length,
      emptyMetatileCount: emptyCount,
      metatilesByCategory: byCategory,
    }

    return { content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }] }
  },
)

/* ------------------------------------------------------------------ */
/*  edit_layout                                                       */
/* ------------------------------------------------------------------ */
server.tool(
  'edit_layout',
  'Edit layout properties for a map, including tileset assignments. Use list_tilesets to find valid tileset labels.',
  {
    mapName: z.string().describe('Map folder name, e.g. "OldaleTown"'),
    properties: z.record(z.unknown()).describe('Properties to set on the layout (e.g. primary_tileset, secondary_tileset)'),
  },
  async ({ mapName, properties }) => {
    const { layout } = findLayoutForMap(mapName)
    const allowedProperties = new Set(['primary_tileset', 'secondary_tileset'])
    const unsupported = Object.keys(properties).filter((key) => !allowedProperties.has(key))
    if (unsupported.length) {
      return { content: [{ type: 'text' as const, text: `Unsupported layout field(s): ${unsupported.join(', ')}. Change dimensions with resize_map.` }], isError: true }
    }
    const layoutsData = loadLayoutsJson()
    const entry = layoutsData.layouts.find((l) => l.id === layout.id)
    if (!entry) {
      return { content: [{ type: 'text' as const, text: `Error: Layout ${layout.id} not found.` }], isError: true }
    }

    /* Validate tileset labels if being changed */
    for (const key of ['primary_tileset', 'secondary_tileset'] as const) {
      if (key in properties) {
        const label = String(properties[key])
        if (!tilesetLabelToDir(label)) {
          return { content: [{ type: 'text' as const, text: `Error: Tileset "${label}" not found. Use list_tilesets to see available tilesets.` }], isError: true }
        }
      }
    }

    const before: Record<string, unknown> = {}
    for (const k of Object.keys(properties)) {
      before[k] = (entry as any)[k]
    }
    Object.assign(entry, properties)
    saveLayoutsJson(layoutsData)

    const changes = Object.keys(properties)
      .map((k) => `  ${k}: ${JSON.stringify(before[k])} → ${JSON.stringify((entry as any)[k])}`)
      .join('\n')

    return {
      content: [{
        type: 'text' as const,
        text: `Updated layout ${layout.id}:\n${changes}`,
      }],
    }
  },
)

/* ------------------------------------------------------------------ */
/*  edit_map_properties                                               */
/* ------------------------------------------------------------------ */
server.tool(
  'edit_map_properties',
  'Edit map.json properties (music, weather, map_type, show_map_name, etc.). For tileset changes use edit_layout instead.',
  {
    mapName: z.string().describe('Map folder name'),
    properties: z.record(z.unknown()).describe('Properties to set on the map (merged with existing)'),
  },
  async ({ mapName, properties }) => {
    const mapData = loadMapJson(mapName)
    const protectedProperties = new Set([
      'id', 'name', 'layout', 'object_events', 'warp_events', 'coord_events', 'bg_events', 'connections',
    ])
    const unsupported = Object.keys(properties).filter((key) => protectedProperties.has(key))
    if (unsupported.length) {
      return { content: [{ type: 'text' as const, text: `Cannot edit structural map field(s): ${unsupported.join(', ')}. Use the event, connection, or layout tools for those changes.` }], isError: true }
    }

    const before: Record<string, unknown> = {}
    for (const k of Object.keys(properties)) {
      before[k] = (mapData as any)[k]
    }
    Object.assign(mapData, properties)
    saveMapJson(mapName, mapData)

    const changes = Object.keys(properties)
      .map((k) => `  ${k}: ${JSON.stringify(before[k])} → ${JSON.stringify((mapData as any)[k])}`)
      .join('\n')

    return {
      content: [{
        type: 'text' as const,
        text: `Updated ${mapName}/map.json:\n${changes}`,
      }],
    }
  },
)

/* ------------------------------------------------------------------ */
/*  paint_metatiles                                                   */
/* ------------------------------------------------------------------ */
server.tool(
  'paint_metatiles',
  `Paint metatiles on the map grid. Each tile specifies x, y, and metatileId; collision (0–3) and elevation (0–15) are optional.
Use get_tileset_info to see available metatile IDs and their categories.
Preserves collision and elevation values unless those fields are supplied. Coordinates must be inside the map and IDs must exist in its selected tilesets.
For bulk fills, provide all tiles in a single call.`,
  {
    mapName: z.string().describe('Map folder name'),
    tiles: z.array(z.object({
      x: z.number().int().min(0).describe('X coordinate (0-based)'),
      y: z.number().int().min(0).describe('Y coordinate (0-based)'),
      metatileId: z.number().int().min(0).max(1023).describe('Metatile ID to paint'),
      collision: z.number().int().min(0).max(3).optional().describe('Optional collision value'),
      elevation: z.number().int().min(0).max(15).optional().describe('Optional elevation value'),
    })).min(1).describe('Array of tiles to paint'),
  },
  async ({ mapName, tiles }) => {
    const { layout } = findLayoutForMap(mapName)
    const w = layout.width
    const h = layout.height

    const root = getProjectRoot()
    const binPath = layout.blockdata_filepath.startsWith('/')
      ? layout.blockdata_filepath
      : join(root, layout.blockdata_filepath)
    const buf = readFileSync(binPath)
    const tilesetData = loadTilesetData(layout.primary_tileset, layout.secondary_tileset)
    const metatileCount = tilesetData.primaryMetatiles.length + tilesetData.secondaryMetatiles.length

    for (const tile of tiles) {
      if (tile.x >= w || tile.y >= h) {
        return { content: [{ type: 'text' as const, text: `(${tile.x},${tile.y}) is outside ${mapName} (${w}×${h}); no tiles were changed.` }], isError: true }
      }
      if (tile.metatileId >= metatileCount) {
        return { content: [{ type: 'text' as const, text: `Metatile ${tile.metatileId} is not present in ${layout.primary_tileset} + ${layout.secondary_tileset}; no tiles were changed.` }], isError: true }
      }
    }

    for (const t of tiles) {
      const offset = (t.y * w + t.x) * 2
      const existing = buf.readUInt16LE(offset)
      const collision = t.collision ?? ((existing >> 10) & 0x3)
      const elevation = t.elevation ?? ((existing >> 12) & 0xf)
      const word = (t.metatileId & 0x3ff) | (collision << 10) | (elevation << 12)
      buf.writeUInt16LE(word, offset)
    }

    writeFileSync(binPath, buf)
    invalidateGridCache(layout.blockdata_filepath)

    return {
      content: [{
        type: 'text' as const,
        text: `Painted ${tiles.length} metatile(s) on ${mapName}.`,
      }],
    }
  },
)

/* ------------------------------------------------------------------ */
/*  resize_map                                                        */
/* ------------------------------------------------------------------ */
server.tool(
  'resize_map',
  'Resize or crop a map grid, preserving tiles, collision, elevation, events, and connected-map offsets where possible.',
  {
    mapName: z.string(),
    newWidth: z.number().int().min(1).max(200),
    newHeight: z.number().int().min(1).max(200),
    anchor: z.enum(['top-left', 'top', 'top-right', 'left', 'center', 'right', 'bottom-left', 'bottom', 'bottom-right']).default('center'),
    fillMetatileId: z.number().int().min(0).max(1023).default(0),
  },
  async ({ mapName, newWidth, newHeight, anchor, fillMetatileId }) => {
    const { layout, mapData } = findLayoutForMap(mapName)
    const oldWidth = layout.width
    const oldHeight = layout.height
    const deltaWidth = newWidth - oldWidth
    const deltaHeight = newHeight - oldHeight
    const dx = anchor.includes('right') ? deltaWidth : anchor.includes('left') ? 0 : Math.floor(deltaWidth / 2)
    const dy = anchor.includes('bottom') ? deltaHeight : anchor.includes('top') ? 0 : Math.floor(deltaHeight / 2)
    const grid = parseMapBin(layout.blockdata_filepath, oldWidth, oldHeight)
    const buffer = Buffer.alloc(newWidth * newHeight * 2)

    for (let y = 0; y < newHeight; y++) {
      for (let x = 0; x < newWidth; x++) {
        const oldX = x - dx
        const oldY = y - dy
        let word = fillMetatileId
        if (oldX >= 0 && oldX < oldWidth && oldY >= 0 && oldY < oldHeight) {
          const [metatileId, collision, elevation] = grid[oldY][oldX]
          word = (metatileId & 0x3ff) | ((collision & 0x3) << 10) | ((elevation & 0xf) << 12)
        }
        buffer.writeUInt16LE(word, (y * newWidth + x) * 2)
      }
    }

    const root = getProjectRoot()
    const binPath = layout.blockdata_filepath.startsWith('/') ? layout.blockdata_filepath : join(root, layout.blockdata_filepath)
    writeFileSync(binPath, buffer)
    invalidateGridCache(layout.blockdata_filepath)

    const layoutsData = loadLayoutsJson()
    const layoutEntry = layoutsData.layouts.find((entry) => entry.id === layout.id)
    if (layoutEntry) {
      layoutEntry.width = newWidth
      layoutEntry.height = newHeight
      saveLayoutsJson(layoutsData)
    }

    const clipped: string[] = []
    for (const arrayName of ['object_events', 'warp_events', 'coord_events', 'bg_events']) {
      const events = (mapData as any)[arrayName]
      if (!Array.isArray(events)) continue
      for (let index = 0; index < events.length; index++) {
        const event = events[index]
        event.x += dx
        event.y += dy
        if (event.x < 0 || event.x >= newWidth || event.y < 0 || event.y >= newHeight) {
          clipped.push(`${arrayName}[${index}] now at (${event.x},${event.y})`)
        }
      }
    }

    const reverseDirection: Record<string, string> = { up: 'down', down: 'up', left: 'right', right: 'left' }
    const neighbors: string[] = []
    for (const connection of mapData.connections || []) {
      if (connection.direction === 'up' || connection.direction === 'down') connection.offset += dx
      else connection.offset += dy
      const neighborName = mapIdToName(connection.map)
      if (!neighborName) continue
      neighbors.push(neighborName)
      try {
        const neighbor = loadMapJson(neighborName)
        for (const reciprocal of neighbor.connections || []) {
          if (reciprocal.direction === reverseDirection[connection.direction] && reciprocal.map === mapData.id) {
            reciprocal.offset -= connection.direction === 'up' || connection.direction === 'down' ? dx : dy
          }
        }
        saveMapJson(neighborName, neighbor)
      } catch { /* leave missing neighbor maps untouched */ }
    }
    saveMapJson(mapName, mapData)
    clearMapDataCaches()

    return {
      content: [{
        type: 'text' as const,
        text: `Resized ${mapName} from ${oldWidth}×${oldHeight} to ${newWidth}×${newHeight} using ${anchor} anchor.${clipped.length ? ` Clipped events: ${clipped.join('; ')}.` : ''}${neighbors.length ? ` Updated connections: ${[...new Set(neighbors)].join(', ')}.` : ''}`,
      }],
    }
  },
)

/* ------------------------------------------------------------------ */
/*  place_event                                                       */
/* ------------------------------------------------------------------ */
server.tool(
  'place_event',
  'Place a new event (NPC, trainer, item, warp, trigger, sign, hidden item) on the map',
  {
    mapName: z.string().describe('Map folder name'),
    kind: z.enum(['npc', 'trainer', 'item', 'warp', 'trigger', 'sign', 'hidden']).describe('Event type'),
    x: z.number().int().describe('X coordinate (0-based, left to right)'),
    y: z.number().int().describe('Y coordinate (0-based, top to bottom)'),
    properties: z.record(z.unknown()).optional().describe('Optional properties to set on the new event'),
  },
  async ({ mapName, kind, x, y, properties }) => {
    const { layout, mapData } = findLayoutForMap(mapName)
    if (x < 0 || x >= layout.width || y < 0 || y >= layout.height) {
      return { content: [{ type: 'text' as const, text: `(${x},${y}) is outside ${mapName} (${layout.width}×${layout.height}).` }], isError: true }
    }

    const KIND_TO_ARRAY: Record<string, string> = {
      npc: 'object_events', trainer: 'object_events', item: 'object_events',
      warp: 'warp_events', trigger: 'coord_events',
      sign: 'bg_events', hidden: 'bg_events',
    }

    const eventArray = KIND_TO_ARRAY[kind]
    const arr: any[] = (mapData as any)[eventArray] || []

    let newObj: Record<string, unknown>
    if (eventArray === 'object_events') {
      newObj = {
        graphics_id: kind === 'item' ? 'OBJ_EVENT_GFX_ITEM_BALL' : 'OBJ_EVENT_GFX_BOY_1',
        x, y, elevation: 3,
        movement_type: kind === 'item' ? 'MOVEMENT_TYPE_NONE' : 'MOVEMENT_TYPE_FACE_DOWN',
        movement_range_x: 0, movement_range_y: 0,
        trainer_type: kind === 'trainer' ? 'TRAINER_TYPE_NORMAL' : 'TRAINER_TYPE_NONE',
        trainer_sight_or_berry_tree_id: kind === 'trainer' ? '3' : '0',
        script: 'NULL', flag: '0',
      }
    } else if (eventArray === 'warp_events') {
      newObj = { x, y, elevation: 0, dest_map: 'MAP_NONE', dest_warp_id: '0' }
    } else if (eventArray === 'coord_events') {
      newObj = {
        type: 'trigger', x, y, elevation: 3,
        var: 'VAR_TEMP_1', var_value: '0', script: 'NULL',
      }
    } else {
      newObj = kind === 'hidden'
        ? { type: 'hidden_item', x, y, elevation: 0, item: 'ITEM_POTION', flag: 'FLAG_TEMP_1' }
        : { type: 'sign', x, y, elevation: 0, player_facing_dir: 'BG_EVENT_PLAYER_FACING_ANY', script: 'NULL' }
    }

    if (properties) Object.assign(newObj, properties)
    if (
      typeof newObj.x !== 'number' || typeof newObj.y !== 'number' ||
      !Number.isInteger(newObj.x) || !Number.isInteger(newObj.y) ||
      newObj.x < 0 || newObj.x >= layout.width || newObj.y < 0 || newObj.y >= layout.height
    ) {
      return { content: [{ type: 'text' as const, text: `Event coordinates must remain inside ${mapName} (${layout.width}×${layout.height}); no event was added.` }], isError: true }
    }

    arr.push(newObj)
    ;(mapData as any)[eventArray] = arr
    saveMapJson(mapName, mapData)

    const index = arr.length - 1
    return {
      content: [{
        type: 'text' as const,
        text: `Placed ${kind} at (${x},${y}) as ${eventArray}[${index}].\n${JSON.stringify(newObj, null, 2)}`,
      }],
    }
  },
)

/* ------------------------------------------------------------------ */
/*  edit_event                                                        */
/* ------------------------------------------------------------------ */
server.tool(
  'edit_event',
  'Edit properties of an existing event on the map. Use this to change script, flag, graphics, movement, coordinates, or any other property.',
  {
    mapName: z.string().describe('Map folder name'),
    eventArray: z.enum(['object_events', 'warp_events', 'coord_events', 'bg_events']).describe('Which event array'),
    eventIndex: z.number().int().min(0).describe('Index within the event array'),
    properties: z.record(z.unknown()).describe('Properties to set (merged with existing)'),
  },
  async ({ mapName, eventArray, eventIndex, properties }) => {
    const { layout, mapData } = findLayoutForMap(mapName)
    const arr: any[] = (mapData as any)[eventArray]
    if (!arr || eventIndex < 0 || eventIndex >= arr.length) {
      return { content: [{ type: 'text' as const, text: `Error: ${eventArray}[${eventIndex}] does not exist.` }], isError: true }
    }

    if ('x' in properties || 'y' in properties) {
      const nextX = 'x' in properties ? properties.x : arr[eventIndex].x
      const nextY = 'y' in properties ? properties.y : arr[eventIndex].y
      if (typeof nextX !== 'number' || typeof nextY !== 'number' || !Number.isInteger(nextX) || !Number.isInteger(nextY) || nextX < 0 || nextX >= layout.width || nextY < 0 || nextY >= layout.height) {
        return { content: [{ type: 'text' as const, text: `Event coordinates must be integer metatile coordinates inside ${mapName} (${layout.width}×${layout.height}).` }], isError: true }
      }
    }

    const before = { ...arr[eventIndex] }
    Object.assign(arr[eventIndex], properties)
    saveMapJson(mapName, mapData)

    const changes = Object.keys(properties)
      .map((k) => `  ${k}: ${JSON.stringify(before[k])} → ${JSON.stringify(arr[eventIndex][k])}`)
      .join('\n')

    return {
      content: [{
        type: 'text' as const,
        text: `Updated ${eventArray}[${eventIndex}]:\n${changes}`,
      }],
    }
  },
)

server.tool(
  'move_event',
  'Move an existing event to new metatile coordinates without changing its other properties.',
  {
    mapName: z.string(),
    eventArray: z.enum(['object_events', 'warp_events', 'coord_events', 'bg_events']),
    eventIndex: z.number().int().min(0),
    x: z.number().int().min(0),
    y: z.number().int().min(0),
  },
  async ({ mapName, eventArray, eventIndex, x, y }) => {
    const { layout, mapData } = findLayoutForMap(mapName)
    const events = (mapData as any)[eventArray]
    if (!Array.isArray(events) || !events[eventIndex]) {
      return { content: [{ type: 'text' as const, text: `${eventArray}[${eventIndex}] does not exist on ${mapName}.` }], isError: true }
    }
    if (x >= layout.width || y >= layout.height) {
      return { content: [{ type: 'text' as const, text: `(${x},${y}) is outside ${mapName} (${layout.width}×${layout.height}).` }], isError: true }
    }
    const previous = { x: events[eventIndex].x, y: events[eventIndex].y }
    events[eventIndex].x = x
    events[eventIndex].y = y
    saveMapJson(mapName, mapData)
    return { content: [{ type: 'text' as const, text: `Moved ${eventArray}[${eventIndex}] from (${previous.x},${previous.y}) to (${x},${y}) on ${mapName}.` }] }
  },
)

/* ------------------------------------------------------------------ */
/*  delete_event                                                      */
/* ------------------------------------------------------------------ */
server.tool(
  'delete_event',
  'Delete an event from the map',
  {
    mapName: z.string().describe('Map folder name'),
    eventArray: z.enum(['object_events', 'warp_events', 'coord_events', 'bg_events']).describe('Which event array'),
    eventIndex: z.number().int().min(0).describe('Index within the event array'),
  },
  async ({ mapName, eventArray, eventIndex }) => {
    const mapData = loadMapJson(mapName)
    const arr: any[] = (mapData as any)[eventArray]
    if (!arr || eventIndex < 0 || eventIndex >= arr.length) {
      return { content: [{ type: 'text' as const, text: `Error: ${eventArray}[${eventIndex}] does not exist.` }], isError: true }
    }

    const removed = arr.splice(eventIndex, 1)[0]
    saveMapJson(mapName, mapData)

    return {
      content: [{
        type: 'text' as const,
        text: `Deleted ${eventArray}[${eventIndex}].\nRemoved: ${JSON.stringify(removed, null, 2)}`,
      }],
    }
  },
)

/* ------------------------------------------------------------------ */
/*  get_scripts                                                       */
/* ------------------------------------------------------------------ */
server.tool(
  'get_scripts',
  'Read the current script file for a map, returning labels and assembly code',
  { mapName: z.string().describe('Map folder name') },
  async ({ mapName }) => {
    if (!getMapNames().includes(mapName)) {
      return { content: [{ type: 'text' as const, text: `Map not found: ${mapName}. Use list_maps to choose a map.` }], isError: true }
    }
    const root = getProjectRoot()
    const incPath = join(root, 'data', 'maps', mapName, 'scripts.inc')
    try {
      const code = readFileSync(incPath, 'utf-8')
      /* Extract labels */
      const labels = [...code.matchAll(/^(\w+):{1,2}\s*$/gm)].map((m) => m[1])
      return { content: [{ type: 'text' as const, text: JSON.stringify({ mapName, labels, code }, null, 2) }] }
    } catch {
      return { content: [{ type: 'text' as const, text: JSON.stringify({ mapName, labels: [], code: '' }) }] }
    }
  },
)

/* ------------------------------------------------------------------ */
/*  create_script                                                     */
/* ------------------------------------------------------------------ */
server.tool(
  'create_script',
  `Create or replace a script for a map using node-graph definitions.

Each node has a "type" matching the node registry and fields for that type.
Available node types and their fields:
- label: { labelName }
- end: {}
- return: {}
- call: { target }
- msgbox: { text, msgType: "MSGBOX_DEFAULT"|"MSGBOX_NPC"|"MSGBOX_YESNO"|"MSGBOX_SIGN" }
- branch_flag: { flag } — outputs: flow_true (SET), flow_false (UNSET)
- branch_var: { var, comparison: "=="|"!="|">"|"<"|">="|"<=", value } — outputs: flow_true, flow_false
- branch_yesno: {} — outputs: flow_yes, flow_no
- set_flag: { flag, action: "set"|"clear" }
- set_var: { var, value }
- give_item: { item, quantity }
- give_mon: { species, level, item } — outputs: flow_party, flow_pc, flow_full
- lock_release: { action: "lock"|"release", scope: "single"|"all" }
- faceplayer: {}
- apply_movement: { objectId, movementLabel }
- trainer_battle: { battleType: "single"|"double", trainer, introText, loseText }
- wild_battle: { species, level, item }
- play_sound: { soundType: "se"|"fanfare"|"bgm", soundId }
- warp: { warpType: "warp"|"warpsilent"|"warpdoor"|"warphole", map, x, y }
- delay: { frames }
- special: { func }
- raw_macro: { code }

If edges are omitted, nodes are connected linearly (each node's flow_out → next node's flow_in).
For branching, provide explicit edges with sourceHandle (e.g. "flow_true", "flow_false").`,
  {
    mapName: z.string().describe('Map folder name'),
    label: z.string().describe('Script entry point label, e.g. "Route101_EventScript_MewtwoTrap"'),
    nodes: z.array(z.object({
      id: z.string().optional().describe('Node ID (auto-generated if omitted)'),
      type: z.string().describe('Node type from the registry'),
    }).passthrough()).describe('Ordered list of script nodes'),
    edges: z.array(z.object({
      from: z.string().describe('Source node ID'),
      to: z.string().describe('Target node ID'),
      sourceHandle: z.string().optional().describe('Source output pin (e.g. "flow_true"). Defaults to "flow_out"'),
    })).optional().describe('Explicit edges. If omitted, nodes connect linearly.'),
    attachTo: z.object({
      eventArray: z.enum(['object_events', 'warp_events', 'coord_events', 'bg_events']).describe('Which event array'),
      eventIndex: z.number().int().min(0).describe('Index within the event array'),
    }).optional().describe('Auto-wire: set this event\'s script field to the new label'),
  },
  async ({ mapName, label, nodes: inputNodes, edges: inputEdges, attachTo }) => {
    if (!getMapNames().includes(mapName)) {
      return { content: [{ type: 'text' as const, text: `Map not found: ${mapName}. Use list_maps to choose a map.` }], isError: true }
    }
    const root = getProjectRoot()
    const mapDir = join(root, 'data', 'maps', mapName)
    const incPath = join(mapDir, 'scripts.inc')
    const graphPath = join(mapDir, 'scripts.graph.json')

    /* Assign IDs to nodes that don't have them */
    let idCounter = 1
    const nodesWithIds = inputNodes.map((n, i) => ({
      ...n,
      id: n.id || `n${idCounter++}`,
      _index: i,
    }))

    /* Build the label node (always first) */
    const graphNodes: any[] = [{
      id: '__label__',
      type: 'script',
      position: { x: 0, y: 0 },
      data: { schemaType: 'label', labelName: label },
    }]

    /* Build graph nodes from input */
    for (const n of nodesWithIds) {
      const schema = NODE_SCHEMAS[n.type]
      if (!schema) {
        return {
          content: [{ type: 'text' as const, text: `Error: Unknown node type "${n.type}". Available types: ${Object.keys(NODE_SCHEMAS).join(', ')}` }],
          isError: true,
        }
      }

      const data: Record<string, unknown> = { schemaType: n.type }
      /* Copy schema defaults, then override with provided fields */
      for (const [k, v] of Object.entries(schema.defaults)) {
        data[k] = v
      }
      for (const [k, v] of Object.entries(n)) {
        if (k === 'id' || k === 'type' || k === '_index') continue
        data[k] = v
      }

      graphNodes.push({
        id: n.id,
        type: 'script',
        position: { x: 0, y: 0 },
        data,
      })
    }

    /* Build edges */
    const graphEdges: any[] = []
    let edgeId = 1

    if (inputEdges && inputEdges.length > 0) {
      /* Connect label → first node */
      if (nodesWithIds.length > 0) {
        graphEdges.push({
          id: `e${edgeId++}`,
          source: '__label__',
          sourceHandle: 'flow_out',
          target: nodesWithIds[0].id,
          targetHandle: 'flow_in',
        })
      }
      /* Add explicit edges */
      for (const e of inputEdges) {
        graphEdges.push({
          id: `e${edgeId++}`,
          source: e.from,
          sourceHandle: e.sourceHandle || 'flow_out',
          target: e.to,
          targetHandle: 'flow_in',
        })
      }
    } else {
      /* Linear chain: label → n1 → n2 → ... → nN */
      let prevId = '__label__'
      for (const n of nodesWithIds) {
        /* Only connect if previous node has an output */
        const prevSchema = prevId === '__label__' ? NODE_SCHEMAS['label'] : NODE_SCHEMAS[nodesWithIds.find((x) => x.id === prevId)?.type || '']
        if (prevSchema && prevSchema.outputs.length > 0) {
          graphEdges.push({
            id: `e${edgeId++}`,
            source: prevId,
            sourceHandle: prevSchema.outputs[0].id,
            target: n.id,
            targetHandle: 'flow_in',
          })
        }
        prevId = n.id
      }
    }

    /* Auto-layout for visual graph */
    const laidOut = autoLayout(graphNodes, graphEdges)

    /* Read existing .inc for merge */
    let existingInc = ''
    try { existingInc = readFileSync(incPath, 'utf-8') } catch { /* new file */ }

    /* Generate assembly */
    const { code, replaced, warnings } = generateScript(laidOut, graphEdges, mapName, existingInc)

    /* Save files */
    mkdirSync(mapDir, { recursive: true })
    writeFileSync(incPath, code)

    /* Load existing graph and merge, or create new */
    let existingGraph: { nodes: any[]; edges: any[] } = { nodes: [], edges: [] }
    try {
      existingGraph = JSON.parse(readFileSync(graphPath, 'utf-8'))
    } catch { /* new file */ }

    /* Remove old nodes/edges for this label, add new ones */
    const newLabelIds = new Set(laidOut.map((n: any) => n.id))
    const mergedNodes = [
      ...existingGraph.nodes.filter((n: any) => !newLabelIds.has(n.id)),
      ...laidOut,
    ]
    const mergedEdges = [
      ...existingGraph.edges.filter((e: any) => !newLabelIds.has(e.source) && !newLabelIds.has(e.target)),
      ...graphEdges,
    ]
    writeFileSync(graphPath, JSON.stringify({ nodes: mergedNodes, edges: mergedEdges }, null, 2))

    /* Auto-wire: update the map event's script field to point to this label */
    let attachMsg: string | null = null
    if (attachTo) {
      const mapData = loadMapJson(mapName)
      const arr: any[] = (mapData as any)[attachTo.eventArray]
      if (arr && attachTo.eventIndex >= 0 && attachTo.eventIndex < arr.length) {
        const before = arr[attachTo.eventIndex].script
        arr[attachTo.eventIndex].script = label
        saveMapJson(mapName, mapData)
        attachMsg = `Wired ${attachTo.eventArray}[${attachTo.eventIndex}].script: ${before} → ${label}`
      } else {
        attachMsg = `Warning: ${attachTo.eventArray}[${attachTo.eventIndex}] does not exist, script not wired`
      }
    }

    const summary = [
      `Created script "${label}" in ${mapName}/scripts.inc`,
      `Nodes: ${nodesWithIds.length} + label`,
      replaced.length > 0 ? `Replaced sections: ${replaced.join(', ')}` : null,
      warnings.length > 0 ? `Warnings: ${warnings.join('; ')}` : null,
      attachMsg,
    ].filter(Boolean).join('\n')

    return { content: [{ type: 'text' as const, text: summary }] }
  },
)

/* ------------------------------------------------------------------ */
/*  delete_script                                                     */
/* ------------------------------------------------------------------ */
server.tool(
  'delete_script',
  'Delete a script label and its section from the map scripts file',
  {
    mapName: z.string().describe('Map folder name'),
    label: z.string().describe('Script label to delete'),
  },
  async ({ mapName, label }) => {
    if (!getMapNames().includes(mapName)) {
      return { content: [{ type: 'text' as const, text: `Map not found: ${mapName}. Use list_maps to choose a map.` }], isError: true }
    }
    const root = getProjectRoot()
    const incPath = join(root, 'data', 'maps', mapName, 'scripts.inc')

    let code: string
    try { code = readFileSync(incPath, 'utf-8') } catch {
      return { content: [{ type: 'text' as const, text: `Error: No scripts.inc found for ${mapName}` }], isError: true }
    }

    /* Find and remove the section for this label */
    const lines = code.split('\n')
    const newLines: string[] = []
    let skipping = false

    for (const line of lines) {
      const labelMatch = line.match(/^(\w+):{1,2}\s*$/)
      if (labelMatch) {
        if (labelMatch[1] === label) {
          skipping = true
          continue
        } else {
          skipping = false
        }
      }
      if (!skipping) {
        newLines.push(line)
      }
    }

    /* Also remove associated text labels (MapName_Text_*) that were part of this script */
    const finalCode = newLines.join('\n')
    writeFileSync(incPath, finalCode)

    /* Remove from graph.json too */
    const graphPath = join(root, 'data', 'maps', mapName, 'scripts.graph.json')
    try {
      const graph = JSON.parse(readFileSync(graphPath, 'utf-8'))
      /* Find the label node ID */
      const labelNodeId = graph.nodes.find((n: any) =>
        n.data?.schemaType === 'label' && n.data?.labelName === label,
      )?.id
      if (labelNodeId) {
        /* BFS to find all connected nodes */
        const connected = new Set<string>([labelNodeId])
        let changed = true
        while (changed) {
          changed = false
          for (const e of graph.edges) {
            if (connected.has(e.source) && !connected.has(e.target)) {
              connected.add(e.target)
              changed = true
            }
          }
        }
        graph.nodes = graph.nodes.filter((n: any) => !connected.has(n.id))
        graph.edges = graph.edges.filter((e: any) => !connected.has(e.source) && !connected.has(e.target))
        writeFileSync(graphPath, JSON.stringify(graph, null, 2))
      }
    } catch { /* no graph file */ }

    return { content: [{ type: 'text' as const, text: `Deleted script "${label}" from ${mapName}/scripts.inc` }] }
  },
)

/* ------------------------------------------------------------------ */
/*  list_story_docs                                                   */
/* ------------------------------------------------------------------ */
server.tool(
  'list_story_docs',
  'List all available story documents (lore bible, act scripts, location guides)',
  async () => {
    const root = getProjectRoot()
    const storyDir = join(root, 'story')

    if (!existsSync(storyDir)) {
      return { content: [{ type: 'text' as const, text: 'No story documents are available in this project.' }] }
    }

    const topLevel = readdirSync(storyDir)
      .filter((f) => f.endsWith('.md'))
      .map((f) => f.replace('.md', ''))

    const mapsDir = join(storyDir, 'maps')
    const mapDocs = existsSync(mapsDir) ? readdirSync(mapsDir)
      .filter((f) => f.endsWith('.md'))
      .map((f) => `maps/${f.replace('.md', '')}`) : []

    const docs = [...topLevel, ...mapDocs]
    return { content: [{ type: 'text' as const, text: docs.join('\n') }] }
  },
)

/* ------------------------------------------------------------------ */
/*  get_story_doc                                                     */
/* ------------------------------------------------------------------ */
server.tool(
  'get_story_doc',
  'Read a story document by name. Use list_story_docs first to see available docs. Returns the full markdown content.',
  { name: z.string().describe('Document name from list_story_docs, e.g. "STORY" or "maps/01_littleroot"') },
  async ({ name }) => {
    const root = getProjectRoot()
    const storyDir = join(root, 'story')
    const allowed = new Set<string>()
    if (existsSync(storyDir)) {
      for (const file of readdirSync(storyDir)) {
        if (file.endsWith('.md')) allowed.add(file.slice(0, -3))
      }
      const mapsDir = join(storyDir, 'maps')
      if (existsSync(mapsDir)) {
        for (const file of readdirSync(mapsDir)) {
          if (file.endsWith('.md')) allowed.add(`maps/${file.slice(0, -3)}`)
        }
      }
    }
    if (!allowed.has(name)) {
      return { content: [{ type: 'text' as const, text: `Error: Story doc "${name}" not found. Use list_story_docs to see available names.` }], isError: true }
    }
    const filePath = join(storyDir, `${name}.md`)
    try {
      const content = readFileSync(filePath, 'utf-8')
      return { content: [{ type: 'text' as const, text: content }] }
    } catch {
      return { content: [{ type: 'text' as const, text: `Error: Story doc "${name}" not found.` }], isError: true }
    }
  },
)

/* ------------------------------------------------------------------ */
/*  Start                                                             */
/* ------------------------------------------------------------------ */
const transport = new StdioServerTransport()
await server.connect(transport)
const onmessage = transport.onmessage
transport.onmessage = message => {
  if ('method' in message && message.method === 'tools/call') {
    clearMapDataCaches()
    clearTilesetCache()
  }
  onmessage?.(message)
}
