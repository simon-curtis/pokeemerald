import type { CellChange, CellLayer, Stamp } from './cells'
import { layerValue, withLayer } from './cells'
import { movementColor } from './render'

interface Choice {
  readonly value: string
  readonly label: string
}

interface Swatch {
  readonly value: string
  readonly label: string
  readonly hint: string
  readonly collision: number
  readonly elevation?: number
}

interface MovementBrush {
  readonly swatch: string
  readonly collision: number
  readonly elevation: number
}

const elevationNames: Readonly<Record<number, string>> = {
  0: 'Any level (stairs, ramps)',
  1: 'Water (surf)',
  3: 'Ground',
  4: 'Raised',
  15: 'Bridge (over and under)',
}
const collisionNames = ['Walkable', 'Blocked', 'Blocked (2)', 'Blocked (3)']
const custom = 'custom'
const swatches: readonly Swatch[] = [
  { value: 'ground', label: 'Ground', hint: 'Walkable, at the usual level; shown without a tint', collision: 0, elevation: 3 },
  { value: 'blocked', label: 'Blocked', hint: 'Nothing walks here; the level underneath stays as it is', collision: 1 },
  { value: 'water', label: 'Water', hint: 'Crossed by surfing', collision: 0, elevation: 1 },
  { value: 'ramp', label: 'Stairs or ramp', hint: 'Joins two levels: walkable from any of them', collision: 0, elevation: 0 },
  { value: 'raised', label: 'Raised', hint: 'Walkable, one level above the ground', collision: 0, elevation: 4 },
  { value: 'bridge', label: 'Bridge', hint: 'Walked over from one level and under from another', collision: 0, elevation: 15 },
]
const startingBrush: MovementBrush = { swatch: 'ground', collision: 0, elevation: 3 }

function elevationName(elevation: number) {
  return elevationNames[elevation] ?? `Level ${elevation}`
}

function numbered(names: readonly string[]): readonly Choice[] {
  return names.map((name, value) => ({ value: String(value), label: `${value} · ${name}` }))
}

const elevationChoices = numbered(Array.from({ length: 16 }, (_, elevation) => elevationName(elevation)))
const collisionChoices = numbered(collisionNames)

function swatchColor(collision: number, elevation: number) {
  return movementColor(collision, elevation) ?? 'transparent'
}

function brushWith(swatch: Swatch): MovementBrush {
  return { swatch: swatch.value, collision: swatch.collision, elevation: swatch.elevation ?? startingBrush.elevation }
}

function brushFrom(cell: number): MovementBrush {
  const [collision, elevation] = [layerValue(cell, 'collision'), layerValue(cell, 'elevation')]
  const swatch = swatches.find((candidate) =>
    collision === 0 ? candidate.collision === 0 && candidate.elevation === elevation : candidate.elevation === undefined,
  )
  return swatch && collision <= 1 ? brushWith(swatch) : { swatch: custom, collision, elevation }
}

function paintedLayers(brush: MovementBrush): readonly CellLayer[] {
  return swatches.find((swatch) => swatch.value === brush.swatch)?.elevation === undefined && brush.swatch !== custom
    ? ['collision']
    : ['collision', 'elevation']
}

function movementStamp(brush: MovementBrush): Stamp {
  return { width: 1, height: 1, cells: [withLayer(withLayer(0, 'collision', brush.collision), 'elevation', brush.elevation)] }
}

function withUsualMovement(stamp: Stamp, movement: readonly number[]): Stamp {
  return { ...stamp, cells: stamp.cells.map((cell) => (cell & 0x3ff) | ((movement[cell & 0x3ff] ?? startingBrush.elevation << 2) << 10)) }
}

function usualMovementChanges(cells: Uint16Array, movement: readonly number[]): CellChange[] {
  return Array.from(cells, (before, index) => ({
    index,
    before,
    after: withUsualMovement({ width: 1, height: 1, cells: [before] }, movement).cells[0],
  })).filter((change) => change.before !== change.after)
}

export {
  brushFrom,
  brushWith,
  collisionChoices,
  collisionNames,
  custom,
  elevationChoices,
  elevationName,
  movementStamp,
  paintedLayers,
  startingBrush,
  swatchColor,
  swatches,
  usualMovementChanges,
  withUsualMovement,
  type MovementBrush,
}
