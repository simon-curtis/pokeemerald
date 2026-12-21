import { Input } from '@ui-sdk/react/input'
import { Listbox, ListboxItem } from '@ui-sdk/react/listbox'
import { useShortcut } from '@ui-sdk/react/shortcuts'
import { Textarea } from '@ui-sdk/react/textarea'
import {
  IconArrowBackUp,
  IconArrowForwardUp,
  IconArrowLeft,
  IconDeviceFloppy,
  IconLayoutDistributeVertical,
  IconMoon,
  IconSun,
  IconZoomIn,
  IconZoomOut,
  IconZoomScan,
} from '@tabler/icons-react'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { connectAgent } from '../app/agent'
import { announce, call, listen } from '../app/api'
import { appearance, usePersisted } from '../app/preferences'
import type { Block, Row } from '../project/scripts/flow'
import { Confirm } from '../ui/dialogs'
import { SearchField, TextField } from '../ui/fields'
import { ActionMenu, type Action } from '../ui/menus'
import { Notices, toast } from '../ui/notices'
import { Panel, PanelHandle, Panels } from '../ui/panels'
import { button, dangerButton, field, primaryButton } from '../ui/styles'
import { Sheets } from '../ui/tabs'
import { Bar, BarButton, BarGroup, BarSeparator } from '../ui/toolbar'
import { ScriptGraph, type ScriptGraphApi } from './graph'
import { categoryFor, draftOf, edgesOf, linkedOperand, shownBlocks, type Category } from './model'
import { ScriptSession, type ScriptState, type Target } from './session'
import type { StepGraphApi } from './steps'
import { StepsEditor } from './steps-editor'

const icon = { size: 18, stroke: 2 }
const query = new URLSearchParams(location.search)
const requested = { path: query.get('path'), label: query.get('label'), map: query.get('map') }
const target: Target | null = requested.path
  ? { path: requested.path }
  : requested.label
    ? { label: requested.label }
    : requested.map
      ? { map: requested.map }
      : null
const item =
  'flex h-6 cursor-pointer items-center truncate rounded-md px-2 font-mono text-[11px] outline-none select-none data-highlighted:bg-raised data-selected:bg-accent data-selected:text-accent-ink'

function mapOf(path: string) {
  return /^data\/maps\/([^/]+)\//.exec(path)?.[1]
}

function scriptUrl(label: string) {
  return `script.html?label=${label}`
}

function Filtered({
  label,
  placeholder,
  values,
  selected,
  onPick,
}: {
  label: string
  placeholder: string
  values: readonly string[]
  selected: string | null
  onPick: (value: string) => void
}) {
  const [needle, setNeedle] = useState('')
  const shown = useMemo(() => values.filter((value) => value.toLowerCase().includes(needle.toLowerCase())).slice(0, 400), [values, needle])
  return (
    <>
      <div className="border-b border-edge p-2">
        <Input aria-label={placeholder} placeholder={placeholder} value={needle} onValueChange={setNeedle} className={field} />
      </div>
      <Listbox
        aria-label={label}
        value={selected}
        onValueChange={(next) => typeof next === 'string' && onPick(next)}
        className="min-h-0 flex-1 overflow-y-auto p-1 outline-none"
      >
        {shown.map((value) => (
          <ListboxItem key={value} value={value} className={item}>
            {value}
          </ListboxItem>
        ))}
      </Listbox>
    </>
  )
}

function Source({ state, label }: { state: ScriptState; label: string }) {
  const { start, bodyEnd } = state.document.section(label)
  return (
    <pre
      aria-label={`${label} source`}
      tabIndex={0}
      className="max-h-64 shrink-0 overflow-auto border-t border-edge bg-surface p-2 font-mono text-[11px] leading-4 outline-none"
    >
      {state.document.lines
        .slice(start, bodyEnd)
        .map((line) => line.raw)
        .join('\n')}
    </pre>
  )
}

