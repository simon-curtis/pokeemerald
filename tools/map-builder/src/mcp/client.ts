#!/usr/bin/env bun
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// This is a protocol client, not another agent. Useful before a host reloads its tool catalog.
const directory = dirname(fileURLToPath(import.meta.url))
const client = new Client({ name: 'map-builder-cli', version: '1.0.0' })
try {
  await client.connect(new StdioClientTransport({
    command: process.execPath, args: ['run', join(directory, 'server.ts')],
    cwd: join(directory, '../..'),
  }))
  const [name, input = '{}'] = process.argv.slice(2)
  if (!name || name === '--list') {
    const { tools } = await client.listTools()
    console.log(JSON.stringify(tools, null, 2))
  } else {
    const result = await client.callTool({ name, arguments: JSON.parse(input) }, undefined, { timeout: 330000 })
    console.log(JSON.stringify(result, null, 2))
    if (result.isError) process.exitCode = 1
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
} finally {
  await client.close()
}
