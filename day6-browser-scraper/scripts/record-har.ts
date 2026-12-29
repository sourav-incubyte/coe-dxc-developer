// Records one real scrape of the local fixture site into fixtures/session.har.
// Run with `npm run record-har`; the replay test then needs no server.
import { chromium } from 'playwright'
import { HAR_FILE, HAR_PORT, startFixtureServer } from '../tests/fixtureServer'
import { scrapeResults } from '../src/scraper'

async function main() {
  const server = await startFixtureServer(HAR_PORT)
  const browser = await chromium.launch()
  try {
    const context = await browser.newContext({ recordHar: { path: HAR_FILE } })
    const page = await context.newPage()
    const results = await scrapeResults(page, `${server.url}/v1`, { username: 'demo', password: 'secret' })
    // The HAR file is written when the context closes
    await context.close()
    console.log(`Recorded ${results.length} results to ${HAR_FILE}`)
  } finally {
    await browser.close()
    await server.close()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
