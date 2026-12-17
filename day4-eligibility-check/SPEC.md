# Spec – Group eligibility results by payer

## Goal

Check a **batch** of members, each with its own payer, and return the results **grouped by payer name**.

## Decisions

| # | Decision |
|---|---|
| Q1 | Input is a batch of members, each with its own payer (not one member against many payers). |
| Q2 | `PayerClient` gets a `name: string`. The payer knows its own name. |
| Q3 | One failing member never fails the batch. It goes into its payer's `errors` list; the others still get real results. |
| Q4 | Input: `{ memberId: string, payer: PayerClient }[]`. |
| Q5 | Output: a plain object keyed by payer name. Every payer always has all three lists, in input order. `reason` is the existing error message. |
| Q6 | An invalid ID goes into the `errors` list of the payer it was sent with. |
| Q7 | New function `checkAll(requests)` in `src/eligibilityService.ts`, calling `check()` for each item. |
| Q8 | All checks run in parallel; wait for all of them to settle (`Promise.allSettled`). |
| Q9 | An empty batch returns `{}`. Duplicate members are not removed: checked and listed twice. |
| Q10 | Fakes get the name as the first constructor argument; done as a refactor before the first feature test. |
| Q11 | Two different clients with the same name are merged into one group. |

## Shape

```ts
checkAll([
  { memberId: 'M1', payer: aetna },
  { memberId: 'M2', payer: cigna },
  { memberId: 'abc', payer: aetna },
])

// returns
{
  Aetna: { covered: ['M1'], notCovered: [], errors: [{ memberId: 'abc', reason: 'Invalid Id' }] },
  Cigna: { covered: [], notCovered: ['M2'], errors: [] }
}
```

## Test list

Work through this list **one test at a time** (red → green → refactor, commit each).

| # | ZOMBIES | Test |
|---|---|---|
| 0 | — | *Refactor:* give payer clients a name (`new FakePayerClient('Aetna', ['M123'])`, `new SlowPayerClient('SlowPayer', 10_000)`, `name: 'StubPayer'` on stubs/mocks); the 9 existing tests stay green |
| 1 | Z | Empty batch returns `{}` |
| 2 | O | One covered member → `{ Aetna: { covered: ['M1'], notCovered: [], errors: [] } }` |
| 3 | O | One member who isn't covered goes in `notCovered` |
| 4 | M | Several members, one payer → split into covered / notCovered, in input order |
| 5 | M | Members with different payers land in separate groups |
| 6 | B | Two clients with the same name are merged into one group |
| 7 | E | Invalid ID goes in `errors` with `'Invalid Id'`; the other members are still reported |
| 8 | E | Error page goes in `errors` with `'Invalid payer response'` |
| ~~9~~ | E | ~~A payer that times out goes in `errors` with `'Payer timed out'`~~ – **dropped**: every bug it caught (hard-coded reason, errors rethrown, failed member dropped) was already caught by #7 or #8. The timeout itself is covered by the `check()` tests. |
| 10 | B | Checks run in parallel: two payers taking 1.5 s each finish by 1.5 s, not 3 s (fake timers) |

- **I** – Interface: covered by tests 2–5, which check the full result shape with `toEqual`.
- **S** – Simple: one idea per test.
- No duplicate-member test (Q9): with no dedup code it would pass straight away and catch nothing.

## Out of scope
- Deduplicating members.
- Retrying failed checks.
- A real (network) payer client.
