class CommandError extends Error {
  constructor(command: readonly string[], output: string) {
    super(`${command.join(' ')} failed: ${output.trim()}`)
  }
}

async function run(command: readonly string[], cwd: string) {
  const child = Bun.spawn([...command], { cwd, stdout: 'pipe', stderr: 'pipe', stdin: 'ignore' })
  const [stdout, stderr, code] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited])
  if (code !== 0) throw new CommandError(command, stderr || stdout)
  return stdout
}

export { CommandError, run }
