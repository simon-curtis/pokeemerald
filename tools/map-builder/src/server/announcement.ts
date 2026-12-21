import { join, resolve } from 'node:path'

interface Announcement {
  readonly api: string
  readonly ui: string
  readonly token: string
  readonly root: string
}

const packageDirectory = resolve(import.meta.dir, '../..')
const announcementPath = join(packageDirectory, '.map-builder/server.json')

export { announcementPath, packageDirectory, type Announcement }
