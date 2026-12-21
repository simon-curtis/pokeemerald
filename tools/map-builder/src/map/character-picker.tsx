import { useState } from 'react'
import { spriteUrl, type SpriteSize } from '../app/graphics'
import { field } from '../ui/styles'

const prefix = 'OBJ_EVENT_GFX_'
const cell = 40

function shortName(graphics: string) {
  return graphics.replace(prefix, '').replaceAll('_', ' ').toLowerCase()
}

function Portrait({ graphics, size }: { graphics: string; size: SpriteSize }) {
  const scale = Math.min(2, (cell - 4) / Math.max(size.width, size.height))
  return (
    <span
      aria-hidden="true"
      className="pixelated block shrink-0"
      style={{ width: size.width, height: size.height, backgroundImage: `url(${spriteUrl(graphics)})`, transform: `scale(${scale})` }}
    />
  )
}

function CharacterPicker({ value, sprites, onCommit }: { value: string; sprites: Readonly<Record<string, SpriteSize>>; onCommit: (graphics: string) => void }) {
  const [query, setQuery] = useState('')
  const wanted = query.trim().toLowerCase()
  const shown = Object.keys(sprites).filter((graphics) => shortName(graphics).includes(wanted))
  return (
    <section aria-label="Character" className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-md border border-edge bg-surface">
          {sprites[value] && <Portrait graphics={value} size={sprites[value]} />}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate capitalize text-ink">{shortName(value)}</span>
          <span className="truncate font-mono text-[10px] text-muted">{value}</span>
        </span>
      </div>
      <input
        value={query}
        placeholder={`Filter ${Object.keys(sprites).length} characters`}
        aria-label="Filter characters"
        onChange={(event) => setQuery(event.target.value)}
        className={field}
      />
      <div
        role="listbox"
        aria-label="Characters"
        className="sunken grid max-h-56 grid-cols-[repeat(auto-fill,minmax(40px,1fr))] gap-0.5 overflow-y-auto rounded-md border border-edge bg-surface p-1"
      >
        {shown.map((graphics) => (
          <button
            key={graphics}
            type="button"
            role="option"
            aria-selected={graphics === value}
            aria-label={shortName(graphics)}
            title={shortName(graphics)}
            onClick={() => graphics !== value && onCommit(graphics)}
            className="grid size-10 cursor-pointer place-items-center overflow-hidden rounded outline-none hover:bg-ink/10 focus-visible:ring-2 focus-visible:ring-accent aria-selected:bg-accent/25 aria-selected:ring-1 aria-selected:ring-accent"
          >
            <Portrait graphics={graphics} size={sprites[graphics]} />
          </button>
        ))}
        {shown.length === 0 && <p className="col-span-full px-1 py-2 text-xs text-muted">No character matches.</p>}
      </div>
    </section>
  )
}

export { CharacterPicker }
