import type { Viewport } from '@ui-sdk/core'
import type { Region } from './cells'

type Overlay = 'grid' | 'movement' | 'ids' | 'behaviors'

interface Tilemap {
  readonly width: number
  readonly height: number
  readonly cells: ArrayLike<number>
  readonly atlas: ImageBitmap
}

interface Placed extends Tilemap {
  readonly column: number
  readonly row: number
}

interface SightLine {
  readonly x: number
  readonly y: number
  readonly columns: number
  readonly rows: number
}

interface Scene {
  readonly map: Tilemap
  readonly border: readonly number[]
  readonly neighbors: readonly Placed[]
  readonly behaviors: readonly number[]
  readonly overlays: ReadonlySet<Overlay>
  readonly preview: ReadonlyMap<number, number>
  readonly selection?: Region
  readonly refused?: boolean
  readonly cursor?: Region
  readonly frame?: Region
  readonly sightLines: readonly SightLine[]
}

const tile = 16
const selectionOutline = ['#fff', 'rgba(255, 255, 255, 0.18)'] as const
const refusedOutline = ['#f43f5e', 'rgba(244, 63, 94, 0.35)'] as const
const atlasColumns = 32
const overLayerOffset = atlasColumns * tile
const borderMargin = 7
const borderSide = 2
const labelFrom = 26
const blockedColor = 'rgb(239 68 68 / 0.5)'
const groundElevation = 3
const namedElevationColors: Readonly<Record<number, string>> = {
  0: 'rgb(255 255 255 / 0.4)',
  1: 'rgb(56 132 255 / 0.5)',
  4: 'rgb(245 158 11 / 0.5)',
  15: 'rgb(168 85 247 / 0.55)',
}

function movementColor(collision: number, elevation: number) {
  if (collision !== 0) return blockedColor
  if (elevation === groundElevation) return null
  return namedElevationColors[elevation] ?? `hsl(${150 + elevation * 17} 70% 50% / 0.5)`
}

function movementLabel(collision: number, elevation: number) {
  return collision === 0 && elevation !== groundElevation && !(elevation in namedElevationColors) ? String(elevation) : null
}

class Surface {
  readonly context: CanvasRenderingContext2D
  readonly ratio = window.devicePixelRatio
  readonly size: number

  constructor(
    readonly canvas: HTMLCanvasElement,
    readonly viewport: Viewport,
  ) {
    const [width, height] = [Math.round(canvas.clientWidth * this.ratio), Math.round(canvas.clientHeight * this.ratio)]
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height })
    this.context = canvas.getContext('2d')!
    this.context.imageSmoothingEnabled = false
    this.context.setTransform(1, 0, 0, 1, 0, 0)
    this.context.clearRect(0, 0, width, height)
    this.size = tile * viewport.zoom
  }

  edge(position: number, origin: number) {
    return Math.round((origin + position * this.size) * this.ratio)
  }

  box(column: number, row: number, columns = 1, rows = 1) {
    const [left, top] = [this.edge(column, this.viewport.x), this.edge(row, this.viewport.y)]
    return [left, top, this.edge(column + columns, this.viewport.x) - left, this.edge(row + rows, this.viewport.y) - top] as const
  }

  visible(area: Region): Region {
    const firstColumn = Math.max(area.x, Math.floor(-this.viewport.x / this.size))
    const firstRow = Math.max(area.y, Math.floor(-this.viewport.y / this.size))
    const lastColumn = Math.min(area.x + area.width - 1, Math.floor((this.canvas.clientWidth - this.viewport.x) / this.size))
    const lastRow = Math.min(area.y + area.height - 1, Math.floor((this.canvas.clientHeight - this.viewport.y) / this.size))
    return { x: firstColumn, y: firstRow, width: lastColumn - firstColumn + 1, height: lastRow - firstRow + 1 }
  }

  each(area: Region, draw: (column: number, row: number) => void) {
    const { x, y, width, height } = this.visible(area)
    for (let row = y; row < y + height; row++) for (let column = x; column < x + width; column++) draw(column, row)
  }

  metatile(atlas: ImageBitmap, cell: number, column: number, row: number, over: boolean) {
    const id = cell & 0x3ff
    const [sourceX, sourceY] = [(id % atlasColumns) * tile, Math.floor(id / atlasColumns) * tile + (over ? overLayerOffset : 0)]
    this.context.drawImage(atlas, sourceX, sourceY, tile, tile, ...this.box(column, row))
  }

  tilemap(placed: Placed, over: boolean, cellAt: (index: number) => number = (index) => placed.cells[index]) {
    this.each({ x: placed.column, y: placed.row, width: placed.width, height: placed.height }, (column, row) => {
      this.metatile(placed.atlas, cellAt((row - placed.row) * placed.width + column - placed.column), column, row, over)
    })
  }

  outline(region: Region, color: string, fill?: string) {
    const [left, top, width, height] = this.box(region.x, region.y, region.width, region.height)
    if (fill) {
      this.context.fillStyle = fill
      this.context.fillRect(left, top, width, height)
    }
    this.context.strokeStyle = color
    this.context.lineWidth = Math.max(1, Math.round(this.ratio * 1.5))
    this.context.strokeRect(left + 0.5, top + 0.5, width - 1, height - 1)
  }

  label(text: string, column: number, row: number) {
    const [left, top, width, height] = this.box(column, row)
    this.context.font = `${Math.round(height * 0.34)}px ui-monospace, monospace`
    this.context.textAlign = 'center'
    this.context.textBaseline = 'middle'
    this.context.lineWidth = Math.max(2, this.ratio * 2)
    this.context.strokeStyle = 'rgba(0, 0, 0, 0.75)'
    this.context.strokeText(text, left + width / 2, top + height / 2)
    this.context.fillStyle = '#fff'
    this.context.fillText(text, left + width / 2, top + height / 2)
  }
}

