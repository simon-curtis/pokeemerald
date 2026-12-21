import { ScrollArea, ScrollAreaContent, ScrollAreaViewport } from '@ui-sdk/react/scroll-area'

function Log({ label, lines }: { label: string; lines: readonly string[] }) {
  return (
    <ScrollArea stickToEnd className="h-full min-h-0">
      <ScrollAreaViewport role="log" aria-label={label} tabIndex={0} className="h-full overflow-auto bg-surface p-2 outline-none">
        <ScrollAreaContent>
          <pre className="font-mono text-[11px] leading-4 whitespace-pre-wrap">{lines.join('\n')}</pre>
        </ScrollAreaContent>
      </ScrollAreaViewport>
    </ScrollArea>
  )
}

export { Log }
