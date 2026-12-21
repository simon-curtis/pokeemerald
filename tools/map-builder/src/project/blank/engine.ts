import type { ProjectFiles } from '../files'

class EnginePatchError extends Error {}

const applyWarp = '    gSaveBlock1Ptr->location = sWarpDestination;\n'
const slotWarpGuard = [
  '    if ((u8)gSaveBlock1Ptr->location.mapGroup >= MAP_GROUPS_COUNT || gSaveBlock1Ptr->location.mapGroup < ENGINE_FIRST_USER_MAP_GROUP)\n',
  '        SetWarpData(&gSaveBlock1Ptr->location, ENGINE_FIRST_USER_MAP_GROUP, 0, WARP_ID_NONE, -1, -1);\n',
].join('')
const warpDataDeclaration = 'static void SetWarpData(struct WarpData *warp, s8 mapGroup, s8 mapNum, s8 warpId, s8 x, s8 y);\n\n'
const headerLookup = '    return gMapGroups[mapGroup][mapNum];\n'
const slotLookupGuard = [
  '    if (mapGroup >= MAP_GROUPS_COUNT || mapGroup < ENGINE_FIRST_USER_MAP_GROUP)\n',
  '        return gMapGroups[ENGINE_FIRST_USER_MAP_GROUP][0];\n',
].join('')
const applyWarpOpening = 'void ApplyCurrentWarp(void)\n'

const patches: Readonly<Record<string, readonly (readonly [vanilla: string, patched: string])[]>> = {
  'include/constants/maps.h': [['#include "map_groups.h"\n', '#include "map_groups.h"\n#include "engine_map_slots.h"\n']],
  'include/constants/event_objects.h': [
    ['#include "constants/map_event_ids.h"\n', '#include "constants/map_event_ids.h"\n#include "constants/engine_event_id_slots.h"\n'],
  ],
  'src/overworld.c': [
    [applyWarp, applyWarp + slotWarpGuard],
    [applyWarpOpening, warpDataDeclaration + applyWarpOpening],
    [headerLookup, slotLookupGuard + headerLookup],
  ],
}

async function patched(files: ProjectFiles, path: string): Promise<[string, string]> {
  let source = await files.readText(path)
  for (const [vanilla, replacement] of patches[path]) {
    if (source.split(vanilla).length !== 2)
      throw new EnginePatchError(`Cannot wire engine slots into ${path}: the engine code differs from the supported version`)
    source = source.replace(vanilla, replacement)
  }
  return [path, source]
}

class EngineWiring {
  private constructor(private readonly sources: readonly [path: string, source: string][]) {}

  static async plan(files: ProjectFiles) {
    return new EngineWiring(await Promise.all(Object.keys(patches).map((path) => patched(files, path))))
  }

  async apply(files: ProjectFiles) {
    await Promise.all(this.sources.map(([path, source]) => files.writeText(path, source)))
  }
}

export { EnginePatchError, EngineWiring }
