import { expect, test } from 'bun:test'
import { applied } from './cells'
import { neighborRules, noFacts } from './ground'
import { keptInside, moved, structureAt } from './lift'

const blocked = 1 << 10
const drawn = (rows: readonly string[], legend: Readonly<Record<string, number>>) => ({
  width: rows[0].length,
  height: rows.length,
  cells: Uint16Array.from(rows.join(''), (letter) => legend[letter]),
})
const shown = (grid: { width: number; cells: Uint16Array }, legend: Readonly<Record<string, number>>) => {
  const letters = Object.fromEntries(Object.entries(legend).map(([letter, cell]) => [cell, letter]))
  const line = Array.from(grid.cells, (cell) => letters[cell]).join('')
  return line.match(new RegExp(`.{${grid.width}}`, 'g'))
}
const legend = { g: 1, s: 2, f: 3, A: 100 | blocked, B: 101 | blocked, C: 102 | blocked, d: 103, r: 104, T: 200 | blocked }

test('moving a building leaves the ground from around it where it stood', () => {
  const town = drawn(['ggggg', 'gABgg', 'gCdgg', 'ggggg', 'ggggg'], legend)
  const changes = moved(town, { x: 1, y: 1, width: 2, height: 2 }, { dx: 2, dy: 2 }, noFacts)
  expect(shown({ width: 5, cells: applied(town.cells, changes, 'after') }, legend)).toEqual(['ggggg', 'ggggg', 'ggggg', 'gggAB', 'gggCd'])
})

test('each vacated cell takes the nearer ground, and a lone tile beside the building is not spread', () => {
  const town = drawn(['ggggsss', 'ggABsss', 'ggCdsss', 'ggfgsss', 'ggggsss', 'ggggsss'], legend)
  const changes = moved(town, { x: 2, y: 1, width: 2, height: 2 }, { dx: -2, dy: 3 }, noFacts)
  expect(shown({ width: 7, cells: applied(town.cells, changes, 'after') }, legend)).toEqual(['ggggsss', 'ggggsss', 'gggssss', 'ggfgsss', 'ABggsss', 'Cdggsss'])
})

test('a short move keeps the cells the building still covers', () => {
  const town = drawn(['ggggg', 'gABgg', 'gCdgg', 'ggggg'], legend)
  const changes = moved(town, { x: 1, y: 1, width: 2, height: 2 }, { dx: 1, dy: 0 }, noFacts)
  expect(shown({ width: 5, cells: applied(town.cells, changes, 'after') }, legend)).toEqual(['ggggg', 'ggABg', 'ggCdg', 'ggggg'])
})

test('a move stops at the edge of the map', () => {
  const town = drawn(['ggggg', 'gABgg', 'gCdgg', 'ggggg'], legend)
  expect(keptInside(town, { x: 1, y: 1, width: 2, height: 2 }, { dx: 9, dy: -9 })).toEqual({ dx: 2, dy: -1 })
})

test('a building is found from any of its tiles, door and walk-behind roof included, without the scenery beside it', () => {
  const trees = Array.from({ length: 4 }, () => 'TTTTTTT')
  const town = drawn([...trees, 'ggrrrgg', 'TTABAgg', 'TTCdCgg', 'ggggggg'], legend)
  expect(structureAt(town, { ...noFacts, overhead: new Set([104]) }, 3, 6)).toEqual({ x: 2, y: 4, width: 3, height: 3 })
  expect(structureAt(town, { ...noFacts, overhead: new Set([104]) }, 2, 5)).toEqual({ x: 2, y: 4, width: 3, height: 3 })
  expect(structureAt(town, { ...noFacts, overhead: new Set([104]) }, 0, 0)).toBeNull()
  expect(structureAt(town, { ...noFacts, overhead: new Set([104]) }, 5, 7)).toBeNull()
})

test('where two kinds of ground meet in the gap, the edge tile the game puts between them is drawn', () => {
  const [grass, edge, path, house] = [1, 5, 9, 100 | blocked]
  const meeting = { g: grass, e: edge, p: path, H: house }
  const town = drawn(['gggeppp', 'gggeppp', 'gHHHHpp', 'gHHHHpp', 'gggeppp', 'ggggggg', 'ggggggg', 'ggggggg'], meeting)
  const side = [grass, grass, grass, edge, edge, path, path, path]
  const stacked = [grass, grass, edge, edge, path, path, edge, grass, path, grass]
  const facts = {
    overhead: new Set<number>(),
    movement: Array.from({ length: 16 }, () => 0),
    behaviors: Array.from({ length: 16 }, () => 0),
    neighbors: neighborRules({ right: side, below: stacked }),
  }
  const changes = moved(town, { x: 1, y: 2, width: 4, height: 2 }, { dx: 0, dy: 3 }, facts)
  expect(shown({ width: 7, cells: applied(town.cells, changes, 'after') }, meeting)?.slice(0, 4)).toEqual(['gggeppp', 'gggeppp', 'gggeppp', 'gggeppp'])
})
