import { Switch, SwitchThumb } from '@ui-sdk/react/switch'
import { Textarea } from '@ui-sdk/react/textarea'
import {
  IconArrowDown,
  IconArrowLeft,
  IconArrowRight,
  IconArrowUp,
  IconArrowUpRight,
  IconChevronLeft,
  IconChevronRight,
  IconMapPin,
  IconMinus,
  IconPlugConnectedX,
  IconPlus,
  IconPointFilled,
  IconTrash,
  IconX,
} from '@tabler/icons-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { call } from '../app/api'
import type { Blueprint } from '../project/scripts/blueprint'
import { NamedField, TextField } from '../ui/fields'
import { button, control, field as fieldStyle, segment, segments } from '../ui/styles'
import type { Card, Field, Member, Socket } from './cards'
import { pages, screens, shownLines, stored } from './dialogue'
import { categoryFor, type Category } from './model'
import { PathPicker } from './path-picker'
import { friendly, iconOf, moveName, runsOf, travelOf, waitName } from './phrases'
import { facings, noFacing, stopsOf, tileOf, travelledBefore, walkOperands, type Stop, type Tile } from './route'
import type { ScriptSession, ScriptState } from './session'
import { dots } from './steps'

const heading = 'text-[10px] font-semibold tracking-wide text-muted uppercase'
const quiet = `${control} size-6 min-w-6 px-0 text-muted hover:text-ink`

function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 border-t border-edge px-3 py-3">
      <div className="flex h-5 items-center justify-between">
        <h3 className={heading}>{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  )
}

function Heading({ card, children }: { card: Card; children: ReactNode }) {
  return (
    <header className="flex flex-col gap-1 px-3 pt-3 pb-3.5">
      <div className="flex items-center gap-2">
        <span className="size-2.5 shrink-0 rounded-full" style={{ background: dots[card.tone] }} />
        <h2 className="truncate text-[15px] leading-5 font-semibold">{card.title}</h2>
      </div>
      <p className="text-xs leading-[18px] text-muted">{children}</p>
    </header>
  )
}

function Footer({ code, children }: { code: string; children?: ReactNode }) {
  return (
    <footer className="flex h-9 shrink-0 items-center gap-2 border-t border-edge pr-1.5 pl-3">
      <code title={code} className="min-w-0 flex-1 truncate font-mono text-[10px] text-muted">
        {code}
      </code>
      {children}
    </footer>
  )
}

function GameScreen({ text }: { text: string }) {
  const seen = useMemo(() => screens(text), [text])
  const [at, setAt] = useState(0)
  const index = Math.min(at, seen.length - 1)
  const more = index < seen.length - 1
  const step = (by: number) => setAt((index + by + seen.length) % seen.length)
  return (
    <Section
      title="In the game"
      aside={
        seen.length > 1 && (
          <div className="flex items-center text-[11px] text-muted tabular-nums">
            <button type="button" aria-label="Previous screen" className={quiet} onClick={() => step(-1)}>
              <IconChevronLeft size={14} />
            </button>
            <span className="min-w-9 text-center">
              {index + 1} of {seen.length}
            </span>
            <button type="button" aria-label="Next screen" className={quiet} onClick={() => step(1)}>
              <IconChevronRight size={14} />
            </button>
          </div>
        )
      }
    >
      <button
        type="button"
        aria-label="Game text box, press for the next screen"
        onClick={() => step(1)}
        className="sunken cursor-pointer rounded-lg bg-well p-2 text-left outline-none focus-visible:ring-1 focus-visible:ring-accent"
      >
        <span
          className="relative block rounded-md border-2 border-[#58a898] bg-[#f8f8f0] px-3 py-1.5 font-mono text-xs leading-5 whitespace-pre text-[#484848] shadow-[inset_0_0_0_2px_#c8e8e0] [text-shadow:1px_1px_0_#d8d8d0]"
          style={{ height: shownLines * 20 + 16 }}
        >
          {seen[index]?.join('\n')}
          {more && <span className="absolute right-2 bottom-1 animate-bounce text-[9px] leading-none text-[#d04838] [text-shadow:none]">▼</span>}
        </span>
      </button>
    </Section>
  )
}

