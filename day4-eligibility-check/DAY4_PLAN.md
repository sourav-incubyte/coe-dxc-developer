# Day 4 – TDD with AI

## The task

Use Claude Code to add a new feature to the eligibility service: **group results by payer**. Drive it **one test at a time**, and keep the AI inside the red → green → refactor loop.

Rules:
- Add a **CLAUDE.md** with my TDD rules.
- Spec the feature first, using a grill-me or superpowers brainstorming session in place of `/bee:sdd`.
- **Break the code on purpose** and delete any AI-written test that still passes.
- Open a **pull request** and review it as if a teammate wrote it.
- Write a short **reflection**: three signs that AI output needs a closer human look.

---

## What I will learn

### 1. Giving the AI a check it can run
Claude can only verify its own work if it has commands to run. Without them it just says "done".

| Check | Command | What it catches |
|---|---|---|
| Tests | `npx vitest run` | Wrong behaviour |
| Type check | `npx tsc --noEmit` | Type errors that Vitest ignores (seen on Day 2) |
| Lint | Not set up yet | Style and suspicious code |

### 2. CLAUDE.md
A rules file that Claude reads at the start of every session. It's a bit like `analysis_options.yaml` in Dart, except it sets rules for the AI, not the analyzer:
- write the test first, one test at a time
- run the checks before saying "done"
- make small commits with `red:` / `green:` / `refactor:` messages
- no co-author lines

### 3. Reading AI-written tests critically
For every test the AI writes, ask:
- Does it check **behaviour** (the result), not internals?
- **Would it fail if the code were wrong?** If it passes no matter what, it's useless.
- Did the red step really fail, and fail for the **right reason**?

---

## Steps

### Step 0 – Setup
- [x] Copy Day 3 code into `day4-eligibility-check/` on `main` (`chore: start day 4 from day 3 code`).
- [x] Create the branch `day4-group-by-payer`.
- [x] Run `npm install`; all 9 Day 3 tests pass.

### Step 1 – CLAUDE.md
- [x] Write `CLAUDE.md` at the repo root with my TDD rules and the check commands.
- [x] Add `tsconfig.json` and `npm run check` so the type check starts green (Day 4 had no `tsc` errors).
- [x] Commit: `docs: add CLAUDE.md with TDD rules`.

### Step 2 – Spec the feature (in place of /bee:sdd)
- [x] Run a grill-me or superpowers brainstorming session about "group results by payer".
- [x] Questions to settle:
  - A payer needs a **name** for grouping, but `PayerClient` has none today. Where does the name come from?
  - What is the **input**? For example, a list of `{ memberId, payer }`.
  - What is the **output shape**? For example, `{ [payerName]: { covered: [...], notCovered: [...] } }`.
  - What happens to **invalid IDs**, **timeouts** and **error pages** inside a batch? Does one failure fail the whole batch?
- [x] Write the result as a short spec with a **test list** (ZOMBIES order), e.g. `SPEC.md`.
- [x] Commit: `docs: add group-by-payer spec`.

### Step 3 – Drive the feature with Claude, one test at a time
For each item on the test list:
- [ ] Claude writes **one** failing test, and I read it before anything else happens.
- [ ] Claude runs the tests to confirm it is red **for the right reason**, then commits `red: ...`.
- [ ] Claude writes the **smallest** code to pass, runs the checks, then commits `green: ...`.
- [ ] Refactor if needed, then commit `refactor: ...`.
- [ ] Stop Claude if it writes more than one test or more code than the test needs.

### Step 4 – Break it on purpose
- [ ] Make small changes that break the code, one at a time (e.g. swap covered/notCovered, drop a member, use the wrong payer name).
- [ ] For each one, run the tests: at least one must fail.
- [ ] Any test that never fails for any change gets **deleted** (or rewritten), then commit `test: remove test that catches nothing`.
- [ ] Keep a short note of what I broke and which test caught it, for the PR description.

### Step 5 – Pull request
- [ ] Push the branch as `sourav-incubyte` and open a PR into `main`.
- [ ] Review it as if a teammate wrote it: read every test and every line, and leave comments where something is unclear, untested or too big.
- [ ] Fix what the review finds, then merge.

### Step 6 – Reflection
- [ ] Write `day4-eligibility-check/REFLECTION.md`: three signs that AI output needs a closer human look, with an example from this day for each.

---

## ZOMBIES checklist for group-by-payer

| Letter | Example test |
|---|---|
| **Z** – Zero | Empty list of members returns an empty result |
| **O** – One | One member, one payer |
| **M** – Many | Several members across several payers, grouped correctly |
| **B** – Boundaries | Same member checked twice; one payer covering everyone or no one |
| **I** – Interface | Shape of the grouped result |
| **E** – Exceptions | Invalid ID, slow payer or error page inside a batch |
| **S** – Simple | One idea per test |

---

## Focus points
- **Never accept a test you haven't read.** Ask "what bug would this catch?"
- **Watch the step size.** One test, then the smallest code that passes it.
- **Red must fail for the right reason**: an assertion failure, not an import or syntax error.
- **Trust the checks, not the AI's words.** "All tests pass" means nothing until you see the output.
- Make **small commits** for every red, green and refactor.
