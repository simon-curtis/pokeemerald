import { Resizable, ResizableHandle, ResizablePanel } from '@ui-sdk/react/resizable'
import type { ReactNode } from 'react'

function Panels({ children }: { children: ReactNode }) {
  return <Resizable className="min-h-0 flex-1">{children}</Resizable>
}

function Panel({
  defaultSize,
  minSize,
  label,
  grain = false,
  children,
}: {
  defaultSize?: number
  minSize?: number
  label: string
  grain?: boolean
  children: ReactNode
}) {
  return (
    <ResizablePanel
      defaultSize={defaultSize}
      minSize={minSize}
      aria-label={label}
      className={`flex min-h-0 min-w-0 flex-col bg-panel ${grain ? 'grain relative' : ''}`}
    >
      {children}
    </ResizablePanel>
  )
}

function PanelHandle({ label }: { label: string }) {
  return (
    <ResizableHandle
      aria-label={label}
      className="w-px bg-edge outline-none after:absolute after:inset-y-0 after:-inset-x-1 relative data-dragging:bg-accent hover:bg-accent focus-visible:bg-accent"
    />
  )
}

export { Panel, PanelHandle, Panels }
