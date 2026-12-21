import { expect, test } from 'bun:test'
import { applied, combined, copied, flooded, layerValue, regionBetween, stampAt, tiled, withLayer } from './cells'

const grid = (width: number, height: number, fill = 0) => ({ width, height, cells: new Uint16Array(width * height).fill(fill) })
const one = (cell: number) => ({ width: 1, height: 1, cells: [cell] })

test('a layer is written without disturbing the other two', () => {
  const cell = withLayer(withLayer(withLayer(0, 'metatile', 517), 'collision', 1), 'elevation', 3)
  expect([layerValue(cell, 'metatile'), layerValue(cell, 'collision'), layerValue(cell, 'elevation')]).toEqual([517, 1, 3])
  expect(layerValue(withLayer(cell, 'collision', 0), 'metatile')).toBe(517)
})

test('a stamp is clipped at the edge and records before and after', () => {
  const target = grid(3, 3)
  const changes = stampAt(target, { width: 2, height: 2, cells: [1, 2, 3, 4] }, 2, 2, ['metatile'])
  expect(changes).toEqual([{ index: 8, before: 0, after: 1 }])
  expect([...applied(target.cells, changes, 'after')]).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 1])
})

test('a rectangle repeats the stamp across its area', () => {
  const changes = tiled(grid(4, 2), { width: 2, height: 1, cells: [5, 6] }, regionBetween(3, 1, 0, 0), ['metatile'])
  expect(changes.map((change) => change.after)).toEqual([5, 6, 5, 6, 5, 6, 5, 6])
})

test('fill stops at cells that differ on the painted layer only', () => {
  const target = grid(3, 3)
  target.cells.set([0, 9, 0, 0, 9, 0, 0, 9, 0])
  target.cells[0] = withLayer(0, 'elevation', 4)
  const changes = flooded(target, one(7), 0, 0, ['metatile'])
  expect(changes.map((change) => change.index).sort()).toEqual([0, 3, 6])
  expect(layerValue(changes.find((change) => change.index === 0)!.after, 'elevation')).toBe(4)
})

test('strokes combine into one undo step and copy reads a region back', () => {
  const first = [{ index: 1, before: 0, after: 5 }]
  const second = [
    { index: 1, before: 5, after: 0 },
    { index: 2, before: 0, after: 7 },
  ]
  expect(combined(first, second)).toEqual([{ index: 2, before: 0, after: 7 }])
  const source = grid(3, 2)
  source.cells.set([1, 2, 3, 4, 5, 6])
  expect(copied(source, { x: 1, y: 0, width: 5, height: 2 })).toEqual({ width: 2, height: 2, cells: [2, 3, 5, 6] })
})
