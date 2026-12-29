# Deliberate breaks – Day 7

Each break was applied to `src/handler.ts` on its own, the suite and type check were run, and the file was restored.

## First run (26 tests) – 9 of 10 caught

| # | Break | Result | Caught by |
|---|---|---|---|
| 1 | Throw instead of reporting (whole batch fails) | Caught | not-JSON test, unknown-payer test |
| 2 | Report the `requestId` instead of the SQS `messageId` | Caught | not-JSON test, unknown-payer test |
| 3 | Always return an empty failure list | Caught | not-JSON test, unknown-payer test |
| 4 | Process only the first record | Caught | not-JSON test (the folded "many" test) |
| 5 | Unknown payer falls back to the first payer | Caught | unknown-payer test |
| 6 | Store failures too | Caught | unknown-payer test (why the retry test #10 was dropped) |
| 7 | Skip the store lookup (no idempotency) | Caught | both idempotency tests |
| 8 | Idempotency keyed by SQS `messageId` instead of `requestId` | Caught | both idempotency tests and others |
| 9 | **Stop the batch at a duplicate** (`break` instead of `continue`) | **Missed** | – |
| 10 | Process the batch in parallel (`Promise.all`) | Caught | same request twice in one batch (why test #9 was kept) |

### What the miss showed

With `break`, every message after a duplicate is skipped – and, because it is not in `batchItemFailures`, AWS treats it as a success and **deletes it**. Requests lost silently: no retry, no dead-letter queue.
Nothing caught it because in every duplicate test the duplicate was the **last** message.

**Fix:** `keeps processing the rest of the batch after a duplicate` – a stored `r-1`, then a batch of `r-1` (duplicate) and `r-2` (new); `r-2` must be stored.

## Second run (27 tests) – 10 of 10 caught

| # | Break | Tests failed |
|---|---|---|
| 1 | Throw instead of reporting | 2 |
| 2 | Report the `requestId` instead of the `messageId` | 2 |
| 3 | Always return an empty failure list | 2 |
| 4 | Process only the first record | 2 |
| 5 | Unknown payer falls back to the first payer | 1 |
| 6 | Store failures too | 1 |
| 7 | Skip the store lookup | 2 |
| 8 | Idempotency keyed by `messageId` | 5 |
| 9 | Stop the batch at a duplicate | 1 |
| 10 | Process the batch in parallel | 1 |

## Lesson

In a batch handler, the most dangerous bug is not a crash – a crash retries the whole batch. It is a message that is **neither processed nor reported**, because SQS then deletes it.
Every "skip this message" path needs a test with more messages **after** it.
