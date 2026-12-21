import { expect, test } from 'bun:test'
import { brushFrom, movementStamp, paintedLayers, startingBrush, withUsualMovement } from './movement'

const cell = (metatile: number, collision: number, elevation: number) => metatile | (collision << 10) | (elevation << 12)

test('a painted tile carries its usual movement, and an unknown tile is walkable ground', () => {
  const stamp = withUsualMovement({ width: 3, height: 1, cells: [cell(1, 1, 0), 2, 700] }, [0, 3 << 2, 1])
  expect(stamp.cells).toEqual([cell(1, 0, 3), cell(2, 1, 0), cell(700, 0, 3)])
})

test('the blocked swatch leaves the level alone and the others set both', () => {
  expect(paintedLayers(brushFrom(cell(0, 1, 5)))).toEqual(['collision'])
  expect(paintedLayers(startingBrush)).toEqual(['collision', 'elevation'])
  expect(paintedLayers(brushFrom(cell(0, 0, 9)))).toEqual(['collision', 'elevation'])
  expect(movementStamp(brushFrom(cell(9, 0, 15))).cells).toEqual([cell(0, 0, 15)])
})

test('the eyedropper finds the swatch of a cell, or keeps its exact values', () => {
  expect(brushFrom(cell(9, 0, 1)).swatch).toBe('water')
  expect(brushFrom(cell(9, 0, 0)).swatch).toBe('ramp')
  expect(brushFrom(cell(9, 1, 3)).swatch).toBe('blocked')
  expect(brushFrom(cell(9, 0, 9))).toEqual({ swatch: 'custom', collision: 0, elevation: 9 })
  expect(brushFrom(cell(9, 2, 3))).toEqual({ swatch: 'custom', collision: 2, elevation: 3 })
})
