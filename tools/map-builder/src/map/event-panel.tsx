import { useEffect, useState } from 'react'
import { call } from '../app/api'
import type { ConstantCategory } from '../project/constants'
import { withEventChanged, withoutEvent, type MapEvent } from '../project/events'
import { ChoiceField, NumberField, SearchField, TextField } from '../ui/fields'
import { reported, toast } from '../ui/notices'
import { button, dangerButton } from '../ui/styles'
import { describe } from './canvas'
import { elevationChoices } from './movement'
import { routineChoices } from './routines'
import type { MapSession } from './session'

type Category = ConstantCategory | 'maps' | 'labels'

const categories: Readonly<Record<string, Category>> = {
  trainer_type: 'trainerTypes',
  flag: 'flags',
  script: 'labels',
  dest_map: 'maps',
  var: 'variables',
  weather: 'coordWeathers',
  player_facing_dir: 'signFacings',
  item: 'items',
  secret_base_id: 'secretBases',
}
const ranges: Readonly<Record<string, readonly [number, number]>> = {
  x: [0, 255],
  y: [0, 255],
  movement_range_x: [0, 15],
  movement_range_y: [0, 15],
}
const unscripted = new Set(['NULL', '0', '0x0', ''])
const hidden = new Set(['type', 'graphics_id', 'place_id'])
const characterFields = ['movement_type', 'script', 'trainer_type', 'trainer_sight_or_berry_tree_id']
const titles: Readonly<Record<string, string>> = {
  movement_type: 'movement',
  trainer_type: 'trainer',
  trainer_sight_or_berry_tree_id: 'sight range or berry tree',
  flag: 'hidden while flag is set',
}

function title(key: string) {
  return titles[key] ?? key.replaceAll('_', ' ')
}

function scriptUrl(label: string) {
  return `script.html?label=${label}`
}

function searchIn(category: Category) {
  return (query: string) => call('search_constants', { category, query, limit: 60 })
}

let movementTypes: Promise<string[]> | undefined

function useMovementTypes() {
  const [types, setTypes] = useState<readonly string[]>([])
  useEffect(() => {
    movementTypes ??= call('search_constants', { category: 'movementTypes', query: '', limit: 2000 })
    void movementTypes.then(setTypes)
  }, [])
  return types
}

async function freeLabel(stem: string) {
  const candidates = Array.from({ length: 50 }, (_, index) => (index === 0 ? stem : `${stem}${index + 1}`))
  const taken = await call('resolve_labels', { labels: candidates })
  return candidates.find((candidate) => !(candidate in taken))!
}

function EventPanel({ session, event, onRemoved }: { session: MapSession; event: MapEvent; onRemoved: () => void }) {
  const change = (key: string, value: string | number) => session.editEvents((map) => withEventChanged(map, event.id, { [key]: value }))
  const script = typeof event.record.script === 'string' ? event.record.script : undefined
  const createScript = async () => {
    const label = await freeLabel(
      `${session.name}_EventScript_${event.kind === 'object' ? 'Object' : event.kind === 'coord' ? 'Trigger' : 'Sign'}${event.index + 1}`,
    )
    await call('write_section', { map: session.state().view.scriptsOwner, label, statements: [{ name: 'end', operands: [] }] })
    change('script', label)
    await session.leave(scriptUrl(label))
  }
  const routines = useMovementTypes()
  const field = ([key, value]: [string, string | number | boolean]) => {
    if (key === 'movement_type')
      return (
        <ChoiceField
          key={key}
          label={title(key)}
          value={String(value)}
          choices={routineChoices(routines, String(value))}
          onCommit={(next) => change(key, next)}
        />
      )
    const category = categories[key]
    if (category) return <SearchField key={key} label={title(key)} value={String(value)} search={searchIn(category)} onCommit={(next) => change(key, next)} />
    if (key === 'elevation')
      return <ChoiceField key={key} label={title(key)} value={String(value)} choices={elevationChoices} onCommit={(next) => change(key, Number(next))} />
    if (typeof value === 'number')
      return <NumberField key={key} label={title(key)} value={value} min={ranges[key]?.[0]} max={ranges[key]?.[1]} onCommit={(next) => change(key, next)} />
    return <TextField key={key} label={title(key)} value={String(value)} onCommit={(next) => change(key, next)} />
  }
  const fields = Object.entries(event.record).filter(([key]) => !hidden.has(key))
  const leads = (key: string) => event.kind === 'object' && characterFields.includes(key)
  const leading = characterFields.flatMap((key) => fields.filter(([candidate]) => candidate === key && leads(key)))
  const folded = fields.filter(([key]) => !leads(key))
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2">
      <header className="flex flex-col gap-0.5">
        <h2 className="text-xs font-semibold">{event.id}</h2>
        <p className="truncate text-xs text-muted">{describe(event)}</p>
        {event.kind === 'place' && (
          <p className="text-xs leading-4 text-muted">Move steps can walk here by name. Drag it anywhere and every script that uses it follows.</p>
        )}
      </header>
      {leading.map(field)}
      {folded.length > 0 && event.kind === 'object' ? (
        <details className="flex flex-col">
          <summary className="cursor-pointer py-1 text-xs text-muted select-none">More</summary>
          <div className="flex flex-col gap-2 pt-1">{folded.map(field)}</div>
        </details>
      ) : (
        folded.map(field)
      )}
      <div className="flex flex-wrap gap-2 pt-2">
        {script !== undefined && !unscripted.has(script) && (
          <a href={scriptUrl(script)} className={button}>
            Open script
          </a>
        )}
        {script !== undefined && unscripted.has(script) && (
          <button type="button" className={button} onClick={() => void reported(createScript())}>
            Create script
          </button>
        )}
        <button
          type="button"
          className={button}
          onClick={() =>
            void navigator.clipboard
              .writeText(`${session.name} ${event.id}`)
              .then(() => toast('Reference copied', { description: `${session.name} ${event.id}` }))
          }
        >
          Copy reference
        </button>
        <button
          type="button"
          className={dangerButton}
          onClick={() => {
            session.editEvents((map) => withoutEvent(map, event.id))
            onRemoved()
          }}
        >
          Delete
        </button>
      </div>
    </div>
  )
}

export { EventPanel, scriptUrl, searchIn }
