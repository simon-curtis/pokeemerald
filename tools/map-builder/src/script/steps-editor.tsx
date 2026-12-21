import { Listbox, ListboxItem } from '@ui-sdk/react/listbox'
import { Textarea } from '@ui-sdk/react/textarea'
import { IconX } from '@tabler/icons-react'
import { useEffect, useMemo, useState, type Ref } from 'react'
import { call } from '../app/api'
import { Blueprint, entryId, type Pin, type Step } from '../project/scripts/blueprint'
import type { ScriptDocument } from '../project/scripts/document'
import { SearchField, SwitchField, TextField } from '../ui/fields'
import { Panel, PanelHandle, Panels } from '../ui/panels'
import { button, control, dangerButton, field as fieldStyle } from '../ui/styles'
import { arrangedCards, cardsOf, sizes, wiresOf, type Card, type Field } from './cards'
import { pages, stored } from './dialogue'
import { categoryFor, type Category } from './model'
import { friendly, recipesFor, words, type Recipe } from './phrases'
import type { Reshaped, ScriptSession, ScriptState } from './session'
import { StepsGraph, type From, type StepGraphApi } from './steps'

interface Trigger {
  readonly id: string
  readonly script?: string
  readonly graphics_id?: string
  readonly x?: number
  readonly y?: number
}

interface Listed {
  readonly label: string
  readonly title: string
}

const item =
  'flex h-7 cursor-pointer items-center truncate rounded-md px-2 text-xs outline-none select-none data-highlighted:bg-raised data-selected:bg-accent data-selected:text-accent-ink'

function triggerTitle(trigger: Trigger) {
  const where = `${trigger.x}, ${trigger.y}`
  if (trigger.id.startsWith('object')) return `When you talk to ${friendly((trigger.graphics_id ?? 'someone').replace(/_(SIDE|FRONT|BACK)$/, ''))}`
  if (trigger.id.startsWith('bg')) return `When you read the sign at ${where}`
  return `When you step on ${where}`
}

function scriptTitle(label: string, triggers: readonly Trigger[]) {
  const trigger = triggers.find((each) => each.script === label)
  return trigger ? triggerTitle(trigger) : words(label.replace(/^.*?_(EventScript|Script)_/, '').replace(/([a-z0-9])([A-Z])/g, '$1_$2'))
}

function orphaned(document: ScriptDocument, removed: readonly Step[]) {
  const uses = (label: string, lines: readonly { operands: readonly string[] }[]) => lines.filter((line) => line.operands.includes(label)).length
  const statements = document.lines.filter((line) => line.kind === 'statement')
  const labels = [...new Set(removed.flatMap((step) => step.operands))].filter((label) => document.has(label) && !document.section(label).label.global)
  return labels.filter((label) => (document.isText(label) || label.includes('_Movement_')) && uses(label, statements) === uses(label, removed))
}

function Dialogue({ field, onCommit }: { field: Field; onCommit: (text: string) => void }) {
  const [draft, setDraft] = useState(field.shown)
  useEffect(() => setDraft(field.shown), [field.shown])
  const boxes = pages(draft)
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs text-muted">Words (a blank line starts a new box)</span>
      <Textarea
        aria-label="Words"
        value={draft}
        rows={5}
        spellCheck={false}
        onValueChange={setDraft}
        onBlur={() => draft !== field.shown && onCommit(draft)}
        className={`${fieldStyle} h-auto py-1.5 text-xs leading-5`}
      />
      <span className="text-xs text-muted">How it looks in the game</span>
      {boxes.map((lines, index) => (
        <div
          key={index}
          className="relative rounded-md border-[3px] border-[#5fb8a8] bg-[#f8f8f8] px-2.5 py-1.5 font-mono text-[11px] leading-[18px] whitespace-pre text-[#404040]"
        >
          {lines.join('\n')}
          <span className="absolute right-1.5 bottom-0.5 text-[9px] text-[#909090]">
            {index + 1} of {boxes.length}
            {lines.length > 2 ? ', scrolls' : ''}
          </span>
        </div>
      ))}
    </div>
  )
}