function Dialogue({ field, onCommit }: { field: Field; onCommit: (text: string) => void }) {
  const [draft, setDraft] = useState(field.shown)
  useEffect(() => setDraft(field.shown), [field.shown])
  const boxes = pages(draft).length
  return (
    <>
      <Section title="Words" aside={<span className="text-[11px] text-muted tabular-nums">{boxes === 1 ? '1 text box' : `${boxes} text boxes`}</span>}>
        <Textarea
          aria-label="Words"
          value={draft}
          rows={Math.max(4, draft.split('\n').length + 1)}
          spellCheck={false}
          onValueChange={setDraft}
          onBlur={() => draft !== field.shown && onCommit(draft)}
          className={`${fieldStyle} h-auto resize-none px-2.5 py-2 text-xs leading-5`}
        />
        <p className="text-[11px] leading-4 text-muted">Leave a blank line to start a new text box. Long lines wrap by themselves.</p>
      </Section>
      <GameScreen text={draft} />
    </>
  )
}

const paces = [
  { key: 'walk', label: 'Walk', stem: 'walk_' },
  { key: 'fast', label: 'Fast', stem: 'walk_fast_' },
  { key: 'jump', label: 'Jump', stem: 'jump_' },
  { key: 'face', label: 'Face', stem: 'face_' },
] as const
const ways = [
  { way: 'up', icon: IconArrowUp, place: 'col-start-2 row-start-1' },
  { way: 'left', icon: IconArrowLeft, place: 'col-start-1 row-start-2' },
  { way: 'down', icon: IconArrowDown, place: 'col-start-2 row-start-2' },
  { way: 'right', icon: IconArrowRight, place: 'col-start-3 row-start-2' },
] as const
const longest = 99

function wayOf(name: string) {
  return ways.find(({ way }) => name.endsWith(`_${way}`))
}

