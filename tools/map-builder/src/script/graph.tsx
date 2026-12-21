import type { MovePoint } from '@ui-sdk/core'
import { usePart, usePrimitive, type PartProps } from '@ui-sdk/react/primitive'
import { useEffect, useMemo, type Ref } from 'react'
import type { Block } from '../project/scripts/flow'
import { acceptedBy, rowText, type Edge } from './model'
import { metrics, scriptGraph } from './script-graph'

type ScriptGraphApi = ReturnType<typeof usePrimitive<typeof scriptGraph>>['api']

interface ScriptGraphProps {
  label: string
  blocks: readonly Block[]
  edges: readonly Edge[]
  positions: Readonly<Record<string, MovePoint>>
  selected: readonly string[]
  row: number | null
  apiRef: Ref<ScriptGraphApi>
  onPositionsChange: (positions: Record<string, MovePoint>) => void
  onSelectedChange: (selected: string[]) => void
  onRowChange: (row: number | null) => void
  onConnect: (row: number, label: string) => void
  onRowRemove: (row: number) => void
  onRowMove: (row: number, direction: -1 | 1) => void
}

const Lasso = (props: PartProps<'div'>) => usePart(scriptGraph, 'lasso', {}, props, 'div')
const World = (props: PartProps<'div'>) => usePart(scriptGraph, 'world', {}, props, 'div')
const EdgePath = ({ value, from, to, ...props }: { value: string; from: string; to: string } & PartProps<'path'>) =>
  usePart(scriptGraph, 'edge', { value, from, to }, props, 'path')
const DraftPath = (props: PartProps<'path'>) => usePart(scriptGraph, 'draft', {}, props, 'path')
const NodePart = ({ value, ...props }: { value: string } & Omit<PartProps<'div'>, 'value'>) => usePart(scriptGraph, 'node', { value }, props, 'div')
const RowPart = ({ value, ...props }: { value: string } & Omit<PartProps<'div'>, 'value'>) => usePart(scriptGraph, 'row', { value }, props, 'div')
const Port = ({ value, ...props }: { value: string } & Omit<PartProps<'span'>, 'value'>) => usePart(scriptGraph, 'port', { value }, props, 'span')

const port =
  'absolute size-2.5 rounded-full border border-muted bg-panel data-[connect=candidate]:border-accent data-[connect=candidate]:bg-accent data-[connect=target]:border-good data-[connect=target]:bg-good data-[connect=source]:bg-accent'
const strokes: Readonly<Record<Edge['kind'], { stroke: string; dash?: string }>> = {
  flow: { stroke: 'var(--accent)' },
  next: { stroke: 'var(--muted)' },
  reference: { stroke: 'var(--muted)', dash: '4 4' },
}
const tints: Readonly<Record<Block['kind'], string>> = {
  script: 'border-edge',
  alias: 'border-edge',
  text: 'border-amber-500/50',
  movement: 'border-emerald-500/50',
  data: 'border-violet-500/50',
}

function ScriptGraph(props: ScriptGraphProps) {
  const { blocks, edges, positions, apiRef } = props
  const nodes = useMemo(
    () =>
      blocks.map((block) => ({
        label: block.label,
        kind: block.kind,
        rows: block.rows.map((row) => ({ id: row.id, text: rowText(row), accepts: acceptedBy(row) })),
      })),
    [blocks],
  )
  const handle = usePrimitive(scriptGraph, {
    nodes,
    positions: positions as Record<string, MovePoint>,
    selected: [...props.selected],
    row: props.row,
    onPositionsChange: props.onPositionsChange,
    onSelectedChange: props.onSelectedChange,
    onRowChange: props.onRowChange,
    onConnect: props.onConnect,
    onRowRemove: props.onRowRemove,
    onRowMove: props.onRowMove,
  })

  useEffect(() => {
    if (typeof apiRef === 'function') apiRef(handle.api)
    else if (apiRef) apiRef.current = handle.api
  }, [apiRef, handle])

  return usePart(
    handle,
    'frame',
    {},
    {
      'aria-label': props.label,
      className: 'min-h-0 flex-1 bg-surface outline-none data-panning:cursor-grabbing',
      children: (
        <>
          <World>
            <svg className="pointer-events-none absolute top-0 left-0 overflow-visible" width="1" height="1" aria-hidden="true">
              {edges.map((edge) => (
                <EdgePath
                  key={edge.key}
                  value={edge.key}
                  from={edge.from}
                  to={edge.to}
                  fill="none"
                  stroke={strokes[edge.kind].stroke}
                  strokeDasharray={strokes[edge.kind].dash}
                  strokeWidth="1.5"
                />
              ))}
              <DraftPath fill="none" stroke="var(--good)" strokeWidth="2" />
            </svg>
            {blocks.map((block) => (
              <NodePart
                key={block.label}
                value={block.label}
                aria-label={`${block.kind} ${block.label}, ${block.rows.length} lines`}
                data-kind={block.kind}
                className={`rounded-lg border bg-panel shadow-md shadow-black/20 outline-none data-dragging:opacity-70 data-selected:border-accent data-selected:ring-1 data-selected:ring-accent data-touched:border-accent focus-visible:ring-2 focus-visible:ring-accent ${tints[block.kind]}`}
              >
                <header className="flex items-center gap-2 px-2.5 font-mono text-[11px] font-semibold" style={{ height: metrics.header }}>
                  <span className="truncate">{block.label}</span>
                  <span className="ml-auto shrink-0 font-sans text-[10px] font-normal text-muted">{block.kind}</span>
                </header>
                <div>
                  {block.rows.map((row) => (
                    <RowPart
                      key={row.id}
                      value={String(row.id)}
                      aria-label={rowText(row)}
                      className={`relative flex cursor-default items-center gap-1.5 border-t border-edge/60 px-2.5 font-mono text-[11px] outline-none hover:bg-raised data-selected:bg-accent/20 focus-visible:bg-accent/25 ${row.recognized ? '' : 'text-danger'}`}
                    >
                      {row.name === '' ? (
                        <span className="truncate text-muted">{row.note}</span>
                      ) : (
                        <>
                          <span className={row.flow === 'next' ? 'shrink-0' : 'shrink-0 text-accent'}>{row.name}</span>
                          <span className="truncate text-muted">{row.operands.join(', ')}</span>
                        </>
                      )}
                      {acceptedBy(row).length > 0 && (
                        <Port value={`row:${row.id}`} className={`${port} top-1/2 -right-1.5 -translate-y-1/2 cursor-crosshair pointer-events-auto`} />
                      )}
                    </RowPart>
                  ))}
                </div>
                <Port value={`in:${block.label}`} className={`${port} -left-1.5`} style={{ top: metrics.header / 2 - 5 }} />
              </NodePart>
            ))}
          </World>
          <Lasso className="pointer-events-none border border-accent bg-accent/15" />
        </>
      ),
    },
    'div',
  )
}

export { ScriptGraph, type ScriptGraphApi }
