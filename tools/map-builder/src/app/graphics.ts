import { call, loadImage } from './api'

interface Atlas {
  readonly image: ImageBitmap
  readonly url: string
  readonly metatileCounts: readonly [number, number]
  readonly behaviors: readonly number[]
  readonly overhead: ReadonlySet<number>
  readonly movement: readonly number[]
  readonly neighbors: { readonly right: readonly number[]; readonly below: readonly number[] }
}

interface SpriteSize {
  readonly width: number
  readonly height: number
}

const atlases = new Map<string, Promise<Atlas>>()
let spriteTable: Promise<Readonly<Record<string, SpriteSize>>> | undefined

function atlasFor(primary: string, secondary: string) {
  const key = `${primary}|${secondary}`
  const cached = atlases.get(key)
  if (cached) return cached
  const loading = call('get_atlas', { primary, secondary }).then(async (description) => {
    const url = `/api/atlas.png?primary=${primary}&secondary=${secondary}&v=${description.version}`
    return {
      image: await loadImage(url),
      url,
      metatileCounts: description.metatileCounts,
      behaviors: description.behaviors,
      overhead: new Set(description.overhead),
      movement: description.movement,
      neighbors: description.neighbors,
    }
  })
  atlases.set(key, loading)
  loading.catch(() => atlases.delete(key))
  return loading
}

function forgetAtlases() {
  atlases.clear()
}

function sprites() {
  return (spriteTable ??= call('list_sprites', {}))
}

function spriteUrl(graphics: string) {
  return `/api/sprite.png?graphics=${graphics}`
}

export { atlasFor, forgetAtlases, sprites, spriteUrl, type Atlas, type SpriteSize }
