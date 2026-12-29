import type { Page } from 'playwright'

export type Credentials = { username: string, password: string }

export type MemberResult = { memberId: string, name: string, status: string }

export async function scrapeResults(page: Page, baseUrl: string, credentials: Credentials): Promise<MemberResult[]> {
  await page.goto(`${baseUrl}/login.html`)
  await page.getByLabel('Username').fill(credentials.username)
  await page.getByLabel('Password').fill(credentials.password)
  await page.getByRole('button', { name: 'Sign in' }).click()

  // Wait for the page to settle, not for a fixed time: either the rows loaded or the login was refused
  const loaded = page.getByRole('status').filter({ hasNotText: 'Loading' })
  const loginError = page.getByRole('alert')
  await loaded.or(loginError).waitFor()
  if (await loginError.isVisible()) {
    throw new Error('Login failed')
  }

  // Data rows have cells; the header row has column headers
  const table = page.getByRole('table', { name: 'Results' })
  const rows = table.getByRole('row').filter({ has: page.getByRole('cell') })

  const results: MemberResult[] = []
  for (const row of await rows.all()) {
    const [memberId, name, status] = await row.getByRole('cell').allTextContents()
    results.push({ memberId, name, status })
  }
  return results
}
