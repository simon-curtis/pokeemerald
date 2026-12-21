import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@ui-sdk/react/menu'
import type { ReactNode } from 'react'
import { IconChevronDown } from '@tabler/icons-react'
import { button, menuItem, popup } from './styles'

interface Action {
  readonly value: string
  readonly label: string
  readonly shortcut?: string
  readonly destructive?: boolean
  readonly disabled?: boolean
  readonly separated?: boolean
  readonly run: () => void
}

function ActionItems({ actions }: { actions: readonly Action[] }) {
  return actions.map((action) => (
    <div key={action.value} role="none">
      {action.separated && <MenuSeparator className="my-1 h-px bg-edge" />}
      <MenuItem
        value={action.value}
        shortcut={action.shortcut}
        destructive={action.destructive}
        disabled={action.disabled}
        className={`${menuItem} data-destructive:text-danger`}
      >
        {action.label}
      </MenuItem>
    </div>
  ))
}

function run(actions: readonly Action[], value: string) {
  actions.find((action) => action.value === value)?.run()
}

function ActionMenu({ label, icon, actions }: { label: string; icon?: ReactNode; actions: readonly Action[] }) {
  return (
    <Menu onAction={(value) => run(actions, value)}>
      <MenuTrigger className={`${button} pr-1.5 data-open:brightness-95`}>
        {icon}
        {label}
        <IconChevronDown size={12} className="text-muted" />
      </MenuTrigger>
      <MenuContent sideOffset={4} align="start" className={`${popup} min-w-48`}>
        <ActionItems actions={actions} />
      </MenuContent>
    </Menu>
  )
}

export { ActionItems, ActionMenu, run, type Action }
