import { checkServer } from '@ui-sdk/core/testing'
import { expect, test } from 'bun:test'
import { noFacts } from './ground'
import { tileMap } from './tile-map'

test('renders the same on a server: events sit on their cells and the selected one is marked', () => {
  const html = checkServer(
    tileMap,
    {
      width: 4,
      height: 3,
      cells: new Uint16Array(12),
      facts: noFacts,
      beneath: new Map(),
      tool: 'select',
      stamp: { width: 1, height: 1, cells: [1] },
      layers: ['metatile'],
      events: [
        { id: 'object:0', label: 'object 0', x: 2, y: 1 },
        { id: 'warp:0', label: 'warp 0', x: 0, y: 0 },
      ],
      selected: 'object:0',
      region: null,
    },
    `<frame><world><event value="object:0"></event><event value="warp:0"></event></world></frame>`,
  )
  expect(html).toContain('left:32px')
  expect(html).toContain('top:16px')
  expect(html.match(/data-selected/g)).toHaveLength(1)
})
