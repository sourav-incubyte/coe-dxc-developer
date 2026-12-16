import type { PayerClient } from './payerClient'

export async function check(memberId: string, payer: PayerClient): Promise<string> {
    await payer.isCovered(memberId)
    return 'covered'
}
