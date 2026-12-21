import type { ProjectFiles } from './files'

class MalformedJsonError extends Error {
  constructor(path: string, cause: unknown) {
    super(`${path} is not valid JSON`, { cause })
  }
}

async function readJson<T>(files: ProjectFiles, path: string): Promise<T> {
  const text = await files.readText(path)
  try {
    return JSON.parse(text) as T
  } catch (cause) {
    throw new MalformedJsonError(path, cause)
  }
}

function writeJson(files: ProjectFiles, path: string, value: unknown) {
  return files.writeText(path, `${JSON.stringify(value, null, 2)}\n`)
}

export { MalformedJsonError, readJson, writeJson }
