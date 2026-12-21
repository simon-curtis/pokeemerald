import { beforeAll, expect, test } from 'bun:test'
import { corpus, fixture } from '../testing'
import { Blueprint, entryId, NotBlueprintError } from './blueprint'
import { ScriptDocument } from './document'
import { ScriptFlow } from './flow'
import { ScriptLibrary } from './library'
import { MacroCatalog } from './macros'

let catalog: MacroCatalog

beforeAll(async () => {
  catalog = await MacroCatalog.load(fixture)
})

const path = 'data/maps/Test/scripts.inc'
const flowOf = (document: ScriptDocument, macros = catalog) => new ScriptFlow(document, path, macros, () => undefined)
const read = (text: string, entry: string) => {
  const document = ScriptDocument.parse(text)
  return { document, blueprint: Blueprint.read(document, flowOf(document), catalog, entry) }
}

function program(document: ScriptDocument, flow: ScriptFlow, entry: string) {
  const blocks = new Map(flow.blocks.map((block) => [block.label, block]))
  const settled = (label: string, index: number, depth = 0): string | undefined => {
    const block = blocks.get(label)
    if (!block || depth > 500) return undefined
    const rows = block.rows.filter((row) => row.name !== '')
    const row = rows[index]
    if (!row) return block.next === undefined ? undefined : settled(block.next, 0, depth + 1)
    if (row.name === 'goto' && row.target !== undefined && document.has(row.target)) return settled(row.target, 0, depth + 1)
    return `${label} ${index}`
  }
  const numbers = new Map<string, number>()
  const lines: string[] = []
  const visit = (position: string | undefined): string => {
    if (position === undefined) return 'nowhere'
    if (numbers.has(position)) return `#${numbers.get(position)}`
    const number = numbers.size
    numbers.set(position, number)
    const [label, index] = [position.slice(0, position.lastIndexOf(' ')), Number(position.slice(position.lastIndexOf(' ') + 1))]
    const row = blocks.get(label)!.rows.filter((each) => each.name !== '')[index]
    const slot = lines.push('') - 1
    const operands = row.operands.map((operand) =>
      blocks.has(operand) && ['script', 'alias'].includes(blocks.get(operand)!.kind) ? visit(settled(operand, 0)) : operand,
    )
    const onward = row.flow === 'end' || row.flow === 'jump' ? '' : ` then ${visit(settled(label, index + 1))}`
    lines[slot] = `#${number} ${row.name} ${operands.join(', ')}${onward}`
    return `#${number}`
  }
  visit(settled(entry, 0))
  return lines
}

const groudon = `Town_EventScript_Groudon::
	lock
	faceplayer
	msgbox Town_Text_Hello, MSGBOX_DEFAULT
	msgbox Town_Text_Asks, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, YES, Town_EventScript_Pleased
	msgbox Town_Text_Hurt, MSGBOX_DEFAULT
	release
	end

Town_EventScript_Pleased::
	msgbox Town_Text_Pleased, MSGBOX_DEFAULT
	release
	end

Town_Text_Hello:
	.string "Hello$"
`

test('a locked script reads as an entry, its steps and a yes or no question', () => {
  const { blueprint } = read(groudon, 'Town_EventScript_Groudon')
  expect([blueprint.locks, blueprint.faces]).toEqual(['lock', true])
  expect(blueprint.steps.map((step) => `${step.id} ${step.kind} ${step.name}`)).toEqual([
    'entry entry ',
    'Town_EventScript_Groudon+0 command msgbox',
    'Town_EventScript_Groudon+1 ask msgbox',
    'Town_EventScript_Groudon+2 command msgbox',
    'Town_EventScript_Pleased+0 command msgbox',
  ])
  expect(blueprint.step('Town_EventScript_Groudon+1').outs).toEqual({ yes: 'Town_EventScript_Pleased+0', no: 'Town_EventScript_Groudon+2' })
})

