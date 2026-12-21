import type { ProjectFiles } from './files'
import { readJson, writeJson } from './json'

const LAYOUTS_PATH = 'data/layouts/layouts.json'

type Layout = {
  id: string
  name: string
  width: number
  height: number
  primary_tileset: string
  secondary_tileset: string
  border_filepath: string
  blockdata_filepath: string
}

type LayoutsDocument = { layouts_table_label: string; layouts: Layout[] }

class UnknownLayoutError extends Error {
  constructor(id: string) {
    super(`No layout has id ${id}`)
  }
}

class LayoutTable {
  private constructor(
    private readonly files: ProjectFiles,
    private readonly document: LayoutsDocument,
  ) {}

  static async load(files: ProjectFiles) {
    return new LayoutTable(files, await readJson<LayoutsDocument>(files, LAYOUTS_PATH))
  }

  get all(): readonly Layout[] {
    return this.document.layouts
  }

  find(id: string) {
    return this.document.layouts.find((layout) => layout.id === id)
  }

  require(id: string) {
    const layout = this.find(id)
    if (!layout) throw new UnknownLayoutError(id)
    return layout
  }

  with(layout: Layout) {
    const exists = this.document.layouts.some((other) => other.id === layout.id)
    const layouts = exists ? this.document.layouts.map((other) => (other.id === layout.id ? layout : other)) : [...this.document.layouts, layout]
    return new LayoutTable(this.files, { ...this.document, layouts })
  }

  without(id: string) {
    return new LayoutTable(this.files, { ...this.document, layouts: this.document.layouts.filter((layout) => layout.id !== id) })
  }

  save() {
    return writeJson(this.files, LAYOUTS_PATH, this.document)
  }
}

export { type Layout, LayoutTable, UnknownLayoutError }
