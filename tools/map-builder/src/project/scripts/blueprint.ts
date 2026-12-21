import { ScriptDocument, type StatementLine } from './document'
import type { Block, ScriptFlow } from './flow'
import type { MacroCatalog } from './macros'
import { formatLabel, formatStatement, isIdentifier } from './syntax'

type Pin = 'next' | 'so' | 'yes' | 'no'
type Locks = '' | 'lock' | 'lockall'
type Wait = 'quiet' | 'waited' | 'over'

interface Tag {
  readonly name: string
  readonly global: boolean
}

interface Step {
  readonly id: string
  readonly kind: 'entry' | 'command' | 'ask'
  readonly name: string
  readonly operands: readonly string[]
  readonly tags: readonly Tag[]
  readonly comments: readonly string[]
  readonly tail: string
  readonly outs: Readonly<Partial<Record<Pin, string>>>
  readonly stop?: string
  readonly closing: readonly string[]
  readonly jumps?: Pin
  readonly quiet?: boolean
  readonly waited?: boolean
  readonly over?: boolean
}

interface StepDraft {
  readonly kind?: 'command' | 'ask'
  readonly name: string
  readonly operands: readonly string[]
  readonly quiet?: boolean
  readonly waited?: boolean
  readonly over?: boolean
}

interface Written {
  readonly document: ScriptDocument
  readonly keys: ReadonlyMap<string, string>
}

class NotBlueprintError extends Error {
  constructor(label: string, reason: string) {
    super(`${label} cannot be shown as steps: ${reason}`)
  }
}

const entryId = 'entry'
const releases: Readonly<Record<string, string>> = { lock: 'release', lockall: 'releaseall' }
const answers: Readonly<Record<string, Pin>> = { YES: 'yes', NO: 'no' }
const hiddenStops = new Set(['end', 'return'])
const flowing = new Set<Block['kind']>(['script', 'alias'])
const exclusive: Readonly<Partial<Record<Wait, Wait>>> = { waited: 'over', over: 'waited' }
const waits: Readonly<Record<string, Partial<Record<Wait, readonly [string, ...string[]]>>>> = {
  playmoncry: { quiet: ['waitse'], waited: ['waitmoncry'], over: ['waitmoncry'] },
  playfanfare: { quiet: ['waitse'], waited: ['waitfanfare'], over: ['waitfanfare'] },
  playse: { waited: ['waitse'], over: ['waitse'] },
  message: { waited: ['waitmessage'] },
  applymovement: { waited: ['waitmovement', '0'], over: ['waitmovement', '0'] },
  walkto: { waited: ['waitmovement', '0'], over: ['waitmovement', '0'] },
  setweather: { waited: ['doweather'] },
  setwildbattle: { waited: ['dowildbattle'] },
  special: { waited: ['waitstate'] },
  warp: { waited: ['waitstate'] },
  warpsilent: { waited: ['waitstate'] },
  warpdoor: { waited: ['waitstate'] },
  warphole: { waited: ['waitstate'] },
  warpteleport: { waited: ['waitstate'] },
  warpwhitefade: { waited: ['waitstate'] },
}

function isWait(row: { readonly name: string; readonly operands: readonly string[] }, wait: readonly string[] | undefined) {
  return wait !== undefined && row.name === wait[0] && row.operands.join() === wait.slice(1).join()
}

function isAsk(step: Pick<Step, 'name' | 'operands'>) {
  return step.name === 'msgbox' && step.operands[1] === 'MSGBOX_YESNO'
}

function looseStem(entry: string) {
  return `${entry}_Loose`
}

class Blueprint {
  private readonly byId: ReadonlyMap<string, Step>

  private constructor(
    readonly steps: readonly Step[],
    readonly locks: Locks,
    readonly faces: boolean,
    private readonly catalog: MacroCatalog,
    private readonly sources: readonly string[],
  ) {
    this.byId = new Map(steps.map((step) => [step.id, step]))
  }

  static read(document: ScriptDocument, flow: ScriptFlow, catalog: MacroCatalog, entry: string) {
    return new Reader(document, flow, catalog, entry).read((steps, locks, faces, sources) => new Blueprint(steps, locks, faces, catalog, sources))
  }

  get entry() {
    return this.step(entryId)
  }

