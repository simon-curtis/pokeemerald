import { z } from 'zod'
import { constantCategories } from '../project/constants'
import { eventLists, eventOf, eventsOf, eventTemplates, withEvent, withEventChanged, withoutEvent } from '../project/events'
import type { MapDocument } from '../project/maps'
import { unpackBlock } from '../project/map-bin'
import { newGameSchema } from '../project/new-game'
import { Project, ProjectError, propertyKeys } from '../project/project'
import { ScriptDocument } from '../project/scripts/document'
import { ScriptFlow } from '../project/scripts/flow'
import type { UsualMovement } from '../project/movement'
import type { UsualNeighbors } from '../project/neighbors'
import { mapScriptsPath } from '../project/scripts/library'
import type { BuildRunner } from './builds'
import type { EngineUpdates } from './engine'
import { gameProjectSchema, type GameProjects } from './projects'
import type { EditorRelease } from '../server/release'
import type { ProjectServers } from './servers'

interface Services {
  readonly project: Project
  readonly builds: BuildRunner
  readonly projects: GameProjects
  readonly servers: ProjectServers
  readonly engine: EngineUpdates
  readonly movement: UsualMovement
  readonly neighbors: UsualNeighbors
  readonly release: EditorRelease
}

interface Operation<Input extends z.ZodType, Output> {
  readonly description: string
  readonly input: Input
  readonly tool: boolean
  readonly run: (services: Services, input: z.output<Input>) => Promise<Output>
}

class StaleScriptError extends Error {
  constructor(path: string) {
    super(`${path} changed on disk since it was opened`)
  }
}

const identifier = z.string().regex(/^[A-Za-z_][A-Za-z0-9_]*$/)
const scriptPath = z.string().regex(/^data\/(maps\/[A-Za-z0-9_]+\/scripts|scripts\/[A-Za-z0-9_]+|text\/[A-Za-z0-9_]+)\.inc$/)
const coordinate = z.number().int().min(0).max(255)
const eventValue = z.union([z.string().max(200), z.number().int(), z.boolean()])
const eventRecord = z.record(identifier, eventValue)
const eventList = z.array(eventRecord).max(256)
const block = {
  metatile: z.number().int().min(0).max(1023).optional(),
  collision: z.number().int().min(0).max(3).optional(),
  elevation: z.number().int().min(0).max(15).optional(),
}
const mapInput = z.strictObject({ map: identifier })
const statement = z.strictObject({
  name: z.string().regex(/^[.A-Za-z_][A-Za-z0-9_.]*$/),
  operands: z
    .array(
      z
        .string()
        .max(400)
        .regex(/^[^\n@]*$/),
    )
    .max(32),
})
const positions = z.record(z.string().regex(/^[A-Za-z_][A-Za-z0-9_]*(\+[a-z0-9]+)?$/), z.strictObject({ x: z.number(), y: z.number() }))
const none = z.strictObject({})

function operation<Input extends z.ZodType, Output>(definition: Operation<Input, Output>) {
  return definition
}

function contentHash(text: string) {
  return new Bun.CryptoHasher('sha256').update(text).digest('hex').slice(0, 16)
}

function layoutPath(path: string) {
  return path.replace(/\.inc$/, '.layout.json')
}

async function scriptFile(project: Project, target: { path?: string; label?: string; map?: string }) {
  const library = await project.scripts()
  const path =
    target.path ?? (target.label === undefined ? undefined : library.owner(target.label)) ?? (target.map === undefined ? undefined : mapScriptsPath(target.map))
  if (path === undefined || !library.has(path)) throw new ProjectError(`No script file for ${JSON.stringify(target)}`)
  return { library, path, document: library.document(path) }
}

async function storedPositions(project: Project, path: string) {
  const sidecar = layoutPath(path)
  if (!(await project.files.exists(sidecar))) return {}
  return positions.parse(JSON.parse(await project.files.readText(sidecar)))
}

