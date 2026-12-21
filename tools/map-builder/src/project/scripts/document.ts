import { formatLabel, formatStatement, Lexer, type Label, type Statement, type Syntax } from './syntax'

type Line = Syntax & { readonly id: number }
type LabelLine = Label & { readonly id: number }
type StatementLine = Statement & { readonly id: number }

interface Section {
  readonly label: LabelLine
  readonly start: number
  readonly bodyEnd: number
  readonly end: number
}

interface StatementDraft {
  readonly name: string
  readonly operands: readonly string[]
}

interface SectionDraft {
  readonly label: string
  readonly global: boolean
  readonly statements: readonly StatementDraft[]
  readonly after?: string
}

class UnknownLabelError extends Error {
  constructor(label: string) {
    super(`No label named ${label} in this script file`)
  }
}

class DuplicateLabelError extends Error {
  constructor(label: string) {
    super(`A label named ${label} already exists in this script file`)
  }
}

class UnknownLineError extends Error {
  constructor(id: number) {
    super(`No script line with id ${id}`)
  }
}

class NotTextError extends Error {
  constructor(label: string) {
    super(`${label} is not a text section`)
  }
}

const textBreak = /(\\[nlp])/

function carriesMeaning(line: Line) {
  return line.kind !== 'blank' && line.kind !== 'comment'
}

const everyBreak: readonly string[] = ['\\n', '\\l', '\\p']

function textLines(text: string, lineBreaks: readonly string[] = everyBreak) {
  const pieces = text.split(textBreak)
  const lines: string[] = []
  let line = ''
  for (let index = 0; index < pieces.length; index += 2) {
    const ending = pieces[index + 1] ?? ''
    line += pieces[index] + ending
    if (ending !== '' && !lineBreaks.includes(ending)) continue
    if (line !== '') lines.push(line)
    line = ''
  }
  return lines
}

function lineBreaksOf(written: readonly string[]) {
  const text = written.join('')
  if (!textBreak.test(text)) return everyBreak
  return everyBreak.filter((ending) => written.slice(0, -1).some((line) => line.endsWith(ending)))
}

function stringContent(operand: string) {
  return operand.startsWith('"') && operand.endsWith('"') ? operand.slice(1, -1) : operand
}

class ScriptDocument {
  readonly lines: readonly Line[]
  readonly sections: readonly Section[]
  private readonly endsWithNewline: boolean
  private readonly nextId: number
  private readonly byLabel: ReadonlyMap<string, Section>

  private constructor(lines: readonly Line[], endsWithNewline: boolean, nextId: number) {
    this.lines = lines
    this.endsWithNewline = endsWithNewline
    this.nextId = nextId
    this.sections = this.findSections()
    this.byLabel = new Map(this.sections.map((section) => [section.label.name, section]))
  }

  static parse(text: string) {
    const endsWithNewline = text.endsWith('\n')
    const raws = (endsWithNewline ? text.slice(0, -1) : text).split('\n')
    const lexer = new Lexer()
    const lines = text === '' ? [] : raws.map((raw, id) => ({ ...lexer.read(raw), id }))
    return new ScriptDocument(lines, endsWithNewline, lines.length)
  }

  print() {
    return this.lines.map((line) => line.raw).join('\n') + (this.endsWithNewline ? '\n' : '')
  }

  get labels() {
    return this.sections.map((section) => section.label.name)
  }

  has(label: string) {
    return this.byLabel.has(label)
  }

  section(label: string) {
    const section = this.byLabel.get(label)
    if (!section) throw new UnknownLabelError(label)
    return section
  }

  body(label: string) {
    const { start, end } = this.section(label)
    return this.lines.slice(start + 1, end)
  }

  statements(label: string) {
    return this.body(label).filter((line): line is StatementLine => line.kind === 'statement')
  }

  line(id: number) {
    return this.lines[this.indexOf(id)]
  }

  owner(id: number) {
    const index = this.indexOf(id)
    return this.sections.find((section) => section.start <= index && index < section.end)
  }

  isText(label: string) {
    const statements = this.statements(label)
    return statements.length > 0 && statements.every((statement) => statement.name === '.string')
  }

  text(label: string) {
    if (!this.isText(label)) throw new NotTextError(label)
    return this.statements(label)
      .map((statement) => stringContent(statement.operands[0] ?? ''))
      .join('')
  }

  freeLabel(prefix: string, taken: (label: string) => boolean = () => false) {
    for (let number = 1; ; number++) {
      const candidate = `${prefix}_${number}`
      if (!this.has(candidate) && !taken(candidate)) return candidate
    }
  }

  withStatement(id: number, draft: StatementDraft) {
    const index = this.indexOf(id)
    const current = this.lines[index]
    const [indent, tail] = current.kind === 'statement' ? [current.indent, current.tail] : ['\t', '']
    return this.spliced(index, 1, [{ ...formatStatement(draft.name, draft.operands, indent, tail), id }])
  }

