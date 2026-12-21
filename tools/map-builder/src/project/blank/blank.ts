import { z } from 'zod'
import type { ProjectFiles } from '../files'
import { mapName, tilesetLabel, upperSnake } from '../names'
import { Project } from '../project'
import { anchorHealLocations, blankRegionMap, dropUnusedTrainerIds, emptyTrainers, emptyWildEncounters, type Anchor } from './data'
import { EngineWiring } from './engine'
import { freeUnusedFlagsAndVars } from './flags'
import { groupsPath, layoutsPath, mapSlotsPath, RemovedWorld } from './maps'
import { TilesetTable } from '../tilesets'
import { ScriptPruning } from './scripts'
import { readTexts, textPaths, wordsOf } from './sources'

const userGroup = 'gMapGroup_World'
const scriptIndex = 'data/event_scripts.s'
const definitionLists: ReadonlySet<string> = new Set([
  'include/constants/flags.h',
  'include/constants/vars.h',
  'include/constants/opponents.h',
  layoutsPath,
  groupsPath,
])

const blankProjectSchema = z.strictObject({
  map: z.string().regex(/^[A-Z][A-Za-z0-9]*$/),
  width: z.number().int().min(1).max(255),
  height: z.number().int().min(1).max(255),
  primaryTileset: z.string(),
  secondaryTileset: z.string(),
  x: z.number().int().min(0).max(127),
  y: z.number().int().min(0).max(127),
  facing: z.enum(['south', 'north', 'west', 'east']).default('south'),
})

type BlankProjectRequest = z.input<typeof blankProjectSchema>

interface BlankProjectReport {
  readonly firstMap: string
  readonly removed: {
    readonly maps: number
    readonly layouts: number
    readonly mapScripts: number
    readonly sharedScripts: readonly string[]
    readonly trainerIds: number
  }
  readonly kept: { readonly sharedScripts: readonly string[] }
  readonly slots: { readonly maps: number; readonly layouts: number; readonly localIds: number; readonly scriptLabels: number; readonly healLocations: number }
  readonly freed: { readonly flags: number; readonly vars: number }
}

class BlankProjectError extends Error {}

function isEngineCode(path: string) {
  if (path === scriptIndex) return false
  return path.startsWith('src/') || path.startsWith('include/') || path.startsWith('asm/') || /^data\/[^/]+\.s$/.test(path)
}

function displayName(name: string) {
  return name.replace(/(?<=[a-z0-9])(?=[A-Z])/g, ' ').toUpperCase()
}

class BlankProject {
  constructor(private readonly files: ProjectFiles) {}

  async create(input: BlankProjectRequest): Promise<BlankProjectReport> {
    const request = blankProjectSchema.parse(input)
    const name = mapName(request.map)
    const [primaryTileset, secondaryTileset] = [tilesetLabel(request.primaryTileset), tilesetLabel(request.secondaryTileset)]
    if (request.x >= request.width || request.y >= request.height) throw new BlankProjectError('The start position is outside the first map')
    if (await this.files.exists(mapSlotsPath)) throw new BlankProjectError('This project is already blank')
    const tilesets = await TilesetTable.load(this.files)
    if (tilesets.require(primaryTileset).secondary || !tilesets.require(secondaryTileset).secondary)
      throw new BlankProjectError('Tilesets must be one primary and one secondary')
    const suffix = upperSnake(name)
    const anchor: Anchor = {
      mapId: `MAP_${suffix}`,
      sectionId: `MAPSEC_${suffix}`,
      healId: `HEAL_LOCATION_${suffix}`,
      displayName: displayName(name),
      x: request.x,
      y: request.y,
    }

    const wiring = await EngineWiring.plan(this.files)
    const world = await RemovedWorld.read(this.files)
    const engine = await readTexts(this.files, (await textPaths(this.files)).filter(isEngineCode))
    const pruning = await ScriptPruning.plan(this.files, wordsOf(engine.values()))
    await pruning.apply(this.files)
    await world.remove(this.files, userGroup)
    await emptyWildEncounters(this.files)
    await emptyTrainers(this.files)
    await blankRegionMap(this.files, anchor)
    const healLocations = await anchorHealLocations(this.files, anchor)

    const survivors = await readTexts(
      this.files,
      (await textPaths(this.files)).filter((path) => !definitionLists.has(path)),
    )
    const words = wordsOf(survivors.values())
    const slots = await world.writeSlots(this.files, words)
    await wiring.apply(this.files)
    const trainerIds = await dropUnusedTrainerIds(this.files, words)
    const freed = await freeUnusedFlagsAndVars(this.files, words)

    const project = new Project(this.files)
    await project.createMap({
      name,
      group: userGroup,
      width: request.width,
      height: request.height,
      primaryTileset,
      secondaryTileset,
      regionSection: anchor.sectionId,
    })
    await project.setNewGame({
      mode: 'custom',
      mapName: name,
      x: request.x,
      y: request.y,
      facing: request.facing,
      respawn: anchor.healId,
      flags: [],
      variables: [],
    })

    return {
      firstMap: name,
      removed: {
        maps: world.mapCount,
        layouts: world.layoutCount - slots.layouts,
        mapScripts: pruning.mapScripts.length,
        sharedScripts: pruning.dropped,
        trainerIds,
      },
      kept: { sharedScripts: pruning.kept },
      slots: { maps: slots.maps, layouts: slots.layouts, localIds: slots.localIds, scriptLabels: pruning.stubs.size, healLocations },
      freed,
    }
  }
}

export { BlankProject, BlankProjectError, blankProjectSchema, type BlankProjectReport, type BlankProjectRequest }
