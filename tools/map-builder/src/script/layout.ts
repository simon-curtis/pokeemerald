interface Point {
  readonly x: number
  readonly y: number
}

interface Arrangeable {
  readonly label: string
  readonly height: number
  readonly continuation?: string
  readonly branches: readonly string[]
}

interface Spacing {
  readonly columnWidth: number
  readonly rowGap: number
}

interface Cluster {
  readonly positions: ReadonlyMap<string, Point>
  readonly width: number
  readonly height: number
}

const shelfAspect = 1.6

function arrange(nodes: readonly Arrangeable[], entries: readonly string[], spacing: Spacing) {
  const byLabel = new Map(nodes.map((node) => [node.label, node]))
  const placed = new Set<string>()

  const cluster = (root: string): Cluster => {
    const positions = new Map<string, Point>()
    const columnFloor: number[] = []
    const place = (label: string, column: number, minimumY: number) => {
      const node = byLabel.get(label)
      if (!node || placed.has(label)) return
      placed.add(label)
      const y = Math.max(columnFloor[column] ?? 0, minimumY)
      positions.set(label, { x: column * spacing.columnWidth, y })
      columnFloor[column] = y + node.height + spacing.rowGap
      node.branches.forEach((target) => place(target, column + 1, y))
      if (node.continuation !== undefined) place(node.continuation, column, 0)
    }
    place(root, 0, 0)
    return { positions, width: columnFloor.length * spacing.columnWidth, height: Math.max(spacing.rowGap, ...columnFloor) - spacing.rowGap }
  }

  const clusters = [...entries, ...nodes.map((node) => node.label)].flatMap((root) => (placed.has(root) || !byLabel.has(root) ? [] : [cluster(root)]))
  const area = clusters.reduce((sum, each) => sum + each.width * each.height, 0)
  const shelfWidth = Math.max(Math.sqrt(area * shelfAspect), ...clusters.map((each) => each.width))
  const result: Record<string, Point> = {}
  let [left, top, shelfHeight] = [0, 0, 0]
  for (const each of clusters) {
    if (left > 0 && left + each.width > shelfWidth) [left, top, shelfHeight] = [0, top + shelfHeight + spacing.rowGap, 0]
    each.positions.forEach((point, label) => (result[label] = { x: left + point.x, y: top + point.y }))
    left += each.width
    shelfHeight = Math.max(shelfHeight, each.height)
  }
  return result
}

export { arrange, type Arrangeable, type Point, type Spacing }
