# AI साधना Website Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish, test and publish the AI साधना learning site with the content of Phase 0 and 1, then extend it one phase at a time.

**Architecture:** Plain ES modules with no build step, published as a multi-file Claude artifact. Course content is JSON checked by scripts. Learner data is a set of mergeable documents, cached in `localStorage` and synced to the learner's private part of the artifact's own database, which is why the site is always republished as the same artifact. Every duration and date comes from one pure time model that mirrors a Python reference.

**Tech Stack:** HTML, CSS, JavaScript (ES2022 modules, no framework); KaTeX 0.16 (vendored); Node 22 test runner; Playwright with the pre-installed Chromium; Python 3 with NumPy for content tools; Claude artifact capabilities `db`, `user`, `sample`, `downloads`, `ui`.

**Spec:** `docs/superpowers/specs/2026-12-23-ai-sadhana-website-design.md` (Part B is the contract; B-numbers below refer to it). Companion: `docs/superpowers/specs/2026-12-23-site-code-reference.md` (every existing function, DOM contract and CSS class; "reference" below).

## Global Constraints

- No framework, no build step, no new runtime dependency. No script, data file or image comes from another host. The only requests to other hosts are the Google Fonts stylesheet (`fonts.googleapis.com`) and its font files (`fonts.gstatic.com`), and every view must read well when they fail (V18). One exception, only as spec B12 describes it: KaTeX from `cdnjs.cloudflare.com` when its vendored fonts cannot be published. Test-only packages go in `tools/package.json`.
- Only `site/js/caps.js` calls `claude.use`. No file reads `window.claude.db`; `app.js` alone reads `window.claude.hot`.
- One artifact for the life of the course: the learner's progress is in that artifact's database. After the first publish every publish names its `slug`; no task deletes the artifact or publishes without the slug (spec B12).
- Never: `alert`, `confirm`, `prompt`, `window.print`, `window.open`, a service worker, a download started by the page (backup goes through the `downloads` capability), `fetch` to another host, an image from another host, an iframe of another site, a `mailto:` or `tel:` link, a form that submits (handle `submit` with `preventDefault()`).
- Hash routes use letters, digits and hyphens. Never `settings`, `sidebar`, `customize`, `upgrade`, `downloads`, `comment-*`.
- DOM is built with `h()` from `core.js`. Data never reaches `innerHTML`.
- Interface text is Hinglish under the voice rules of `tools/authoring/GUIDE.md`: आप, short sentences, no hype, no emoji, no exclamation marks, `।` as the full stop. Digits are Latin; money as `₹1,50,000`; dates as `23 दिसंबर 2026`.
- A stored shape, an id, a route or the time model changes only together with the spec.
- Published ids (module, step, concept, card, quiz question) never change and are never reused.
- Time model: `GAPS = [2, 7, 30, 90]`, `QUIZ_GAP = 7`, `QUIZ_REPEAT = 15`, `DAILY_FIXED = 15`, `WEEKLY_REVIEW = 30`, `REBUILD_CAP = 45`, `MIN_DAY = 10`.
- Input caps: explanation draft 4,000 characters, diary entry 4,000, rebuild note 1,000, own card side 600.
- Works from 320 px wide; every control usable by keyboard with a visible focus ring; text contrast at least 4.5 to 1 in both themes; `prefers-reduced-motion` respected.
- Git: commit on the session's working branch after every task; no pull request unless the owner asks; no model name in commits, code or published files.
- Tools that spend the owner's credits or reach their other accounts (vidIQ, Canva, Figma, Gmail, Drive, Hugging Face, Ahrefs) are not used.
- The owner is a beginner who reads Hinglish: every message to them is in simple Hinglish, with jargon explained.

## Review Focus

Conditions the spec implies and a learner will meet, most likely first. Each is pinned to a test in the task that owns the code.

1. **Phone and laptop used on the same day before either has synced.** Expected: no tick, rating, minute or setting is lost. Tests `[D08]` and `[D16]` in Task 2; `offline on both sides` in Task 12.
2. **Every written module is finished and the next one is not written yet.** Expected: Today says so and offers revision; forecasts still work. Tests `[D09]` in Task 2 and flow `today-nothing-written` in Task 13.
3. **`localStorage` throws, or the database never answers.** Expected: the site stays usable and says where data is being kept. Tests `[D15]` in Task 2; `no host`, `the server never answers` in Task 12; flow `storage-blocked` in Task 13.
4. **A content fix removes or reorders steps or cards after progress exists.** Expected: progress on the remaining ids is intact and counts are right; a removed published id fails the build. Tests `[D07]` in Task 2 and `check-ids` in Task 15.
5. **Numbers typed the Indian way in a quiz** (`१,५०,०००`, `80 तस्वीरें`, `20%`). Expected: graded as the number meant. Test `parseNumber` in Task 4.

## File Map

```
site/js/plan.js            new   Task 3     pure time model
site/js/quizlogic.js       new   Task 4     pure grading helpers
site/js/ui/dialog.js       new   Task 1     in-page confirm dialog
site/js/boot-guard.js      new   Task 13    message when a script file fails to load
site/js/caps.js            new   Task 1     claude.use wrapper
site/js/sync.js            new   Task 1, 12 database sync
site/js/views/quiz.js      new   Task 4     tutor.js Task 11 · review.js Task 5 · journal.js Task 6
site/js/views/library.js   new   Task 7     pages.js Task 8 · prefs.js Task 9 · search.js Task 10
site/js/labs/lab-*.js      new   Task 14 (six), Task 19 (eleven)
site/data/pages/*.json     new   Task 8
site/data/modules/*.json   new   Task 15 (nine), Task 19 (fifty-two)
site/js/store.js, course.js, core.js, app.js, views/home.js, today.js, module.js, roadmap.js, css/app.css   modify   Tasks 1, 2, 3, 7, 13
tools/build-index.mjs      modify Task 2, 7  tools/validate.mjs modify Task 2, 8  tools/check-ids.mjs new Task 15
tests/*.test.mjs           plan, quizlogic, labs, sync, search, tutor new; course, store, srs exist (with shim.mjs)
tests/smoke/run.cjs, tests/smoke/flows/*.cjs   new   Task 1 onward
tools/authoring/published.json   new   Task 18   the artifact's slug
```

Tasks 1 to 3 run in order. Tasks 4 to 11 are independent of each other. Tasks 12 and 13 need 4 to 11. Tasks 14, 15 and 16 are independent of each other and of 4 to 13. Tasks 17 and 18 come last.

---

### Task 1: Test harness and a shell that boots

**Files:**
- Modify: `site/js/core.js` (defect V35, `session`), `site/js/app.js` (`session` in the `hot` snapshot)
- Create: `package.json`, `tests/smoke/run.cjs`, `tests/smoke/flows/boot.cjs`, `tests/smoke/flows/dialog.cjs`, `tests/smoke/flows/host.cjs`, `site/js/ui/dialog.js`, `site/js/caps.js`, `site/js/sync.js`, `site/js/views/quiz.js`, `tutor.js`, `review.js`, `library.js`, `pages.js`, `journal.js`, `prefs.js`, `search.js`

