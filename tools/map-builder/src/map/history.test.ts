import { expect, test } from 'bun:test'
import { MapHistory, stillHolding } from './history'

test('steps come back in reverse order and a new step clears what was undone', () => {
  const history = new MapHistory<string, string>()
  history.record({ kind: 'events', before: 'a', after: 'b' })
  history.record({ kind: 'properties', before: 'x', after: 'y' })
  expect(history.undo()).toEqual({ kind: 'properties', before: 'x', after: 'y' })
  expect(history.canRedo).toBe(true)
  expect(history.redo()).toEqual({ kind: 'properties', before: 'x', after: 'y' })
  history.undo()
  history.record({ kind: 'events', before: 'b', after: 'c' })
  expect(history.canRedo).toBe(false)
  expect(history.undo()).toEqual({ kind: 'events', before: 'b', after: 'c' })
  expect(history.undo()).toEqual({ kind: 'events', before: 'a', after: 'b' })
  expect(history.canUndo).toBe(false)
  expect(history.undo()).toBeUndefined()
})

test('undo leaves alone a cell someone else has painted since', () => {
  const mine = [
    { index: 0, before: 1, after: 5 },
    { index: 1, before: 1, after: 5 },
  ]
  const cells = Uint16Array.of(5, 9)
  expect(stillHolding(cells, mine, 'after')).toEqual([{ index: 0, before: 1, after: 5 }])
  expect(stillHolding(Uint16Array.of(1, 9), mine, 'before')).toEqual([{ index: 0, before: 1, after: 5 }])
})
