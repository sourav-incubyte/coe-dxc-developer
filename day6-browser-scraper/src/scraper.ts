import type { Page } from 'playwright'

export type Credentials = { username: string, password: string }

export type MemberResult = { memberId: string, name: string, status: string }

export async function scrapeResults(page: Page, baseUrl: string, credentials: Credentials): Promise<MemberResult[]> {
  return []
}
