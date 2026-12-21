import { beforeAll, describe, expect, test } from 'bun:test'
import { fixture } from '../testing'
import { DuplicateLabelError, ScriptDocument } from './document'
import { ScriptFlow } from './flow'
import { ScriptLibrary } from './library'
import { MacroCatalog } from './macros'

const townA = 'data/maps/TownA/scripts.inc'
const giveStarter = 'TownA_EventScript_GiveStarter'

let library: ScriptLibrary
let catalog: MacroCatalog

function changedLines(before: string, after: string) {
  const [old, current] = [before.split('\n'), after.split('\n')]
  return current.flatMap((line, index) => (line === old[index] ? [] : [index]))
}

beforeAll(async () => {
  library = await ScriptLibrary.load(fixture)
  catalog = await MacroCatalog.load(fixture)
})

test('labels resolve to the file that defines them, shared files included', () => {
  expect(library.owner('Common_EventScript_PkmnCenterNurse')).toBe('data/scripts/pkmn_center_nurse.inc')
  expect(library.owner(giveStarter)).toBe(townA)
})

describe('flow', () => {
  test('givemon continues into the statements after it', () => {
    const block = new ScriptFlow(library.document(townA), townA, catalog, library.owner).block(giveStarter)
    const names = block.rows.map((row) => row.name)
    expect(names.slice(names.indexOf('givemon'))).toEqual(['givemon', 'goto_if_eq', 'goto_if_eq', 'hidemonpic', 'goto', 'end'])
    expect(block.rows[names.indexOf('givemon')].flow).toBe('next')
    expect(block.rows[names.indexOf('goto_if_eq')].target).toBe('TownA_EventScript_StarterToParty')
    expect(block.next).toBeUndefined()
  })

  test('reach separates graph blocks, text attachments and labels owned by other files', () => {
    const reach = new ScriptFlow(library.document(townA), townA, catalog, library.owner).reach(giveStarter)
    expect(reach.blocks.every((block) => block.kind === 'script' || block.kind === 'alias')).toBe(true)
    expect(reach.blocks.map((block) => block.label)).toEqual([giveStarter, 'TownA_EventScript_StarterToParty', 'TownA_EventScript_StarterToPC'])
    expect(reach.attachments.some((block) => block.kind === 'text')).toBe(true)
    expect(reach.external.map((reference) => reference.label)).toContain('Common_EventScript_NoRoom')
  })

  test('a section without a terminator falls through to the next label', () => {
    const document = ScriptDocument.parse('A::\n\tsetflag FLAG_X\n\nB::\n\tend\n')
    expect(new ScriptFlow(document, 'a.inc', catalog, () => undefined).block('A').next).toBe('B')
  })
})

describe('edits', () => {
  test('changing one statement changes exactly that line of a file', () => {
    const document = library.document(townA)
    const target = document.statements(giveStarter).find((statement) => statement.name === 'givemon')!
    const edited = document.withStatement(target.id, { name: 'givemon', operands: ['SPECIES_TOTODILE', '7'] })
    const changed = changedLines(document.print(), edited.print())
    expect(changed).toEqual([document.lines.indexOf(target)])
    expect(edited.print().split('\n')[changed[0]]).toBe('\tgivemon SPECIES_TOTODILE, 7')
  })

  test('an edited statement keeps its trailing comment', () => {
    const document = ScriptDocument.parse('A::\n\tfinditem ITEM_MASTER_BALL      // Unused\n\tend\n')
    const [statement] = document.statements('A')
    const edited = document.withStatement(statement.id, { name: 'finditem', operands: ['ITEM_POTION', '2'] })
    expect(edited.print()).toBe('A::\n\tfinditem ITEM_POTION, 2      // Unused\n\tend\n')
  })

  test('an @ inside a string is text, not a comment', () => {
    const document = ScriptDocument.parse('A_Text:\n\t.string "Mail me@home$" @ note\n')
    expect(document.text('A_Text')).toBe('Mail me@home$')
  })

  test('inserting, moving and removing statements leaves other sections alone', () => {
    const document = ScriptDocument.parse('A::\n\tlock\n\tend\n\nB::\n\trelease\n\tend\n')
    const [lock, end] = document.statements('A')
    const [inserted, id] = document.withStatementAfter(lock.id, { name: 'faceplayer', operands: [] })
    expect(inserted.print()).toBe('A::\n\tlock\n\tfaceplayer\n\tend\n\nB::\n\trelease\n\tend\n')
    expect(inserted.withLineMoved(id, end.id).print()).toBe('A::\n\tlock\n\tend\n\tfaceplayer\n\nB::\n\trelease\n\tend\n')
    expect(inserted.withoutLine(id).print()).toBe(document.print())
    expect(inserted.owner(id)?.label.name).toBe('A')
  })

  test('new sections go where asked and never reuse a label', () => {
    const document = ScriptDocument.parse('A::\n\tend\n\nMap_EventScript_1::\n\tend\n')
    const label = document.freeLabel('Map_EventScript')
    expect(label).toBe('Map_EventScript_2')
    const draft = { label, global: true, statements: [{ name: 'end', operands: [] }] }
    expect(document.withSection({ ...draft, after: 'A' }).print()).toBe('A::\n\tend\n\nMap_EventScript_2::\n\tend\n\nMap_EventScript_1::\n\tend\n')
    expect(document.withSection(draft).print()).toBe('A::\n\tend\n\nMap_EventScript_1::\n\tend\n\nMap_EventScript_2::\n\tend\n')
    expect(document.withSection(draft).withoutSection(label).print()).toBe(document.print())
    expect(() => document.withSection({ ...draft, label: 'A' })).toThrow(DuplicateLabelError)
  })

  test('an edited text keeps the way it was split into lines', () => {
    const document = ScriptDocument.parse(
      'One_Text:\n\t.string "Hi\\nthere.\\pBye$"\n\nShort_Text:\n\t.string "Short$"\n\nPages_Text:\n\t.string "A\\nb.\\p"\n\t.string "C$"\n',
    )
    expect(document.withText('One_Text', 'Hello\\nthere.\\pGoodbye$').statements('One_Text')).toHaveLength(1)
    expect(document.withText('Short_Text', 'Longer\\nnow$').print()).toContain('Short_Text:\n\t.string "Longer\\n"\n\t.string "now$"\n')
    expect(document.withText('Pages_Text', 'A\\nb.\\pC\\nd.\\pE$').print()).toContain('\t.string "A\\nb.\\p"\n\t.string "C\\nd.\\p"\n\t.string "E$"\n')
  })

  test('text is rewritten in place and renames follow references', () => {
    const document = ScriptDocument.parse('A::\n\tmsgbox A_Text, MSGBOX_NPC\n\tend\n\nA_Text:\n\t.string "Hi$"\n')
    expect(document.withText('A_Text', 'Hello\\nthere!$').print()).toBe(
      'A::\n\tmsgbox A_Text, MSGBOX_NPC\n\tend\n\nA_Text:\n\t.string "Hello\\n"\n\t.string "there!$"\n',
    )
    expect(document.withLabelRenamed('A_Text', 'A_Text_Hello').print()).toBe(
      'A::\n\tmsgbox A_Text_Hello, MSGBOX_NPC\n\tend\n\nA_Text_Hello:\n\t.string "Hi$"\n',
    )
  })
})
