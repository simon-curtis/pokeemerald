import { Toggle, ToggleGroup } from '@ui-sdk/react/toggle'
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@ui-sdk/react/toolbar'
import { Tooltip, TooltipContent, TooltipTrigger } from '@ui-sdk/react/tooltip'
import type { ReactElement, ReactNode } from 'react'
import { button, cluster, control, keycap, popup, primaryButton, segment, segments } from './styles'

const tones = { plain: control, raised: button, primary: primaryButton }

interface Choice<Value extends string> {
  readonly value: Value
  readonly label: string
  readonly icon: ReactNode
  readonly shortcut?: string
}

function Hint({ label, shortcut, children }: { label: string; shortcut?: string; children: ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent sideOffset={6} className={`${popup} flex items-center gap-2 px-2 py-1 text-xs`}>
        {label}
        {shortcut && <kbd className={keycap}>{shortcut.toUpperCase()}</kbd>}
      </TooltipContent>
    </Tooltip>
  )
}

function Bar({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Toolbar aria-label={label} className="flex h-10 shrink-0 items-center gap-1 bar-face grain relative border-b border-edge bg-panel px-2">
      {children}
    </Toolbar>
  )
}

function BarSeparator() {
  return <ToolbarSeparator className="mx-1.5 h-5 w-px bg-edge" />
}

function BarGroup({ children }: { children: ReactNode }) {
  return <div className={cluster}>{children}</div>
}

function BarButton({
  label,
  shortcut,
  icon,
  text,
  tone = 'plain',
  disabled,
  onPress,
}: {
  label: string
  shortcut?: string
  icon?: ReactNode
  text?: string
  tone?: keyof typeof tones
  disabled?: boolean
  onPress: () => void
}) {
  return (
    <Hint label={label} shortcut={shortcut}>
      <ToolbarButton aria-label={label} disabled={disabled} onClick={onPress} className={tones[tone]}>
        {icon}
        {text}
      </ToolbarButton>
    </Hint>
  )
}

function BarChoice<Value extends string>({
  label,
  value,
  choices,
  onValueChange,
}: {
  label: string
  value: Value
  choices: readonly Choice<Value>[]
  onValueChange: (value: Value) => void
}) {
  return (
    <ToggleGroup aria-label={label} value={[value]} deselectable={false} onValueChange={([next]) => next && onValueChange(next as Value)} className={segments}>
      {choices.map((choice) => (
        <Hint key={choice.value} label={choice.label} shortcut={choice.shortcut}>
          <Toggle value={choice.value} aria-label={choice.label} className={segment}>
            {choice.icon}
          </Toggle>
        </Hint>
      ))}
    </ToggleGroup>
  )
}

function BarSwitches<Value extends string>({
  label,
  value,
  choices,
  onValueChange,
}: {
  label: string
  value: readonly Value[]
  choices: readonly Choice<Value>[]
  onValueChange: (value: Value[]) => void
}) {
  return (
    <ToggleGroup aria-label={label} multiple value={[...value]} onValueChange={(next) => onValueChange(next as Value[])} className={segments}>
      {choices.map((choice) => (
        <Hint key={choice.value} label={choice.label} shortcut={choice.shortcut}>
          <Toggle value={choice.value} aria-label={choice.label} className={segment}>
            {choice.icon}
          </Toggle>
        </Hint>
      ))}
    </ToggleGroup>
  )
}

export { Bar, BarButton, BarChoice, BarGroup, BarSeparator, BarSwitches, Hint, type Choice }