  get label() {
    return this.entry.tags[0].name
  }

  step(id: string) {
    const step = this.byId.get(id)
    if (!step) throw new Error(`No step ${id}`)
    return step
  }

  has(id: string) {
    return this.byId.has(id)
  }

  pins(step: Step): readonly Pin[] {
    if (step.kind === 'entry') return ['next']
    if (step.kind === 'ask') return ['yes', 'no']
    const flow = this.catalog.flow(step.name)
    if (flow === 'branch' || flow === 'call') return ['next', 'so']
    return flow === 'next' ? ['next'] : []
  }

  waits(step: Step): readonly Wait[] {
    return step.kind === 'command' ? (Object.keys(waits[step.name] ?? {}) as Wait[]) : []
  }

  withWait(id: string, wait: Wait, on: boolean) {
    const other = exclusive[wait]
    return this.replaced({ ...this.step(id), [wait]: on, ...(on && other ? { [other]: false } : {}) })
  }

  leavesTheFile(step: Step) {
    const last = step.operands.at(-1) ?? ''
    return this.pins(step).includes('so') && step.outs.so === undefined && isIdentifier(last) && !this.sources.includes(last)
  }

  withOperand(id: string, index: number, value: string) {
    const step = this.step(id)
    const operands = Array.from({ length: Math.max(step.operands.length, index + 1) }, (_, at) => (at === index ? value : (step.operands[at] ?? '')))
    return this.replaced({ ...step, operands: operands.slice(0, operands.findLastIndex((operand) => operand !== '') + 1) })
  }

  withCommand(id: string, name: string, operands: readonly string[]) {
    return this.replaced({ ...this.step(id), name, operands })
  }

  withLocks(locks: Locks, faces: boolean) {
    return new Blueprint(this.steps, locks, locks !== '' && faces, this.catalog, this.sources)
  }

  connected(from: string, pin: Pin, to: string | undefined) {
    const step = this.step(from)
    const { [pin]: _dropped, ...kept } = step.outs
    const cleared = pin === 'so' && to === undefined && !this.leavesTheFile(step) ? { operands: [...step.operands.slice(0, -1), ''] } : {}
    return this.replaced({ ...step, ...cleared, outs: to === undefined ? kept : { ...kept, [pin]: to } })
  }

  added(drafts: readonly StepDraft[], from?: { readonly id: string; readonly pin: Pin }): [Blueprint, string[]] {
    const taken = new Set(this.byId.keys())
    const ids = drafts.map((_, index) => {
      for (let number = taken.size + index; ; number++) if (!taken.has(`new+${number}`)) return (taken.add(`new+${number}`), `new+${number}`)
    })
    const source = from && this.step(from.id)
    const displaced = source?.outs[from!.pin]
    const carries = source !== undefined && displaced === undefined && this.fallPin(source) === from!.pin
    const fresh = drafts.map((draft, index): Step => {
      const last = index === drafts.length - 1
      const made: Step = {
        id: ids[index],
        kind: draft.kind ?? 'command',
        name: draft.name,
        operands: draft.operands,
        tags: [],
        comments: [],
        tail: '',
        outs: {},
        closing: [],
        quiet: draft.quiet,
        waited: draft.waited,
        over: draft.over,
      }
      const onward = last ? displaced : ids[index + 1]
      const onwards = this.pins(made).filter((each) => each !== 'so')
      return {
        ...made,
        outs: onward === undefined ? {} : Object.fromEntries(onwards.map((pin) => [pin, onward])),
        ...(last && carries && source!.stop !== undefined ? { stop: source!.stop, closing: source!.closing } : {}),
      }
    })
    const steps = this.steps.map((step) => {
      if (step !== source) return step
      const { stop: _stop, ...rest } = step
      return { ...(carries ? { ...rest, closing: [] } : step), outs: { ...step.outs, [from!.pin]: ids[0] } }
    })
    return [new Blueprint([...steps, ...fresh], this.locks, this.faces, this.catalog, this.sources), ids]
  }

