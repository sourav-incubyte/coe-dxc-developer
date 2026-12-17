# Breaking the code on purpose (Step 4)

Each break was applied to `checkAll` one at a time, the tests were run, and the code was restored.

## Breaks and the tests that caught them

| # | Break in `checkAll` | Caught? | Tests that failed |
|---|---|---|---|
| 1 | Swap `covered` and `notCovered` | ✅ | 7 tests |
| 2 | Everyone is covered | ✅ | #3, #4, #5, #6 |
| 3 | Group key ignores the payer name | ✅ | #5, #10 |
| 4 | New group for each member (overwrite) | ✅ | #4, #5, #6, #7 |
| 5 | Reverse order inside a list | ✅ | only #4 |
| 6 | Error reason hard-coded | ✅ | only #8 |
| 7 | Failed member dropped | ✅ | #7, #8 |
| 8 | `Promise.all` instead of `allSettled` | ✅ | #7, #8 |
| 9 | Checks run one at a time | ✅ | only #10 |
| 10 | Always return `{}` | ✅ | 8 tests (all except #1) |
| 11 | Crash on an empty batch (code assumes `requests[0]` exists) | ✅ | only #1 |

Test numbers refer to the test list in `SPEC.md`.

## Decisions

- **No test deleted.** Every `checkAll` test failed under at least one break.
- **#1 (empty batch)** survived breaks 1–10 and looked useless, until break 11 targeted it: it is the only test that catches code assuming the batch is not empty.
- **#4, #8 and #10** are each the only test catching one bug (order, real error message, parallel checks).
- **#2 and #3** never catch anything on their own, because #4 catches everything they do. Kept as the simplest readable examples and because they still fail when the code is wrong.
- **#9 (timeout in a batch)** was dropped earlier: every bug it caught was already caught by #7 or #8.
- The 9 Day 3 tests caught none of these breaks, as expected: they protect `check()`, not `checkAll`.

## Lesson

A test that survives your breaks is not automatically useless; your breaks may just be missing the bug it guards against. Try a break aimed at the test before deleting it.
