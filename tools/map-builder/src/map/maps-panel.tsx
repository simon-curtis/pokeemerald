import { Input } from '@ui-sdk/react/input'
import { Tree, TreeGroup, TreeItem, TreeItemIndicator, TreeItemLabel } from '@ui-sdk/react/tree'
import { IconChevronRight, IconSearch } from '@tabler/icons-react'
import { useMemo, useState } from 'react'
import type { Peer } from '../app/api'
import type { OperationOutput } from '../operations/operations'
import { reservedGroup } from '../project/maps'
import { field } from '../ui/styles'
import { PeerDot } from './peers'

type Groups = OperationOutput<'list_maps'>

const row =
  'flex h-6 cursor-pointer disabled:cursor-default data-disabled:cursor-default items-center gap-1 truncate rounded-md pr-2 pl-[calc(var(--tree-level)*0.75rem-0.5rem)] outline-none select-none hover:bg-ink/6 data-current:lifted-accent data-current:font-medium data-current:text-white'

function groupTitle(group: string) {
  return group.replace('gMapGroup_', '')
}

function mapUrl(name: string) {
  return `?map=${name}`
}

function userGroups(groups: Groups) {
  return groups.filter((entry) => entry.group !== reservedGroup)
}

function MapsPanel({ groups, current, peers, onOpen }: { groups: Groups; current: string; peers: readonly Peer[]; onOpen: (url: string) => void }) {
  const [query, setQuery] = useState('')
  const home = groups.find((entry) => entry.maps.includes(current))?.group
  const [expanded, setExpanded] = useState<string[]>(home ? [home] : [])
  const needle = query.trim().toLowerCase()
  const shown = useMemo(
    () => groups.map((entry) => ({ ...entry, maps: entry.maps.filter((map) => map.toLowerCase().includes(needle)) })).filter((entry) => entry.maps.length > 0),
    [groups, needle],
  )
  const items = shown.map((entry) => ({ value: entry.group, label: groupTitle(entry.group), children: entry.maps.map((map) => ({ value: map, label: map })) }))
  return (
    <>
      <div className="relative border-b border-edge p-2">
        <IconSearch size={13} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
        <Input aria-label="Filter maps" placeholder="Filter maps" value={query} onValueChange={setQuery} className={`${field} pl-7`} />
      </div>
      <Tree
        aria-label="Maps"
        items={items}
        mode="none"
        current={current}
        expanded={needle ? shown.map((entry) => entry.group) : expanded}
        onExpandedChange={(next) => needle || setExpanded(next)}
        onAction={(value) => {
          if (!value.startsWith('gMapGroup_') && value !== current) onOpen(mapUrl(value))
        }}
        className="min-h-0 flex-1 overflow-y-auto p-1.5 outline-none"
      >
        {shown.map((entry) => (
          <TreeItem key={entry.group} value={entry.group} label={groupTitle(entry.group)}>
            <TreeItemLabel className={`${row} text-[11px] font-semibold tracking-wide text-muted uppercase`}>
              <TreeItemIndicator className="transition-transform data-expanded:rotate-90">
                <IconChevronRight size={12} />
              </TreeItemIndicator>
              {groupTitle(entry.group)}
              <span className="ml-auto font-normal">{entry.maps.length}</span>
            </TreeItemLabel>
            <TreeGroup>
              {entry.maps.map((map) => (
                <TreeItem key={map} value={map}>
                  <TreeItemLabel className={row}>
                    <span className="truncate">{map}</span>
                    <span className="ml-auto flex gap-0.5">
                      {peers
                        .filter((peer) => peer.map === map)
                        .map((peer) => (
                          <PeerDot key={peer.client} peer={peer} />
                        ))}
                    </span>
                  </TreeItemLabel>
                </TreeItem>
              ))}
            </TreeGroup>
          </TreeItem>
        ))}
      </Tree>
    </>
  )
}

export { MapsPanel, mapUrl, userGroups, type Groups }
