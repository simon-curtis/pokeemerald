import type { ConstantCategory } from '../project/constants'
import type { Block, Row, ScriptFlow } from '../project/scripts/flow'
import type { Macro, MacroCatalog } from '../project/scripts/macros'
import { arrange, type Point } from './layout'
import { metrics, nodeHeight, portKey } from './script-graph'

type Category = ConstantCategory | 'maps' | 'labels' | 'specials' | 'truths' | 'stringVariables'

interface Edge {
  readonly key: string
  readonly from: string
  readonly to: string
  readonly kind: 'flow' | 'next' | 'reference'
}

const spacing = { columnWidth: metrics.width + 90, rowGap: 36 }
const comparing = /^(goto|call)_if_(lt|eq|gt|le|ge|ne)$/
const fields: Readonly<Record<string, Category>> = {
  'playmoncry.mode': 'cryModes',
  'setweather.type': 'weathers',
  'fadescreen.mode': 'fades',
  'fadescreenspeed.mode': 'fades',
  'fadescreenswapbuffers.mode': 'fades',
  'turnobject.direction': 'directions',
  'turnvobject.direction': 'directions',
  'createvobject.direction': 'directions',
  'createvobject.graphicsId': 'objectGraphics',
  'setobjectmovementtype.movementType': 'movementTypes',
  'trainerbattle.type': 'trainerBattles',
  'special.function': 'specials',
  'specialvar.function': 'specials',
  'specialvar.output': 'variables',
  'gotostd.function': 'standardScripts',
  'callstd.function': 'standardScripts',
  'gotostd_if.function': 'standardScripts',
  'callstd_if.function': 'standardScripts',
  'dofieldeffect.animation': 'fieldEffects',
  'waitfieldeffect.animation': 'fieldEffects',
  'setrespawn.heallocation': 'healLocations',
  'setmetatile.metatileId': 'metatileLabels',
  'setmetatile.impassable': 'truths',
  'incrementgamestat.stat': 'gameStats',
  'multichoice.multichoiceId': 'multichoices',
  'multichoicedefault.multichoiceId': 'multichoices',
  'multichoicegrid.multichoiceId': 'multichoices',
  'drawboxtext.multichoiceId': 'multichoices',
  'setberrytree.berry': 'items',
  'setberrytree.growthStage': 'berryStages',
  'bufferstdstring.index': 'standardStrings',
  'getpokenewsactive.newsKind': 'pokenews',
  'setstepcallback.stepCbId': 'stepCallbacks',
  'buffercontestname.category': 'contestCategories',
  'copyvar.source': 'variables',
  'setorcopyvar.source': 'variables',
  'checkcoins.out': 'variables',
  'setmonmetlocation.location': 'regionSections',
}
const hints: readonly (readonly [RegExp, Category])[] = [
  [/^stringVarId$/, 'stringVariables'],
  [/^ignoreBPress$/, 'truths'],
  [/flag/i, 'flags'],
  [/species/i, 'species'],
  [/item/i, 'items'],
  [/song|music|fanfare/i, 'songs'],
  [/trainer/i, 'trainers'],
  [/^move(id)?$/i, 'moves'],
  [/^map$/i, 'maps'],
  [/decor/i, 'decorations'],
  [/local_?id/i, 'localIds'],
  [/text|script|movements|dest|ptr|pointer/i, 'labels'],
  [/var/i, 'variables'],
]

function linkedOperand(row: Row) {
  return row.target === undefined ? row.references[0]?.operand : row.operands.length - 1
}

const flowTargets = ['script', 'alias'] as const
const dataTargets = ['text', 'movement', 'data'] as const

function acceptedBy(row: Row): readonly Block['kind'][] {
  if (row.flow === 'jump' || row.flow === 'branch' || row.flow === 'call') return flowTargets
  return row.references.length > 0 ? dataTargets : []
}

function locals(block: Block) {
  return [...new Set(block.rows.flatMap((row) => row.references.filter((reference) => reference.local).map((reference) => reference.label)))]
}

function shownBlocks(flow: ScriptFlow, scope: string | null) {
  if (scope === null) return flow.blocks
  const reach = flow.reach(scope)
  return [...reach.blocks, ...reach.attachments]
}

function edgesOf(blocks: readonly Block[]): Edge[] {
  const shown = new Set(blocks.map((block) => block.label))
  return blocks.flatMap((block) => [
    ...(block.next !== undefined && shown.has(block.next)
      ? [{ key: `next:${block.label}`, from: portKey('next', block.label), to: portKey('top', block.next), kind: 'next' as const }]
      : []),
    ...block.rows.flatMap((row) =>
      row.references
        .filter((reference) => reference.local && shown.has(reference.label))
        .map((reference) => ({
          key: `${row.id}:${reference.operand}`,
          from: portKey('row', row.id),
          to: portKey('in', reference.label),
          kind: reference.label === row.target ? ('flow' as const) : ('reference' as const),
        })),
    ),
  ])
}

function arranged(flow: ScriptFlow, known: Readonly<Record<string, Point>>): Record<string, Point> {
  const blocks = flow.blocks
  const referenced = new Set(blocks.flatMap((block) => [...locals(block), ...(block.next === undefined ? [] : [block.next])]))
  const nodes = blocks.map((block) => ({
    label: block.label,
    height: nodeHeight(block),
    ...(block.next === undefined ? {} : { continuation: block.next }),
    branches: locals(block),
  }))
  const fresh = arrange(
    nodes,
    blocks.filter((block) => !referenced.has(block.label)).map((block) => block.label),
    spacing,
  )
  return Object.fromEntries(blocks.map((block) => [block.label, known[block.label] ?? fresh[block.label]]))
}

function categoryFor(catalog: MacroCatalog, macro: Macro | undefined, index: number): Category | null {
  const parameter = macro?.parameters[index]
  if (!macro || !parameter) return null
  if (macro.name === 'msgbox' && parameter.name === 'type') return 'messageBoxes'
  if (catalog.flow(macro.name) !== 'next' && catalog.flow(macro.name) !== 'end' && index === macro.parameters.length - 1) return 'labels'
  if (macro.name === 'setvar' || macro.name === 'addvar' || macro.name === 'subvar') return index === 0 ? 'variables' : null
  if (comparing.test(macro.name) && index === 0) return 'variables'
  return fields[`${macro.name}.${parameter.name}`] ?? hints.find(([pattern]) => pattern.test(parameter.name))?.[1] ?? null
}

function draftOf(macro: Macro) {
  return { name: macro.name, operands: macro.parameters.filter((parameter) => parameter.required).map((parameter) => parameter.fallback ?? '0') }
}

function rowText(row: Row) {
  return row.name === '' ? row.note : `${row.name} ${row.operands.join(', ')}`.trim()
}

export { acceptedBy, arranged, categoryFor, draftOf, edgesOf, linkedOperand, rowText, shownBlocks, type Category, type Edge }
