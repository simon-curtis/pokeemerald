import { useShortcut } from '@ui-sdk/react/shortcuts'
import {
  IconArrowBackUp,
  IconArrowForwardUp,
  IconBolt,
  IconBorderAll,
  IconBrush,
  IconBucketDroplet,
  IconColorPicker,
  IconHandStop,
  IconHash,
  IconMoon,
  IconPointer,
  IconRectangle,
  IconSquareRoundedPlus,
  IconStack2,
  IconSun,
  IconUsers,
  IconWall,
  IconZoomIn,
  IconZoomOut,
  IconZoomScan,
  IconCategory,
  IconCommand,
  IconHammer,
  IconRefresh,
  IconMap2,
  IconDownload,
  IconPlayerPlay,
  IconPlayerSkipForward,
  IconPlayerStop,
  IconTerminal2,
} from '@tabler/icons-react'
import { Menu, MenuContent, MenuContextTrigger } from '@ui-sdk/react/menu'
import { Toggle, ToggleGroup } from '@ui-sdk/react/toggle'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { connectAgent } from '../app/agent'
import { call, listen, signOut, visitor, type Visitor, restarted, announce, type Peer } from '../app/api'
import { useEngine } from '../app/engine'
import { useBuild } from '../app/builds'
import { forgetAtlases, sprites as loadSprites, type SpriteSize } from '../app/graphics'
import { appearance, persisted, testing, usePersisted } from '../app/preferences'
import { eventOf, eventsOf, eventTemplates, withEvent, withEventChanged, withEventsMoved, withoutEvent, type EventTemplate } from '../project/events'
import { CommandPalette, type CommandSection } from '../ui/command'
import { Log } from '../ui/log'
import { ActionItems, ActionMenu, run, type Action } from '../ui/menus'
import { Notices, reported, toast } from '../ui/notices'
import { Bar, BarButton, BarChoice, BarGroup, BarSeparator, BarSwitches, type Choice } from '../ui/toolbar'
import { Panel, PanelHandle, Panels } from '../ui/panels'
import { button, control, popup, primaryButton } from '../ui/styles'
import { NewGameDialog, NewMapDialog, RemoveMapDialog, TilesetsDialog } from './dialogs'
import { CharacterPicker } from './character-picker'
import { EventPanel, scriptUrl } from './event-panel'
import { MapPanel } from './map-panel'
import { MapsPanel, mapUrl, type Groups } from './maps-panel'
import { NewProjectDialog, OpenProjectDialog } from './project-dialogs'
import { MapCanvas, type TileMapApi } from './canvas'
import { allLayers, copied, layerValue, type CellChange, type Region, type Stamp } from './cells'
import { neighborRules } from './ground'
import { cleared, lifted, type Shift } from './lift'
import { TilePalette, type PaletteFilter } from './palette'
import type { Overlay } from './render'
import { brushFrom, collisionNames, elevationName, movementStamp, paintedLayers, startingBrush, usualMovementChanges, withUsualMovement } from './movement'
import { GameWindow } from './game-window'
import { MovementPanel } from './movement-panel'
import { PeerAvatars } from './peers'
import { MapSession } from './session'
import type { Cell, Tool } from './tile-map'

const icon = { size: 18, stroke: 2 }
const tools: readonly Choice<Tool>[] = [
  { value: 'select', label: 'Select', shortcut: 'v', icon: <IconPointer {...icon} /> },
  { value: 'pencil', label: 'Pencil', shortcut: 'b', icon: <IconBrush {...icon} /> },
  { value: 'rectangle', label: 'Rectangle', shortcut: 'r', icon: <IconRectangle {...icon} /> },
  { value: 'fill', label: 'Fill', shortcut: 'g', icon: <IconBucketDroplet {...icon} /> },
  { value: 'pick', label: 'Eyedropper', shortcut: 'i', icon: <IconColorPicker {...icon} /> },
  { value: 'place', label: 'Place event', shortcut: 'o', icon: <IconSquareRoundedPlus {...icon} /> },
  { value: 'pan', label: 'Pan', shortcut: 'h', icon: <IconHandStop {...icon} /> },
]
type Mode = 'tiles' | 'movement' | 'characters' | 'events'
type Shown = 'grid' | 'movement' | 'ids' | 'behaviors' | 'events'

