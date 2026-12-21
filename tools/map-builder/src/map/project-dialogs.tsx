import { DialogClose } from '@ui-sdk/react/dialog'
import { useEffect, useState, type ReactNode } from 'react'
import { call } from '../app/api'
import type { OperationOutput } from '../operations/operations'
import { Frame } from '../ui/dialogs'
import { ChoiceField, NumberField, TextField } from '../ui/fields'
import { reported } from '../ui/notices'
import { button, primaryButton } from '../ui/styles'
import { facings, TilesetFields, useTilesets, type DialogProps } from './dialogs'

type Projects = OperationOutput<'list_projects'>
type Created = OperationOutput<'create_project'>

interface ProjectDialogProps extends DialogProps {
  onLeave: (url: string) => void
}

function useProjects(open: boolean) {
  const [projects, setProjects] = useState<Projects | null>(null)
  useEffect(() => {
    if (open) void reported(call('list_projects', {})).then((listed) => listed && setProjects(listed))
  }, [open])
  return projects
}

function useOpening(onLeave: (url: string) => void) {
  const [opening, setOpening] = useState<string | null>(null)
  const open = async (name: string) => {
    setOpening(name)
    const started = await reported(call('open_project', { name }))
    if (started) return onLeave(started.url)
    setOpening(null)
  }
  return { opening, open }
}

function Facts({ rows }: { rows: readonly (readonly [string, ReactNode])[] }) {
  return (
    <dl className="sunken grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-md border border-edge bg-well p-2.5 text-xs">
      {rows.map(([term, detail]) => (
        <div key={term} className="contents">
          <dt className="text-muted">{term}</dt>
          <dd className="min-w-0 break-words">{detail}</dd>
        </div>
      ))}
    </dl>
  )
}

function Working({ label }: { label: string }) {
  return (
    <div role="status" className="flex flex-col gap-2 py-2 text-xs text-muted">
      {label}
      <div className="sunken h-1.5 overflow-hidden rounded-full bg-well">
        <div className="h-full w-1/3 animate-[slide_1.1s_ease-in-out_infinite] rounded-full motion-reduce:animate-none bg-accent" />
      </div>
    </div>
  )
}

const draftDefaults = {
  name: '',
  map: 'FirstTown',
  width: 20,
  height: 20,
  x: 10,
  y: 10,
  facing: 'south' as 'south' | 'north' | 'west' | 'east',
  primary: '',
  secondary: '',
}

