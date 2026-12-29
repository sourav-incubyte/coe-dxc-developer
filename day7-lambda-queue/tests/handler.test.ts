import { describe, expect, test } from 'vitest'
import { createHandler } from '../src/handler'
import { FakePayerClient } from './fakePayerClient'
import { InMemoryResultStore } from './inMemoryResultStore'
import { message, sqsEvent } from './sqsEvent'

describe('SQS handler', () => {
  test('reports no failures for an event with no records', async () => {
    const handler = createHandler({ payers: [], store: new InMemoryResultStore() })

    const response = await handler({ Records: [] })

    expect(response).toEqual({ batchItemFailures: [] })
  })

  test('stores the result of one valid request under its requestId', async () => {
    const store = new InMemoryResultStore()
    const handler = createHandler({ payers: [new FakePayerClient('Aetna', ['M1'])], store })

    const response = await handler(sqsEvent(
      message('msg-1', JSON.stringify({ requestId: 'r-1', memberId: 'M1', payerName: 'Aetna' })),
    ))

    expect(response).toEqual({ batchItemFailures: [] })
    expect(await store.get('r-1')).toBe('covered')
  })

  test('reports a message whose body is not JSON, and still stores the others', async () => {
    const store = new InMemoryResultStore()
    const handler = createHandler({ payers: [new FakePayerClient('Aetna', ['M1'])], store })

    const response = await handler(sqsEvent(
      message('msg-1', JSON.stringify({ requestId: 'r-1', memberId: 'M1', payerName: 'Aetna' })),
      message('msg-2', 'not json'),
      message('msg-3', JSON.stringify({ requestId: 'r-3', memberId: 'M3', payerName: 'Aetna' })),
    ))

    expect(response).toEqual({ batchItemFailures: [{ itemIdentifier: 'msg-2' }] })
    expect(await store.get('r-1')).toBe('covered')
    expect(await store.get('r-3')).toBe('not covered')
  })

  test('reports a message for a payer it does not know', async () => {
    const store = new InMemoryResultStore()
    const handler = createHandler({ payers: [new FakePayerClient('Aetna', ['M1'])], store })

    const response = await handler(sqsEvent(
      message('msg-1', JSON.stringify({ requestId: 'r-1', memberId: 'M1', payerName: 'Unknown Payer' })),
    ))

    expect(response).toEqual({ batchItemFailures: [{ itemIdentifier: 'msg-1' }] })
    expect(await store.get('r-1')).toBeUndefined()
  })
})
