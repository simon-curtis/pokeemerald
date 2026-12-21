import { expect, test } from 'bun:test'
import { movesAlong, routeBetween } from './route'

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
