import {
  createChange,
  createConnect,
  createLasso,
  createMove,
  createViewport,
  css,
  definePrimitive,
  live,
  type ChangeDetails,
  type ConnectDraft,
  type LassoDraft,
  type MoveDraft,
  type MovePoint,
  type Viewport,
} from '@ui-sdk/core'

interface GraphRow {
  readonly id: number
  readonly text: string
  readonly accepts: readonly string[]
}

interface GraphNode {
  readonly label: string
  readonly kind: string
  readonly rows: readonly GraphRow[]
}

interface ScriptGraphOptions {
  nodes: readonly GraphNode[]
  positions: Record<string, MovePoint>
  selected: string[]
  row: number | null
  onPositionsChange?: (value: Record<string, MovePoint>, details: ChangeDetails<string>) => void
  onSelectedChange?: (value: string[], details: ChangeDetails<string>) => void
  onRowChange?: (value: number | null, details: ChangeDetails<string>) => void
  onConnect?: (row: number, label: string) => void
  onRowRemove?: (row: number) => void
  onRowMove?: (row: number, direction: -1 | 1) => void
}

interface ScriptGraphState {
  nodes: readonly GraphNode[]
  viewport: Viewport
  positions: Record<string, MovePoint>
  moving: MoveDraft | null
  connecting: ConnectDraft | null
  selected: string[]
  lasso: LassoDraft | null
  row: number | null
}

const metrics = { width: 320, header: 30, row: 24, padding: 6 }
const zoomLimits = [0.05, 2] as const
const origin: MovePoint = { x: 0, y: 0 }

function nodeHeight(node: { readonly rows: readonly unknown[] }) {
  return metrics.header + node.rows.length * metrics.row + metrics.padding
}

function curve(from: MovePoint, to: MovePoint, vertical: boolean) {
  if (vertical) {
    const reach = Math.max(24, Math.abs(to.y - from.y) / 2)
    return `M${from.x},${from.y} C${from.x},${from.y + reach} ${to.x},${to.y - reach} ${to.x},${to.y}`
  }
  const reach = Math.max(40, Math.abs(to.x - from.x) / 2)
  return `M${from.x},${from.y} C${from.x + reach},${from.y} ${to.x - reach},${to.y} ${to.x},${to.y}`
}

function portKey(kind: 'row' | 'in' | 'next' | 'top', value: string | number) {
  return `${kind}:${value}`
}

