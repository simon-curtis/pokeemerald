import { useEffect, useState } from 'react'
import { call } from '../app/api'
import type { OperationInput, OperationOutput } from '../operations/operations'
import { Confirm, Modal } from '../ui/dialogs'
import { ChoiceField, NumberField, SearchField, SwitchField, TextField } from '../ui/fields'
import { reported } from '../ui/notices'
import { button } from '../ui/styles'
import { searchIn } from './event-panel'
import { mapUrl, userGroups, type Groups } from './maps-panel'
import type { MapSession, MapState } from './session'

type Tilesets = OperationOutput<'list_tilesets'>
type NewGame = OperationInput<'set_new_game'>['settings']
type CustomStart = Required<Extract<NewGame, { mode: 'custom' }>>

interface DialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const facings = ['south', 'north', 'west', 'east'].map((value) => ({ value: value as CustomStart['facing'], label: value }))

function labelled(values: readonly string[], prefix: string) {
  return values.map((value) => ({ value, label: value.replace(prefix, '') }))
}

function useTilesets(open: boolean) {
  const [tilesets, setTilesets] = useState<Tilesets | null>(null)
  useEffect(() => {
    if (open && !tilesets) void call('list_tilesets', {}).then(setTilesets)
  }, [open, tilesets])
  return tilesets
}

function TilesetFields({
  tilesets,
  primary,
  secondary,
  onChange,
}: {
  tilesets: Tilesets
  primary: string
  secondary: string
  onChange: (pair: { primary: string; secondary: string }) => void
}) {
  return (
    <>
      <ChoiceField
        label="Primary tileset"
        value={primary}
        choices={labelled(tilesets.primary, 'gTileset_')}
        onCommit={(next) => onChange({ primary: next, secondary })}
      />
      <ChoiceField
        label="Secondary tileset"
        value={secondary}
        choices={labelled(tilesets.secondary, 'gTileset_')}
        onCommit={(next) => onChange({ primary, secondary: next })}
      />
    </>
  )
}

function NewMapDialog({ open, onOpenChange, groups, state }: DialogProps & { groups: Groups; state?: MapState }) {
  const tilesets = useTilesets(open)
  const choices = userGroups(groups)
  const [draft, setDraft] = useState({
    name: '',
    group: choices.find((entry) => state && entry.maps.includes(state.view.name))?.group ?? choices[0]?.group ?? '',
    width: 20,
    height: 20,
    primary: state?.view.layout.primary_tileset ?? '',
    secondary: state?.view.layout.secondary_tileset ?? '',
  })
  const primary = draft.primary || tilesets?.primary[0] || ''
  const secondary = draft.secondary || tilesets?.secondary[0] || ''
  const valid = /^[A-Z][A-Za-z0-9_]*$/.test(draft.name) && draft.group !== ''
  const create = async () => {
    await call('create_map', {
      name: draft.name,
      group: draft.group,
      width: draft.width,
      height: draft.height,
      primaryTileset: primary,
      secondaryTileset: secondary,
    })
    location.assign(mapUrl(draft.name))
  }
  return (
    <Modal
      open={open}
      title="New map"
      description="Creates the layout, map.json, an empty scripts.inc and the group entry."
      confirm="Create"
      disabled={!valid || !tilesets}
      onOpenChange={onOpenChange}
      onConfirm={create}
    >
      <TextField live label="Name" value={draft.name} placeholder="MyTown_House1" onCommit={(name) => setDraft({ ...draft, name })} />
      <ChoiceField
        label="Group"
        value={draft.group}
        choices={labelled(
          choices.map((entry) => entry.group),
          'gMapGroup_',
        )}
        onCommit={(group) => setDraft({ ...draft, group })}
      />
      <NumberField label="Width" value={draft.width} min={1} max={255} onCommit={(width) => setDraft({ ...draft, width })} />
      <NumberField label="Height" value={draft.height} min={1} max={255} onCommit={(height) => setDraft({ ...draft, height })} />
      {tilesets && <TilesetFields tilesets={tilesets} primary={primary} secondary={secondary} onChange={(pair) => setDraft({ ...draft, ...pair })} />}
    </Modal>
  )
}

function TilesetsDialog({ open, onOpenChange, session, state }: DialogProps & { session: MapSession; state: MapState }) {
  const tilesets = useTilesets(open)
  const [pair, setPair] = useState({ primary: state.view.layout.primary_tileset, secondary: state.view.layout.secondary_tileset })
  const shared = state.view.sharesLayoutWith
  const apply = async () => {
    await call('set_tilesets', { map: session.name, ...pair })
    await session.reload()
  }
  return (
    <Modal
      open={open}
      title="Tilesets"
      description={
        shared.length > 0
          ? `Also changes ${shared.join(', ')}, which share this layout.`
          : 'Metatile ids keep their values and are drawn from the new tilesets.'
      }
      confirm="Apply"
      disabled={!tilesets}
      onOpenChange={onOpenChange}
      success="Tilesets changed"
      onConfirm={apply}
    >
      {tilesets && <TilesetFields tilesets={tilesets} primary={pair.primary} secondary={pair.secondary} onChange={setPair} />}
    </Modal>
  )
}