const modeLabel = (text: string, glyph: ReactNode) => (
  <>
    {glyph}
    <span className="pr-1 text-xs font-medium">{text}</span>
  </>
)
const modes: readonly Choice<Mode>[] = [
  { value: 'tiles', label: 'Paint tiles', shortcut: '1', icon: modeLabel('Tiles', <IconStack2 {...icon} />) },
  { value: 'movement', label: 'Paint where the player can walk', shortcut: '2', icon: modeLabel('Movement', <IconWall {...icon} />) },
  { value: 'characters', label: 'Place and edit characters', shortcut: '3', icon: modeLabel('Characters', <IconUsers {...icon} />) },
  { value: 'events', label: 'Place and edit warps, triggers and signs', shortcut: '4', icon: modeLabel('Events', <IconBolt {...icon} />) },
]
const modeTools: Readonly<Record<Mode, readonly Tool[]>> = {
  tiles: ['select', 'pencil', 'rectangle', 'fill', 'pick', 'pan'],
  movement: ['select', 'pencil', 'rectangle', 'fill', 'pick', 'pan'],
  characters: ['select', 'place', 'pan'],
  events: ['select', 'place', 'pan'],
}
const modeTool: Readonly<Record<Mode, Tool>> = { tiles: 'pencil', movement: 'pencil', characters: 'select', events: 'select' }
const placingModes: readonly Mode[] = ['characters', 'events']
const shownChoices: readonly Choice<Shown>[] = [
  { value: 'grid', label: 'Grid', shortcut: "'", icon: <IconBorderAll {...icon} /> },
  { value: 'movement', label: 'Movement overlay', icon: <IconWall {...icon} /> },
  { value: 'ids', label: 'Metatile ids', icon: <IconHash {...icon} /> },
  { value: 'behaviors', label: 'Behaviors', icon: <IconCategory {...icon} /> },
  { value: 'events', label: 'Characters and event markers', icon: <IconUsers {...icon} /> },
]

const testChoices: readonly Choice<'skipIntro'>[] = [
  { value: 'skipIntro', label: 'Build and Play skip the intro and start in the game', icon: <IconPlayerSkipForward {...icon} /> },
]

const view = persisted('map-builder.view', {
  shown: ['grid', 'events'] as Shown[],
  paletteFilter: 'all' as PaletteFilter,
  paletteZoom: 2,
})

const requestedMap = new URLSearchParams(location.search).get('map')

function useSession(name: string | null) {
  const [session, setSession] = useState<MapSession | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  useEffect(() => {
    if (!name) return
    let current = true
    MapSession.open(name).then(
      (opened) => current && setSession(opened),
      (error: Error) => current && setFailure(error.message),
    )
    return () => void (current = false)
  }, [name])
  return { session, failure }
}

type Dialog = 'new-map' | 'tilesets' | 'remove-map' | 'new-game' | 'new-project' | 'projects' | null

const templateChoices = eventTemplates.filter((template) => template !== 'object').map((template) => ({ value: template, label: template.replace('_', ' ') }))
const paletteFilters: readonly Choice<PaletteFilter>[] = (['all', 'primary', 'secondary', 'used'] as const).map((value) => ({
  value,
  label: `Show ${value} metatiles`,
  icon: <span className="px-1 text-xs capitalize">{value}</span>,
}))
const paintingChoices: readonly Choice<'ground'>[] = [
  {
    value: 'ground',
    label: 'Keep the ground underneath: a roof or object painted here is redrawn on the ground it covers',
    icon: <span className="px-1 text-xs">On ground</span>,
  },
]
const paletteZooms: readonly Choice<'1' | '2' | '3'>[] = (['1', '2', '3'] as const).map((value) => ({
  value,
  label: `Palette zoom ${value}×`,
  icon: <span className="px-1 text-xs">{value}×</span>,
}))

