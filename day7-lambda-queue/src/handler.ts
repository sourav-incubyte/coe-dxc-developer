import type { SQSBatchResponse, SQSEvent } from 'aws-lambda'
import type { PayerClient } from './payerClient'

export type HandlerDependencies = { payers: PayerClient[] }

// Built once per cold start with its dependencies; AWS then calls the returned function for each event
export function createHandler(dependencies: HandlerDependencies) {
  return async (event: SQSEvent): Promise<SQSBatchResponse> => {
    return { batchItemFailures: [] }
  }
}