**Interfaces:**
- Consumes: the view contract and the list of expected exports in the reference, sections 1 and 5.
- Produces:
  - `package.json` has `"private": true` and `"type": "module"`. `npm test` = `node --test "tests/*.test.mjs"` (Node 22 does not take a folder here); `npm run smoke` = `node tests/smoke/run.cjs`; `npm run check` = `node tools/validate.mjs && node tools/validate-resources.mjs`.
  - `node tests/smoke/run.cjs [--only <flow,...>] [--shots]`: serves `site/` on a free local port; runs every `tests/smoke/flows/*.cjs`; exits 1 with a list of failures.
  - A flow file: `module.exports = { name, state, claude, init, viewport, allow, run }`; only `name` and `run` are required. Each flow gets a fresh browser context (`viewport` defaults to `{ width: 1280, height: 800 }`). `state` is an object of `localStorage` keys set before the page loads (a document `X` is the key `aisadhana:v1:doc:X` holding JSON; where a task says "State: `X = {...}`" it means that key); `claude` is a script source that defines `window.claude` before the page loads; `init` is a script source run before the page loads (blocking storage, for instance); `run(page, t)` drives the page, and may use `page.clock`, `page.route` and `page.setViewportSize` (Playwright 1.63 is installed). `allow` is an optional list of regular expressions: a console error is expected when its text or the address in its `location().url` matches one (Chromium's "Failed to load resource" message names the file only there), a failed request when its address does; what is expected does not fail the flow. `t.ok(cond, label)`, `t.eq(a, b, label)`, `t.go(hash)` (sets the hash and waits until `#main` has content and `#boot` is gone), `t.store(docId)` (parsed `aisadhana:v1:doc:<docId>`). Any console error, uncaught error or failed request during a flow fails it. The site is first loaded by the flow's first `t.go()`, so a `page.route` set before it applies from the first request. The runner answers every request to `fonts.googleapis.com` and `fonts.gstatic.com` with an empty 200, so no flow depends on the network; with `--shots` it lets them through, so the screenshots show the real fonts.
  - `site/js/ui/dialog.js`: `confirmDialog({ title, body, okLabel, danger = false, word }) → Promise<boolean>`. Markup `.scrim > .dialog[role=dialog][aria-modal=true]` (both classes exist). Focus stays inside; Escape and a click on the scrim resolve `false`; focus returns to the element that had it. With `word`, the confirm button is disabled until exactly that word is typed.
  - Placeholder exports so the app starts: `renderQuiz(body, m)`, `renderTutor(body, m)`, `review`, `resources`, `glossary`, `labs`, `labView`, `article`, `journal`, `prefs`, `search` (each draws `.page > .head > h1` and `.empty` with "यह हिस्सा अभी बन रहा है।"), `initSync()` (does nothing), `status()` (returns `'local'`), `problem()` (returns `null`), `retry()` (does nothing).
  - `site/js/caps.js`, complete (Tasks 9 and 11 use it before Task 12 does): `cap(name, ms = 60000) → Promise<capability | null>`. It calls `window.claude.use(name)` once per name and keeps that promise; it resolves `null` when there is no `window.claude.use`, when the call rejects, and after `ms` without an answer. `cap(name, Infinity)` waits without a limit, so a caller can still take a capability that answers late.
  - `core.js` exports `session` (spec B6.9): a plain object, empty at load, for state that a new published version must not lose. `app.js` adds it to the `hot` snapshot (`{ ui, hash, y, session }`) and, in `start(saved)`, copies `saved.session` into it before the first render. Tasks 4 and 11 keep `session.quiz` and `session.tutor` in it.

- [ ] **Step 1: Pre-flight**

Read spec Part B, the reference and `tools/authoring/GUIDE.md`. Then:

Run: `cd tools && npm ci && cd .. && node tests/srs.test.mjs && node tools/validate.mjs && node tools/build-index.mjs && node tests/course.test.mjs | head -3`
Expected: the FSRS test reports 22,400 matching values; `validate` reports 0 failing files; the index builds; `course.test.mjs` reports `388 assertions: 338 passed, 50 failed` (the known defects of Task 2).

- [ ] **Step 2: Write `tests/smoke/run.cjs` and the flow `boot`**

`boot` visits, at 390×844 and 1280×800, in light and dark (`data-theme` on `<html>`): `#home`, `#today`, `#roadmap`, `#review`, `#labs`, `#resources`, `#glossary`, `#method`, `#tools`, `#journal`, `#prefs`, `#search`, `#m-p1m1` and each tab its `.mtabs` links to (today `about steps concepts quiz cards rebuild tutor`; `p1m1` has no maths, so there is no `math` tab), `#m-p2m1`, `#lab-first-model`. For each: `t.ok(!(await page.$('#boot')), 'booted')`, `t.ok(await page.$('#main h1'), 'has a title')`, and with `--shots` a screenshot `tests/smoke/shots/<route>-<width>-<theme>.png`. Chromium: `require('playwright').chromium.launch()`.

The flow `dialog` loads the module in the page (`page.evaluate(() => import('./js/ui/dialog.js').then((m) => { window.__d = m.confirmDialog({ title: 'x', body: 'y', word: 'मिटाओ' }); }))`) and asserts: the confirm button is disabled; after typing `मिटाओ` it is enabled; Escape resolves `false`; a second dialog confirmed with the button resolves `true`; focus is back on the element that had it.

The flow `host` sets `claude` to `window.claude = { use: (n) => n === 'slow' ? new Promise(() => {}) : Promise.resolve(n === 'x' ? { ok: 1 } : null), hot: { data: { session: { quiz: { mid: 'p1m1', n: 1, done: {} } } }, snapshot(fn) { window.__snap = fn; } } }` and asserts after `t.go('#home')`: `page.evaluate(() => import('./js/core.js').then((m) => m.session.quiz.mid))` is `'p1m1'`, and `window.__snap().session.quiz.mid` is the same; through `import('./js/caps.js')`, `cap('x')` gives `{ ok: 1 }`, `cap('db')` gives `null` and `cap('slow', 50)` gives `null`. A second run without `claude`: `cap('db')` gives `null`.

- [ ] **Step 3: Run it and see it fail**

Run: `node tests/smoke/run.cjs`
Expected: FAIL on the first route, `#boot` still present (the view files do not exist).

- [ ] **Step 4: Add `package.json`, the placeholders (with `sync.js`), `caps.js` and `ui/dialog.js`; fix V35 and add `session` in `core.js`; wire `session` in `app.js`**

V35: `h()` applies `value` after the children are appended, so `h('select', { value: 'b' }, options)` selects `b`. The `dialog` flow also asserts this through `import('./js/core.js')` in the page.

- [ ] **Step 5: Run it and see it pass**

Run: `node tests/smoke/run.cjs`
Expected: PASS: `boot` (22 routes × 2 widths × 2 themes), `dialog` and `host`.

- [ ] **Step 6: Commit**

```bash
git add package.json tests/smoke site/js
git commit -m "Add the smoke test harness and placeholders so the shell boots"
```

### Task 2: Store and course-logic defects

**Files:**
- Modify: `site/js/store.js`, `site/js/course.js`, `site/js/core.js`, `site/js/views/module.js` (one line), `tools/build-index.mjs`, `tools/validate.mjs`, `tools/authoring/GUIDE.md`; `site/data/index.json` is rebuilt
- Test: `tests/course.test.mjs` (exists: 40 scenarios, 388 assertions; the 50 that fail today are labelled `[D01]` to `[D16]`), `tests/store.test.mjs` (exists: 5 tests, all failing today; the fourth patch adds a sixth), `tests/shim.mjs` (exists)
- Reference: `docs/superpowers/specs/2026-12-23-validated-fixes-site.patch`, `2026-12-23-validated-fixes-tools.patch`, `2026-12-23-validated-fixes-extra.patch`, `2026-12-23-validated-fixes-own-cards.patch`: fixes that were run against these tests (spec B14). They were also tried on a copy that had Task 1's `session` edits and a stand-in for its V35 change: all four applied.

**Interfaces:**
- Consumes: from `tests/shim.mjs`: `world({ storage, boot, index }) → { store, course, core, srs, storage, hear(), fire(type, ev) }` (a fresh copy of the site modules with its own `localStorage`; pass another world's `storage` to get a second tab of one browser), `makeStorage({ failRead, failWrite })`, `clock.set(ms)`, `clock.advance(ms)`, `clock.runTimers()`, `at(day, 'hh:mm')`, `closeTab(w)`, `sleepTab(w)`, `saved(storage)`.
- Produces:
  - `merge(a, b)`: unchanged signature; a map never gets a `u`. `adopt`, `exportAll` and `importAll` copy whatever crosses the store's border.
  - `importAll(data) → number` of documents read, as today; after a reset it re-dates the backup's older records (B4, Backup).
  - `device` (exported by `store.js`): this browser's id. Activity records are keyed `'<dayKey>@<device>'`; `activity(day)` returns the sum of the day.
  - `settings()` and `setSettings(patch)`: unchanged signatures; stored as `meta.settings.<name> = { u, v }`.
  - `change(id, fn)`: leaves no trace when `fn` changes nothing.
  - `bus` event `storage-failed`: emitted once, by the first write that fails; `storage.ok` is false from then on. A write probe in `loadLocal()` sets `storage.ok` at start.
  - `dayKey(ts)`: the study day changes at 03:00 on the wall clock, also on the nights when clocks change.
  - `index.json`: `modules[id].cardIds` (ids of the module's cards, written modules only); `totals.coreHours` = 457.
  - `currentModule()`: the first written module that is not done; when every written module is done, the module after the last done one in `order()` (the last module when the whole course is done); `order()[0]` when nothing is written. So `mod(currentModule()).ready === false` means "the next module is not written yet". `nextSteps()` is unchanged: it skips unwritten modules.
  - `remaining(mid) → minutes` (B5): 0 when the module is done, else `max(1, hours * 60 - done minutes)`.
  - Own cards: `ownCards()`, `saveOwnCard(id, front, back, mid)` and `deleteOwnCard(id)` keep their signatures; the cards live in `own-cards-<yyyy-mm>` (the study month in which a card was made), and a rating or a delete of a card that is in no document does nothing.

Rules (ids as in spec B14). The last column names the patch file that holds a tested fix.

| id | rule after the fix | patch |
|---|---|---|
| D01 | `merge` writes `u` only where an input has a numeric `u`. Fix this before D02, whose fix calls `merge` on every save | site |
| D02 | before every change and before every write a tab merges what is stored (the `meta` document first); on the `storage` event it merges and emits `data` with the id, or `'*'` when the reset marker changed; at load every document is pruned by the reset marker. All three parts are needed: without the merge before a change, a tab left open since yesterday still loses the day's minutes | site |
| D03 | in `importAll`, when a reset exists, records of the backup older than the reset get `u = resetAt() + 1` (work done since the reset wins); a `reset` record inside the backup is not revived, and an emptied document inside it is skipped | site |
| D04 | done minutes of a module are `round(hours * 60 * minDone / minTotal)`; phase, overall and forecast use them | site |
| D05 | `adopt`, `exportAll` and `importAll` copy | site |
| D06 | `dayKey` compares the wall clock with 03:00 | site |
| D07 | `cardCounts` counts stored card states only for ids in `cardIds` | site, tools |
| D08 | one activity record per day and device, added up and clamped at 0 when read | site |
| D09 | as in Produces | site |
| D10 | `Math.ceil((cum * 7) / perWeek)`: whole numbers until the single division. Task 3 then replaces the formula | site |
| D11 | documents and the `ui` object are written on `pagehide` and when the page becomes hidden; `wipeAll` writes the emptied `ui` at once | site |
| D12 | `coreHours` counts by the phase a module is placed in, so the sprints count | tools |
| D13 (V3) | a successful rebuild counts as a repeat only on a day after the first rebuild: `r.day > first` | site |
| D14 | step ids are permanent: the validator's "not numbered in order" warning and the guide's sentence are removed | tools |
| D15 | write probe in `loadLocal()` (site patch); `storage-failed` event from the first failed write (extra patch). `app.js` shows the warning in Task 13 | site, extra |
| D16 | settings per field | extra |
| D17 | `change` compares `stable(doc)` before and after `fn`; unchanged: no stamp, no save, no event, and a document created for the call is removed | extra |
| D18 | own cards are kept one document per month, `own-cards-<yyyy-mm>`, as the diary is; an edit, a rating and a delete act on the document that holds the card | own-cards |
| V9 | `fmtMin(115)` is `1 घंटा 55 मिनट` | extra |
| V14 | `tools/build-index.mjs` maps a raw resource `kind` into the vocabulary: `video course` → `course`, `single video` → `video`, `project` → `code`, `reference` → `docs` | none |

`tests/store.test.mjs` holds: `settings changed on two devices both survive` (D16), `a change that changes nothing leaves no trace` (D17), `a write that fails later is announced once` (D15), `remaining minutes of a module`, `fmtMin` (V9); the fourth patch adds `own cards are kept by the month they were made in` (D18).

- [ ] **Step 1: Run both test files and see them fail**

Run: `node tests/course.test.mjs | head -3; node --test tests/store.test.mjs 2>&1 | tail -8`
Expected: `course.test.mjs: 40 scenarios, 388 assertions: 338 passed, 50 failed`; `# pass 0`, `# fail 5`.

- [ ] **Step 2: Apply the audit's two patches and rebuild the index**

Run: `git apply docs/superpowers/specs/2026-12-23-validated-fixes-site.patch docs/superpowers/specs/2026-12-23-validated-fixes-tools.patch && node tools/build-index.mjs && node tests/course.test.mjs | head -6`
Expected: `385 passed, 3 failed`, all three labelled `[D16]`.

Read every hunk against the table before going on: from here these lines are yours to keep correct. A hunk that no longer applies (a file changed since the patch was made) is written by hand from its rule.

- [ ] **Step 3: Apply the third patch, or write the same from the table; add V14**

Run: `git apply docs/superpowers/specs/2026-12-23-validated-fixes-extra.patch`

V14 has no patch: add the mapping where `tools/build-index.mjs` builds a resource row that has no Hinglish entry, then run `node tools/build-index.mjs`. Today every resource has a Hinglish entry, so `site/data/resources.json` does not change.

- [ ] **Step 4: Apply the fourth patch (D18)**

Run: `git apply docs/superpowers/specs/2026-12-23-validated-fixes-own-cards.patch`

It changes a stored shape, so it also changes the tests that name the document: one assertion of `tests/course.test.mjs`, one test of `tests/store.test.mjs`, and it adds a test. In `views/module.js` it changes the one line that filters `data` events.

- [ ] **Step 5: Run and see everything pass, in three time zones**

Run: `node --test tests/store.test.mjs 2>&1 | tail -8; for z in Asia/Kolkata America/New_York Pacific/Auckland; do TZ=$z node tests/course.test.mjs | sed -n 2p; done; node tests/srs.test.mjs; node tools/validate.mjs`
Expected: `# pass 6`, `# fail 0`; three lines ending `388 passed, 0 failed`; 22,400 matching values; 0 failing files.

- [ ] **Step 6: Commit**

```bash
git add site/js tools site/data/index.json tests
git commit -m "Fix the store and course-logic defects found by the audit"
```

### Task 3: Time model

**Files:**
- Create: `site/js/plan.js`, `tests/plan.test.mjs`
- Modify: `site/js/course.js` (`weeklyMinutes`, `forecast`, `phaseProgress`, `overall`), `site/js/views/home.js` (`WEEKEND_OPTS`, `paceLines`)
- Test data: `tests/fixtures/forecast-reference.json` (exists; written by `python3 tools/build-course-plan.py`; keys `model`, `order`, `firstPass`, `rebuild`, `paces[]`, `cases[]`)

**Interfaces:**
- Consumes: `remaining(mid)` from Task 2; `rebuildDue`, `quizDue`.
- Produces (B5):
  - `plan.js`: `GAPS`, `QUIZ_GAP`, `QUIZ_REPEAT`, `DAILY_FIXED`, `WEEKLY_REVIEW`, `REBUILD_CAP`, `MIN_DAY`, `rebuildEstimate(hours) → minutes`, `dayBudget(d, minutes, days, weekend) → minutes`, `weeklyWork(minutes, days, weekend) → minutes`, `simulate({ order, firstPass, rebuild, minutes, days, weekend, due = [] }) → { finish: { [id]: day }, end: day }` with `due` items `{ day, minutes, id, round }`.
  - `course.js`: `forecast(s = settings(), today = dayKey())` with the shape it has now; `weeklyMinutes(s)` = `weeklyWork(...)`; `rebuildMinutes(mid) → minutes` (`rebuildMin` of the index for a written module, else `rebuildEstimate(hours)`).
  - `home.js`: `WEEKEND_OPTS = [[0, 'नहीं'], [2, '2 घंटे'], [4, '4 घंटे'], [6, '6 घंटे']]`.

- [ ] **Step 1: Write `tests/plan.test.mjs`**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as plan from '../site/js/plan.js';
const { simulate, weeklyWork, rebuildEstimate, dayBudget } = plan;
const ref = JSON.parse(fs.readFileSync(new URL('./fixtures/forecast-reference.json', import.meta.url)));

test('the constants are those of the reference', () => assert.deepEqual({ gaps: plan.GAPS, quizGap: plan.QUIZ_GAP,
  quizMinutes: plan.QUIZ_REPEAT, dailyFixed: plan.DAILY_FIXED, weeklyReview: plan.WEEKLY_REVIEW,
  rebuildCap: plan.REBUILD_CAP, minDay: plan.MIN_DAY }, ref.model));

for (const p of ref.paces) test(`pace ${p.key} reproduces the reference`, () => {
  const r = simulate({ order: ref.order, firstPass: ref.firstPass, rebuild: ref.rebuild, minutes: p.minutes, days: p.days, weekend: p.weekend });
  assert.deepEqual(r.finish, p.finish);
  assert.equal(r.end, p.end);
  assert.equal(weeklyWork(p.minutes, p.days, p.weekend), p.weeklyMinutes);
});
for (const c of ref.cases) test(`case: ${c.name}`, () => {
  const r = simulate({ order: c.order, firstPass: c.firstPass, rebuild: ref.rebuild, minutes: c.minutes, days: c.days, weekend: c.weekend, due: c.due });
  assert.deepEqual(r.finish, c.finish);
  assert.equal(r.end, c.end);
});
test('rebuildEstimate', () => assert.deepEqual([3, 4, 5, 6, 20].map(rebuildEstimate), [25, 30, 40, 45, 45]));
test('dayBudget', () => {
  assert.equal(dayBudget(0, 60, 7, 0), 45);
  assert.equal(dayBudget(6, 60, 7, 0), 15);
  assert.equal(dayBudget(6, 60, 7, 2), 135);
  assert.equal(dayBudget(5, 60, 5, 0), 0);
  assert.equal(dayBudget(0, 20, 7, 0), 10);
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `node --test tests/plan.test.mjs`
Expected: FAIL, cannot find `site/js/plan.js`.

- [ ] **Step 3: Write `site/js/plan.js`**

Port `simulate`, `day_budget`, `weekly_work` and `rebuild_estimate` from `tools/build-course-plan.py` line for line. Keep the order of work inside a day: due repeats sorted by due day and then creation order, then first passes. Whole minutes and whole days only; no floating-point division.

- [ ] **Step 4: Run it and see it pass**

Run: `node --test tests/plan.test.mjs`
Expected: PASS: the constants, 4 paces, 4 cases and the two helpers.

- [ ] **Step 5: Rewrite the scenarios of `tests/course.test.mjs` that encode the old formula**

They are `settings: defaults and the weekly minutes of new work`, `forecast: finish dates from the work still left, at the weekly pace` and `forecast: whole days, exactly`. Keep what each one checks and take the expected numbers from the new model:

- `weeklyMinutes()` at the default pace is 285; for `{ minutes, days, weekend }` it equals `weeklyWork(minutes, days, weekend)`.
- `forecast().mods[id].day` equals `addDays(start, simulate(...).finish[id])` for the same remaining minutes, rebuild minutes and pending repeats; `weeks` is that finish day divided by 7.
- A finished module is `{ weeks: 0, day: today }` wherever it sits in the order. In the scenario `the real course index: totals and the first module` the `[D04]` line becomes exactly that for a finished `p1m1`, and adds: the entry of `s1` is the same before and after `p1m1` is finished.
- `phases[id]` is the latest entry among the phase's modules and `end` the latest of all, so in order they are still the entries of the last module.
- Unchanged in meaning: a start date in the future moves every date and one in the past counts from today; minutes done come off the module.
- `[D10]` becomes: with the real index and a fresh learner at `{ minutes: 60, days: 7, weekend: 2 }`, `diffDays(today, forecast(s).phases.p4.day)` equals pace B's `finish.p4m10` in `tests/fixtures/forecast-reference.json`.
- Added to `the real course index: totals and the first module`: `rebuildMinutes('p1m1')` is the `rebuild.minutes` of its file (45), and for `u`, the first module of `order()` that is not written, `rebuildMinutes(u)` equals `rebuildEstimate(mod(u).hours)`.

Run: `node tests/course.test.mjs | head -3`
Expected: several failed assertions, all in those four scenarios (the code still has the old formula).

- [ ] **Step 6: Wire `course.js` and `home.js` to `plan.js` (B5)**

Run: `node tests/course.test.mjs | head -3 && node tests/smoke/run.cjs --only boot`
Expected: 0 failed; boot passes.

- [ ] **Step 7: Commit**

```bash
git add site/js tests
git commit -m "Add the time model and use it for every forecast"
```

### Task 4: Quiz

**Files:**
- Create: `site/js/quizlogic.js`, `tests/quizlogic.test.mjs`, `tests/smoke/flows/quiz.cjs`
- Modify: `site/js/views/quiz.js`

**Interfaces:**
- Consumes: `quizAttempts`, `addQuizAttempt`, `quizDue`, `explainDraft`, `setExplain`, `setStep`, `saveEntry` (course.js); `session` (core.js, Task 1); `md`, `inline`, `codeBlock` (md.js); quiz item shapes in `tools/authoring/GUIDE.md`.
- Produces: `renderQuiz(body, m) → stop function` (sync); `quizlogic.js` exports `parseNumber`, `gradeNumeric`, `normOutput`, `gradePredict`, `gradeExplain`, `optionOrder` exactly as in B6.1. Saved attempt: `{ score, total, wrong: [question ids] }`: flat (an array is fine, a nested object is not) and without the keys `u` and `day`, which `addQuizAttempt` sets.

- [ ] **Step 1: Write `tests/quizlogic.test.mjs`**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseNumber, gradeNumeric, normOutput, gradePredict, gradeExplain, optionOrder } from '../site/js/quizlogic.js';

test('parseNumber', () => {
  const cases = [['80', 80], ['८०', 80], ['1,50,000', 150000], ['१,५०,०००', 150000], [' 0.2 ', 0.2], ['20%', 20],
    ['-3.5', -3.5], ['80 तस्वीरें', 80], ['अस्सी', null], ['', null], ['1.2.3', null], ['80 से 20', null]];
  for (const [text, want] of cases) assert.equal(parseNumber(text), want, text);
});
test('gradeNumeric uses the tolerance', () => {
  assert.equal(gradeNumeric({ answer: 0.67, tolerance: 0.01 }, '0.666'), true);
  assert.equal(gradeNumeric({ answer: 80, tolerance: 0 }, '81'), false);
});
test('gradePredict ignores trailing spaces and blank edges', () => {
  assert.equal(normOutput('\r\n8 \r\n[1, 2]\n\n'), '8\n[1, 2]');
  assert.equal(gradePredict({ answer: '8' }, ' 8\n'), false);
  assert.equal(gradePredict({ answer: '8' }, '8 \n'), true);
});
test('gradeExplain needs 60% of the rubric', () => {
  assert.equal(gradeExplain({ rubric: ['a', 'b', 'c', 'd'] }, [0, 2]), false);
  assert.equal(gradeExplain({ rubric: ['a', 'b', 'c', 'd'] }, [0, 2, 3]), true);
});
test('optionOrder', () => {
  assert.deepEqual(optionOrder(4, 0), [0, 1, 2, 3]);
  for (let a = 1; a < 7; a++) assert.deepEqual([...optionOrder(4, a)].sort(), [0, 1, 2, 3]);
  assert.deepEqual(optionOrder(4, 3), optionOrder(4, 3));
  for (let a = 1; a < 7; a++) assert.notEqual(optionOrder(4, a).join(), '0,1,2,3');
});
```

- [ ] **Step 2: Run it and see it fail** (`node --test tests/quizlogic.test.mjs`: cannot find the module)

- [ ] **Step 3: Write `site/js/quizlogic.js`**

- [ ] **Step 4: Run it and see it pass**

- [ ] **Step 5: Write the flow `quiz`**

Reads `site/data/modules/p1m1.json` for the answers. `t.go('#m-p1m1-quiz')`; assert the text of `#main` does not contain the first question's `why`; click `#qz-start`; answer every question right except the first `mcq`; for `explain` type any text, open the model answer and tick every rubric box; click `#qz-finish`. Assert: `.score` shows `total - 1` and `total`; `t.store('prog-p1m1').quiz` has one attempt with `wrong` equal to that one question id; the module's `quiz` step is ticked. An explanation of 4,001 characters is cut to 4,000. Reload: the intro lists one earlier attempt. Start a second attempt: the options of the first `mcq` are not in file order. Check two questions, open `#m-p1m1-steps` and come back to `#m-p1m1-quiz`: both are still checked (`session.quiz`, B6.1).

- [ ] **Step 6: Run it, see it fail, write `renderQuiz` (B6.1), run it and see it pass**

Run: `node tests/smoke/run.cjs --only quiz`

- [ ] **Step 7: Commit**

```bash
git add site/js tests
git commit -m "Add the module quiz with grading, attempts and the delayed repeat"
```

### Task 5: Revision

**Files:**
- Modify: `site/js/views/review.js`
- Create: `tests/smoke/flows/review.cjs`

**Interfaces:**
- Consumes: `cardCounts`, `buildQueue`, `rateCard`, `dueWork`, `dueDay`, `settings` (course.js); `preview` (srs.js); `fmtIvl`, `relDay` (core.js).
- Produces: `review(el, route, sameView) → cleanup`. Ids and classes as in B6.3. `rateCard` is called once per queue item: every call counts one card in the day's activity.

- [ ] **Step 1: Write the flow `review`**

State: `srs-p1m1 = { u: 1, on: { u: 1, v: 1 } }`. `t.go('#review')`: `.queues` shows 6 cards (the default daily limit). Click `#rv-show`; the four `.rate button[data-g]` each show an interval text. Rate the first card `1`, the others `3`. After the sixth: the first card comes back with one button `देख लिया` and no rating buttons. Click it: the end summary shows 6 cards and 1 "फिर से". `t.store('srs-p1m1').cards` has 6 entries, each with `due` greater than today's day number. Keyboard: on a fresh state, `Space` shows the answer and `3` rates. With no cards switched on: the page explains how to switch them on and links to `#m-p1m1-cards`.

- [ ] **Step 2: Run it and see it fail** (`node tests/smoke/run.cjs --only review`)

- [ ] **Step 3: Write `review` (B6.3)**

- [ ] **Step 4: Run it and see it pass**

- [ ] **Step 5: Commit**

```bash
git add site/js/views/review.js tests/smoke/flows/review.cjs
git commit -m "Add the revision page: card sessions and due repeats"
```

### Task 6: Diary

**Files:**
- Modify: `site/js/views/journal.js`, `site/js/views/today.js` (defect V1), `site/js/views/module.js` (defect V1, rebuild note)
- Create: `tests/smoke/flows/journal.cjs`

**Interfaces:**
- Consumes: `journalEntries`, `saveEntry`, `deleteEntry`, `saveOwnCard`, `mod`, `order` (course.js); `uiGet`, `uiSet` (store.js); `confirmDialog` (ui/dialog.js).
- Produces: `journal(el, route, sameView) → cleanup`; entry kinds `note`, `error`, `weekly` with the field mapping of B6.6; ui keys `jform` (kind to preselect) and `draft:jn`. Edit and delete pass the `{ id, doc }` that `journalEntries()` returned (`saveEntry` and `deleteEntry` need `doc` to find the month's document).
- Defect V1: a draft is cleared from the `ui` object before the redraw that a save triggers.

- [ ] **Step 1: Write the flow `journal`**

`t.go('#journal')`; type into `#jn-text`, click `#jn-save`: the entry is first in `.entries` and `#jn-text` is empty. Switch to the error kind, fill the three fields, save: the entry shows three labelled parts. Click `इसे card बनाइए`, save the card: `t.store('own-cards-' + month).cards` has one card, where `month` is `dayKey().slice(0, 7)` read in the page (`import('./js/core.js')`). Delete the note: an in-page confirm appears; confirm: the entry is gone and the stored record has `del: 1`. A 4,001-character text is cut to 4,000. `t.go('#today')`: type in `#td-diary`, save: the box is empty and `#journal` lists the text once (defect V1).

- [ ] **Step 2: Run it and see it fail**

- [ ] **Step 3: Write `journal` (B6.6); fix the save order in `today.js` and `module.js`**

- [ ] **Step 4: Run it and see it pass**

- [ ] **Step 5: Commit**

```bash
git add site/js tests/smoke/flows/journal.cjs
git commit -m "Add the diary with error log and weekly review"
```

### Task 7: Library

**Files:**
- Modify: `site/js/views/library.js`, `site/js/labs/kit.js` (defects V6 and V34, the `ready` flag), `site/js/views/module.js` and `home.js` (pass `ready`), `site/css/app.css` (defect V2), `tools/build-index.mjs` (`checked`, `seen`, the link rule)
- Create: `tests/smoke/flows/library.cjs`

**Interfaces:**
- Consumes: `loadResources`, `course.index` (`glossary`, `labs`), `currentModule`, `mod` (course.js); `mountLab` (kit.js); resource fields in the reference, section 7.
- Produces: `resources(el)`, `glossary(el)`, `labs(el)`, `labView(el, route)`, each returning a cleanup.
  - `resources.json` entries carry `checked` (`'YYYY-MM-DD'` or `''`) from `tools/authoring/resource-fixes.json` (`{ <id>: { url?, checked?, note? } }`) and `seen` (true when the registry's `verified_by_search` is true). `url` follows the one rule of spec B3: a fix record's `url` wins, also when empty; then it is blank when it does not start with `https://`, is on `classcentral.com`, or the Hinglish source has a `urlConcern` and the fix record has no `checked`. `urlConcern` itself and the `note` of a fix record are not written to `resources.json`. `tools/build-course-plan.py` already follows this rule, so `docs/resources.md` does not change.
  - `mountLab(id, el, opts)` imports the lab's file only when `opts.ready` is true; otherwise it draws "यह lab अभी तैयार नहीं है।" and requests nothing. `labOpener(id, title, ready)` passes the flag on. `labView`, `module.js` and `home.js` give the `ready` of the lab's entry in `course.index.labs`.
- Defect V2: `.resrow` and `.inl` are styled wherever they appear. Defect V6: a lab whose file arrives after its root was removed is stopped at once and never mounted. Defect V34: when the import of a ready lab fails, `mountLab` reports it with `console.warn` and the slot reads "यह lab खुल नहीं पाया।" with a retry button.

- [ ] **Step 1: Write the flow `library`**

Reads `site/data/resources.json` and `site/data/index.json` for expected counts. `#resources`: the visible count equals the file's length; choosing the Hinglish language filter shows exactly the entries with `lang === 'hinglish'`; typing a title's first word into `#rs-q` shows that entry; every resource with an empty `url` shows its search phrase and no link (today 17: the entries with a `urlConcern` and no `checked` date); one with `checked` shows "Link का पता जाँचा गया: " and the date, one with `seen` and no `checked` shows "Search में दिखा था; link का पता अभी जाँचा नहीं गया", one with neither shows "Link अभी जाँचा नहीं गया"; every resource with a link also shows "न खुले तो यह खोजिए:" with its `search` phrase and a Copy button; no entry of the file has a `urlConcern` key. Reload: the filter is still set. `#glossary`: typing `gradient` into `#gl-q` leaves at least one entry and each visible entry contains the word; a letter button scrolls without changing `location.hash`. `#labs`: 17 entries. `#lab-first-model` with the index as built (no lab is ready before Task 14): the slot reads "यह lab अभी तैयार नहीं है।" and no request for `js/labs/lab-first-model.js` was made. Then serve that file through `page.route` 400 ms late with the stub `export const model = {}; export function mount() { window.__mounted = 1; return () => { window.__stopped = 1; }; }`, and `data/index.json` with that lab marked `ready`: `#lab-first-model` then at once `#today`, wait one second: `window.__mounted` is undefined and there is no `.lab` element in the document (V6). With a lab file of one `ready` lab answered by a script that throws (`page.route`; in this task mark the lab ready by serving a changed `index.json` the same way): the slot shows the retry button (V34).

- [ ] **Step 2: Run it and see it fail**

- [ ] **Step 3: Write the four views (B6.4); fix V2, V6 and V34 and add the `ready` flag in `kit.js` and its three callers; in `tools/build-index.mjs` write `checked` and `seen`, apply the link rule and leave `urlConcern` out; rebuild the index**

- [ ] **Step 4: Run it and see it pass**

- [ ] **Step 5: Commit**

```bash
git add site tools/build-index.mjs tests/smoke/flows/library.cjs
git commit -m "Add resources, glossary and labs pages"
```

### Task 8: Article pages

**Files:**
- Create: `site/data/pages/method.json`, `site/data/pages/tools.json`, `tests/smoke/flows/pages.cjs`
- Modify: `site/js/views/pages.js`, `tools/validate.mjs`

**Interfaces:**
- Consumes: `loadPage(name)` (course.js); `md`, `inline` (md.js); `docs/course-plan.md` sections 4, 5, 6, 12 (method) and 10 (tools).
- Produces: `article(el, route, name) → cleanup`; page files in the shape of B3; `node tools/validate.mjs` also checks every `site/data/pages/*.json`: required keys, block types `h | md | table | note`, table rows as wide as `head`, `updated` as `YYYY-MM`, every `res:` id present in the registry.

- [ ] **Step 1: Add the page check to `tools/validate.mjs` and run it on a page file with a wrong block type**

Expected: FAIL naming the file and the block.

- [ ] **Step 2: Write `method.json` and `tools.json`**

Rewrite the plan's sections for the site, in the voice rules: no durations or finish dates (link to `#roadmap` and `#prefs` instead); every price with "दिसंबर 2026 तक"; the tools table and the order of paid purchases as `table` blocks; the five tutor rules word for word.

- [ ] **Step 3: Write the flow `pages`**

`#method`: an `h1`, at least five section headings, the five rules as an ordered list. `#tools`: at least one `table` with a header row. Answer `data/pages/method.json` with 404 through `page.route` (the flow lists `/data\/pages\//` in `allow`): the view shows the error note with a retry button, not an empty page.

- [ ] **Step 4: Run, see it fail, write `article` (B6.5), run and see it pass; run `node tools/validate.mjs`**

- [ ] **Step 5: Commit**

```bash
git add site tools/validate.mjs tests/smoke/flows/pages.cjs
git commit -m "Add the method and tools pages"
```

### Task 9: Settings, backup and reset

**Files:**
- Modify: `site/js/views/prefs.js`
- Create: `tests/smoke/flows/prefs.cjs`

**Interfaces:**
- Consumes: `settings`, `setSettings` (course.js); `paceLines`, `seg`, `MIN_OPTS`, `DAY_OPTS`, `WEEKEND_OPTS` (home.js); `exportAll`, `importAll`, `wipeAll`, `resetAt` (store.js); `applyTheme` (app.js); `cap` (caps.js); `confirmDialog` (ui/dialog.js); `status`, `problem`, `retry` (sync.js: until Task 12 the placeholder file exports `status() → 'local'`, `problem() → null` and a `retry()` that does nothing). Before coding the backup, read `describe_capabilities` for `downloads` with types.
- Produces: `prefs(el, route, sameView) → cleanup`; ids `#pf-export`, `#pf-import`, `#pf-reset`.

- [ ] **Step 1: Write the flow `prefs`**

State: one ticked step in `prog-p1m1`. `#prefs`: choose 2 hours a day; `t.store('meta').settings.minutes.v` is 120 and the pace lines change. Choose the dark theme: `<html data-theme="dark">`. The day control offers exactly 5, 6 and 7. `#pf-export` (no `downloads` capability in the test): a read-only text area holds JSON with `"app":"ai-sadhana"`. Paste it into the import box, import and confirm: the message is "इस backup में कुछ नया नहीं था।" `#pf-reset`: the confirm button is disabled until `मिटाओ` is typed; confirm: the step is no longer ticked, `t.store('meta').reset.at` is above 0 and `t.store('meta').settings` has no `minutes`. Import the same text again: the message says how many documents were read, and the step is ticked again. Pasting `{"x":1}` shows "यह AI साधना का backup नहीं लगता।" The page holds one `claude-share` element.

With `claude` set to a fake whose `use('downloads')` resolves `{ save }` (B4, Backup): `save` resolving `{ status: 'saved' }` after 300 ms: `#pf-export` is disabled while it is pending, the fake got a `filename` matching `/^ai-sadhana-backup-\d{4}-\d{2}-\d{2}\.json$/` and the backup as `data`, and the page says the file was handed over. `save` rejecting `{ code: 'host_unavailable' }`: the text area with a Copy button, the line that starts "इस app में file save नहीं हो सकती", and `#pf-export` is disabled or gone. `save` rejecting `{ code: 'declined' }`: no text area and no message.

- [ ] **Step 2: Run it and see it fail**

- [ ] **Step 3: Write `prefs` (B6.7, B4 Backup)**

- [ ] **Step 4: Run it and see it pass**

- [ ] **Step 5: Commit**

```bash
git add site/js/views/prefs.js tests/smoke/flows/prefs.cjs
git commit -m "Add settings with backup, import and reset"
```

### Task 10: Search

**Files:**
- Modify: `site/js/views/search.js`
- Create: `tests/search.test.mjs`, `tests/smoke/flows/search.cjs`

**Interfaces:**
- Consumes: `course.index`, `loadResources` (course.js); `norm` (core.js).
- Produces: `search(el, route, sameView) → cleanup`; pure `find(query, { index, resources }) → [{ key: 'modules' | 'steps' | 'glossary' | 'resources' | 'labs', total, hits: [{ title, sub, href }] }]` with at most 20 hits a group, groups without hits left out.

- [ ] **Step 1: Write `tests/search.test.mjs`**

```js
import './shim.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { find } from '../site/js/views/search.js';
const data = { index: JSON.parse(fs.readFileSync('site/data/index.json')), resources: JSON.parse(fs.readFileSync('site/data/resources.json')) };

test('every word must occur; title matches come first', () => {
  const g = find('gradient descent', data).find((x) => x.key === 'glossary');
  assert.ok(g && /^gradient descent/i.test(g.hits[0].title));
});
test('a module id finds the module', () => assert.equal(find('p4m8', data)[0].hits[0].href, '#m-p4m8'));
test('case, spacing and Devanagari are handled', () => {
  assert.deepEqual(find('  TOKEN ', data).map((x) => x.key), find('token', data).map((x) => x.key));
  assert.ok(find('पहला', data).some((x) => x.key === 'modules'));   // a word of seven module titles
});
test('nothing found gives an empty list', () => assert.deepEqual(find('zzqqxx', data), []));
test('groups are capped at 20 and report the total', () => {
  for (const g of find('a', data)) { assert.ok(g.hits.length <= 20); assert.ok(g.total >= g.hits.length); }
});
```

`course.js` and `store.js` need a browser at import time (`core.js` does not), so this test file and `tests/tutor.test.mjs` load `./shim.mjs` first. `find` reads nothing but its arguments.

- [ ] **Step 2: Run it and see it fail; write `find`; run it and see it pass**

- [ ] **Step 3: Write the flow `search`** (`#sr-q` typed `token`: at least two groups in `.hits`; clicking the first hit changes the route; `zzqqxx`: "कुछ नहीं मिला"; reload keeps the query) **and the view (B6.8); run and see it pass**

- [ ] **Step 4: Commit**

```bash
git add site/js/views/search.js tests
git commit -m "Add search over modules, glossary, resources and labs"
```

### Task 11: Tutor

**Files:**
- Modify: `site/js/views/tutor.js`
- Create: `tests/tutor.test.mjs`, `tests/smoke/flows/tutor.cjs`

**Interfaces:**
- Consumes: `cap('sample')` (caps.js); `copyText`, `toast`, `session` (core.js); `saveEntry` (course.js); module fields `tutorPrompts`, `title`, `outcomes`, `concepts[].term`, `concepts[].oneLine`, `kind`.
- Produces: `renderTutor(body, m) → stop function`; pure `tutorMode(m, hasSample) → 'closed' | 'chat' | 'prompts'` and `buildMessages(m, history, question) → [{ role, content }]` (B8: the first message is a `user` turn with the role, the five rules as instructions and the module context; then at most the last 20 messages of `history`, and of those only as many of the newest as fit in 30,000 characters; then the question as the last `user` turn). Both read nothing but their arguments. The conversation is kept in `session.tutor = { mid, turns }`.

- [ ] **Step 1: Before writing code, call the artifact server's `describe_capabilities` for `sample` with types**

`sample` has no system prompt and no `system` role. `buildMessages` returns `[{ role: 'user', content: preface }, ...history, { role: 'user', content: question }]`: two `user` turns in a row are allowed and are read as one, and the preface turn is never dropped when old turns are. Where the types differ from B8, follow them and correct B8 in the same commit.

- [ ] **Step 2: Write `tests/tutor.test.mjs`**

```js
import './shim.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { tutorMode, buildMessages } from '../site/js/views/tutor.js';
const m = JSON.parse(fs.readFileSync('site/data/modules/p1m1.json'));

test('checkpoints are closed', () => assert.equal(tutorMode({ kind: 'checkpoint' }, true), 'closed'));
test('chat needs the capability', () => {
  assert.equal(tutorMode(m, true), 'chat');
  assert.equal(tutorMode(m, false), 'prompts');
});
test('the preface never carries quiz answers', () => {
  const text = JSON.stringify(buildMessages(m, [], 'loss क्या है?'));
  for (const q of m.quiz) for (const secret of [q.why, q.model]) if (secret) assert.ok(!text.includes(secret.slice(0, 40)));
  assert.ok(text.includes(m.title));
});
test('the conversation ends on the question', () => {
  const msgs = buildMessages(m, [{ role: 'user', content: 'a' }, { role: 'assistant', content: 'b' }], 'c');
  assert.deepEqual(msgs.at(-1), { role: 'user', content: 'c' });
});
test('old turns go, the preface stays', () => {
  const history = Array.from({ length: 60 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: 'x'.repeat(100) + i }));
  const msgs = buildMessages(m, history, 'c');
  assert.equal(msgs[0].role, 'user');
  assert.equal(msgs[0].content, buildMessages(m, [], 'c')[0].content);
  assert.ok(msgs.length <= 22);
  assert.equal(msgs.at(-2).content, history.at(-1).content);
  const long = buildMessages(m, history.map((t) => ({ ...t, content: 'y'.repeat(5000) })), 'c');
  assert.ok(long.slice(1, -1).reduce((n, t) => n + t.content.length, 0) <= 30000);
});
```

- [ ] **Step 3: Run it, see it fail, write the two functions, run and see it pass**

- [ ] **Step 4: Write the flow `tutor`**

Without `window.claude`: `#m-p1m1-tutor` shows `.contract` with five rules and `.prompts` with as many items as `m.tutorPrompts`, each with a Copy button; there is no `#tu-input`. With `claude` set to a fake whose `use('sample')` resolves a function that waits 300 ms, calls `opts.onText({ text: 'नम', delta: 'नम' })`, then `opts.onText({ text: 'नमस्ते', delta: 'स्ते' })`, and resolves `{ text: 'नमस्ते', truncated: false }`: the line "गुरु के जवाब आपके Claude plan की usage में गिने जाते हैं।" stands above `#tu-input`; type into `#tu-input`, click `#tu-send`: `.msg.me` holds the question, `.msg.ai` first reads "गुरु सोच रहे हैं…" and then exactly `नमस्ते` (the whole text is assigned, not appended); the fake records that `opts.cache` was `false` and that the first message's role was `user`. Open `#m-p1m1-steps` and come back: both messages are still there (`session.tutor`).

Fakes that reject (B8), each on a fresh page:

- `{ code: 'rate_limited', message: 'x' }`: the line "बहुत जल्दी-जल्दी सवाल हो गए। एक मिनट रुकिए।", `#tu-send` is disabled, no `.msg` is left and `#tu-input` holds the question again.
- `{ code: 'rate_limited', reason: 'usage_limit' }`: the line that starts "आपके Claude plan की सीमा", and `#tu-send` stays enabled.
- `{ code: 'not_granted' }`: the chat is removed and the prompts stay.
- after `opts.onText({ text: 'नम' })`, `{ code: 'refused' }`: `.msg.ai` no longer holds `नम`, and the line "गुरु इस सवाल का जवाब नहीं दे पाए; सवाल बदलकर पूछिए।" shows.
- a fake that rejects `{ code: 'cancelled', text: 'नम' }` when `opts.signal` aborts: pressing Stop leaves `नम` as the reply and shows no error line.
- a resolve with `{ text: 'नम', truncated: true }`: the line "जवाब बीच में कट गया; छोटा सवाल पूछिए।" follows the reply.
- `{ code: 'prompt_too_large' }`, the flow's `claude` also carrying `hot: { data: { session: { tutor: { mid: 'p1m1', turns: <10 turns of { role, content }> } } }, snapshot() {} }`: the tab opens with the 10 turns; after the rejected question `session.tutor.turns` (read through `import('./js/core.js')`) has 6, the line that starts "बातचीत लंबी हो गई थी" shows, and `#tu-input` holds the question.
- `{ code: 'boom', text: 'नम' }`: the reply `नम` stays, marked "अधूरा", with the line "गुरु का जवाब नहीं आ पाया। थोड़ी देर बाद फिर पूछिए।"

In no case does the fake get a second call without a click.

- [ ] **Step 5: Run it, see it fail, write `renderTutor` (B8), run and see it pass**

- [ ] **Step 6: Commit**

```bash
git add site/js/views/tutor.js tests
git commit -m "Add the tutor: rules, ready prompts and the in-page chat"
```

### Task 12: Sync with the artifact's database

**Files:**
- Modify: `site/js/sync.js`, `site/js/app.js` (rail status), `site/js/views/prefs.js` (status block), `tests/shim.mjs` (`w.load`)
- Create: `tests/fake-db.mjs`, `tests/sync.test.mjs`, `tests/smoke/flows/sync.cjs`

**Interfaces:**
- Consumes: `cap` (caps.js, Task 1); `setRemote`, `adopt`, `merge`, `stable`, `prune`, `resetAt`, `docIds`, `peek`, `uiGet`, `uiSet` (store.js); the `db` and `user` capability types. Three facts about them: `adopt()` does not mark a document for upload, so sync compares the merged document with the server's copy (`stable()`) to decide whether to write; `meta` is merged before any other document, and `prune(doc, resetAt())` follows every merge; merging is last-writer-wins on device clocks.
- Produces: `initSync(deps = {}) → Promise<void>` where `deps` may replace `cap`, `setTimeout`, `clearTimeout` and `online` (an event target) for tests; `status() → 'local' | 'saving' | 'synced' | 'error'`; `problem() → null | { kind: 'unreachable' | 'too-big' | 'full' | 'stopped', doc? }`; `retry()`; `bus` event `sync` on every change of either. All of B4's steps 1 to 8: one listener on the collection, no write before a snapshot from the server, at most 4 writes in flight.

- [ ] **Step 1: Read the capability documentation**

Call `guide` (topic `pages`) and `describe_capabilities` for `db` and `user` with types. Where they differ from B4, follow them and correct B4 in the same commit. Write `tests/fake-db.mjs`: `makeFake({ id = 'u1' } = {}) → { db, user, ...controls }` with the method names and shapes of the real ones. `db.collection(path)` gives `onSnapshot(next, error) → unsubscribe` and `doc(id).set(data) → Promise`; a path that is not `data/users/<id>` throws, as the real builder does for a wrong segment count. A collection snapshot is `{ docs, docChanges(), metadata: { fromCache } }`; each of `docs` is `{ id, exists, data() }` with `exists` a boolean and `data()` frozen. `user.id() → Promise<string | null>`. Test controls: `fake.delay(ms)` (holds back the first server snapshot), `fake.cacheOnlyFirst()` (an empty snapshot with `fromCache` true comes before the server's), `fake.failNextWrite(n, code = 'unavailable')`, `fake.endListener(error)`, `fake.remoteSet(docId, data)` (a change from another device, delivered as a server snapshot), `fake.noIdentity()` (`user.id()` resolves `null`), `fake.listeners` (how many are open), `fake.writes` (a log) and `fake.maxInFlight`. The file imports nothing, so the `sync` flow can load it in the page.

`tests/shim.mjs` gets one addition: `w.load(file) → Promise<module>` imports `site/js/<file>` into that world (with the world's own copies of `store.js` and `core.js`) and counts the window and document listeners registered during the import as the world's, so that `w.fire()`, `sleepTab(w)` and `closeTab(w)` reach them. For that reason `sync.js` registers its `pagehide` and `visibilitychange` listeners when it is imported, not inside `initSync()`. A test starts with `const w = await world(); const sync = await w.load('sync.js'); await sync.initSync({ cap: ... })`.

- [ ] **Step 2: Write `tests/sync.test.mjs`**

One test per line; each builds a `world()` and a fake database:

```js
test('no host', ...)                      // cap resolves null → status 'local'; fake.writes is empty
test('no identity', ...)                  // noIdentity → 'local'; no listener is opened and nothing is written
test('a late capability is still used', ...)         // deps.cap gives null for the timed call and the capability, later,
                                          // for cap(name, Infinity) → 'local' first, then sync runs
test('one listener for everything', ...)  // 30 local documents → fake.listeners is 1, on 'data/users/u1'
test('no write before the first server snapshot', ...)  // local change while the snapshot is held back → fake.writes
                                          // is empty until it comes
test('a cached snapshot is not trusted', ...)        // cacheOnlyFirst → nothing is written after the cached snapshot; the
                                          // local documents are written after the server's
test('both sides are merged', ...)        // local has step s1, remote has s2 → store has both; the write holds both
test('offline on both sides', ...)        // devices A and B each tick a different step and log minutes on the same day, and
                                          // each changes a different setting, then sync in turn → both ticks and both
                                          // settings are there and activity(day).min is the sum
test('an empty device erases nothing', ...)          // B has no own cards and calls deleteOwnCard('x'); after sync A still has its cards
test('own cards of two months sync as two documents', ...)  // cards made on 31 December and 1 January → writes to
                                          // own-cards-2026-12 and own-cards-2027-01, one card each
test('a reset reaches a stale device', ...)          // remote meta.reset.at newer than B's records → after sync B has none of them
test('a reset does not write every document at once', ...)  // 40 documents dirty → fake.maxInFlight is at most 4
test('frozen snapshot data never breaks a later change', ...)  // adopt from the fake, then setStep → no throw
test('the server never answers', ...)     // only a cached snapshot comes → 'saving', then 'error' with problem().kind
                                          // 'unreachable' after 10 s; nothing written; still one listener; a server
                                          // snapshot then → 'synced' and problem() is null
test('a listener that ends is opened again', ...)    // endListener({ code: 'unavailable' }) twice → 'error'; timers advance
                                          // 5 s, then 15 s → a third listener and 'synced'
test('a terminal code is not retried', ...)          // endListener({ code: 'revoked' }) → problem().kind 'stopped'; after
                                          // 10 minutes still no new listener; retry() opens one
test('a failed write is tried once more, then waits', ...)  // failNextWrite(2) → two attempts and no third before the
                                          // 15 s back-off, unless remoteSet brings a server snapshot
test('a server that recovers silently gets what is waiting', ...)  // failNextWrite(4) and nothing else happens →
                                          // the documents are sent again by the timer, 'synced'
test('hiding the page and coming back to it send what is waiting', ...)
test('a clock that is behind does not undo a later edit', ...)  // the same for an un-tick, for work after an erase
                                          // made elsewhere, and for an erase on the slow device
test('one write in flight per document', ...)        // three quick changes → writes to that document never overlap; the last holds all three
test('waiting writes go out when the page is hidden', ...)  // a change, then sleepTab(w) before the debounce → the
                                          // write is in fake.writes
test('dirty documents survive a reload', ...)        // change, reload before the debounce → the write is sent after initSync
test('a document over the size cap is not sent', ...) // a diary month of Devanagari text: under 250,000 characters, over
                                          // 250,000 UTF-8 bytes → not in fake.writes; problem() is { kind: 'too-big',
                                          // doc }; a change to another document is still written
```

The flow `sync` runs the same code in the browser, through `caps.js`. It serves `tests/fake-db.mjs` at `/__fake-db.mjs` with `page.route`, and its `claude` script is `window.claude = { use: (n) => import('/__fake-db.mjs').then((m) => (window.__fake ||= m.makeFake())[n] || null) }`. Tick a step of `p1m1`: within 3 seconds the rail's `#sync` has `data-s="synced"` and `window.__fake.writes` holds a write to `prog-p1m1`. Then `window.__fake.endListener({ code: 'revoked' })`: the rail reads "Sync रुका है" and `#prefs` shows the line that starts "Sync रुक गया है".

- [ ] **Step 3: Run them and see them fail** (`node --test tests/sync.test.mjs`; `node tests/smoke/run.cjs --only sync`)

- [ ] **Step 4: Write `sync.js` (B4); show the status in the rail, and the status with its problem line in Settings**

- [ ] **Step 5: Run them and see them pass; run the whole suite**

Run: `npm test && node tests/smoke/run.cjs`
Expected: all pass; in every flow but `sync` the rail reads "सिर्फ़ इस browser में सहेजा जा रहा है"।

- [ ] **Step 6: Commit**

```bash
git add site/js tests
git commit -m "Sync learner data with the artifact's database, with the browser copy as cache"
```

### Task 13: Shell and existing views

**Files:**
- Modify: `site/index.html`, `site/js/app.js`, `site/js/core.js`, `site/js/md.js`, `site/js/views/today.js`, `home.js`, `module.js`, `roadmap.js`, `site/css/app.css`
- Create: `site/js/boot-guard.js`, `tests/smoke/flows/shell.cjs`, `storage-blocked.cjs`, `today.cjs`, `today-nothing-written.cjs`, `module.cjs`

**Interfaces:**
- Consumes: `currentModule`, `nextSteps`, `forecast`, `journalEntries` (course.js); `confirmDialog` (ui/dialog.js).
- Produces: the behaviour of B6.9 and these fixes:

| id | rule after the fix |
|---|---|
| V4 | each `render()` has a serial number; a view that finishes after a newer render started is cleaned up at once and its cleanup is not kept |
| V5 | a short day shows cards (10 minutes) and diary (5 minutes); the step row is marked optional and adds no minutes |
| V7 | after a route change (not on `sameView`): `document.title = '<h1 text> | AI साधना'`, focus on `#main` |
| V8 | the onboarding dialog starts from the home calculator's values (ui key `pace`) only while `settings().onboarded` is not set; afterwards from saved settings |
| D15 | `app.js` shows the storage warning toast also when `bus` emits `storage-failed` (a write that starts to fail after start), once |
| V36 | the router's error page reads "यह page खुल नहीं पाया।" with a retry button for any exception a view throws; it no longer says that the course file failed to load |
| V9 | `.seg` inside `.field` keeps its natural width |
| V10 | `.concept:first-of-type` carries the top bar (`:first-child` never matched) |
| V11 | `.pace-out li > b` is the only `nowrap` rule there; `#home` has no sideways scroll at 320 px |
| V12 | `ul.md` and `ol.md` get the same spacing as `.md ul` and `.md ol` |
| V13 | the unused import `course` is gone from `today.js` |
| caps | in `module.js`: a rebuild note is cut at 1,000 characters and each side of an own card at 600 (`maxlength` on the fields and a cut before saving) |
| V15 to V33 | as the rows of B14 say (V34 is in Task 7, V35 in Task 1); `2026-12-23-audit-candidate-fixes.md` (next to the spec) holds a tried replacement for V15, V16, V17, V19, V20, V21, V22, V25, V28 (the `hashchange` part), V30 (as an inline handler: use `boot-guard.js` instead) and V31 |

- [ ] **Step 1: Write the flows**

`shell`: at 320 px wide, `#home` has `document.documentElement.scrollWidth <= 320` (V11). `#roadmap` then `#today`: `document.title` starts with the page's `h1` text and `document.activeElement.id` is `main`. Call `location.hash = '#m-p1m1'` twice within one frame, then leave: ticking a step afterwards fires no listener of the left view (count `data` handlers through a test hook on `bus`).

`storage-blocked`: with `localStorage.setItem` made to throw (the flow's `init`), the site boots, a toast says progress is not being saved in this browser, and ticking a step works for the session. Second run: storage works at start, then `Storage.prototype.setItem` is made to throw through `page.evaluate`; after the next tick the same toast appears, and only once for two ticks.

`today-nothing-written`: the state is built from `site/data/index.json`: for every module with `ready: true`, every step ticked (`prog-<id>.steps.<step id> = { u: 1, d: 1, t: <the step's minutes>, day: '2026-12-01' }`). Today names the next module (`mod(currentModule())`, not written) and says it is not written yet, offers `#review`, and shows no step row.

`today`: on a Saturday (clock set through `page.clock`) with no `weekly` entry: a 30-minute weekly-review row links to `#journal`; after a `weekly` entry is saved it is gone. Short day: the rows add up to 15 minutes. An unwritten module page (`#m-p2m1`) shows the date the learner would reach it.

`module`: on `#m-p1m1-about` scrolled to the end, press "पहला कदम खोलिए": the top of `.mtabs` is inside the viewport (V16). From `#m-p1m1-concepts` scrolled to 3,000 px go to `#roadmap`: `scrollY` is 0 in the first frame after the view is drawn (V17). `#m-p1m1-nonsense` ends with a hash that names the tab shown, and `history.length` is what it was before (V29). At 400 px `.mtabs` is one row: its height is under 60 px (V33). Log a rebuild with the "खुद बनाओ" step not ticked: the toast is "Rebuild दर्ज हुआ।" and the note field is empty (V15, V1). Press the cards button with the keyboard: `document.activeElement` is the same button after the redraw (V27). Open a glossary term, then change the hash: no `.pop` is left (V28). With the clock 8 days ahead of a due rebuild the line reads "दिन से बाक़ी" (V32).

`shell` also (its `allow` is `[/fonts\.googleapis\.com/, /js\/views\/quiz\.js/]`, since it fails these requests on purpose): with the fonts host blocked (`page.route('**/fonts.googleapis.com/**', (r) => r.abort())` and, in a second run, a route that answers after 6 s) `#boot` is gone within 2 s (V18). With `js/views/quiz.js` answered by 404, `#boot-msg` reads "Site की एक file load नहीं हुई। Page दोबारा खोलकर देखिए।" (V30). At 1280 px the `h1` of `#home` has at most two lines: its height is under 2.6 times its line height (V19). At 1280 px the rail holds a theme button and pressing it changes `data-theme` (V24). In the dark theme the tick of a ticked step has a contrast of at least 4.5 to 1 against its box (V23; compute it from the two computed colours).

- [ ] **Step 2: Run them and see them fail**

- [ ] **Step 3: Apply B6.9 and the table**

- [ ] **Step 4: Run them and see them pass; run the whole suite**

- [ ] **Step 5: Commit**

```bash
git add site tests/smoke/flows
git commit -m "Fix shell and view defects; handle unwritten modules on Today"
```

### Task 14: Labs for the first release

**Files:**
- Create: `site/js/labs/lab-first-model.js`, `lab-tokenizer.js`, `lab-pixels.js`, `lab-overfit.js`, `lab-neuron.js`, `lab-nn-playground.js`, `tests/labs.test.mjs`, `tests/smoke/flows/labs.cjs`
- Test data: `tests/fixtures/labs-reference.json` (exists; `python3 tools/build-lab-fixtures.py` writes it and states the rule behind each number)

**Interfaces:**
- Consumes: the lab toolkit `ctx` (reference, section 3, labs/kit.js).
- Produces: each file exports `mount(root, ctx)` and `model` with the functions of B7. `tests/labs.test.mjs` skips labs whose file does not exist and fails for a lab file without a fixture check.

- [ ] **Step 1: Write `tests/labs.test.mjs`**

A helper `near(a, b, tol = 1e-6)` compares numbers and nested arrays. One test per lab, each feeding the fixture's inputs to `model` and comparing with the fixture's outputs. For the six labs of this task:

```js
// lab-first-model: W = zero matrix of chars.length squared; run step() 400 times with lr from the fixture;
//   for every [n, loss] in loss_before_step: near(loss recorded before step n, loss)
// lab-tokenizer: utf8(text) and codePoints(text) for every utf8 case; bpeTrain(utf8(text), merges) → { ids, table } for every bpe case
// lab-pixels: stats(gray) → { mean, min, max }; threshold(gray, t) → out
// lab-overfit: for every fit: near(polyfit(xs, ys, degree), coeffs, 1e-6); near(mse(xs, ys, coeffs), fit.mse, 1e-6)
// lab-neuron: sigmoid(z) for every pair; out(w, b, x) for every case
// lab-nn-playground: forward(net, X) → { hidden, p }; lossGrads(net, X, y) → { loss, grads };
//   lossGrads(sgdStep(net, grads, lr), X, y).loss → loss_after_one_step
```

- [ ] **Step 2: Run it and see it fail for the first lab; write that lab's `model`; run and see it pass; repeat for the six**

- [ ] **Step 3: Write each `mount` (B7: what the learner does and sees; three `tryThis` items, the last a prediction)**

- [ ] **Step 4: Write the flow `labs`**

For each built lab: open `#<lab id>`; a canvas or table is present; moving the first slider with the keyboard changes a readout; no animation runs when the page is opened with reduced motion; at 320 px wide nothing overflows the page (`document.documentElement.scrollWidth <= 320`). `#home` shows the hero lab once `lab-first-model` exists.

- [ ] **Step 5: `node tools/build-index.mjs` (flips `ready`), run `npm test` and the smoke suite, commit**

```bash
git add site tests
git commit -m "Add the six labs used by Phase 0 and 1"
```

### Task 15: Content for Phase 0 and 1

**Files:**
- Create: `site/data/modules/p0m1.json`, `p0m2.json`, `p0m3.json`, `s1.json`, `p1m2.json`, `p1m3.json`, `p1m4.json`, `p1m5.json`, `p1m6.json`; `tools/check-ids.mjs`; `tools/authoring/published-ids.json`
- Modify: `site/data/index.json` (generated)

**Interfaces:**
- Consumes: `tools/authoring/GUIDE.md`, `python3 tools/authoring/brief.py <id>`, `node tools/validate.mjs <file>`, `python3 tools/check_quiz_code.py <file>`, `site/data/modules/p1m1.json` as the worked example. A starting script for running writers and reviewers in parallel is in `tools/authoring/workflows/`.
- Produces: nine module files that pass every check; `node tools/check-ids.mjs` (compares the ids in `site/data/modules/` with `published-ids.json`; exits 1 when a listed module, step, concept, card or quiz id is missing; prints, without failing, each id whose stored text differs from the file (step title, card front, question prompt, concept title), so the writer confirms it is the same item reworded and not a reused id; `--write` rewrites the list and is run only in Task 18). Ids are permanent (spec B3): an item added to a published module takes the next unused number wherever it is placed, and since Task 2 the validator no longer warns about ids out of reading order.

- [ ] **Step 1: Write `tools/check-ids.mjs` and test it**

Run: `node tools/check-ids.mjs --write`, delete one card from a copy of `p1m1.json` in a temporary folder, run `node tools/check-ids.mjs --modules <that folder>`.
Expected: exit 1 naming the missing card id. Then, in a fresh copy, change one step title: exit 0, and that step id is listed as reworded. Restore `published-ids.json` to an empty list until Task 18.

- [ ] **Step 2: For each module, in course order, run the pipeline of spec B11**

Writer and reviewer are different agents; the reviewer gets the file and the guide, not the writer's reasoning. The reviewer's report lists: quiz answers it disagreed with; claims it could not confirm, with the source it tried; `part` pointers it could not find; voice-rule breaks; steps whose minutes look wrong. A module is done when the reviewer has no open finding and both checkers pass.

Run per module: `node tools/validate.mjs site/data/modules/<id>.json && python3 tools/check_quiz_code.py site/data/modules/<id>.json`
Expected: `ok` with 0 errors; every `predict` snippet prints its stated answer.

- [ ] **Step 3: Build and test**

Run: `node tools/build-index.mjs && python3 tools/build-course-plan.py && npm test && node tests/smoke/run.cjs`
Expected: the index reports 10 written modules; the second command refreshes `tests/fixtures/forecast-reference.json`, because a written module brings its own rebuild minutes; then one scenario of `tests/course.test.mjs` fails, `the real course index: totals and the first module`, because it pins the data of the day it was written (one written module). Rewrite its second half for the new data and run again: `currentModule()` is `order()[0]`; `nextSteps(45)` starts with that module's first step; after `doAll` over every written module `nextSteps(45)` is `[]` and `mod(currentModule()).ready` is false; the `p1m1` lines (14 steps, 355 minutes, 12 cards) stay only if the review left that module as it is. Expected then: all tests pass. Extend the `boot` flow to open every written module and each of its tabs.

- [ ] **Step 4: Read-through as the learner**

A fresh agent, told only that it is a beginner with no coding background who reads Hinglish, reads `p0m1` to `p1m2` in the running site (screenshots at 390 px) and reports every term used before it is explained and every step it could not follow. Fix the findings.

- [ ] **Step 5: Commit** (one commit per module is fine)

```bash
git add site/data tests docs tools/check-ids.mjs tools/authoring/published-ids.json
git commit -m "Write the modules of Phase 0 and 1"
```

### Task 16: Resource links for Phase 0 and 1

**Files:**
- Create: `tools/authoring/resource-fixes.json`, `tools/check-resources-checked.mjs`
- Modify: `site/data/resources.json` (generated), `docs/resources.md` (generated)

**Interfaces:**
- Consumes: `site/data/resources.json` (`mods`, `url`, `search`); `tools/authoring/resources.hi/part*.json` (`urlConcern`); web search and fetch.
- Produces: `node tools/check-resources-checked.mjs p0 p1` exits 1 listing every resource used by those phases that has no record in `tools/authoring/resource-fixes.json`, each with its address or search phrase and, where its source entry has one, the `urlConcern` text. A record is `{ "checked": "<date>" }`, `{ "url": "<corrected>", "checked": "<date>" }` or `{ "url": "", "note": "<why>" }`; a `checked` that is not a real day from 2026-12-01 up to today, an address without a proper host (labels with a dot between them) or with spaces or invisible characters, or an empty `url` without a note does not count. It also fails, naming `node tools/build-index.mjs`, when `site/data/resources.json` was not rebuilt after a record changed or its `url` was removed.

- [ ] **Step 1: Write the checker and run it**

Expected: FAIL listing the 57 resources used by Phase 0 and 1; five of them carry a `urlConcern` (`3b1b-hindi`, `anthropic-docs`, `chai-python`, `cwh-python`, `make-it-stick`).

- [ ] **Step 2: Check each listed resource**

Open the link or search for it; for an entry with a `urlConcern`, try the address it suggests first. Confirm that it is the named resource by the named author, that the part named in the modules exists, and whether it is free. Where the session's network cannot open a host, a web search result that shows the same title, author and address counts; where that fails too, leave `checked` empty and list the resource for the owner to open by hand. Record `{ "checked": "<today>" }`, a corrected `url` with `checked`, or `"url": ""` with a `note` when it cannot be confirmed. Where a checked page states a price that differs from the entry's cost note, correct the note in `tools/authoring/resources.hi/` and say "<month> तक".

- [ ] **Step 3: Rebuild and run the checker**

Run: `node tools/build-index.mjs && python3 tools/build-course-plan.py && node tools/check-resources-checked.mjs p0 p1`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add tools site/data docs
git commit -m "Check the resource links used by Phase 0 and 1"
```

### Task 17: Whole-site pass

**Files:**
- Modify: whatever the findings touch
- Create: `tests/smoke/flows/a11y.cjs`

**Interfaces:**
- Consumes: every view; `axe-core` as a development dependency in `tools/`.
- Produces: a clean accessibility run and a reviewed set of screenshots.

- [ ] **Step 1: Write the flow `a11y`**

On every route of `boot`, in both themes, inject `axe-core` (`page.addScriptTag({ path: require.resolve('axe-core/axe.min.js', { paths: [path.join(__dirname, '../../../tools')] }) })`) and run it. Fail on any violation of impact `serious` or `critical`. Also: with the keyboard alone, reach and operate the first control of every view; every dialog closes on Escape and returns focus to its opener.

- [ ] **Step 2: Run it, fix what it finds, run it again until it passes**

- [ ] **Step 3: Review the screenshots**

Run: `node tests/smoke/run.cjs --shots`. A fresh agent reviews the 390 px and 1280 px screenshots of every view in both themes against B9 and B10 and reports: overflow, clipped Devanagari, text under 14 px, controls under 44 px on the narrow width, sections that look like rows of identical cards, anything not in Hinglish. Fix the findings.

- [ ] **Step 4: Measure**

In the smoke run, log for `#today`: time until `#main` has content from a warm cache (target under 1 second on the test machine) and the bytes loaded before it (target under 400 KB without fonts). Record both in the commit message.

- [ ] **Step 5: Commit**

```bash
git add site tests tools/package.json tools/package-lock.json
git commit -m "Accessibility, visual and loading-time pass"
```

### Task 18: Publish

**Files:**
- Create: `tools/authoring/published.json`
- Modify: `tools/authoring/published-ids.json`

**Interfaces:**
- Consumes: spec B12; the artifact server tools `guide`, `list_artifacts`, `get_artifact`, `publish_files`, `declare_capabilities`, `read_declaration`, `list_files`, `db_usage`, `db_whoami`, `db_list`.
- Produces: one private artifact titled "AI साधना", its link, and its `slug` in `tools/authoring/published.json` (`{ "slug": "…" }`). Every later publish, in this task and in Task 19, names that slug. This task's Step 2 runs once in the life of the course.

- [ ] **Step 1: Final checks**

Run: `node tools/build-index.mjs && npm run check && npm test && node tests/smoke/run.cjs && node tools/check-ids.mjs`
Expected: all pass.

Then `list_artifacts` with `query: "AI साधना"`. If an artifact of that title exists already (an earlier attempt), do not create a second one: ask the owner which page holds their progress, write its slug to `published.json` and go on as for a later release (B12).

- [ ] **Step 2: Check the files the site did not write, then publish (B12)**

Run: `for f in $(cd site/vendor/katex && find . -type f); do cmp "site/vendor/katex/$f" "tools/node_modules/katex/dist/$f" || echo "DIFF $f"; done`
Expected: no output (22 files, the same as the package's).

Read `katex.min.css` and `katex.min.js` whole, and look at a specimen of the 20 fonts. If the fonts still cannot be published, take the other path of B12 and tell the owner.

Then, in this order: `guide` with `intent: "other"`; `publish_files` with every file under `site/` (`as`: the path relative to `site/`, so `index.html` is at the root; `path`: the absolute path), `title: "AI साधना"`, `icon: "book"` and no `slug`; write the returned `slug` to `tools/authoring/published.json` and commit it; `read_declaration` (the tool that declares asks for it first); `declare_capabilities` with the slug, the version that `read_declaration` returned as `base_version`, and the whole declaration `{ db: {}, user: {}, sample: {}, downloads: true, ui: { claims: "all" } }`; `read_declaration` again.
Expected: the declaration lists the five capabilities.

- [ ] **Step 3: Record the published ids**

Run: `node tools/check-ids.mjs --write`, commit `published-ids.json`.

- [ ] **Step 4: Post-publish check with the owner**

Give the owner the link and ask them, in Hinglish, to do seven things and say what they see:

1. Open the page. Claude's own row of Share and Comment is not above it.
2. Tick the first step of the first module and wait for "सहेजा गया"।
3. Open the same link on their phone and see the tick.
4. Ask the tutor one question. (The answer counts against their Claude plan's usage; say so.)
5. Open one resource link. If it does not open, remove `target="_blank"` from the external links (B1).
6. In Settings press the backup button, on the laptop and on the phone: a file is saved, or the text with a Copy button appears. Then import that backup again, from the file or as pasted text: the page says "इस backup में कुछ नया नहीं था।"
7. At the bottom of Settings a Share control shows. If it does not, declare again without `ui` (the platform's row comes back) and tell the owner.

With the link, tell the owner once, in Hinglish: their progress lives inside this page, so the page must never be deleted, and before changing their Claude account they take a backup from Settings.

The tick showing on the phone is the proof that sync works. `db_usage` (slug) shows that the database holds documents. When the session runs in the owner's own account, `db_whoami` (slug) gives the id, and `db_list` with `collection: "data/users/<id>"` lists `meta`, `prog-p0m1` and `act-<year>` (`data/users` alone is not a collection). Another person's documents never show. Tell the owner in one line what was checked and what could not be.

Fix anything that fails and republish as B12 says for a later release: `get_artifact`, `read_declaration`, `list_files`, then `publish_files` with the `slug` and `base_version`.

- [ ] **Step 5: Commit and push**

```bash
git add tools/authoring/published-ids.json tools/authoring/published.json
git commit -m "Record the ids of the first published version"
git push -u origin <working branch>
```

### Task 19: Later phases, one release each

Run this task once per phase, when the learner is about halfway through the phase before it.

| release | modules to write | labs to build | first-pass hours |
|---|---|---|---|
| Phase 2 | p2m1 to p2m9, s2 | `lab-threshold`, `lab-line-fit`, `lab-softmax`, `lab-kmeans`, `lab-vectors` | 111 |
| Phase 3 | p3m1 to p3m8, s3 | `lab-backprop`, `lab-optimizers`, `lab-conv` | 117 |
| Phase 4 | p4m1 to p4m10 | `lab-bigram`, `lab-attention` | 150 |
| Phase 5 | p5m1 to p5m8 | none | 130 |
| Phase 6 | p6m1 to p6m7 | `lab-diffusion` | 120 |
| Phase 7 | p7m1 to p7m8 | none | 238 |

**Files:** the module files and lab files of the row; `tools/authoring/resource-fixes.json`; `tools/authoring/published-ids.json`.

**Interfaces:** as in Tasks 14, 15, 16 and 18.

- [ ] **Step 1: Ask the owner three things, in Hinglish**

Which modules of the last phase took much longer than planned; where they got stuck (their error log in the diary helps); whether the order after the own GPT still suits them (before Phase 5 only).

- [ ] **Step 2: Refresh what has aged**

Search again for every tool, price, free-tier limit and library version named in the briefs of this phase (`tools/authoring/briefs.json`), and for a better or newer resource where a brief's resource is more than two years old. Update the briefs first, then run `python3 tools/build-course-plan.py`.

- [ ] **Step 3: Build the labs of the row** (Task 14, steps 1 to 5, for these labs)

- [ ] **Step 4: Write the modules of the row** (Task 15, steps 2 to 4)

- [ ] **Step 5: Check the links of the phase** (Task 16 with this phase's id)

- [ ] **Step 6: Test, publish as a new version, record ids, commit**

Task 18, Steps 1, 3 and 5, with `node tools/check-ids.mjs` passing before the publish. The publish itself is B12's "Every later release": the slug from `tools/authoring/published.json`, `get_artifact`, `read_declaration`, `list_files`, then `publish_files` with `slug` and `base_version`, and `remove` for files that left `site/`. Never run Task 18 Step 2 again: a publish without `slug` creates a second artifact whose database is empty, and the learner's progress would seem gone. Afterwards ask the owner to open the page on both devices and confirm that their progress is there and the rail reads "सहेजा गया"।