function Editor({ session, groups, sprites }: { session: MapSession; groups: Groups; sprites: Readonly<Record<string, SpriteSize>> }) {
  const state = useSyncExternalStore(session.subscribe, session.state)
  const preferences = usePersisted(view)
  const { theme } = usePersisted(appearance)
  const [tool, setTool] = useState<Tool>('select')
  const [mode, setMode] = useState<Mode>('tiles')
  const [movement, setMovement] = useState(startingBrush)
  const [settings, setSettings] = useState(false)
  const [metatiles, setMetatiles] = useState<Stamp>({ width: 1, height: 1, cells: [1] })
  const [onGround, setOnGround] = useState(false)
  const [clipboard, setClipboard] = useState<Stamp | null>(null)
  const [template, setTemplate] = useState<EventTemplate>('warp')
  const [character, setCharacter] = useState('OBJ_EVENT_GFX_BOY_1')
  const [selected, setSelected] = useState<string | null>(null)
  const [region, setRegion] = useState<Region | null>(null)
  const [frame, setFrame] = useState<Region | null>(null)
  const [cursor, setCursor] = useState<Cell | null>(null)
  const [dialog, setDialog] = useState<Dialog>(null)
  const [palette, setPalette] = useState(false)
  const [logShown, setLogShown] = useState(false)
  const [game, setGame] = useState(0)
  const [projects, setProjects] = useState<readonly { name: string }[]>([])
  const [signedIn, setSignedIn] = useState<Visitor | null>(null)
  const boot = useRef('')
  const [peers, setPeers] = useState<readonly Peer[]>([])
  const api = useRef<TileMapApi>(null)
  const build = useBuild((finished) =>
    finished.status === 'succeeded'
      ? toast.success('Build succeeded')
      : finished.status === 'failed'
        ? toast.error('Build failed', { description: finished.lines.at(-1) })
        : undefined,
  )

  const stamp = useMemo<Stamp>(
    () => clipboard ?? (mode === 'movement' ? movementStamp(movement) : withUsualMovement(metatiles, state.atlas.movement)),
    [clipboard, mode, movement, metatiles, state.atlas],
  )
  const facts = useMemo(() => ({ ...state.atlas, neighbors: neighborRules(state.atlas.neighbors) }), [state.atlas])
  const activeLayers = !clipboard && mode === 'movement' ? paintedLayers(movement) : allLayers
  const overlays: Overlay[] = [
    ...preferences.shown.filter((shown): shown is 'grid' | 'ids' | 'behaviors' => shown === 'grid' || shown === 'ids' || shown === 'behaviors'),
    ...(mode === 'movement' || preferences.shown.includes('movement') ? (['movement'] as const) : []),
  ]
  const availableTools = tools.filter((choice) => modeTools[mode].includes(choice.value))
  const grid = { width: state.view.layout.width, height: state.view.layout.height, cells: state.cells }
  const selectedEvent = useMemo(() => {
    try {
      return selected ? eventOf(session.map, selected) : null
    } catch {
      return null
    }
  }, [selected, state.events])
  const selectedCharacter = selectedEvent?.kind === 'object' ? selectedEvent : null
  const placeAnother = () => {
    setSelected(null)
    setTool('place')
  }
  const script = selectedEvent && typeof selectedEvent.record.script === 'string' && selectedEvent.record.script !== 'NULL' ? selectedEvent.record.script : null
  const building = build.status === 'running'

  const pickBrush = (next: Stamp) => {
    setClipboard(null)
    setMetatiles(next)
  }
  const closeSettings = () => {
    setSettings(false)
    setFrame(null)
  }
  const changeMode = (next: Mode) => {
    setMode(next)
    closeSettings()
    if (!modeTools[next].includes(tool)) setTool(modeTool[next])
  }
  const chooseTool = (next: Tool) => modeTools[mode].includes(next) && setTool(next)
  const select = (id: string | null) => {
    setSelected(id)
    if (id) changeMode(id.startsWith('object:') ? 'characters' : 'events')
  }
  const copyRegion = () => region && setClipboard(copied(grid, region))
  const clearRegion = () => region && session.paint(cleared(grid, region, facts, state.beneath))
  const paint = (changes: readonly CellChange[]) => {
    if (!onGround || mode !== 'tiles') return session.paint(changes)
    void reported(session.onGround(changes)).then((redrawn) => redrawn && session.paint(redrawn))
  }
  const moveRegion = (from: Region, shift: Shift, changes: readonly CellChange[]) => {
    const standing = (session.map.shared_events_map === undefined ? eventsOf(session.map) : []).map(({ id, record }) => ({
      id,
      x: Number(record.x),
      y: Number(record.y),
    }))
    const { carried, bystanders } = lifted(standing, from, shift, state.bystanders)
    if (carried.length === 0) return session.moveTiles(from, shift, changes, null, bystanders)
    const { object_events, warp_events, coord_events, bg_events } = withEventsMoved(session.map, carried, shift.dx, shift.dy)
    session.moveTiles(from, shift, changes, { object_events, warp_events, coord_events, bg_events }, bystanders)
  }
  const paste = () => {
    if (!clipboard) return
    changeMode('tiles')
    setTool('pencil')
  }
  const removeSelected = () => {
    if (!selected) return clearRegion()
    session.editEvents((map) => withoutEvent(map, selected))
    setSelected(null)
  }
  const place = (cell: Cell) => {
    let placed: string | null = null
    session.editEvents((map) => {
      const [next, id] = mode === 'characters' ? withEvent(map, 'object', cell.x, cell.y, { graphics_id: character }) : withEvent(map, template, cell.x, cell.y)
      placed = id
      return next
    })
    setTool('select')
    select(placed)
  }
  const engine = useEngine()
  const engineBehind = engine.status?.behind ?? 0
  const commitCount = (count: number) => `${count} new engine ${count === 1 ? 'commit' : 'commits'}`
  const updateEngine = () =>
    void engine.update().then(
      (updated) => {
        if (updated.restarting) {
          toast.info(`Engine updated: ${commitCount(updated.applied)}`, { description: 'The editor is restarting and will reload by itself.' })
          return void restarted(boot.current).then(() => location.reload())
        }
        if (updated.editorChanged)
          return toast.info(`Engine updated: ${commitCount(updated.applied)}`, { description: 'The editor itself changed too: restart its server to load it.' })
        toast.success(`Engine updated: ${commitCount(updated.applied)}`)
      },
      (error: Error) => toast.error('Engine not updated', { description: error.message }),
    )
  const { skipIntro } = usePersisted(testing)
  const startBuild = () => {
    setLogShown(true)
    void call('build', { wait: false, skipIntro }).catch((error: Error) => toast.error(error.message))
  }
  const play = () => setGame((shown) => shown + 1)
  const download = async () => {
    const built = await call('build', { wait: true, skipIntro: false }).catch((error: Error) => void toast.error(error.message))
    if (built?.status !== 'succeeded') return
    const link = Object.assign(document.createElement('a'), { href: '/api/rom.gba', download: 'pokeemerald.gba' })
    link.click()
  }
  const leave = (url: string) => void session.leave(url)
  const openProject = (name: string) => {
    toast.info(`Opening ${name}…`)
    void reported(call('open_project', { name })).then((started) => started && leave(started.url))
  }
  const toggleTheme = () => appearance.set({ theme: theme === 'dark' ? 'light' : 'dark' })

  const applyUsualMovement = () => {
    const changes = usualMovementChanges(state.cells, state.atlas.movement)
    if (changes.length === 0) return void toast.info('Every tile already has its usual movement')
    session.paint(changes)
    toast.success(`Movement set on ${changes.length} ${changes.length === 1 ? 'tile' : 'tiles'}`, { description: 'Undo puts it back.' })
  }

  const mapActions: readonly Action[] = [
    { value: 'new-map', label: 'New map…', run: () => setDialog('new-map') },
    { value: 'tilesets', label: 'Change tilesets…', run: () => setDialog('tilesets') },
    { value: 'settings', label: 'Map settings and size…', run: () => setSettings(true) },
    { value: 'usual-movement', label: 'Give every tile its usual movement', run: applyUsualMovement },
    { value: 'scripts', label: 'Open map scripts', run: () => leave(`script.html?map=${state.view.scriptsOwner}`) },
    { value: 'new-game', label: 'New game settings…', separated: true, run: () => setDialog('new-game') },
    { value: 'new-project', label: 'New project…', separated: true, run: () => setDialog('new-project') },
    { value: 'projects', label: 'Open project…', run: () => setDialog('projects') },
    { value: 'remove-map', label: 'Remove map…', separated: true, destructive: true, run: () => setDialog('remove-map') },
    ...(signedIn ? [{ value: 'sign-out', label: `Sign out ${signedIn.user}`, separated: true, run: () => void signOut() }] : []),
  ]
  const editActions: readonly Action[] = [
    { value: 'undo', label: 'Undo', shortcut: 'mod+z', disabled: !state.canUndo, run: () => session.undo() },
    { value: 'redo', label: 'Redo', shortcut: 'mod+shift+z', disabled: !state.canRedo, run: () => session.redo() },
    { value: 'copy', label: 'Copy tiles', shortcut: 'mod+c', disabled: !region, separated: true, run: () => void copyRegion() },
    { value: 'cut', label: 'Cut tiles', shortcut: 'mod+x', disabled: !region, run: () => (copyRegion(), clearRegion()) },
    { value: 'paste', label: 'Paste tiles', shortcut: 'mod+v', disabled: !clipboard, run: paste },
    { value: 'clear', label: 'Clear tiles', disabled: !region, run: clearRegion },
    { value: 'open-script', label: 'Open event script', disabled: !script, separated: true, run: () => script && leave(scriptUrl(script)) },
    { value: 'delete-event', label: 'Delete event', shortcut: 'delete', destructive: true, disabled: !selected, run: removeSelected },
  ]
  const commands: readonly CommandSection[] = [
    {
      label: 'Commands',
      entries: [
        ...modes.map((choice) => ({
          value: `mode:${choice.value}`,
          label: `Mode: ${choice.label}`,
          shortcut: choice.shortcut,
          run: () => changeMode(choice.value),
        })),
        ...availableTools.map((choice) => ({
          value: `tool:${choice.value}`,
          label: `Tool: ${choice.label}`,
          shortcut: choice.shortcut?.toUpperCase(),
          run: () => setTool(choice.value),
        })),
        ...[...mapActions, ...editActions]
          .filter((action) => !action.disabled)
          .map((action) => ({ value: action.value, label: action.label, run: action.run })),
        ...(engineBehind > 0 ? [{ value: 'update-engine', label: 'Update engine', run: updateEngine }] : []),
        { value: 'build', label: 'Build ROM', run: startBuild },
        { value: 'play', label: 'Build and play', run: play },
        { value: 'download', label: 'Build and download the ROM', run: () => void download() },
        { value: 'fit', label: 'Fit map to view', run: () => void api.current?.fitMap() },
        { value: 'theme', label: 'Toggle theme', run: toggleTheme },
        {
          value: 'intro',
          label: skipIntro ? 'Play the intro in test builds' : 'Skip the intro in test builds',
          run: () => testing.set({ skipIntro: !skipIntro }),
        },
        { value: 'log', label: 'Toggle build log', run: () => setLogShown((shown) => !shown) },
      ],
    },
    {
      label: 'Projects',
      entries: projects.map((project) => ({ value: `project:${project.name}`, label: `Open project: ${project.name}`, run: () => openProject(project.name) })),
    },
    {
      label: 'Maps',
      entries: groups.flatMap((entry) => entry.maps.map((map) => ({ value: `map:${map}`, label: map, run: () => leave(mapUrl(map)) }))),
    },
  ]

  for (const choice of tools) useShortcut(choice.shortcut!, () => chooseTool(choice.value), { description: choice.label })
  for (const choice of modes) useShortcut(choice.shortcut!, () => changeMode(choice.value), { description: choice.label })
  useShortcut('mod+z', () => session.undo(), { description: 'Undo', allowInInput: false })
  useShortcut('mod+shift+z mod+y', () => session.redo(), { description: 'Redo', allowInInput: false })
  useShortcut('mod+c', copyRegion, { description: 'Copy tiles', allowInInput: false, when: () => region !== null })
  useShortcut('mod+x', () => (copyRegion(), clearRegion()), { description: 'Cut tiles', allowInInput: false, when: () => region !== null })
  useShortcut('mod+v', paste, { description: 'Paste tiles', allowInInput: false, when: () => clipboard !== null })
  useShortcut('delete backspace', removeSelected, { description: 'Delete event or clear tiles' })
  useShortcut('mod+k', () => setPalette(true), { description: 'Command palette' })
  useShortcut('mod+b', startBuild, { description: 'Build ROM' })

  useEffect(() => connectAgent(`map ${session.name}`), [session])
  useEffect(
    () =>
      void visitor().then((who) => {
        boot.current = who.boot
        setSignedIn(who.signedIn ? who : null)
      }),
    [],
  )
  useEffect(() => void call('list_projects', {}).then((listed) => setProjects(listed.projects.filter((project) => !project.current))), [])
  useEffect(
    () =>
      listen({
        presence: setPeers,
        edit: (edit) => session.receive(edit),
        change: (change) => {
          if (change.live === session.name || !session.depends(change.path)) return
          if (!change.path.startsWith('data/tilesets/')) return void session.reload()
          forgetAtlases()
          void session.refreshAtlas()
        },
      }),
    [session],
  )
  useEffect(() => announce({ page: 'map', map: session.name, mode, ...(cursor ? { x: cursor.x, y: cursor.y } : {}) }), [session, mode, cursor?.x, cursor?.y])
  useEffect(() => {
    if (!state.saving) return
    const guard = (event: BeforeUnloadEvent) => event.preventDefault()
    addEventListener('beforeunload', guard)
    return () => removeEventListener('beforeunload', guard)
  }, [state.saving])
  useEffect(() => void (state.failure && toast.error('Change not saved', { description: state.failure })), [state.failure])

  const cell = cursor && state.cells[cursor.y * grid.width + cursor.x]
  return (
    <div className="flex h-full flex-col">
      <Bar label="Map tools">
        <ActionMenu label="Map" icon={<IconMap2 {...icon} />} actions={mapActions} />
        <ActionMenu label="Edit" actions={editActions} />
        <BarSeparator />
        <BarChoice label="Mode" value={mode} choices={modes} onValueChange={changeMode} />
        <BarSeparator />
        <BarChoice label="Tool" value={tool} choices={availableTools} onValueChange={setTool} />
        <BarSeparator />
        <BarGroup>
          <BarButton label="Undo" shortcut="ctrl z" icon={<IconArrowBackUp {...icon} />} disabled={!state.canUndo} onPress={() => session.undo()} />
          <BarButton label="Redo" shortcut="ctrl shift z" icon={<IconArrowForwardUp {...icon} />} disabled={!state.canRedo} onPress={() => session.redo()} />
        </BarGroup>
        <BarSeparator />
        <BarGroup>
          <BarButton label="Zoom out" shortcut="-" icon={<IconZoomOut {...icon} />} onPress={() => api.current?.zoomBy(1 / 1.5)} />
          <BarButton label="Zoom in" shortcut="+" icon={<IconZoomIn {...icon} />} onPress={() => api.current?.zoomBy(1.5)} />
          <BarButton label="Fit map" shortcut="0" icon={<IconZoomScan {...icon} />} onPress={() => api.current?.fitMap()} />
        </BarGroup>
        <BarSeparator />
        <BarSwitches label="Shown on the map" value={preferences.shown} choices={shownChoices} onValueChange={(shown) => view.set({ shown })} />
        <span className="flex-1" />
        <PeerAvatars peers={peers} onVisit={(peer) => peer.map && peer.map !== session.name && leave(mapUrl(peer.map))} />
        {engineBehind > 0 && (
          <BarButton
            label={`${commitCount(engineBehind)}: ${engine.status?.incoming[0]}`}
            icon={<IconRefresh {...icon} />}
            text="Update engine"
            tone="primary"
            onPress={updateEngine}
          />
        )}
        <BarButton label="Build ROM" shortcut="ctrl b" icon={<IconHammer {...icon} />} text="Build" tone="raised" disabled={building} onPress={startBuild} />
        <BarButton label="Build and play" icon={<IconPlayerPlay {...icon} />} text="Play" tone="primary" onPress={play} />
        <BarSwitches
          label="Test builds"
          value={skipIntro ? ['skipIntro'] : []}
          choices={testChoices}
          onValueChange={(on) => testing.set({ skipIntro: on.includes('skipIntro') })}
        />
        <BarButton
          label="Build and download the ROM"
          icon={<IconDownload {...icon} />}
          text="Download"
          tone="raised"
          disabled={building}
          onPress={() => void download()}
        />
        <BarGroup>
          <BarButton label="Stop" icon={<IconPlayerStop {...icon} />} disabled={!building} onPress={() => void call('stop_build', {})} />
          <BarButton label="Build log" icon={<IconTerminal2 {...icon} />} onPress={() => setLogShown((shown) => !shown)} />
        </BarGroup>
        <BarSeparator />
        <BarGroup>
          <BarButton label="Command palette" shortcut="ctrl k" icon={<IconCommand {...icon} />} onPress={() => setPalette(true)} />
          <BarButton
            label={theme === 'dark' ? 'Light theme' : 'Dark theme'}
            icon={theme === 'dark' ? <IconSun {...icon} /> : <IconMoon {...icon} />}
            onPress={toggleTheme}
          />
        </BarGroup>
      </Bar>
      <Panels>
        <Panel label="Maps" grain defaultSize={16} minSize={10}>
          <MapsPanel groups={groups} current={state.view.name} peers={peers} onOpen={leave} />
        </Panel>
        <PanelHandle label="Resize map list" />
        <Panel label="Map">
          <Menu onAction={(value) => run(editActions, value)}>
            <MenuContextTrigger className="flex min-h-0 flex-1 flex-col">
              <MapCanvas
                state={state}
                sprites={sprites}
                tool={tool}
                stamp={stamp}
                facts={facts}
                layers={activeLayers}
                overlays={overlays}
                peers={peers.filter((peer) => peer.page === 'map' && peer.map === session.name && peer.x !== undefined)}
                showEvents={placingModes.includes(mode) || preferences.shown.includes('events')}
                {...(mode === 'characters' ? { dimmed: 'markers' as const } : mode === 'events' ? { dimmed: 'characters' as const } : {})}
                {...(frame ? { frame } : {})}
                selected={selected}
                region={region}
                apiRef={api}
                onSelectedChange={select}
                onRegionChange={(next) => {
                  setRegion(next)
                  if (next) setSelected(null)
                }}
                onPaint={paint}
                onMoveRegion={moveRegion}
                onMoveRefused={() => toast.info('Not moved', { description: 'Something solid is in the way there.' })}
                onPick={(picked) => (mode === 'movement' ? setMovement(brushFrom(picked)) : pickBrush({ width: 1, height: 1, cells: [picked & 0x3ff] }))}
                onPlace={place}
                onMove={(id, target) => session.editEvents((map) => withEventChanged(map, id, { x: target.x, y: target.y }))}
                onCursorChange={setCursor}
                onLeave={leave}
              />
            </MenuContextTrigger>
            <MenuContent className={`${popup} min-w-48`}>
              <ActionItems actions={editActions} />
            </MenuContent>
          </Menu>
          {logShown && (
            <section aria-label="Build log" className="flex h-52 shrink-0 flex-col border-t border-edge">
              <header className="flex h-7 shrink-0 items-center gap-2 border-b border-edge px-2 text-xs text-muted">
                <span className="text-ink">Build log</span>
                <span>{build.status}</span>
                <span className="flex-1" />
                <button type="button" aria-label="Close build log" className={control} onClick={() => setLogShown(false)}>
                  ×
                </button>
              </header>
              <Log label="Build output" lines={build.lines} />
            </section>
          )}
        </Panel>
        <PanelHandle label="Resize inspector" />
        <Panel label="Inspector" grain defaultSize={24} minSize={16}>
          {settings ? (
            <>
              <header className="flex h-9 shrink-0 items-center justify-between border-b border-edge px-2">
                <span className="font-medium">Map settings</span>
                <button type="button" className={button} onClick={closeSettings}>
                  Done
                </button>
              </header>
              <MapPanel session={session} state={state} onFrameChange={setFrame} />
            </>
          ) : mode === 'tiles' ? (
            <>
              <div className="flex flex-wrap items-center gap-2 border-b border-edge p-2 text-xs text-muted">
                <BarChoice
                  label="Palette filter"
                  value={preferences.paletteFilter}
                  choices={paletteFilters}
                  onValueChange={(paletteFilter) => view.set({ paletteFilter })}
                />
                <BarChoice
                  label="Palette zoom"
                  value={String(preferences.paletteZoom) as '1' | '2' | '3'}
                  choices={paletteZooms}
                  onValueChange={(zoom) => view.set({ paletteZoom: Number(zoom) })}
                />
                <BarSwitches
                  label="Painting"
                  value={onGround ? ['ground'] : []}
                  choices={paintingChoices}
                  onValueChange={(next) => setOnGround(next.length > 0)}
                />
              </div>
              <div className="min-h-0 flex-1 overflow-auto p-2">
                <TilePalette
                  atlas={state.atlas}
                  used={state.cells}
                  filter={preferences.paletteFilter}
                  zoom={preferences.paletteZoom}
                  picked={metatiles}
                  onPick={pickBrush}
                />
              </div>
            </>
          ) : mode === 'movement' ? (
            <MovementPanel brush={movement} onChange={setMovement} />
          ) : mode === 'characters' ? (
            <>
              <div className="flex flex-col gap-2 border-b border-edge p-2">
                <CharacterPicker
                  value={selectedCharacter ? String(selectedCharacter.record.graphics_id) : character}
                  sprites={sprites}
                  onCommit={(graphics) => {
                    setCharacter(graphics)
                    if (selectedCharacter) return session.editEvents((map) => withEventChanged(map, selectedCharacter.id, { graphics_id: graphics }))
                    setTool('place')
                  }}
                />
                {selectedCharacter ? (
                  <button type="button" className={`${button} self-start`} onClick={placeAnother}>
                    Place another
                  </button>
                ) : (
                  <p className="text-xs text-muted">Pick a character, then click a tile to place them.</p>
                )}
              </div>
              {selectedCharacter && <EventPanel key={selectedCharacter.id} session={session} event={selectedCharacter} onRemoved={() => setSelected(null)} />}
            </>
          ) : (
            <>
              <div className="flex flex-col gap-2 border-b border-edge p-2">
                <p className="text-xs text-muted">
                  Pick a kind, then click a tile to place it. With the map focused, arrow keys move the cursor and Enter places.
                </p>
                <ToggleGroup
                  aria-label="Event kind"
                  value={tool === 'place' ? [template] : []}
                  onValueChange={([next]) => {
                    if (!next) return setTool('select')
                    setTemplate(next as EventTemplate)
                    setTool('place')
                  }}
                  className="flex flex-wrap gap-1"
                >
                  {templateChoices.map((choice) => (
                    <Toggle key={choice.value} value={choice.value} className={`${control} border border-edge px-2 capitalize`}>
                      {choice.label}
                    </Toggle>
                  ))}
                </ToggleGroup>
              </div>
              {selectedEvent && !selectedCharacter && (
                <EventPanel key={selectedEvent.id} session={session} event={selectedEvent} onRemoved={() => setSelected(null)} />
              )}
            </>
          )}
        </Panel>
      </Panels>
      <output aria-label="Status" className="grain relative flex h-6 shrink-0 items-center gap-4 border-t border-edge bg-panel px-3 text-xs text-muted">
        <span className="text-ink">{state.view.name}</span>
        <span>
          {grid.width} × {grid.height}
        </span>
        {cursor && cell !== null && cell !== undefined && (
          <span>
            {cursor.x}, {cursor.y} · metatile 0x{layerValue(cell, 'metatile').toString(16).toUpperCase().padStart(3, '0')} ·{' '}
            {collisionNames[layerValue(cell, 'collision')]} · {elevationName(layerValue(cell, 'elevation'))}
          </span>
        )}
        {selectedEvent && <span>{selectedEvent.id}</span>}
        {clipboard && (
          <span>
            clipboard {clipboard.width} × {clipboard.height}
          </span>
        )}
        <span className="flex-1" />
        {building && <span>Building…</span>}
        <span>{state.saving ? 'Saving…' : 'Saved'}</span>
      </output>
      <CommandPalette open={palette} sections={commands} onOpenChange={setPalette} />
      <NewMapDialog open={dialog === 'new-map'} onOpenChange={(open) => setDialog(open ? 'new-map' : null)} groups={groups} state={state} />
      <TilesetsDialog open={dialog === 'tilesets'} onOpenChange={(open) => setDialog(open ? 'tilesets' : null)} session={session} state={state} />
      <RemoveMapDialog open={dialog === 'remove-map'} onOpenChange={(open) => setDialog(open ? 'remove-map' : null)} session={session} groups={groups} />
      <NewGameDialog open={dialog === 'new-game'} onOpenChange={(open) => setDialog(open ? 'new-game' : null)} groups={groups} current={state.view.name} />
      <NewProjectDialog
        open={dialog === 'new-project'}
        onOpenChange={(open) => setDialog(open ? 'new-project' : null)}
        onLeave={leave}
        tilesetDefaults={{ primary: state.view.layout.primary_tileset, secondary: state.view.layout.secondary_tileset }}
      />
      <OpenProjectDialog
        open={dialog === 'projects'}
        onOpenChange={(open) => setDialog(open ? 'projects' : null)}
        onLeave={leave}
        onNew={() => setDialog('new-project')}
      />
      {game > 0 && <GameWindow key={game} onClose={() => setGame(0)} />}
      <Notices />
    </div>
  )
}

