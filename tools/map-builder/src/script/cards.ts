import { type Blueprint, type Pin, type Step, type Wait } from '../project/scripts/blueprint'
import type { ScriptDocument } from '../project/scripts/document'
import type { ScriptFlow } from '../project/scripts/flow'
import type { MacroCatalog } from '../project/scripts/macros'
import { spoken } from './dialogue'
import type { Point } from './layout'
import { categoryFor } from './model'
import { fieldName, friendly, iconOf, phraseOf, pinName, runsOf, waitName, type Tone } from './phrases'
import { stopSummary, stopsOf } from './route'
import { stepKey } from './session'

interface Field {
  readonly kind: 'value' | 'text' | 'moves' | 'destination' | 'wait'
  readonly index: number
  readonly name: string
  readonly value: string
  readonly shown: string
  readonly icon?: string
}

interface Member {
  readonly value: string
  readonly label: string
  readonly icon?: string
  readonly at?: { readonly x: number; readonly y: number }
}

interface Socket {
  readonly pin: Pin
  readonly name: string
  readonly x: number
  readonly to?: string
}

interface Card {
  readonly id: string
  readonly key: string
  readonly title: string
  readonly about?: string
  readonly tone: Tone
  readonly fields: readonly Field[]
  readonly command: string
  readonly waits: readonly { readonly wait: Wait; readonly on: boolean }[]
  readonly sockets: readonly Socket[]
  readonly height: number
  readonly entry: boolean
  readonly elsewhere?: string
}

interface Wire {
  readonly key: string
  readonly from: string
  readonly to: string
}

const sizes = { width: 260, header: 30, slot: 22, value: 26, text: 84, padding: 8, columnGap: 36, rowGap: 44 }
const arrows: Readonly<Record<string, string>> = { up: '↑', down: '↓', left: '←', right: '→' }

function moveSummary(document: ScriptDocument, label: string) {
  const runs = runsOf(
    document
      .statements(label)
      .map((statement) => statement.name)
      .filter((name) => name !== 'step_end'),
  )
  const shown = runs.slice(0, 6).map((run) => `${arrows[/_(up|down|left|right)$/.exec(run.name)?.[1] ?? ''] ?? '·'}${run.count > 1 ? run.count : ''}`)
  return `${shown.join(' ')}${runs.length > shown.length ? ' …' : ''}` || 'No moves yet'
}

function fieldsOf(blueprint: Blueprint, step: Step, document: ScriptDocument, flow: ScriptFlow, catalog: MacroCatalog, cast: readonly Member[]): Field[] {
  const macro = catalog.find(step.name)
  const wired = blueprint.pins(step).includes('so') && !blueprint.leavesTheFile(step) ? step.operands.length - 1 : -1
  const waiting = blueprint
    .waits(step)
    .filter((wait) => (step[wait] === true) !== (waitName(step.name, wait).usual === true))
    .map((wait, index): Field => ({
      kind: 'wait',
      index: -1 - index,
      name: waitName(step.name, wait).word,
      value: wait,
      shown: waitName(step.name, wait).short,
    }))
  const operands = step.operands.flatMap((value, index): Field[] => {
    if (index === wired || (index === 1 && step.name === 'msgbox' && (step.kind === 'ask' || value === 'MSGBOX_DEFAULT'))) return []
    if (step.name === 'walkto' && index === 1)
      return [{ kind: 'destination', index, name: 'to', value: step.operands.slice(1).join(','), shown: stopSummary(stopsOf(step.operands)) }]
    if (step.name === 'walkto' && index > 1) return []
    const name = fieldName(macro?.parameters[index]?.name ?? `value ${index + 1}`)
    const kind = document.has(value) ? flow.block(value).kind : undefined
    if (kind === 'text') return [{ kind: 'text', index, name, value, shown: spoken(document.text(value)) }]
    if (kind === 'movement') return [{ kind: 'moves', index, name: 'path', value, shown: moveSummary(document, value) }]
    const member = categoryFor(catalog, macro, index) === 'localIds' ? cast.find((each) => each.value === value) : undefined
    return [{ kind: 'value', index, name: member ? 'who' : name, value, shown: member?.label ?? friendly(value), icon: member ? member.icon : iconOf(value) }]
  })
  return [...operands, ...waiting]
}

