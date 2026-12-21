import type { ProjectFiles } from './files'
import { cutout } from './png'

const itemTable = 'src/data/item_icon_table.h'
const itemGraphics = 'src/data/graphics/items.h'
const entryPattern = /\[(ITEM_\w+)\]\s*=\s*\{\s*(\w+)/g
const picturePattern = /(\w+)\[\]\s*=\s*INC\w+\("([^"]+?)\.(?:png|4bpp)[^"]*"/g
const species = /^SPECIES_([A-Z0-9_]+)$/
const lettered = /^unown(?:_(\w+))?$/
const frame = 32

class IconTable {
  private constructor(private readonly items: ReadonlyMap<string, string>) {}

  static async load(files: ProjectFiles) {
    if (!(await files.exists(itemTable)) || !(await files.exists(itemGraphics))) return new IconTable(new Map())
    const [table, graphics] = await Promise.all([files.readText(itemTable), files.readText(itemGraphics)])
    const pictures = new Map([...graphics.matchAll(picturePattern)].map((match) => [match[1], `${match[2]}.png`]))
    return new IconTable(
      new Map([...table.matchAll(entryPattern)].flatMap(([, item, picture]) => (pictures.has(picture) ? [[item, pictures.get(picture)!]] : []))),
    )
  }

  path(constant: string) {
    const name = species.exec(constant)?.[1].toLowerCase()
    if (name === undefined) return this.items.get(constant)
    const letter = lettered.exec(name)
    return `graphics/pokemon/${letter ? `unown/${letter[1] ?? 'a'}` : name}/icon.png`
  }

  async png(files: ProjectFiles, constant: string) {
    const path = this.path(constant)
    return path !== undefined && (await files.exists(path)) ? cutout(await files.readBytes(path), frame) : undefined
  }
}

export { IconTable }
