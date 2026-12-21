import type { ProjectFiles } from '../files'
import { splitOperands } from './syntax'

type MacroFamily = 'command' | 'movement' | 'map' | 'assembler'
type Flow = 'next' | 'end' | 'jump' | 'branch' | 'call'

interface MacroParameter {
  readonly name: string
  readonly required: boolean
  readonly fallback?: string
  readonly variadic: boolean
}

interface Macro {
  readonly name: string
  readonly family: MacroFamily
  readonly parameters: readonly MacroParameter[]
  readonly summary: string
}

const roots = ['asm/macros.inc', 'asm/macros/event.inc']
const inclusion = /^\s*\.include\s+"(asm\/macros\/[^"]+)"/gm
const families: Readonly<Record<string, MacroFamily>> = {
  'asm/macros/asm.inc': 'assembler',
  'asm/macros/function.inc': 'assembler',
  'asm/macros/map.inc': 'map',
  'asm/macros/movement.inc': 'movement',
}

const definition = /^\s*\.macro\s+([A-Za-z_][A-Za-z0-9_]*)\s*(.*)$/
const nested = /^\s*\.macro\b/
const closing = /^\s*\.endm\b/
const commentLine = /^\s*@\s?(.*)$/
const movementAction = /^\s*create_movement_action\s+([A-Za-z_][A-Za-z0-9_]*)\s*,/
const terminators = new Set(['end', 'return', 'gotostd', 'gotonative', 'step_end'])

function parameter(text: string): MacroParameter {
  const [declaration, fallback] = text.split('=')
  const [name, qualifier] = declaration.split(':')
  return {
    name: name.trim(),
    required: qualifier?.trim() === 'req',
    variadic: qualifier?.trim() === 'vararg',
    ...(fallback === undefined ? {} : { fallback: fallback.trim() }),
  }
}

function parameters(text: string) {
  return splitOperands(
    text
      .replace(/\s*@.*$/, '')
      .trim()
      .replace(/,?\s+(?=[A-Za-z_])/g, ', '),
  ).map(parameter)
}

function parseMacros(text: string, family: MacroFamily) {
  const macros: Macro[] = []
  let depth = 0
  let summary: string[] = []
  for (const line of text.split('\n')) {
    const comment = commentLine.exec(line)
    const opened = definition.exec(line)
    const action = movementAction.exec(line)
    if (depth === 0 && comment) summary.push(comment[1])
    else if (depth === 0 && opened) macros.push({ name: opened[1], family, parameters: parameters(opened[2]), summary: summary.join(' ') })
    else if (depth === 0 && action) macros.push({ name: action[1], family: 'movement', parameters: [], summary: '' })
    if (nested.test(line)) depth++
    else if (closing.test(line)) depth--
    if (!comment) summary = []
  }
  return macros
}

class MacroCatalog {
  private readonly byName: ReadonlyMap<string, Macro>

  constructor(macros: readonly Macro[]) {
    this.byName = new Map(macros.map((macro) => [macro.name, macro]))
  }

  static async load(files: ProjectFiles) {
    const texts = new Map<string, string>()
    const pending = [...roots]
    for (let path = pending.pop(); path !== undefined; path = pending.pop()) {
      if (texts.has(path)) continue
      const text = await files.readText(path)
      texts.set(path, text)
      pending.push(...[...text.matchAll(inclusion)].map((match) => match[1]))
    }
    return new MacroCatalog([...texts].flatMap(([path, text]) => parseMacros(text, families[path] ?? 'command')))
  }

  get all() {
    return [...this.byName.values()]
  }

  find(name: string) {
    return this.byName.get(name)
  }

  accepts(name: string, operandCount: number) {
    const macro = this.find(name)
    if (!macro) return false
    const required = macro.parameters.filter((each) => each.required).length
    const most = macro.parameters.some((each) => each.variadic) ? Infinity : macro.parameters.length
    return required <= operandCount && operandCount <= most
  }

  flow(name: string): Flow {
    if (terminators.has(name)) return 'end'
    if (name === 'goto') return 'jump'
    if (name === 'case' || name.startsWith('goto_if')) return 'branch'
    if (name === 'call' || name.startsWith('call_if')) return 'call'
    return 'next'
  }
}

export { MacroCatalog, parseMacros, type Flow, type Macro, type MacroFamily, type MacroParameter }