function Moves({ state, field, onCommit }: { state: ScriptState; field: Field; onCommit: (names: string[]) => void }) {
  const moves = state.document
    .statements(field.value)
    .map((statement) => statement.name)
    .filter((name) => name !== 'step_end')
  const known = useMemo(
    () => state.catalog.all.filter((macro) => macro.family === 'movement' && macro.name !== 'step_end').map((macro) => macro.name),
    [state.catalog],
  )
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-muted">Moves, in order</span>
      {moves.map((name, index) => (
        <div key={index} className="flex items-center gap-1 text-xs">
          <span className="w-5 text-right text-muted">{index + 1}</span>
          <span className="flex-1 truncate rounded bg-surface px-1.5 py-0.5">{words(name)}</span>
          <button
            type="button"
            aria-label={`Remove move ${index + 1}`}
            className={`${control} size-6`}
            onClick={() => onCommit(moves.filter((_, at) => at !== index))}
          >
            <IconX size={12} />
          </button>
        </div>
      ))}
      <SearchField
        key={moves.length}
        label="Add a move"
        value=""
        search={async (needle) => known.filter((name) => name.includes(needle.toLowerCase().replace(/ /g, '_'))).slice(0, 60)}
        onCommit={(name) => known.includes(name) && onCommit([...moves, name])}
      />
    </div>
  )
}

function StepPanel({
  session,
  state,
  blueprint,
  card,
  cards,
  entry,
  reshape,
}: {
  session: ScriptSession
  state: ScriptState
  blueprint: Blueprint
  card: Card
  cards: readonly Card[]
  entry: string
  reshape: (change: (blueprint: Blueprint) => Blueprint) => void
}) {
  const step = blueprint.step(card.id)
  const macro = state.catalog.find(step.name)
  const search = (category: Category) => async (needle: string) => {
    const local = category === 'labels' ? state.document.labels.filter((label) => label.toLowerCase().includes(needle.toLowerCase())).slice(0, 30) : []
    return [...new Set([...local, ...(await call('search_constants', { category, query: needle.replace(/ /g, '_'), limit: 60 }))])]
  }
  if (card.entry)
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">
        <header>
          <h2 className="text-sm font-semibold">{card.title}</h2>
          <p className="text-xs text-muted">Everything wired to this runs from left to right.</p>
        </header>
        <SwitchField
          label="Hold the player still"
          checked={blueprint.locks !== ''}
          onCommit={(on) => reshape((next) => next.withLocks(on ? 'lock' : '', on && next.faces))}
        />
        <SwitchField
          label="Turn to face the player"
          checked={blueprint.faces}
          onCommit={(on) => reshape((next) => next.withLocks(on ? next.locks || 'lock' : next.locks, on))}
        />
        <p className="pt-2 font-mono text-[10px] break-all text-muted">{entry}</p>
      </div>
    )
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-3">
      <header>
        <h2 className="text-sm font-semibold">{card.title}</h2>
        <p className="text-xs text-muted">{macro?.summary.split(/(?<=\.)\s/)[0] || step.name}</p>
      </header>
      {card.fields.map((field) => {
        const commit = (value: string) => reshape((next) => next.withOperand(card.id, field.index, value))
        if (field.kind === 'text')
          return <Dialogue key={field.index} field={field} onCommit={(text) => session.edit((document) => document.withText(field.value, stored(text)))} />
        if (field.kind === 'moves')
          return (
            <Moves
              key={field.index}
              state={state}
              field={field}
              onCommit={(names) =>
                session.edit((document) =>
                  document.withStatements(
                    field.value,
                    [...names, 'step_end'].map((name) => ({ name, operands: [] })),
                  ),
                )
              }
            />
          )
        const category = categoryFor(state.catalog, macro, field.index)
        return category ? (
          <SearchField key={field.index} label={field.name} value={field.value} search={search(category)} onCommit={commit} />
        ) : (
          <TextField key={field.index} label={field.name} value={field.value} onCommit={commit} />
        )
      })}
      {card.elsewhere !== undefined && (
        <a href={`script.html?label=${card.elsewhere}`} className={button}>
          Open {card.elsewhere}
        </a>
      )}
      {card.sockets
        .filter((socket) => socket.to !== undefined)
        .map((socket) => (
          <div key={socket.pin} className="flex items-center gap-2 text-xs">
            <span className="text-muted">{socket.name}</span>
            <span className="flex-1 truncate">{cards.find((each) => each.id === socket.to)?.title}</span>
            <button type="button" className={button} onClick={() => reshape((next) => next.connected(card.id, socket.pin, undefined))}>
              Unwire
            </button>
          </div>
        ))}
      <div className="pt-1">
        <button type="button" className={dangerButton} onClick={() => reshape((next) => next.without(card.id))}>
          Delete step
        </button>
      </div>
      <p className="font-mono text-[10px] break-all text-muted">
        {step.name} {step.operands.join(', ')}
      </p>
    </div>
  )
}

