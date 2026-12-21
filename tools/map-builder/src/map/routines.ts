const prefix = 'MOVEMENT_TYPE_'
const directions = new Set(['UP', 'DOWN', 'LEFT', 'RIGHT'])
const commonFirst = [
  'FACE_DOWN',
  'FACE_UP',
  'FACE_LEFT',
  'FACE_RIGHT',
  'LOOK_AROUND',
  'WANDER_AROUND',
  'WANDER_UP_AND_DOWN',
  'WANDER_LEFT_AND_RIGHT',
  'WALK_UP_AND_DOWN',
  'WALK_LEFT_AND_RIGHT',
]
const fixed: Readonly<Record<string, string>> = {
  NONE: 'No movement',
  LOOK_AROUND: 'Looks around',
  WANDER_AROUND: 'Wanders',
  ROTATE_CLOCKWISE: 'Turns clockwise',
  ROTATE_COUNTERCLOCKWISE: 'Turns counterclockwise',
  INVISIBLE: 'Invisible',
  PLAYER: 'The player',
  BERRY_TREE_GROWTH: 'Berry tree',
  TREE_DISGUISE: 'Disguised as a tree',
  MOUNTAIN_DISGUISE: 'Disguised as a rock',
  BURIED: 'Buried in sand',
}
const patterns: readonly (readonly [RegExp, (rest: string) => string])[] = [
  [/^FACE_(.+)$/, (rest) => (directions.has(rest) ? `Stands facing ${listed(rest)}` : `Looks ${listed(rest)}`)],
  [/^WANDER_(.+)$/, (rest) => `Wanders ${listed(rest)}`],
  [/^WALK_SEQUENCE_(.+)$/, (rest) => `Walks a loop: ${rest.toLowerCase().split('_').join(', ')}`],
  [/^WALK_SLOWLY_IN_PLACE_(.+)$/, (rest) => `Steps slowly in place, facing ${listed(rest)}`],
  [/^WALK_IN_PLACE_(.+)$/, (rest) => `Steps in place, facing ${listed(rest)}`],
  [/^JOG_IN_PLACE_(.+)$/, (rest) => `Jogs in place, facing ${listed(rest)}`],
  [/^RUN_IN_PLACE_(.+)$/, (rest) => `Runs in place, facing ${listed(rest)}`],
  [/^WALK_(.+)$/, (rest) => `Paces ${listed(rest)}`],
  [/^COPY_PLAYER(?:_(.+))?$/, (rest) => `Copies the player${rest ? ` (${sentence(rest).toLowerCase()})` : ''}`],
]

function listed(words: string) {
  const parts = words
    .toLowerCase()
    .split('_')
    .filter((word) => word !== 'and')
  return parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`
}

function sentence(words: string) {
  const text = words.toLowerCase().replaceAll('_', ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function routineName(constant: string) {
  const name = constant.replace(prefix, '')
  if (fixed[name]) return fixed[name]
  for (const [pattern, describe] of patterns) {
    const match = pattern.exec(name)
    if (match) return describe(match[1] ?? '')
  }
  return sentence(name)
}

function routineChoices(constants: readonly string[], current: string) {
  const known = constants.includes(current) ? constants : [current, ...constants]
  const rank = (constant: string) => {
    const position = commonFirst.indexOf(constant.replace(prefix, ''))
    return position < 0 ? commonFirst.length : position
  }
  return known.toSorted((a, b) => rank(a) - rank(b)).map((constant) => ({ value: constant, label: routineName(constant) }))
}

export { routineChoices, routineName }
