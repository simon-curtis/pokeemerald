import { Command, CommandEmpty, CommandGroup, CommandGroupLabel, CommandInput, CommandItem, CommandList, CommandShortcut } from '@ui-sdk/react/command'
import { Dialog, DialogBackdrop, DialogContent, DialogTitle } from '@ui-sdk/react/dialog'
import { field, menuItem } from './styles'

interface CommandEntry {
  readonly value: string
  readonly label: string
  readonly shortcut?: string
  readonly run: () => void
}

interface CommandSection {
  readonly label: string
  readonly entries: readonly CommandEntry[]
}

function CommandPalette({ open, sections, onOpenChange }: { open: boolean; sections: readonly CommandSection[]; onOpenChange: (open: boolean) => void }) {
  const entries = new Map(sections.flatMap((section) => section.entries.map((entry) => [entry.value, entry])))
  return (
    <Dialog open={open} onOpenChange={(next) => onOpenChange(next)}>
      <DialogBackdrop className="fixed inset-0 bg-black/45" />
      <DialogContent className="fixed inset-x-0 top-[12vh] mx-auto flex max-h-[60vh] w-[34rem] flex-col rounded-xl border border-edge bg-panel p-2 text-ink shadow-2xl shadow-black/40 outline-none">
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <Command
          className="flex min-h-0 flex-col gap-2"
          onAction={(value) => {
            onOpenChange(false)
            entries.get(value)?.run()
          }}
        >
          <CommandInput aria-label="Search commands and maps" placeholder="Search commands and maps" className={`${field} h-8`} />
          <CommandEmpty className="px-2 py-3 text-xs text-muted">Nothing matches.</CommandEmpty>
          <CommandList className="min-h-0 overflow-y-auto">
            {sections.map((section) => (
              <CommandGroup key={section.label}>
                <CommandGroupLabel className="px-2 py-1 text-[11px] font-semibold tracking-wide text-muted uppercase">{section.label}</CommandGroupLabel>
                {section.entries.map((entry) => (
                  <CommandItem key={entry.value} value={entry.value} label={entry.label} className={menuItem}>
                    {entry.label}
                    {entry.shortcut && <CommandShortcut className="font-mono text-[10px] opacity-70">{entry.shortcut}</CommandShortcut>}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  )
}

export { CommandPalette, type CommandEntry, type CommandSection }
