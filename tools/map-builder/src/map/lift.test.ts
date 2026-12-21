import { expect, test } from 'bun:test'
import { applied } from './cells'
import { neighborRules, noFacts } from './ground'
import { cleared, keptInside, lifted, moved, obstructed, remembered, structureAt } from './lift'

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

test('what a moved building covers comes back when the building moves on', () => {
  const town = drawn(['ggggg', 'gAgfg', 'ggggg'], legend)
  const [there, back] = [
    { dx: 2, dy: 0 },
    { dx: -2, dy: 0 },
  ]
  const onFlower = moved(town, { x: 1, y: 1, width: 1, height: 1 }, there, noFacts)
  const covering = { ...town, cells: applied(town.cells, onFlower, 'after') }
  const beneath = remembered(new Map(), town, onFlower, { x: 1, y: 1, width: 1, height: 1 }, there)
  const returned = moved(covering, { x: 3, y: 1, width: 1, height: 1 }, back, noFacts, beneath)
  expect(shown({ width: 5, cells: applied(covering.cells, returned, 'after') }, legend)).toEqual(['ggggg', 'gAgfg', 'ggggg'])
  const forgotten = moved(covering, { x: 3, y: 1, width: 1, height: 1 }, back, noFacts)
  expect(shown({ width: 5, cells: applied(covering.cells, forgotten, 'after') }, legend)).toEqual(['ggggg', 'gAggg', 'ggggg'])
})

test('ground painted over since the building arrived is not put back', () => {
  const town = drawn(['ggggg', 'gAgfg', 'ggggg'], legend)
  const there = { dx: 2, dy: 0 }
  const onFlower = moved(town, { x: 1, y: 1, width: 1, height: 1 }, there, noFacts)
  const beneath = remembered(new Map(), town, onFlower, { x: 1, y: 1, width: 1, height: 1 }, there)
  const repainted = drawn(['ggggg', 'gggBg', 'ggggg'], legend)
  const left = moved(repainted, { x: 3, y: 1, width: 1, height: 1 }, { dx: 0, dy: 1 }, noFacts, beneath)
  expect(shown({ width: 5, cells: applied(repainted.cells, left, 'after') }, legend)).toEqual(['ggggg', 'ggggg', 'gggBg'])
})

test('events already standing where a building lands stay there when it moves on', () => {
  const building = { x: 0, y: 0, width: 2, height: 2 }
  const [door, sign] = [
    { id: 'warp:0', x: 1, y: 1 },
    { id: 'bg:0', x: 5, y: 1 },
  ]
  const landed = lifted([door, sign], building, { dx: 4, dy: 0 }, new Set())
  expect(landed.carried).toEqual(['warp:0'])
  const leaving = lifted([{ ...door, x: 5 }, sign], { ...building, x: 4 }, { dx: 0, dy: 3 }, landed.bystanders)
  expect(leaving.carried).toEqual(['warp:0'])
  expect(leaving.bystanders.size).toBe(0)
})

test('a move is obstructed by solid or walk-behind tiles where it lands, but not by the selection itself', () => {
  const town = drawn(['ggggggg', 'gABgrTg', 'gCdgggg'], legend)
  const building = { x: 1, y: 1, width: 2, height: 2 }
  const facts = { ...noFacts, overhead: new Set([104]) }
  expect(obstructed(town, building, { dx: 1, dy: 0 }, facts)).toBe(false)
  expect(obstructed(town, building, { dx: 2, dy: 0 }, facts)).toBe(true)
  expect(obstructed(town, building, { dx: 4, dy: 0 }, facts)).toBe(true)
  expect(obstructed(town, building, { dx: -1, dy: 0 }, facts)).toBe(false)
})

test('an opening in a wall is closed with the wall that runs past it, not with the ground in front', () => {
  const cliff = { t: 110 | blocked, w: 111 | blocked, o: 112, g: 1 }
  const hill = drawn(['ttttttt', 'wwwowww', 'ggggggg'], cliff)
  const facts = {
    ...noFacts,
    movement: Object.assign(
      Array.from({ length: 113 }, () => 0),
      { 110: 1, 111: 1 },
    ),
  }
  const changes = moved(hill, { x: 3, y: 1, width: 1, height: 1 }, { dx: 2, dy: 0 }, facts)
  expect(shown({ width: 7, cells: applied(hill.cells, changes, 'after') }, cliff)).toEqual(['ttttttt', 'wwwwwow', 'ggggggg'])
  expect(obstructed(hill, { x: 3, y: 1, width: 1, height: 1 }, { dx: 2, dy: 0 }, facts)).toBe(false)
})

test('ground covered by one building is not uncovered when something else beside it moves', () => {
  const town = drawn(['ggggggg', 'gAgfgBg', 'ggggggg'], legend)
  const there = { dx: 2, dy: 0 }
  const onFlower = moved(town, { x: 1, y: 1, width: 1, height: 1 }, there, noFacts)
  const covering = { ...town, cells: applied(town.cells, onFlower, 'after') }
  const beneath = remembered(new Map(), town, onFlower, { x: 1, y: 1, width: 1, height: 1 }, there)
  const other = moved(covering, { x: 5, y: 1, width: 1, height: 1 }, { dx: 0, dy: 1 }, noFacts, beneath)
  expect(shown({ width: 7, cells: applied(covering.cells, other, 'after') }, legend)).toEqual(['ggggggg', 'gggAggg', 'gggggBg'])
})

test('clearing a selection fills it with the ground around it', () => {
  const town = drawn(['ggggg', 'gABgg', 'gCdgg', 'ggggg'], legend)
  const changes = cleared(town, { x: 1, y: 1, width: 2, height: 2 }, noFacts)
  expect(shown({ width: 5, cells: applied(town.cells, changes, 'after') }, legend)).toEqual(['ggggg', 'ggggg', 'ggggg', 'ggggg'])
})
