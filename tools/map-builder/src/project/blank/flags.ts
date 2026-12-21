import type { ProjectFiles } from '../files'

interface Family {
  readonly path: string
  readonly prefix: string
  readonly digits: number
  readonly noun: string
  readonly reserved: readonly string[]
  readonly firstSpecial?: number
}

const families: readonly Family[] = [
  { path: 'include/constants/flags.h', prefix: 'FLAG', digits: 3, noun: 'Flag', reserved: ['FLAG_UNUSED_', 'FLAG_TEMP_', 'FLAG_BADGE'] },
  { path: 'include/constants/vars.h', prefix: 'VAR', digits: 4, noun: 'Var', reserved: ['VAR_UNUSED_', 'VAR_TEMP_', 'VAR_OBJ_GFX_ID_'], firstSpecial: 0x8000 },
]

const define = /^#define (\w+)(\s+)(0x[0-9A-Fa-f]+|\((\w+) \+ (0x[0-9A-Fa-f]+)\))(?=\s|$).*$/
const literal = /^#define (\w+)\s+(0x[0-9A-Fa-f]+)\b/
const anyDefine = /^#define \w+\s+(.*)$/
const identifier = /[A-Za-z_][A-Za-z0-9_]*/g
const trailingNumber = /\d+$/

function stem(name: string) {
  return name.replace(trailingNumber, '')
}

async function freeUnused(files: ProjectFiles, family: Family, words: ReadonlySet<string>) {
  const lines = (await files.readText(family.path)).split('\n')
  const literals = new Map(
    lines.flatMap((line): [string, number][] => {
      const match = literal.exec(line)
      return match ? [[match[1], Number(match[2])]] : []
    }),
  )
  const named = new Set(lines.flatMap((line) => anyDefine.exec(line)?.[1].match(identifier) ?? []))
  const usedStems = new Set([...words, ...named].filter((word) => trailingNumber.test(word)).map(stem))
  let freed = 0
  const rewritten = lines.map((line) => {
    const match = define.exec(line)
    if (!match || !match[1].startsWith(`${family.prefix}_`)) return line
    const [, name, gap, value, base, offset] = match
    const number = base === undefined ? Number(value) : (literals.get(base) ?? Number.NaN) + Number(offset)
    const inUse = words.has(name) || named.has(name) || (trailingNumber.test(name) && usedStems.has(stem(name)))
    const special = family.firstSpecial !== undefined && number >= family.firstSpecial
    if (Number.isNaN(number) || inUse || special || family.reserved.some((prefix) => name.startsWith(prefix))) return line
    freed += 1
    const slot = `${family.prefix}_UNUSED_0x${number.toString(16).toUpperCase().padStart(family.digits, '0')}`
    return `#define ${slot.padEnd(name.length + gap.length - 1)} ${value} // Unused ${family.noun}`
  })
  await files.writeText(family.path, rewritten.join('\n'))
  return freed
}

async function freeUnusedFlagsAndVars(files: ProjectFiles, words: ReadonlySet<string>) {
  const [flags, vars] = await Promise.all(families.map((family) => freeUnused(files, family, words)))
  return { flags, vars }
}

export { freeUnusedFlagsAndVars }
