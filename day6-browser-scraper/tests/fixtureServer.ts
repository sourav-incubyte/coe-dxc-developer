import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import type { AddressInfo } from 'node:net'

const FIXTURES = join(__dirname, '..', 'fixtures')

// The recorded session: the HAR stores full URLs, so it is recorded on a fixed port
export const HAR_FILE = join(FIXTURES, 'session.har')
export const HAR_PORT = 8123

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json',
}

export type FixtureServer = { url: string, close: () => Promise<void> }

// Serves the fixtures folder (on a random free port by default), so tests never hit a live site
export async function startFixtureServer(port = 0): Promise<FixtureServer> {
  const server = createServer(async (request, response) => {
    const path = normalize(join(FIXTURES, new URL(request.url ?? '/', 'http://localhost').pathname))
    if (!path.startsWith(FIXTURES)) {
      response.writeHead(403).end()
      return
    }
    try {
      const body = await readFile(path)
      response.writeHead(200, { 'Content-Type': CONTENT_TYPES[extname(path)] ?? 'application/octet-stream' })
      response.end(body)
    } catch {
      response.writeHead(404).end()
    }
  })

  await new Promise<void>(resolve => server.listen(port, '127.0.0.1', resolve))
  const address = server.address() as AddressInfo

  return {
    url: `http://127.0.0.1:${address.port}`,
    close: () => new Promise<void>((resolve, reject) => server.close(error => (error ? reject(error) : resolve()))),
  }
}
