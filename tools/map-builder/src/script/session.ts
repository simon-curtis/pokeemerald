import { createUndoStack } from '@ui-sdk/core'
import { call } from '../app/api'
import { Blueprint, entryId } from '../project/scripts/blueprint'
import { ScriptDocument } from '../project/scripts/document'
import { ScriptFlow } from '../project/scripts/flow'
import { MacroCatalog } from '../project/scripts/macros'
import { isIdentifier } from '../project/scripts/syntax'
import type { Point } from './layout'
import { arranged } from './model'

type Target = { path: string } | { label: string } | { map: string }
type Positions = Readonly<Record<string, Point>>

interface Reshaped {
  readonly blueprint: Blueprint
  readonly document?: ScriptDocument
  readonly placed?: Positions
}

function stepKey(entry: string, id: string) {
  return id === entryId ? `${entry}+${entryId}` : id
}

interface Snapshot {
  readonly document: ScriptDocument
  readonly pinned: Positions
}

interface ScriptState {
  readonly document: ScriptDocument
  readonly positions: Positions
  readonly path: string
  readonly flow: ScriptFlow
  readonly catalog: MacroCatalog
  readonly dirty: boolean
  readonly canUndo: boolean
  readonly canRedo: boolean
  readonly saving: boolean
  readonly failure?: string
}

class ScriptSession {
  private snapshot: Snapshot
  private saved: Snapshot
  private version: string
  private current: ScriptState
  private saving = false
  private failure?: string
  private readonly owners = new Map<string, string | undefined>()
  private readonly history: ReturnType<typeof createUndoStack<Snapshot>>
  private readonly listeners = new Set<() => void>()

  private constructor(
    readonly path: string,
    text: string,
    version: string,
    stored: Positions,
    private readonly catalog: MacroCatalog,
  ) {
    const document = ScriptDocument.parse(text)
    this.snapshot = { document, pinned: stored }
    this.saved = this.snapshot
    this.version = version
    this.history = createUndoStack(this.snapshot)
    this.current = this.describe()
    void this.resolveOwners()
  }

  static async open(target: Target) {
    const [file, macros] = await Promise.all([call('get_script', target), call('list_macros', {})])
    return new ScriptSession(file.path, file.text, file.version, file.positions, new MacroCatalog(macros))
  }

  state = () => this.current

  get pinned() {
    return this.snapshot.pinned
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => void this.listeners.delete(listener)
  }

  edit(change: (document: ScriptDocument) => ScriptDocument) {
    try {
      const document = change(this.snapshot.document)
      this.failure = undefined
      this.commit({ document, pinned: Object.fromEntries(Object.entries(this.snapshot.pinned).filter(([key]) => document.has(key.split('+')[0]))) })
      void this.resolveOwners()
    } catch (error) {
      this.failure = error instanceof Error ? error.message : String(error)
      this.publish()
    }
  }

  blueprint(entry: string) {
    return Blueprint.read(this.snapshot.document, this.current.flow, this.catalog, entry)
  }

  reshape(entry: string, change: (blueprint: Blueprint, document: ScriptDocument) => Reshaped): ReadonlyMap<string, string> | undefined {
    try {
      const before = this.blueprint(entry)
      const changed = change(before, this.snapshot.document)
      const written = changed.blueprint.written(changed.document ?? this.snapshot.document)
      const keyOf = (id: string) => (id === entryId ? `${entry}+${entryId}` : written.keys.get(id))
      const old = new Set(before.steps.map((step) => stepKey(entry, step.id)))
      const moved = [...before.steps.map((step) => step.id), ...Object.keys(changed.placed ?? {})].flatMap((id): [string, Point][] => {
        const at = changed.placed?.[id] ?? this.snapshot.pinned[stepKey(entry, id)]
        const key = keyOf(id)
        return at && key !== undefined ? [[key, at]] : []
      })
      const kept = Object.entries(this.snapshot.pinned).filter(([key]) => !old.has(key) && written.document.has(key.split('+')[0]))
      this.failure = undefined
      this.commit({ document: written.document, pinned: Object.fromEntries([...kept, ...moved]) })
      void this.resolveOwners()
      return new Map([[entryId, entryId], ...written.keys])
    } catch (error) {
      this.failure = error instanceof Error ? error.message : String(error)
      this.publish()
      return undefined
    }
  }

  place(moved: Positions) {
    this.commit({ ...this.snapshot, pinned: { ...this.snapshot.pinned, ...moved } })
  }

  tidy() {
    this.commit({ ...this.snapshot, pinned: {} })
  }

  undo() {
    this.show(this.history.undo())
  }

  redo() {
    this.show(this.history.redo())
  }

  async save() {
    if (this.saving) return
    const saving = this.snapshot
    const text = saving.document.print()
    this.saving = true
    this.publish()
    try {
      const { version } = await call('save_script', { path: this.path, text, version: this.version, positions: saving.pinned })
      this.version = version
      this.saved = saving
      this.failure = undefined
    } catch (error) {
      this.failure = error instanceof Error ? error.message : String(error)
    }
    this.saving = false
    this.publish()
  }

  async reload() {
    const file = await call('get_script', { path: this.path })
    const document = ScriptDocument.parse(file.text)
    this.snapshot = { document, pinned: file.positions }
    this.saved = this.snapshot
    this.version = file.version
    this.failure = undefined
    this.history.reset(this.snapshot)
    this.publish()
    void this.resolveOwners()
  }

  private get dirty() {
    return this.snapshot !== this.saved
  }

  private flowOf(document: ScriptDocument) {
    return new ScriptFlow(document, this.path, this.catalog, (label) => this.owners.get(label))
  }

  private async resolveOwners() {
    const { document } = this.snapshot
    const unknown = [
      ...new Set(
        document.lines.flatMap((line) =>
          line.kind === 'statement' ? line.operands.filter((operand) => isIdentifier(operand) && !document.has(operand) && !this.owners.has(operand)) : [],
        ),
      ),
    ]
    if (unknown.length === 0) return
    const found = await call('resolve_labels', { labels: unknown.slice(0, 5000) })
    unknown.forEach((label) => this.owners.set(label, found[label]))
    this.publish()
  }

  private commit(next: Snapshot) {
    this.history.record(next)
    this.snapshot = next
    this.publish()
  }

  private show(next: Snapshot | undefined) {
    if (!next) return
    this.snapshot = next
    this.publish()
  }

  private describe(): ScriptState {
    const flow = this.flowOf(this.snapshot.document)
    return {
      document: this.snapshot.document,
      positions: arranged(flow, this.snapshot.pinned),
      path: this.path,
      flow,
      catalog: this.catalog,
      dirty: this.dirty,
      canUndo: this.history.canUndo(),
      canRedo: this.history.canRedo(),
      saving: this.saving,
      ...(this.failure === undefined ? {} : { failure: this.failure }),
    }
  }

  private publish() {
    this.current = this.describe()
    this.listeners.forEach((listener) => listener())
  }
}

export { ScriptSession, stepKey, type Positions, type Reshaped, type ScriptState, type Target }