test('writing an unchanged script gives the same file back', () => {
  const { document, blueprint } = read(groudon, 'Town_EventScript_Groudon')
  expect(blueprint.written(document).document.print()).toBe(groudon)
})

test('a step added on a wire sits between the two steps and keeps the ending', () => {
  const { document, blueprint } = read(groudon, 'Town_EventScript_Groudon')
  const [between] = blueprint.added([{ name: 'playse', operands: ['SE_PIN'] }], { id: entryId, pin: 'next' })
  const [after, [last]] = between.added([{ name: 'closemessage', operands: [] }], { id: 'Town_EventScript_Pleased+0', pin: 'next' })
  const written = after.written(document)
  const text = written.document.print()
  expect(text).toContain('\tfaceplayer\n\tplayse SE_PIN\n\tmsgbox Town_Text_Hello, MSGBOX_DEFAULT\n')
  expect(text).toContain('\tmsgbox Town_Text_Pleased, MSGBOX_DEFAULT\n\tclosemessage\n\trelease\n\tend\n')
  expect(written.keys.get(last)).toBe('Town_EventScript_Pleased+1')
})

test('removing a step joins its neighbours, and a step left unwired is kept', () => {
  const { document, blueprint } = read(groudon, 'Town_EventScript_Groudon')
  const text = blueprint.without('Town_EventScript_Groudon+0').connected('Town_EventScript_Groudon+1', 'yes', undefined).written(document).document.print()
  expect(text).toContain('\tfaceplayer\n\tmsgbox Town_Text_Asks, MSGBOX_YESNO\n\tgoto_if_eq VAR_RESULT, NO, ')
  expect(text).toContain('Town_EventScript_Pleased::\n\tmsgbox Town_Text_Pleased, MSGBOX_DEFAULT\n')
  const again = read(text, 'Town_EventScript_Groudon').blueprint
  expect(again.steps.map((step) => step.name)).toEqual(['', 'msgbox', 'msgbox', 'msgbox'])
})

test('an unwired condition carries on with the next step', () => {
  const { document, blueprint } = read(groudon, 'Town_EventScript_Groudon')
  const [next] = blueprint.added([{ name: 'goto_if_set', operands: ['FLAG_SYS_POKEMON_GET', ''] }], { id: entryId, pin: 'next' })
  const text = next.written(document).document.print()
  expect(program(ScriptDocument.parse(text), flowOf(ScriptDocument.parse(text)), 'Town_EventScript_Groudon')[2]).toBe(
    '#2 goto_if_set FLAG_SYS_POKEMON_GET, #3 then #3',
  )
})

test('every script in the engine means the same after it is read and written', async () => {
  const [library, macros] = await Promise.all([ScriptLibrary.load(corpus), MacroCatalog.load(corpus)])
  const counts = { read: 0, refused: 0 }
  for (const file of library.paths) {
    const document = library.document(file)
    const flow = new ScriptFlow(document, file, macros, library.owner)
    for (const block of flow.blocks.filter((each) => each.global && each.kind === 'script')) {
      let blueprint: Blueprint
      try {
        blueprint = Blueprint.read(document, flow, macros, block.label)
        counts.read++
      } catch (error) {
        if (!(error instanceof NotBlueprintError)) throw new Error(`${block.label}: ${error}`)
        counts.refused++
        continue
      }
      const written = blueprint.written(document)
      const next = new ScriptFlow(written.document, file, macros, library.owner)
      const [before, after] = [program(document, flow, block.label), program(written.document, next, block.label)]
      if (before.join('\n') !== after.join('\n')) throw new Error(`${block.label} changed meaning\n${before.join('\n')}\n---\n${after.join('\n')}`)
      const again = Blueprint.read(written.document, next, macros, block.label)
      expect(again.steps.map((step) => step.id).sort()).toEqual([entryId, ...written.keys.values()].filter((id) => !id.includes('stub')).sort())
      expect(again.written(written.document).document.print()).toBe(written.document.print())
    }
  }
  expect(counts.read).toBeGreaterThan(counts.refused * 15)
}, 120_000)

