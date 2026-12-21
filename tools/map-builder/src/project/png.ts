import { crc32, deflateSync, inflateSync } from 'node:zlib'

interface IndexedImage {
  readonly width: number
  readonly height: number
  readonly pixels: Uint8Array
  readonly palette: Uint8Array
}

class UnsupportedPngError extends Error {
  constructor(reason: string) {
    super(`Unsupported PNG: ${reason}`)
  }
}

const signature = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)
const indexedColor = 3
const truecolorAlpha = 6

function paeth(left: number, above: number, aboveLeft: number) {
  const estimate = left + above - aboveLeft
  const [toLeft, toAbove, toAboveLeft] = [Math.abs(estimate - left), Math.abs(estimate - above), Math.abs(estimate - aboveLeft)]
  if (toLeft <= toAbove && toLeft <= toAboveLeft) return left
  return toAbove <= toAboveLeft ? above : aboveLeft
}

function unfilter(data: Uint8Array, stride: number, height: number) {
  const rows = new Uint8Array(stride * height)
  for (let y = 0; y < height; y++) {
    const filter = data[y * (stride + 1)]
    const source = y * (stride + 1) + 1
    const target = y * stride
    for (let x = 0; x < stride; x++) {
      const left = x > 0 ? rows[target + x - 1] : 0
      const above = y > 0 ? rows[target - stride + x] : 0
      const aboveLeft = x > 0 && y > 0 ? rows[target - stride + x - 1] : 0
      const predicted = [0, left, above, (left + above) >> 1, paeth(left, above, aboveLeft)][filter]
      if (predicted === undefined) throw new UnsupportedPngError(`filter ${filter}`)
      rows[target + x] = data[source + x] + predicted
    }
  }
  return rows
}

function unpack(rows: Uint8Array, stride: number, width: number, height: number, depth: number) {
  const pixels = new Uint8Array(width * height)
  const mask = (1 << depth) - 1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const bit = x * depth
      const shift = 8 - depth - (bit & 7)
      pixels[y * width + x] = (rows[y * stride + (bit >> 3)] >> shift) & mask
    }
  }
  return pixels
}

function chunks(bytes: Uint8Array) {
  if (signature.some((byte, index) => bytes[index] !== byte)) throw new UnsupportedPngError('missing signature')
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const found: { type: string; data: Uint8Array }[] = []
  for (let offset = signature.length; offset + 12 <= bytes.length;) {
    const length = view.getUint32(offset)
    const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8))
    found.push({ type, data: bytes.subarray(offset + 8, offset + 8 + length) })
    offset += 12 + length
  }
  return found
}

function decodeIndexedPng(bytes: Uint8Array): IndexedImage {
  const all = chunks(bytes)
  const header = all.find((chunk) => chunk.type === 'IHDR')?.data
  const palette = all.find((chunk) => chunk.type === 'PLTE')?.data
  if (!header || !palette) throw new UnsupportedPngError('no header or palette')
  const view = new DataView(header.buffer, header.byteOffset, header.byteLength)
  const [width, height, depth, colorType, interlace] = [view.getUint32(0), view.getUint32(4), header[8], header[9], header[12]]
  if (colorType !== indexedColor || interlace !== 0) throw new UnsupportedPngError(`color type ${colorType}, interlace ${interlace}`)
  const stride = Math.ceil((width * depth) / 8)
  const data = inflateSync(Buffer.concat(all.filter((chunk) => chunk.type === 'IDAT').map((chunk) => chunk.data)))
  return { width, height, pixels: unpack(unfilter(data, stride, height), stride, width, height, depth), palette }
}

function chunk(type: string, data: Uint8Array) {
  const body = new Uint8Array(4 + data.length)
  body.set(new TextEncoder().encode(type))
  body.set(data, 4)
  const framed = new Uint8Array(12 + data.length)
  const view = new DataView(framed.buffer)
  view.setUint32(0, data.length)
  framed.set(body, 4)
  view.setUint32(8 + data.length, crc32(body))
  return framed
}

function encodeRgbaPng(width: number, height: number, rgba: Uint8Array) {
  const header = new Uint8Array(13)
  const view = new DataView(header.buffer)
  view.setUint32(0, width)
  view.setUint32(4, height)
  header.set([8, truecolorAlpha, 0, 0, 0], 8)
  const stride = width * 4
  const raw = new Uint8Array((stride + 1) * height)
  for (let y = 0; y < height; y++) raw.set(rgba.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1)
  const parts = [signature, chunk('IHDR', header), chunk('IDAT', deflateSync(raw)), chunk('IEND', new Uint8Array())]
  return new Uint8Array(Buffer.concat(parts))
}

function cutout(bytes: Uint8Array, rows?: number, columns?: number) {
  const image = decodeIndexedPng(bytes)
  const height = Math.min(rows ?? image.height, image.height)
  const width = Math.min(columns ?? image.width, image.width)
  const rgba = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const color = image.pixels[y * image.width + x]
      if (color === 0) continue
      rgba.set(image.palette.subarray(color * 3, color * 3 + 3), (y * width + x) * 4)
      rgba[(y * width + x) * 4 + 3] = 255
    }
  return encodeRgbaPng(width, height, rgba)
}

export { cutout, decodeIndexedPng, encodeRgbaPng, UnsupportedPngError, type IndexedImage }