function cellReader(scene: Scene) {
  return (index: number) => scene.preview.get(index) ?? scene.map.cells[index]
}

function drawSurroundings(surface: Surface, scene: Scene) {
  const { map, border, neighbors } = scene
  const covered = (column: number, row: number) =>
    (column >= 0 && row >= 0 && column < map.width && row < map.height) ||
    neighbors.some((placed) => column >= placed.column && row >= placed.row && column < placed.column + placed.width && row < placed.row + placed.height)
  surface.context.globalAlpha = 0.35
  if (border.length >= borderSide * borderSide) {
    surface.each({ x: -borderMargin, y: -borderMargin, width: map.width + borderMargin * 2, height: map.height + borderMargin * 2 }, (column, row) => {
      if (covered(column, row)) return
      const index = (((row % borderSide) + borderSide) % borderSide) * borderSide + (((column % borderSide) + borderSide) % borderSide)
      surface.metatile(map.atlas, border[index], column, row, false)
    })
  }
  surface.context.globalAlpha = 0.55
  neighbors.forEach((placed) => surface.tilemap(placed, false))
  surface.context.globalAlpha = 1
}

function drawOverlays(surface: Surface, scene: Scene) {
  const { map, overlays, behaviors } = scene
  const read = cellReader(scene)
  const area = { x: 0, y: 0, width: map.width, height: map.height }
  const labelled = surface.size >= labelFrom
  surface.each(area, (column, row) => {
    const cell = read(row * map.width + column)
    const [metatile, collision, elevation] = [cell & 0x3ff, (cell >> 10) & 3, cell >> 12]
    const behavior = behaviors[metatile] ?? 0
    const box = surface.box(column, row)
    if (overlays.has('behaviors') && behavior !== 0) {
      surface.context.fillStyle = `hsla(${(behavior * 47) % 360}, 85%, 55%, 0.45)`
      surface.context.fillRect(...box)
    }
    const tint = overlays.has('movement') ? movementColor(collision, elevation) : null
    if (tint) {
      surface.context.fillStyle = tint
      surface.context.fillRect(...box)
    }
    if (!labelled) return
    if (overlays.has('ids')) surface.label(metatile.toString(16).toUpperCase().padStart(3, '0'), column, row)
    else if (overlays.has('movement') && movementLabel(collision, elevation)) surface.label(String(elevation), column, row)
    else if (overlays.has('behaviors') && behavior !== 0) surface.label(behavior.toString(16).toUpperCase().padStart(2, '0'), column, row)
  })
  if (overlays.has('grid') && surface.size >= 8) drawGrid(surface, area)
}

function drawGrid(surface: Surface, area: Region) {
  const { x, y, width, height } = surface.visible(area)
  const context = surface.context
  context.fillStyle = 'rgba(255, 255, 255, 0.14)'
  const [left, top, spanX, spanY] = surface.box(x, y, width, height)
  for (let column = x; column <= x + width; column++) context.fillRect(surface.edge(column, surface.viewport.x), top, 1, spanY)
  for (let row = y; row <= y + height; row++) context.fillRect(left, surface.edge(row, surface.viewport.y), spanX, 1)
}

function drawUnder(canvas: HTMLCanvasElement, scene: Scene, viewport: Viewport) {
  const surface = new Surface(canvas, viewport)
  drawSurroundings(surface, scene)
  surface.tilemap({ ...scene.map, column: 0, row: 0 }, false, cellReader(scene))
}

function drawOver(canvas: HTMLCanvasElement, scene: Scene, viewport: Viewport) {
  const surface = new Surface(canvas, viewport)
  surface.tilemap({ ...scene.map, column: 0, row: 0 }, true, cellReader(scene))
  drawOverlays(surface, scene)
  surface.outline({ x: 0, y: 0, width: scene.map.width, height: scene.map.height }, 'rgba(255, 255, 255, 0.5)')
  for (const line of scene.sightLines)
    surface.outline({ x: line.x, y: line.y, width: line.columns, height: line.rows }, 'rgba(250, 204, 21, 0.9)', 'rgba(250, 204, 21, 0.2)')
  if (scene.frame) surface.outline(scene.frame, '#38bdf8', 'rgba(56, 189, 248, 0.12)')
  const [stroke, wash] = scene.refused ? refusedOutline : selectionOutline
  if (scene.selection) surface.outline(scene.selection, stroke, wash)
  if (scene.cursor) surface.outline(scene.cursor, '#facc15')
}

export { atlasColumns, drawOver, drawUnder, tile, type Overlay, type Placed, type Scene, type SightLine, type Tilemap, movementColor }
