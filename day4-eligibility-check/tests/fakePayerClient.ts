import type { PayerClient } from '../src/payerClient'

export class FakePayerClient implements PayerClient {
  constructor(private coveredMemberIds: string[]) {}

  async isCovered(memberId: string): Promise<boolean> {
    return this.coveredMemberIds.includes(memberId)
  }
}
