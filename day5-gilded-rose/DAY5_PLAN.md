# Day 5 – Refactoring Legacy Code Safely

## The task

Take the **Gilded Rose** kata (TypeScript): an inventory system whose `updateQuality()` is one big function of nested `if`s with **no tests**. Make it safe to change, clean it up, then add a new feature.

Rules:
- Write **characterisation tests** until every branch is covered.
- Refactor in **small steps**, with a commit after each green run.
- Add the new **Conjured** item feature **test-first**, once the code is clean.
- Use Claude Code to **explain** the original code and **suggest** the next refactoring. Accept only steps that keep every test green.
- Reflection: be ready to explain in the CoE call **how I knew it was safe to change the code**.

---

## What I will learn

### 1. Legacy code
Legacy code is **code without tests**, however old or new it is. Changing it is risky because nothing tells me when I break something.

### 2. Characterisation tests
Tests that describe what the code **does today**, not what it *should* do. If the code does something weird, the test locks in the weird behaviour. They are the safety net that makes refactoring safe.

### 3. Small, safe refactorings

| Refactoring | What it means | Dart equivalent |
|---|---|---|
| **Extract function** | Pull a chunk of code into a named function | Same: extract method |
| **Rename** | Give variables and functions names that say what they do | Same: rename symbol |
| **Replace conditional with polymorphism** | Replace `if (name == 'Aged Brie') … else if …` with one class per item type, each with its own `update()` | An `abstract class ItemUpdater` with subclasses |

### 4. Using AI on legacy code
Claude explains and suggests; **the tests decide**. If a suggested step turns anything red, it is reverted, not debugged.

---

## The Gilded Rose rules (summary – read the full requirements in Step 1)

- Every item has `name`, `sellIn` (days left to sell) and `quality`.
- Each day, `sellIn` and `quality` go down by 1.
- After the sell-by date (`sellIn` < 0), quality drops **twice** as fast.
- Quality is never negative and never more than **50**.
- **Aged Brie** gets *better* with age.
- **Sulfuras** never changes, and its quality is always **80**.
- **Backstage passes** go up by 1, by 2 when 10 days or less are left, by 3 when 5 or less are left, and drop to **0** after the concert.
- **New feature – Conjured** items lose quality **twice as fast** as normal items.
- The **`Item` class must not be changed** (the goblin owns it).

---

## Steps

### Step 0 – Setup
- [ ] Copy the TypeScript version of the kata (Emily Bache's `GildedRose-Refactoring-Kata`) into `day5-gilded-rose/`.
- [ ] Make it run with Vitest, add `tsconfig.json` and `npm run check` (tests + type check), like Day 4.
- [ ] Add `@vitest/coverage-v8` and a `coverage` script, so branch coverage can be measured.
- [ ] Commit on `main`: `chore: add gilded rose kata`.
- [ ] Create the branch `day5-gilded-rose`.

### Step 1 – Read and understand (no changes)
- [ ] Read the requirements text from the kata.
- [ ] Ask Claude to **explain** `updateQuality()`: which branch handles which rule?
- [ ] Note anything surprising, e.g. behaviour that looks like a bug. Don't fix it, just note it.

### Step 2 – Characterisation tests
- [ ] Run the coverage report first, to see the starting point (close to 0%).
- [ ] Write **one named test per rule**, e.g. "normal item loses 1 quality per day", "Aged Brie gains quality", "Backstage pass drops to 0 after the concert".
- [ ] Include the boundaries: `sellIn` 0 / -1, quality 0 / 50, Backstage passes at 11 / 10 / 6 / 5 days.
- [ ] Each test asserts the **current** output, even if it looks wrong.
- [ ] Re-run coverage after each few tests until **every branch is covered**.
- [ ] Break the code on purpose a few times (like Day 4) to prove the tests catch it.
- [ ] Commit: `test: ...` for each group of tests.

### Step 3 – Refactor in small steps
For each step:
- [ ] Ask Claude to suggest **the next single refactoring**, and why.
- [ ] Apply it, then run `npm run check`.
- [ ] Green → commit `refactor: ...`. Red → **revert**, don't debug.
- [ ] Typical path: extract function per item type → rename → replace conditional with polymorphism.
- [ ] Never change behaviour, not even to fix a "bug".

### Step 4 – Conjured item (test-first)
- [ ] Write the Conjured tests first: before and after the sell-by date, and quality never below 0.
- [ ] Red → green → refactor, commit each.
- [ ] Notice how easy this is now, compared with adding it to the original `if` mess.

### Step 5 – Pull request
- [ ] Push the branch as `sourav-incubyte` and open a PR into `main`.
- [ ] Review it as if a teammate wrote it.
- [ ] Fix what the review finds, then merge (merge commit, to keep the history).

### Step 6 – Reflection (for the CoE call)
- [ ] Be ready to explain: **how did I know it was safe to change the code?** Coverage, characterisation tests, breaking the code on purpose, small green steps, reverting on red.

---

## ZOMBIES checklist for the characterisation tests

| Letter | Example test |
|---|---|
| **Z** – Zero | Quality already 0 never goes negative; `sellIn` 0 |
| **O** – One | One normal item after one day |
| **M** – Many | Several different items updated in one call |
| **B** – Boundaries | `sellIn` 0 → -1, quality 50 cap, Backstage at 11 / 10 / 6 / 5 / 0 days |
| **I** – Interface | `updateQuality()` returns the same items, changed in place |
| **E** – Exceptions | Sulfuras never changes; Backstage passes drop to 0 after the concert |
| **S** – Simple | One rule per test |

---

## Focus points
- **Characterise first, refactor second.** No refactoring until coverage shows every branch is covered.
- **Lock in today's behaviour**, even the odd parts. Refactoring must not change it.
- **Tiny steps.** Each one small enough to undo in seconds; revert on red.
- **Don't touch `Item`.**
- **Coverage is not proof.** It shows which lines ran, not that results were checked. Breaking the code on purpose shows the tests really check.
- **AI suggests, tests decide.**
