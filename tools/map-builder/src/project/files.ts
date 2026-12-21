import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve, sep } from 'node:path'

interface ProjectFiles {
  readText(path: string): Promise<string>
  readBytes(path: string): Promise<Uint8Array>
  writeText(path: string, text: string): Promise<void>
  writeBytes(path: string, bytes: Uint8Array): Promise<void>
  exists(path: string): Promise<boolean>
  list(directory: string): Promise<string[]>
  walk(directory: string): Promise<string[]>
  remove(path: string): Promise<void>
}

class OutsideProjectError extends Error {
  constructor(path: string) {
    super(`Path leaves the project: ${path}`)
  }
}

class DiskFiles implements ProjectFiles {
  readonly root: string

  constructor(root: string) {
    this.root = resolve(root)
  }

  readText(path: string) {
    return readFile(this.locate(path), 'utf8')
  }

  async readBytes(path: string) {
    return new Uint8Array(await readFile(this.locate(path)))
  }

  writeText(path: string, text: string) {
    return this.replace(path, text)
  }

  writeBytes(path: string, bytes: Uint8Array) {
    return this.replace(path, bytes)
  }

  async exists(path: string) {
    return stat(this.locate(path)).then(
      () => true,
      () => false,
    )
  }

  async list(directory: string) {
    return (await readdir(this.locate(directory))).sort()
  }

  async walk(directory: string) {
    const entries = await readdir(this.locate(directory), { recursive: true, withFileTypes: true })
    return entries
      .filter((entry) => entry.isFile())
      .map((entry) => relative(this.root, join(entry.parentPath, entry.name)).split(sep).join('/'))
      .sort()
  }

  remove(path: string) {
    return rm(this.locate(path), { recursive: true, force: true })
  }

  private locate(path: string) {
    const absolute = resolve(this.root, path)
    if (absolute !== this.root && !absolute.startsWith(this.root + sep)) throw new OutsideProjectError(path)
    return absolute
  }

  private async replace(path: string, content: string | Uint8Array) {
    const target = this.locate(path)
    const staging = join(dirname(target), `.${crypto.randomUUID()}.tmp`)
    await mkdir(dirname(target), { recursive: true })
    await writeFile(staging, content)
    await rename(staging, target)
  }
}

export { DiskFiles, OutsideProjectError, type ProjectFiles }
