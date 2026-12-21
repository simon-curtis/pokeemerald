import type { MovePoint } from '@ui-sdk/core'
import { usePart, usePrimitive, type PartProps } from '@ui-sdk/react/primitive'
import { useEffect, useMemo, useRef, useState, type Ref } from 'react'
import type { Pin } from '../project/scripts/blueprint'
import { field as fieldStyle, popup } from '../ui/styles'
import { sizes, type Card, type Wire } from './cards'
import type { Recipe, Tone } from './phrases'
import { stepGraph } from './step-graph'

type StepGraphApi = ReturnType<typeof usePrimitive<typeof stepGraph>>['api']

interface From {
  readonly id: string
  readonly pin: Pin
}

interface Asking {
  readonly from?: From
  readonly at: MovePoint
  readonly screen: MovePoint
}

interface StepsGraphProps {
  label: string
  cards: readonly Card[]
  wires: readonly Wire[]
  positions: Readonly<Record<string, MovePoint>>
  selected: readonly string[]
  recipes: readonly Recipe[]
  apiRef: Ref<StepGraphApi>
  onPositionsChange: (positions: Record<string, MovePoint>) => void
  onSelectedChange: (selected: string[]) => void
  onConnect: (from: string, pin: Pin, to: string | undefined) => void
  onRemove: (ids: string[]) => void
  onAdd: (recipe: Recipe, at: MovePoint, from?: From) => void
  onText: (label: string, text: string) => void
}

const Lasso = (props: PartProps<'div'>) => usePart(stepGraph, 'lasso', {}, props, 'div')
const World = (props: PartProps<'div'>) => usePart(stepGraph, 'world', {}, props, 'div')
const EdgePath = ({ value, from, to, ...props }: { value: string; from: string; to: string } & PartProps<'path'>) =>
  usePart(stepGraph, 'edge', { value, from, to }, props, 'path')
const DraftPath = (props: PartProps<'path'>) => usePart(stepGraph, 'draft', {}, props, 'path')
const NodePart = ({ value, ...props }: { value: string } & Omit<PartProps<'div'>, 'value'>) => usePart(stepGraph, 'node', { value }, props, 'div')
const Port = ({ value, ...props }: { value: string } & Omit<PartProps<'span'>, 'value'>) => usePart(stepGraph, 'port', { value }, props, 'span')

const port =
  'absolute size-2.5 rounded-full pointer-events-auto ring-1 ring-black/50 after:absolute after:-inset-2 after:rounded-full data-[connect=candidate]:ring-2 data-[connect=candidate]:ring-white data-[connect=target]:ring-2 data-[connect=target]:ring-white'
const paints: Readonly<Record<Tone, { readonly title: string; readonly body: string }>> = {
  event: { title: '#322', body: '#533' },
  talk: { title: '#232', body: '#353' },
  choice: { title: '#223', body: '#335' },
  give: { title: '#432', body: '#653' },
  world: { title: '#323', body: '#535' },
  plain: { title: '#2b2b2b', body: '#353535' },
}
const links: Readonly<Record<string, string>> = { next: '#b39ddb', yes: '#7bd88f', no: '#ff6e6e', so: '#ffa931' }
const grid = {
  backgroundImage:
    'linear-gradient(rgba(0,0,0,.32) 2px, transparent 2px), linear-gradient(90deg, rgba(0,0,0,.32) 2px, transparent 2px), linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px)',
  backgroundSize: '100px 100px, 100px 100px, 20px 20px, 20px 20px',
}
const reach = 20000
const shownRecipes = 60

