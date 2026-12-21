import { z } from 'zod'
import type { ConstantIndex } from './constants'
import type { ProjectFiles } from './files'
import type { Layout } from './layouts'
import type { MapDocument } from './maps'

const symbol = z.string().regex(/^[A-Z][A-Z0-9_]*$/)

const newGameSchema = z.discriminatedUnion('mode', [
  z.strictObject({ mode: z.literal('default') }),
  z.strictObject({
    mode: z.literal('custom'),
    mapName: z.string().regex(/^[A-Za-z][A-Za-z0-9_]*$/),
    x: z.number().int().min(0).max(127),
    y: z.number().int().min(0).max(127),
    facing: z.enum(['south', 'north', 'west', 'east']).default('south'),
    respawn: symbol.default('HEAL_LOCATION_LITTLEROOT_TOWN_BRENDANS_HOUSE_2F'),
    flags: z
      .array(z.strictObject({ flag: symbol, set: z.boolean() }))
      .max(256)
      .default([]),
    variables: z
      .array(z.strictObject({ variable: symbol, value: z.number().int().min(0).max(65535) }))
      .max(256)
      .default([]),
  }),
])

type NewGame = z.infer<typeof newGameSchema>
type CustomNewGame = Extract<NewGame, { mode: 'custom' }>

class NewGameError extends Error {}

const headerPath = 'include/new_game_config.h'
const marker = /^\/\/ map-builder-new-game: (.+)$/m
const engineTraces = /NEW_GAME_|new_game_config\.h/
const persistentVariable = /^#define\s+(VAR_\w+)\s+(0x[\da-f]+)\b/gim
const persistentRange = [0x4010, 0x4100] as const

type Patch = readonly [original: string, patched: string]

const customWarp = 'SetWarpDestination(MAP_GROUP(NEW_GAME_START_MAP), MAP_NUM(NEW_GAME_START_MAP), WARP_ID_NONE, NEW_GAME_START_X, NEW_GAME_START_Y);'

function unlessCustom(original: string, custom: string): Patch {
  return [original, `#if NEW_GAME_CUSTOM_START\n${custom}\n#else\n${original}\n#endif`]
}

const patches: Readonly<Record<string, readonly (readonly Patch[])[]>> = {
  'src/new_game.c': [
    [['#include "new_game.h"', '#include "new_game.h"\n#include "new_game_config.h"\n#include "constants/heal_locations.h"']],
    [
      unlessCustom('    SetWarpDestination(MAP_GROUP(MAP_INSIDE_OF_TRUCK), MAP_NUM(MAP_INSIDE_OF_TRUCK), WARP_ID_NONE, -1, -1);', `    ${customWarp}`),
      unlessCustom('    StoryInitializeLocation();', `    ${customWarp}\n    WarpIntoMap();`),
    ],
    [['    ResetContestLinkResults();', '    ResetContestLinkResults();\n#if NEW_GAME_CUSTOM_START\n    NEW_GAME_APPLY_STATE();\n#endif']],
  ],
  'src/overworld.c': [
    [['#include "new_game.h"', '#include "new_game.h"\n#include "new_game_config.h"']],
    [
      [
        '    NewGameInitData();\n    ResetInitialPlayerAvatarState();',
        '    NewGameInitData();\n    ResetInitialPlayerAvatarState();\n#if NEW_GAME_CUSTOM_START\n    sInitialPlayerAvatarState.direction = NEW_GAME_START_FACING;\n#endif',
      ],
    ],
    [
      unlessCustom('    gFieldCallback = ExecuteTruckSequence;', '    gFieldCallback = FieldCB_WarpExitFadeFromBlack;'),
      unlessCustom('    gFieldCallback = StoryNewGameFieldCallback;', '    gFieldCallback = FieldCB_WarpExitFadeFromBlack;'),
    ],
  ],
}

function patchedSource(file: string, original: string, custom: boolean) {
  let source = original
  for (const variants of patches[file]) {
    const installed = variants.find(([, patched]) => source.includes(patched))
    const available = variants.find(([engine]) => source.split(engine).length === 2)
    if (installed) source = custom ? source : source.replace(installed[1], installed[0])
    else if (custom && !available) throw new NewGameError(`Cannot install startup controls in ${file}: the engine code differs from the supported version`)
    else if (custom && available) source = source.replace(available[0], available[1])
  }
  if (!custom && engineTraces.test(source)) throw new NewGameError(`Cannot remove edited startup controls from ${file}`)
  return source
}

