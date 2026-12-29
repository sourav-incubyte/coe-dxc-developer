import type { SQSBatchItemFailure, SQSBatchResponse, SQSEvent } from 'aws-lambda'
import { check } from './eligibilityService'
import type { PayerClient } from './payerClient'
import type { ResultStore } from './resultStore'

export type HandlerDependencies = { payers: PayerClient[], store: ResultStore }

type EligibilityRequest = { requestId: string, memberId: string, payerName: string }

// Built once per cold start with its dependencies; AWS then calls the returned function for each event
export function createHandler(dependencies: HandlerDependencies) {
  const payersByName = new Map(dependencies.payers.map(payer => [payer.name, payer]))

  return async (event: SQSEvent): Promise<SQSBatchResponse> => {
    const batchItemFailures: SQSBatchItemFailure[] = []
    for (const record of event.Records) {
      try {
        const request: EligibilityRequest = JSON.parse(record.body)
        // Already processed (a retry or a duplicate delivery): keep the stored result, skip the payer
        if (await dependencies.store.get(request.requestId) !== undefined) {
          continue
        }
        const payer = payersByName.get(request.payerName)
        if (!payer) {
          throw new Error(`Unknown payer: ${request.payerName}`)
        }
        const result = await check(request.memberId, payer)
        await dependencies.store.save(request.requestId, result)
      } catch {
        // Report only this message; throwing would make SQS retry the whole batch
        batchItemFailures.push({ itemIdentifier: record.messageId })
      }
    }
    return { batchItemFailures }
  }
}