async function storePositions(project: Project, path: string, placed: z.output<typeof positions>) {
  const sidecar = layoutPath(path)
  if (Object.keys(placed).length > 0) return project.files.writeText(sidecar, `${JSON.stringify(placed, null, 2)}\n`)
  if (await project.files.exists(sidecar)) await project.files.remove(sidecar)
}

async function mapWithEvents(project: Project, name: string) {
  const view = await project.mapView(name)
  return { ...view.map, ...view.events }
}

async function saveEvents(project: Project, name: string, map: MapDocument) {
  await project.setEvents(name, eventLists(map))
}

const operations = {
  list_maps: operation({
    description: 'List every map, grouped the way the game groups them.',
    input: none,
    tool: true,
    run: async ({ project }) => (await project.groups()).groups,
  }),
  get_map: operation({
    description: 'Load a map for editing: properties, layout, cells, border, events, neighbors.',
    input: mapInput,
    tool: false,
    run: ({ project }, { map }) => project.mapView(map),
  }),
  get_layout: operation({
    description: 'Load only the layout and cells of a map.',
    input: mapInput,
    tool: false,
    run: ({ project }, { map }) => project.layoutView(map),
  }),
  describe_map: operation({
    description: 'Describe a map: properties, size, tilesets, events with their ids, connected maps, and maps sharing its layout.',
    input: mapInput,
    tool: true,
    run: async ({ project }, { map }) => {
      const view = await project.mapView(map)
      const {
        connections: _connections,
        object_events: _objects,
        warp_events: _warps,
        coord_events: _coords,
        bg_events: _backgrounds,
        places: _places,
        ...properties
      } = view.map
      return {
        properties,
        layout: view.layout,
        events: eventsOf({ ...view.map, ...view.events }).map(({ id, record }) => ({ id, ...record })),
        eventsOwner: view.eventsOwner,
        scriptsOwner: view.scriptsOwner,
        neighbors: view.neighbors,
        sharesLayoutWith: view.sharesLayoutWith,
      }
    },
  }),
  read_cells: operation({
    description: 'Read a rectangle of map cells as rows of [metatile, collision, elevation].',
    input: z.strictObject({ map: identifier, x: coordinate, y: coordinate, width: z.number().int().min(1).max(64), height: z.number().int().min(1).max(64) }),
    tool: true,
    run: async ({ project }, { map, x, y, width, height }) => {
      const view = await project.layoutView(map)
      const rows = Array.from({ length: Math.min(height, view.layout.height - y) }, (_, row) =>
        Array.from({ length: Math.min(width, view.layout.width - x) }, (_, column) => {
          const cell = unpackBlock(view.cells[(y + row) * view.layout.width + x + column])
          return [cell.metatile, cell.collision, cell.elevation]
        }),
      )
      return { x, y, rows }
    },
  }),
  paint: operation({
    description: 'Set metatile, collision or elevation on individual cells. Omitted fields keep their value.',
    input: z.strictObject({
      map: identifier,
      changes: z
        .array(z.strictObject({ x: coordinate, y: coordinate, ...block }))
        .min(1)
        .max(65536),
    }),
    tool: true,
    run: async ({ project }, { map, changes }) => {
      await project.paint(map, changes)
      return { painted: changes.length }
    },
  }),
  fill_rectangle: operation({
    description: 'Fill a rectangle of cells with one metatile, collision or elevation.',
    input: z.strictObject({
      map: identifier,
      x: coordinate,
      y: coordinate,
      width: z.number().int().min(1).max(255),
      height: z.number().int().min(1).max(255),
      ...block,
    }),
    tool: true,
    run: async ({ project }, { map, x, y, width, height, ...fill }) => {
      const changes = Array.from({ length: width * height }, (_, index) => ({ x: x + (index % width), y: y + Math.floor(index / width), ...fill }))
      await project.paint(map, changes)
      return { painted: changes.length }
    },
  }),
  set_events: operation({
    description: 'Replace all event lists of a map.',
    input: z.strictObject({
      map: identifier,
      events: z.strictObject({ object_events: eventList, warp_events: eventList, coord_events: eventList, bg_events: eventList, places: eventList }),
    }),
    tool: false,
    run: async ({ project }, { map, events }) => {
      await project.setEvents(map, events)
      return { saved: true }
    },
  }),
  place_event: operation({
    description: 'Add an event to a map from a template; values override the template fields. A place is a named tile that walk_to takes by its place_id.',
    input: z.strictObject({ map: identifier, template: z.enum(eventTemplates), x: coordinate, y: coordinate, values: eventRecord.default({}) }),
    tool: true,
    run: async ({ project }, { map, template, x, y, values }) => {
      const [edited, id] = withEvent(await mapWithEvents(project, map), template, x, y, values)
      await saveEvents(project, map, edited)
      return { id, ...eventOf(edited, id).record }
    },
  }),
  change_event: operation({
    description: 'Change fields of an existing event, addressed by the id describe_map reports (for example object:3).',
    input: z.strictObject({ map: identifier, id: z.string().regex(/^(object|warp|coord|bg|place):\d+$/), values: eventRecord }),
    tool: true,
    run: async ({ project }, { map, id, values }) => {
      const edited = withEventChanged(await mapWithEvents(project, map), id, values)
      await saveEvents(project, map, edited)
      return { id, ...eventOf(edited, id).record }
    },
  }),
  remove_event: operation({
    description: 'Remove an event. Ids of later events of the same kind shift down by one.',
    input: z.strictObject({ map: identifier, id: z.string().regex(/^(object|warp|coord|bg|place):\d+$/) }),
    tool: true,
    run: async ({ project }, { map, id }) => {
      await saveEvents(project, map, withoutEvent(await mapWithEvents(project, map), id))
      return { removed: id }
    },
  }),
  set_properties: operation({
    description: 'Change map header properties: music, weather, map type, region section, battle scene and the boolean flags.',
    input: z.strictObject({ map: identifier, properties: z.partialRecord(z.enum(propertyKeys), z.union([z.string(), z.boolean()])) }),
    tool: true,
    run: ({ project }, { map, properties }) => project.setProperties(map, properties),
  }),
  set_tilesets: operation({
    description: 'Change the primary and secondary tileset of a map layout. Affects every map sharing the layout.',
    input: z.strictObject({ map: identifier, primary: identifier, secondary: identifier }),
    tool: true,
    run: async ({ project }, { map, primary, secondary }) => {
      await project.setTilesets(map, primary, secondary)
      return { primary, secondary }
    },
  }),
  resize_map: operation({
    description:
      'Grow or crop a map by a number of cells on each side (negative crops). Events and connections on both sides are shifted. With dryRun, only reports what would happen.',
    input: z.strictObject({
      map: identifier,
      left: z.number().int().min(-255).max(255),
      top: z.number().int().min(-255).max(255),
      right: z.number().int().min(-255).max(255),
      bottom: z.number().int().min(-255).max(255),
      outside: z.enum(['reject', 'remove']).default('reject'),
      dryRun: z.boolean().default(false),
    }),
    tool: true,
    run: ({ project }, { map, dryRun, ...request }) => (dryRun ? project.planResize(map, request) : project.resize(map, request)),
  }),
  create_map: operation({
    description: 'Create a map with its own layout, an empty script file, and its entries in the group table and script includes.',
    input: z.strictObject({
      name: identifier,
      group: identifier,
      width: z.number().int().min(1).max(255),
      height: z.number().int().min(1).max(255),
      primaryTileset: identifier,
      secondaryTileset: identifier,
    }),
    tool: true,
    run: ({ project }, input) => project.createMap(input),
  }),
  remove_map: operation({
    description: 'Delete a map and everything created with it. Refused while other maps connect or warp to it.',
    input: mapInput,
    tool: true,
    run: async ({ project }, { map }) => {
      await project.removeMap(map)
      return { removed: map }
    },
  }),
  list_projects: operation({
    description: 'List the game projects made from this engine, each on its own branch and worktree.',
    input: none,
    tool: true,
    run: ({ projects }) => projects.list(),
  }),
  create_project: operation({
    description:
      'Start a blank game as a new branch and worktree: every existing map, map script, trainer, wild encounter and story flag is removed, the engine keeps building, and a new game starts on one empty first map.',
    input: gameProjectSchema,
    tool: true,
    run: ({ projects }, input) => projects.create(input),
  }),
  open_project: operation({
    description: 'Start the map builder for a game project, or find the one already running, and return its address.',
    input: z.strictObject({ name: z.string().min(1) }),
    tool: true,
    run: async ({ projects, servers }, { name }) => ({ url: await servers.open((await projects.find(name)).path) }),
  }),
  engine_status: operation({
    description: 'Fetch the engine branch this project follows and report how many commits the project is behind it, with their subjects.',
    input: none,
    tool: true,
    run: ({ engine }) => engine.status(),
  }),
  update_engine: operation({
    description:
      'Fast-forward this project to the newest commit of the engine branch it follows. Refuses when the project has commits of its own. A supervised editor rebuilds and restarts itself when the update changes it.',
    input: none,
    tool: true,
    run: async ({ engine, release }) => {
      const updated = await engine.update()
      return { ...updated, restarting: updated.editorChanged && (await release.apply()) }
    },
  }),
  list_tilesets: operation({
    description: 'List tileset labels, split into primary and secondary.',
    input: none,
    tool: true,
    run: async ({ project }) => {
      const all = (await project.tilesets()).all
      return {
        primary: all.filter((tileset) => !tileset.secondary).map((tileset) => tileset.label),
        secondary: all.filter((tileset) => tileset.secondary).map((tileset) => tileset.label),
      }
    },
  }),
  combine_tiles: operation({
    description:
      "Redraw tiles on other ground: for each pair, the top tile keeps what it draws over its own backdrop and takes the ground tile's ground in place of that backdrop. Returns one metatile per pair, adding tiles to the map's secondary tileset when no such tile exists; a pair that cannot be combined returns its top tile.",
    input: z.strictObject({
      map: identifier,
      pairs: z
        .array(z.strictObject({ top: z.number().int().min(0).max(1023), ground: z.number().int().min(0).max(1023) }))
        .min(1)
        .max(4096),
    }),
    tool: true,
    run: ({ project, movement }, { map, pairs }) => project.combineTiles(map, pairs, movement),
  }),
  get_atlas: operation({
    description: 'Describe the metatile atlas of a tileset pair.',
    input: z.strictObject({ primary: identifier, secondary: z.string().regex(/^[A-Za-z0-9_]+$/) }),
    tool: false,
    run: async ({ project, movement, neighbors }, { primary, secondary }) => {
      const atlas = await project.atlas(primary, secondary)
      const usual = movement.forPair(primary, secondary, atlas.metatileCounts[1])
      for (const [made, { top }] of Object.entries(await project.combinedTiles(secondary))) usual[Number(made)] = usual[top]
      return {
        metatileCounts: atlas.metatileCounts,
        behaviors: atlas.behaviors,
        overhead: atlas.overhead,
        movement: usual,
        neighbors: neighbors.forPair(primary, secondary),
        version: new Bun.CryptoHasher('sha256').update(atlas.png).digest('hex').slice(0, 16),
      }
    },
  }),
  list_sprites: operation({
    description: 'List object event graphics with their frame size.',
    input: none,
    tool: false,
    run: async ({ project }) => (await project.sprites()).all,
  }),
  search_constants: operation({
    description: `Search game constants by category (${constantCategories.join(', ')}) or the special categories maps, labels, specials, truths and stringVariables.`,
    input: z.strictObject({
      category: z.enum([...constantCategories, 'maps', 'labels', 'specials', 'truths', 'stringVariables']),
      query: z.string().max(100).default(''),
      limit: z.number().int().min(1).max(2000).default(50),
    }),
    tool: true,
    run: async ({ project }, { category, query, limit }) => {
      const needle = query.toLowerCase()
      const matching = (names: readonly string[]) => names.filter((name) => name.toLowerCase().includes(needle)).slice(0, limit)
      if (category === 'maps') return matching(await project.mapIdentifiers())
      if (category === 'labels') return matching(await allLabels(project))
      if (category === 'specials') return matching(await specials(project))
      if (category === 'truths') return matching(['TRUE', 'FALSE'])
      if (category === 'stringVariables') return matching(['STR_VAR_1', 'STR_VAR_2', 'STR_VAR_3'])
      return (await project.constants()).search(category, query, limit)
    },
  }),
  list_macros: operation({
    description: 'List script commands and movement actions with their parameters.',
    input: none,
    tool: true,
    run: async ({ project }) => (await project.macros()).all.filter((macro) => macro.family !== 'assembler'),
  }),
  get_script: operation({
    description: 'Load a script file by path, by a label it defines, or by map name.',
    input: z.strictObject({ path: scriptPath.optional(), label: identifier.optional(), map: identifier.optional() }),
    tool: false,
    run: async ({ project }, target) => {
      const { path, document } = await scriptFile(project, target)
      const text = document.print()
      return { path, text, version: contentHash(text), positions: await storedPositions(project, path) }
    },
  }),
  resolve_labels: operation({
    description: 'Report which script file defines each of the given labels.',
    input: z.strictObject({ labels: z.array(identifier).max(5000) }),
    tool: false,
    run: async ({ project }, { labels }) => {
      const library = await project.scripts()
      return Object.fromEntries(labels.flatMap((label) => (library.owner(label) === undefined ? [] : [[label, library.owner(label)!]])))
    },
  }),
  save_script: operation({
    description: 'Write a whole script file, refusing if it changed on disk since the given version.',
    input: z.strictObject({ path: scriptPath, text: z.string().max(2_000_000), version: z.string(), positions: positions.optional() }),
    tool: false,
    run: async ({ project }, { path, text, version, positions: placed }) => {
      const { library, document } = await scriptFile(project, { path })
      if (contentHash(document.print()) !== version) throw new StaleScriptError(path)
      const next = ScriptDocument.parse(text)
      const clash = next.labels.find((label, index) => next.labels.indexOf(label) !== index || (library.owner(label) ?? path) !== path)
      if (clash) throw new ProjectError(`${clash} is already defined`)
      await library.save(project.files, path, next)
      if (placed) await storePositions(project, path, placed)
      return { version: contentHash(text) }
    },
  }),
  read_script: operation({
    description: 'Read the script reachable from a label: its sections in file order, the text and movement data they use, and labels defined in other files.',
    input: z.strictObject({ label: identifier }),
    tool: true,
    run: async ({ project }, { label }) => {
      const { library, path, document } = await scriptFile(project, { label })
      const reach = new ScriptFlow(document, path, await project.macros(), library.owner).reach(label)
      const source = (name: string) => {
        const { start, bodyEnd } = document.section(name)
        return document.lines
          .slice(start, bodyEnd)
          .map((line) => line.raw)
          .join('\n')
      }
      return {
        path,
        sections: [...reach.blocks, ...reach.attachments].map((block) => ({ label: block.label, kind: block.kind, source: source(block.label) })),
        external: reach.external.map((reference) => ({ label: reference.label, path: reference.path })),
      }
    },
  }),
  write_section: operation({
    description:
      'Create or replace one labelled section of a script file. Every other line of the file is left byte for byte as it is. New sections need a map or path to live in.',
    input: z.strictObject({
      label: identifier,
      statements: z.array(statement).max(500),
      global: z.boolean().default(true),
      map: identifier.optional(),
      path: scriptPath.optional(),
      after: identifier.optional(),
    }),
    tool: true,
    run: async ({ project }, { label, statements, global, map, path: requested, after }) => {
      const library = await project.scripts()
      const { path, document } = await scriptFile(project, { label: library.owner(label) === undefined ? undefined : label, path: requested, map })
      const catalog = await project.macros()
      const unknown = statements.find((each) => !each.name.startsWith('.') && !catalog.accepts(each.name, each.operands.length))
      if (unknown) throw new ProjectError(`${unknown.name} does not take ${unknown.operands.length} operands`)
      const position = document.has(label) ? document.sections[document.sections.indexOf(document.section(label)) - 1]?.label.name : after
      const base = document.has(label) ? document.withoutSection(label) : document
      const next = base.withSection({ label, global, statements, ...(position !== undefined && base.has(position) ? { after: position } : {}) })
      await library.save(project.files, path, next)
      return { path, label }
    },
  }),
  set_text: operation({
    description: 'Replace the text of a text label. Use the game escapes: \\n new line, \\l scroll, \\p new page, and end with $.',
    input: z.strictObject({
      label: identifier,
      text: z
        .string()
        .max(4000)
        .regex(/^[^"\n]*\$$/),
    }),
    tool: true,
    run: async ({ project }, { label, text }) => {
      const { library, path, document } = await scriptFile(project, { label })
      await library.save(project.files, path, document.withText(label, text))
      return { path, label }
    },
  }),
  remove_section: operation({
    description: 'Delete one labelled section from its script file.',
    input: z.strictObject({ label: identifier }),
    tool: true,
    run: async ({ project }, { label }) => {
      const { library, path, document } = await scriptFile(project, { label })
      await library.save(project.files, path, document.withoutSection(label))
      return { path, removed: label }
    },
  }),
  rename_label: operation({
    description: 'Rename a script label everywhere: its definition, every script that references it, and every map event that runs it.',
    input: z.strictObject({ label: identifier, replacement: identifier }),
    tool: true,
    run: async ({ project }, { label, replacement }) => {
      await project.renameLabel(label, replacement)
      return { label: replacement }
    },
  }),
  get_new_game: operation({
    description: 'Read where a new game starts and which flags and variables it sets.',
    input: none,
    tool: true,
    run: ({ project }) => project.newGame.read(),
  }),
  set_new_game: operation({
    description: 'Set where a new game starts (custom mode) or restore the original opening (default mode). Takes effect after a rebuild.',
    input: z.strictObject({ settings: newGameSchema }),
    tool: true,
    run: ({ project }, { settings }) => project.setNewGame(settings),
  }),
  build: operation({
    description:
      'Build the ROM with make. Returns when the build ends, or at once with wait off. With skipIntro the game boots straight into the saved game, or into a new game when there is none.',
    input: z.strictObject({ wait: z.boolean().default(true), skipIntro: z.boolean().default(false) }),
    tool: true,
    run: async ({ builds }, { wait, skipIntro }) => {
      builds.start(skipIntro)
      const state = wait ? await builds.finished() : builds.state
      return { status: state.status, lines: state.lines.slice(-60) }
    },
  }),
  stop_build: operation({
    description: 'Stop the running build.',
    input: none,
    tool: true,
    run: async ({ builds }) => ({ status: builds.stop().status }),
  }),
  build_state: operation({
    description: 'Report the state and recent output of the last build.',
    input: none,
    tool: true,
    run: async ({ builds }) => ({ status: builds.state.status, lines: builds.state.lines.slice(-200) }),
  }),
}

async function specials(project: Project) {
  const path = 'data/specials.inc'
  if (!(await project.files.exists(path))) return []
  return [...(await project.files.readText(path)).matchAll(/^\s*def_special\s+(\w+)/gm)].map((match) => match[1])
}

async function allLabels(project: Project) {
  const library = await project.scripts()
  return library.paths.flatMap((path) => library.document(path).labels)
}

type OperationName = keyof typeof operations
type OperationInput<Name extends OperationName> = z.input<(typeof operations)[Name]['input']>
type OperationOutput<Name extends OperationName> = Awaited<ReturnType<(typeof operations)[Name]['run']>>

const operationNames = Object.keys(operations) as OperationName[]

async function perform(services: Services, name: OperationName, input: unknown): Promise<unknown> {
  const selected: Operation<z.ZodType, unknown> = operations[name]
  return selected.run(services, selected.input.parse(input))
}

export { operationNames, operations, perform, StaleScriptError, type OperationInput, type OperationName, type OperationOutput, type Services }
