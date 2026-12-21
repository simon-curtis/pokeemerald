import { useSyncExternalStore } from 'react'

interface Persisted<Value> {
  get(): Value
  set(patch: Partial<Value>): void
  subscribe(listener: () => void): () => void
}

function persisted<Value extends object>(key: string, initial: Value): Persisted<Value> {
  const listeners = new Set<() => void>()
  let value: Value = { ...initial, ...stored(key) }
  return {
    get: () => value,
    set: (patch) => {
      value = { ...value, ...patch }
      localStorage.setItem(key, JSON.stringify(value))
      listeners.forEach((listener) => listener())
    },
    subscribe: (listener) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
  }
}

function stored(key: string): object {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '{}')
  } catch {
    return {}
  }
}

function usePersisted<Value>(store: Persisted<Value>) {
  return useSyncExternalStore(store.subscribe, store.get)
}

type Theme = 'dark' | 'light'

const appearance = persisted('map-builder.appearance', { theme: 'dark' as Theme })
const testing = persisted('map-builder.testing', { skipIntro: true })

function applyTheme() {
  document.documentElement.dataset.theme = appearance.get().theme
}

appearance.subscribe(applyTheme)
applyTheme()

export { appearance, persisted, testing, usePersisted, type Persisted, type Theme }
