import type { ProjectFiles } from '../files'
import { readTexts } from './sources'

const indexPath = 'data/event_scripts.s'
const slotsPath = 'data/scripts/engine_slots.inc'
const standardScriptsEnd = 'gStdScripts_End::\n'
const mapsPrefix = 'data/maps/'
const toolkit: ReadonlySet<string> = new Set(['data/scripts/pkmn_center_nurse.inc', 'data/text/pkmn_center_nurse.inc', 'data/text/mart_clerk.inc'])
const story: ReadonlySet<string> = new Set(['data/scripts/new_game.inc', 'data/scripts/players_house.inc'])

const includeLine = /^\t\.include "(data\/(?:maps|scripts|text)\/[^"]+)"\n/gm
const labelLine = /^([A-Za-z_][A-Za-z0-9_]*)::?/gm
const identifier = /[A-Za-z_][A-Za-z0-9_]*/g
const dataDirective = /^\s*\.(?:2byte|4byte|byte)\b/m
const flowCommand = /^\s*(?:end|return|goto|call|releaseall|waitstate)\b/m

class ScriptIndexError extends Error {}

function sections(text: string) {
  const marks = [...text.matchAll(labelLine)]
  return marks.map((mark, position): [string, string] => [mark[1], text.slice(mark.index + mark[0].length, marks[position + 1]?.index ?? text.length)])
}

function stub(body: string) {
  if (body.includes('.string') || body.includes('.braille')) return '\t.string "$"'
  if (body.includes('step_end')) return '\tstep_end'
  if (body.includes('map_script') || body.trim() === '.byte 0') return '\t.byte 0'
  if (dataDirective.test(body) && !flowCommand.test(body)) return '\t.4byte 0\n\t.4byte 0'
  return '\tend'
}

function standsAlone(path: string) {
  return path.startsWith(mapsPrefix) || story.has(path)
}

class ScriptPruning {
  private constructor(
    private readonly index: string,
    readonly kept: readonly string[],
    readonly dropped: readonly string[],
    readonly mapScripts: readonly string[],
    readonly stubs: ReadonlyMap<string, string>,
  ) {}

  static async plan(files: ProjectFiles, engineWords: ReadonlySet<string>) {
    const index = await files.readText(indexPath)
    if (!index.includes(standardScriptsEnd)) throw new ScriptIndexError(`${indexPath} has no standard script table to anchor on`)
    const included = [...index.matchAll(includeLine)].map((match) => match[1])
    const texts = new Map([...(await readTexts(files, included)), [indexPath, index.replace(includeLine, '')]])
    const owners = new Map<string, string>()
    const bodies = new Map<string, string>()
    for (const [path, text] of texts) {
      for (const [label, body] of sections(text)) {
        owners.set(label, path)
        bodies.set(label, body)
      }
    }
    const references = (path: string) => (texts.get(path)?.match(identifier) ?? []).filter((word) => owners.has(word) && owners.get(word) !== path)
    const kept = new Set([indexPath, ...included.filter((path) => toolkit.has(path))])
    const stubs = new Map<string, string>()
    const pending = [...engineWords].filter((word) => owners.has(word))
    for (const path of kept) pending.push(...references(path))
    const seen = new Set(pending)
    for (let label = pending.pop(); label !== undefined; label = pending.pop()) {
      const owner = owners.get(label)!
      if (standsAlone(owner)) stubs.set(label, stub(bodies.get(label)!))
      if (standsAlone(owner) || kept.has(owner)) continue
      kept.add(owner)
      for (const reference of references(owner)) {
        if (!seen.has(reference)) pending.push(reference)
        seen.add(reference)
      }
    }
    const shared = included.filter((path) => !path.startsWith(mapsPrefix))
    return new ScriptPruning(
      index,
      shared.filter((path) => kept.has(path)),
      shared.filter((path) => !kept.has(path)),
      included.filter((path) => path.startsWith(mapsPrefix)),
      new Map([...stubs].sort(([left], [right]) => left.localeCompare(right))),
    )
  }

  async apply(files: ProjectFiles) {
    const gone = new Set([...this.dropped, ...this.mapScripts])
    const pruned = this.index.replace(includeLine, (line, path: string) => (gone.has(path) ? '' : line))
    const slots = [...this.stubs].map(([label, body]) => `${label}::\n${body}\n`).join('\n')
    await files.writeText(slotsPath, slots)
    await files.writeText(indexPath, pruned.replace(standardScriptsEnd, `${standardScriptsEnd}\n\t.include "${slotsPath}"\n`))
    await Promise.all(this.dropped.map((path) => files.remove(path)))
  }
}

export { ScriptIndexError, ScriptPruning, slotsPath }
