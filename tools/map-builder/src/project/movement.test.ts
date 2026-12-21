import { expect, test } from 'bun:test'
import { MovementCensus, UsualMovement, walkableGround } from './movement'
import { fixture } from './testing'

const blockedLow = 1
const walkableWater = 1 << 2
const cell = (metatile: number, movement: number) => metatile | (movement << 10)

test('a tile takes the collision most maps give it, then the commonest level with that collision', () => {
  const census = new MovementCensus()
  census.count(Uint16Array.of(cell(0, walkableGround), cell(0, walkableGround), cell(0, blockedLow)), 'gTileset_A', 'gTileset_B')
  census.count(
    Uint16Array.of(cell(2, blockedLow), cell(2, blockedLow | (3 << 2)), cell(2, walkableGround), cell(512, walkableWater)),
    'gTileset_A',
    'gTileset_B',
  )
  expect(census.table).toEqual({ gTileset_A: '0c..01', gTileset_B: '04' })
  expect(census.report).toMatchObject({ layouts: 2, cells: 7, tiles: 3, agreeing: 4, collisionAgreeing: 5, contested: 2 })
})

test('usual movement is indexed by metatile id, and unknown tiles are walkable ground', () => {
  const movement = new UsualMovement({ gTileset_A: '0c..01', gTileset_B: '04' }).forPair('gTileset_A', 'gTileset_B', 2)
  expect(movement).toHaveLength(514)
  expect([movement[0], movement[1], movement[2], movement[3]]).toEqual([walkableGround, walkableGround, blockedLow, walkableGround])
  expect([movement[512], movement[513]]).toEqual([walkableWater, walkableGround])
  expect(new UsualMovement({}).forPair('gTileset_New', 'gTileset_Other', 1)).toEqual(Array.from({ length: 513 }, () => walkableGround))
})

test('the census reads every layout of a tree', async () => {
  const census = await MovementCensus.of(fixture)
  expect(census.report.layouts).toBeGreaterThan(0)
  expect(census.report.agreeing).toBeLessThanOrEqual(census.report.collisionAgreeing)
  expect(Object.keys(census.table).every((tileset) => tileset.startsWith('gTileset_'))).toBe(true)
})
