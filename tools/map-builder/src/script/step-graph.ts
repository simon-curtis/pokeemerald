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

interface StepNode {
  readonly id: string
  readonly label: string
  readonly height: number
  readonly sockets: readonly { readonly pin: string; readonly x: number }[]
}

interface StepGraphOptions {
  nodes: readonly StepNode[]
  width: number
  positions: Record<string, MovePoint>
  selected: string[]
  onPositionsChange?: (value: Record<string, MovePoint>, details: ChangeDetails<string>) => void
  onSelectedChange?: (value: string[], details: ChangeDetails<string>) => void
  onConnect?: (from: string, pin: string, to: string) => void
  onLoose?: (from: string, pin: string, at: MovePoint, screen: MovePoint) => void
  onCut?: (from: string, pin: string) => void
  onAsk?: (at: MovePoint, screen: MovePoint) => void
  onRemove?: (ids: string[]) => void
}

interface StepGraphState {
  nodes: readonly StepNode[]
  viewport: Viewport
  positions: Record<string, MovePoint>
  moving: MoveDraft | null
  connecting: ConnectDraft | null
  selected: string[]
  lasso: LassoDraft | null
}

const zoomLimits = [0.1, 2] as const
const origin: MovePoint = { x: 0, y: 0 }
const looseDistance = 8
const entryStep = 'entry'
const editable = 'textarea, input, button, select, a, [data-slot="step-graph-port"]'

function rounded(points: readonly MovePoint[], radius: number) {
  const corners = points.slice(1, -1).map((corner, index) => {
    const toward = (other: MovePoint) => {
      const length = Math.hypot(other.x - corner.x, other.y - corner.y)
      const reach = Math.min(radius, length / 2)
      return { x: corner.x + ((other.x - corner.x) / length) * reach, y: corner.y + ((other.y - corner.y) / length) * reach }
    }
    const before = toward(points[index])
    const after = toward(points[index + 2])
    return `L${before.x},${before.y} Q${corner.x},${corner.y} ${after.x},${after.y}`
  })
  const last = points.at(-1)!
  return `M${points[0].x},${points[0].y} ${corners.join(' ')} L${last.x},${last.y}`
}

function bend(from: MovePoint, to: MovePoint) {
  const reach = Math.max(36, Math.abs(to.y - from.y) / 2)
  return `M${from.x},${from.y} C${from.x},${from.y + reach} ${to.x},${to.y - reach} ${to.x},${to.y}`
}

function curve(from: MovePoint, to: MovePoint, width: number) {
  if (to.y > from.y) return bend(from, to)
  const drop = 18
  const lane = from.x < to.x ? Math.min(from.x, to.x) - width / 2 - drop * 2 : Math.max(from.x, to.x) + width / 2 + drop * 2
  return rounded([from, { x: from.x, y: from.y + drop }, { x: lane, y: from.y + drop }, { x: lane, y: to.y - drop }, { x: to.x, y: to.y - drop }, to], 12)
}

function outlet(key: string) {
  const [, id, pin] = /^out:(.*):([a-z]+)$/.exec(key) ?? []
  return { id, pin }
}

