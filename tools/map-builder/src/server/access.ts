import type { Accounts, Sessions } from './accounts'

interface Access {
  trusts(request: Request): boolean
  user(request: Request): string | undefined
  page(user: string | undefined): Response | Headers
  route(request: Request, url: URL): Promise<Response | undefined>
  readonly signInPage?: string
}

const signInPage = '/login.html'
const agentUser = 'agent'

function cookies(request: Request) {
  return (request.headers.get('cookie') ?? '').split(/;\s*/)
}

function cookie(request: Request, name: string) {
  const prefix = `${name}=`
  return cookies(request)
    .find((entry) => entry.startsWith(prefix))
    ?.slice(prefix.length)
}

function carriesToken(request: Request, token: string) {
  return request.headers.get('authorization') === `Bearer ${token}`
}

function loopback(request: Request, port: number) {
  const host = request.headers.get('host')
  return host === `127.0.0.1:${port}` || host === `localhost:${port}`
}

function loopbackOrigin(request: Request, port: number) {
  const origin = request.headers.get('origin')
  return origin === null || origin === `http://127.0.0.1:${port}` || origin === `http://localhost:${port}`
}

function redirect(location: string, headers: Record<string, string> = {}) {
  return new Response(null, { status: 303, headers: { location, 'cache-control': 'no-store', ...headers } })
}

class LocalAccess implements Access {
  constructor(private readonly options: { token: string; port: number; trustedOrigins: readonly string[] }) {}

  private get sessionCookie() {
    return `map-builder-session-${this.options.port}`
  }

  trusts(request: Request) {
    const { port, trustedOrigins } = this.options
    const originTrusted = loopbackOrigin(request, port) || trustedOrigins.includes(request.headers.get('origin') ?? '')
    return loopback(request, port) && originTrusted
  }

  user(request: Request) {
    const { token } = this.options
    return carriesToken(request, token) || cookie(request, this.sessionCookie) === token ? 'local' : undefined
  }

  page() {
    return new Headers({ 'set-cookie': `${this.sessionCookie}=${this.options.token}; HttpOnly; SameSite=Strict; Path=/api` })
  }

  async route() {
    return undefined
  }
}

class PublicAccess implements Access {
  readonly signInPage = signInPage
  private readonly origin: string
  private readonly host: string
  private readonly sessionCookie = 'map-builder-user'

  constructor(private readonly options: { origin: string; token: string; port: number; accounts: Accounts; sessions: Sessions }) {
    const url = new URL(options.origin)
    this.origin = url.origin
    this.host = url.host
  }

  trusts(request: Request) {
    const origin = request.headers.get('origin')
    if (loopback(request, this.options.port)) return loopbackOrigin(request, this.options.port)
    return request.headers.get('host') === this.host && (origin === null || origin === this.origin)
  }

  user(request: Request) {
    if (carriesToken(request, this.options.token)) return agentUser
    const token = cookie(request, this.sessionCookie)
    return token === undefined ? undefined : this.options.sessions.user(token)
  }

  page(user: string | undefined) {
    return user === undefined ? redirect(signInPage) : new Headers()
  }

  async route(request: Request, url: URL) {
    if (request.method !== 'POST') return undefined
    if (url.pathname === '/api/login') return this.signIn(request)
    if (url.pathname === '/api/logout') return this.signOut(request)
    return undefined
  }

  private async signIn(request: Request) {
    const form = await request.formData()
    const name = String(form.get('name') ?? '')
    const password = String(form.get('password') ?? '')
    if (!(await this.options.accounts.verify(name, password))) return redirect(`${signInPage}?failed`)
    const { sessions } = this.options
    return redirect('/', { 'set-cookie': this.cookie(await sessions.start(name), sessions.lifetimeSeconds) })
  }

  private async signOut(request: Request) {
    const token = cookie(request, this.sessionCookie)
    if (token !== undefined) await this.options.sessions.end(token)
    return redirect(signInPage, { 'set-cookie': this.cookie('', 0) })
  }

  private cookie(value: string, maxAge: number) {
    return `${this.sessionCookie}=${value}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAge}`
  }
}

export { LocalAccess, PublicAccess, type Access }
