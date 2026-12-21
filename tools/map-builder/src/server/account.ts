import { createInterface } from 'node:readline/promises'
import { parseArgs } from 'node:util'
import { AccountError, Accounts, defaultAccountsPath } from './accounts'

const usage = 'Usage: bun run account <set|remove|list> [name] [--accounts <path>]'

async function typedPassword() {
  if (!process.stdin.isTTY) return (await Bun.stdin.text()).replace(/\r?\n$/, '')
  const terminal = createInterface({ input: process.stdin, output: process.stdout, terminal: true })
  process.stdout.write('Password: ')
  const echo = process.stdout.write.bind(process.stdout)
  process.stdout.write = () => true
  const password = await terminal.question('').finally(() => {
    process.stdout.write = echo
    terminal.close()
  })
  process.stdout.write('\n')
  return password
}

const { values, positionals } = parseArgs({ allowPositionals: true, options: { accounts: { type: 'string', default: defaultAccountsPath } } })
const [command, name] = positionals
const accounts = new Accounts(values.accounts)

async function run() {
  if (command === 'list') return console.log((await accounts.names()).join('\n'))
  if (command === 'set' && name) {
    await accounts.set(name, await typedPassword())
    return console.log(`Saved ${name} in ${values.accounts}`)
  }
  if (command === 'remove' && name) {
    await accounts.remove(name)
    return console.log(`Removed ${name}`)
  }
  throw new AccountError(usage)
}

await run().catch((error: unknown) => {
  if (!(error instanceof AccountError)) throw error
  console.error(error.message)
  process.exit(1)
})
