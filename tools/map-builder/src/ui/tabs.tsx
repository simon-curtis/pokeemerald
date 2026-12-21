import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/react/tabs'
import type { ReactNode } from 'react'

interface Sheet<Value extends string> {
  readonly value: Value
  readonly label: string
  readonly content: ReactNode
}

function Sheets<Value extends string>({
  label,
  value,
  sheets,
  onValueChange,
}: {
  label: string
  value: Value
  sheets: readonly Sheet<Value>[]
  onValueChange: (value: Value) => void
}) {
  return (
    <Tabs value={value} onValueChange={(next) => next !== null && onValueChange(next as Value)} className="flex min-h-0 flex-1 flex-col">
      <TabsList aria-label={label} className="flex h-9 shrink-0 items-center gap-1 border-b border-edge px-2">
        {sheets.map((sheet) => (
          <TabsTab
            key={sheet.value}
            value={sheet.value}
            className="h-6 cursor-default rounded-md px-2 text-xs text-muted outline-none select-none hover:bg-raised data-selected:bg-raised data-selected:text-ink"
          >
            {sheet.label}
          </TabsTab>
        ))}
      </TabsList>
      {sheets.map((sheet) => (
        <TabsPanel key={sheet.value} value={sheet.value} className="flex min-h-0 flex-1 flex-col outline-none">
          {sheet.content}
        </TabsPanel>
      ))}
    </Tabs>
  )
}

export { Sheets, type Sheet }
