import type { PayerClient } from '../src/payerClient'

// A payer that answers "covered" only after delayMs milliseconds
export class SlowPayerClient implements PayerClient {
  constructor(public name: string, private delayMs: number) {}

  isCovered(memberId: string): Promise<boolean> {
    return new Promise(resolve => setTimeout(() => resolve(true), this.delayMs))
  }
}
