import { expect, test } from 'bun:test'
import { Blueprint } from '../project/scripts/blueprint'
import { ScriptDocument } from '../project/scripts/document'
import { ScriptFlow } from '../project/scripts/flow'
import { MacroCatalog } from '../project/scripts/macros'
import { fixture } from '../project/testing'
import { cardsOf } from './cards'
import { goalOf, movesIn, movesOf, moveSummary, runsOf, travelled, travelOf, walkingTo, type Landmark } from './moves'
import { placedAt, travelledBefore } from './route'

const source = [
  'Town_EventScript_Tour::',
  '\tapplymovement LOCALID_PLAYER, Town_Movement_Right',
  '\twaitmovement 0',
  '\tapplymovement 2, Town_Movement_Down',
  '\tapplymovement LOCALID_PLAYER, Town_Movement_Tour',
  '\twaitmovement 0',
  '\tapplymovement LOCALID_PLAYER, Town_Movement_Down',
  '\tend',
  '',
  'Town_Movement_Right:',
  '\twalk_right',
  '\twalk_right',
  '\tface_up',
  '\tstep_end',
  '',
  'Town_Movement_Down:',
  '\twalk_down',
  '\tstep_end',
  '',
  'Town_Movement_Tour:',
  '\twalk_to 13, 6',
  '\tface_up',
  '\twalk_right',
  '\twalk_right',
  '\twalk_to 3, 9',
  '\twalk_to 3, 9',
  '\tstep_end',
  '',
].join('\n')

const pond: Landmark = { kind: 'place', value: 'PLACE_TOWN_1', label: 'By the pond', at: { x: 5, y: 9 } }
const kyogre: Landmark = { kind: 'character', value: '2', label: 'Kyogre (2)', at: { x: 12, y: 6 } }
const landmarks = [pond, kyogre]

async function tour() {
  const catalog = await MacroCatalog.load(fixture)
  const document = ScriptDocument.parse(source)
  const flow = new ScriptFlow(document, 'data/maps/Town/scripts.inc', catalog, () => undefined)
  return { catalog, document, flow, blueprint: Blueprint.read(document, flow, catalog, 'Town_EventScript_Tour') }
}

test('steps shift a mover and a tile to walk to places it', async () => {
  const { document, blueprint } = await tour()
  const [, first, , third, last] = blueprint.steps
  expect(travelledBefore(blueprint, document, first.id, landmarks)).toEqual({})
  expect(travelledBefore(blueprint, document, third.id, landmarks)).toEqual({
    LOCALID_PLAYER: { kind: 'offset', x: 2, y: 0 },
    '2': { kind: 'offset', x: 0, y: 1 },
  })
  expect(travelledBefore(blueprint, document, last.id, landmarks).LOCALID_PLAYER).toEqual({ kind: 'at', x: 3, y: 9 })
  expect(placedAt(undefined, { kind: 'at', x: 12, y: 7 })).toEqual({ x: 12, y: 7 })
  expect(placedAt({ x: 1, y: 6 }, { kind: 'offset', x: 2, y: 1 })).toEqual({ x: 3, y: 7 })
})

test('a move list mixes tiles, turns and steps, and writes back unchanged', async () => {
  const { document } = await tour()
  const moves = movesIn(document, 'Town_Movement_Tour')
  const runs = runsOf(moves)
  expect(runs.map(({ name, count }) => [name, count])).toEqual([
    ['walk_to', 1],
    ['face_up', 1],
    ['walk_right', 2],
    ['walk_to', 1],
    ['walk_to', 1],
  ])
  const end = { name: 'step_end', operands: [] }
  expect(document.withStatements('Town_Movement_Tour', [...movesOf(runs), end]).print()).toBe(source)
  expect(travelOf(moves, landmarks)).toBe('Ends on (3, 9)')
  expect(travelOf([walkingTo({ x: 4, y: 4 }), { name: 'walk_down', operands: [] }], landmarks)).toBe('Ends on (4, 5)')
  expect(travelOf(moves.slice(1, 4), landmarks)).toBe('Ends 2 right of where it started')
})

test('a Move card lists its moves in order', async () => {
  const { catalog, document, flow, blueprint } = await tour()
  const cards = cardsOf(blueprint, document, flow, catalog, 'Tour', [])
  expect(cards[3].fields.find((field) => field.kind === 'moves')?.shown).toBe('(13, 6) › face ↑ › →2 › (3, 9) › (3, 9)')
})

test('named places and characters are destinations that keep their names', () => {
  const [step, turn] = [
    { name: 'walk_right', operands: [] },
    { name: 'face_up', operands: [] },
  ]
  expect(walkingTo(pond)).toEqual({ name: 'walk_to', operands: ['PLACE_TOWN_1'] })
  expect(walkingTo(kyogre)).toEqual({ name: 'walk_to_object', operands: ['2'] })
  expect(goalOf(walkingTo(pond), landmarks)).toEqual(pond)
  expect(goalOf(walkingTo(pond), [])).toMatchObject({ kind: 'place', missing: true })
  expect(moveSummary([walkingTo(pond), turn, walkingTo(kyogre)], landmarks)).toBe('By the pond › face ↑ › Kyogre (2)')
  expect(travelOf([walkingTo(pond), turn], landmarks)).toBe('Ends at By the pond')
  expect(travelOf([walkingTo(pond), step], landmarks)).toBe('Ends on (6, 9)')
  expect(travelOf([walkingTo(kyogre), turn], landmarks)).toBe('Ends next to Kyogre (2)')
  expect(travelOf([walkingTo(kyogre), step], landmarks)).toBe('Ends near Kyogre (2)')
  expect(placedAt({ x: 1, y: 1 }, travelled([walkingTo(kyogre)], landmarks))).toBeUndefined()
})
