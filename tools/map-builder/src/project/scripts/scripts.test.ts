import { beforeAll, describe, expect, test } from 'bun:test'
import { repository } from '../testing'
import { DuplicateLabelError, ScriptDocument, textLines } from './document'
import { ScriptFlow } from './flow'
import { ScriptLibrary } from './library'
import { MacroCatalog } from './macros'
import { resynthesized } from './syntax'

const birchsLab = 'data/maps/LittlerootTown_ProfessorBirchsLab/scripts.inc'
const giveCyndaquil = 'LittlerootTown_ProfessorBirchsLab_EventScript_GiveCyndaquil'

let library: ScriptLibrary
let catalog: MacroCatalog

function changedLines(before: string, after: string) {
  const [old, current] = [before.split('\n'), after.split('\n')]
  return current.flatMap((line, index) => (line === old[index] ? [] : [index]))
}

beforeAll(async () => {
  library = await ScriptLibrary.load(repository)
  catalog = await MacroCatalog.load(repository)
})

describe('every script file in the game', () => {
  test('prints back byte for byte', async () => {
    expect(library.paths.length).toBeGreaterThan(550)
    for (const path of library.paths) expect(library.document(path).print()).toBe(await repository.readText(path))
  })

  test('has no line the lexer cannot classify', () => {
    const opaque = library.paths.flatMap((path) => library.document(path).lines.filter((line) => line.kind === 'opaque'))
    expect(opaque).toEqual([])
  })

  test('uses only macros the catalog knows, with operand counts they accept', () => {
    const rejected = library.paths.flatMap((path) =>
      library
        .document(path)
        .lines.filter((line) => line.kind === 'statement' && !line.name.startsWith('.'))
        .filter((line) => line.kind === 'statement' && !catalog.accepts(line.name, line.operands.length))
        .map((line) => line.raw),
    )
    expect(rejected).toEqual([])
  })

  test('rebuilds statements from their parsed fields unless operands are column aligned', () => {
    const statements = library.paths.flatMap((path) => library.document(path).lines.filter((line) => line.kind === 'statement'))
    const differing = statements.filter((line) => resynthesized(line) !== line.raw)
    expect(differing.length).toBeLessThan(100)
    expect(differing.every((line) => / {2,}/.test(line.raw))).toBe(true)
  })

  test('splits text back into the lines it was written in', () => {
    const mismatched = library.paths.flatMap((path) => {
      const document = library.document(path)
      return document.labels.filter((label) => {
        if (!document.isText(label)) return false
        const written = document.statements(label).map((statement) => statement.operands[0].slice(1, -1))
        return JSON.stringify(textLines(document.text(label))) !== JSON.stringify(written)
      })
    })
    expect(mismatched.length).toBeLessThanOrEqual(1)
  })

  test('resolves labels defined in shared script files', () => {
    expect(library.owner('Common_EventScript_NoMoreRoomForPokemon')).toStartWith('data/scripts/')
    expect(library.owner(giveCyndaquil)).toBe(birchsLab)
  })
})

describe('flow', () => {
  test('givemon continues into the statements after it', () => {
    const block = new ScriptFlow(library.document(birchsLab), birchsLab, catalog, library.owner).block(giveCyndaquil)
    const names = block.rows.map((row) => row.name)
    expect(names.slice(names.indexOf('givemon'))).toEqual(['givemon', 'goto_if_eq', 'goto_if_eq', 'hidemonpic', 'goto', 'end'])
    expect(block.rows[names.indexOf('givemon')].flow).toBe('next')
    expect(block.rows[names.indexOf('goto_if_eq')].target).toBe('LittlerootTown_ProfessorBirchsLab_EventScript_SendCyndaquilToParty')
    expect(block.next).toBeUndefined()
  })

  test('reach separates graph blocks, text attachments and labels owned by other files', () => {
    const reach = new ScriptFlow(library.document(birchsLab), birchsLab, catalog, library.owner).reach(giveCyndaquil)
    expect(reach.blocks.every((block) => block.kind === 'script' || block.kind === 'alias')).toBe(true)
    expect(reach.blocks.length).toBeGreaterThan(3)
    expect(reach.attachments.some((block) => block.kind === 'text')).toBe(true)
    expect(reach.external.map((reference) => reference.label)).toContain('Common_EventScript_NoMoreRoomForPokemon')
  })

  test('a section without a terminator falls through to the next label', () => {
    const document = ScriptDocument.parse('A::\n\tsetflag FLAG_X\n\nB::\n\tend\n')
    expect(new ScriptFlow(document, 'a.inc', catalog, () => undefined).block('A').next).toBe('B')
  })
})

describe('edits', () => {
  test('changing one statement changes exactly that line of a real file', () => {
    const document = library.document(birchsLab)
    const target = document.statements(giveCyndaquil).find((statement) => statement.name === 'givemon')!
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
