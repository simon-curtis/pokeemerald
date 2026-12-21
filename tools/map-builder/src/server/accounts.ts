import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { z } from 'zod'

interface Clock {
  now(): number
}

const defaultAccountsPath = join(process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config'), 'map-builder/accounts.json')
const stored = z.record(z.string(), z.string())
const namePattern = /^[a-z0-9_-]{1,32}$/
const shortestPassword = 8
const failuresAllowed = 5
const lockDuration = 15 * 60_000
const sessionDuration = 30 * 24 * 60 * 60_000

class AccountError extends Error {}

class Accounts {
  private readonly failures = new Map<string, { count: number; until: number }>()
  private decoy?: Promise<string>

  constructor(
    private readonly path: string,
    private readonly clock: Clock = Date,
  ) {}

  async names() {
    return Object.keys(await this.read())
  }

  async set(name: string, password: string) {
    if (!namePattern.test(name)) throw new AccountError('A user name is 1 to 32 lowercase letters, digits, hyphens or underscores')
    if (password.length < shortestPassword) throw new AccountError(`A password is at least ${shortestPassword} characters`)
    await this.write({ ...(await this.read()), [name]: await Bun.password.hash(password) })
  }

  async remove(name: string) {
    const { [name]: removed, ...kept } = await this.read()
    if (removed === undefined) throw new AccountError(`No account named ${name}`)
    await this.write(kept)
  }

  async verify(name: string, password: string) {
    const hash = (await this.read())[name]
    const matches = await Bun.password.verify(password, hash ?? (await this.decoyHash()))
    if (hash === undefined || this.locked(name)) return false
    if (matches) this.failures.delete(name)
    else this.failed(name)
    return matches
  }

  private locked(name: string) {
    const failure = this.failures.get(name)
    return failure !== undefined && failure.count >= failuresAllowed && failure.until > this.clock.now()
  }

  private failed(name: string) {
    const previous = this.failures.get(name)
    const count = previous && previous.until > this.clock.now() ? previous.count + 1 : 1
    this.failures.set(name, { count, until: this.clock.now() + lockDuration })
  }

  private decoyHash() {
    this.decoy ??= Bun.password.hash(crypto.randomUUID())
    return this.decoy
  }

  private async read() {
    const text = await readFile(this.path, 'utf8').catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return '{}'
      throw error
    })
    return stored.parse(JSON.parse(text))
  }

  private async write(accounts: Readonly<Record<string, string>>) {
    await mkdir(dirname(this.path), { recursive: true, mode: 0o700 })
    await writeFile(this.path, `${JSON.stringify(accounts, null, 2)}\n`, { mode: 0o600 })
  }
}

const storedSessions = z.record(z.string(), z.object({ name: z.string(), expires: z.number() }))

function fingerprint(token: string) {
  return new Bun.CryptoHasher('sha256').update(token).digest('hex')
}

class Sessions {
  private constructor(
    private readonly path: string,
    private readonly clock: Clock,
    private readonly open: Map<string, { name: string; expires: number }>,
  ) {}

  static async load(path: string, clock: Clock = Date) {
    const text = await readFile(path, 'utf8').catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return '{}'
      throw error
    })
    const live = Object.entries(storedSessions.parse(JSON.parse(text))).filter(([, session]) => session.expires > clock.now())
    return new Sessions(path, clock, new Map(live))
  }

  get lifetimeSeconds() {
    return sessionDuration / 1000
  }

  async start(name: string) {
    const token = crypto.randomUUID() + crypto.randomUUID()
    this.open.set(fingerprint(token), { name, expires: this.clock.now() + sessionDuration })
    await this.save()
    return token
  }

  user(token: string) {
    const session = this.open.get(fingerprint(token))
    return session && session.expires > this.clock.now() ? session.name : undefined
  }

  async end(token: string) {
    if (this.open.delete(fingerprint(token))) await this.save()
  }

  private async save() {
    await mkdir(dirname(this.path), { recursive: true, mode: 0o700 })
    await writeFile(this.path, `${JSON.stringify(Object.fromEntries(this.open))}\n`, { mode: 0o600 })
  }
}

export { AccountError, Accounts, Sessions, defaultAccountsPath, type Clock }
