import type { ProjectFiles } from './files'
import { decodeIndexedPng, encodeRgbaPng } from './png'

interface Sprite {
  readonly path: string
  readonly width: number
  readonly height: number
}

class UnknownSpriteError extends Error {
  constructor(graphics: string) {
    super(`No sprite for ${graphics}`)
  }
}

const directory = 'src/data/object_events'
const pointerPattern = /\[(OBJ_EVENT_GFX_\w+)\]\s*=\s*&gObjectEventGraphicsInfo_(\w+)/g
const infoPattern = /gObjectEventGraphicsInfo_(\w+)\s*=\s*\{[^}]*?\.width\s*=\s*(\d+)[^}]*?\.height\s*=\s*(\d+)[^}]*?\.images\s*=\s*(\w+)/gs
const tablePattern = /(\w+)\[\]\s*=\s*\{\s*(?:overworld_frame|obj_frame_tiles)\((\w+)/g
const picturePattern = /(\w+)\[\]\s*=\s*INC\w+\("([^"]+?)(?:\.4bpp)?"/g

class SpriteTable {
  private constructor(private readonly byGraphics: ReadonlyMap<string, Sprite>) {}

  static async load(files: ProjectFiles) {
    const [pointers, infos, tables, pictures] = await Promise.all(
      ['object_event_graphics_info_pointers.h', 'object_event_graphics_info.h', 'object_event_pic_tables.h', 'object_event_graphics.h'].map((name) =>
        files.readText(`${directory}/${name}`),
      ),
    )
    const info = new Map([...infos.matchAll(infoPattern)].map((match) => [match[1], match]))
    const firstPicture = new Map([...tables.matchAll(tablePattern)].map((match) => [match[1], match[2]]))
    const paths = new Map([...pictures.matchAll(picturePattern)].map((match) => [match[1], match[2]]))
    const sprites = [...pointers.matchAll(pointerPattern)].flatMap(([, graphics, name]): [string, Sprite][] => {
      const found = info.get(name)
      const path = found && paths.get(firstPicture.get(found[4]) ?? '')
      return found && path ? [[graphics, { path: path.endsWith('.png') ? path : `${path}.png`, width: Number(found[2]), height: Number(found[3]) }]] : []
    })
    return new SpriteTable(new Map(sprites))
  }

  get all() {
    return Object.fromEntries(this.byGraphics)
  }

  find(graphics: string) {
    return this.byGraphics.get(graphics)
  }

  async sheet(files: ProjectFiles, graphics: string) {
    const sprite = this.find(graphics)
    if (!sprite) throw new UnknownSpriteError(graphics)
    const image = decodeIndexedPng(await files.readBytes(sprite.path))
    const rgba = new Uint8Array(image.width * image.height * 4)
    image.pixels.forEach((color, pixel) => {
      if (color === 0) return
      rgba.set(image.palette.subarray(color * 3, color * 3 + 3), pixel * 4)
      rgba[pixel * 4 + 3] = 255
    })
    return encodeRgbaPng(image.width, image.height, rgba)
  }
}

export { SpriteTable, UnknownSpriteError, type Sprite }
