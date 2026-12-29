import type { Page } from 'playwright'

export type Credentials = { username: string, password: string }

export type MemberResult = { memberId: string, name: string, status: string }

export async function scrapeResults(page: Page, baseUrl: string, credentials: Credentials): Promise<MemberResult[]> {
  await logIn(page, baseUrl, credentials)
  await waitForResults(page)
  return readRows(page)
}

async function logIn(page: Page, baseUrl: string, credentials: Credentials) {
  await page.goto(`${baseUrl}/login.html`)
  await page.getByLabel('Username').fill(credentials.username)
  await page.getByLabel('Password').fill(credentials.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

// Wait for the page to settle, not for a fixed time: the rows loaded, or one of the two errors showed
async function waitForResults(page: Page) {
  const loaded = page.getByRole('status').filter({ hasNotText: 'Loading' })
  const loginError = page.getByRole('alert').filter({ hasText: 'Invalid username or password' })
  const resultsError = page.getByRole('alert').filter({ hasText: 'Could not load results' })
  await loaded.or(loginError).or(resultsError).waitFor()
  if (await loginError.isVisible()) {
    throw new Error('Login failed')
  }
  if (await resultsError.isVisible()) {
    throw new Error('Results failed to load')
  }
}

async function readRows(page: Page): Promise<MemberResult[]> {
  // Data rows have cells; the header row has column headers
  const table = page.getByRole('table', { name: 'Results' })
  const rows = table.getByRole('row').filter({ has: page.getByRole('cell') })

  // Pick each cell by its column name, so column order and extra columns don't matter
  const headers = await table.getByRole('columnheader').allTextContents()
  // A renamed column must fail loudly, not give undefined values
  const columnIndex = (column: string) => {
    const index = headers.indexOf(column)
    if (index === -1) {
      throw new Error(`Column "${column}" not found`)
    }
    return index
  }
  const memberIdAt = columnIndex('Member ID')
  const nameAt = columnIndex('Name')
  const statusAt = columnIndex('Status')

  const results: MemberResult[] = []
  for (const row of await rows.all()) {
    const cells = await row.getByRole('cell').allTextContents()
    results.push({ memberId: cells[memberIdAt], name: cells[nameAt], status: cells[statusAt] })
  }
  return results
}