function NoMaps({ groups }: { groups: Groups }) {
  const [dialog, setDialog] = useState<Dialog>(null)
  const leave = (url: string) => location.assign(url)
  return (
    <>
      <main className="grain flex h-full flex-col items-center justify-center gap-3 bg-panel text-center">
        <IconMap2 size={32} stroke={1.5} className="text-muted" />
        <h1 className="text-base font-semibold">This project has no maps</h1>
        <p className="max-w-sm text-xs text-muted">Create the first map to start painting, or open another project.</p>
        <div className="flex gap-2 pt-1">
          <button type="button" className={primaryButton} onClick={() => setDialog('new-map')}>
            New map…
          </button>
          <button type="button" className={button} onClick={() => setDialog('projects')}>
            Open project…
          </button>
          <button type="button" className={button} onClick={() => setDialog('new-project')}>
            New project…
          </button>
        </div>
      </main>
      <NewMapDialog open={dialog === 'new-map'} onOpenChange={(open) => setDialog(open ? 'new-map' : null)} groups={groups} />
      <NewProjectDialog open={dialog === 'new-project'} onOpenChange={(open) => setDialog(open ? 'new-project' : null)} onLeave={leave} />
      <OpenProjectDialog
        open={dialog === 'projects'}
        onOpenChange={(open) => setDialog(open ? 'projects' : null)}
        onLeave={leave}
        onNew={() => setDialog('new-project')}
      />
      <Notices />
    </>
  )
}

function MapPage() {
  const [groups, setGroups] = useState<Groups | null>(null)
  const [sprites, setSprites] = useState<Readonly<Record<string, SpriteSize>> | null>(null)
  const name = requestedMap ?? groups?.flatMap((entry) => entry.maps)[0] ?? null
  const { session, failure } = useSession(name)
  useEffect(() => {
    void call('list_maps', {}).then(setGroups)
    void loadSprites().then(setSprites)
  }, [])
  if (failure)
    return (
      <p role="alert" className="p-6 text-danger">
        {failure}
      </p>
    )
  if (groups && name === null) return <NoMaps groups={groups} />
  if (!session || !groups || !sprites) return <p className="p-6 text-muted">Loading…</p>
  return <Editor key={session.name} session={session} groups={groups} sprites={sprites} />
}

export { MapPage }