function MoveMode({ mode, onSwitch }: { mode: 'walkto' | 'steps'; onSwitch: (next: 'walkto' | 'steps') => void }) {
  return (
    <div role="group" aria-label="Movement mode" className={`${segments} self-start`}>
      {(
        [
          ['walkto', 'Walk to a tile'],
          ['steps', 'Exact steps'],
        ] as const
      ).map(([value, label]) => (
        <button
          key={value}
          type="button"
          aria-pressed={mode === value}
          data-pressed={mode === value ? '' : undefined}
          className={`${segment} px-2 text-xs`}
          onClick={() => value !== mode && onSwitch(value)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function StopRow({
  number,
  stop,
  only,
  picker,
  onChange,
  onRemove,
}: {
  number: number
  stop: Stop
  only: boolean
  picker?: (onClose: () => void, onPicked: (tile: Tile) => void) => ReactNode
  onChange: (stop: Stop) => void
  onRemove: () => void
}) {
  const [picking, setPicking] = useState(false)
  const coordinate = (axis: 'x' | 'y') => (
    <label className="flex min-w-0 flex-1 items-center gap-1.5 text-[11px] text-muted">
      {axis.toUpperCase()}
      <input
        key={stop[axis]}
        aria-label={`Stop ${number} ${axis}`}
        defaultValue={stop[axis]}
        className={`${fieldStyle} h-6 px-1.5 text-xs`}
        onBlur={(event) =>
          event.currentTarget.value.trim() !== '' && event.currentTarget.value !== stop[axis] && onChange({ ...stop, [axis]: event.currentTarget.value.trim() })
        }
        onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
      />
    </label>
  )
  return (
    <li className="flex flex-col gap-1.5 rounded-md border border-edge bg-surface/50 p-2">
      <div className="flex items-center gap-2">
        <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-ink/15 text-[10px] font-semibold">{number}</span>
        {coordinate('x')}
        {coordinate('y')}
        {picker && (
          <button
            type="button"
            aria-label={`Pick stop ${number} on the map`}
            title="Pick on the map"
            className={`${control} h-6 min-w-6`}
            onClick={() => setPicking(true)}
          >
            <IconMapPin size={13} />
          </button>
        )}
        <button
          type="button"
          aria-label={`Remove stop ${number}`}
          title="Remove this stop"
          className={`${control} h-6 min-w-6`}
          disabled={only}
          onClick={onRemove}
        >
          <IconX size={13} />
        </button>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-muted">On arriving</span>
        <div role="group" aria-label={`Stop ${number} facing`} className={segments}>
          {facings.map((facing) => (
            <button
              key={facing.value}
              type="button"
              title={facing.label}
              aria-label={facing.label}
              aria-pressed={stop.facing === facing.value}
              data-pressed={stop.facing === facing.value ? '' : undefined}
              className={`${segment} px-1.5 text-xs`}
              onClick={() => onChange({ ...stop, facing: facing.value })}
            >
              {facing.mark || 'Keep'}
            </button>
          ))}
        </div>
      </div>
      {picking &&
        picker?.(
          () => setPicking(false),
          (tile) => onChange({ ...stop, x: String(tile.x), y: String(tile.y) }),
        )}
    </li>
  )
}

function Stops({
  stops,
  picker,
  onStops,
  onExactSteps,
}: {
  stops: readonly Stop[]
  picker?: (index: number, onClose: () => void, onPicked: (tile: Tile) => void) => ReactNode
  onStops: (stops: Stop[]) => void
  onExactSteps: () => void
}) {
  const [adding, setAdding] = useState(false)
  const added = (tile: Tile) => onStops([...stops, { x: String(tile.x), y: String(tile.y), facing: noFacing }])
  return (
    <Section title="Route">
      <MoveMode mode="walkto" onSwitch={(next) => next === 'steps' && onExactSteps()} />
      <p className="text-[11px] leading-4 text-muted">
        Walks to each stop in turn, finding a way round anything in between, from wherever the character starts.
      </p>
      <ol className="flex flex-col gap-1.5">
        {stops.map((stop, index) => (
          <StopRow
            key={index}
            number={index + 1}
            stop={stop}
            only={stops.length === 1}
            picker={picker && ((onClose, onPicked) => picker(index, onClose, onPicked))}
            onChange={(next) => onStops(stops.map((each, at) => (at === index ? next : each)))}
            onRemove={() => onStops(stops.filter((_, at) => at !== index))}
          />
        ))}
      </ol>
      <button type="button" className={`${button} self-start`} onClick={() => (picker ? setAdding(true) : added({ x: 0, y: 0 }))}>
        <IconPlus size={13} />
        Then walk on to another tile
      </button>
      {adding && picker?.(stops.length, () => setAdding(false), added)}
    </Section>
  )
}

function Moves({
  state,
  field,
  picker,
  onWalkTo,
  onCommit,
}: {
  state: ScriptState
  field: Field
  picker?: (onClose: () => void) => ReactNode
  onWalkTo: () => void
  onCommit: (names: string[]) => void
}) {
  const [picking, setPicking] = useState(false)
  const [pace, setPace] = useState<(typeof paces)[number]['key']>('walk')
  const moves = state.document
    .statements(field.value)
    .map((statement) => statement.name)
    .filter((name) => name !== 'step_end')
  const runs = runsOf(moves)
  const known = useMemo(
    () => state.catalog.all.filter((macro) => macro.family === 'movement' && macro.name !== 'step_end').map((macro) => macro.name),
    [state.catalog],
  )
  const written = (next: readonly { name: string; count: number }[]) => onCommit(next.flatMap((run) => Array.from({ length: run.count }, () => run.name)))
  const counted = (index: number, count: number) =>
    written(runs.flatMap((run, at) => (at !== index ? [run] : count < 1 ? [] : [{ ...run, count: Math.min(count, longest) }])))
  const stem = paces.find((each) => each.key === pace)!.stem
  return (
    <Section title="Path" aside={<span className="text-[11px] text-muted tabular-nums">{moves.length === 1 ? '1 move' : `${moves.length} moves`}</span>}>
      <MoveMode mode="steps" onSwitch={(next) => next === 'walkto' && (picker ? setPicking(true) : onWalkTo())} />
      <p className="text-[11px] leading-4 text-muted">Runs these exact relative steps from where the character is standing.</p>
      {picker && (
        <button type="button" className={`${button} self-start`} onClick={() => setPicking(true)}>
          <IconMapPin size={13} />
          Pick the destination on the map
        </button>
      )}
      {picking && picker?.(() => setPicking(false))}
      {runs.length === 0 ? (
        <p className="sunken rounded-md border border-dashed border-edge px-2.5 py-2 text-[11px] leading-4 text-muted">
          No moves yet. Pick a kind of move and press an arrow once for every tile.
        </p>
      ) : (
        <ol className="sunken flex flex-col divide-y divide-edge rounded-md border border-edge bg-surface">
          {runs.map((run, index) => {
            const Arrow = wayOf(run.name)?.icon ?? IconPointFilled
            return (
              <li key={index} className="flex h-8 items-center gap-2 pr-0.5 pl-2 text-xs">
                <Arrow size={14} className="shrink-0 text-muted" />
                <span className="min-w-0 flex-1 truncate">{moveName(run.name)}</span>
                <span className="flex items-center text-muted">
                  <button type="button" aria-label={`One fewer ${moveName(run.name)}`} className={quiet} onClick={() => counted(index, run.count - 1)}>
                    <IconMinus size={12} />
                  </button>
                  <input
                    aria-label={`How many times: ${moveName(run.name)}`}
                    inputMode="numeric"
                    value={run.count}
                    onChange={(event) => /^\d{1,2}$/.test(event.target.value) && Number(event.target.value) > 0 && counted(index, Number(event.target.value))}
                    onFocus={(event) => event.target.select()}
                    className="w-7 rounded bg-transparent text-center text-xs text-ink tabular-nums outline-none focus:bg-ink/8"
                  />
                  <button type="button" aria-label={`One more ${moveName(run.name)}`} className={quiet} onClick={() => counted(index, run.count + 1)}>
                    <IconPlus size={12} />
                  </button>
                </span>
                <button type="button" aria-label={`Remove ${moveName(run.name)}`} className={quiet} onClick={() => counted(index, 0)}>
                  <IconX size={12} />
                </button>
              </li>
            )
          })}
        </ol>
      )}
      {runs.length > 0 && <p className="text-[11px] leading-4 text-muted">{travelOf(moves)}.</p>}
      <div className="flex items-center gap-3 pt-1">
        <div className="grid shrink-0 grid-cols-3 grid-rows-2 gap-1">
          {ways.map(({ way, icon: Arrow, place }) => (
            <button
              key={way}
              type="button"
              aria-label={`${paces.find((each) => each.key === pace)!.label} ${way}`}
              className={`${button} size-7 px-0 ${place}`}
              onClick={() => onCommit([...moves, `${stem}${way}`])}
            >
              <Arrow size={14} />
            </button>
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div role="group" aria-label="Kind of move" className={`${segments} self-start`}>
            {paces.map((each) => (
              <button
                key={each.key}
                type="button"
                aria-pressed={each.key === pace}
                data-pressed={each.key === pace ? '' : undefined}
                className={`${segment} px-2 text-xs`}
                onClick={() => setPace(each.key)}
              >
                {each.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] leading-4 text-muted">Each arrow press adds one move.</p>
        </div>
      </div>
      <NamedField
        key={moves.length}
        label="Another move"
        value=""
        named={moveName}
        search={async (needle) => known.filter((name) => name.includes(needle.toLowerCase().replace(/ /g, '_'))).slice(0, 60)}
        onCommit={(name) => known.includes(name) && onCommit([...moves, name])}
      />
    </Section>
  )
}

function Toggle({ label, hint, checked, onCommit }: { label: string; hint: string; checked: boolean; onCommit: (checked: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-xs leading-5">{label}</span>
        <span className="text-[11px] leading-4 text-muted">{hint}</span>
      </span>
      <Switch
        checked={checked}
        onCheckedChange={(next) => onCommit(next)}
        className="mt-0.5 flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full bg-edge px-0.5 outline-none data-checked:bg-accent"
      >
        <SwitchThumb className="size-4 rounded-full bg-panel shadow transition-transform data-checked:translate-x-4" />
      </Switch>
    </label>
  )
}

function Path({ socket, target, alone, onJump, onUnwire }: { socket: Socket; target?: Card; alone: boolean; onJump: () => void; onUnwire: () => void }) {
  return (
    <li className="flex h-8 items-center gap-2 pr-0.5 pl-2 text-xs">
      {!alone && <span className="w-9 shrink-0 text-[11px] text-muted">{socket.name}</span>}
      {target ? (
        <>
          <button type="button" className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-left outline-none hover:text-accent" onClick={onJump}>
            <span className="size-2 shrink-0 rounded-full" style={{ background: dots[target.tone] }} />
            <span className="truncate">{target.title}</span>
          </button>
          <button type="button" aria-label={`Unwire ${socket.name}`} title="Unwire" className={quiet} onClick={onUnwire}>
            <IconPlugConnectedX size={13} />
          </button>
        </>
      ) : (
        <span className="flex-1 truncate text-muted">{socket.pin === 'next' ? 'Nothing, the script ends here' : 'Not wired yet'}</span>
      )}
    </li>
  )
}

function StepPanel({
  session,
  state,
  blueprint,
  card,
  cards,
  entry,
  cast,
  map,
  reshape,
  onJump,
  onMoves,
  onWalkTo,
  onExactSteps,
}: {
  session: ScriptSession
  state: ScriptState
  blueprint: Blueprint
  card: Card
  cards: readonly Card[]
  entry: string
  cast: readonly Member[]
  map?: string
  reshape: (change: (blueprint: Blueprint) => Blueprint) => void
  onJump: (id: string) => void
  onMoves: (id: string, index: number) => void
  onWalkTo: (id: string, tile: Tile) => void
  onExactSteps: (id: string) => void
}) {
  const step = blueprint.step(card.id)
  const macro = state.catalog.find(step.name)
  const search = (category: Category) => async (needle: string) => {
    const local = category === 'labels' ? state.document.labels.filter((label) => label.toLowerCase().includes(needle.toLowerCase())).slice(0, 30) : []
    return [...new Set([...local, ...(await call('search_constants', { category, query: needle.replace(/ /g, '_'), limit: 60 }))])]
  }
  const paths = (
    <Section title={card.sockets.length > 1 ? 'What happens next' : 'Then'}>
      <ul className="sunken flex flex-col divide-y divide-edge rounded-md border border-edge bg-surface">
        {card.sockets.map((socket) => (
          <Path
            key={socket.pin}
            socket={socket}
            alone={card.sockets.length === 1}
            target={cards.find((each) => each.id === socket.to)}
            onJump={() => socket.to !== undefined && onJump(socket.to)}
            onUnwire={() => reshape((next) => next.connected(card.id, socket.pin, undefined))}
          />
        ))}
      </ul>
    </Section>
  )
  if (card.entry)
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto">
          <Heading card={card}>This is where the script starts. The steps wired under it run from top to bottom.</Heading>
          <Section title="While it runs">
            <Toggle
              label="Hold the player still"
              hint="The player can't walk away until the script ends."
              checked={blueprint.locks !== ''}
              onCommit={(on) => reshape((next) => next.withLocks(on ? 'lock' : '', on && next.faces))}
            />
            <Toggle
              label="Turn to face the player"
              hint="The character looks at whoever talked to it."
              checked={blueprint.faces}
              onCommit={(on) => reshape((next) => next.withLocks(on ? next.locks || 'lock' : next.locks, on))}
            />
          </Section>
          {paths}
        </div>
        <Footer code={entry} />
      </div>
    )
  const settings = card.fields.filter((field) => field.kind === 'value')
  const who = settings.find((field) => categoryFor(state.catalog, macro, field.index) === 'localIds')?.value
  const walked = (label: string, names: readonly string[]) =>
    session.edit((document) =>
      document.withStatements(
        label,
        [...names, 'step_end'].map((name) => ({ name, operands: [] })),
      ),
    )
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <Heading card={card}>{card.about ?? (macro?.summary.split(/(?<=\.)\s/)[0] || step.name)}</Heading>
        {settings.length > 0 && (
          <Section title="Settings">
            {settings.map((field) => {
              const commit = (value: string) => reshape((next) => next.withOperand(card.id, field.index, value))
              const category = categoryFor(state.catalog, macro, field.index)
              if (category === 'localIds')
                return (
                  <NamedField
                    key={field.index}
                    label="Who"
                    value={field.value}
                    named={(value) => cast.find((each) => each.value === value)?.label ?? friendly(value)}
                    icon={(value) => cast.find((each) => each.value === value)?.icon}
                    search={async (needle) => {
                      const found = await search(category)(needle)
                      const members = cast.filter((each) => each.label.toLowerCase().includes(needle.toLowerCase())).map((each) => each.value)
                      return [...new Set([...members, ...found])]
                    }}
                    onCommit={commit}
                  />
                )
              if (/movements/i.test(macro?.parameters[field.index]?.name ?? ''))
                return (
                  <button key={field.index} type="button" className={`${button} self-start`} onClick={() => onMoves(card.id, field.index)}>
                    <IconPlus size={13} />
                    Give it a path
                  </button>
                )
              return category ? (
                <NamedField
                  key={field.index}
                  label={field.name}
                  value={field.value}
                  search={search(category)}
                  named={friendly}
                  icon={iconOf}
                  onCommit={commit}
                />
              ) : (
                <TextField key={field.index} label={field.name} value={field.value} mono={/^[A-Z][A-Z0-9_]*$/.test(field.value)} onCommit={commit} />
              )
            })}
          </Section>
        )}
        {card.fields.map((field) => {
          if (field.kind === 'text')
            return <Dialogue key={field.index} field={field} onCommit={(text) => session.edit((document) => document.withText(field.value, stored(text)))} />
          if (field.kind === 'destination') {
            const stops = stopsOf(step.operands)
            const mover = step.operands[0] ?? 'LOCALID_PLAYER'
            return (
              <Stops
                key={field.index}
                stops={stops}
                picker={
                  map === undefined
                    ? undefined
                    : (index, onClose, onPicked) => (
                        <PathPicker
                          map={map}
                          cast={cast}
                          who={mover}
                          number={index + 1}
                          destination={tileOf(stops[index])}
                          stops={stops.flatMap((stop, at) => {
                            const tile = tileOf(stop)
                            return tile && at !== index ? [{ ...tile, number: at + 1 }] : []
                          })}
                          travelled={travelledBefore(blueprint, state.document, card.id)}
                          onClose={onClose}
                          onCommit={onPicked}
                        />
                      )
                }
                onStops={(next) => reshape((current) => current.withCommand(card.id, 'walkto', walkOperands(mover, next)))}
                onExactSteps={() => onExactSteps(card.id)}
              />
            )
          }
          if (field.kind === 'moves')
            return (
              <Moves
                key={field.index}
                state={state}
                field={field}
                picker={
                  map === undefined || who === undefined
                    ? undefined
                    : (onClose) => (
                        <PathPicker
                          map={map}
                          cast={cast}
                          who={who}
                          travelled={travelledBefore(blueprint, state.document, card.id)}
                          onClose={onClose}
                          onCommit={(tile) => onWalkTo(card.id, tile)}
                        />
                      )
                }
                onWalkTo={() => onWalkTo(card.id, { x: 0, y: 0 })}
                onCommit={(names) => walked(field.value, names)}
              />
            )
          return null
        })}
        {card.waits.length > 0 && (
          <Section title="Timing">
            {card.waits.map(({ wait, on }) => (
              <Toggle
                key={wait}
                label={waitName(card.command, wait).label}
                hint={waitName(card.command, wait).hint}
                checked={on}
                onCommit={(next) => reshape((current) => current.withWait(card.id, wait, next))}
              />
            ))}
          </Section>
        )}
        {card.sockets.length > 0 && paths}
        {card.elsewhere !== undefined && (
          <Section title="Runs elsewhere">
            <a href={`script.html?label=${card.elsewhere}`} className="flex items-center gap-1 text-xs text-accent hover:underline">
              <span className="truncate">{card.elsewhere}</span>
              <IconArrowUpRight size={13} className="shrink-0" />
            </a>
          </Section>
        )}
      </div>
      <Footer code={`${step.name} ${step.operands.join(', ')}`}>
        <button
          type="button"
          className={`${control} h-6 gap-1 px-2 text-xs text-muted hover:bg-danger/12 hover:text-danger`}
          onClick={() => reshape((next) => next.without(card.id))}
        >
          <IconTrash size={13} />
          Delete
        </button>
      </Footer>
    </div>
  )
}

export { StepPanel }