const scriptGraph = definePrimitive({
  name: 'script-graph',
  options: {
    nodes: 'value',
    positions: 'value',
    selected: 'list',
    row: 'value',
    onPositionsChange: 'callback',
    onSelectedChange: 'callback',
    onRowChange: 'callback',
    onConnect: 'callback',
    onRowRemove: 'callback',
    onRowMove: 'callback',
  },
  state: (options: ScriptGraphOptions): ScriptGraphState => ({
    nodes: options.nodes,
    viewport: { x: 24, y: 24, zoom: 1 },
    positions: options.positions,
    moving: null,
    connecting: null,
    selected: options.selected,
    lasso: null,
    row: options.row,
  }),
  live: ['viewport', 'moving', 'connecting', 'lasso'],
  controlled: ['selected', 'row'],
  sync: (options) => ({ nodes: options.nodes, positions: options.positions, selected: options.selected, row: options.row }),
  api: (context) => {
    const change = createChange(context)
    const state = () => context.store.get()
    const options = () => context.options()
    let indexed: { nodes: readonly GraphNode[]; byLabel: Map<string, GraphNode>; owner: Map<number, { node: GraphNode; index: number }> } | undefined
    const index = (nodes: readonly GraphNode[]) => {
      if (indexed?.nodes === nodes) return indexed
      const owner = new Map(
        nodes.flatMap((node) => node.rows.map((row, position): [number, { node: GraphNode; index: number }] => [row.id, { node, index: position }])),
      )
      return (indexed = { nodes, byLabel: new Map(nodes.map((node) => [node.label, node])), owner })
    }
    const placed = (current: ScriptGraphState, label: string) => {
      const position = current.positions[label] ?? origin
      const dragged = current.moving?.keys.includes(label) ? current.moving : null
      return { x: position.x + (dragged?.dx ?? 0), y: position.y + (dragged?.dy ?? 0) }
    }
    const point = (current: ScriptGraphState, port: string): MovePoint => {
      const [kind, value] = [port.slice(0, port.indexOf(':')), port.slice(port.indexOf(':') + 1)]
      if (kind === 'row') {
        const found = index(current.nodes).owner.get(Number(value))
        if (!found) return origin
        const at = placed(current, found.node.label)
        return { x: at.x + metrics.width, y: at.y + metrics.header + found.index * metrics.row + metrics.row / 2 }
      }
      const node = index(current.nodes).byLabel.get(value)
      const at = placed(current, value)
      if (kind === 'next') return { x: at.x + metrics.width / 2, y: at.y + (node ? nodeHeight(node) : 0) }
      if (kind === 'top') return { x: at.x + metrics.width / 2, y: at.y }
      return { x: at.x, y: at.y + metrics.header / 2 }
    }

    const viewport = createViewport(context, {
      key: 'viewport',
      surface: () => context.element('frame') ?? null,
      minZoom: () => zoomLimits[0],
      maxZoom: () => zoomLimits[1],
    })
    const move = createMove(context, {
      key: 'positions',
      draft: 'moving',
      set: (value, details) => change('positions', value, details),
      group: (key) => (state().selected.includes(key) ? state().selected : [key]),
      step: () => 8,
      scale: () => state().viewport.zoom,
    })
    const connect = createConnect(context, {
      slot: 'port',
      draft: 'connecting',
      canConnect: (from, to) => {
        if (!from.startsWith('row:') || !to.startsWith('in:')) return false
        const found = index(state().nodes)
        const target = found.byLabel.get(to.slice(3))
        const source = found.owner.get(Number(from.slice(4)))
        return target !== undefined && source !== undefined && source.node.rows[source.index].accepts.includes(target.kind)
      },
      point: (x, y) => viewport.toCanvas(x, y),
      connect: (from, to) => {
        options().onConnect?.(Number(from.slice(4)), to.slice(3))
        return true
      },
      label: (port) => (port.startsWith('in:') ? port.slice(3) : `statement ${port.slice(4)}`),
    })
    const lasso = createLasso(context, {
      slot: 'node',
      draft: 'lasso',
      selected: () => state().selected,
      set: (keys, details) => change('selected', keys, details),
    })
    const selectRow = (row: number | null, event?: Event) => change('row', row, { reason: 'item-press', event })
    const selectOnly = (label: string, event?: Event) => change('selected', [label], { reason: 'item-press', event })

    return {
      viewport,
      move,
      connect,
      lasso,
      point,
      path: (current: ScriptGraphState, from: string, to: string) => curve(point(current, from), point(current, to), from.startsWith('next:')),
      draftPath: (current: ScriptGraphState) => {
        const draft = current.connecting
        return draft ? curve(point(current, draft.from), draft.to ? point(current, draft.to) : draft, false) : ''
      },
      nodes: () => state().nodes,
      selected: () => state().selected,
      selectRow,
      selectOnly,
      toggle: (label: string, event?: Event) => {
        const selected = state().selected
        return change('selected', selected.includes(label) ? selected.filter((other) => other !== label) : [...selected, label], {
          reason: 'item-press',
          event,
        })
      },
      clear: (event?: Event) => {
        change('selected', [], { reason: 'item-press', event })
        selectRow(null, event)
      },
      removeRow: (row: number) => options().onRowRemove?.(row),
      moveRow: (row: number, direction: -1 | 1) => options().onRowMove?.(row, direction),
      connectRow: (row: number, label: string) =>
        connect.start(portKey('row', row)) && connect.target(portKey('in', label)) && connect.commit({ reason: 'connect-key' }),
      selectBlock: (label: string) => selectOnly(label),
      revealBlock: (label: string) => {
        const node = index(state().nodes).byLabel.get(label)
        const at = state().positions[label]
        if (node && at) viewport.fit({ left: at.x, top: at.y, right: at.x + metrics.width, bottom: at.y + nodeHeight(node) }, { padding: 160, maxZoom: 1 })
      },
      fit: () => {
        const boxes = state().nodes.flatMap((node) => {
          const at = state().positions[node.label]
          return at ? [{ left: at.x, top: at.y, right: at.x + metrics.width, bottom: at.y + nodeHeight(node) }] : []
        })
        if (boxes.length === 0) return false
        const bounds = boxes.reduce((all, box) => ({
          left: Math.min(all.left, box.left),
          top: Math.min(all.top, box.top),
          right: Math.max(all.right, box.right),
          bottom: Math.max(all.bottom, box.bottom),
        }))
        return viewport.fit(bounds, { padding: 40, maxZoom: 1 })
      },
    }
  },
  slots: (slot) => ({
    frame: slot({
      role: 'application',
      focus: 'tab-stop',
      keys: ['+', '-', '0'],
      attrs: () => ({ tabindex: '0', style: css({ position: 'relative', overflow: 'clip', 'touch-action': 'none', 'user-select': 'none' }) }),
      on: {
        wheel: (event, { api }) => api.viewport.wheel(event),
        pointerdown: (event, { el, api }) => {
          if (!el || event.target !== el || event.button !== 0) return
          if (event.shiftKey) api.lasso.pointerdown(event, el)
          else api.viewport.pointerdown(event)
        },
        click: (event, { el, api }) => {
          if (event.target === el && !event.shiftKey) api.clear(event)
        },
        keydown: (event, { el, api }) => {
          if (event.target === el) api.viewport.keydown(event)
        },
      },
      bind: (el, { api }) => api.viewport.bindPan(el),
    }),
    lasso: slot({
      attrs: () => ({ 'aria-hidden': 'true' }),
      live: live((state, { api }) => ({ style: api.lasso.style(state) })),
    }),
    world: slot({
      attrs: () => ({ style: css({ position: 'absolute', left: '0', top: '0', 'pointer-events': 'none' }) }),
      live: live((state, { api }) => ({ style: api.viewport.style(state) })),
    }),
    edge: slot<{ value: string; from: string; to: string }>({
      props: { value: 'string', from: 'string', to: 'string' },
      attrs: (state, { api, props }) => ({ d: api.path(state, props.from, props.to) }),
      live: live((state, { api, props }) => ({ d: api.path(state, props.from, props.to) })),
    }),
    draft: slot({
      live: live((state, { api }) => ({ d: api.draftPath(state) })),
    }),
    node: slot<{ value: string }>({
      role: 'group',
      focus: 'native',
      props: { value: 'string' },
      attrs: (state, { key }) => ({
        tabindex: '0',
        'data-selected': state.selected.includes(key) ? '' : undefined,
        style: css({
          position: 'absolute',
          left: `${state.positions[key]?.x ?? 0}px`,
          top: `${state.positions[key]?.y ?? 0}px`,
          width: `${metrics.width}px`,
          'touch-action': 'none',
          'pointer-events': 'auto',
        }),
      }),
      live: live((state, { api, key }) => ({
        'data-dragging': api.move.dragging(state, key) ? '' : undefined,
        'data-touched': api.lasso.touches(state, key) ? '' : undefined,
        'data-connect': api.connect.role(state, `in:${key}`),
        style: api.move.style(state, key),
      })),
      on: {
        keydown: (event, { el, api, key }) => {
          if (event.target !== el) return
          if (api.connect.keydown(event)) return
          if (event.key === 'ArrowDown' && !event.altKey) {
            event.preventDefault()
            return el?.querySelector<HTMLElement>('[data-slot="script-graph-row"]')?.focus()
          }
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            return void api.selectOnly(key, event)
          }
          api.move.keydown(event, key)
        },
        pointerdown: (event, { el, api, key }) => {
          const target = event.target as HTMLElement
          if (event.button !== 0 || target.closest('[data-slot="script-graph-port"]')) return
          if (event.shiftKey) api.toggle(key, event)
          else if (!api.selected().includes(key)) api.selectOnly(key, event)
          api.move.pointerdown(event, key, el!)
        },
        focus: (event, { el, api }) => {
          if (event.target === el) api.viewport.reveal(api.viewport.rectOf(el!), { padding: 32 })
        },
      },
    }),
    row: slot<{ value: string }>({
      role: 'button',
      focus: 'native',
      props: { value: 'string' },
      attrs: (state, { key }) => ({
        tabindex: '-1',
        'aria-pressed': String(state.row === Number(key)),
        'data-selected': state.row === Number(key) ? '' : undefined,
        style: css({ height: `${metrics.row}px` }),
      }),
      press: ({ api, key }, event) => {
        api.selectRow(Number(key), event)
      },
      on: {
        keydown: (event, { el, api, key }) => {
          if (api.connect.keydown(event)) return
          const sibling = (direction: 'previousElementSibling' | 'nextElementSibling') => el?.[direction] as HTMLElement | null
          const handlers: Record<string, () => void> = {
            ArrowUp: () =>
              event.altKey
                ? api.moveRow(Number(key), -1)
                : (sibling('previousElementSibling') ?? el?.closest<HTMLElement>('[data-slot="script-graph-node"]'))?.focus(),
            ArrowDown: () => (event.altKey ? api.moveRow(Number(key), 1) : sibling('nextElementSibling')?.focus()),
            Escape: () => el?.closest<HTMLElement>('[data-slot="script-graph-node"]')?.focus(),
            Delete: () => api.removeRow(Number(key)),
            Backspace: () => api.removeRow(Number(key)),
            c: () => void api.connect.start(`row:${key}`),
          }
          const handler = handlers[event.key]
          if (!handler) return
          event.preventDefault()
          event.stopPropagation()
          handler()
        },
        focus: (_event, { api, key }) => {
          api.selectRow(Number(key))
        },
      },
    }),
    port: slot<{ value: string }>({
      props: { value: 'string' },
      attrs: () => ({ 'aria-hidden': 'true', style: css({ 'touch-action': 'none' }) }),
      live: live((state, { api, key }) => ({ 'data-connect': api.connect.role(state, key) })),
      on: {
        pointerdown: (event, { el, api, key }) => {
          if (key.startsWith('row:')) api.connect.pointerdown(event, key, el!)
        },
      },
    }),
  }),
  agent: {
    actions: ['selectBlock', 'selectRow', 'connectRow', 'removeRow', 'moveRow', 'revealBlock', 'fit'],
    items: (api) =>
      api.nodes().map((node) => ({
        value: node.label,
        label: `${node.kind} ${node.label}`,
        children: node.rows.map((row) => ({ value: String(row.id), label: row.text })),
      })),
  },
})

export { metrics, nodeHeight, portKey, scriptGraph, type GraphNode, type GraphRow, type ScriptGraphOptions }
