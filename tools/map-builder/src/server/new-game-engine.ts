import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Installed only when the MCP is explicitly asked for a custom opening.
// Each exact replacement is reversible and preserves unrelated engine edits.
const patches = {
  'src/new_game.c': [
    ['#include "new_game.h"', '#include "new_game.h"\n#include "new_game_config.h"\n#include "constants/heal_locations.h"'],
    ['    SetWarpDestination(MAP_GROUP(MAP_INSIDE_OF_TRUCK), MAP_NUM(MAP_INSIDE_OF_TRUCK), WARP_ID_NONE, -1, -1);',
      '#if NEW_GAME_CUSTOM_START\n    SetWarpDestination(MAP_GROUP(NEW_GAME_START_MAP), MAP_NUM(NEW_GAME_START_MAP), WARP_ID_NONE, NEW_GAME_START_X, NEW_GAME_START_Y);\n#else\n    SetWarpDestination(MAP_GROUP(MAP_INSIDE_OF_TRUCK), MAP_NUM(MAP_INSIDE_OF_TRUCK), WARP_ID_NONE, -1, -1);\n#endif'],
    ['    ResetContestLinkResults();', '    ResetContestLinkResults();\n#if NEW_GAME_CUSTOM_START\n    NEW_GAME_APPLY_STATE();\n#endif'],
  ],
  'src/overworld.c': [
    ['#include "new_game.h"', '#include "new_game.h"\n#include "new_game_config.h"'],
    ['    NewGameInitData();\n    ResetInitialPlayerAvatarState();',
      '    NewGameInitData();\n    ResetInitialPlayerAvatarState();\n#if NEW_GAME_CUSTOM_START\n    sInitialPlayerAvatarState.direction = NEW_GAME_START_FACING;\n#endif'],
    ['    gFieldCallback = ExecuteTruckSequence;', '#if NEW_GAME_CUSTOM_START\n    gFieldCallback = FieldCB_WarpExitFadeFromBlack;\n#else\n    gFieldCallback = ExecuteTruckSequence;\n#endif'],
  ],
} as const

export function planNewGameEngineChanges(root: string, custom: boolean): Array<{ path: string; source: string }> {
  return Object.entries(patches).map(([file, replacements]) => {
    const path = join(root, file)
    let source = readFileSync(path, 'utf8')
    for (const [vanilla, patched] of replacements) {
      if (source.includes(patched)) {
        if (!custom) source = source.replace(patched, vanilla)
      } else if (custom) {
        if (source.split(vanilla).length !== 2) throw new Error(`Cannot safely install startup controls in ${file}: engine code differs from the supported version.`)
        source = source.replace(vanilla, patched)
      }
    }
    if (!custom && /NEW_GAME_|new_game_config\.h/.test(source)) {
      throw new Error(`Cannot safely remove edited startup controls from ${file}.`)
    }
    return { path, source }
  })
}
