import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod/v3'
import { planNewGameEngineChanges } from './new-game-engine'

const symbol = z.string().regex(/^[A-Z][A-Z0-9_]*$/)
export const newGameConfigSchema = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('default') }).strict(),
  z.object({
    mode: z.literal('custom'),
    mapName: z.string().regex(/^[A-Za-z][A-Za-z0-9_]*$/),
    x: z.number().int().min(0).max(127),
    y: z.number().int().min(0).max(127),
    facing: z.enum(['south', 'north', 'west', 'east']).default('south'),
    respawn: symbol.default('HEAL_LOCATION_LITTLEROOT_TOWN_BRENDANS_HOUSE_2F'),
    flags: z.array(z.object({ flag: symbol, set: z.boolean() }).strict()).max(256).default([]),
    variables: z.array(z.object({ variable: symbol, value: z.number().int().min(0).max(65535) }).strict()).max(256).default([]),
  }).strict(),
])
export type NewGameConfig = z.infer<typeof newGameConfigSchema>

const configPath = (root: string) => join(root, 'include', 'new_game_config.h')

export const constantFiles = {
  flags: 'flags.h',
  variables: 'vars.h',
  respawns: 'heal_locations.h',
  objectGraphics: 'event_objects.h',
} as const

export function listGameConstants(root: string, kind: keyof typeof constantFiles, query = ''): string[] {
  const source = readFileSync(join(root, 'include', 'constants', constantFiles[kind]), 'utf8')
  const pattern = kind === 'respawns' ? /\bHEAL_LOCATION_[A-Z0-9_]+\b/g : /^#define\s+((?:FLAG_|VAR_|OBJ_EVENT_GFX_)[A-Z0-9_]+)\s/gm
  return [...new Set([...source.matchAll(pattern)].map(m => kind === 'respawns' ? m[0] : m[1]))]
    .filter(name => name.toLowerCase().includes(query.toLowerCase()))
}

export function readNewGameConfig(root: string): NewGameConfig {
  if (!existsSync(configPath(root))) return { mode: 'default' }
  const source = readFileSync(configPath(root), 'utf8')
  const match = source.match(/^\/\/ map-builder-new-game: (.+)$/m)
  if (!match) throw new Error('New-game header has no managed configuration. Refusing to overwrite it.')
  return newGameConfigSchema.parse(JSON.parse(match[1]))
}

export function writeNewGameConfig(root: string, input: unknown): NewGameConfig {
  const config = newGameConfigSchema.parse(input)
  readNewGameConfig(root) // Never silently overwrite an unmanaged header.
  let definitions = '#define NEW_GAME_CUSTOM_START FALSE\n'
  if (config.mode === 'custom') {
    const groups = JSON.parse(readFileSync(join(root, 'data/maps/map_groups.json'), 'utf8'))
    if (!Array.isArray(groups.group_order) || !groups.group_order.some((group: string) => groups[group]?.includes(config.mapName))) {
      throw new Error(`Unknown map: ${config.mapName}`)
    }
    const map = JSON.parse(readFileSync(join(root, 'data/maps', config.mapName, 'map.json'), 'utf8'))
    const layouts = JSON.parse(readFileSync(join(root, 'data/layouts/layouts.json'), 'utf8'))
    const layout = layouts.layouts.find((entry: { id: string }) => entry.id === map.layout)
    if (!layout || config.x >= layout.width || config.y >= layout.height) throw new Error('Spawn is outside the map layout.')
    if (!/^MAP_[A-Z0-9_]+$/.test(map.id)) throw new Error('Invalid map ID.')
    if (config.mapName === 'InsideOfTruck') throw new Error('Use default mode for the truck intro; custom mode bypasses that sequence.')
    const respawns = listGameConstants(root, 'respawns')
    if (config.respawn === 'HEAL_LOCATION_NONE' || !respawns.includes(config.respawn)) throw new Error('Unknown respawn location.')
    const flags = new Set(listGameConstants(root, 'flags'))
    const varsSource = readFileSync(join(root, 'include/constants/vars.h'), 'utf8')
    const vars = new Set([...varsSource.matchAll(/^#define\s+(VAR_\w+)\s+(0x[\da-f]+)\b/gim)]
      .filter(m => Number(m[2]) >= 0x4010 && Number(m[2]) < 0x4100).map(m => m[1]))
    const seen = new Set<string>()
    for (const { flag } of config.flags) {
      if (!flags.has(flag) || flag === 'FLAG_NONE' || flag.startsWith('FLAG_TEMP_')) throw new Error(`Unknown or temporary flag: ${flag}`)
      if (seen.has(flag)) throw new Error(`Duplicate flag: ${flag}`)
      seen.add(flag)
    }
    for (const { variable } of config.variables) {
      if (!vars.has(variable)) throw new Error(`Unknown or nonpersistent variable: ${variable}`)
      if (seen.has(variable)) throw new Error(`Duplicate variable: ${variable}`)
      seen.add(variable)
    }
    const statements = [
      `SetLastHealLocationWarp(${config.respawn});`,
      ...config.flags.map(({ flag, set }) => `${set ? 'FlagSet' : 'FlagClear'}(${flag});`),
      ...config.variables.map(({ variable, value }) => `VarSet(${variable}, ${value});`),
    ]
    definitions = `#define NEW_GAME_CUSTOM_START TRUE\n#define NEW_GAME_START_MAP ${map.id}\n#define NEW_GAME_START_X ${config.x}\n#define NEW_GAME_START_Y ${config.y}\n#define NEW_GAME_START_FACING DIR_${config.facing.toUpperCase()}\n#define NEW_GAME_APPLY_STATE() do { ${statements.join(' ')} } while (0)\n`
  }
  const header = `#ifndef GUARD_NEW_GAME_CONFIG_H\n#define GUARD_NEW_GAME_CONFIG_H\n\n// Managed by the map editor MCP. Changes apply after rebuilding and starting a NEW GAME.\n// map-builder-new-game: ${JSON.stringify(config)}\n${definitions}\n#endif\n`
  // Validate all engine anchors before writing anything. Default mode removes
  // our hooks and header, leaving the original game sources intact.
  const changes = planNewGameEngineChanges(root, config.mode === 'custom')
  const destination = configPath(root)
  if (config.mode === 'custom') {
    writeFileSync(`${destination}.tmp`, header)
    renameSync(`${destination}.tmp`, destination)
  }
  for (const { path, source } of changes) {
    if (readFileSync(path, 'utf8') !== source) {
      writeFileSync(`${path}.tmp`, source)
      renameSync(`${path}.tmp`, path)
    }
  }
  if (config.mode === 'default') rmSync(destination, { force: true })
  return config
}
