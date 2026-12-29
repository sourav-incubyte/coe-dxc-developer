import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright'
import { HAR_FILE, HAR_PORT, startFixtureServer, type FixtureServer } from './fixtureServer'
import { scrapeResults } from '../src/scraper'

const VALID_LOGIN = { username: 'demo', password: 'secret' }

let server: FixtureServer
let browser: Browser
let context: BrowserContext
let page: Page

beforeAll(async () => {
  server = await startFixtureServer()
  browser = await chromium.launch()
})

afterAll(async () => {
  await browser?.close()
  await server?.close()
})

// A fresh context per test: no cookies or routes leak between tests
beforeEach(async () => {
  context = await browser.newContext()
  // Fail fast: a locator that never appears fails in 2 s, inside Vitest's 5 s test timeout
  context.setDefaultTimeout(2000)
  page = await context.newPage()
})

afterEach(async () => {
  await context.close()
})

// Answers the results API with the given rows instead of the fixture file
async function serveResults(rows: unknown[]) {
  await page.route('**/api/results.json', route => route.fulfill({ json: rows }))
}

// The same tests run against both layouts: a redesign must not break the scraper
describe.each(['v1', 'v2'])('scrapeResults against the %s layout', (version) => {
  test('returns an empty list when the portal has no results', async () => {
    await serveResults([])

    const results = await scrapeResults(page, `${server.url}/${version}`, VALID_LOGIN)

    expect(results).toEqual([])
  })

  test('returns the one result the portal shows', async () => {
    await serveResults([{ memberId: 'M1', name: 'Asha Rao', status: 'Covered' }])

    const results = await scrapeResults(page, `${server.url}/${version}`, VALID_LOGIN)

    expect(results).toEqual([{ memberId: 'M1', name: 'Asha Rao', status: 'Covered' }])
  })

  test('returns every result in the order the portal shows them', async () => {
    const rows = [
      { memberId: 'M1', name: 'Asha Rao', status: 'Covered' },
      { memberId: 'M2', name: 'Ben Ortiz', status: 'Not covered' },
      { memberId: 'M3', name: 'Chen Wei', status: 'Covered' },
    ]
    await serveResults(rows)

    const results = await scrapeResults(page, `${server.url}/${version}`, VALID_LOGIN)

    expect(results).toEqual(rows)
  })

  // The results never arrive: a scraper that reads too early returns [] instead of waiting
  test('does not return before the results have loaded', async () => {
    await page.route('**/api/results.json', () => {})
    context.setDefaultTimeout(500)

    await expect(scrapeResults(page, `${server.url}/${version}`, VALID_LOGIN))
      .rejects.toThrow('Timeout')
  })

  // The portal renames a column: the real page is fetched and edited on its way to the browser
  test('throws when a column it needs is missing', async () => {
    await page.route('**/results.html', async route => {
      const response = await route.fetch()
      const body = (await response.text()).replace('<th>Member ID</th>', '<th>Member #</th>')
      await route.fulfill({ response, body })
    })

    await expect(scrapeResults(page, `${server.url}/${version}`, VALID_LOGIN))
      .rejects.toThrow('Column "Member ID" not found')
  })

  test('throws Login failed when the password is wrong', async () => {
    await expect(scrapeResults(page, `${server.url}/${version}`, { username: 'demo', password: 'wrong' }))
      .rejects.toThrow('Login failed')
  })

  test('throws Results failed to load when the results API fails', async () => {
    await page.route('**/api/results.json', route => route.fulfill({ status: 500 }))

    await expect(scrapeResults(page, `${server.url}/${version}`, VALID_LOGIN))
      .rejects.toThrow('Results failed to load')
  })
})

describe('scrapeResults from a recorded session', () => {
  // Nothing listens on HAR_PORT: every response comes from the HAR file,
  // and any request not in the recording is aborted instead of hitting the network
  test('returns the recorded results with no server running', async () => {
    await context.routeFromHAR(HAR_FILE, { notFound: 'abort' })

    const results = await scrapeResults(page, `http://127.0.0.1:${HAR_PORT}/v1`, VALID_LOGIN)

    expect(results).toEqual([
      { memberId: 'M1', name: 'Asha Rao', status: 'Covered' },
      { memberId: 'M2', name: 'Ben Ortiz', status: 'Not covered' },
      { memberId: 'M3', name: 'Chen Wei', status: 'Covered' },
    ])
  })
})
