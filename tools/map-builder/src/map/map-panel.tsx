import { useEffect, useState } from 'react'
import { call } from '../app/api'
import type { OperationOutput } from '../operations/operations'
import { Modal } from '../ui/dialogs'
import { NumberField, SearchField, SwitchField } from '../ui/fields'
import { button } from '../ui/styles'
import type { Region } from './cells'
import { searchIn } from './event-panel'
import type { MapSession, MapState } from './session'

type Plan = OperationOutput<'resize_map'>
type Sides = Record<'left' | 'top' | 'right' | 'bottom', number>

const searched = { music: 'songs', weather: 'weathers', map_type: 'mapTypes', region_map_section: 'regionSections', battle_scene: 'battleScenes' } as const
const switched = ['requires_flash', 'allow_cycling', 'allow_escaping', 'allow_running', 'show_map_name'] as const
const untouched: Sides = { left: 0, top: 0, right: 0, bottom: 0 }
const sideNames = Object.keys(untouched) as (keyof Sides)[]

function title(key: string) {
  return key.replaceAll('_', ' ')
}

function heading(text: string) {
  return <h2 className="pt-2 text-[11px] font-semibold tracking-wide text-muted uppercase">{text}</h2>
}

function frameOf(state: MapState, sides: Sides): Region {
  return {
    x: -sides.left,
    y: -sides.top,
    width: state.view.layout.width + sides.left + sides.right,
    height: state.view.layout.height + sides.top + sides.bottom,
  }
}

function Resize({ session, state, onFrameChange }: { session: MapSession; state: MapState; onFrameChange: (frame: Region | null) => void }) {
  const [sides, setSides] = useState(untouched)
  const [plan, setPlan] = useState<Plan | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [remove, setRemove] = useState(false)
  const changed = sideNames.some((side) => sides[side] !== 0)

  useEffect(() => {
    onFrameChange(changed ? frameOf(state, sides) : null)
    if (!changed) return setPlan(null)
    let current = true
    void call('resize_map', { map: session.name, ...sides, outside: remove ? 'remove' : 'reject', dryRun: true }).then(
      (next) => current && setPlan(next),
      () => current && setPlan(null),
    )
    return () => void (current = false)
  }, [sides, remove, changed, session, state.view.layout.width, state.view.layout.height])
  useEffect(() => () => onFrameChange(null), [])

  const apply = async () => {
    await call('resize_map', { map: session.name, ...sides, outside: remove ? 'remove' : 'reject' })
    setSides(untouched)
    await session.reload()
  }
  return (
    <>
      {heading('Resize')}
      {sideNames.map((side) => (
        <NumberField key={side} label={`Add ${side}`} value={sides[side]} min={-255} max={255} onCommit={(next) => setSides({ ...sides, [side]: next })} />
      ))}
      <p className="text-xs text-muted">
        Negative values crop. {plan ? `New size ${plan.width} × ${plan.height}.` : changed ? 'That size is not possible.' : ''}
      </p>
      <button type="button" className={button} disabled={!plan} onClick={() => setConfirming(true)}>
        Review resize…
      </button>
      {plan && (
        <Modal
          open={confirming}
          title={`Resize ${session.name} to ${plan.width} × ${plan.height}`}
          description="Events and connections are shifted on every affected map. Undo history for this map is cleared."
          confirm="Resize"
          disabled={plan.blocked}
          onOpenChange={setConfirming}
          success="Map resized"
          onConfirm={apply}
        >
          <p className="text-xs">Maps written: {plan.affectedMaps.join(', ')}</p>
          {plan.outside.length > 0 && (
            <>
              <p className="text-xs text-danger">{plan.outside.length} events fall outside the new bounds:</p>
              <ul className="max-h-40 overflow-y-auto rounded-md border border-edge p-2 font-mono text-[11px]">
                {plan.outside.map((event) => (
                  <li key={`${event.map}:${event.id}`}>
                    {event.map} {event.id} at {event.x}, {event.y}
                  </li>
                ))}
              </ul>
              <SwitchField label="Remove those events" checked={remove} onCommit={setRemove} />
            </>
          )}
        </Modal>
      )}
    </>
  )
}

function MapPanel({ session, state, onFrameChange }: { session: MapSession; state: MapState; onFrameChange: (frame: Region | null) => void }) {
  const { layout, sharesLayoutWith, eventsOwner, scriptsOwner, name } = state.view
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2">
      {heading('Properties')}
      {Object.entries(searched).map(([key, category]) => (
        <SearchField
          key={key}
          label={title(key)}
          value={String(state.properties[key as keyof typeof searched] ?? '')}
          search={searchIn(category)}
          onCommit={(next) => session.setProperties({ [key]: next })}
        />
      ))}
      {switched.map((key) => (
        <SwitchField key={key} label={title(key)} checked={state.properties[key] === true} onCommit={(next) => session.setProperties({ [key]: next })} />
      ))}
      {heading('Layout')}
      <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-2 gap-y-1 text-xs">
        <dt className="text-muted">size</dt>
        <dd>
          {layout.width} × {layout.height}
        </dd>
        <dt className="text-muted">primary</dt>
        <dd className="truncate font-mono text-[11px]">{layout.primary_tileset}</dd>
        <dt className="text-muted">secondary</dt>
        <dd className="truncate font-mono text-[11px]">{layout.secondary_tileset}</dd>
        {sharesLayoutWith.length > 0 && (
          <>
            <dt className="text-muted">shared with</dt>
            <dd>{sharesLayoutWith.join(', ')}</dd>
          </>
        )}
        {eventsOwner !== name && (
          <>
            <dt className="text-muted">events from</dt>
            <dd>{eventsOwner}</dd>
          </>
        )}
        {scriptsOwner !== name && (
          <>
            <dt className="text-muted">scripts from</dt>
            <dd>{scriptsOwner}</dd>
          </>
        )}
      </dl>
      <Resize session={session} state={state} onFrameChange={onFrameChange} />
    </div>
  )
}

export { MapPanel }