function cardsOf(blueprint: Blueprint, document: ScriptDocument, flow: ScriptFlow, catalog: MacroCatalog, entryTitle: string, cast: readonly Member[]): Card[] {
  return blueprint.steps.map((step): Card => {
    const entry = step.kind === 'entry'
    const fields = entry ? [] : fieldsOf(blueprint, step, document, flow, catalog, cast)
    const body = fields.reduce((sum, field) => sum + (field.kind === 'text' ? sizes.text : sizes.value), 0)
    const pins = blueprint.pins(step)
    const sockets = pins.map((pin): Socket => ({
      pin,
      name: pinName(pin, catalog.flow(step.name)),
      x: (sizes.width * (pins.indexOf(pin) + 1)) / (pins.length + 1),
      ...(step.outs[pin] === undefined ? {} : { to: step.outs[pin] }),
    }))
    const phrase = entry ? { title: entryTitle, tone: 'event' as const, about: undefined } : phraseOf(step)
    return {
      id: step.id,
      key: stepKey(blueprint.label, step.id),
      title: phrase.title,
      about: phrase.about,
      tone: phrase.tone,
      fields,
      command: step.name,
      waits: blueprint.waits(step).map((wait) => ({ wait, on: step[wait] === true })),
      sockets,
      height: sizes.header + body + (pins.length > 1 ? sizes.slot : sizes.padding),
      entry,
      ...(blueprint.leavesTheFile(step) ? { elsewhere: step.operands.at(-1) } : {}),
    }
  })
}

function wiresOf(cards: readonly Card[]): Wire[] {
  return cards.flatMap((card) =>
    card.sockets.flatMap((socket) =>
      socket.to === undefined ? [] : [{ key: `${card.id}:${socket.pin}`, from: `out:${card.id}:${socket.pin}`, to: `in:${socket.to}` }],
    ),
  )
}

interface Branch {
  readonly card: Card
  readonly twigs: readonly Branch[]
  readonly width: number
}

function arrangedCards(cards: readonly Card[], pinned: Readonly<Record<string, Point>>): Record<string, Point> {
  const byId = new Map(cards.map((card) => [card.id, card]))
  const claimed = new Set<string>()
  const placed = new Map<string, Point>()
  const span = (twigs: readonly Branch[]) => twigs.reduce((sum, twig) => sum + twig.width, 0) + Math.max(0, twigs.length - 1) * sizes.columnGap
  const grown = (card: Card): Branch => {
    claimed.add(card.id)
    const twigs = card.sockets.flatMap((socket) => {
      const next = socket.to === undefined ? undefined : byId.get(socket.to)
      return next && !claimed.has(next.id) ? [grown(next)] : []
    })
    return { card, twigs, width: Math.max(sizes.width, span(twigs)) }
  }
  const place = (branch: Branch, left: number, top: number) => {
    placed.set(branch.card.id, { x: left + (branch.width - sizes.width) / 2, y: top })
    let twigLeft = left + (branch.width - span(branch.twigs)) / 2
    for (const twig of branch.twigs) {
      place(twig, twigLeft, top + branch.card.height + sizes.rowGap)
      twigLeft += twig.width + sizes.columnGap
    }
  }
  let left = 0
  for (const card of [...cards.filter((each) => each.entry), ...cards]) {
    if (claimed.has(card.id)) continue
    const branch = grown(card)
    place(branch, left, 0)
    left += branch.width + sizes.columnGap * 3
  }
  return Object.fromEntries(cards.map((card) => [card.id, pinned[card.key] ?? placed.get(card.id)!]))
}

export { arrangedCards, cardsOf, sizes, wiresOf, type Card, type Field, type Member, type Socket, type Wire }
