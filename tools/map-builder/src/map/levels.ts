interface LevelChoice {
  readonly value: string
  readonly label: string
}

const elevationNames: Readonly<Record<number, string>> = {
  0: 'Any level (stairs, ramps)',
  1: 'Water (surf)',
  3: 'Ground',
  4: 'Raised',
  15: 'Bridge (over and under)',
}
const collisionNames = ['Walkable', 'Blocked', 'Blocked (2)', 'Blocked (3)']

function elevationName(elevation: number) {
  return elevationNames[elevation] ?? `Level ${elevation}`
}

function numbered(names: readonly string[]): readonly LevelChoice[] {
  return names.map((name, value) => ({ value: String(value), label: `${value} · ${name}` }))
}

const elevationChoices = numbered(Array.from({ length: 16 }, (_, elevation) => elevationName(elevation)))
const collisionChoices = numbered(collisionNames)

export { collisionChoices, collisionNames, elevationChoices, elevationName }