  without(id: string) {
    const removed = this.step(id)
    if (removed.kind === 'entry') return this
    const pin = this.fallPin(removed)
    const onward = pin && removed.outs[pin] !== id ? removed.outs[pin] : undefined
    const steps = this.steps
      .filter((step) => step !== removed)
      .map((step) => {
        const pointing = (Object.keys(step.outs) as Pin[]).filter((each) => step.outs[each] === id)
        if (pointing.length === 0) return step
        const outs = Object.fromEntries(
          Object.entries(step.outs).flatMap(([each, target]) => (target !== id ? [[each, target]] : onward ? [[each, onward]] : [])),
        )
        const inherits = onward === undefined && removed.stop !== undefined && pointing.includes(this.fallPin(step) as Pin)
        return { ...step, outs, ...(inherits ? { stop: removed.stop, closing: removed.closing } : {}) }
      })
    const heir = removed.tags.length > 0 && onward !== undefined ? onward : undefined
    return new Blueprint(
      steps.map((step) => (step.id === heir ? { ...step, tags: [...removed.tags, ...step.tags] } : step)),
      this.locks,
      this.faces,
      this.catalog,
      this.sources,
    )
  }

  written(document: ScriptDocument): Written {
    return new Writer(this, document, this.catalog, this.sources).written()
  }

  fallPin(step: Step): Pin | undefined {
    if (step.kind === 'ask')
      return this.jumpPin(step) === undefined ? (step.outs.no === undefined ? undefined : 'no') : this.jumpPin(step) === 'yes' ? 'no' : 'yes'
    return this.pins(step).includes('next') ? 'next' : undefined
  }

  jumpPin(step: Step): Pin | undefined {
    if (step.kind === 'ask' && step.outs.yes === step.outs.no) return undefined
    if (step.kind === 'ask') return [step.jumps, 'yes' as const, 'no' as const].find((pin) => pin !== undefined && step.outs[pin] !== undefined)
    return this.pins(step).includes('so') ? 'so' : undefined
  }

  private replaced(next: Step) {
    return new Blueprint(
      this.steps.map((step) => (step.id === next.id ? next : step)),
      this.locks,
      this.faces,
      this.catalog,
      this.sources,
    )
  }
}

interface Draft {
  id: string
  kind: Step['kind']
  name: string
  operands: readonly string[]
  tags: Tag[]
  comments: readonly string[]
  tail: string
  outs: Partial<Record<Pin, string>>
  stop?: string
  closing: readonly string[]
  answer?: { readonly pin: Pin; readonly target: string }
  jumps?: Pin
  target?: string
  quiet?: boolean
  waited?: boolean
  over?: boolean
  trailed?: boolean
}

interface Run {
  readonly block: Block
  readonly drafts: Draft[]
  after?: string
}

class Reader {
  private readonly runs = new Map<string, Run>()

  constructor(
    private readonly document: ScriptDocument,
    private readonly flow: ScriptFlow,
    private readonly catalog: MacroCatalog,
    private readonly entry: string,
  ) {}

  read<Result>(make: (steps: readonly Step[], locks: Locks, faces: boolean, sources: readonly string[]) => Result) {
    if (!this.document.has(this.entry)) throw new NotBlueprintError(this.entry, 'no such label in this file')
    const roots = [this.entry, ...this.document.labels.filter((label) => label.startsWith(`${looseStem(this.entry)}_`))]
    const blocks = new Map(roots.flatMap((root) => this.flow.reach(root).blocks).map((block) => [block.label, block]))
    if ([...blocks.values()].some((block) => !flowing.has(block.kind))) throw new NotBlueprintError(this.entry, 'it holds data, not commands')
    this.guardNeighbours(blocks)
    for (const block of blocks.values()) this.runs.set(block.label, this.run(block))
    for (const run of this.runs.values()) this.tag(run)
    for (const run of this.runs.values()) this.wire(run)
    const [locks, faces] = this.fold()
    const drafts = [...this.runs.values()].flatMap((run) => this.numbered(run))
    const renamed = new Map(drafts.map(([draft, id]) => [draft.id, id]))
    const steps = drafts.map(([draft, id]): Step => {
      const { answer: _answer, target: _target, trailed: _trailed, ...step } = draft
      return { ...step, id, outs: Object.fromEntries(Object.entries(draft.outs).map(([pin, to]) => [pin, renamed.get(to)!])) }
    })
    return make(steps, locks, faces, [...blocks.keys()])
  }

