const METATILE_MASK = 0x3ff
const COLLISION_SHIFT = 10
const COLLISION_MASK = 0x3
const ELEVATION_SHIFT = 12
const ELEVATION_MASK = 0xf

type Block = { metatile: number; collision: number; elevation: number }

class BlockSizeError extends Error {
  constructor(byteLength: number, width: number, height: number) {
    super(`Block data is ${byteLength} bytes, too short for ${width}x${height} (${width * height * 2})`)
  }
}

function packBlock({ metatile, collision, elevation }: Block) {
  return (metatile & METATILE_MASK) | ((collision & COLLISION_MASK) << COLLISION_SHIFT) | ((elevation & ELEVATION_MASK) << ELEVATION_SHIFT)
}

function unpackBlock(value: number): Block {
  return {
    metatile: value & METATILE_MASK,
    collision: (value >> COLLISION_SHIFT) & COLLISION_MASK,
    elevation: (value >> ELEVATION_SHIFT) & ELEVATION_MASK,
  }
}

class BlockGrid {
  private constructor(
    readonly width: number,
    readonly height: number,
    readonly cells: Uint16Array,
    private readonly trailing: Uint8Array = new Uint8Array(),
  ) {}

  static decode(bytes: Uint8Array, width: number, height: number) {
    const length = width * height * 2
    if (bytes.byteLength < length) throw new BlockSizeError(bytes.byteLength, width, height)
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    const cells = new Uint16Array(width * height)
    for (let index = 0; index < cells.length; index++) cells[index] = view.getUint16(index * 2, true)
    return new BlockGrid(width, height, cells, bytes.slice(length))
  }

  static filled(width: number, height: number, block: Block) {
    return new BlockGrid(width, height, new Uint16Array(width * height).fill(packBlock(block)))
  }

  encode() {
    const bytes = new Uint8Array(this.cells.length * 2 + this.trailing.byteLength)
    const view = new DataView(bytes.buffer)
    this.cells.forEach((cell, index) => view.setUint16(index * 2, cell, true))
    bytes.set(this.trailing, this.cells.length * 2)
    return bytes
  }

  contains(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.width && y < this.height
  }

  at(x: number, y: number) {
    return unpackBlock(this.cells[y * this.width + x]!)
  }

  withBlocks(changes: Iterable<{ x: number; y: number } & Partial<Block>>) {
    const cells = this.cells.slice()
    for (const { x, y, ...change } of changes) {
      if (!this.contains(x, y)) continue
      const index = y * this.width + x
      cells[index] = packBlock({ ...unpackBlock(cells[index]!), ...change })
    }
    return new BlockGrid(this.width, this.height, cells, this.trailing)
  }

  resized(width: number, height: number, offsetX: number, offsetY: number, fill: Block) {
    const next = BlockGrid.filled(width, height, fill)
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const sourceX = x - offsetX
        const sourceY = y - offsetY
        if (this.contains(sourceX, sourceY)) next.cells[y * width + x] = this.cells[sourceY * this.width + sourceX]!
      }
    }
    return next
  }
}

export { type Block, BlockGrid, BlockSizeError, packBlock, unpackBlock }
