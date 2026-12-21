import type { ProjectFiles } from '../files'
import { ScriptDocument } from './document'

const sharedDirectories = ['data/scripts', 'data/text']
const mapsDirectory = 'data/maps'

class UnknownScriptFileError extends Error {
  constructor(path: string) {
    super(`No script file at ${path}`)
  }
}

function mapScriptsPath(map: string) {
  return `${mapsDirectory}/${map}/scripts.inc`
}

async function mapScriptPaths(files: ProjectFiles) {
  const candidates = (await files.list(mapsDirectory)).map(mapScriptsPath)
  const present = await Promise.all(candidates.map((path) => files.exists(path)))
  return candidates.filter((_, index) => present[index])
}

async function sharedScriptPaths(files: ProjectFiles, directory: string) {
  const names = await files.list(directory)
  return names.filter((name) => name.endsWith('.inc')).map((name) => `${directory}/${name}`)
}

class ScriptLibrary {
  private readonly documents = new Map<string, ScriptDocument>()
  private readonly owners = new Map<string, string>()

  static async load(files: ProjectFiles) {
    const library = new ScriptLibrary()
    const shared = await Promise.all(sharedDirectories.map((directory) => sharedScriptPaths(files, directory)))
    const paths = [...(await mapScriptPaths(files)), ...shared.flat()]
    const texts = await Promise.all(paths.map((path) => files.readText(path)))
    paths.forEach((path, index) => library.replace(path, ScriptDocument.parse(texts[index])))
    return library
  }

  get paths() {
    return [...this.documents.keys()]
  }

  has(path: string) {
    return this.documents.has(path)
  }

  document(path: string) {
    const document = this.documents.get(path)
    if (!document) throw new UnknownScriptFileError(path)
    return document
  }

  owner = (label: string) => this.owners.get(label)

  replace(path: string, document: ScriptDocument) {
    for (const label of this.documents.get(path)?.labels ?? []) this.owners.delete(label)
    for (const label of document.labels) this.owners.set(label, path)
    this.documents.set(path, document)
  }

  forget(path: string) {
    for (const label of this.documents.get(path)?.labels ?? []) this.owners.delete(label)
    this.documents.delete(path)
  }

  async reload(files: ProjectFiles, path: string) {
    if (await files.exists(path)) this.replace(path, ScriptDocument.parse(await files.readText(path)))
    else this.forget(path)
  }

  async save(files: ProjectFiles, path: string, document: ScriptDocument) {
    await files.writeText(path, document.print())
    this.replace(path, document)
  }
}

export { mapScriptsPath, ScriptLibrary, UnknownScriptFileError }
