import { layerValue, type Grid } from './cells'

interface NeighborRules {
  readonly right: ReadonlyMap<number, ReadonlySet<number>>
  readonly left: ReadonlyMap<number, ReadonlySet<number>>
  readonly below: ReadonlyMap<number, ReadonlySet<number>>
  readonly above: ReadonlyMap<number, ReadonlySet<number>>
}

interface TileFacts {
  readonly overhead: ReadonlySet<number>
  readonly movement: readonly number[]
  readonly behaviors: readonly number[]
  readonly neighbors: NeighborRules
}

type Side = keyof NeighborRules

interface Link {
  readonly side: Side
  readonly to: number
}

const opposite: Readonly<Record<Side, Side>> = { right: 'left', left: 'right', below: 'above', above: 'below' }
const spareSearches = 400
const improvingForMs = 30
const [preferredCost, replacedCost, familiarCost, foreignCost] = [0, 1, 2, 4]

function neighborRules(pairs: { readonly right: readonly number[]; readonly below: readonly number[] }): NeighborRules {
  const rules = {
    right: new Map<number, Set<number>>(),
    left: new Map<number, Set<number>>(),
    below: new Map<number, Set<number>>(),
    above: new Map<number, Set<number>>(),
  }
  const allow = (side: Side, from: number, to: number) => rules[side].set(from, (rules[side].get(from) ?? new Set()).add(to))
  for (let index = 0; index < pairs.right.length; index += 2) {
    allow('right', pairs.right[index], pairs.right[index + 1])
    allow('left', pairs.right[index + 1], pairs.right[index])
  }
  for (let index = 0; index < pairs.below.length; index += 2) {
    allow('below', pairs.below[index], pairs.below[index + 1])
    allow('above', pairs.below[index + 1], pairs.below[index])
  }
  return rules
}

const noRules = neighborRules({ right: [], below: [] })
const noFacts: TileFacts = { overhead: new Set(), movement: [], behaviors: [], neighbors: noRules }

function plain({ right, below }: NeighborRules, tile: number) {
  return !right.has(tile) || (right.get(tile)!.has(tile) && below.get(tile)?.has(tile) === true)
}

function joining(rules: NeighborRules, tile: number) {
  if (plain(rules, tile)) return false
  const beside = new Set((Object.keys(opposite) as Side[]).flatMap((side) => [...(rules[side].get(tile) ?? [])]))
  return [...beside].filter((other) => plain(rules, other)).length > 1
}

class GroundPuzzle {
  private readonly tiles: readonly number[]
  private readonly familiar: number
  private readonly words: number
  private readonly beside: Readonly<Record<Side, Uint32Array>>
  private readonly links: readonly (readonly Link[])[]
  private readonly wanted: readonly number[]
  private readonly loose: readonly boolean[]
  private readonly open: ReadonlySet<number>
  private best: { cost: number; domains: Uint32Array } | null = null
  private budget: number
  private readonly started = performance.now()

  constructor(
    private readonly grid: Grid,
    private readonly gaps: readonly number[],
    private readonly preferred: ReadonlyMap<number, number>,
    private readonly facts: TileFacts,
    replaceable: ReadonlySet<number> = new Set(),
  ) {
    this.loose = gaps.map((index) => replaceable.has(index))
    this.open = new Set(gaps)
    this.budget = gaps.length + spareSearches
    const onMap = new Set(Array.from(grid.cells, (cell) => layerValue(cell, 'metatile')))
    const candidates = [...this.candidates()]
    const known = candidates.filter((tile) => onMap.has(tile)).sort((a, b) => a - b)
    this.familiar = known.length
    this.tiles = [...known, ...candidates.filter((tile) => !onMap.has(tile)).sort((a, b) => a - b)]
    this.words = Math.ceil(this.tiles.length / 32)
    const position = new Map(this.tiles.map((tile, index) => [tile, index]))
    this.beside = {
      right: this.masks('right', position),
      left: this.masks('left', position),
      below: this.masks('below', position),
      above: this.masks('above', position),
    }
    const slot = new Map(gaps.map((index, order) => [index, order]))
    this.links = gaps.map((index) => this.sidesOf(index).flatMap(({ side, index: other }) => (slot.has(other) ? [{ side, to: slot.get(other)! }] : [])))
    this.wanted = gaps.map((index) => position.get(layerValue(preferred.get(index)!, 'metatile'))!)
  }

  solve(): ReadonlyMap<number, number> | null {
    const domains = new Uint32Array(this.gaps.length * this.words)
    this.gaps.forEach((index, slot) => domains.set(this.fitting(index), slot * this.words))
    if (
      this.settle(
        domains,
        this.gaps.map((_, slot) => slot),
      )
    )
      this.search(domains)
    if (!this.best) return null
    const { domains: chosen } = this.best
    return new Map(this.gaps.map((index, slot) => [index, this.cellFor(index, this.tiles[this.cheapest(chosen, slot)])]))
  }

