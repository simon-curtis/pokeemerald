import { join, resolve } from 'node:path'

interface Announcement {
  readonly api: string
  readonly ui: string
  readonly token: string
  readonly root: string
}

const packageDirectory = resolve(import.meta.dir, '../..')

function announcementPath(root: string) {
  return join(root, 'tools/map-builder/.map-builder/server.json')
}

export { announcementPath, packageDirectory, type Announcement }
