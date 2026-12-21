import { expect, test } from 'bun:test'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PublicAccess } from './access'
import { AccountError, Accounts, Sessions } from './accounts'

const origin = 'https://editor.example'
const port = 4100

class Clock {
  time = 0
  now = () => this.time
}

async function accountsFile() {
  return join(await mkdtemp(join(tmpdir(), 'accounts-')), 'nested/accounts.json')
}

async function publicAccess() {
  const accounts = new Accounts(await accountsFile())
  await accounts.set('ada', 'correct horse')
  return new PublicAccess({ origin, token: 'agent-token', port, accounts, sessions: await Sessions.load(await accountsFile()) })
}

function request(path: string, init: RequestInit & { host?: string } = {}) {
  const headers = new Headers(init.headers)
  headers.set('host', init.host ?? 'editor.example')
  return new Request(`${origin}${path}`, { ...init, headers })
}

function signIn(access: PublicAccess, password: string) {
  const body = new URLSearchParams({ name: 'ada', password })
  const posted = request('/api/login', { method: 'POST', body, headers: { origin } })
  return access.route(posted, new URL(posted.url))
}

test('an account verifies only its own password, and the file holds no password', async () => {
  const path = await accountsFile()
  const accounts = new Accounts(path)
  await accounts.set('ada', 'correct horse')
  expect(await accounts.verify('ada', 'correct horse')).toBe(true)
  expect(await accounts.verify('ada', 'wrong horse')).toBe(false)
  expect(await accounts.verify('nobody', 'correct horse')).toBe(false)
  expect(await Bun.file(path).text()).not.toContain('correct horse')
  expect(await accounts.names()).toEqual(['ada'])
})

test('names and passwords that are too weak to store are refused', async () => {
  const accounts = new Accounts(await accountsFile())
  expect(accounts.set('Ada Lovelace', 'correct horse')).rejects.toBeInstanceOf(AccountError)
  expect(accounts.set('ada', 'short')).rejects.toBeInstanceOf(AccountError)
  expect(accounts.remove('ada')).rejects.toBeInstanceOf(AccountError)
})

test('five wrong passwords lock the account for fifteen minutes', async () => {
  const clock = new Clock()
  const accounts = new Accounts(await accountsFile(), clock)
  await accounts.set('ada', 'correct horse')
  for (let attempt = 0; attempt < 5; attempt++) expect(await accounts.verify('ada', 'wrong horse')).toBe(false)
  expect(await accounts.verify('ada', 'correct horse')).toBe(false)
  clock.time = 15 * 60_000
  expect(await accounts.verify('ada', 'correct horse')).toBe(true)
})

test('a session ends when it expires or is ended, and outlives a restart until then', async () => {
  const clock = new Clock()
  const path = await accountsFile()
  const sessions = await Sessions.load(path, clock)
  const first = await sessions.start('ada')
  const second = await sessions.start('ada')
  expect(sessions.user(first)).toBe('ada')
  await sessions.end(first)
  const restarted = await Sessions.load(path, clock)
  expect(restarted.user(first)).toBeUndefined()
  expect(restarted.user(second)).toBe('ada')
  expect(await Bun.file(path).text()).not.toContain(second)
  clock.time = sessions.lifetimeSeconds * 1000
  expect(restarted.user(second)).toBeUndefined()
  expect((await Sessions.load(path, clock)).user(second)).toBeUndefined()
})

test('signing in sets a secure cookie that names the user until they sign out', async () => {
  const access = await publicAccess()
  const answer = await signIn(access, 'correct horse')
  expect(answer?.headers.get('location')).toBe('/')
  const issued = answer?.headers.get('set-cookie') ?? ''
  expect(issued).toContain('HttpOnly; Secure; SameSite=Lax')
  const cookie = issued.split(';')[0]
  expect(access.user(request('/api/session', { headers: { cookie } }))).toBe('ada')
  const left = request('/api/logout', { method: 'POST', headers: { cookie, origin } })
  expect((await access.route(left, new URL(left.url)))?.headers.get('location')).toBe('/login.html')
  expect(access.user(request('/api/session', { headers: { cookie } }))).toBeUndefined()
})

test('a wrong password returns to the sign-in page without a cookie', async () => {
  const answer = await signIn(await publicAccess(), 'wrong horse')
  expect(answer?.headers.get('location')).toBe('/login.html?failed')
  expect(answer?.headers.get('set-cookie')).toBeNull()
})

test('a visitor without a session is sent to the sign-in page', async () => {
  const access = await publicAccess()
  const page = access.page(access.user(request('/')))
  expect(page instanceof Response && page.headers.get('location')).toBe('/login.html')
  expect(access.page('ada')).toBeInstanceOf(Headers)
})

test('only the public host, its own origin and loopback agents are trusted', async () => {
  const access = await publicAccess()
  expect(access.trusts(request('/'))).toBe(true)
  expect(access.trusts(request('/', { headers: { origin } }))).toBe(true)
  expect(access.trusts(request('/', { headers: { origin: 'https://elsewhere.example' } }))).toBe(false)
  expect(access.trusts(request('/', { host: 'elsewhere.example' }))).toBe(false)
  expect(access.trusts(request('/', { host: `127.0.0.1:${port}` }))).toBe(true)
  expect(access.trusts(request('/', { host: `127.0.0.1:${port}`, headers: { origin } }))).toBe(false)
  expect(access.user(request('/', { headers: { authorization: 'Bearer agent-token' } }))).toBe('agent')
  expect(access.user(request('/', { headers: { authorization: 'Bearer guess' } }))).toBeUndefined()
})
