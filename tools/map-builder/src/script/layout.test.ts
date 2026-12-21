import { expect, test } from 'bun:test'
import { arrange } from './layout'

const spacing = { columnWidth: 300, rowGap: 20 }
const node = (label: string, height: number, branches: string[] = [], continuation?: string) => ({ label, height, branches, continuation })

test('continuations stack below and branches fan out to the right without overlap', () => {
  const positions = arrange([node('A', 100, ['B', 'C'], 'D'), node('B', 50), node('C', 80, ['B']), node('D', 40, ['A'])], ['A'], spacing)
  expect(positions).toEqual({ A: { x: 0, y: 0 }, B: { x: 300, y: 0 }, C: { x: 300, y: 70 }, D: { x: 0, y: 120 } })
})

test('nodes nothing reaches still get a place', () => {
  const positions = arrange([node('A', 10), node('Orphan', 10)], ['A'], spacing)
  expect(positions.Orphan).toEqual({ x: 0, y: 30 })
})