test('a wait beside the step it belongs to is a switch on that step, not a step of its own', () => {
  const source = [
    'Town_EventScript_Roar::',
    '\twaitse',
    '\tplaymoncry SPECIES_GROUDON, CRY_MODE_ENCOUNTER',
    '\twaitmoncry',
    '\tplayse SE_PIN',
    '\tend',
    '',
  ].join('\n')
  const { document, blueprint } = read(source, 'Town_EventScript_Roar')
  const [cry, sound] = blueprint.steps.filter((step) => step.kind === 'command')
  expect(blueprint.steps.map((step) => step.name)).toEqual(['', 'playmoncry', 'playse'])
  expect([cry.quiet, cry.waited, sound.waited]).toEqual([true, true, undefined])
  expect(blueprint.written(document).document.print()).toBe(source)
  const loud = blueprint.withWait(cry.id, 'quiet', false).withWait(sound.id, 'waited', true).written(document).document.print()
  expect(loud).toBe(source.replace('\twaitse\n', '').replace('SE_PIN\n', 'SE_PIN\n\twaitse\n'))
})

test('a wait one step later means the step in between runs alongside', () => {
  const source = [
    'Town_EventScript_Roar::',
    '\tplaymoncry SPECIES_GROUDON, CRY_MODE_ENCOUNTER',
    '\tmsgbox Town_Text_Roar, MSGBOX_DEFAULT',
    '\twaitmoncry',
    '\tend',
    '',
  ].join('\n')
  const { document, blueprint } = read(source, 'Town_EventScript_Roar')
  const [cry, say] = blueprint.steps.filter((step) => step.kind === 'command')
  expect(blueprint.steps.map((step) => step.name)).toEqual(['', 'playmoncry', 'msgbox'])
  expect([cry.over, say.stop]).toEqual([true, 'end'])
  expect(blueprint.written(document).document.print()).toBe(source)
  const waited = blueprint.withWait(cry.id, 'waited', true).written(document).document.print()
  expect(waited).toBe(source.replace('\twaitmoncry\n', '').replace('ENCOUNTER\n', 'ENCOUNTER\n\twaitmoncry\n'))
  expect(blueprint.without(say.id).written(document).document.print()).toBe(source.replace('\tmsgbox Town_Text_Roar, MSGBOX_DEFAULT\n', ''))
})

test('walkto pairs with waitmovement like applymovement and switches cleanly from applymovement', () => {
  const source = [
    'Town_EventScript_Walk::',
    '\twalkto LOCALID_PLAYER, 12, 7',
    '\twaitmovement 0',
    '\twalkto 2, 4, 5',
    '\tmsgbox Town_Text_Walk, MSGBOX_DEFAULT',
    '\twaitmovement 0',
    '\tend',
    '',
  ].join('\n')
  const { document, blueprint } = read(source, 'Town_EventScript_Walk')
  const [first, second] = blueprint.steps.filter((step) => step.name === 'walkto')
  expect([first.waited, second.over]).toEqual([true, true])
  expect(blueprint.written(document).document.print()).toBe(source)

  const switched = read(
    ['Town_EventScript_Move::', '\tapplymovement LOCALID_PLAYER, Town_Movement_1', '\twaitmovement 0', '\tend', ''].join('\n'),
    'Town_EventScript_Move',
  )
  const move = switched.blueprint.steps[1]
  const rewritten = switched.blueprint.withCommand(move.id, 'walkto', ['LOCALID_PLAYER', '13', '6']).written(switched.document).document.print()
  expect(rewritten).toBe(['Town_EventScript_Move::', '\twalkto LOCALID_PLAYER, 13, 6', '\twaitmovement 0', '\tend', ''].join('\n'))
})
