import { useAsyncOptions } from '@ui-sdk/react/async-options'
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from '@ui-sdk/react/combobox'
import { Field, FieldLabel } from '@ui-sdk/react/field'
import { Input } from '@ui-sdk/react/input'
import { NumberInput, NumberInputControl } from '@ui-sdk/react/number-input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui-sdk/react/select'
import { Switch, SwitchThumb } from '@ui-sdk/react/switch'
import { IconSelector } from '@tabler/icons-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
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
  mono,
  onCommit,
}: Labeled & { value: string; placeholder?: string; live?: boolean; mono?: boolean; onCommit: (value: string) => void }) {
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
        className={mono ? `${field} font-mono text-[11px]` : field}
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

interface Choices<Value extends string> {
  readonly label: string
  readonly value: Value
  readonly choices: readonly { value: Value; label: string }[]
  readonly onCommit: (value: Value) => void
}

function ChoiceSelect<Value extends string>({ label, value, choices, onCommit }: Choices<Value>) {
  return (
    <Select items={[...choices]} value={value} onValueChange={(next) => next !== null && next !== value && onCommit(next as Value)}>
      <SelectTrigger aria-label={label} className={`${field} flex cursor-pointer items-center justify-between gap-2 text-left`}>
        <SelectValue className="truncate" />
      </SelectTrigger>
      <SelectContent sideOffset={4} className={`${popup} max-h-72 min-w-(--anchor-width) overflow-y-auto`}>
        {choices.map((choice) => (
          <SelectItem key={choice.value} value={choice.value} label={choice.label} className={menuItem}>
            {choice.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function ChoiceField<Value extends string>(props: Choices<Value>) {
  return (
    <Row label={props.label}>
      <ChoiceSelect {...props} />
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

interface Named {
  readonly value: string
  readonly label: string
}

const typedName = /^(?:[A-Za-z_][A-Za-z0-9]*_\w*|[A-Z][A-Z0-9]*|-?\d+|0x[0-9A-Fa-f]+)$/

function Icon({ src, size }: { src: string | undefined; size: number }) {
  const [missing, setMissing] = useState(false)
  useEffect(() => setMissing(false), [src])
  if (src === undefined || missing) return null
  return (
    <img
      src={src}
      alt=""
      draggable={false}
      onError={() => setMissing(true)}
      className="pointer-events-none shrink-0 object-contain [image-rendering:pixelated]"
      style={{ width: size, height: size }}
    />
  )
}

function NamedField({
  label,
  value,
  search,
  named,
  icon,
  onCommit,
}: Labeled & {
  value: string
  search: (query: string) => Promise<string[]>
  named: (value: string) => string
  icon?: (value: string) => string | undefined
  onCommit: (value: string) => void
}) {
  const options = useAsyncOptions<string>((query) => search(query), { debounce: 120, immediate: true })
  const dismissed = useRef(false)
  const [revision, setRevision] = useState(0)
  const [typed, setTyped] = useState(false)
  const items = useMemo((): Named[] => {
    const found = options.items.map((each) => ({ value: each, label: named(each) }))
    return typed || value === '' || options.items.includes(value) ? found : [{ value, label: named(value) }, ...found]
  }, [options.items, value, named, typed])
  const reset = () => {
    setTyped(false)
    options.setQuery('')
    setRevision((current) => current + 1)
  }
  const pictured = icon?.(value)
  const illustrated = items.some((each) => icon?.(each.value) !== undefined)
  return (
    <Row label={label}>
      <Combobox
        key={revision}
        items={items}
        filter={false}
        status={options.status}
        value={value}
        allowCustomValue
        autoHighlight
        onQueryChange={(query) => {
          setTyped(query !== '' && query !== named(value))
          options.setQuery(query)
        }}
        onOpenChange={(open, details) => void (dismissed.current = !open && details.reason === 'escape-key')}
        onValueChange={(next, details) => {
          if (details.reason === 'input-change' && dismissed.current) return reset()
          if (typeof next !== 'string' || next === '' || next === value) return
          const known = items.find((each) => each.value === next) ?? items.find((each) => each.label.toLowerCase() === next.toLowerCase())
          if (known) return known.value === value ? reset() : onCommit(known.value)
          if (typedName.test(next)) return onCommit(next)
          reset()
        }}
      >
        <div className="relative flex min-w-0 items-center">
          <span className="absolute left-1.5 flex">
            <Icon src={pictured} size={18} />
          </span>
          <ComboboxInput className={pictured === undefined ? `${field} pr-6` : `${field} pr-6 pl-7`} />
          <IconSelector size={13} className="pointer-events-none absolute right-1.5 text-muted" />
        </div>
        <ComboboxContent sideOffset={4} className={`${popup} max-h-72 min-w-(--anchor-width) overflow-y-auto`}>
          <ComboboxEmpty className="px-2 py-1 text-xs text-muted">No match. Enter keeps what you typed.</ComboboxEmpty>
          <ComboboxList>
            {(state) =>
              (state.items as Named[]).map((item) => (
                <ComboboxItem key={item.value} value={item.value} label={item.label} className={`${menuItem} justify-start gap-2! text-xs`}>
                  {illustrated && (
                    <span className="flex size-5 shrink-0 items-center justify-center">
                      <Icon src={icon?.(item.value)} size={20} />
                    </span>
                  )}
                  <span className="truncate">{item.label}</span>
                </ComboboxItem>
              ))
            }
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </Row>
  )
}

export { Icon, NamedField, ChoiceField, ChoiceSelect, NumberField, Row, SearchField, SwitchField, TextField }