  private guardNeighbours(blocks: ReadonlyMap<string, Block>) {
    const intruder = this.flow.blocks.find(
      (block) => !blocks.has(block.label) && block.next !== undefined && blocks.has(block.next) && block.next !== this.entry,
    )
    if (intruder) throw new NotBlueprintError(this.entry, `${intruder.label} runs on into it`)
    const spilling = [...blocks.values()].find((block) => block.next !== undefined && !blocks.has(block.next))
    if (spilling) throw new NotBlueprintError(this.entry, `${spilling.label} runs on into data`)
  }

  private run(block: Block): Run {
    const run: Run = { block, drafts: block.label === this.entry ? [this.draft(entryId, 'entry', '', [], [], '')] : [] }
    let pending: string[] = []
    let ended = false
    for (const row of block.rows) {
      if (row.name === '') {
        pending.push(row.note)
        continue
      }
      if (ended && hiddenStops.has(row.name)) continue
      if (ended) throw new NotBlueprintError(this.entry, `${block.label} has commands after it ends`)
      const tail = (this.document.line(row.id) as StatementLine).tail
      const previous = run.drafts.at(-1)
      const plain = pending.length === 0 && tail === ''
      if (row.flow === 'end' && hiddenStops.has(row.name) && row.operands.length === 0 && previous && tail === '') {
        previous.stop = row.name
        previous.closing = pending
        ended = true
      } else if (row.name === 'goto' && row.target !== undefined && this.isLocal(row.target) && plain) {
        run.after = row.target
        ended = true
      } else if (previous?.kind === 'command' && plain && !previous.waited && !previous.trailed && isWait(row, waits[previous.name]?.waited)) {
        previous.waited = true
      } else if (plain && this.overlaps(run.drafts.at(-2), previous, row)) {
        run.drafts.at(-2)!.over = true
        previous!.trailed = true
      } else if (previous && pending.length === 0 && this.plain(previous) && !previous.waited && isWait(previous, waits[row.name]?.quiet)) {
        Object.assign(previous, { name: row.name, operands: row.operands, tail, quiet: true })
        if (row.target !== undefined && this.isLocal(row.target)) previous.target = row.target
      } else if (this.answers(row.name, row.operands, previous) && plain) {
        previous!.answer = { pin: answers[row.operands[1]], target: row.operands[2] }
        previous!.jumps = answers[row.operands[1]]
      } else {
        const draft = this.draft(`${block.label}@${run.drafts.length}`, isAsk(row) ? 'ask' : 'command', row.name, row.operands, pending, tail)
        if (row.target !== undefined && this.isLocal(row.target)) draft.target = row.target
        run.drafts.push(draft)
        ended = row.flow === 'end' || row.flow === 'jump'
      }
      pending = []
    }
    if (!ended) run.after = block.next
    return run
  }

  private overlaps(starter: Draft | undefined, between: Draft | undefined, row: { readonly name: string; readonly operands: readonly string[] }) {
    return (
      starter?.kind === 'command' &&
      !starter.waited &&
      !starter.over &&
      isWait(row, waits[starter.name]?.over) &&
      between?.kind === 'command' &&
      this.catalog.flow(between.name) === 'next' &&
      !Object.values(releases).includes(between.name)
    )
  }

  private answers(name: string, operands: readonly string[], previous: Draft | undefined) {
    return (
      name === 'goto_if_eq' &&
      operands.length === 3 &&
      operands[0] === 'VAR_RESULT' &&
      operands[1] in answers &&
      this.isLocal(operands[2]) &&
      previous?.kind === 'ask' &&
      previous.answer === undefined
    )
  }

  private draft(id: string, kind: Step['kind'], name: string, operands: readonly string[], comments: readonly string[], tail: string): Draft {
    return { id, kind, name, operands, tags: [], comments, tail, outs: {}, closing: [] }
  }

  private isLocal(label: string) {
    return this.document.has(label) && flowing.has(this.flow.block(label).kind)
  }

  private first(label: string | undefined, depth = 0): Draft | undefined {
    const run = label === undefined ? undefined : this.runs.get(label)
    if (!run || depth > this.runs.size) return undefined
    return run.drafts[0] ?? this.first(run.after, depth + 1)
  }

