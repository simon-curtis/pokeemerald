import type { ScriptDocument, Section, StatementLine } from './document'
import type { Flow, MacroCatalog } from './macros'
import { isIdentifier } from './syntax'

type BlockKind = 'script' | 'text' | 'movement' | 'data' | 'alias'

interface Reference {
  readonly operand: number
  readonly label: string
  readonly path: string
  readonly local: boolean
}

interface Row {
  readonly id: number
  readonly name: string
  readonly operands: readonly string[]
  readonly note: string
  readonly flow: Flow
  readonly target?: string
  readonly references: readonly Reference[]
  readonly recognized: boolean
}

interface Block {
  readonly label: string
  readonly global: boolean
  readonly kind: BlockKind
  readonly rows: readonly Row[]
  readonly next?: string
}

interface Reach {
  readonly blocks: readonly Block[]
  readonly attachments: readonly Block[]
  readonly external: readonly Reference[]
}

type Owners = (label: string) => string | undefined

const transfers: ReadonlySet<Flow> = new Set<Flow>(['jump', 'branch', 'call'])
const stops: ReadonlySet<Flow> = new Set<Flow>(['end', 'jump'])
const flowing: ReadonlySet<BlockKind> = new Set<BlockKind>(['script', 'alias'])

class ScriptFlow {
  constructor(
    private readonly document: ScriptDocument,
    private readonly path: string,
    private readonly catalog: MacroCatalog,
    private readonly owners: Owners,
  ) {}

  get blocks() {
    return this.document.sections.map((section, position) => this.project(section, position))
  }

  block(label: string) {
    const position = this.document.sections.indexOf(this.document.section(label))
    return this.project(this.document.sections[position], position)
  }

  reach(entry: string): Reach {
    const blocks = new Map<string, Block>()
    const attachments = new Map<string, Block>()
    const external = new Map<string, Reference>()
    const pending = [entry]
    for (let label = pending.pop(); label !== undefined; label = pending.pop()) {
      if (blocks.has(label) || attachments.has(label)) continue
      const block = this.block(label)
      if (!flowing.has(block.kind) && label !== entry) {
        attachments.set(label, block)
        continue
      }
      blocks.set(label, block)
      if (block.next !== undefined) pending.push(block.next)
      for (const reference of block.rows.flatMap((row) => row.references)) {
        if (reference.local) pending.push(reference.label)
        else external.set(reference.label, reference)
      }
    }
    return { blocks: this.inFileOrder(blocks), attachments: this.inFileOrder(attachments), external: [...external.values()] }
  }

  private inFileOrder(found: ReadonlyMap<string, Block>) {
    return this.document.labels.flatMap((label) => found.get(label) ?? [])
  }

  private project(section: Section, position: number): Block {
    const name = section.label.name
    const rows = this.document.body(name).flatMap((line) => {
      if (line.kind === 'statement') return this.row(line)
      if (line.kind === 'blank') return []
      return { id: line.id, name: '', operands: [], note: line.raw.trim(), flow: 'next' as const, references: [], recognized: true }
    })
    const kind = this.kind(this.document.statements(name))
    const last = rows.findLast((row) => row.name !== '')
    const continues = flowing.has(kind) && !(last && stops.has(last.flow))
    const following = this.document.sections[position + 1]?.label.name
    return { label: name, global: section.label.global, kind, rows, ...(continues && following ? { next: following } : {}) }
  }

  private row(line: StatementLine): Row {
    const flow = this.catalog.flow(line.name)
    const last = line.operands.at(-1)
    const references = line.operands.flatMap((operand, index) => this.reference(operand, index))
    return {
      id: line.id,
      name: line.name,
      operands: line.operands,
      note: line.tail.trim(),
      flow,
      ...(transfers.has(flow) && last && isIdentifier(last) ? { target: last } : {}),
      references,
      recognized: line.name.startsWith('.') || this.catalog.accepts(line.name, line.operands.length),
    }
  }

  private reference(operand: string, index: number): Reference[] {
    if (!isIdentifier(operand)) return []
    if (this.document.has(operand)) return [{ operand: index, label: operand, path: this.path, local: true }]
    const path = this.owners(operand)
    return path === undefined ? [] : [{ operand: index, label: operand, path, local: false }]
  }

  private kind(statements: readonly StatementLine[]): BlockKind {
    if (statements.length === 0) return 'alias'
    if (statements.every((statement) => statement.name === '.string')) return 'text'
    const families = statements.map((statement) => this.catalog.find(statement.name)?.family)
    if (families.includes('command')) return 'script'
    if (families.every((family) => family === 'movement')) return 'movement'
    return 'data'
  }
}

export { ScriptFlow, type Block, type BlockKind, type Owners, type Reach, type Reference, type Row }
