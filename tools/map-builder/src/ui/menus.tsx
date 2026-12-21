import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@ui-sdk/react/menu'
import type { ReactNode } from 'react'
import { control, menuItem, popup } from './styles'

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
      <MenuTrigger className={`${control} px-2 data-open:bg-raised`}>
        {icon}
        {label}
      </MenuTrigger>
      <MenuContent sideOffset={4} align="start" className={`${popup} min-w-48`}>
        <ActionItems actions={actions} />
      </MenuContent>
    </Menu>
  )
}

export { ActionItems, ActionMenu, run, type Action }
