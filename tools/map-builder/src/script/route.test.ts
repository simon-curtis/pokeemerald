import { expect, test } from 'bun:test'
import { Blueprint } from '../project/scripts/blueprint'
import { ScriptDocument } from '../project/scripts/document'
import { ScriptFlow } from '../project/scripts/flow'
import { MacroCatalog } from '../project/scripts/macros'
import { fixture } from '../project/testing'
import { cardsOf } from './cards'
import { placedAt, stopSummary, stopsOf, travelledBefore, walkOperands } from './route'

test('earlier relative moves accumulate offsets and walkto sets an absolute position', async () => {
  const catalog = await MacroCatalog.load(fixture)
  const document = ScriptDocument.parse(
    [
      'Town_EventScript_Walk::',
      '\tapplymovement LOCALID_PLAYER, Town_Movement_1',
      '\twaitmovement 0',
      '\tapplymovement 2, Town_Movement_2',
      '\twalkto LOCALID_PLAYER, 12, 7',
      '\twaitmovement 0',
      '\tapplymovement LOCALID_PLAYER, Town_Movement_2',
      '\tapplymovement LOCALID_PLAYER, Town_Movement_1',
      '\tend',
      '',
      'Town_Movement_1:',
      '\twalk_right',
      '\twalk_right',
      '\tface_up',
      '\tstep_end',
      '',
      'Town_Movement_2:',
      '\twalk_down',
      '\tstep_end',
      '',
    ].join('\n'),
  )
  const flow = new ScriptFlow(document, 'data/maps/Town/scripts.inc', catalog, () => undefined)
  const blueprint = Blueprint.read(document, flow, catalog, 'Town_EventScript_Walk')
  const walkToStep = blueprint.steps.find((step) => step.name === 'walkto')!
  const afterWalkTo = blueprint.steps.at(-2)!
  const last = blueprint.steps.at(-1)!
  expect(travelledBefore(blueprint, document, blueprint.steps[1].id)).toEqual({})
  expect(travelledBefore(blueprint, document, walkToStep.id)).toEqual({
    LOCALID_PLAYER: { kind: 'offset', x: 2, y: 0 },
    '2': { kind: 'offset', x: 0, y: 1 },
  })
  expect(travelledBefore(blueprint, document, afterWalkTo.id)).toEqual({
    LOCALID_PLAYER: { kind: 'at', x: 12, y: 7 },
    '2': { kind: 'offset', x: 0, y: 1 },
  })
  expect(travelledBefore(blueprint, document, last.id)).toEqual({
    LOCALID_PLAYER: { kind: 'at', x: 12, y: 8 },
    '2': { kind: 'offset', x: 0, y: 1 },
  })
  expect(placedAt(undefined, { kind: 'at', x: 12, y: 7 })).toEqual({ x: 12, y: 7 })
  expect(placedAt({ x: 1, y: 6 }, { kind: 'offset', x: 2, y: 1 })).toEqual({ x: 3, y: 7 })
  expect(placedAt({ x: 1, y: 6 }, { kind: 'at', x: 10, y: 4 })).toEqual({ x: 10, y: 4 })
})

test('a walkto card shows the mover and destination coordinates', async () => {
  const catalog = await MacroCatalog.load(fixture)
  const document = ScriptDocument.parse(['Town_EventScript_Go::', '\twalkto LOCALID_PLAYER, 12, 7', '\twaitmovement 0', '\tend', ''].join('\n'))
  const flow = new ScriptFlow(document, 'data/maps/Town/scripts.inc', catalog, () => undefined)
  const blueprint = Blueprint.read(document, flow, catalog, 'Town_EventScript_Go')
  const cards = cardsOf(blueprint, document, flow, catalog, 'Go', [{ value: 'LOCALID_PLAYER', label: 'The player' }])
  const walk = cards.find((card) => card.command === 'walkto')!
  expect(walk.title).toBe('Walk to')
  expect(walk.fields).toEqual([
    { kind: 'value', index: 0, name: 'who', value: 'LOCALID_PLAYER', shown: 'The player', icon: undefined },
    { kind: 'destination', index: 1, name: 'to', value: '12,7', shown: '(12, 7)' },
    { kind: 'wait', index: -1, name: 'waits', value: 'waited', shown: 'until it finishes' },
  ])
})

test('a walkto chain reads as stops with facings and writes back the same operands', () => {
  const chain = ['LOCALID_PLAYER', '13', '6', 'DIR_SOUTH', '3', '9']
  const stops = stopsOf(chain)
  expect(stops).toEqual([
    { x: '13', y: '6', facing: 'DIR_SOUTH' },
    { x: '3', y: '9', facing: 'DIR_NONE' },
  ])
  expect(stopSummary(stops)).toBe('(13, 6)↓ › (3, 9)')
  expect(walkOperands('LOCALID_PLAYER', stops)).toEqual(chain)
  expect(walkOperands('2', stopsOf(['2', '4', '5']))).toEqual(['2', '4', '5'])
  expect(walkOperands('2', [{ x: '4', y: '5', facing: 'DIR_EAST' }])).toEqual(['2', '4', '5', 'DIR_EAST'])
})

test('after a walkto chain the mover stands on its last stop', async () => {
  const catalog = await MacroCatalog.load(fixture)
  const document = ScriptDocument.parse(
    ['Town_EventScript_Tour::', '\twalkto LOCALID_PLAYER, 13, 6, DIR_SOUTH, 3, 9', '\twaitmovement 0', '\tlock', '\tend', ''].join('\n'),
  )
  const flow = new ScriptFlow(document, 'data/maps/Town/scripts.inc', catalog, () => undefined)
  const blueprint = Blueprint.read(document, flow, catalog, 'Town_EventScript_Tour')
  expect(travelledBefore(blueprint, document, blueprint.steps.at(-1)!.id)).toEqual({ LOCALID_PLAYER: { kind: 'at', x: 3, y: 9 } })
  expect(blueprint.written(document).document.print()).toContain('walkto LOCALID_PLAYER, 13, 6, DIR_SOUTH, 3, 9')
})
