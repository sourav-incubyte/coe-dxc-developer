# Day 7 – Serverless & Queues

## The task

Wrap the eligibility service in an **AWS Lambda handler** that reads requests from an **SQS event**. Test it locally – no AWS account.

Rules:
- Unit test the handler with **sample SQS events**.
- One bad message is reported as a **batch item failure** while the rest succeed.
- Add an **idempotency key**: a repeated request returns the stored result.
- Reflection: draw the flow **request → queue → Lambda → result** and mark where a failure ends up.

---

## What I will learn

### 1. Lambda
| Term | Meaning | Flutter / Dart equivalent |
|---|---|---|
| **Handler** | The one exported function AWS calls with each event | A Firebase Cloud Function |
| **Event** | The input – for SQS, a batch of `Records`, each with `messageId` and a `body` string | — |
| **Timeout** | Hard limit (max 15 min). Too slow → AWS kills it and the **whole batch** fails | — |
| **Cold start** | First call loads the runtime and the code (slow); later calls reuse the warm instance. Code outside the handler runs once per instance | App cold start vs resume |

### 2. SQS as a buffer
Requests wait in the queue; Lambda takes them in batches (up to 10). A burst of 1,000 requests doesn't overload the payer.
A message being processed is hidden (**visibility timeout**). If it isn't deleted in time, it shows up again and is retried.

### 3. Partial batch responses
- Handler **throws** → all messages in the batch are retried, even the ones that worked.
- Handler returns `{ batchItemFailures: [{ itemIdentifier: messageId }] }` → only those are retried. (Needs `ReportBatchItemFailures` on the event source mapping.)

### 4. Dead-letter queue and `maxReceiveCount`
A **poison message** (e.g. broken JSON) fails every time. With `maxReceiveCount: 3`, after the 3rd failed receive SQS moves it to a **dead-letter queue**, so it stops looping and someone can look at it.

### 5. Idempotency
SQS delivers **at least once**, so the same message can arrive twice (a retry, or a timeout after the work was done). Each request carries a `requestId`. The first time, the result is stored; a repeat returns the stored result and **does not call the payer again**.

---

## Design

```ts
// Message body (JSON text)
{ "requestId": "r-1", "memberId": "M1", "payerName": "Aetna" }

// The handler is built with its dependencies, so tests can pass fakes
const handler = createHandler({ payers: [aetna, cigna], store })
const response = await handler(sqsEvent)   // → { batchItemFailures: [...] }

// Results go into the store, keyed by requestId
await store.get('r-1')                     // → 'covered' | 'not covered'
```

- A message can only carry text, not a `PayerClient` object – so it carries `payerName` and the handler looks the client up by name.
- `ResultStore` is an interface (`get`, `save`). Tests use an in-memory fake; in real life it would be DynamoDB.
- Types from `@types/aws-lambda`: `SQSEvent`, `SQSBatchResponse`.
- **Any failure** (bad JSON, invalid ID, unknown payer, payer timeout, bad payer response) → that message goes in `batchItemFailures`. Failures are **not** stored, so a retry gets a fresh try. Poison messages end up in the DLQ via `maxReceiveCount` – that's AWS config, not our code.

---

## Steps

### Step 0 – Setup
- [x] Create `day7-lambda-queue/` by copying Day 4's `src/` and `tests/` (eligibility service with the timer fix, fakes, 20 tests), `package.json` and `tsconfig.json`.
- [x] Add `@types/aws-lambda`.
- [x] `npm run check` passes with the copied tests.
- [x] Commit on `main`: `chore: copy day 4 eligibility service for day 7`.
- [x] Create the branch `day7-lambda-queue`.

### Step 1 – Handler and partial batch failures (test-first)
One test at a time, red → green → refactor, commit each.
- [x] Tests 1–7 from the test list below (#3, #5, #7 folded or dropped – see the test list).

### Step 2 – Idempotency (test-first)
- [x] Tests 8–10 from the test list below (#10 dropped – see the test list).

### Step 3 – Deliberate breaks
- [x] Break the handler on purpose (throw instead of reporting, store failures, skip the store lookup, …) and check a test catches each. Record in `MUTATIONS.md`.

### Step 4 – Pull request
- [ ] Push `main`, push the branch as `sourav-incubyte`, open a PR into `main`.
- [ ] Review it as if a teammate wrote it, fix what it finds, merge (merge commit).

### Step 5 – Reflection
- [ ] Draw the flow request → queue → Lambda → result, marking where each failure ends up (batch item failure → retry → DLQ after `maxReceiveCount`; Lambda timeout → whole batch retried; duplicate → stored result).
- [ ] Explain handler, event, timeout and cold start.

---

## Test list (ZOMBIES)

| # | ZOMBIES | Test |
|---|---|---|
| 1 | Z | An event with no records → `{ batchItemFailures: [] }` |
| 2 | O | One valid message → result `covered` stored under its `requestId`, no failures |
| ~~3~~ | M | ~~Several messages → each result stored, no failures~~ – **folded into #4**: the loop already handles every record, so this could not go red; #4 sends several messages and fails if only the first is processed. |
| 4 | E / M | Three messages, the middle body is not valid JSON → only that message in `batchItemFailures`, the other two still stored |
| ~~5~~ | E | ~~Invalid member ID → reported as a failure~~ – **dropped**: `check()` already throws `Invalid Id` (Day 4 tests), and "check() throws → reported" is the same path #6 covers. |
| 6 | E | Unknown payer name → reported as a failure. Passes at once (it crashed into the `catch`), so committed as `test:` and followed by a refactor to an explicit `Unknown payer` error. |
| ~~7~~ | E | ~~Payer times out (fake timers) → reported as a failure~~ – **dropped**: the timeout is covered by the Day 4 `check()` tests, and the handler path is the same as #6. |
| 8 | I | Same `requestId` in a later event → stored result kept, payer **not** called again |
| 9 | B | Same `requestId` twice in **one** batch → payer called once. Passes at once (the loop is sequential); guards against switching to `Promise.all`. |
| ~~10~~ | B | ~~A failed request is not stored → when it is retried, the payer is called again~~ – **dropped**: test #6 already asserts nothing is stored for a failed request; storing failures would turn #6 red. To be proven in Step 3. |
| 11 | B | A duplicate followed by a new request → the new one is still stored (added after the `break` break went unnoticed – see `MUTATIONS.md`) |
| – | S | One idea per test |

---

## Focus points
- **No AWS account.** The handler is a plain function; an SQS event is a plain object.
- **One bad message must never fail the batch.** Report it, don't throw.
- **Retries and duplicates are normal**, not edge cases. Design for "at least once".
- **Inject dependencies** (payers, store), so tests use fakes.
- **No real waiting** – fake timers for the payer timeout.