function RowPanel({ session, state, block, row }: { session: ScriptSession; state: ScriptState; block: Block; row: Row }) {
  const macro = state.catalog.find(row.name)
  const count = Math.max(row.operands.length, macro?.parameters.length ?? 0)
  const names = useMemo(() => state.catalog.all.map((each) => each.name), [state.catalog])
  const write = (name: string, operands: readonly string[]) =>
    session.edit((document) => document.withStatement(row.id, { name, operands: operands.slice(0, operands.findLastIndex((operand) => operand !== '') + 1) }))
  const setOperand = (index: number, value: string) =>
    write(
      row.name,
      Array.from({ length: Math.max(count, index + 1) }, (_, position) => (position === index ? value : (row.operands[position] ?? ''))),
    )
  const search = (category: Category) => async (needle: string) => {
    const local = category === 'labels' ? state.document.labels.filter((label) => label.toLowerCase().includes(needle.toLowerCase())).slice(0, 30) : []
    return [...new Set([...local, ...(await call('search_constants', { category, query: needle, limit: 60 }))])]
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2">
      <header>
        <h2 className="text-xs font-semibold">{row.name}</h2>
        <p className="text-xs text-muted">{macro?.summary || `in ${block.label}`}</p>
        {!row.recognized && <p className="text-xs text-danger">This command does not take {row.operands.length} operands.</p>}
      </header>
      <SearchField
        label="command"
        value={row.name}
        search={async (needle) => names.filter((name) => name.includes(needle.toLowerCase())).slice(0, 60)}
        onCommit={(name) => write(name, row.operands)}
      />
      {Array.from({ length: count }, (_, index) => {
        const label = macro?.parameters[index]?.name ?? `operand ${index + 1}`
        const category = categoryFor(state.catalog, macro, index)
        const value = row.operands[index] ?? ''
        return category ? (
          <SearchField key={index} label={label} value={value} search={search(category)} onCommit={(next) => setOperand(index, next)} />
        ) : (
          <TextField key={index} label={label} value={value} placeholder={macro?.parameters[index]?.fallback} onCommit={(next) => setOperand(index, next)} />
        )
      })}
      <div className="flex flex-wrap gap-2 pt-2">
        {row.references
          .filter((reference) => !reference.local)
          .map((reference) => (
            <a key={reference.label} href={scriptUrl(reference.label)} className={button}>
              Open {reference.label}
            </a>
          ))}
        <button type="button" className={dangerButton} onClick={() => session.edit((document) => document.withoutLine(row.id))}>
          Delete line
        </button>
      </div>
    </div>
  )
}

function BlockPanel({ session, state, block, onRemoved }: { session: ScriptSession; state: ScriptState; block: Block; onRemoved: () => void }) {
  const [removing, setRemoving] = useState(false)
  const [replacement, setReplacement] = useState<string | null>(null)
  const propose = (next: string) =>
    state.dirty ? void toast.warning('Save before renaming', { description: 'Renaming rewrites every file that references the label.' }) : setReplacement(next)
  const rename = async () => {
    await call('rename_label', { label: block.label, replacement: replacement! })
    location.replace(scriptUrl(replacement!))
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2">
      <header>
        <h2 className="truncate font-mono text-xs font-semibold">{block.label}</h2>
        <p className="text-xs text-muted">
          {block.kind} · {block.global ? 'global' : 'local'} · {block.rows.length} lines
        </p>
      </header>
      <TextField label="label" value={block.label} onCommit={propose} />
      {block.kind === 'text' && (
        <label className="flex flex-col gap-1 text-xs text-muted">
          Text (\n line, \l scroll, \p page, ends with $)
          <Textarea
            key={state.document.text(block.label)}
            defaultValue={state.document.text(block.label)}
            rows={6}
            onBlur={(event) =>
              event.target.value !== state.document.text(block.label) && session.edit((document) => document.withText(block.label, event.target.value))
            }
            className={`${field} h-auto py-1 font-mono text-[11px]`}
          />
        </label>
      )}
      <div className="flex flex-wrap gap-2 pt-2">
        <button
          type="button"
          className={button}
          onClick={() => void navigator.clipboard.writeText(block.label).then(() => toast('Label copied', { description: block.label }))}
        >
          Copy label
        </button>
        <button type="button" className={dangerButton} onClick={() => setRemoving(true)}>
          Delete section
        </button>
      </div>
      <Confirm
        open={replacement !== null}
        title={`Rename to ${replacement}?`}
        description={`Rewrites ${block.label} in this file, in every script that references it, and in every map event that runs it.`}
        confirm="Rename everywhere"
        onOpenChange={(open) => open || setReplacement(null)}
        onConfirm={rename}
      />
      <Confirm
        open={removing}
        title={`Delete ${block.label}?`}
        description="Removes the label and its lines from the file. References to it are left as they are."
        confirm="Delete section"
        onOpenChange={setRemoving}
        onConfirm={() => {
          session.edit((document) => document.withoutSection(block.label))
          onRemoved()
        }}
      />
    </div>
  )
}

