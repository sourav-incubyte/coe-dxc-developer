# Project rules

This is a TDD practice repo. Each day lives in its own folder (`day2-…`, `day3-…`, `day4-…`).
Work only inside the folder for the current task.

## TDD loop – always
1. Write ONE failing test. Do not write production code first.
2. Run the tests and show the failure. It must fail on an assertion,
   not on a syntax, import or type error.
   Exception: the first test of a new function may fail because the function
   does not exist yet.
3. Write the smallest code that makes it pass. Nothing extra.
4. Run `npm run check` and show the output.
5. Refactor only while all tests are green.
6. Stop and wait for me after each red and each green step.

## Checks
- Run from the day folder: `npm run check` (Vitest + TypeScript type check).
- Never say "done" or "passing" without showing the command output.

## Tests
- Test behaviour (what is returned or thrown), not internals.
- Prefer fakes over mocks; use a mock only when the call itself matters.
- No real network calls and no real waiting; use fakes and `vi.useFakeTimers()`.
- One idea per test, with a name that reads as a sentence.

## Commits
- One commit per step: `red: …`, `green: …`, `refactor: …`, `test: …`, `docs: …`, `chore: …`.
- Never add Co-Authored-By or any Claude attribution lines.
- Never push or open a PR unless I ask.