  withStatementAfter(anchorId: number, draft: StatementDraft): [ScriptDocument, number] {
    const id = this.nextId
    const line = { ...formatStatement(draft.name, draft.operands), id }
    return [this.spliced(this.indexOf(anchorId) + 1, 0, [line], id + 1), id]
  }

  withoutLine(id: number) {
    return this.spliced(this.indexOf(id), 1, [])
  }

  withLineMoved(id: number, anchorId: number) {
    const moving = this.line(id)
    const without = this.withoutLine(id)
    return without.spliced(without.indexOf(anchorId) + 1, 0, [moving])
  }

  withSection(draft: SectionDraft) {
    if (this.has(draft.label)) throw new DuplicateLabelError(draft.label)
    const position = draft.after === undefined ? this.contentEnd() : this.section(draft.after).bodyEnd
    let id = this.nextId
    const separator = position > 0 ? [{ kind: 'blank' as const, raw: '', id: id++ }] : []
    const label = { ...formatLabel(draft.label, draft.global), id: id++ }
    const statements = draft.statements.map((statement) => ({
      ...formatStatement(statement.name, statement.operands),
      id: id++,
    }))
    return this.spliced(position, 0, [...separator, label, ...statements], id)
  }

  withoutSection(label: string) {
    const { start, bodyEnd } = this.section(label)
    const blankBefore = start > 0 && this.lines[start - 1].kind === 'blank'
    const blankAfter = this.lines[bodyEnd]?.kind === 'blank'
    if (blankBefore && bodyEnd === this.lines.length) return this.spliced(start - 1, bodyEnd - start + 1, [])
    const separator = blankAfter && (blankBefore || start === 0) ? 1 : 0
    return this.spliced(start, bodyEnd - start + separator, [])
  }

  withText(label: string, text: string) {
    if (!this.isText(label)) throw new NotTextError(label)
    const { start, bodyEnd } = this.section(label)
    let id = this.nextId
    const written = this.statements(label).map((statement) => stringContent(statement.operands[0]))
    const lines = textLines(text, lineBreaksOf(written)).map((line) => ({ ...formatStatement('.string', [`"${line}"`]), id: id++ }))
    return this.spliced(start + 1, bodyEnd - start - 1, lines, id)
  }

  withStatements(label: string, statements: readonly StatementDraft[]) {
    const { start, bodyEnd } = this.section(label)
    let id = this.nextId
    const lines = statements.map((statement) => ({ ...formatStatement(statement.name, statement.operands), id: id++ }))
    return this.spliced(start + 1, bodyEnd - start - 1, lines, id)
  }

  withLabelRenamed(label: string, replacement: string) {
    if (this.has(replacement)) throw new DuplicateLabelError(replacement)
    return this.withReferencesRenamed(label, replacement).withDefinitionRenamed(label, replacement)
  }

  withReferencesRenamed(label: string, replacement: string) {
    const lines = this.lines.map((line) => {
      if (line.kind !== 'statement' || !line.operands.includes(label)) return line
      const operands = line.operands.map((operand) => (operand === label ? replacement : operand))
      return { ...formatStatement(line.name, operands, line.indent, line.tail), id: line.id }
    })
    return new ScriptDocument(lines, this.endsWithNewline, this.nextId)
  }

  private withDefinitionRenamed(label: string, replacement: string) {
    const { start, label: current } = this.section(label)
    const renamed = formatLabel(replacement, current.global)
    return this.spliced(start, 1, [{ ...renamed, raw: renamed.raw + current.tail, tail: current.tail, id: current.id }])
  }

  private spliced(index: number, removed: number, inserted: readonly Line[], nextId = this.nextId) {
    const lines = [...this.lines.slice(0, index), ...inserted, ...this.lines.slice(index + removed)]
    return new ScriptDocument(lines, this.endsWithNewline || this.lines.length === 0, nextId)
  }

  private indexOf(id: number) {
    const index = this.lines.findIndex((line) => line.id === id)
    if (index < 0) throw new UnknownLineError(id)
    return index
  }

  private contentEnd() {
    return this.lines.findLastIndex(carriesMeaning) + 1
  }

  private findSections() {
    const starts = this.lines.flatMap((line, index) => (line.kind === 'label' ? [index] : []))
    return starts.map((start, position): Section => {
      const end = starts[position + 1] ?? this.lines.length
      const lastMeaningful = this.lines.slice(start, end).findLastIndex(carriesMeaning)
      return { label: this.lines[start] as LabelLine, start, bodyEnd: start + lastMeaningful + 1, end }
    })
  }
}

export {
  DuplicateLabelError,
  NotTextError,
  ScriptDocument,
  lineBreaksOf,
  textLines,
  UnknownLabelError,
  UnknownLineError,
  type LabelLine,
  type Line,
  type Section,
  type SectionDraft,
  type StatementDraft,
  type StatementLine,
}
