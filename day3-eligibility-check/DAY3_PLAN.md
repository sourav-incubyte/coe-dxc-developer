# Day 3 – Test Doubles & Outside-in TDD

## The task

Build a small **eligibility-check service** in TypeScript. It takes a member ID and returns **covered** or **not covered** by asking a **payer client** (the insurance company's API).

Rules:
- Drive it **outside-in**: start from what the caller needs.
- Use a **fake payer client**, so no test ever makes a real network call.
- Add tests for a **slow payer** and for a payer that returns an **error page**.
- Write a short **reflection** at the end.

---

## What I will learn

### 1. The four kinds of test double

| Kind | What it does | Dart equivalent |
|---|---|---|
| **Stub** | Returns canned answers ("always say covered") | Mockito `when(...).thenReturn(...)` |
| **Mock** | Checks that a call happened ("was `fetch` called with `M123`?") | Mockito `verify(...)` |
| **Spy** | Wraps a real function and records its calls | No exact equivalent; Vitest has `vi.spyOn` |
| **Fake** | A small working version of the real thing, e.g. an in-memory payer | A hand-written class that `implements` the interface |

### 2. Classical vs mockist TDD
- **Classical:** use real objects or fakes, and check the **result**. These tests survive refactoring.
- **Mockist:** mock the collaborators and check the **calls**. This helps design interfaces, but the tests break when internals change, even if the behaviour doesn't.

### 3. Outside-in TDD
Start with the caller's view: `checkEligibility('M123')` returns `covered`. Writing that first test shows you need a payer client, so you define its interface and fake it. You never build the real client first.

### 4. Vitest mocking tools
- `vi.fn()`: a mock function. You can set what it returns and check how it was called.
- `vi.spyOn(obj, 'method')`: watch a real method.
- `vi.mock('./module')`: replace a whole module.
- `vi.useFakeTimers()` / `vi.advanceTimersByTime(ms)`: control time, so slow-payer tests don't actually wait.
- Async assertions: `await expect(promise).resolves...` and `await expect(promise).rejects...`.

---

## Steps

### Step 0 – Setup
- [x] Create a folder `day3-eligibility-check/` next to `day2-string-calculator/`.
- [x] `npm init -y`, then install `vitest` and `typescript` as dev dependencies.
- [x] Set `"test": "vitest"` in `package.json`.
- [x] Create `src/` and `tests/` folders.
- [x] Run `npm test` in watch mode and keep it open.
- [x] Commit: `chore: set up day 3 project`.

### Step 1 – First outside-in test (covered member)
- [x] Write a test from the caller's view: a covered member returns `covered`.
- [x] While writing it, decide what the service needs: a `PayerClient` with a method like `isCovered(memberId)`.
- [x] Define the `PayerClient` **interface** only, with no real implementation.
- [x] Pass the client into the service (constructor or function argument). This is dependency injection, the same as injecting a repository in Flutter.
- [x] Write a `FakePayerClient` that holds a small in-memory list of members.
- [x] Red, then green, then commit each.

### Step 2 – Not covered member
- [x] Test that a member the payer says isn't covered returns `not covered`.
- [x] Red, then green, then commit.

### Step 3 – Unknown member ID
- [x] Decide the behaviour first: return `not covered` or throw a clear error? Write the test for that decision.
- [x] Red, then green, then commit.

### Step 4 – Try a mock (on purpose)
- [x] Write one test using `vi.fn()` that checks the client **was called with** the right member ID.
- [x] Note how this test depends on *how* the service works, not just *what* it returns. You'll need this for the reflection.
- [x] Commit.

### Step 5 – Slow payer
- [x] Make a fake that responds after a long delay, e.g. 10 seconds.
- [x] Decide the timeout, e.g. 2 seconds, and what happens when it's hit: a clear error or a `timeout` result.
- [x] Use `vi.useFakeTimers()` and `vi.advanceTimersByTime(...)` so the test runs instantly.
- [x] Red, then green, then commit.

### Step 6 – Payer returns an error page
- [x] Make a fake that returns HTML or a 500-style error instead of proper data.
- [x] The service should not crash or return a wrong answer. It should return or throw a clear error.
- [x] Red, then green, then commit.

### Step 7 – Refactor
- [x] With all tests green, clean up names and remove duplication, e.g. a helper that builds fakes.
- [x] Commit each refactor: `refactor: ...`.

### Step 8 – Reflection
- [x] Write a short note, e.g. `day3-eligibility-check/REFLECTION.md`, answering:
  - Where did a **mock** make a test brittle?
  - Where did a **fake** make a test clearer?

---

## ZOMBIES checklist for this service

| Letter | Example test |
|---|---|
| **Z** – Zero | Empty member ID |
| **O** – One | One covered member |
| **M** – Many | Fake with several members; each gets the right answer |
| **B** – Boundaries | Response arrives just under vs just over the timeout |
| **I** – Interface | Shape of the result and of the error |
| **E** – Exceptions | Slow payer, error page, unknown member |
| **S** – Simple | One idea per test |

---

## Focus points
- Write the **test first**, from the caller's point of view.
- **Inject** the payer client; never import a real one inside the service.
- Prefer **fakes** for behaviour, and use **mocks** only when the call itself is what matters.
- Keep tests **fast**: no real waiting, no real network.
- Make **small commits** for every red, green and refactor.
