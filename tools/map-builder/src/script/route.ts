interface Tile {
  readonly x: number
  readonly y: number
}

interface Ground {
  readonly width: number
  readonly height: number
  readonly blocked: (x: number, y: number) => boolean
}

const turns = [
  { way: 'right', x: 1, y: 0 },
  { way: 'left', x: -1, y: 0 },
  { way: 'down', x: 0, y: 1 },
  { way: 'up', x: 0, y: -1 },
] as const

function routeBetween(ground: Ground, from: Tile, to: Tile): Tile[] | undefined {
  const index = (tile: Tile) => tile.y * ground.width + tile.x
  const inside = (tile: Tile) => tile.x >= 0 && tile.y >= 0 && tile.x < ground.width && tile.y < ground.height
  if (!inside(from) || !inside(to) || ground.blocked(to.x, to.y)) return undefined
  const cameFrom = new Map<number, Tile | null>([[index(from), null]])
  const queue = [from]
  for (let tile = queue.shift(); tile !== undefined; tile = queue.shift()) {
    if (tile.x === to.x && tile.y === to.y) {
      const route: Tile[] = []
      for (let step: Tile | null = tile; step; step = cameFrom.get(index(step)) ?? null) route.unshift(step)
      return route
    }
    const previous = cameFrom.get(index(tile))
    const straight = previous ? turns.find((turn) => turn.x === tile.x - previous.x && turn.y === tile.y - previous.y) : undefined
    for (const turn of [...(straight ? [straight] : []), ...turns.filter((each) => each !== straight)]) {
      const next = { x: tile.x + turn.x, y: tile.y + turn.y }
      if (!inside(next) || cameFrom.has(index(next)) || ground.blocked(next.x, next.y)) continue
      cameFrom.set(index(next), tile)
      queue.push(next)
    }
  }
  return undefined
}

function movesAlong(route: readonly Tile[], stem: string) {
  return route.slice(1).map((tile, at) => {
    const turn = turns.find((each) => each.x === tile.x - route[at].x && each.y === tile.y - route[at].y)!
    return `${stem}${turn.way}`
  })
}

export { movesAlong, routeBetween, type Ground, type Tile }
