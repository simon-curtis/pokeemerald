import { checkServer } from '@ui-sdk/core/testing'
import { expect, test } from 'bun:test'
import { scriptGraph } from './script-graph'

const nodes = [
  {
    label: 'A',
    kind: 'script',
    rows: [
      { id: 1, text: 'goto B', accepts: ['script'] },
      { id: 2, text: 'end', accepts: [] },
    ],
  },
  { label: 'B', kind: 'script', rows: [] },
]
const markup = `<frame><lasso></lasso><world><edge value="1:0" from="row:1" to="in:B"></edge><draft></draft><node value="A"><row value="1"><port value="row:1"></port></row><row value="2"></row><port value="in:A"></port></node><node value="B"><port value="in:B"></port></node></world></frame>`

test('renders the same on a server: nodes at their positions and edges between computed ports', () => {
  const html = checkServer(scriptGraph, { nodes, positions: { A: { x: 0, y: 0 }, B: { x: 400, y: 100 } }, selected: ['A'], row: 1 }, markup)
  expect(html).toContain('d="M320,42 C360,42 360,115 400,115"')
  expect(html).toContain('left:400px')
  expect(html.match(/data-selected/g)).toHaveLength(2)
})