const stepGraph = definePrimitive({
  name: 'step-graph',
  options: {
    nodes: 'value',
    width: 'value',
    positions: 'value',
    selected: 'list',
    onPositionsChange: 'callback',
    onSelectedChange: 'callback',
    onConnect: 'callback',
    onLoose: 'callback',
    onCut: 'callback',
    onAsk: 'callback',
    onRemove: 'callback',
  },
  state: (options: StepGraphOptions): StepGraphState => ({
    nodes: options.nodes,
    viewport: { x: 48, y: 48, zoom: 1 },
    positions: options.positions,
    moving: null,
    connecting: null,
    selected: options.selected,
    lasso: null,
  }),
  live: ['viewport', 'moving', 'connecting', 'lasso'],
  controlled: ['selected'],
  sync: (options) => ({ nodes: options.nodes, positions: options.positions, selected: options.selected }),
  api: (context) => {
    const change = createChange(context)
    const state = () => context.store.get()
    const options = () => context.options()
    const node = (id: string) => state().nodes.find((each) => each.id === id)
    const placed = (current: StepGraphState, id: string) => {
      const position = current.positions[id] ?? origin
      const dragged = current.moving?.keys.includes(id) ? current.moving : null
      return { x: position.x + (dragged?.dx ?? 0), y: position.y + (dragged?.dy ?? 0) }
    }
    const point = (current: StepGraphState, port: string): MovePoint => {
      if (port.startsWith('in:')) {
        const at = placed(current, port.slice(3))
        return { x: at.x + options().width / 2, y: at.y }
      }
      const { id, pin } = outlet(port)
      const at = placed(current, id)
      const found = current.nodes.find((each) => each.id === id)
      return { x: at.x + (found?.sockets.find((each) => each.pin === pin)?.x ?? 0), y: at.y + (found?.height ?? 0) }
    }
    const box = (id: string) => {
      const at = state().positions[id]
      const found = node(id)
      return at && found ? [{ left: at.x, top: at.y, right: at.x + options().width, bottom: at.y + found.height }] : []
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
      canConnect: (from, to) => from.startsWith('out:') && to.startsWith('in:') && outlet(from).id !== to.slice(3) && to.slice(3) !== entryStep,
      point: (x, y) => viewport.toCanvas(x, y),
      connect: (from, to) => {
        const { id, pin } = outlet(from)
        options().onConnect?.(id, pin, to.slice(3))
        return true
      },
      label: (port) => (port.startsWith('in:') ? (node(port.slice(3))?.label ?? port) : `${outlet(port).pin} of ${node(outlet(port).id)?.label ?? port}`),
    })
    const lasso = createLasso(context, {
      slot: 'node',
      draft: 'lasso',
      selected: () => state().selected,
      set: (keys, details) => change('selected', keys, details),
    })
    const selectOnly = (id: string, event?: Event) => change('selected', [id], { reason: 'item-press', event })
    const drag = (event: PointerEvent, key: string, el: HTMLElement) => {
      const { id, pin } = outlet(key)
      if (event.altKey) return void options().onCut?.(id, pin)
      const [startX, startY] = [event.clientX, event.clientY]
      let landed = false
      const follow = () => (landed = state().connecting?.to != null)
      const finish = (up: PointerEvent) => {
        removeEventListener('pointermove', follow)
        const far = Math.hypot(up.clientX - startX, up.clientY - startY) > looseDistance
        if (landed || state().connecting?.to != null || !far) return
        const over = document.elementFromPoint(up.clientX, up.clientY)?.closest<HTMLElement>('[data-slot="step-graph-node"]')?.dataset.step
        if (over === undefined) options().onLoose?.(id, pin, viewport.toCanvas(up.clientX, up.clientY), { x: up.clientX, y: up.clientY })
        else if (over !== id && over !== entryStep) options().onConnect?.(id, pin, over)
      }
      addEventListener('pointermove', follow)
      addEventListener('pointerup', finish, { once: true, capture: true })
      connect.pointerdown(event, key, el)
    }

    return {
      viewport,
      move,
      connect,
      lasso,
      drag,
      path: (current: StepGraphState, from: string, to: string) => curve(point(current, from), point(current, to), options().width),
      draftPath: (current: StepGraphState) => {
        const draft = current.connecting
        if (!draft) return ''
        return draft.to ? curve(point(current, draft.from), point(current, draft.to), options().width) : bend(point(current, draft.from), draft)
      },
      nodes: () => state().nodes,
      selected: () => state().selected,
      selectOnly,
      toggle: (id: string, event?: Event) => {
        const selected = state().selected
        return change('selected', selected.includes(id) ? selected.filter((other) => other !== id) : [...selected, id], { reason: 'item-press', event })
      },
      clear: (event?: Event) => change('selected', [], { reason: 'item-press', event }),
      ask: (event: MouseEvent) => options().onAsk?.(viewport.toCanvas(event.clientX, event.clientY), { x: event.clientX, y: event.clientY }),
      remove: (id: string) => options().onRemove?.(state().selected.includes(id) ? state().selected : [id]),
      selectStep: (id: string) => selectOnly(id),
      connectSteps: (from: string, pin: string, to: string) =>
        connect.start(`out:${from}:${pin}`) && connect.target(`in:${to}`) && connect.commit({ reason: 'connect-key' }),
      openAt: (id: string, reach: number) => {
        const at = state().positions[id]
        const middle = (at?.x ?? 0) + options().width / 2
        return (
          at !== undefined && viewport.fit({ left: middle - reach, top: at.y, right: middle + reach, bottom: at.y + reach * 1.5 }, { padding: 32, maxZoom: 1 })
        )
      },
      showStep: (id: string) => {
        const el = context.element('frame')?.querySelector<HTMLElement>(`[data-step="${id}"]`)
        if (el) viewport.reveal(viewport.rectOf(el), { padding: 48 })
      },
      revealStep: (id: string) => box(id).some((bounds) => viewport.fit(bounds, { padding: 200, maxZoom: 1 })),
      fit: () => {
        const boxes = state().nodes.flatMap((each) => box(each.id))
        if (boxes.length === 0) return false
        const bounds = boxes.reduce((all, each) => ({
          left: Math.min(all.left, each.left),
          top: Math.min(all.top, each.top),
          right: Math.max(all.right, each.right),
          bottom: Math.max(all.bottom, each.bottom),
        }))
        return viewport.fit(bounds, { padding: 64, maxZoom: 1 })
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
        dblclick: (event, { el, api }) => {
          if (event.target === el) api.ask(event)
        },
        contextmenu: (event, { el, api }) => {
          if (event.target !== el) return
          event.preventDefault()
          api.ask(event)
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
        'data-step': key,
        'data-selected': state.selected.includes(key) ? '' : undefined,
        style: css({
          position: 'absolute',
          left: `${state.positions[key]?.x ?? 0}px`,
          top: `${state.positions[key]?.y ?? 0}px`,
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
          if (event.key === 'Delete' || event.key === 'Backspace') {
            event.preventDefault()
            return void api.remove(key)
          }
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            return void api.selectOnly(key, event)
          }
          api.move.keydown(event, key)
        },
        pointerdown: (event, { el, api, key }) => {
          if (event.button !== 0 || (event.target as HTMLElement).closest(editable)) return
          if (event.shiftKey) api.toggle(key, event)
          else if (!api.selected().includes(key)) api.selectOnly(key, event)
          api.move.pointerdown(event, key, el!)
        },
        focusin: (event, { el, api, key }) => {
          if (!api.selected().includes(key)) api.selectOnly(key)
          if (event.target === el && el!.matches(':focus-visible')) api.viewport.reveal(api.viewport.rectOf(el!), { padding: 48 })
        },
      },
    }),
    port: slot<{ value: string }>({
      props: { value: 'string' },
      attrs: () => ({ 'aria-hidden': 'true', style: css({ 'touch-action': 'none' }) }),
      live: live((state, { api, key }) => ({ 'data-connect': api.connect.role(state, key) })),
      on: {
        pointerdown: (event, { el, api, key }) => {
          if (key.startsWith('out:')) api.drag(event, key, el!)
        },
      },
    }),
  }),
  agent: {
    actions: ['selectStep', 'connectSteps', 'revealStep', 'fit'],
    items: (api) => api.nodes().map((node) => ({ value: node.id, label: node.label })),
  },
})

export { stepGraph, type StepNode }