function header(config: CustomNewGame, mapId: string) {
  const statements = [
    `SetLastHealLocationWarp(${config.respawn});`,
    ...config.flags.map(({ flag, set }) => `${set ? 'FlagSet' : 'FlagClear'}(${flag});`),
    ...config.variables.map(({ variable, value }) => `VarSet(${variable}, ${value});`),
  ]
  return [
    '#ifndef GUARD_NEW_GAME_CONFIG_H',
    '#define GUARD_NEW_GAME_CONFIG_H',
    '',
    '// Managed by the map builder. Changes apply after rebuilding and starting a new game.',
    `// map-builder-new-game: ${JSON.stringify(config)}`,
    '#define NEW_GAME_CUSTOM_START TRUE',
    `#define NEW_GAME_START_MAP ${mapId}`,
    `#define NEW_GAME_START_X ${config.x}`,
    `#define NEW_GAME_START_Y ${config.y}`,
    `#define NEW_GAME_START_FACING DIR_${config.facing.toUpperCase()}`,
    `#define NEW_GAME_APPLY_STATE() do { ${statements.join(' ')} } while (0)`,
    '',
    '#endif',
    '',
  ].join('\n')
}

class NewGameSettings {
  constructor(private readonly files: ProjectFiles) {}

  async read(): Promise<NewGame> {
    if (!(await this.files.exists(headerPath))) return { mode: 'default' }
    const match = marker.exec(await this.files.readText(headerPath))
    if (!match) throw new NewGameError(`${headerPath} is not managed by the map builder`)
    return newGameSchema.parse(JSON.parse(match[1]))
  }

  async write(config: NewGame, start: { map: MapDocument; layout: Layout } | undefined, constants: ConstantIndex) {
    await this.read()
    const custom = config.mode === 'custom'
    if (custom) await this.validate(config, start, constants)
    const sources = await Promise.all(
      Object.keys(patches).map(async (file) => {
        const original = await this.files.readText(file)
        return { file, original, patched: patchedSource(file, original, custom) }
      }),
    )
    if (custom && start) await this.files.writeText(headerPath, header(config, start.map.id))
    for (const { file, original, patched } of sources) if (original !== patched) await this.files.writeText(file, patched)
    if (!custom) await this.files.remove(headerPath)
    return config
  }

  private async validate(config: CustomNewGame, start: { map: MapDocument; layout: Layout } | undefined, constants: ConstantIndex) {
    if (!start) throw new NewGameError(`Unknown map: ${config.mapName}`)
    if (config.x >= start.layout.width || config.y >= start.layout.height) throw new NewGameError('The spawn point is outside the map')
    if (config.mapName === 'InsideOfTruck') throw new NewGameError('Use default mode for the truck intro')
    if (config.respawn === 'HEAL_LOCATION_NONE' || !constants.has('healLocations', config.respawn))
      throw new NewGameError(`Unknown respawn location: ${config.respawn}`)
    const persistent = await this.persistentVariables()
    const names = [...config.flags.map((entry) => entry.flag), ...config.variables.map((entry) => entry.variable)]
    const repeated = names.find((name, index) => names.indexOf(name) !== index)
    if (repeated) throw new NewGameError(`${repeated} is listed twice`)
    for (const { flag } of config.flags) {
      if (!constants.has('flags', flag) || flag === 'FLAG_NONE' || flag.startsWith('FLAG_TEMP_')) throw new NewGameError(`Unknown or temporary flag: ${flag}`)
    }
    for (const { variable } of config.variables) {
      if (!persistent.has(variable)) throw new NewGameError(`Unknown or temporary variable: ${variable}`)
    }
  }

  private async persistentVariables() {
    const source = await this.files.readText('include/constants/vars.h')
    const [first, end] = persistentRange
    return new Set([...source.matchAll(persistentVariable)].filter((match) => Number(match[2]) >= first && Number(match[2]) < end).map((match) => match[1]))
  }
}

export { NewGameError, NewGameSettings, newGameSchema, type NewGame }
