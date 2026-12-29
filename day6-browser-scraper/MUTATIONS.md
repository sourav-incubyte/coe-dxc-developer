# Deliberate breaks – Day 6

Each break was applied on its own, the full suite was run, and the file was restored.
"Caught" means at least one test went red.

## First run (11 tests) – 9 of 11 caught

| # | Break | Result |
|---|---|---|
| 1 | Remove the wait for the page to settle | **Missed** (5 of 5 runs) |
| 2 | Wait for any status line (also matches "Loading…") | **Missed** (5 of 5 runs) |
| 3 | Read cells by position again | Caught |
| 4 | Keep the header row as a data row | Caught |
| 5 | Ignore a refused login | Caught |
| 6 | Return `[]` when results fail to load | Caught |
| 7 | Type the username into the password field | Caught |
| 8 | Fixture v2: button renamed to "Log in" | Caught |
| 9 | Fixture v2: column renamed to "Member #" | Caught, but only by the full-result comparison: the scraper itself returned `memberId: undefined` |
| 10 | Fixture v1: login error reworded | Caught |
| 11 | Fixture v1: label no longer linked to its input | Caught |

### What the misses showed

- **#1 and #2 – nothing tested the waiting.** Local and routed responses arrive in milliseconds, so the rows were already on the page when a scraper that does not wait read them. Against a slow real portal it would read an empty table and return `[]`. This was the test we had skipped as "already forced by test #2" – it was not.
  **Fix:** `does not return before the results have loaded` – the results request is caught and never answered; a correct scraper times out (0.5 s cap), a broken one returns `[]`.
- **#9 – silent bad data.** A renamed column gave `undefined` values instead of an error.
  **Fix (red → green):** `throws when a column it needs is missing` – the test edits the real page on its way to the browser (`route.fetch()` + `route.fulfill({ response, body })`); the scraper now looks up every column before reading rows and throws `Column "Member ID" not found`.

## Second run (15 tests) – 12 of 12 caught

| # | Break | Tests failed |
|---|---|---|
| 1 | Remove the wait for the page to settle | 2 (3 of 3 runs) |
| 2 | Wait for any status line | 2 (3 of 3 runs) |
| 3 | Read cells by position again | 2 |
| 4 | **New:** do not check for a missing column | 2 |
| 5 | Keep the header row as a data row | 7 |
| 6 | Ignore a refused login | 2 |
| 7 | Return `[]` when results fail to load | 2 |
| 8 | Type the username into the password field | 13 |
| 9 | Fixture v2: button renamed to "Log in" | 6 |
| 10 | Fixture v2: column renamed to "Member #" | 3 |
| 11 | Fixture v1: login error reworded | 1 |
| 12 | Fixture v1: label no longer linked to its input | 6 |

## Lesson

A test that "could never go red" with today's code is not the same as a test that is redundant.
The wait was there, but nothing would have noticed if it went away. Breaking the code on purpose is what showed it.
