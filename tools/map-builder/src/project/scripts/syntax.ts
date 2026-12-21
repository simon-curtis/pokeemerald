interface Blank {
  readonly kind: 'blank'
  readonly raw: string
}

interface Comment {
  readonly kind: 'comment'
  readonly raw: string
}

interface Preprocessor {
  readonly kind: 'preprocessor'
  readonly raw: string
}

interface Opaque {
  readonly kind: 'opaque'
  readonly raw: string
}

interface Label {
  readonly kind: 'label'
  readonly raw: string
  readonly name: string
  readonly global: boolean
  readonly tail: string
}

interface Statement {
  readonly kind: 'statement'
  readonly raw: string
  readonly indent: string
  readonly name: string
  readonly gap: string
  readonly operands: readonly string[]
  readonly tail: string
}

type Syntax = Blank | Comment | Preprocessor | Opaque | Label | Statement

const labelPattern = /^([A-Za-z_][A-Za-z0-9_]*)(::?)(\s*)(.*)$/
const statementPattern = /^(\s*)([.A-Za-z_][A-Za-z0-9_.]*)(\s*)(.*)$/
const identifierPattern = /^[A-Za-z_][A-Za-z0-9_]*$/

function commentStart(text: string) {
  let quoted = false
  for (let index = 0; index < text.length; index++) {
    const character = text[index]
    if (quoted && character === '\\') index++
    else if (character === '"') quoted = !quoted
    else if (quoted) continue
    else if (character === '@') return index
    else if (character === '/' && (text[index + 1] === '/' || text[index + 1] === '*')) return index
  }
  return text.length
}

function splitOperands(code: string) {
  const operands: string[] = []
  let depth = 0
  let quoted = false
  let start = 0
  for (let index = 0; index < code.length; index++) {
    const character = code[index]
    if (quoted && character === '\\') index++
    else if (character === '"') quoted = !quoted
    else if (quoted) continue
    else if (character === '(') depth++
    else if (character === ')') depth--
    else if (character === ',' && depth === 0) {
      operands.push(code.slice(start, index).trim())
      start = index + 1
    }
  }
  const last = code.slice(start).trim()
  if (last !== '' || operands.length > 0) operands.push(last)
  return operands
}

function splitTail(text: string) {
  const comment = commentStart(text)
  const code = text.slice(0, comment).trimEnd()
  return { code, tail: text.slice(code.length) }
}

function isComment(text: string) {
  return text.startsWith('@') || text.startsWith('//') || text.startsWith('/*')
}

function formatStatement(name: string, operands: readonly string[], indent = '\t', tail = ''): Statement {
  const gap = operands.length > 0 ? ' ' : ''
  return { kind: 'statement', raw: `${indent}${name}${gap}${operands.join(', ')}${tail}`, indent, name, gap, operands, tail }
}

function formatLabel(name: string, global: boolean): Label {
  return { kind: 'label', raw: `${name}${global ? '::' : ':'}`, name, global, tail: '' }
}

function resynthesized(statement: Statement) {
  const { indent, name, gap, operands, tail } = statement
  return `${indent}${name}${operands.length > 0 ? gap : ''}${operands.join(', ')}${tail}`
}

class Lexer {
  private insideBlockComment = false

  read(raw: string): Syntax {
    if (this.insideBlockComment) {
      this.insideBlockComment = !raw.includes('*/')
      return { kind: 'comment', raw }
    }
    const trimmed = raw.trim()
    if (trimmed === '') return { kind: 'blank', raw }
    if (isComment(trimmed)) {
      this.insideBlockComment = trimmed.startsWith('/*') && !trimmed.includes('*/')
      return { kind: 'comment', raw }
    }
    if (trimmed.startsWith('#')) return { kind: 'preprocessor', raw }
    return this.label(raw) ?? this.statement(raw) ?? { kind: 'opaque', raw }
  }

  private label(raw: string): Label | undefined {
    const match = labelPattern.exec(raw)
    if (!match) return undefined
    const [, name, colons, space, rest] = match
    if (rest !== '' && !isComment(rest)) return undefined
    return { kind: 'label', raw, name, global: colons === '::', tail: space + rest }
  }

  private statement(raw: string): Statement | undefined {
    const match = statementPattern.exec(raw)
    if (!match) return undefined
    const [, indent, name, gap, rest] = match
    if (gap === '' && rest !== '') return undefined
    const { code, tail } = splitTail(rest)
    if (code.includes('/*')) return undefined
    const leadingTail = code === '' ? gap : ''
    return {
      kind: 'statement',
      raw,
      indent,
      name,
      gap: code === '' ? '' : gap,
      operands: splitOperands(code),
      tail: leadingTail + tail,
    }
  }
}

function isIdentifier(text: string) {
  return identifierPattern.test(text)
}

export {
  formatLabel,
  formatStatement,
  isIdentifier,
  Lexer,
  resynthesized,
  splitOperands,
  type Blank,
  type Comment,
  type Label,
  type Opaque,
  type Preprocessor,
  type Statement,
  type Syntax,
}
