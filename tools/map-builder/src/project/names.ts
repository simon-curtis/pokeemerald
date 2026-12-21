class InvalidNameError extends Error {
  constructor(kind: string, value: unknown) {
    super(`Invalid ${kind}: ${JSON.stringify(value)}`)
  }
}

const identifier = /^[A-Za-z_][A-Za-z0-9_]*$/

function assertIdentifier(kind: string, value: unknown): asserts value is string {
  if (typeof value !== 'string' || !identifier.test(value)) throw new InvalidNameError(kind, value)
}

function mapName(value: unknown) {
  assertIdentifier('map name', value)
  return value
}

function scriptLabel(value: unknown) {
  assertIdentifier('script label', value)
  return value
}

function tilesetLabel(value: unknown) {
  assertIdentifier('tileset label', value)
  if (!value.startsWith('gTileset_')) throw new InvalidNameError('tileset label', value)
  return value
}

function constantName(value: unknown) {
  assertIdentifier('constant', value)
  return value
}

function upperSnake(name: string) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1_$2')
    .toUpperCase()
}

export { constantName, InvalidNameError, mapName, scriptLabel, tilesetLabel, upperSnake }