  private candidates() {
    const wanted = [...new Set(this.preferred.values())]
    const ground = new Set(wanted.map((cell) => layerValue(cell, 'metatile')))
    const behaviors = new Set([...ground].map((tile) => this.facts.behaviors[tile]))
    const movements = new Set(wanted.map((cell) => cell >> 10))
    const { neighbors, overhead, movement } = this.facts
    for (const tile of neighbors.right.keys())
      if (!overhead.has(tile) && behaviors.has(this.facts.behaviors[tile]) && movements.has(movement[tile])) ground.add(tile)
    return ground
  }

  private masks(side: Side, position: ReadonlyMap<number, number>) {
    const masks = new Uint32Array(this.tiles.length * this.words)
    this.tiles.forEach((tile, from) => {
      for (const other of this.facts.neighbors[side].get(tile) ?? []) {
        const to = position.get(other)
        if (to !== undefined) masks[from * this.words + (to >> 5)] |= 1 << (to & 31)
      }
    })
    return masks
  }

  private sidesOf(index: number) {
    const { width, height } = this.grid
    const [column, row] = [index % width, Math.floor(index / width)]
    return [
      ...(column > 0 ? [{ side: 'left' as const, index: index - 1 }] : []),
      ...(column < width - 1 ? [{ side: 'right' as const, index: index + 1 }] : []),
      ...(row > 0 ? [{ side: 'above' as const, index: index - width }] : []),
      ...(row < height - 1 ? [{ side: 'below' as const, index: index + width }] : []),
    ]
  }

  private fitting(index: number) {
    const all = Uint32Array.from({ length: this.words }, (_, word) =>
      this.tiles.reduce((bits, _tile, tile) => (tile >> 5 === word ? bits | (1 << (tile & 31)) : bits), 0),
    )
    return this.sidesOf(index)
      .filter((other) => !this.open.has(other.index))
      .reduce((fitting, { side, index: other }) => {
        const allowed = this.facts.neighbors[opposite[side]].get(layerValue(this.grid.cells[other], 'metatile'))
        if (!allowed) return fitting
        const kept = fitting.map((bits, word) =>
          this.tiles.reduce((left, tile, at) => (at >> 5 === word && !allowed.has(tile) ? left & ~(1 << (at & 31)) : left), bits),
        )
        return kept.some((bits) => bits !== 0) ? kept : fitting
      }, all)
  }

  private members(domains: Uint32Array, slot: number) {
    const members: number[] = []
    for (let word = 0; word < this.words; word++)
      for (let bits = domains[slot * this.words + word]; bits !== 0; bits &= bits - 1) members.push(word * 32 + (31 - Math.clz32(bits & -bits)))
    return members
  }

  private cheapest(domains: Uint32Array, slot: number) {
    const wanted = this.wanted[slot]
    if (domains[slot * this.words + (wanted >> 5)] & (1 << (wanted & 31))) return wanted
    for (let word = 0; word < this.words; word++) {
      const bits = domains[slot * this.words + word]
      if (bits !== 0) return word * 32 + (31 - Math.clz32(bits & -bits))
    }
    return -1
  }

  private costOf(slot: number, tile: number) {
    if (tile === this.wanted[slot]) return preferredCost
    if (this.loose[slot]) return replacedCost
    return tile < this.familiar ? familiarCost : foreignCost
  }

  private settle(domains: Uint32Array, changed: number[]) {
    const pending = [...changed]
    const reach = new Uint32Array(this.words)
    for (let from = pending.pop(); from !== undefined; from = pending.pop()) {
      const sources = this.members(domains, from)
      for (const { side, to } of this.links[from]) {
        reach.fill(0)
        for (const source of sources) for (let word = 0; word < this.words; word++) reach[word] |= this.beside[side][source * this.words + word]
        let [narrowed, left] = [false, 0]
        for (let word = 0; word < this.words; word++) {
          const before = domains[to * this.words + word]
          const after = (before & reach[word]) >>> 0
          narrowed ||= after !== before
          left |= after
          domains[to * this.words + word] = after
        }
        if (left === 0) return false
        if (narrowed) pending.push(to)
      }
    }
    return true
  }

  private search(domains: Uint32Array) {
    if (this.budget-- <= 0 || (this.best && performance.now() - this.started > improvingForMs)) return
    let [floor, open, fewest] = [0, -1, Infinity]
    for (let slot = 0; slot < this.gaps.length; slot++) {
      floor += this.costOf(slot, this.cheapest(domains, slot))
      const size = this.members(domains, slot).length
      if (size > 1 && size < fewest) [open, fewest] = [slot, size]
    }
    if (this.best && floor >= this.best.cost) return
    if (open < 0) return void (this.best = { cost: floor, domains })
    const options = this.members(domains, open).sort((a, b) => this.costOf(open, a) - this.costOf(open, b) || a - b)
    for (const tile of options) {
      const next = domains.slice()
      next.fill(0, open * this.words, (open + 1) * this.words)
      next[open * this.words + (tile >> 5)] = 1 << (tile & 31)
      if (this.settle(next, [open])) this.search(next)
    }
  }

  private cellFor(index: number, tile: number) {
    const wanted = this.preferred.get(index)!
    return layerValue(wanted, 'metatile') === tile ? wanted : tile | (this.facts.movement[tile] << 10)
  }
}

export { GroundPuzzle, joining, plain, neighborRules, noFacts, type NeighborRules, type TileFacts }