  private tag(run: Run) {
    const first = this.first(run.block.label)
    if (!first) throw new NotBlueprintError(this.entry, `${run.block.label} leads nowhere`)
    if (run.block.label.startsWith(`${looseStem(this.entry)}_`)) return
    const tag = { name: run.block.label, global: run.block.global }
    if (run.block.label === this.entry) first.tags.unshift(tag)
    else first.tags.push(tag)
  }

  private wire(run: Run) {
    run.drafts.forEach((draft, index) => {
      const next = run.drafts[index + 1] ?? this.first(run.after)
      const flow = draft.kind === 'entry' ? 'next' : this.catalog.flow(draft.name)
      if (draft.answer) {
        const other: Pin = draft.answer.pin === 'yes' ? 'no' : 'yes'
        draft.outs = { [draft.answer.pin]: this.first(draft.answer.target)!.id, ...(next ? { [other]: next.id } : {}) }
        return
      }
      if (flow === 'end' || flow === 'jump') return
      if (draft.kind === 'ask') return void (draft.outs = next ? { yes: next.id, no: next.id } : {})
      if (next) draft.outs.next = next.id
      if ((flow === 'branch' || flow === 'call') && draft.target !== undefined) draft.outs.so = this.first(draft.target)!.id
    })
  }

  private fold(): [Locks, boolean] {
    const all = [...this.runs.values()].flatMap((run) => run.drafts)
    const byId = new Map(all.map((draft) => [draft.id, draft]))
    const own = this.runs.get(this.entry)!.drafts
    const lock = own[1]
    if (!lock || !(lock.name in releases) || !this.bare(lock) || lock.stop !== undefined) return ['', false]
    const ending = all.filter((draft) => draft.stop === 'end' || (draft.name === 'end' && draft.kind === 'command'))
    const releasing = (draft: Draft) => draft.name === releases[lock.name] && this.plain(draft) && draft.closing.length === 0
    if (!ending.every(releasing)) return ['', false]
    const faces = own[2]?.name === 'faceplayer' && this.bare(own[2]) && own[2].stop === undefined
    const hidden = new Set([lock, ...(faces ? [own[2]] : []), ...ending.filter((draft) => draft.tags.length === 0)])
    for (const draft of ending.filter((each) => !hidden.has(each))) Object.assign(draft, { name: 'end', stop: undefined })
    const settled = (id: string | undefined): Draft | undefined => {
      const draft = id === undefined ? undefined : byId.get(id)
      return draft && hidden.has(draft) && draft.stop === undefined ? settled(draft.outs.next) : draft
    }
    for (const draft of all.filter((each) => !hidden.has(each)))
      for (const pin of Object.keys(draft.outs) as Pin[]) {
        const target = settled(draft.outs[pin])
        if (target && !hidden.has(target)) draft.outs[pin] = target.id
        else delete draft.outs[pin]
        if (target && hidden.has(target)) draft.stop = 'end'
      }
    for (const run of this.runs.values()) run.drafts.splice(0, run.drafts.length, ...run.drafts.filter((draft) => !hidden.has(draft)))
    return [lock.name as Locks, faces]
  }

  private plain(draft: Draft) {
    return draft.kind === 'command' && draft.operands.length === 0 && draft.comments.length === 0 && draft.tail === ''
  }

  private bare(draft: Draft) {
    return this.plain(draft) && draft.tags.length === 0
  }

  private numbered(run: Run): [Draft, string][] {
    const real = run.drafts.filter((draft) => draft.kind !== 'entry')
    return run.drafts.map((draft) => [draft, draft.kind === 'entry' ? entryId : `${run.block.label}+${real.indexOf(draft)}`])
  }
}

interface Section {
  readonly tags: readonly Tag[]
  readonly lines: string[]
}

class Writer {
  private readonly sections: Section[] = []
  private readonly keys = new Map<string, string>()
  private readonly emitted = new Set<string>()
  private readonly labels = new Map<string, string>()
  private readonly taken: Set<string>
  private readonly steps: Map<string, Step>
  private readonly targeted = new Set<string>()
  private readonly incoming = new Map<string, number>()
  private readonly returning: ReadonlySet<string>
  private readonly roots: readonly string[]
  private count = 0

