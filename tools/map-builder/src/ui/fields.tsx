import { useAsyncOptions } from '@ui-sdk/react/async-options'
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from '@ui-sdk/react/combobox'
import { Field, FieldLabel } from '@ui-sdk/react/field'
import { Input } from '@ui-sdk/react/input'
import { NumberInput, NumberInputControl } from '@ui-sdk/react/number-input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui-sdk/react/select'
import { Switch, SwitchThumb } from '@ui-sdk/react/switch'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { field, menuItem, popup } from './styles'

interface Labeled {
  readonly label: string
}

function Row({ label, children }: Labeled & { children: ReactNode }) {
  return (
    <Field className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-2">
      <FieldLabel className="truncate text-xs text-muted">{label}</FieldLabel>
      {children}
    </Field>
  )
}

function TextField({
  label,
  value,
  placeholder,
  live,
  onCommit,
}: Labeled & { value: string; placeholder?: string; live?: boolean; onCommit: (value: string) => void }) {
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])
  const commit = () => draft !== value && onCommit(draft)
  return (
    <Row label={label}>
      <Input
        value={draft}
        placeholder={placeholder}
        onValueChange={(next) => {
          setDraft(next)
          if (live) onCommit(next)
        }}
        onBlur={commit}
        onKeyDown={(event) => event.key === 'Enter' && commit()}
        className={field}
      />
    </Row>
  )
}

function NumberField({ label, value, min, max, onCommit }: Labeled & { value: number; min?: number; max?: number; onCommit: (value: number) => void }) {
  return (
    <Row label={label}>
      <NumberInput value={value} min={min} max={max} step={1} onValueCommit={(next) => next !== null && next !== value && onCommit(next)}>
        <NumberInputControl className={field} />
      </NumberInput>
    </Row>
  )
}

function SwitchField({ label, checked, onCommit }: Labeled & { checked: boolean; onCommit: (checked: boolean) => void }) {
  return (
    <Row label={label}>
      <Switch
        checked={checked}
        onCheckedChange={(next) => onCommit(next)}
        className="flex cursor-pointer h-5 w-9 items-center rounded-full bg-edge px-0.5 outline-none data-checked:bg-accent"
      >
        <SwitchThumb className="size-4 rounded-full bg-panel shadow transition-transform data-checked:translate-x-4" />
      </Switch>
    </Row>
  )
}

function ChoiceField<Value extends string>({
  label,
  value,
  choices,
  onCommit,
}: Labeled & { value: Value; choices: readonly { value: Value; label: string }[]; onCommit: (value: Value) => void }) {
  return (
    <Row label={label}>
      <Select items={[...choices]} value={value} onValueChange={(next) => next !== null && next !== value && onCommit(next as Value)}>
        <SelectTrigger className={`${field} flex cursor-pointer items-center justify-between text-left`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent sideOffset={4} className={`${popup} max-h-72 min-w-(--anchor-width) overflow-y-auto`}>
          {choices.map((choice) => (
            <SelectItem key={choice.value} value={choice.value} label={choice.label} className={menuItem}>
              {choice.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Row>
  )
}

function SearchField({
  label,
  value,
  search,
  onCommit,
}: Labeled & { value: string; search: (query: string) => Promise<string[]>; onCommit: (value: string) => void }) {
  const options = useAsyncOptions<string>((query) => search(query), { debounce: 120, immediate: true })
  const dismissed = useRef(false)
  const [revision, setRevision] = useState(0)
  return (
    <Row label={label}>
      <Combobox
        key={revision}
        items={options.items}
        filter={false}
        status={options.status}
        value={value}
        allowCustomValue
        onQueryChange={options.setQuery}
        onOpenChange={(open, details) => void (dismissed.current = !open && details.reason === 'escape-key')}
        onValueChange={(next, details) => {
          if (details.reason === 'input-change' && dismissed.current) return setRevision((current) => current + 1)
          if (typeof next === 'string' && next !== '' && next !== value) onCommit(next)
        }}
      >
        <ComboboxInput className={`${field} font-mono text-[11px]`} />
        <ComboboxContent sideOffset={4} className={`${popup} max-h-72 min-w-(--anchor-width) overflow-y-auto`}>
          <ComboboxEmpty className="px-2 py-1 text-xs text-muted">No match. Enter keeps what you typed.</ComboboxEmpty>
          <ComboboxList>
            {(state) =>
              (state.items as string[]).map((item) => (
                <ComboboxItem key={item} value={item} className={`${menuItem} font-mono text-[11px]`}>
                  {item}
                </ComboboxItem>
              ))
            }
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </Row>
  )
}

export { ChoiceField, NumberField, Row, SearchField, SwitchField, TextField }
