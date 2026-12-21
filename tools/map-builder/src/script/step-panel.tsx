import { Switch, SwitchThumb } from '@ui-sdk/react/switch'
import { Textarea } from '@ui-sdk/react/textarea'
import { IconArrowUpRight, IconChevronLeft, IconChevronRight, IconPlugConnectedX, IconTrash, IconX } from '@tabler/icons-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { call } from '../app/api'
import type { Blueprint } from '../project/scripts/blueprint'
import { NamedField, SearchField, TextField } from '../ui/fields'
import { control, field as fieldStyle } from '../ui/styles'
import type { Card, Field, Socket } from './cards'
import { pages, screens, shownLines, stored } from './dialogue'
import { categoryFor, type Category } from './model'
import { friendly, iconOf, waitName, words } from './phrases'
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
    <Section title="Moves" aside={<span className="text-[11px] text-muted tabular-nums">{moves.length} in order</span>}>
      {moves.length > 0 && (
        <ol className="sunken flex flex-col divide-y divide-edge rounded-md border border-edge bg-surface">
          {moves.map((name, index) => (
            <li key={index} className="flex h-7 items-center gap-2 pr-0.5 pl-2 text-xs">
              <span className="w-4 text-right text-[11px] text-muted tabular-nums">{index + 1}</span>
              <span className="flex-1 truncate">{words(name)}</span>
              <button
                type="button"
                aria-label={`Remove move ${index + 1}`}
                className={quiet}
                onClick={() => onCommit(moves.filter((_, other) => other !== index))}
              >
                <IconX size={12} />
              </button>
            </li>
          ))}
        </ol>
      )}
      <SearchField
        key={moves.length}
        label="Add a move"
        value=""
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
  reshape,
  onJump,
}: {
  session: ScriptSession
  state: ScriptState
  blueprint: Blueprint
  card: Card
  cards: readonly Card[]
  entry: string
  reshape: (change: (blueprint: Blueprint) => Blueprint) => void
  onJump: (id: string) => void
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
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <Heading card={card}>{card.about ?? (macro?.summary.split(/(?<=\.)\s/)[0] || step.name)}</Heading>
        {card.fields.map((field) => {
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
          return null
        })}
        {settings.length > 0 && (
          <Section title="Settings">
            {settings.map((field) => {
              const commit = (value: string) => reshape((next) => next.withOperand(card.id, field.index, value))
              const category = categoryFor(state.catalog, macro, field.index)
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