function RemoveMapDialog({ open, onOpenChange, session, groups }: DialogProps & { session: MapSession; groups: Groups }) {
  const remove = async () => {
    await call('remove_map', { map: session.name })
    const next = groups.flatMap((entry) => entry.maps).find((map) => map !== session.name)
    location.assign(next === undefined ? location.pathname : mapUrl(next))
  }
  return (
    <Confirm
      open={open}
      title={`Remove ${session.name}?`}
      description="Deletes its map.json, scripts, layout and group entry. Refused while other maps connect or warp to it."
      confirm="Remove map"
      onOpenChange={onOpenChange}
      onConfirm={remove}
    />
  )
}

function startAt(map: string): CustomStart {
  return { mode: 'custom', mapName: map, x: 5, y: 5, facing: 'south', respawn: '', flags: [], variables: [] }
}

async function firstOf(category: 'healLocations' | 'flags' | 'variables') {
  return (await searchIn(category)(''))[0] ?? ''
}

function NewGameDialog({ open, onOpenChange, groups, current }: DialogProps & { groups: Groups; current: string }) {
  const [custom, setCustom] = useState(false)
  const [start, setStart] = useState(() => startAt(current))
  useEffect(() => {
    if (!open) return
    void reported(Promise.all([call('get_new_game', {}), firstOf('healLocations')])).then((loaded) => {
      if (!loaded) return
      const [settings, respawn] = loaded
      setCustom(settings.mode === 'custom')
      setStart(settings.mode === 'custom' ? (settings as CustomStart) : { ...startAt(current), respawn })
    })
  }, [open])
  const maps = groups.flatMap((entry) => entry.maps)
  const searchMaps = async (query: string) => maps.filter((map) => map.toLowerCase().includes(query.toLowerCase())).slice(0, 60)
  const patch = (next: Partial<CustomStart>) => setStart({ ...start, ...next })
  const removeButton = (onPress: () => void) => (
    <button type="button" aria-label="Remove" className={`${button} w-7 px-0`} onClick={onPress}>
      ×
    </button>
  )
  return (
    <Modal
      open={open}
      width="w-[34rem]"
      title="New game"
      description="Where a new save starts and what it sets. Takes effect after a rebuild."
      confirm="Save"
      onOpenChange={onOpenChange}
      success="New game settings saved"
      onConfirm={() => call('set_new_game', { settings: custom ? start : { mode: 'default' } })}
    >
      <SwitchField label="Custom start" checked={custom} onCommit={setCustom} />
      {custom && (
        <>
          <SearchField label="Map" value={start.mapName} search={searchMaps} onCommit={(mapName) => patch({ mapName })} />
          <NumberField label="X" value={start.x} min={0} max={127} onCommit={(x) => patch({ x })} />
          <NumberField label="Y" value={start.y} min={0} max={127} onCommit={(y) => patch({ y })} />
          <ChoiceField label="Facing" value={start.facing} choices={facings} onCommit={(facing) => patch({ facing })} />
          <SearchField label="Respawn point" value={start.respawn} search={searchIn('healLocations')} onCommit={(respawn) => patch({ respawn })} />
          <h3 className="pt-2 text-[11px] font-semibold tracking-wide text-muted uppercase">Flags</h3>
          {start.flags.map((entry, index) => (
            <div key={index} className="grid grid-cols-[1fr_auto_auto] items-center gap-2">
              <SearchField
                label={`Flag ${index + 1}`}
                value={entry.flag}
                search={searchIn('flags')}
                onCommit={(flag) => patch({ flags: start.flags.map((other, position) => (position === index ? { ...other, flag } : other)) })}
              />
              <SwitchField
                label="set"
                checked={entry.set}
                onCommit={(set) => patch({ flags: start.flags.map((other, position) => (position === index ? { ...other, set } : other)) })}
              />
              {removeButton(() => patch({ flags: start.flags.filter((_, position) => position !== index) }))}
            </div>
          ))}
          <button type="button" className={button} onClick={async () => patch({ flags: [...start.flags, { flag: await firstOf('flags'), set: true }] })}>
            Add flag
          </button>
          <h3 className="pt-2 text-[11px] font-semibold tracking-wide text-muted uppercase">Variables</h3>
          {start.variables.map((entry, index) => (
            <div key={index} className="grid grid-cols-[1fr_8rem_auto] items-center gap-2">
              <SearchField
                label={`Variable ${index + 1}`}
                value={entry.variable}
                search={searchIn('variables')}
                onCommit={(variable) => patch({ variables: start.variables.map((other, position) => (position === index ? { ...other, variable } : other)) })}
              />
              <NumberField
                label="value"
                value={entry.value}
                min={0}
                max={65535}
                onCommit={(value) => patch({ variables: start.variables.map((other, position) => (position === index ? { ...other, value } : other)) })}
              />
              {removeButton(() => patch({ variables: start.variables.filter((_, position) => position !== index) }))}
            </div>
          ))}
          <button
            type="button"
            className={button}
            onClick={async () => patch({ variables: [...start.variables, { variable: await firstOf('variables'), value: 0 }] })}
          >
            Add variable
          </button>
        </>
      )}
    </Modal>
  )
}

export { facings, NewGameDialog, NewMapDialog, RemoveMapDialog, TilesetFields, TilesetsDialog, useTilesets, type DialogProps }
