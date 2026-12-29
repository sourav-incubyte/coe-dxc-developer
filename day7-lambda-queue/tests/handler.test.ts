import { describe, expect, test, vi } from 'vitest'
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

  // The store lives outside the Lambda (DynamoDB in real life), so it survives a cold start
  test('does not call the payer again for a request it already processed, even after a cold start', async () => {
    const store = new InMemoryResultStore()
    const aetna = new FakePayerClient('Aetna', ['M1'])
    const isCovered = vi.spyOn(aetna, 'isCovered')
    const request = message('msg-1', JSON.stringify({ requestId: 'r-1', memberId: 'M1', payerName: 'Aetna' }))

    await createHandler({ payers: [aetna], store })(sqsEvent(request))
    // Delivered again, to a new Lambda instance
    const response = await createHandler({ payers: [aetna], store })(sqsEvent(request))

    expect(response).toEqual({ batchItemFailures: [] })
    expect(isCovered).toHaveBeenCalledTimes(1)
    expect(await store.get('r-1')).toBe('covered')
  })

  // SQS can deliver the same message twice in one batch
  test('calls the payer once when the same request appears twice in one batch', async () => {
    const store = new InMemoryResultStore()
    const aetna = new FakePayerClient('Aetna', ['M1'])
    const isCovered = vi.spyOn(aetna, 'isCovered')
    const body = JSON.stringify({ requestId: 'r-1', memberId: 'M1', payerName: 'Aetna' })

    const response = await createHandler({ payers: [aetna], store })(sqsEvent(
      message('msg-1', body),
      message('msg-2', body),
    ))

    expect(response).toEqual({ batchItemFailures: [] })
    expect(isCovered).toHaveBeenCalledTimes(1)
    expect(await store.get('r-1')).toBe('covered')
  })

  // A duplicate must not end the batch: unreported messages would be deleted without being processed
  test('keeps processing the rest of the batch after a duplicate', async () => {
    const store = new InMemoryResultStore()
    await store.save('r-1', 'covered')
    const handler = createHandler({ payers: [new FakePayerClient('Aetna', ['M2'])], store })

    const response = await handler(sqsEvent(
      message('msg-1', JSON.stringify({ requestId: 'r-1', memberId: 'M1', payerName: 'Aetna' })),
      message('msg-2', JSON.stringify({ requestId: 'r-2', memberId: 'M2', payerName: 'Aetna' })),
    ))

    expect(response).toEqual({ batchItemFailures: [] })
    expect(await store.get('r-2')).toBe('covered')
  })

  // The body comes from outside: a missing requestId must not be stored under "undefined"
  test('reports a message without a requestId, and stores nothing', async () => {
    const store = new InMemoryResultStore()
    const save = vi.spyOn(store, 'save')
    const handler = createHandler({ payers: [new FakePayerClient('Aetna', ['M1'])], store })

    const response = await handler(sqsEvent(
      message('msg-1', JSON.stringify({ memberId: 'M1', payerName: 'Aetna' })),
    ))

    expect(response).toEqual({ batchItemFailures: [{ itemIdentifier: 'msg-1' }] })
    expect(save).not.toHaveBeenCalled()
  })
})
