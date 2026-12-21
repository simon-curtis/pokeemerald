import type { ProjectFiles } from './files'
import { readJson } from './json'

type ConstantCategory = keyof typeof categories

interface CategorySource {
  readonly prefixes: readonly string[]
  readonly files?: readonly string[]
}

const directory = 'include/constants'
const macroFile = 'asm/macros/event.inc'
const identifiedFiles = ['src/data/heal_locations.json', 'src/data/region_map/region_map_sections.json']

const categories = {
  flags: { prefixes: ['FLAG_'], files: ['flags.h'] },
  variables: { prefixes: ['VAR_'], files: ['vars.h'] },
  species: { prefixes: ['SPECIES_'], files: ['species.h'] },
  items: { prefixes: ['ITEM_'], files: ['items.h'] },
  moves: { prefixes: ['MOVE_'], files: ['moves.h'] },
  trainers: { prefixes: ['TRAINER_'], files: ['opponents.h'] },
  songs: { prefixes: ['MUS_', 'SE_'], files: ['songs.h'] },
  decorations: { prefixes: ['DECOR_'], files: ['decorations.h'] },
  objectGraphics: { prefixes: ['OBJ_EVENT_GFX_'], files: ['event_objects.h'] },
  movementTypes: { prefixes: ['MOVEMENT_TYPE_'], files: ['event_object_movement.h'] },
  trainerTypes: { prefixes: ['TRAINER_TYPE_'], files: ['trainer_types.h'] },
  weathers: { prefixes: ['WEATHER_'], files: ['weather.h'] },
  coordWeathers: { prefixes: ['COORD_EVENT_WEATHER_'], files: ['weather.h'] },
  mapTypes: { prefixes: ['MAP_TYPE_'], files: ['map_types.h'] },
  battleScenes: { prefixes: ['MAP_BATTLE_SCENE_'], files: ['map_types.h'] },
  signFacings: { prefixes: ['BG_EVENT_PLAYER_FACING_'], files: ['event_bg.h'] },
  secretBases: { prefixes: ['SECRET_BASE_'], files: ['secret_bases.h'] },
  behaviors: { prefixes: ['MB_'], files: ['metatile_behaviors.h'] },
  metatileLabels: { prefixes: ['METATILE_'], files: ['metatile_labels.h'] },
  localIds: { prefixes: ['LOCALID_'] },
  messageBoxes: { prefixes: ['MSGBOX_'], files: [macroFile] },
  standardScripts: { prefixes: ['STD_'], files: [macroFile] },
  healLocations: { prefixes: ['HEAL_LOCATION_'], files: ['src/data/heal_locations.json'] },
  regionSections: { prefixes: ['MAPSEC_'], files: ['src/data/region_map/region_map_sections.json'] },
  cryModes: { prefixes: ['CRY_MODE_'] },
  fades: { prefixes: ['FADE_TO_', 'FADE_FROM_'] },
  directions: { prefixes: ['DIR_'] },
  trainerBattles: { prefixes: ['TRAINER_BATTLE_'] },
  fieldEffects: { prefixes: ['FLDEFF_'] },
  gameStats: { prefixes: ['GAME_STAT_'] },
  multichoices: { prefixes: ['MULTI_'] },
  berryStages: { prefixes: ['BERRY_STAGE_'] },
  standardStrings: { prefixes: ['STDSTRING_'] },
  pokenews: { prefixes: ['POKENEWS_'] },
  stepCallbacks: { prefixes: ['STEP_CB_'] },
  contestCategories: { prefixes: ['CONTEST_CATEGORY_'] },
} satisfies Record<string, CategorySource>

const definition = /^\s*#define\s+([A-Z][A-Za-z0-9_]*)\b(?!\()/
const assignment = /^\s*([A-Z][A-Z0-9_]*)\s*=/
const enumOpening = /\benum\b[^;]*$/
const enumMember = /^\s*([A-Z][A-Za-z0-9_]*)\s*(?:=[^,]*)?,?\s*(?:\/\/.*|\/\*.*)?$/
const identified = /"id":\s*"([A-Z][A-Z0-9_]*)"/g

function headerNames(text: string) {
  const names: string[] = []
  let insideEnum = false
  for (const line of text.split('\n')) {
    const defined = definition.exec(line) ?? assignment.exec(line)
    const member = insideEnum ? enumMember.exec(line) : null
    if (defined) names.push(defined[1])
    else if (member) names.push(member[1])
    if (enumOpening.test(line)) insideEnum = true
    else if (line.includes('}')) insideEnum = false
  }
  return names
}

class ConstantIndex {
  private constructor(private readonly byFile: ReadonlyMap<string, readonly string[]>) {}

  static async load(files: ProjectFiles) {
    const headers = (await files.list(directory)).filter((name) => name.endsWith('.h'))
    const sources: [string, string][] = [...headers.map((name): [string, string] => [name, `${directory}/${name}`]), [macroFile, macroFile]]
    const parsed = await Promise.all(sources.map(async ([name, path]): Promise<[string, string[]]> => [name, headerNames(await files.readText(path))]))
    const listed = await Promise.all(
      identifiedFiles.map(async (path): Promise<[string, string[]]> => {
        const text = (await files.exists(path)) ? JSON.stringify(await readJson(files, path)) : ''
        return [path, [...text.matchAll(identified)].map((match) => match[1])]
      }),
    )
    return new ConstantIndex(new Map([...parsed, ...listed]))
  }

  category(name: ConstantCategory) {
    const source: CategorySource = categories[name]
    const candidates = source.files ? source.files.flatMap((file) => this.byFile.get(file) ?? []) : [...this.byFile.values()].flat()
    return [...new Set(candidates.filter((constant) => source.prefixes.some((prefix) => constant.startsWith(prefix))))]
  }

  search(name: ConstantCategory, query: string, limit = 50) {
    const needle = query.toLowerCase()
    return this.category(name)
      .filter((constant) => constant.toLowerCase().includes(needle))
      .slice(0, limit)
  }

  has(name: ConstantCategory, constant: string) {
    return this.category(name).includes(constant)
  }
}

const constantCategories = Object.keys(categories) as ConstantCategory[]

export { constantCategories, ConstantIndex, type ConstantCategory }
