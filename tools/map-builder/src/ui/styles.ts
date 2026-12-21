const control =
  'inline-flex h-7 min-w-7 cursor-pointer disabled:cursor-default data-disabled:cursor-default items-center justify-center gap-1.5 rounded-md px-1.5 text-ink outline-none select-none hover:bg-ink/8 data-highlighted:bg-ink/8 data-pressed:bg-ink/10 data-pressed:text-accent data-disabled:opacity-40 disabled:opacity-40'
const lifted =
  'inline-flex h-7 shrink-0 cursor-pointer whitespace-nowrap disabled:cursor-default data-disabled:cursor-default items-center justify-center gap-1.5 rounded-md outline-none select-none hover:brightness-105 active:brightness-95 disabled:opacity-40 disabled:hover:brightness-100 data-disabled:opacity-40'
const button = `${lifted} lifted px-2.5 text-ink`
const primaryButton = `${lifted} lifted-accent px-3 font-medium text-white`
const dangerButton = `${lifted} lifted-danger px-3 font-medium text-white`
const segments = 'sunken flex items-center rounded-[7px] bg-well p-0.5'
const cluster = 'lifted flex items-center divide-x divide-ink/10 overflow-hidden rounded-md *:rounded-none'
const segment =
  'inline-flex h-6 min-w-7 cursor-pointer disabled:cursor-default data-disabled:cursor-default items-center justify-center gap-1.5 rounded-[5px] px-1.5 text-ink/75 outline-none select-none hover:text-ink data-pressed:lifted data-pressed:text-ink data-selected:lifted data-selected:text-ink data-disabled:opacity-40'
const popup = 'grain z-50 rounded-lg border border-edge bg-panel p-1 text-ink shadow-xl shadow-black/30 outline-none'
const menuItem =
  'flex h-7 cursor-pointer disabled:cursor-default data-disabled:cursor-default items-center justify-between gap-6 rounded-md px-2 outline-none select-none data-highlighted:lifted-accent data-highlighted:text-white data-disabled:opacity-40'
const field = 'sunken h-7 w-full min-w-0 rounded-md border border-edge bg-surface px-2 text-ink outline-none placeholder:text-muted focus-visible:border-accent'
const keycap = 'rounded border border-edge px-1 font-mono text-[10px] text-muted'

export { button, cluster, control, dangerButton, field, keycap, menuItem, popup, primaryButton, segment, segments }