  constructor(
    private readonly blueprint: Blueprint,
    private readonly document: ScriptDocument,
    private readonly catalog: MacroCatalog,
    private readonly sources: readonly string[],
  ) {
    this.taken = new Set(document.labels)
    this.steps = new Map(blueprint.steps.map((step) => [step.id, step]))
    const roots = this.looseRoots()
    roots.forEach((id, index) => {
      const step = this.steps.get(id)!
      this.steps.set(id, { ...step, tags: [{ name: `${looseStem(blueprint.label)}_${index + 1}`, global: false }, ...step.tags] })
    })
    for (const step of this.steps.values()) {
      for (const target of Object.values(step.outs)) this.incoming.set(target, (this.incoming.get(target) ?? 0) + 1)
      const jump = blueprint.jumpPin(step)
      const landing = jump && (step.outs[jump] ?? (step.kind === 'ask' ? undefined : step.outs.next))
      if (landing !== undefined && !blueprint.leavesTheFile(step)) this.targeted.add(landing)
    }
    this.returning = this.subroutines()
    this.roots = [entryId, ...roots]
  }

  written(): Written {
    const pending = [...this.roots]
    for (let id = pending.shift(); id !== undefined; id = pending.shift()) if (!this.emitted.has(id)) this.chain(id, pending)
    return { document: this.spliced(), keys: this.keys }
  }

  private looseRoots() {
    const reached = this.reach([entryId], () => true)
    const roots: string[] = []
    const orphans = [...this.steps.values()].filter((step) => !reached.has(step.id))
    const pointed = new Set(orphans.flatMap((step) => Object.values(step.outs)))
    for (const step of [...orphans.filter((each) => !pointed.has(each.id)), ...orphans]) {
      if (reached.has(step.id)) continue
      roots.push(step.id)
      this.reach([step.id], () => true).forEach((id) => reached.add(id))
    }
    return roots
  }

  private reach(from: readonly string[], follows: (step: Step, pin: Pin) => boolean) {
    const seen = new Set<string>()
    const pending = [...from]
    for (let id = pending.pop(); id !== undefined; id = pending.pop()) {
      const step = this.steps.get(id)
      if (!step || seen.has(id)) continue
      seen.add(id)
      for (const pin of Object.keys(step.outs) as Pin[]) if (follows(step, pin)) pending.push(step.outs[pin]!)
    }
    return seen
  }

  private subroutines() {
    const calls = (step: Step, pin: Pin) => pin === 'so' && this.catalog.flow(step.name) === 'call'
    const main = this.reach([entryId], (step, pin) => !calls(step, pin))
    const called = [...this.steps.values()].flatMap((step) => (calls(step, 'so') && step.outs.so !== undefined ? [step.outs.so] : []))
    return new Set([...this.reach(called, (step, pin) => !calls(step, pin))].filter((id) => !main.has(id)))
  }

  private labelOf(id: string) {
    const step = this.steps.get(id)!
    const known = step.tags[0]?.name ?? this.labels.get(id)
    if (known !== undefined) return known
    for (let number = 1; ; number++) {
      const candidate = `${this.blueprint.label}_${number}`
      if (this.taken.has(candidate)) continue
      this.taken.add(candidate)
      this.labels.set(id, candidate)
      return candidate
    }
  }

  private open(step: Step) {
    const tags = step.tags.length > 0 ? step.tags : [{ name: this.labelOf(step.id), global: false }]
    tags.slice(0, -1).forEach((tag) => this.sections.push({ tags: [tag], lines: [] }))
    this.sections.push({ tags: [tags.at(-1)!], lines: [] })
    this.count = 0
  }

  private get lines() {
    return this.sections.at(-1)!.lines
  }

  private emit(name: string, operands: readonly string[] = [], tail = '') {
    this.lines.push(formatStatement(name, operands, '\t', tail).raw)
  }