function Palette({ recipes, asking, onPick, onClose }: { recipes: readonly Recipe[]; asking: Asking; onPick: (recipe: Recipe) => void; onClose: () => void }) {
  const [needle, setNeedle] = useState('')
  const [active, setActive] = useState(0)
  const frame = useRef<HTMLDivElement>(null)
  const shown = useMemo(() => {
    const wanted = needle.toLowerCase().split(/\s+/).filter(Boolean)
    return recipes.filter((recipe) => wanted.every((word) => `${recipe.title} ${recipe.words}`.toLowerCase().includes(word))).slice(0, shownRecipes)
  }, [recipes, needle])
  const keys: Readonly<Record<string, () => void>> = {
    ArrowDown: () => setActive(Math.min(active + 1, shown.length - 1)),
    ArrowUp: () => setActive(Math.max(active - 1, 0)),
    Enter: () => shown[active] && onPick(shown[active]),
    Escape: onClose,
  }
  useEffect(() => void frame.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' }), [active])
  return (
    <div
      ref={frame}
      role="dialog"
      aria-label="Add a step"
      className={`${popup} absolute z-20 flex max-h-80 w-64 flex-col p-0`}
      style={{ left: asking.screen.x, top: asking.screen.y }}
      onBlur={(event) => event.currentTarget.contains(event.relatedTarget) || onClose()}
    >
      <input
        autoFocus
        aria-label="Search steps"
        placeholder={asking.from ? 'What happens next?' : 'Add a step'}
        value={needle}
        onChange={(event) => (setNeedle(event.target.value), setActive(0))}
        onKeyDown={(event) => keys[event.key] && (event.preventDefault(), event.stopPropagation(), keys[event.key]())}
        className={`${fieldStyle} m-1.5 w-auto shrink-0`}
      />
      <div role="listbox" aria-label="Steps" className="min-h-0 flex-1 overflow-y-auto p-1 pt-0">
        {shown.map((recipe, index) => (
          <div key={`${recipe.group}:${recipe.title}:${recipe.needs.join()}`}>
            {recipe.group !== shown[index - 1]?.group && (
              <p className="px-2 pt-1.5 pb-0.5 text-[10px] font-semibold tracking-wide text-muted uppercase">{recipe.group}</p>
            )}
            <button
              type="button"
              role="option"
              aria-selected={index === active}
              data-active={index === active ? '' : undefined}
              tabIndex={-1}
              className="flex h-6 w-full cursor-pointer items-center gap-2 rounded-md px-2 text-left text-xs outline-none hover:bg-raised data-active:bg-accent data-active:text-accent-ink"
              onPointerMove={() => setActive(index)}
              onClick={() => onPick(recipe)}
            >
              <span className="truncate">{recipe.title}</span>
              {recipe.group === 'Every command' && recipe.title !== recipe.needs[0] && (
                <span className="ml-auto font-mono text-[10px] opacity-60">{recipe.needs[0]}</span>
              )}
            </button>
          </div>
        ))}
        {shown.length === 0 && <p className="px-2 py-1.5 text-xs text-muted">Nothing matches.</p>}
      </div>
    </div>
  )
}

function CardBody({ card, onText }: { card: Card; onText: (label: string, text: string) => void }) {
  return (
    <>
      <div className="relative text-[11px] text-[#aaa]" style={{ height: Math.max(1, card.sockets.length) * sizes.slot }}>
        {!card.entry && (
          <span className="absolute left-4 flex items-center" style={{ top: 0, height: sizes.slot }}>
            in
          </span>
        )}
        {card.sockets.map((socket, index) => (
          <span key={socket.pin} className="absolute right-4 flex items-center" style={{ top: index * sizes.slot, height: sizes.slot }}>
            {socket.name}
          </span>
        ))}
      </div>
      {card.fields.map((field) =>
        field.kind === 'text' ? (
          <div key={field.index} className="px-2.5 py-1" style={{ height: sizes.text }}>
            <textarea
              key={field.shown}
              aria-label={`${card.title} text`}
              defaultValue={field.shown}
              spellCheck={false}
              onBlur={(event) => event.target.value !== field.shown && onText(field.value, event.target.value)}
              onKeyDown={(event) => event.key === 'Escape' && event.currentTarget.blur()}
              className="size-full resize-none rounded-md border border-black/40 bg-[#1f1f1f] px-2 py-1.5 text-[12px] leading-[17px] text-[#ddd] outline-none select-text focus:border-white/60"
            />
          </div>
        ) : (
          <div key={field.index} className="px-2.5 py-[3px]" style={{ height: sizes.value }}>
            <div className="flex h-full items-center gap-2 rounded-full border border-black/40 bg-[#1f1f1f] px-3 text-[11px]">
              <span className="shrink-0 text-[#999]">{field.name.toLowerCase()}</span>
              <span className="ml-auto truncate text-[#ddd]">{field.shown || 'not set'}</span>
            </div>
          </div>
        ),
      )}
    </>
  )
}

function StepsGraph(props: StepsGraphProps) {
  const { cards, wires, apiRef } = props
  const [asking, setAsking] = useState<Asking | null>(null)
  const frame = useRef<HTMLDivElement>(null)
  const nodes = useMemo(() => cards.map((card) => ({ id: card.id, label: card.title, height: card.height, sockets: card.sockets })), [cards])
  const within = (screen: MovePoint) => {
    const box = frame.current!.getBoundingClientRect()
    return { x: Math.min(screen.x - box.left, box.width - 264), y: Math.min(screen.y - box.top, box.height - 328) }
  }
  const handle = usePrimitive(stepGraph, {
    nodes,
    width: sizes.width,
    inletY: sizes.header + sizes.slot / 2,
    positions: props.positions as Record<string, MovePoint>,
    selected: [...props.selected],
    onPositionsChange: props.onPositionsChange,
    onSelectedChange: props.onSelectedChange,
    onConnect: (from, pin, to) => props.onConnect(from, pin as Pin, to),
    onCut: (from, pin) => props.onConnect(from, pin as Pin, undefined),
    onLoose: (id, pin, at, screen) => setAsking({ from: { id, pin: pin as Pin }, at, screen: within(screen) }),
    onAsk: (at, screen) => setAsking({ at, screen: within(screen) }),
    onRemove: props.onRemove,
  })

  useEffect(() => {
    if (typeof apiRef === 'function') apiRef(handle.api)
    else if (apiRef) apiRef.current = handle.api
  }, [apiRef, handle])

  const graph = usePart(
    handle,
    'frame',
    {},
    {
      'aria-label': props.label,
      className: 'min-h-0 flex-1 bg-[#212121] outline-none data-panning:cursor-grabbing',
      children: (
        <>
          <World>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute"
              style={{ left: -reach, top: -reach, width: reach * 2, height: reach * 2, ...grid }}
            />
            <svg className="pointer-events-none absolute top-0 left-0 overflow-visible" width="1" height="1" aria-hidden="true">
              {wires.map((wire) => (
                <EdgePath
                  key={wire.key}
                  value={wire.key}
                  from={wire.from}
                  to={wire.to}
                  fill="none"
                  stroke={links[wire.key.slice(wire.key.lastIndexOf(':') + 1)]}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              ))}
              <DraftPath fill="none" stroke="#fff" strokeOpacity="0.8" strokeWidth="3" strokeLinecap="round" />
            </svg>
            {cards.map((card) => (
              <NodePart
                key={card.id}
                value={card.id}
                aria-label={card.title}
                data-tone={card.tone}
                className="rounded-[10px] font-sans text-[#ddd] shadow-[0_6px_18px_rgba(0,0,0,.55)] outline outline-1 outline-black/70 data-dragging:opacity-80 data-selected:outline-2 data-selected:outline-white data-touched:outline-white data-[connect=target]:outline-2 data-[connect=target]:outline-white focus-visible:outline-2 focus-visible:outline-white"
                style={{ width: sizes.width, height: card.height, background: paints[card.tone].body }}
              >
                <header
                  className="flex items-center gap-2 rounded-t-[10px] px-2.5 text-[13px] text-[#ccc]"
                  style={{ height: sizes.header, background: paints[card.tone].title }}
                >
                  <span className="size-2.5 shrink-0 rounded-full bg-[#888]" />
                  <span className="truncate">{card.title}</span>
                  {card.elsewhere !== undefined && <span className="ml-auto truncate font-mono text-[10px] text-[#888]">{card.elsewhere}</span>}
                </header>
                <CardBody card={card} onText={props.onText} />
                {!card.entry && (
                  <Port
                    value={`in:${card.id}`}
                    data-port={`in:${card.id}`}
                    className={`${port} -left-[5px]`}
                    style={{ top: sizes.header + sizes.slot / 2 - 5, background: links.next }}
                  />
                )}
                {card.sockets.map((socket) => (
                  <Port
                    key={socket.pin}
                    value={`out:${card.id}:${socket.pin}`}
                    data-port={`out:${card.id}:${socket.pin}`}
                    data-wired={socket.to === undefined ? undefined : ''}
                    className={`${port} -right-[5px] cursor-crosshair`}
                    style={{ top: socket.y - 5, background: links[socket.pin] }}
                  />
                ))}
              </NodePart>
            ))}
          </World>
          <Lasso className="pointer-events-none border border-white/70 bg-white/10" />
        </>
      ),
    },
    'div',
  )

  return (
    <div ref={frame} className="relative flex min-h-0 flex-1 flex-col">
      {graph}
      {asking && (
        <Palette
          recipes={props.recipes}
          asking={asking}
          onClose={() => setAsking(null)}
          onPick={(recipe) => {
            setAsking(null)
            props.onAdd(recipe, asking.at, asking.from)
          }}
        />
      )}
    </div>
  )
}

export { StepsGraph, type From, type StepGraphApi }
