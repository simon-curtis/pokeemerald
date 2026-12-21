const control =
  'inline-flex h-7 min-w-7 cursor-default items-center justify-center gap-1.5 rounded-md px-1.5 text-ink outline-none select-none hover:bg-raised data-highlighted:bg-raised data-pressed:bg-accent data-pressed:text-accent-ink data-disabled:opacity-40 disabled:opacity-40'
const button =
  'inline-flex h-7 cursor-default items-center justify-center gap-1.5 rounded-md border border-edge bg-panel px-2.5 text-ink outline-none select-none hover:bg-raised disabled:opacity-40 data-disabled:opacity-40'
const primaryButton =
  'inline-flex h-7 cursor-default items-center justify-center gap-1.5 rounded-md bg-accent px-3 font-medium text-accent-ink outline-none select-none hover:brightness-110 disabled:opacity-40'
const dangerButton =
  'inline-flex h-7 cursor-default items-center justify-center gap-1.5 rounded-md bg-danger px-3 font-medium text-white outline-none select-none hover:brightness-110 disabled:opacity-40'
const popup = 'z-50 rounded-lg border border-edge bg-panel p-1 text-ink shadow-xl shadow-black/30 outline-none'
const menuItem =
  'flex h-7 cursor-default items-center justify-between gap-6 rounded-md px-2 outline-none select-none data-highlighted:bg-accent data-highlighted:text-accent-ink data-disabled:opacity-40'
const field = 'h-7 w-full min-w-0 rounded-md border border-edge bg-surface px-2 text-ink outline-none placeholder:text-muted focus-visible:border-accent'
const keycap = 'rounded border border-edge px-1 font-mono text-[10px] text-muted'

export { button, control, dangerButton, field, keycap, menuItem, popup, primaryButton }
