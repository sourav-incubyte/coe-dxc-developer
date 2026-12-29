# Day 6 – Browser Automation Done Well

## The task

Build a **scraper**, test-first, that logs in to a portal and reads a table of results. The tests never hit a live site: they run against **local HTML fixtures** and a **recorded HAR file**.

Rules:
- Save **two versions** of a sample login page and results page as local HTML fixtures.
- Write the scraper **test-first**: it logs in and reads the results table.
- Change the layout of the second fixture and make the scraper **survive it with better locators**, not a rewrite.
- **Record a HAR** from the local fixture site and **replay** it in a test.
- Reflection: list **three ways a real portal can break a scraper** and how the tests would catch each.

---

## What I will learn

### 1. Playwright vs Puppeteer

| | **Puppeteer** | **Playwright** |
|---|---|---|
| Made by | Google (Chrome team) | Microsoft (by people who first built Puppeteer) |
| Browsers | Mainly Chrome | Chromium, Firefox, WebKit (Safari) |
| Waiting | Mostly manual (`waitForSelector`) | **Auto-waits** before every action |
| Locators | CSS / XPath, plus some newer extras | `getByRole`, `getByLabel`, `getByText` built in |
| HAR | No built-in replay | `recordHar` and `routeFromHAR` built in |
| Use it when | Deep Chrome-only control: DevTools protocol, PDFs, extensions | Testing and scraping across browsers, reliable by default |

### 2. Resilient locators

| Brittle | Resilient | Flutter equivalent |
|---|---|---|
| `div.container > form > div:nth-child(2) > input` | `page.getByLabel('Username')` | `find.bySemanticsLabel('Username')` |
| `#btn-submit-3` | `page.getByRole('button', { name: 'Sign in' })` | `find.widgetWithText(ElevatedButton, 'Sign in')` |
| `table tr td:nth-child(1)` | Read cells **by column header name** | — |

Rule: find things **the way a user sees them** (role, label, text), not by where they sit in the HTML.

### 3. Waiting on page state, not time

| Bad | Good | Flutter equivalent |
|---|---|---|
| `await sleep(2000)` | Act on a locator (auto-waits), or `locator.waitFor()` | `pumpAndSettle()` vs `Future.delayed(...)` |

A sleep is either too short (flaky) or too long (slow). Waiting for a state is exactly as long as needed.

### 4. Network interception and HAR replay

- **`page.route`** – Playwright answers a request itself. Like `MockClient` from `package:http/testing`.
- **HAR** (HTTP Archive) – a JSON file with every request and response of a session. Record it once, then replay with `routeFromHAR`: no server, no network.

---

## The fixture site

Served by a tiny local HTTP server started in the tests (Node's `http` module, random port). A server is needed because the results page loads its rows with `fetch`, and HAR recording needs real HTTP, not `file://`.

| File | What it does |
|---|---|
| `fixtures/v1/login.html` | Labelled `Username` / `Password` fields and a **Sign in** button. Wrong credentials show an error (`role="alert"`); right ones go to the results page. |
| `fixtures/v1/results.html` | A table captioned **Results** (Member ID, Name, Status). The rows are **loaded by `fetch('/api/results.json')`** after the page opens, so the scraper must wait for them. |
| `fixtures/v2/…` | Same content, **new layout**: different wrappers and class names, column order changed, an extra column. Labels, roles and header names stay the same. |
| `fixtures/api/results.json` | The rows the results page fetches. |

The scraper:

```ts
scrapeResults(page: Page, baseUrl: string, credentials: { username: string, password: string })
// → [{ memberId: 'M1', name: 'Asha', status: 'Covered' }, …]
```

---

## Steps

### Step 0 – Setup
- [x] Create `day6-browser-scraper/` with `package.json` (Vitest, TypeScript, `playwright`), `tsconfig.json` and `npm run check`, like Day 4.
- [x] Install the browser once: `npx playwright install chromium`.
- [x] Commit on `main`: `chore: set up day 6 browser scraper`.
- [x] Create the branch `day6-browser-scraper`.

### Step 1 – Fixtures (version 1) and the local server
- [x] Write `fixtures/v1/login.html`, `fixtures/v1/results.html` and `fixtures/api/results.json`.
- [x] Write the test helper that serves the fixtures folder on a random port and stops after the tests.
- [x] Open the pages once by hand in a browser to check they work.
- [x] Commit: `test: add version 1 fixtures and local server`.

### Step 2 – Scraper, test-first (against v1)
One test at a time, red → green → refactor, commit each.
- [x] Work through the test list below.
- [x] Use only role, label and text locators. No CSS paths, no `nth-child`, no sleeps.

### Step 3 – Layout change (v2)
- [x] Write the v2 fixtures: new wrappers and classes, reordered columns, an extra column.
- [x] Run the **same tests** against both versions (`describe.each(['v1', 'v2'])`).
- [x] If v2 is red: improve the **locators** only (e.g. read cells by header name, not by position). The scraper's logic does not change.
- [ ] Note in the PR what broke, if anything, and why.

### Step 4 – HAR record and replay
- [x] Add a `record-har` script: start the local server, run one scrape with `recordHar`, save `fixtures/session.har`.
- [x] Write a test that replays it with `routeFromHAR` and **no server running**, and gets the same rows.
- [x] Commit the HAR file, so the test is repeatable.

### Step 5 – Deliberate breaks
- [x] Break the fixtures and the scraper on purpose a few times (like Days 4 and 5) and check a test catches each. Results in `MUTATIONS.md`.

### Step 6 – Pull request
- [ ] Push the branch as `sourav-incubyte` and open a PR into `main`.
- [ ] Review it as if a teammate wrote it.
- [ ] Fix what the review finds, then merge (merge commit, to keep the history).

### Step 7 – Reflection (for the CoE call)
- [ ] Three ways a real portal can break a scraper, and which test catches each.
- [ ] When to choose Playwright, and when Puppeteer.

---

## Test list (ZOMBIES)

| # | ZOMBIES | Test |
|---|---|---|
| 1 | Z | No results (empty list from the API) → `[]` |
| 2 | O | One result → `[{ memberId, name, status }]` |
| 3 | M | Several results → all rows, in page order |
| 4 | B | Does not return before the results have loaded: the results request is never answered, so a correct scraper times out (0.5 s cap) and a broken one returns `[]`. *First skipped as "already forced by test #2"; brought back after deliberate breaks showed removing the wait went unnoticed (see `MUTATIONS.md`).* |
| 6b | E | A column it needs is missing (page edited in flight with `route.fetch()`) → throws `Column "Member ID" not found` |
| 5 | E | Wrong password → throws `Login failed` |
| 6 | E | Results API fails (500) → throws `Results failed to load` |
| 7 | I | Same rows from v1 and v2 (Step 3) |
| 8 | I | Same rows from the HAR replay with no server (Step 4) |
| – | S | One idea per test |

---

## Focus points
- **Fixtures, never the live site.** Tests must be fast and repeatable.
- **Locate like a user:** role, label, text. If a test needs a CSS path, the page (or the locator) needs fixing.
- **Wait for state, never for time.** No `sleep`, no `waitForTimeout`.
- **A layout change should be a locator fix, not a rewrite.**
- **Control the network** with `page.route` and HAR, so every test sees exactly the data it expects.
