import { Listbox, ListboxItem } from '@ui-sdk/react/listbox'
import { useEffect, useMemo, useState, type Ref } from 'react'
import { call } from '../app/api'
import { Blueprint, entryId, type Pin, type Step } from '../project/scripts/blueprint'
import type { ScriptDocument } from '../project/scripts/document'
import { Panel, PanelHandle, Panels } from '../ui/panels'
import { button } from '../ui/styles'
import { arrangedCards, cardsOf, sizes, wiresOf, type Member } from './cards'
import { stored } from './dialogue'
import { friendly, iconOf, recipesFor, words, type Recipe } from './phrases'
import type { Tile } from './route'
import type { Reshaped, ScriptSession, ScriptState } from './session'
import { StepPanel } from './step-panel'
import { StepsGraph, type From, type StepGraphApi } from './steps'

interface Trigger {
  readonly id: string
  readonly local_id?: string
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

function castOf(triggers: readonly Trigger[]): Member[] {
  const people = triggers
    .filter((trigger) => trigger.id.startsWith('object'))
    .map((trigger, index): Member => {
      const graphics = trigger.graphics_id ?? ''
      return {
        value: trigger.local_id ?? String(index + 1),
        label: `${friendly(graphics) || 'Character'} (${index + 1})`,
        icon: iconOf(graphics),
        ...(trigger.x === undefined || trigger.y === undefined ? {} : { at: { x: trigger.x, y: trigger.y } }),
      }
    })
  return [{ value: 'LOCALID_PLAYER', label: 'The player', icon: iconOf('OBJ_EVENT_GFX_BRENDAN_NORMAL') }, ...people]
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
  const cast = useMemo(() => castOf(triggers), [triggers])
  const stem = map ?? entry?.split('_')[0] ?? 'Script'
  const title = entry === null ? '' : scriptTitle(entry, triggers)
  const cards = useMemo(
    () => (blueprint ? cardsOf(blueprint, state.document, state.flow, state.catalog, title, cast) : []),
    [blueprint, state.document, state.flow, state.catalog, title, cast],
  )
  const wires = useMemo(() => wiresOf(cards), [cards])
  const positions = useMemo(() => arrangedCards(cards, session.pinned), [cards, session.pinned])
  const recipes = useMemo(() => recipesFor(state.catalog), [state.catalog])
  const card = cards.find((each) => each.id === selected[0])

  useEffect(() => {
    setSelected([entryId])
    const first = requestAnimationFrame(() => typeof apiRef === 'object' && apiRef?.current?.openAt(entryId, 420))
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
  const withMoves = (id: string, index: number) =>
    void reshape((current, document) => {
      const label = document.freeLabel(`${stem}_Movement`)
      return {
        blueprint: current.withOperand(id, index, label),
        document: document.withSection({ label, global: false, statements: [{ name: 'step_end', operands: [] }] }),
      }
    })
  const toWalkTo = (id: string, tile: Tile) =>
    void reshape((current, document) => {
      const step = current.step(id)
      const who = step.operands[0] ?? 'LOCALID_PLAYER'
      const gone = step.name === 'applymovement' ? orphaned(document, [step]) : []
      return {
        blueprint: current.withCommand(id, 'walkto', [who, String(tile.x), String(tile.y)]),
        document: gone.reduce((next, label) => next.withoutSection(label), document),
      }
    })
  const toExactSteps = (id: string) =>
    void reshape((current, document) => {
      const step = current.step(id)
      const who = step.operands[0] ?? 'LOCALID_PLAYER'
      const label = document.freeLabel(`${stem}_Movement`)
      return {
        blueprint: current.withCommand(id, 'applymovement', [who, label]),
        document: document.withSection({ label, global: false, statements: [{ name: 'step_end', operands: [] }] }),
      }
    })
  const add = (recipe: Recipe, at: { x: number; y: number }, from?: From) => {
    let made: string[] = []
    const keys = reshape((current, document) => {
      const statements =
        recipe.text !== undefined
          ? [{ name: '.string', operands: [`"${recipe.text}$"`] }]
          : recipe.moves && [...recipe.moves, 'step_end'].map((name) => ({ name, operands: [] }))
      const label = statements ? document.freeLabel(`${stem}_${recipe.text === undefined ? 'Movement' : 'Text'}`) : ''
      const base = statements ? document.withSection({ label, global: false, statements }) : document
      const first = current.steps.length === 1 && current.locks === ''
      const talking = triggers.some((trigger) => trigger.script === entry && trigger.id.startsWith('object'))
      const [next, ids] = (first ? current.withLocks('lock', talking) : current).added(recipe.steps(label), from)
      made = ids
      const placed = from ? {} : Object.fromEntries(ids.map((id, index) => [id, { x: at.x, y: at.y + index * (sizes.header + sizes.text + sizes.rowGap) }]))
      return { blueprint: next, document: base, placed }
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
          <StepPanel
            key={card.id}
            session={session}
            state={state}
            blueprint={blueprint}
            card={card}
            cards={cards}
            entry={entry!}
            cast={cast}
            map={map}
            onMoves={withMoves}
            onWalkTo={toWalkTo}
            onExactSteps={toExactSteps}
            reshape={simply}
            onJump={(id) => {
              setSelected([id])
              if (typeof apiRef === 'object') apiRef?.current?.showStep(id)
            }}
          />
        ) : (
          <p className="p-3 text-xs leading-5 text-muted">
            Drag from the dot under a step and let go on empty space to choose what happens next. Drop it on another step to wire them together. Right-click
            empty space to add a loose step. Alt-click a dot to unwire it. Delete removes the selected steps.
          </p>
        )}
      </Panel>
    </Panels>
  )
}

export { StepsEditor }