function StepsEditor({
  session,
  state,
  entry,
  map,
  apiRef,
  onEntry,
  onAdvanced,
}: {
  session: ScriptSession
  state: ScriptState
  entry: string | null
  map: string | undefined
  apiRef: Ref<StepGraphApi>
  onEntry: (label: string) => void
  onAdvanced: () => void
}) {
  const [selected, setSelected] = useState<string[]>([entryId])
  const [triggers, setTriggers] = useState<readonly Trigger[]>([])
  useEffect(() => {
    if (map)
      void call('describe_map', { map }).then(
        (described) => setTriggers(described.events as readonly Trigger[]),
        () => undefined,
      )
  }, [map])

  const scripts = useMemo((): Listed[] => {
    const blocks = state.flow.blocks
    const pointed = new Set(
      blocks.flatMap((block) => block.rows.flatMap((row) => row.references.filter((reference) => reference.local).map((reference) => reference.label))),
    )
    const used = new Set(triggers.map((trigger) => trigger.script))
    return blocks
      .filter((block) => block.kind === 'script' && block.global && (used.has(block.label) || !pointed.has(block.label)))
      .map((block) => ({ label: block.label, title: scriptTitle(block.label, triggers) }))
  }, [state.flow, triggers])
  const read = useMemo((): { blueprint?: Blueprint; refusal?: string } => {
    if (entry === null || !state.document.has(entry)) return {}
    try {
      return { blueprint: Blueprint.read(state.document, state.flow, state.catalog, entry) }
    } catch (error) {
      return { refusal: (error as Error).message }
    }
  }, [state.document, state.flow, state.catalog, entry])
  const { blueprint } = read
  useEffect(() => {
    if (entry === null && scripts.length > 0) onEntry(scripts[0].label)
  }, [entry, scripts])
  const title = entry === null ? '' : scriptTitle(entry, triggers)
  const cards = useMemo(
    () => (blueprint ? cardsOf(blueprint, state.document, state.flow, state.catalog, title) : []),
    [blueprint, state.document, state.flow, state.catalog, title],
  )
  const wires = useMemo(() => wiresOf(cards), [cards])
  const positions = useMemo(() => arrangedCards(cards, session.pinned), [cards, session.pinned])
  const recipes = useMemo(() => recipesFor(state.catalog), [state.catalog])
  const card = cards.find((each) => each.id === selected[0])

  useEffect(() => {
    setSelected([entryId])
    const first = requestAnimationFrame(() => typeof apiRef === 'object' && apiRef?.current?.openAt(entryId, 3.5))
    return () => cancelAnimationFrame(first)
  }, [entry])

  const reshape = (change: (blueprint: Blueprint, document: ScriptDocument) => Reshaped) => {
    const keys = session.reshape(entry!, change)
    if (keys) setSelected((current) => current.flatMap((id) => keys.get(id) ?? []))
    return keys
  }
  const simply = (change: (blueprint: Blueprint) => Blueprint) => void reshape((current) => ({ blueprint: change(current) }))
  const remove = (ids: string[]) =>
    reshape((current, document) => {
      const doomed = ids.filter((id) => id !== entryId)
      const gone = orphaned(
        document,
        doomed.map((id) => current.step(id)),
      )
      return { blueprint: doomed.reduce((next, id) => next.without(id), current), document: gone.reduce((next, label) => next.withoutSection(label), document) }
    })
  const add = (recipe: Recipe, at: { x: number; y: number }, from?: From) => {
    let made: string[] = []
    const stem = map ?? entry!.split('_')[0]
    const keys = reshape((current, document) => {
      const label = recipe.text === undefined ? '' : document.freeLabel(`${stem}_Text`)
      const base =
        recipe.text === undefined
          ? document
          : document.withSection({ label, global: false, statements: [{ name: '.string', operands: [`"${recipe.text}$"`] }] })
      const first = current.steps.length === 1 && current.locks === ''
      const talking = triggers.some((trigger) => trigger.script === entry && trigger.id.startsWith('object'))
      const [next, ids] = (first ? current.withLocks('lock', talking) : current).added(recipe.steps(label), from)
      made = ids
      const start = from ? { x: positions[from.id].x + sizes.width + sizes.columnGap, y: at.y - sizes.header - sizes.slot / 2 } : at
      return {
        blueprint: next,
        document: base,
        placed: Object.fromEntries(ids.map((id, index) => [id, { x: start.x + index * (sizes.width + sizes.columnGap), y: start.y }])),
      }
    })
    if (!keys || made.length === 0) return
    setSelected([keys.get(made[0])!])
    requestAnimationFrame(() => requestAnimationFrame(() => typeof apiRef === 'object' && apiRef?.current?.showStep(keys.get(made.at(-1)!)!)))
  }
  const moved = (next: Record<string, { x: number; y: number }>) =>
    session.place(
      Object.fromEntries(
        cards.flatMap((each) =>
          next[each.id] && (next[each.id].x !== positions[each.id].x || next[each.id].y !== positions[each.id].y) ? [[each.key, next[each.id]]] : [],
        ),
      ),
    )

  return (
    <Panels>
      <Panel label="Scripts" grain defaultSize={16} minSize={10}>
        <h2 className="px-3 pt-2.5 pb-1 text-[10px] font-semibold tracking-wide text-muted uppercase">Scripts on this map</h2>
        <Listbox
          aria-label="Scripts"
          value={entry}
          onValueChange={(next) => typeof next === 'string' && onEntry(next)}
          className="min-h-0 flex-1 overflow-y-auto p-1 outline-none"
        >
          {scripts.map((script) => (
            <ListboxItem key={script.label} value={script.label} className={item}>
              {script.title}
            </ListboxItem>
          ))}
        </Listbox>
      </Panel>
      <PanelHandle label="Resize scripts" />
      <Panel label="Steps">
        {blueprint ? (
          <StepsGraph
            label={`Steps of ${title}`}
            cards={cards}
            wires={wires}
            positions={positions}
            selected={selected}
            recipes={recipes}
            apiRef={apiRef}
            onPositionsChange={moved}
            onSelectedChange={setSelected}
            onConnect={(from, pin: Pin, to) => simply((next) => next.connected(from, pin, to))}
            onRemove={remove}
            onAdd={add}
            onText={(label, text) => session.edit((document) => document.withText(label, stored(text)))}
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="max-w-sm text-xs text-muted">
              {read.refusal ?? 'Pick a script on the left. Scripts start from a character, a sign or a spot on the map.'}
            </p>
            <button type="button" className={button} onClick={onAdvanced}>
              Open the advanced view
            </button>
          </div>
        )}
      </Panel>
      <PanelHandle label="Resize details" />
      <Panel label="Details" grain defaultSize={24} minSize={16}>
        {blueprint && card ? (
          <StepPanel key={card.id} session={session} state={state} blueprint={blueprint} card={card} cards={cards} entry={entry!} reshape={simply} />
        ) : (
          <p className="p-3 text-xs leading-5 text-muted">
            Drag from the dot on the right of a step and let go on empty space to choose what happens next. Drop it on another step to wire them together.
            Right-click empty space to add a loose step. Alt-click a dot to unwire it. Delete removes the selected steps.
          </p>
        )}
      </Panel>
    </Panels>
  )
}

export { StepsEditor }
