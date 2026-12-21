import type { CellChange } from './cells'

type Step<Events, Properties> =
  | { readonly kind: 'cells'; readonly changes: readonly CellChange[] }
  | { readonly kind: 'events'; readonly before: Events; readonly after: Events }
  | { readonly kind: 'properties'; readonly before: Properties; readonly after: Properties }
  | { readonly kind: 'together'; readonly steps: readonly Step<Events, Properties>[] }

class MapHistory<Events, Properties> {
  private done: Step<Events, Properties>[] = []
  private undone: Step<Events, Properties>[] = []

  get canUndo() {
    return this.done.length > 0
  }

  get canRedo() {
    return this.undone.length > 0
  }

  record(step: Step<Events, Properties>) {
    this.done.push(step)
    this.undone = []
  }

  undo() {
    const step = this.done.pop()
    if (step) this.undone.push(step)
    return step
  }

  redo() {
    const step = this.undone.pop()
    if (step) this.done.push(step)
    return step
  }

  reset() {
    this.done = []
    this.undone = []
  }
}

function stillHolding(cells: Uint16Array, changes: readonly CellChange[], held: 'after' | 'before') {
  return changes.filter((change) => cells[change.index] === change[held])
}

export { MapHistory, stillHolding, type Step }