function NewProjectDialog({ open, onOpenChange, onLeave, tilesetDefaults }: ProjectDialogProps & { tilesetDefaults?: { primary: string; secondary: string } }) {
  const tilesets = useTilesets(open)
  const projects = useProjects(open)
  const { opening, open: openProject } = useOpening(onLeave)
  const [draft, setDraft] = useState(draftDefaults)
  const [stage, setStage] = useState<'form' | 'creating' | Created>('form')
  const patch = (next: Partial<typeof draft>) => setDraft({ ...draft, ...next })
  const primary = draft.primary || tilesetDefaults?.primary || tilesets?.primary[0] || ''
  const secondary = draft.secondary || tilesetDefaults?.secondary || tilesets?.secondary[0] || ''
  const taken = projects?.projects.some((project) => project.name === draft.name) ?? false
  const problem = !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(draft.name)
    ? 'The project name is lowercase letters, digits and single hyphens, starting with a letter.'
    : taken
      ? `A project named ${draft.name} already exists.`
      : !/^[A-Z][A-Za-z0-9]*$/.test(draft.map)
        ? 'The map name starts with a capital letter and holds letters and digits only.'
        : draft.x >= draft.width || draft.y >= draft.height
          ? 'The start tile is outside the map.'
          : null
  const create = async () => {
    setStage('creating')
    const { name, map, width, height, x, y, facing } = draft
    const created = await reported(call('create_project', { name, map, width, height, x, y, facing, primaryTileset: primary, secondaryTileset: secondary }))
    setStage(created ?? 'form')
  }
  const close = (next: boolean) => {
    if (stage === 'creating' || opening) return
    onOpenChange(next)
    if (!next && stage !== 'form') {
      setStage('form')
      setDraft(draftDefaults)
    }
  }

  if (stage === 'creating')
    return (
      <Frame open={open} title="New project" width="w-[32rem]" onOpenChange={close} actions={null}>
        <Working label={`Creating ${draft.name}: a new branch and folder, the existing world removed, one empty map added.`} />
      </Frame>
    )
  if (stage !== 'form')
    return (
      <Frame
        open={open}
        title={`${stage.name} is ready`}
        description="The project is committed on its own branch. Opening it starts a second map builder for its folder."
        width="w-[32rem]"
        onOpenChange={close}
        actions={
          <>
            <DialogClose className={button} disabled={opening !== null}>
              Stay here
            </DialogClose>
            <button type="button" className={primaryButton} disabled={opening !== null} onClick={() => void openProject(stage.name)}>
              {opening ? 'Opening…' : 'Open project'}
            </button>
          </>
        }
      >
        <Facts
          rows={[
            ['Branch', stage.branch],
            ['Folder', stage.path],
            ['First map', stage.report.firstMap],
            [
              'Removed',
              `${stage.report.removed.maps} maps, ${stage.report.removed.mapScripts} map script files, ${stage.report.removed.sharedScripts.length} shared script files, ${stage.report.removed.trainerIds} trainers`,
            ],
            ['Freed', `${stage.report.freed.flags} flags, ${stage.report.freed.vars} variables`],
            ['Kept', `${stage.report.kept.sharedScripts.length} shared script files`],
            ['Engine slots', `${stage.report.slots.maps} maps, ${stage.report.slots.scriptLabels} script labels, ${stage.report.slots.layouts} layouts`],
          ]}
        />
      </Frame>
    )
  return (
    <Frame
      open={open}
      title="New project"
      description="Starts a blank game from the last commit of this project. This project is not changed."
      width="w-[32rem]"
      onOpenChange={close}
      actions={
        <>
          <DialogClose className={button}>Cancel</DialogClose>
          <button type="button" className={primaryButton} disabled={problem !== null || !tilesets || !projects} onClick={() => void create()}>
            Create project
          </button>
        </>
      }
    >
      <TextField live label="Project name" value={draft.name} placeholder="my-game" onCommit={(name) => patch({ name })} />
      <TextField live label="First map" value={draft.map} placeholder="FirstTown" onCommit={(map) => patch({ map })} />
      <NumberField label="Width" value={draft.width} min={1} max={255} onCommit={(width) => patch({ width })} />
      <NumberField label="Height" value={draft.height} min={1} max={255} onCommit={(height) => patch({ height })} />
      {tilesets && <TilesetFields tilesets={tilesets} primary={primary} secondary={secondary} onChange={patch} />}
      <NumberField label="Start X" value={draft.x} min={0} max={254} onCommit={(x) => patch({ x })} />
      <NumberField label="Start Y" value={draft.y} min={0} max={254} onCommit={(y) => patch({ y })} />
      <ChoiceField label="Facing" value={draft.facing} choices={facings} onCommit={(facing) => patch({ facing })} />
      <h3 className="pt-2 text-[11px] font-semibold tracking-wide text-muted uppercase">What will be created</h3>
      <Facts
        rows={[
          ['Branch', `game/${draft.name || '…'}`],
          ['Folder', projects ? `${projects.source}.${draft.name || '…'}` : '…'],
          ['World', `One map, ${draft.map} (${draft.width} × ${draft.height}). A new game starts at ${draft.x}, ${draft.y} facing ${draft.facing}.`],
          ['Removed', 'Every existing map, map script, trainer, wild encounter, region map entry and story flag.'],
          ['Kept', 'Species, moves, items, tilesets, graphics, audio and the battle engine.'],
        ]}
      />
      {draft.name !== '' && problem && (
        <p role="alert" className="text-xs text-danger">
          {problem}
        </p>
      )}
    </Frame>
  )
}

function OpenProjectDialog({ open, onOpenChange, onLeave, onNew }: ProjectDialogProps & { onNew: () => void }) {
  const projects = useProjects(open)
  const { opening, open: openProject } = useOpening(onLeave)
  return (
    <Frame
      open={open}
      title="Projects"
      description="Games started from this engine. Each lives on its own branch and folder and opens in its own map builder."
      width="w-[34rem]"
      onOpenChange={(next) => opening || onOpenChange(next)}
      actions={
        <>
          <button type="button" className={button} disabled={opening !== null} onClick={onNew}>
            New project…
          </button>
          <DialogClose className={button} disabled={opening !== null}>
            Close
          </DialogClose>
        </>
      }
    >
      {!projects && <p className="py-2 text-xs text-muted">Loading…</p>}
      {projects?.projects.length === 0 && <p className="py-2 text-xs text-muted">No projects yet. New project starts a blank game.</p>}
      <ul aria-label="Projects" className="flex flex-col gap-1">
        {projects?.projects.map((project) => (
          <li key={project.name} className="flex items-center gap-3 rounded-md border border-edge bg-surface px-2.5 py-1.5">
            <div className="min-w-0 flex-1">
              <div className="font-medium">{project.name}</div>
              <div className="truncate text-xs text-muted">{project.path}</div>
            </div>
            {project.current ? (
              <span className="text-xs text-muted">Open here</span>
            ) : (
              <button type="button" className={button} disabled={opening !== null} onClick={() => void openProject(project.name)}>
                {opening === project.name ? 'Opening…' : 'Open'}
              </button>
            )}
          </li>
        ))}
      </ul>
    </Frame>
  )
}

export { NewProjectDialog, OpenProjectDialog }
