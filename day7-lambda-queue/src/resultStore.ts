// Where results are kept, keyed by requestId (DynamoDB in real life, a fake in tests)
export interface ResultStore {
  get(requestId: string): Promise<string | undefined>
  save(requestId: string, result: string): Promise<void>
}
