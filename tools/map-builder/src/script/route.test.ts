import { expect, test } from 'bun:test'
import { Blueprint } from '../project/scripts/blueprint'
import { ScriptDocument } from '../project/scripts/document'
import { ScriptFlow } from '../project/scripts/flow'
import { MacroCatalog } from '../project/scripts/macros'
import { fixture } from '../project/testing'
import { movesAlong, routeBetween, travelledBefore } from './route'

const open = { width: 12, height: 4, blocked: () => false }

test('a clear run is a straight line of walks', () => {
  const route = routeBetween(open, { x: 1, y: 1 }, { x: 11, y: 1 })!
  expect(movesAlong(route, 'walk_')).toEqual(Array.from({ length: 10 }, () => 'walk_right'))
})

test('the route goes round what is in the way and gives up when walled in', () => {
  const wall = { width: 5, height: 3, blocked: (x: number, y: number) => x === 2 && y < 2 }
  const route = routeBetween(wall, { x: 0, y: 0 }, { x: 4, y: 0 })!
  expect(route.length).toBe(9)
  expect(route.some((tile) => wall.blocked(tile.x, tile.y))).toBe(false)
  expect(movesAlong(route, 'walk_').filter((move) => move === 'walk_right').length).toBe(4)
  expect(routeBetween({ width: 5, height: 3, blocked: (x: number) => x === 2 }, { x: 0, y: 0 }, { x: 4, y: 0 })).toBeUndefined()
  expect(routeBetween(wall, { x: 0, y: 0 }, { x: 2, y: 0 })).toBeUndefined()
})

test('a later move starts where the earlier moves on the way to it left everyone', async () => {
  const catalog = await MacroCatalog.load(fixture)
  const document = ScriptDocument.parse(
    [
      'Town_EventScript_Walk::',
      '\tapplymovement LOCALID_PLAYER, Town_Movement_1',
      '\twaitmovement 0',
      '\tapplymovement 2, Town_Movement_2',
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
  const last = blueprint.steps.at(-1)!
  expect(travelledBefore(blueprint, document, last.id)).toEqual({ LOCALID_PLAYER: { x: 2, y: 1 }, '2': { x: 0, y: 1 } })
  expect(travelledBefore(blueprint, document, blueprint.steps[1].id)).toEqual({})
})
