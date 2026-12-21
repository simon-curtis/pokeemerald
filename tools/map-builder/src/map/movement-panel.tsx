import { ChoiceField } from '../ui/fields'
import { brushWith, collisionChoices, custom, elevationChoices, swatchColor, swatches, type MovementBrush } from './movement'

const row = 'flex w-full cursor-pointer items-center gap-3 rounded-md border px-2 py-1.5 text-left outline-none hover:bg-ink/5'
const chip = 'size-5 shrink-0 rounded border border-edge'

function MovementPanel({ brush, onChange }: { brush: MovementBrush; onChange: (brush: MovementBrush) => void }) {
  const chosen = (value: string) => (brush.swatch === value ? 'border-accent bg-ink/5' : 'border-transparent')
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-2">
      <p className="px-2 pb-1 text-xs text-muted">Tiles bring their usual movement with them. Paint here where a tile should behave differently.</p>
      <div role="radiogroup" aria-label="Movement" className="flex flex-col gap-1">
        {swatches.map((swatch) => (
          <button
            key={swatch.value}
            type="button"
            role="radio"
            aria-checked={brush.swatch === swatch.value}
            className={`${row} ${chosen(swatch.value)}`}
            onClick={() => onChange(brushWith(swatch))}
          >
            <span className={chip} style={{ background: swatchColor(swatch.collision, swatch.elevation ?? 3) }} />
            <span className="flex min-w-0 flex-col">
              <span className="text-ink">{swatch.label}</span>
              <span className="text-xs text-muted">{swatch.hint}</span>
            </span>
          </button>
        ))}
        <button
          type="button"
          role="radio"
          aria-checked={brush.swatch === custom}
          className={`${row} ${chosen(custom)}`}
          onClick={() => onChange({ ...brush, swatch: custom })}
        >
          <span className={chip} style={{ background: swatchColor(brush.collision, brush.elevation) }} />
          <span className="flex min-w-0 flex-col">
            <span className="text-ink">Other</span>
            <span className="text-xs text-muted">Any collision with any of the sixteen levels</span>
          </span>
        </button>
      </div>
      {brush.swatch === custom && (
        <div className="flex flex-col gap-2 px-2 pt-2">
          <ChoiceField
            label="Collision"
            value={String(brush.collision)}
            choices={collisionChoices}
            onCommit={(next) => onChange({ ...brush, collision: Number(next) })}
          />
          <ChoiceField
            label="Elevation"
            value={String(brush.elevation)}
            choices={elevationChoices}
            onCommit={(next) => onChange({ ...brush, elevation: Number(next) })}
          />
        </div>
      )}
    </div>
  )
}

export { MovementPanel }
