import type { SQSBatchResponse, SQSEvent } from 'aws-lambda'
import { check } from './eligibilityService'
import type { PayerClient } from './payerClient'
import type { ResultStore } from './resultStore'

export type HandlerDependencies = { payers: PayerClient[], store: ResultStore }

type EligibilityRequest = { requestId: string, memberId: string, payerName: string }

// Built once per cold start with its dependencies; AWS then calls the returned function for each event
export function createHandler(dependencies: HandlerDependencies) {
  const payersByName = new Map(dependencies.payers.map(payer => [payer.name, payer]))

  return async (event: SQSEvent): Promise<SQSBatchResponse> => {
    for (const record of event.Records) {
      const request: EligibilityRequest = JSON.parse(record.body)
      // An unknown payer name is not handled yet (test #6)
      const payer = payersByName.get(request.payerName)!
      const result = await check(request.memberId, payer)
      await dependencies.store.save(request.requestId, result)
    }
    return { batchItemFailures: [] }
  }
}
