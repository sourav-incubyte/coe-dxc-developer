import { describe, expect, test } from 'vitest'
import { createHandler } from '../src/handler'

describe('SQS handler', () => {
  test('reports no failures for an event with no records', async () => {
    const handler = createHandler({ payers: [] })

    const response = await handler({ Records: [] })

    expect(response).toEqual({ batchItemFailures: [] })
  })
})
