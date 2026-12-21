import { expect, test } from 'bun:test'
import { LayoutTable } from './layouts'
import { BlockGrid, BlockSizeError, packBlock, unpackBlock } from './map-bin'
import { repository } from './testing'

test('every layout decodes and encodes to identical bytes', async () => {
  const layouts = await LayoutTable.load(repository)
  for (const layout of layouts.all) {
    const bytes = await repository.readBytes(layout.blockdata_filepath)
    expect(BlockGrid.decode(bytes, layout.width, layout.height).encode()).toEqual(bytes)
  }
  expect(layouts.all.length).toBeGreaterThan(400)
})

test('a block packs metatile, collision and elevation into one word', () => {
  const block = { metatile: 0x2a1, collision: 1, elevation: 3 }
  expect(packBlock(block)).toBe(0x2a1 | (1 << 10) | (3 << 12))
  expect(unpackBlock(packBlock(block))).toEqual(block)
})

test('block data shorter than the layout is refused', () => {
  expect(() => BlockGrid.decode(new Uint8Array(6), 2, 2)).toThrow(BlockSizeError)
})

test('bytes after the last block survive an edit and are dropped by a resize', () => {
  const grid = BlockGrid.decode(new Uint8Array([1, 0, 0xaa, 0xbb]), 1, 1)
  expect(grid.withBlocks([{ x: 0, y: 0, metatile: 2 }]).encode()).toEqual(new Uint8Array([2, 0, 0xaa, 0xbb]))
  expect(grid.resized(1, 1, 0, 0, { metatile: 0, collision: 0, elevation: 0 }).encode()).toEqual(new Uint8Array([1, 0]))
})

test('withBlocks changes only the named fields and ignores cells off the grid', () => {
  const grid = BlockGrid.filled(2, 2, { metatile: 1, collision: 0, elevation: 3 })
  const next = grid.withBlocks([
    { x: 1, y: 0, collision: 1 },
    { x: 5, y: 5, metatile: 9 },
  ])
  expect(next.at(1, 0)).toEqual({ metatile: 1, collision: 1, elevation: 3 })
  expect(next.at(0, 0)).toEqual(grid.at(0, 0))
  expect(grid.at(1, 0).collision).toBe(0)
})

test('resized keeps blocks at their offset and fills the rest', () => {
  const grid = BlockGrid.filled(2, 2, { metatile: 7, collision: 0, elevation: 0 })
  const grown = grid.resized(4, 3, 1, 1, { metatile: 1, collision: 1, elevation: 0 })
  expect(grown.at(0, 0).metatile).toBe(1)
  expect(grown.at(1, 1).metatile).toBe(7)
  expect(grown.at(2, 2).metatile).toBe(7)
  expect(grown.at(3, 2).metatile).toBe(1)
  expect(grid.resized(1, 1, -1, -1, { metatile: 0, collision: 0, elevation: 0 }).at(0, 0).metatile).toBe(7)
})