  private chain(start: string, pending: string[]) {
    let step = this.steps.get(start)!
    let owed: Step | undefined
    this.open(step)
    for (;;) {
      this.emitted.add(step.id)
      this.lines.push(...step.comments.map((comment) => `\t${comment}`))
      if (step.kind === 'entry') this.entryLines()
      else this.stepLines(step, pending)
      if (owed) this.overLines(owed)
      const pin = this.blueprint.fallPin(step)
      const next = pin === undefined ? undefined : this.steps.get(step.outs[pin] ?? '')
      owed = step.over && next && !this.emitted.has(next.id) ? step : undefined
      if (step.over && !owed) this.overLines(step)
      if (!next) return this.close(step)
      if (this.emitted.has(next.id)) return this.emit('goto', [this.labelOf(next.id)])
      if (next.tags.length > 0 || this.targeted.has(next.id) || (this.incoming.get(next.id) ?? 0) > 1) this.open(next)
      step = next
    }
  }

  private entryLines() {
    if (this.blueprint.locks === '') return
    this.emit(this.blueprint.locks)
    if (this.blueprint.faces) this.emit('faceplayer')
  }

  private stepLines(step: Step, pending: string[]) {
    this.keys.set(step.id, `${this.sections.at(-1)!.tags[0].name}+${this.count++}`)
    const jump = this.blueprint.jumpPin(step)
    const landing = jump && (step.outs[jump] ?? (step.kind === 'ask' ? undefined : step.outs.next))
    if (step.kind === 'ask') {
      this.emit(step.name, step.operands, step.tail)
      if (landing === undefined) return
      this.emit('goto_if_eq', ['VAR_RESULT', jump === 'yes' ? 'YES' : 'NO', this.labelOf(landing)])
      return void pending.push(landing)
    }
    if (step.name === 'end' && step.operands.length === 0 && this.blueprint.locks !== '') this.emit(releases[this.blueprint.locks])
    if (jump === undefined || this.blueprint.leavesTheFile(step)) return this.waitingLines(step)
    const target = landing ?? this.stub(step, pending)
    this.emit(step.name, [...step.operands.slice(0, -1), this.labelOf(target)], step.tail)
    pending.push(target)
  }

  private waitingLines(step: Step) {
    const { quiet, waited } = waits[step.name] ?? {}
    if (step.quiet && quiet) this.emit(quiet[0], quiet.slice(1))
    this.emit(step.name, step.operands, step.tail)
    if (step.waited && !step.over && waited) this.emit(waited[0], waited.slice(1))
  }

  private overLines(step: Step) {
    const wait = waits[step.name]?.over
    if (wait) this.emit(wait[0], wait.slice(1))
  }

  private stub(step: Step, pending: string[]) {
    const id = `stub+${this.steps.size}`
    const stop = this.catalog.flow(step.name) === 'call' ? 'return' : this.stopOf(step)
    this.steps.set(id, { id, kind: 'command', name: stop, operands: [], tags: [], comments: [], tail: '', outs: {}, closing: [] })
    pending.push(id)
    return id
  }

  private stopOf(step: Step) {
    return step.stop ?? (this.returning.has(step.id) ? 'return' : 'end')
  }

  private close(step: Step) {
    const ends = step.kind === 'entry' || step.kind === 'ask' || this.blueprint.fallPin(step) !== undefined
    if (!ends) return
    const stop = this.stopOf(step)
    this.lines.push(...step.closing.map((comment) => `\t${comment}`))
    if (stop === 'end' && this.blueprint.locks !== '') this.emit(releases[this.blueprint.locks])
    this.emit(stop)
  }

  private spliced() {
    const removed = this.sources.map((label) => this.document.section(label)).sort((one, other) => one.start - other.start)
    const entry = this.document.section(this.blueprint.label)
    const raws = this.document.lines.map((line) => line.raw)
    const fresh = this.sections.flatMap((section) => [...section.tags.map((tag) => formatLabel(tag.name, tag.global).raw), ...section.lines, ''])
    const kept: string[] = []
    let cursor = 0
    for (const section of removed) {
      kept.push(...raws.slice(cursor, section.start))
      if (section === entry) kept.push(...fresh)
      cursor = section.bodyEnd + (raws[section.bodyEnd] === '' ? 1 : 0)
    }
    kept.push(...raws.slice(cursor))
    while (kept.at(-1) === '') kept.pop()
    return ScriptDocument.parse(`${kept.join('\n')}\n`)
  }
}

export { Blueprint, entryId, isAsk, looseStem, NotBlueprintError, type Locks, type Pin, type Step, type StepDraft, type Tag, type Wait }