function Editor({ session }: { session: ScriptSession }) {
  const state = useSyncExternalStore(session.subscribe, session.state)
  const { theme } = usePersisted(appearance)
  const [scope, setScope] = useState<string | null>(requested.label)
  const [selected, setSelected] = useState<string[]>(requested.label ? [requested.label] : [])
  const [rowId, setRowId] = useState<number | null>(null)
  const [side, setSide] = useState<'sections' | 'commands'>('sections')
  const api = useRef<ScriptGraphApi>(null)
  const steps = useRef<StepGraphApi>(null)
  const [view, setView] = useState<'steps' | 'advanced'>('steps')
  const [entry, setEntry] = useState<string | null>(requested.label)
  const shown = () => (view === 'steps' ? steps.current : api.current)
  const map = mapOf(state.path)

  const activeScope = scope !== null && state.document.has(scope) ? scope : null
  const blocks = useMemo(() => shownBlocks(state.flow, activeScope), [state.flow, activeScope])
  const edges = useMemo(() => edgesOf(blocks), [blocks])
  const rowOwner = rowId === null ? undefined : blocks.find((block) => block.rows.some((row) => row.id === rowId))
  const row = rowOwner?.rows.find((each) => each.id === rowId)
  const block = rowOwner ?? blocks.find((each) => each.label === selected[0])
  const families = block?.kind === 'movement' ? ['movement'] : ['command', 'map']
  const macros = useMemo(() => state.catalog.all.filter((macro) => families.includes(macro.family)), [state.catalog, families.join()])

  const reveal = (label: string) => {
    if (!blocks.some((each) => each.label === label)) setScope(null)
    setSelected([label])
    setRowId(null)
    requestAnimationFrame(() => api.current?.revealBlock(label))
  }
  const insert = (name: string) => {
    const macro = state.catalog.find(name)
    if (!macro || !block) return void toast('Select a section or a line first')
    const anchor = row?.id ?? block.rows.findLast((each) => each.flow !== 'end' && each.flow !== 'jump')?.id ?? state.document.section(block.label).label.id
    session.edit((document) => {
      const [next, id] = document.withStatementAfter(anchor, draftOf(macro))
      queueMicrotask(() => setRowId(id))
      return next
    })
  }
  const connect = (id: number, label: string) => {
    const source = blocks.flatMap((each) => each.rows).find((each) => each.id === id)
    if (!source) return
    const index = linkedOperand(source) ?? Math.max(0, source.operands.length - 1)
    session.edit((document) =>
      document.withStatement(id, {
        name: source.name,
        operands: Array.from({ length: Math.max(source.operands.length, index + 1) }, (_, position) =>
          position === index ? label : source.operands[position],
        ),
      }),
    )
  }
  const moveRow = (id: number, direction: -1 | 1) => {
    const owner = blocks.find((each) => each.rows.some((each) => each.id === id))
    const position = owner?.rows.findIndex((each) => each.id === id) ?? -1
    const anchor =
      direction === 1 ? owner?.rows[position + 1]?.id : position === 1 ? state.document.section(owner!.label).label.id : owner?.rows[position - 2]?.id
    if (anchor !== undefined && (direction === 1 || position > 0)) session.edit((document) => document.withLineMoved(id, anchor))
  }
  const addSection = (stem: string, statements: readonly { name: string; operands: readonly string[] }[], global: boolean) => {
    const prefix = `${map ?? state.document.labels[0]?.split('_')[0] ?? 'Common'}_${stem}`
    session.edit((document) => {
      const label = document.freeLabel(prefix)
      queueMicrotask(() => reveal(label))
      return document.withSection({ label, global, statements, ...(block ? { after: block.label } : {}) })
    })
  }
  const toggleTheme = () => appearance.set({ theme: theme === 'dark' ? 'light' : 'dark' })
  const newActions: readonly Action[] = [
    {
      value: 'script',
      label: 'Script section',
      run: () =>
        addSection(
          'EventScript',
          [
            { name: 'lock', operands: [] },
            { name: 'release', operands: [] },
            { name: 'end', operands: [] },
          ],
          true,
        ),
    },
    { value: 'text', label: 'Text section', run: () => addSection('Text', [{ name: '.string', operands: ['"Hello!$"'] }], false) },
    {
      value: 'movement',
      label: 'Movement section',
      run: () =>
        addSection(
          'Movement',
          [
            { name: 'walk_down', operands: [] },
            { name: 'step_end', operands: [] },
          ],
          false,
        ),
    },
  ]

  useShortcut('mod+s', () => void session.save(), { description: 'Save script', allowInInput: true })
  useShortcut('mod+z', () => session.undo(), { description: 'Undo', allowInInput: false })
  useShortcut('mod+shift+z mod+y', () => session.redo(), { description: 'Redo', allowInInput: false })

  useEffect(() => {
    if (!state.dirty) return
    const guard = (event: BeforeUnloadEvent) => event.preventDefault()
    addEventListener('beforeunload', guard)
    return () => removeEventListener('beforeunload', guard)
  }, [state.dirty])
  const [mapRevision, setMapRevision] = useState(0)
  useEffect(() => announce({ page: 'script' }), [])
  useEffect(
    () =>
      listen({
        change: (change) => {
          if (change.path.endsWith('/map.json')) return setMapRevision((current) => current + 1)
          if (change.path !== state.path) return
          if (session.state().dirty)
            toast.warning('File changed on disk', {
              description: 'Saving is refused until you reload.',
              action: { label: 'Reload', onAction: () => void session.reload() },
            })
          else void session.reload()
        },
      }),
    [session, state.path],
  )
  useEffect(() => connectAgent(`script ${state.path}`), [state.path])
  useEffect(() => void (state.failure && toast.error(state.failure)), [state.failure])
  useEffect(() => {
    const first = requestAnimationFrame(() => api.current?.fit())
    return () => cancelAnimationFrame(first)
  }, [])

  return (
    <div className="flex h-full flex-col">
      <Bar label="Script tools">
        {map && (
          <a href={`./?map=${map}`} aria-label={`Back to ${map}`} className={button}>
            <IconArrowLeft {...icon} />
            {map}
          </a>
        )}
        <span className="px-2 font-mono text-[11px] text-muted">{state.path}</span>
        <BarSeparator />
        <BarButton
          label="Save"
          shortcut="ctrl s"
          icon={<IconDeviceFloppy {...icon} />}
          text="Save"
          tone="raised"
          disabled={!state.dirty || state.saving}
          onPress={() => void session.save()}
        />
        <BarGroup>
          <BarButton label="Undo" shortcut="ctrl z" icon={<IconArrowBackUp {...icon} />} disabled={!state.canUndo} onPress={() => session.undo()} />
          <BarButton label="Redo" shortcut="ctrl shift z" icon={<IconArrowForwardUp {...icon} />} disabled={!state.canRedo} onPress={() => session.redo()} />
        </BarGroup>
        <BarSeparator />
        <BarGroup>
          <BarButton label="Show the script as wired steps" text="Steps" tone={view === 'steps' ? 'raised' : 'plain'} onPress={() => setView('steps')} />
          <BarButton
            label="Show the script file as it is written"
            text="Advanced"
            tone={view === 'advanced' ? 'raised' : 'plain'}
            onPress={() => setView('advanced')}
          />
        </BarGroup>
        <BarSeparator />
        {view === 'advanced' && <ActionMenu label="New" actions={newActions} />}
        <BarGroup>
          <BarButton
            label="Tidy layout"
            icon={<IconLayoutDistributeVertical {...icon} />}
            onPress={() => (session.tidy(), requestAnimationFrame(() => shown()?.fit()))}
          />
        </BarGroup>
        <BarSeparator />
        <BarGroup>
          <BarButton label="Zoom out" shortcut="-" icon={<IconZoomOut {...icon} />} onPress={() => shown()?.viewport.zoomBy(1 / 1.3)} />
          <BarButton label="Zoom in" shortcut="+" icon={<IconZoomIn {...icon} />} onPress={() => shown()?.viewport.zoomBy(1.3)} />
          <BarButton label="Fit graph" icon={<IconZoomScan {...icon} />} onPress={() => shown()?.fit()} />
        </BarGroup>
        {view === 'advanced' && activeScope !== null && (
          <BarButton label="Show the whole file" text="Whole file" tone="raised" onPress={() => setScope(null)} />
        )}
        {view === 'advanced' && activeScope === null && block && (
          <BarButton label={`Show only what ${block.label} reaches`} text="Focus section" tone="raised" onPress={() => setScope(block.label)} />
        )}
        <span className="flex-1" />
        <BarGroup>
          <BarButton
            label={theme === 'dark' ? 'Light theme' : 'Dark theme'}
            icon={theme === 'dark' ? <IconSun {...icon} /> : <IconMoon {...icon} />}
            onPress={toggleTheme}
          />
        </BarGroup>
      </Bar>
      {view === 'steps' && (
        <StepsEditor
          session={session}
          state={state}
          entry={entry}
          map={map}
          mapRevision={mapRevision}
          onMapChange={() => setMapRevision((current) => current + 1)}
          apiRef={steps}
          onEntry={setEntry}
          onAdvanced={() => setView('advanced')}
        />
      )}
      {view === 'advanced' && (
        <Panels>
          <Panel label="Library" grain defaultSize={18} minSize={12}>
            <Sheets
              label="Library"
              value={side}
              onValueChange={setSide}
              sheets={[
                {
                  value: 'sections',
                  label: 'Sections',
                  content: (
                    <Filtered label="Sections" placeholder="Filter sections" values={state.document.labels} selected={block?.label ?? null} onPick={reveal} />
                  ),
                },
                {
                  value: 'commands',
                  label: 'Commands',
                  content: (
                    <Filtered
                      label="Commands"
                      placeholder="Filter commands, Enter inserts"
                      values={macros.map((macro) => macro.name)}
                      selected={null}
                      onPick={insert}
                    />
                  ),
                },
              ]}
            />
          </Panel>
          <PanelHandle label="Resize library" />
          <Panel label="Graph">
            <ScriptGraph
              label={`Script graph of ${state.path}`}
              blocks={blocks}
              edges={edges}
              positions={state.positions}
              selected={selected}
              row={rowId}
              apiRef={api}
              onPositionsChange={(positions) =>
                session.place(
                  Object.fromEntries(
                    Object.entries(positions).filter(([label, point]) => point.x !== state.positions[label]?.x || point.y !== state.positions[label]?.y),
                  ),
                )
              }
              onSelectedChange={(next) => {
                setSelected(next)
                if (next.length > 0 && rowOwner && !next.includes(rowOwner.label)) setRowId(null)
              }}
              onRowChange={setRowId}
              onConnect={connect}
              onRowRemove={(id) => session.edit((document) => document.withoutLine(id))}
              onRowMove={moveRow}
            />
          </Panel>
          <PanelHandle label="Resize inspector" />
          <Panel label="Inspector" grain defaultSize={24} minSize={16}>
            {row && rowOwner && row.name !== '' ? (
              <RowPanel key={row.id} session={session} state={state} block={rowOwner} row={row} />
            ) : block ? (
              <BlockPanel key={block.label} session={session} state={state} block={block} onRemoved={() => setSelected([])} />
            ) : (
              <p className="flex-1 p-3 text-xs text-muted">
                Select a section or a line. Drag from a line's port to a section to point the line at it, or focus a line and press C, pick a target with the
                arrow keys, and press Enter. Alt+Up and Alt+Down reorder lines; Delete removes one.
              </p>
            )}
            {block && state.document.has(block.label) && <Source state={state} label={block.label} />}
          </Panel>
        </Panels>
      )}
      <output aria-label="Status" className="grain relative flex h-6 shrink-0 items-center gap-4 border-t border-edge bg-panel px-3 text-xs text-muted">
        <span className="text-ink">{state.path}</span>
        {view === 'advanced' && (
          <span>
            {blocks.length} of {state.document.sections.length} sections
          </span>
        )}
        {view === 'advanced' && activeScope !== null && <span>reachable from {activeScope}</span>}
        <span className="flex-1" />
        <span>{state.saving ? 'Saving…' : state.dirty ? 'Unsaved changes' : 'Saved'}</span>
      </output>
      <Notices />
    </div>
  )
}

function ScriptPage() {
  const [session, setSession] = useState<ScriptSession | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  useEffect(() => {
    if (target) ScriptSession.open(target).then(setSession, (error: Error) => setFailure(error.message))
  }, [])
  if (!target)
    return (
      <main className="grain flex h-full flex-col items-center justify-center gap-3 bg-panel text-center">
        <h1 className="text-base font-semibold">No script is open</h1>
        <p className="max-w-sm text-xs text-muted">Scripts open from a map: its Map menu for the map scripts, or an event for the script it runs.</p>
        <a href="./" className={primaryButton}>
          Go to the maps
        </a>
      </main>
    )
  if (failure)
    return (
      <p role="alert" className="p-6 text-danger">
        {failure}
      </p>
    )
  if (!session) return <p className="p-6 text-muted">Loading…</p>
  return <Editor session={session} />
}

export { ScriptPage }
