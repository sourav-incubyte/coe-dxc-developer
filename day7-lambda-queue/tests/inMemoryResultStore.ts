import type { ResultStore } from '../src/resultStore'

// Stands in for DynamoDB: results kept in memory, keyed by requestId
export class InMemoryResultStore implements ResultStore {
  private results = new Map<string, string>()

  async get(requestId: string): Promise<string | undefined> {
    return this.results.get(requestId)
  }

  async save(requestId: string, result: string): Promise<void> {
    this.results.set(requestId, result)
  }
}
