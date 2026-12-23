# AI साधना site: reference of the existing code

> Written by a read-only audit on 23 December 2026. It describes the site code as committed that day, before any
> fix. The defects of section 8 are restated, with the rule for each fix, in the design document, section B14,
> which is the list the build plan works from. The scenario tests are `tests/course.test.mjs`,
> `tests/store.test.mjs` and `tests/shim.mjs`. Fixes that were run against them are the four
> `2026-12-23-validated-fixes-*.patch` files next to this one; replacements tried by hand in a browser are in
> `2026-12-23-audit-candidate-fixes.md`. After those are applied, line numbers below shift for `store.js`,
> `course.js` and `core.js`. The fourth patch (B14, D18) changes one stored shape that this file describes: the single
> document `own-cards` becomes one document per month, `own-cards-<yyyy-mm>`.

Read on 2026-12-23 from `/home/user/Top-down-AI-ML/site` (index.html, css/app.css, css/labs.css, js/app.js, core.js, md.js, srs.js, store.js, course.js, views/home.js, today.js, roadmap.js,
module.js, labs/kit.js) and `tools/build-index.mjs`. Names and parameter orders are copied from the code; `file:line` points at the source. "(checked)" means the behaviour was confirmed by running a
scratch copy in headless Chrome, with stub files in place of the missing modules. These source files have not changed since.

Ground rules of the code base: plain ES modules, no build step, no framework; the only vendored library is KaTeX. DOM is built with `h()`; no HTML string is ever inserted. UI text is Hinglish,
hard-coded in the JS. A "day key" is a `YYYY-MM-DD` string for a study day that runs from 03:00 to 03:00 local time; a "day number" is the integer the scheduler uses for the same day. Content today:
62 modules in the index, 1 with content (`p1m1`); 8 phases; 17 labs listed, none built; 505 glossary entries; 218 resources.

## 1. How the app runs

### Boot (js/app.js)
`index.html` holds `#app` (with `#boot` > `#boot-msg`), `#toasts` and `<script type="module" src="js/app.js">`. app.js imports every view statically (lines 6-15), so one missing view file stops the
whole app at the boot text. `sync.js` and the lab files are dynamic imports; the app runs without them.

`start(saved)` (app.js:130-153), in order:
1. `loadLocal()` (read every `aisadhana:v1:doc:*` key into memory); `uiRestore(saved.ui)` if a snapshot is given; `applyTheme()`.
2. `await loadIndex()`: fetch `data/index.json`. On failure a message goes into `#boot-msg` and start stops (no retry).
3. `setLookups({ term: termEntries, res: (id) => course.resMap.get(id) || null, mod })` for md.js.
4. `buildShell($('#app'))` replaces the boot block with the shell; a 6-second toast if `storage.ok` is false.
5. `loadResources().catch(() => {})`: started, not awaited. A view that needs resources must `await loadResources()` itself.
6. Set `location.hash = saved.hash` if it differs; `hashchange` → `render()`; `bus.on('data', refreshCounts)`; `bus.on('onboard', openOnboarding)`; `refreshCounts()`.
7. `await render(saved.y)`.
8. `import('./sync.js').then((m) => m.initSync()).catch(() => {})`.

Shell built by `buildShell` (app.js:60-75): `#app` > `div.shell` + `nav.tabs-bottom`. `div.shell` > `aside.rail` (`a.wordmark[href=#home]`, `nav.nav` with one `a[data-nav=<key>]` per NAV entry and
an `hr` for the gap, `div.rail-foot` > `a.btn.quiet.small[href=#search]` + `div.sync#sync[data-s=local] > i + span`) + a `div` that holds `header.topbar` (wordmark, `a.iconbtn[href=#search]`,
`button.iconbtn` = theme toggle) and `main.main#main[tabindex=-1]`, where the views draw. `nav.tabs-bottom` > `a[data-nav]` for today, roadmap, review, labs + `button[data-nav=more]`.

NAV (key, label, icon): today आज · roadmap Roadmap · review Revision · labs Labs · resources Resources · glossary शब्दकोश · gap · method तरीका · tools "Tools और खर्च" · journal डायरी · prefs
Settings. A nav link is `a[href=#key][data-nav=key]` > icon + `span.lbl` (a plain `span` in the bottom bar); the review link also holds `span.count[data-count=review][hidden]`. The "more" button
opens `div.scrim > div.sheet[role=dialog] > nav.nav` with the NAV entries that are not in the bottom bar, plus search and home; it closes on a link click, a click on the scrim, or Escape. The rail
shows above 900 px; the topbar and bottom bar at 900 px and below.

Exports of app.js: `applyTheme()` and `rerender()` (= `render(window.scrollY)`: draw the current route again, keep scroll). A view may import them from `'../app.js'`; that import is circular, so use
them only inside functions, never at module top level.

### Route to view
`render(restoreY)` (app.js:107-127): `route = parse(location.hash)`; `key = route.view + ':' + (route.id || '')`; `sameView = key === current.key`; call the previous cleanup; `markNav(route)`; empty
`main` unless `sameView`; `cleanup = await VIEWS[route.view](main, route, sameView)`; then scroll to `restoreY` if given, else to the top unless `sameView`. If the view throws or rejects, `main`
gets an error page (`div.page.narrow` > `.head` h1, `.note.bad`, retry button) that says the course file did not load, whatever the cause; the real message is in the small line under it and in the
console.

### Contract of a view function
`view(el, route, sameView)`
- `el`: the `<main id="main">` element, attached to the document. It is empty, except when `sameView` is true: then the DOM of the previous render is still inside.
- `route`: `{ view }`, or `{ view: 'module', id, tab }`, or `{ view: 'lab', id }`. `method` and `tools` are wrapped: `article` gets `(el, route, name)` with name `'method'` or `'tools'`, and no
  `sameView`.
- `sameView`: true when the previous render had the same `view:id` key (a tab change inside one module, `rerender()`, the same hash again). Scroll is then left alone.
- It may be sync or async (it is awaited). It must fill `el` itself and must replace, not add: every existing view ends with `clear(el).append(page)`. `page` is `div.page` (or `div.page.narrow`, the
  reading width) that starts with `div.head[style=--p]` > `div.fill`, `h1`, `p.lede`, optional `ul.meta`; `.fill` and `--p` (0 to 1) draw progress in the title bar.
- Return value: a function, or anything else (ignored). The function is called once, at the start of the next `render()` (also before a same-view re-render), or at once if another route was opened
  while the view was still loading.
- `render()` does not stop a slow async view from writing into `el` after the user moved on. module.js guards itself: it keeps `const at = location.hash` and returns `null` without drawing when
  `location.hash !== at` after its awaits.
- Element ids such as `ph-<phaseId>`, `st-<stepId>`, `c-<conceptId>` cannot be link targets: every hash is a route.

```js
export function journal(el) {                          // the pattern today.js and roadmap.js use
  const draw = () => { clear(el).append(h('div', { class: 'page narrow' }, h('div', { class: 'head' }, h('h1', { text: 'डायरी' })) /* … */)); };
  draw();
  return bus.on('data', (id) => { if (id === '*' || id.startsWith('journal-')) draw(); });   // bus.on returns the unsubscribe
}
```

### Re-rendering on data changes
There is no reactive layer. A view that shows learner data subscribes itself, as above. Events that the code emits (all synchronous, inside the write call):

| event | payload | emitted by |
|---|---|---|
| `data` | a document id: `meta`, `prog-<mid>`, `srs-<mid>`, `own-cards`, `act-<yyyy>`, `journal-<yyyy-mm>` | `store.change()` (every write helper in course.js) and `store.adopt()` |
| `data` | `'*'` | `store.importAll()`, `store.wipeAll()` |
| `data` | `'meta'` | home.js:79, an extra emit after onboarding when the hash is already `#today` |
| `onboard` | none | today.js:95; app.js answers with `openOnboarding()` |

`setStep` and `rateCard` each emit two `data` events (the document, then `act-<yyyy>`). `uiSet` emits nothing. What the existing views do with it: today.js redraws the whole page unless `#td-diary`
has focus; roadmap.js redraws the whole page; module.js reacts only to `'*'`, `prog-<id>`, `srs-<id>`, `own-cards`: it patches the head and the steps list in place, redraws the cards or rebuild tab
unless a text field inside it has focus, and never redraws the quiz, tutor, about, concepts or maths tab. A full redraw replaces the DOM inside the write call: clear a ui draft before the call that
emits `data` (the own-card form does, module.js:215-216), and expect anything held only in the DOM to be gone after it.

### Nav highlight, review badge, theme
- `markNav(route)` on every render: nav key = `roadmap` for a module, `labs` for a lab, else the view name. Every `[data-nav]` with that value gets `aria-current="page"`; the bottom "more" button
  gets it when the key is not one of the four bottom tabs.
- `refreshCounts` (debounced 120 ms; at start and on every `data` event): `n = cardCounts().now + dueWork().rebuildsNow.length + dueWork().quizzesNow.length`; each `[data-count="review"]` gets
  `hidden = !n` and text `n` or `99+`.
- Theme: `settings().theme` is `'auto'`, `'light'` or `'dark'`. `applyTheme()` sets or removes `data-theme` on `<html>` (for `auto` it restores the attribute the host page had at load). The only
  toggle so far is the topbar button (narrow screens only): `setSettings({ theme })`, then `applyTheme()`.
- `#sync[data-s]`: the CSS knows `synced`, `saving`, `error`; `local` is the start value. Its `span` holds the status text. Nothing updates it yet, and it sits in the rail, so it is not visible at
  900 px and below.

### Hot-reload snapshot (app.js:155-157)
`hot = window.claude && window.claude.hot`. If `hot.snapshot` exists it is given a function that returns `{ ui: uiAll(), hash: location.hash, y: window.scrollY }`. If `hot.ready` exists,
`hot.ready(start)` (the host calls `start` with the saved snapshot); otherwise `start(hot.data || {})`. On restore the ui keys are merged in, the hash is set and the page scrolls to `y` (checked).
This is the only host API the existing code calls; index.html:7 also has a `claude:search` meta tag.

## 2. Routes
From `parse()` (app.js:43-51) and `VIEWS` (app.js:17-23). The leading `#` is dropped first.

| hash | route object | view function (file) |
|---|---|---|
| empty | `{ view: 'today' }` if `settings().onboarded`, else `{ view: 'home' }` | `today` / `home` |
| `#home`, `#today`, `#roadmap` | `{ view: <same word> }` | `home`, `today`, `roadmap` (views/home.js, today.js, roadmap.js) |
| `#m-<id>`, `#m-<id>-<tab>` or `#m-<id>-concepts-<concept id>` | `{ view: 'module', id, tab, at }` (`tab` and `at` are `''` when absent; `at` is a concept id, `c` and digits) | `moduleView` (views/module.js) |
| `#review` | `{ view: 'review' }` | `review` (views/review.js, missing) |
| `#labs`, `#resources`, `#glossary` | `{ view: <same word> }` | `labs`, `resources`, `glossary` (views/library.js, missing) |
| `#lab-<name>` | `{ view: 'lab', id: 'lab-<name>' }` | `labView` (views/library.js, missing) |
| `#method`, `#tools` | `{ view: 'method' }`, `{ view: 'tools' }` | `article(el, route, 'method')`, `article(el, route, 'tools')` (views/pages.js, missing) |
| `#journal`, `#prefs`, `#search` | `{ view: <same word> }` | `journal`, `prefs`, `search` (missing files of the same name) |
| anything else, also `#module` and `#lab` | `{ view: 'home' }` | `home` |

- Module: the hash must match `/^m-(p[0-7]m\d{1,2}|s[1-3])(?:-([a-z]+))?$/` and the id must exist in `index.modules`. Tabs known to module.js: `about steps concepts math quiz cards rebuild tutor`
  (`math` only when the module has maths). An unknown tab falls back to the remembered tab, then to `steps` (some step done) or `about`.
- Lab: the hash must match `/^lab-[a-z0-9-]+$/` and be an id in `index.labs`; `ready` is not checked, so `labView` is also called for labs whose file does not exist.

## 3. Shared modules
### core.js
```
h(tag, attrs, ...kids)        → Element; tag 'frag' → DocumentFragment (attrs ignored)
append(el, kids)              → el; kids is an array, same rules as h          clear(el) → el, emptied
$(sel, root = document)       → first match or null        $$(sel, root = document) → Array of matches
icon(name, size = 20)         → <svg> 24x24 viewBox, stroke currentColor, aria-hidden
bus.on(type, fn)              → unsubscribe function       bus.emit(type, data): synchronous, each listener in try/catch
debounce(fn, ms)              → d; d(...a) restarts the timer; d.flush(...a) cancels it and calls fn now
uid()                         → short unique string
dayKey(ts = Date.now())       → 'YYYY-MM-DD' (local date of ts minus 3 hours)
dayNum(key) → integer         numDay(n) → key         addDays(key, n) → key         diffDays(a, b) → dayNum(b) - dayNum(a)
fmtDate(key) '23 दिसंबर 2026'   fmtShort(key) '23 दिस॰'   fmtMonth(key) 'दिसंबर 2026'   fmtWeekday(key) 'बुधवार'   fmtWd(key) 'बुध'
fmtMin(m)        '45 मिनट' | '1 घंटा' | '5 घंटे 55 मिनट'          fmtHours(x)  '6 घंटे' | '5.3 घंटे' | '1 घंटा'
fmtIvl(days)     'आज' | '3 दिन' | '2 महीने' | '1.2 साल'            relDay(key, today = dayKey())  'आज' | 'कल' | 'कल (बीता हुआ)' | 'N दिन बाद' | 'N दिन पहले'
fmtSpan(weeks)   'लगभग 3 हफ़्ते' | 'लगभग 13 महीने' | 'लगभग 1.7 साल'
toast(msg, ms = 2600)         appends div.toast to #toasts, removes it after ms          copyText(text) → Promise<boolean>
esc(s) HTML-escape            norm(s) lower case + NFKC + single spaces + trim            reduceMotion() → boolean
```
- `h` attribute rules, applied in the object's key order; `null`, `undefined` and `false` are skipped: `class` → `className`; `text` → `textContent` (set before kids are added); `style` as an object
  → `el.style.setProperty(name, value)` per entry, so use CSS names (`'margin-top'`, `'--p'`); `on<event>` with a function → `addEventListener`; `value` → `.value`; `checked` → `.checked`; `true` →
  empty attribute (`hidden: true`); anything else → `setAttribute(k, String(v))` (`for`, `aria-*`, `data-*`, `tabindex`, `role`).
- `h` kids are flattened to any depth; `null`, `undefined`, `false` are skipped; nodes are appended; any other value becomes a text node (`0` and `''` included).
- Caution (checked): attributes are applied before kids, so `h('select', { value: 'b' }, options)` leaves the first option selected; set `.value` after building. For a range input put `min`, `max`,
  `step` before `value` (kit.js does).
- Icon names: `today roadmap review labs resources glossary method tools journal prefs search more ext down close sun moon home`. Exports nobody imports yet: `append`, `diffDays`, `fmtShort`,
  `fmtIvl`, `esc`.
### md.js
```
setLookups(l)                 l = { term(key) → glossary entries[] | null, res(id) → resource | null, mod(id) → module entry | null }
md(src, cls = 'md')           → div.<cls> with the parsed blocks (empty div for empty or missing src)
inline(text, into = document.createDocumentFragment())   → into; parses inline marks and appends, e.g. inline(str, h('li')). text must be a string.
codeBlock(code, lang)         → div.codewrap > pre[tabindex=0] > code, plus button.copy
termKey                       = norm
```
Mini-markdown accepted (checked):
- Blocks: a blank line, a fence or a list line ends a paragraph. A fence line (three backticks, optional language) opens a `codeBlock` that runs to the next fence line. Lines starting `- ` or `* ` →
  `ul`; `1. ` or `1) ` → `ol` (`start` from the first number when above 1); a line indented two or more spaces continues the previous item. Other lines are joined with a space into one `p`.
- Inline, in this priority: `` `code` `` → `code` · `$$…$$` → `span.math-d` · `$…$` → `span.math-i` · `[[term]]` or `[[term|shown]]` → `button.term` (click opens `div.pop[role=dialog]` with the
  entry and a link `#m-<module>-concepts`) · `[text](res:<id>)` → `a.reslink[data-res]` (resource url, new tab, `ext` icon; `#resources` when the id is unknown, the resource has no url, or resources
  are not loaded) · `**bold**` → `strong` · bare module ids `p3m7` and `sprint s2` → `a.modlink[href=#m-<id>]` when the id exists.
- Not supported, shown as typed: headings, tables, quotes, nested lists, italics, images, plain URLs or `[x](https://…)`.
- Two `$` signs in one paragraph are read as maths and there is no escape, so money cannot be written with `$` (GUIDE.md forbids it in module text; the same holds for any page text passed through
  `md`).
- Code colouring: Python when the language is empty, `py`, `python` or `python3` (`tok-c`, `tok-s`, `tok-k`, `tok-n`); in every language three or more underscores get `tok-blank` (a blank to fill
  in).
- Maths: KaTeX is loaded on first use from `vendor/katex/katex.min.css` and `katex.min.js`; until then the TeX shows as text. Links to resources and modules are resolved when the node is built, not
  when it is clicked.
### srs.js
FSRS-5, default weights, long-term mode: every review schedules whole days, no same-day steps; target retention 0.9; maximum interval 36500 days. Pure functions, no DOM. `node tests/srs.test.mjs`
compares it with the `ts-fsrs` package and passes (22,400 values; needs `npm install` in `tools/`).
```
W                             the 19 weights
retrievability(t, s)          → probability of recall t days after the last review, for stability s
preview(card, elapsed = 0)    → { 1: {s, d, ivl}, 2: {…}, 3: {…}, 4: {…} }   grade 1 again, 2 hard, 3 good, 4 easy
                                card null or without s = new card; elapsed = whole days since card.last
review(card, grade, todayNum) → { s, d, last: todayNum, due: todayNum + ivl, ivl, reps, lapses }
isDue(card, todayNum)         → boolean
```
`ivl` is at least 1 day and strictly longer for each higher grade. `s` = stability in days, `d` = difficulty 1 to 10; `last`, `due` are day numbers. course.js does not re-export these: to show the
interval on each rating button a view imports `preview` from srs.js itself; `rateCard` uses `elapsed = max(0, todayNum - st.last)`, so pass the same. The name `review` clashes with the view.
### store.js
localStorage keys: `aisadhana:v1:doc:<docId>` (one JSON document each) and `aisadhana:v1:ui` (one JSON object of UI keys, never synced). At import the module reads the `ui` key and adds a `pagehide`
listener, so it needs `window` and `localStorage`. It has no `storage` event listener: each tab works from its own copy in memory.

Data model: a document is a tree of maps; the leaves are records: plain objects with a numeric `u` (time of last change, ms) and no plain object inside (arrays are fine). The document root also has
`u`. A delete is the record `{ u, del: 1 }`.
```
storage                       { ok } ; false once localStorage has thrown          loadLocal(): load all documents from localStorage
docIds() → string[]           peek(id) → document | undefined (read only)          doc(id) → document, created as { u: 0 } if absent
change(id, fn)                fn(doc, now) mutates and stamps each touched record with u = now (now is the clock, but always later
                              than doc.u and than resetAt(); use Date.now() and dayKey() for a time or a day); then doc.u = now, write to
                              localStorage after 200 ms (flushed on pagehide), remote.touch(id) if set, bus.emit('data', id)
setRemote(r)                  r = { touch(id) }; hook for sync.js
adopt(id, merged)             replace a document with a merged copy from the server; saved locally; emits ('data', id); no remote.touch
merge(a, b) → merged          an undefined side loses; if either side is a record the larger u wins (tie: a); maps merge key by key
stable(x) → string            JSON with sorted keys, for comparing two copies
uiGet(k, dflt)                uiSet(k, v): undefined, '' and null delete the key (0 is kept); saved after 300 ms       uiAll() → the object
uiRestore(saved)              merge saved keys over the current ones
exportAll()                   → { app: 'ai-sadhana', v: 1, at: ISO time, docs: { <id>: document } }; the documents are live references
importAll(data) → number      throws Error (Hindi text) unless data.app === 'ai-sadhana' and data.docs is an object; merges each
                              document whose id matches /^[a-z0-9-]{1,60}$/; remote.touch; emits ('data', '*'); returns how many
resetAt() → ms or 0           meta.reset.at          prune(d, t) → copy without records whose u < t
wipeAll()                     every document becomes { u: now }; meta becomes { u: now, reset: { u: now, at: now } }; documents are
                              written at once, the emptied ui object 300 ms later; emits ('data', '*'); settings fall back to defaults
```
Documents and shapes, as written by course.js (`u` on every record and on the root):

| id | shape | writers |
|---|---|---|
| `meta` | `{ settings: { minutes, days, weekend, newCards, theme, onboarded, start }, reset?: { at } }` | `setSettings`, `wipeAll` |
| `prog-<mid>` | `{ steps: { <sid>: { d: 0/1, t: ms or 0, day: key or '' } }, quiz: { <ms>: { day, …attempt } }, explain: { <qid>: { text } }, rebuild: { <ms>: { ok: 0/1, note, day } }, checkpoint: { pass: 0/1, day } }` | `setStep`, `addQuizAttempt`, `setExplain`, `addRebuild`, `setCheckpoint` |
| `srs-<mid>` | `{ on: { v: 0/1 }, cards: { <kid>: { s, d, last, due, ivl, reps, lapses, first } } }` | `setCardsOn`, `rateCard` |
| `own-cards` (after Task 2: `own-cards-<yyyy-mm>`, the month a card was made in) | `{ cards: { <id>: { front, back, mod, del: 0, and after the first rating s, d, last, due, ivl, reps, lapses, first } } }`; deleted: `{ del: 1 }` | `saveOwnCard`, `rateCard`, `deleteOwnCard` |
| `act-<yyyy>` | `{ days: { <dayKey>: { min, steps, cards } } }` | `logActivity` |
| `journal-<yyyy-mm>` | `{ entries: { <id>: { t, day, kind, text, mod, cause, fix, del: 0 } } }`; deleted: `{ del: 1 }` | `saveEntry`, `deleteEntry` |

`last`, `due`, `first` are day numbers; `day` is a day key; `t` and the map keys `<ms>` are `Date.now()` values, never the time stamp `now` of `change()`. The quiz attempt fields are whatever quiz.js passes to `addQuizAttempt` (the store.js
header suggests `score, total, wrong`); keep them flat, an array for `wrong` is fine. UI keys in use: `pace`, `tab:<mid>`, `open:<mid>`, `draft:ocf:<mid>`, `draft:ocb:<mid>`, `draft:rb:<mid>`,
`draft:diary`, `minday:<dayKey>`.
### course.js
State: `course = { index, resources, resMap: Map(id → resource), glossary: Map(term key → entries[]) }`. Constants: `STAGES` (five `{ key, name, what }`: run चलाओ, study समझो, fill भरो, rebuild खुद
बनाओ, lock पक्का करो); `KIND` (project, foundation, checkpoint, sprint → label); `STEP_TYPE` (setup, do, watch, read, practice, predict, build, explain, quiz, review → label); `REBUILD_GAPS = [2, 7,
30, 90]`.
```
loadIndex()                   async → index; fetch data/index.json (no-cache); fills course.glossary. Call once.
loadModule(id)                → Promise<module JSON> from data/modules/<id>.json; cached, so do not change the object; a failed load is retried
loadResources()               → Promise<array>; fills course.resources and course.resMap; cached
loadPage(name)                → Promise<JSON> from data/pages/<name>.json; cached. No caller yet; the page shape is not defined anywhere.
mod(id)                       → index entry, undefined for an unknown id, null before the index is loaded
order() → module ids          phaseOf(id) → phase object          termEntries(t) → entries[] | null (ignores case and a trailing "(…)")
settings()                    → { minutes: 60, days: 7, weekend: 0, newCards: 6, theme: 'auto', onboarded: 0, start: '' } + saved values
setSettings(patch)            merges patch into meta.settings
weeklyMinutes(s = settings()) → max(10, s.minutes - 15) * s.days + s.weekend * 60
stepDone(mid, sid) → boolean
setStep(mid, sid, done)       no-op when unchanged; writes the step, then logActivity(±minutes, ±1 step) on the day it was ticked
logActivity(day, add)         add = { min?, steps?, cards? } deltas, floor 0          activity(day) → { min, steps, cards }
progress(mid)                 → { done, total, minDone, minTotal, p, status: 'todo' | 'doing' | 'done' } (minutes summed over steps)
stageProgress(mid, si)        → { done, total, min } for stage index 0-4
phaseProgress(pid)            → { minDone, minTotal, p }          overall() → { minDone, minTotal, coreDone, coreTotal, modsDone, p } (core = p0-p4)
forecast(s = settings())      → { perWeek, mods: { <id>: { weeks, day } }, phases: { <pid>: { weeks, day } }, end: { weeks, day } }
nextSteps(budget, max = 4)    → [{ mid, sid, stage, minutes, type, title }]: undone steps of modules with content, in order, to fill
                                budget minutes; at least one if any is left
currentModule()               → first module with content that is not done, else order()[0]
streak(today = dayKey()) → n  week(today = dayKey()) → 7 × { day, min, steps, cards }, oldest first
quizAttempts(mid)             → [{ t, day, …saved fields }], oldest first          addQuizAttempt(mid, a): stores { day, …a } under now
explainDraft(mid, qid) → text setExplain(mid, qid, text)
rebuilds(mid)                 → [{ t, ok, note, day }], oldest first               addRebuild(mid, ok, note)
checkpoint(mid)               → { pass, day } | null                               setCheckpoint(mid, pass)
rebuildDue(mid)               → { mid, due, round: 1-4 } | null          quizDue(mid) → { mid, due } | null
dueWork(today = dayKey())     → { rebuilds, quizzes, rebuildsNow, quizzesNow }, each sorted by due; "Now" = due <= today
cardsOn(mid) → boolean        setCardsOn(mid, on)          cardState(mid, kid) → stored record | null
ownCards()                    → [{ id, front, back, mod, … }] not deleted          saveOwnCard(id, front, back, mid)          deleteOwnCard(id)
cardCounts(today = dayKey())  → { due, fresh, freshToday, total, learned, now }; now = due + freshToday. Reads stored state only.
buildQueue(today = dayKey())  → Promise<item[]>: due cards (earliest first), then new cards up to today's remaining allowance
rateCard(item, grade, today = dayKey()) → { s, d, last, due, ivl, reps, lapses }; saves it, adds one card to today's activity
dueDay(st) → day key          journalEntries() → [{ id, doc, t, day, kind, text, mod, cause, fix }], newest first
saveEntry(entry) → id         entry = { text, kind = 'note', mod, cause, fix, and to edit: id, doc, t, day }
deleteEntry(entry)            needs entry.doc and entry.id          doc: re-export of store.doc
```
- `rebuildDue`: the first rebuild is done on the latest tick day among the stage-3 steps, once all are ticked. Each later due day = day of the last OK rebuild (or that first day) + `REBUILD_GAPS[OK
  rebuilds so far]`. `null` before that and after four. `quizDue`: first attempt day + 7, until an attempt exists on or after that day.
- `cardCounts`: modules whose cards are switched on and that have content, plus own cards. `freshToday = min(fresh, settings().newCards - cards first rated today)`.
- `buildQueue` items: module card `{ key: '<mid>:<kid>', mid, kid, front, back, from, st }`; own card `{ key: 'own:<id>', own, front, back, from, st }`. `st` is the stored state, or `null` for a new
  card; `from` is the module title, or "आपका अपना card". It loads the JSON of every module with cards on. `rateCard` does not change `item`.
- `saveOwnCard`: the caller makes the id (`uid()`). Journal: only `kind: 'note'` is written so far; other kinds are not defined.
### labs/kit.js
A lab is one file `js/labs/<id>.js`, id matching `/^lab-[a-z0-9-]+$/` and listed in `briefs.json` → `labs`. It exports `mount(root, ctx)`: `root` is an empty `div.lab[data-lab=<id>]` (also class
`lab-hero` on the home page). `mount` is called synchronously and may return a stop function; a returned promise is ignored. Rules in the file header: no outside libraries or network; works from 320
px wide; every control reachable by keyboard; colours only from `ctx.colors()`; text in Hinglish; no animation that starts by itself when `ctx.reduced` is true.

| ctx member | returns | notes |
|---|---|---|
| `h`, `clear`, `hero`, `reduced` | the core.js functions; two booleans | `hero`: mounted with `{ hero: true }`; `reduced`: reduced-motion setting at mount time |
| `colors()` | `{ paper, surface, ink, 'ink-2', line, neel, mor, genda, kumkum, 'neel-soft', 'mor-soft', 'genda-soft', 'kumkum-soft', 'code-bg', ink2, mono, body }` | current token values as strings; call again in every draw |
| `onTheme(fn)` | nothing | `fn` runs when `data-theme` on `<html>` or the system colour scheme changes |
| `canvas({ aspect = 0.56, minH = 180, maxH = 460, label = '', draw })` | `{ el, canvas, redraw(), size() → [W, H], toLocal(event) → [x, y] }` | `el` is `div.lab-canvas`; height = width × aspect within minH and maxH; `draw(g, W, H)` gets a cleared 2D context in CSS pixels, on resize, theme change and `redraw()`; `label` is the canvas `aria-label` |
| `slider({ id, label, min, max, step = 1, value, fmt = (v) => String(v), oninput })` | `{ el, input, value, set(v) }` | `label.lab-slider`; `oninput(number)`; `value` is a getter; `set` does not call `oninput` |
| `button(label, onclick, { primary = false, id } = {})` | `button.btn.small` | |
| `choice({ id, label, options, value, onchange })` | `{ el, value, set(v) }` | `options` = `[[value, text], …]`; buttons get id `<id>-<value>`; `set` does not call `onchange` |
| `readout(label, value = '')` | `{ el, set(text) }` | `div.lab-readout` |
| `controls(...kids)`, `readouts(...kids)` | `div.lab-controls`, `div.lab-readouts` | pass nodes (`slider.el`), not the helper objects |
| `tryThis(items)`, `caption(text)` | `div.lab-try`, `p.lab-caption` | `items`: plain strings under the heading "इसे आज़माइए" |
| `loop(fn)` | `{ start(), stop(), running }` | `fn(dtMs)` per frame (dt at most 64) while the lab is on screen and the tab is visible; does not start itself |
| `rng(seed = 1)` | `() => number` in [0, 1) | same seed, same sequence |
| `onStop(fn)` | nothing | `fn` runs at unmount |

On unmount everything registered through ctx is stopped, then the function `mount` returned is called, then `root` is removed.
- `mountLab(id, el, opts = {})` → Promise<stop function>. Rejects with `bad lab id` for a bad id. Appends the root to `el`, imports `./<id>.js`. If the import fails for any reason, the lab shows the
  muted line "यह lab अभी तैयार नहीं है।"; a syntax error in the lab file ends the same way with nothing in the console (checked). If `mount` throws: `p.note.bad`. `opts.hero` is the only option.
- `labOpener(id, title)` → `div.lab-open`: a button that mounts or removes the lab in place ("Lab खोलिए: <title>" / "Lab बंद कीजिए"), a link `#<id>` ("पूरे page पर खोलिए") and `div.lab-slot`. The
  element has a method `stop()`; the caller must call it when it throws the element away (module.js keeps these in its `stops` list).

## 4. What the existing views do
### views/home.js
Exports: `home(el)`, `openOnboarding()`, `seg(id, label, options, value, onPick)`, `MIN_OPTS`, `DAY_OPTS`, `WEEKEND_OPTS`, `paceLines(s)`.
- `home(el)`: sync, no bus subscription. `div.page` > `section.hero` (h1, `p.lede`, start button or `#today` link, `div.hero-lab`), `ul.facts`, four `section.sec` (`ol.loop` from `STAGES`;
  `ul.pace-out` of phases; the pace calculator; how memory is kept), a last line with `index.built`. It mounts `mountLab('lab-first-model', slot, { hero: true })` only when `index.labs` lists that
  id with `ready: true`; the returned cleanup stops it. Until then the right half of the hero is empty.
- Calls: `course.index` (`totals`, `phases`, `labs`, `built`), `STAGES`, `settings`, `setSettings`, `weeklyMinutes`, `mod`, `mountLab`.
- `seg(…)` → `div.field` > `span#<id>-l` + `div.seg[role=group]` with one `button#<id>-<value>[aria-pressed]` per `[value, text]` option. A click moves the pressed state and calls `onPick(value)`.
  No setter; `value` is compared with `===`.
- `MIN_OPTS` 30, 45, 60, 90, 120 minutes; `DAY_OPTS` 5, 6, 7 days; `WEEKEND_OPTS` 0, 2, 3, 5 hours; each `[number, Hinglish label]`.
- `paceLines(s)` → `{ perWeek, rows: [{ label, hours, weeks, by }] }` for `s = { minutes, days, weekend }`: five milestones (to the end of phase 1, 3, 4, 5, and the whole course); `by` is `fmtMonth`
  of the finish day counted from today.
- `openOnboarding()`: `div.scrim > div.dialog[role=dialog][aria-modal=true][aria-labelledby=ob-h]` with three `seg`s and a date input. Confirm → `setSettings({ minutes, days, weekend, start,
  onboarded: 1 })`, close, go to `#today`. "अभी नहीं", Escape and a scrim click close it. Start values: the saved settings, then the ui key `pace` on top of them (home.js:66), so `pace` wins.
- ui key: `pace` = `{ minutes, days, weekend }` (last choice in the calculator). Ids: `pace-min`, `pace-days`, `pace-wk`, `ob-h`, `ob-min`, `ob-days`, `ob-wk` (each seg adds `-l` and `-<value>`),
  `ob-start`.
### views/today.js
Export: `today(el)`; sync; returns the bus unsubscribe. Redraws on every `data` event (not while `#td-diary` has focus) and on the short-day toggle.
- Calls: `settings`, `cardCounts(day)`, `dueWork(day)`, `nextSteps(budget, short ? 1 : 4)`, `week(day)`, `overall()`, `forecast(s)`, `currentModule()`, `mod`, `phaseOf`, `progress`, `stepDone`,
  `setStep`, `streak(day)`, `weeklyMinutes(s)`, `saveEntry({ kind: 'note', text, mod })`, `bus.emit('onboard')`.
- `ol.plan` rows (`li` > `div.t` time + `div` with h3, p, actions; `li[data-done=1]` strikes the title): revision (link `#review`); the first due rebuild (`#m-<mid>-rebuild`) and first due quiz
  (`#m-<mid>-quiz`), both hidden on a short day; the next steps (link `#m-<mid>-steps`, which also sets ui `open:<mid>`; a checkbox that calls `setStep`); the diary box (save button, link
  `#journal`).
- `aside.side`: streak and 7-day bars (`.week > i[style=--v][data-today]`), percent to the own GPT (`overall().coreDone / coreTotal`, `.meter`) with `fmtMonth(forecast.phases.p4.day)`, and the
  current module.
- Step budget: `max(10, minutes - 15)` minutes and up to 4 steps; short day: 10 minutes, 1 step. On a short day the revision row promises at most 10 cards (`Math.min(cc.now, 10)`, today.js:27);
  review.js has to apply that cap itself.
- ui keys: `minday:<dayKey>` (0 or 1), `draft:diary`; writes `open:<mid>`. Ids: `td-<mid>-<sid>` (checkboxes), `td-diary`.
### views/roadmap.js
Export: `roadmap(el)`; sync; returns `bus.on('data', draw)`; full redraw on every `data` event. Bars grow from 0 on the first draw unless reduced motion is set. No ui keys.
- Calls: `settings`, `forecast(s)`, `overall()`, `phaseProgress(pid)`, `mod`, `progress`, `weeklyMinutes(s)`, `KIND`.
- DOM: `div.page` > `div.head[style=--p]` (h1, `p.lede`, `ul.meta` with a link `#prefs`) + per phase `section.phase#ph-<pid>[style=--p]` > `div.fill`, `div.phase-info` (`.n`, h2, goal, proof,
  `p.eta`), `ul.mods > li > a.mod[href=#m-<id>][data-s=todo|doing|done]` (`span.id`, `b`, optional `span.kind`, step count, `span.pending`).
### views/module.js
Exports: `moduleView(el, route)` (async) and `resRow(resId, part, label = 'Resource')`.
- `resRow` → `div.resrow`: `b` label, link (`a.ext` to the url in a new tab, or `#resources`), `span.chip` language, optional `span.chip.warn` cost ("Paid" / "कुछ हिस्सा paid"), optional line
  "कौन-सा हिस्सा: " + `inline(part)`. Unknown id → label + the id. It reads `course.resMap`, so resources must be loaded first.
- Module without content (`ready: false`): awaits `loadResources()`, draws a short page (`.head`, `.pending-mod` with the project line, the concept terms as `ul.termlist > li.chip`, up to 8
  resources), returns `null`.
- Module with content: `await Promise.all([loadModule(id), loadResources()])`, then `div.page` > `div.head[style=--p]` (`p.crumb`, h1, `p.lede`, `ul.meta` with `li[data-r=count]`) + `nav.mtabs`
  (`a[href=#m-<id>-<tab>][aria-current=true|false]`, counters `span.c[data-c=<tab>]`) + `div.mbody`. A tab change is a hash change, so the whole view runs again with `sameView` true.
- Tabs: `about` (why, outcomes, project `dl`, pitfalls `ul.pit`, `refresh` note, next module); `steps` (five `section.stage`, each `ol.steps` of `li.step#st-<sid>[data-done][data-open]` with
  checkbox `#cb-<mid>-<sid>`, `button.step-t`, `button.step-x`, body `div.step-b#sb-<sid>` filled on first open with `resRow`, `md(detail)`, `labOpener`, tip; ticking a step closes it and opens the
  next undone one); `concepts` (`article.concept#c-<cid>`, `.twocol`, `ul.deep` of `resRow`); `math` (topic, need, explain, `resRow`, hand task, answer behind a button); `quiz` → `renderQuiz(body,
  m)`; `cards` (switch cards on or off, `ul.cardlist`, own-card form); `rebuild` (task, criteria, schedule, log form, `ul.attempts`, checkpoint); `tutor` → `renderTutor(body, m)`.
- Calls: `mod`, `phaseOf`, `order`, `loadModule`, `loadResources`, `progress`, `stageProgress`, `stepDone`, `setStep`, `cardsOn`, `setCardsOn`, `cardState`, `dueDay`, `ownCards`, `saveOwnCard`,
  `deleteOwnCard`, `rebuilds`, `addRebuild`, `rebuildDue`, `checkpoint`, `setCheckpoint`; `md`, `inline`; `labOpener`; constants `STAGES`, `KIND`, `STEP_TYPE`, `REBUILD_GAPS`.
- ui keys: `tab:<mid>` (last tab), `open:<mid>` (step to open and scroll to), `draft:ocf:<mid>`, `draft:ocb:<mid>` (own card front and back), `draft:rb:<mid>` (rebuild note). Ids: `st-<sid>`,
  `sb-<sid>`, `cb-<mid>-<sid>`, `c-<cid>`, `oc-front`, `oc-back`, `rb-note`.
- Module JSON fields it reads: `title, tagline, hours, kind, why, outcomes, prereq, project.{name, brief, deliverable, dataset, compute, stretch}, pitfalls[{trap, fix}], refresh, stages[].steps[{id,
  type, title, minutes, detail, res, part, tip, lab, aiFree}], concepts[{id, term, hi, oneLine, explain, analogy, misconception, lab, deep[{res, part}]}], math[{topic, need, explain, res, part,
  handTask, answer}], quiz.length, cards[{id, front, back}], rebuild.{task, criteria, minutes}, checkpoint.{title, tasks, pass}`. Not read by any existing code: the `quiz` items, `tutorPrompts`,
  `cards[].concept`.

## 5. Imports the existing code expects from files that do not exist yet

| file | name | where and how it is called | what the caller does with the result |
|---|---|---|---|
| js/views/quiz.js | `renderQuiz` | module.js:8, 259: `renderQuiz(body, m)`; `body` = the emptied `div.mbody`, `m` = the full module JSON | pushed onto `stops` (a no-op is pushed when nothing is returned); called once when the tab is drawn again or the view is left. Return a function or nothing: a promise is not awaited |
| js/views/tutor.js | `renderTutor` | module.js:9, 262: `renderTutor(body, m)`, same arguments | same |
| js/views/review.js | `review` | app.js:10, 18: `review(main, { view: 'review' }, sameView)` | view contract (section 1) |
| js/views/library.js | `resources`, `glossary`, `labs` | app.js:11, 18: `(main, { view }, sameView)` | view contract |
| js/views/library.js | `labView` | app.js:11, 22: `labView(main, { view: 'lab', id: 'lab-…' }, sameView)`; the id is in `index.labs`, its file may not exist | view contract |
| js/views/pages.js | `article` | app.js:12, 19-20: `article(main, route, 'method')`, `article(main, route, 'tools')` | view contract; the third argument is the page name |
| js/views/journal.js, prefs.js, search.js | `journal`, `prefs`, `search` | app.js:13-15, 18: `(main, { view }, sameView)` | view contract |
| js/sync.js | `initSync` | app.js:152: `m.initSync()` with no arguments, after the first render | ignored; a failed import, a throw or a rejected promise is swallowed |
| js/labs/lab-*.js | `mount` | kit.js:124, 130: `modu.mount(root, ctx)` | kept as the stop function if it is a function |
| `data/pages/<name>.json` | (data) | `loadPage(name)` in course.js:53; no caller yet | shape is free: nothing in the code defines it |

For `renderQuiz` and `renderTutor`: `body` is not in the document when they are called (module.js:264-265), so use `body.querySelector`, not `document.getElementById`, and do not focus or measure
during the call. module.js never redraws these two tabs; they keep their own state until their stop function runs. `m` is the cached module object: copy before reordering. Quiz items in the module
JSON (GUIDE.md and `p1m1.json`): mcq `{ id, type, q, options[4], answer: index from 0, why }`; predict `{ id, type, q, code, answer: exact output text, why }`; numeric `{ id, type, q, answer:
number, tolerance, unit, why }`; explain `{ id, type, q, rubric[3-5], model }`. `q`, `why`, `model` use the mini-markdown. `p1m1` has 6 mcq, 2 numeric, 2 explain, no predict; `tutorPrompts` is 3 to
5 plain strings.

Existing pieces each missing file can build on (`*` = exported but not called by anything yet):

| file | functions and data | CSS group (section 6) |
|---|---|---|
| quiz.js | `quizAttempts`, `addQuizAttempt`*, `explainDraft`*, `setExplain`*, `quizDue`; `md`, `inline`, `codeBlock` | quiz |
| tutor.js | `m.tutorPrompts`, `copyText`. No tutor service is named anywhere in the code | tutor |
| review.js | `buildQueue`*, `rateCard`*, `cardCounts`, `dueWork`, srs `preview` and `isDue`*, `fmtIvl`*, ui key `minday:<dayKey>` | revision |
| library.js | `course.resources`, `index.glossary`, `index.labs`, `mountLab`, `resRow` | lists, labs |
| pages.js | `loadPage`*, `md` | `.article`, `.sources` |
| journal.js | `journalEntries`*, `saveEntry`, `deleteEntry`* | `.entries`, `.form` |
| prefs.js | `settings`, `setSettings`, `applyTheme`, `rerender`*, `seg` and the option lists, `exportAll`*, `importAll`*, `wipeAll`* | controls |
| search.js | `index.modules`, `index.glossary`, `course.resources`, `index.labs`, `norm` | `.hits` |
| sync.js | `setRemote`*, `adopt`*, `merge`, `stable`*, `prune`*, `resetAt`*, `docIds`, `peek`; `#sync[data-s]` | shell |

store.js:1-3 says what sync.js is for: when the page runs inside Claude with the database capability, mirror each document to the learner's private space. No call to such an API exists yet. Links
that already point at the missing views: `#review` (today, module cards tab), `#journal` (today), `#prefs` (roadmap), `#method` (home), `#search` (rail, topbar, sheet), `#resources` (module, md.js
fallback), `#lab-<id>` (labOpener), `#m-<mid>-quiz` and `#m-<mid>-rebuild` (today).

## 6. CSS vocabulary
Tokens are defined in `index.html` (`:root`); `css/app.css` and `css/labs.css` only use them.
- Colours, light / dark: `--paper` #F4F6FA / #0F1330 (page) · `--surface` #FFFFFF / #171C42 (panels) · `--ink` #151A3A / #E9ECFA (text, title bars) · `--ink-2` #4A5173 / #A9B0D6 (secondary text) ·
  `--line` #D5DAE8 / #2B3263 (hairlines) · `--neel` #2A3FA8 / #8FA2FF (links, primary) · `--mor` #0B7A75 / #45C4BA (done, correct) · `--genda` #E9A100 / #FFC23D (highlight, in progress) · `--kumkum`
  #B4303F / #FF8A8A (wrong, destructive) · soft backgrounds `--neel-soft` #E4E8FA / #232C66, `--mor-soft` #DAF0EE / #123D44, `--genda-soft` #FBEEC4 / #4A3A10, `--kumkum-soft` #F8E0E3 / #4B1E2A ·
  `--code-bg` #EBEEF7 / #0A0E26 · text on fills `--on-neel` #FFFFFF / #0F1330, `--on-genda` #151A3A in both.
- Dark applies under `prefers-color-scheme: dark` unless `<html data-theme="light">`, and always under `data-theme="dark"`.
- Fonts: `--font-display`, `--font-body` (Anek Devanagari), `--font-mono` (JetBrains Mono), `--font-shloka` (Tiro Devanagari Sanskrit, not used by any rule yet), loaded from Google Fonts by a
  `<link>`. Body: 18px/1.75 (17px at 900 px and below).
- Local variables: `--gut` (side gutter, set on `.main`), `--p` (0 to 1: `.head .fill`, `.phase .fill`, `.meter > i`), `--v` (0 to 1: `.week i`).

Components (child classes and state attributes the CSS styles):
- Utilities: `.sr` (visually hidden), `.num` (tabular digits), `.muted`, `.small`, `.mono`, `[hidden]`.
- Shell: `.shell` > `.rail` (`.wordmark` + `span`; `.nav` with `a`, `a[aria-current="page"]`, `.lbl`, `.count`, `hr`; `.rail-foot`; `.sync[data-s="synced"|"saving"|"error"] > i`) and `.main` >
  `.page`, `.page.narrow`. Narrow: `.topbar`, `.tabs-bottom` (`a`, `button`, `[aria-current="page"]`, `.count`). `.iconbtn`. `.boot` (the start-up text) is styled in index.html.
- Page head and sections: `.head` (9px bar across the top) > `.fill`, `h1`, `.lede`, `.meta` (`b`); `.crumb` (`a`). Sections: `.sec > h2` or `h2.hang` (4px bar over the heading); `h3.sub`.
- Prose: `.md` (`p`, `ul`, `ol`, `li`, `strong`, `code`); `.codewrap` (`pre`, `code`, `.copy`); `.tok-k`, `.tok-s`, `.tok-c`, `.tok-n`, `.tok-blank`; `.katex`, `.katex-display`; `button.term`;
  `a.reslink`, `a.ext`, `a.modlink`; `.pop` (`b`, `.hi`, `p`).
- Controls: `.btn` (`.primary`, `.quiet`, `.small`, `.danger`, `[disabled]`); `.row`; `.field` (`> span` label) and `label.lab`; `input[type=text|number|date|search]`, `select`, `textarea`; `.seg`
  (`button[aria-pressed="true"]`); `.check` (square checkbox); `.chip` (`.ok`, `.warn`, `.solid`); `.panel`; `.note` (`.info`, `.bad`); `.empty`; `.meter > i`; `.form`; `#toasts`, `.toast`.
- Home: `.hero` (`h1 span`, `.lede`, `.lede b`); `.facts` (`li`, `b`, `span`); `.loop` (`li`, `b`, `span`); `.pace`; `.pace-out` (`li`, `b`).
- Roadmap: `.phase` > `.fill`, `.phase-info` (`.n`, `h2`, `p`, `.eta`), `.mods` > `.mod[data-s="doing"|"done"]` (`.id`, `b`, `.kind`, `.pending`).
- Today: `.today` > `.plan` (`> li`, `.t`, `h3`, `p`, `li[data-done="1"]`) and `.side > div` (`h3`, `.big`, `.big small`); `.week` (`i`, `i[data-today="1"]`, `span`).
- Module: `.mtabs` (`a[aria-current="true"]`, `.c`); `.overview` (`h3`); `.outcomes`; `.proj` (`dl`, `dt`, `dd`); `.stage` (`> header` with `.k`, `h2`, `p`; `> .what`); `.steps`;
  `.step[data-done="1"]`, `.step[data-open="1"]`; `.step-h`; `.step-t` (`b`, `.m`); `.step-x`; `.step-b` (`.resrow`, `.tip`); `.aifree`; `.concept` (`h3`, `h3 small`, `.one`); `.twocol` (`> div`, `>
  div.mis`, `h4`); `.deep`; `.pit` (`li`, `b`); `.pending-mod`; `.termlist`.
- Quiz: `.quiz-intro`; `.q` (`.qn` number, `.qt` question; `.q:first-of-type` gets the top bar, so give `.q` a tag no earlier sibling has); `.opts` > `.opt[data-s="right"|"wrong"]`, `.opt[disabled]`
  (styled as a full-width button; `.l` letter); `.why[data-ok="1"|"0"]` (`.verdict`); `.ans-row` (`input`); `.rubric` (`li`, `.check`); `.score` (`b`); `.attempts`.
- Revision: `.queues` (`> div`, `h3`, `.big`, `p`); `.flash` (`.prog`, `.card`, `.from`, `.front`, `.back`); `.rate` (four `button`s with `small`; `button[data-g="1"]` red border, `[data-g="3"]`
  teal border); `.cardlist` (`li`, `.b`); `.duelist` (`li`).
- Lists: `.filters` (`.field`, `.field.grow`, `.field.wide`, `details.more` > `.picks`, `details.tiernote`); `.modlist` (`li`); `.res` (`h3`, `.by`, `.tags`, `p`, `p.cav`, `details` > `summary`, `.act`, `.src`); `.tier[data-t="S"]`; `.gloss` (`li`, `b`, `.hi`, `p`, `.where`); `.alpha` (`button`); `.gloss-letter`;
  `.labgrid` (`a`, `b`, `p`); `.entries` (`li`, `.when`, `.txt`, `.err` with `dt`, `dd`); `.article` (`.md`); `.sources`; `.hits` (`li`, `.k`, `a`, `p`).
- Dialogs: `.scrim` (fixed overlay, centres its child); `.dialog` (`h2`); `.sheet` (`.nav a`).
- Tutor: `.tutor`; `.prompts` (`li`: text + action); `.chat`; `.msg.me`, `.msg.ai`; `.contract`.
- Labs (labs.css): `.lab` (`> h3`, `.lab-title`), `.lab-hero`; `.lab-canvas` (`canvas`); `.lab-controls`; `.lab-readouts`; `.lab-readout` (`span`, `b`); `.lab-slider` (`output`,
  `input[type="range"]`); `.lab-choice` (`.seg button`); `.lab-caption`; `.lab-try` (`b`, `ul`, `li`); `.lab-open` (`.lab-slot`); `.lab-grid`; `.lab-out`; `.lab table`, `td`, `th`;
  `.lab-names[data-stage="raw"]` (`li`).
- No rule exists for: `.hero-lab`, `.mbody`, `.inl`, `.math-i`, `.math-d`, and `.resrow` outside `.step-b`.
- Breakpoints (max-width): 900 shell and `.overview`; 1080 `.today`; 1040 `.hero`; 860 `.loop`; 820 `.gloss`; 760 `.pace`, `.phase`, `.twocol`; 700 `.pit`, `.cardlist`, `.res`; 560 `.step-b`; 520
  `.plan`. Reduced motion switches transitions off; print hides the rail, topbar and bottom bar; with `hover: none` the code copy button is always visible.

## 7. Course data files
Both are written by `node tools/build-index.mjs` from `tools/authoring/briefs.json`, `tools/authoring/resources.raw.json`, `tools/authoring/resources.hi/*.json`, the optional
`tools/authoring/resource-fixes.json` (absent now), and the module files found in `site/data/modules/`. The script also copies KaTeX into `site/vendor/katex/` if it is not there.

### site/data/index.json (one line of JSON)
```
{
  built: 'YYYY-MM-DD',
  course: { name },                                         // 'AI साधना'; unused by the site
  phases: [ { id: 'p0'…'p7', n, title, sub, goal, proof, mods: [module ids in learning order], hours } ],   // hours = sum of its modules
  order: [ all 62 module ids in learning order ],           // sprints: s1 after p0m3, s2 after p2m3, s3 after p3m4
  modules: { <id>: {
      id, phase, title, hours, kind: 'project' | 'foundation' | 'checkpoint' | 'sprint',
      project: 'one line',  ready: true | false,  sprint: true (sprints only),  labs: [lab ids used by the module],
      // only when ready (data/modules/<id>.json exists and has 5 stages):
      tagline, steps: [ [stepId, stageIndex 0-4, minutes, type, title], … ], n: { concepts, quiz, cards, math }, rebuildMin } },
  glossary: [ { t: term, h: Hindi gloss, o: one line, m: module id, c: concept id } ],   // modules without content give { t, m } only
  labs: [ { id, title, what, mods: [module ids], ready } ],   // ready = site/js/labs/<id>.js existed when the index was built
  totals: { hours, coreHours, modules, ready, steps }         // now 945, 443, 62, 1, 14
}
```
A sprint's `phase` is the phase of the module it follows. `labs[].ready` and `modules[].ready` change only when the index is built again, so run the script after adding a lab file or a module file.
Fields the existing JS reads: `built`, `phases`, `order`, `modules` (all fields except `sprint`, `tagline`, `labs`), `glossary`, `labs`, `totals` (all but `steps`).

### site/data/resources.json (an array, one object per line: one entry per registry item, 218, in registry order)
```
Hinglish entry: id, title, by, url ('' unless it starts with https://), search (a search phrase), kind, lang, cost, costNote,
                hours (number | null), tier, level, what, use, caveat, urlConcern (often ''), cat, mods
fallback entry (no Hinglish text written for the id): id, title, by, url, kind, lang, cost, costNote, hours: null, tier,
                what, use, caveat (these three in English), draft: true, cat, mods
lang: 'hinglish' | 'hindi' | 'english' | 'hindi-dub' | 'multi'       cost: 'free' | 'freemium' | 'paid'       tier: 'S' | 'A' | 'B'
level: 'beginner' | 'intermediate' | 'advanced'       mods: [module ids that use the resource]
cat: hinglish | llm | python | tools | core | vision | research | maths | data | community | science
kind (Hinglish entries): video | playlist | course | book | article | paper | docs | tool | dataset | interactive | code | community | programme
```
`kind` is free text in fallback entries (for example `video course`, `single video`, `reference`). Existing code reads `url`, `title`, `by`, `lang`, `cost`, `mods`.
- State on disk at the hand-over: both files are current builds. `resources.json` holds 218 Hinglish entries, none with `draft`, none with an empty `url`.
- Checks: `node tools/validate.mjs` (p1m1: 0 errors, 0 warnings), `node tools/validate-resources.mjs` (0 errors), `node tests/srs.test.mjs` (22,400 values match). `node tests/course.test.mjs`
  (40 scenarios, 388 assertions) reports 338 passing on this code; the 50 failures are labelled `[D01]` to `[D16]` and pin the defects listed in the design document, section B14.
  `tests/store.test.mjs` adds five tests, all failing on this code (the fourth patch adds a sixth, for D18). Most of those defects are also in section 8 below; D05, D06, D08, D10, D16 and D17 are not, because the audit that wrote
  this file did not look for them.

## 8. Known problems in the existing code (checked in the browser unless marked "read only")
1. store.js:83: `merge()` puts a `u` key into every nested map. After any merge (`importAll`, any sync merge) `ownCards()`, `journalEntries()`, `rebuilds()`, `quizAttempts()` (course.js:250, 329,
   197, 188) return one extra empty item: card totals are one too high, `quizDue()` returns `null`, and the module rebuild tab throws at module.js:241 (error page).
2. today.js:71: the diary save redraws the page before the draft is cleared, so the saved text stays in the box and a second click saves it again. Same order at module.js:228 (the rebuild note stays
   in its input).
3. course.js:113, 120, 137: phase, overall and forecast totals use `hours * 60`, done minutes are step sums (`p1m1`: 355 of 360). A finished phase never reads "पूरा हो चुका" (roadmap.js:22); where
   step sums exceed the hours, `p` goes above 1.
4. store.js:107-121, 134-145: after `wipeAll()`, `importAll()` of an older backup restores nothing (the `{ u: now }` stubs win the merge) yet returns the document count. Possibly intended; an import
   screen must not call it a success.
5. app.css:253: `.resrow` is styled only inside `.step-b`; in the concepts and maths tabs (module.js:169, 183) label, link and chip run together. Class `inl` (module.js:184) has no rule.
6. app.js:116-118: two overlapping renders of the same route (`rerender()` twice; a hot restore into a module hash, app.js:146-151) keep only the second cleanup; the first view's bus listener is
   never removed.
7. today.js:100, module.js:272: a full redraw on `data` drops keyboard focus to `body` (after ticking a step on Today, after switching cards on in a module). The steps tab patches in place and keeps
   focus.
8. store.js:95, 41: the ui object is saved 300 ms late and not flushed on `pagehide`; a draft typed just before the page closes is lost, and so is the ui reset of `wipeAll()` if the page reloads at
   once.
9. build-index.mjs:75, course.js:122: `totals.coreHours` (443; "Phase 0 से 4" on home and roadmap) leaves out the three sprints; `phases[].hours` and `overall().coreTotal` include them (457). Not
   sure which is intended.
10. course.js:220: an OK rebuild logged on the day the rebuild steps were ticked counts as repeat 1, so the 2-day repeat is skipped (next due in 7 days). Not sure this is intended.
11. course.js:166-169: with every module with content done, `currentModule()` returns `p0m1` (no content) and Today shows "0/0 steps". today.js:13, 58, 67, 92: a short day says 15 minutes; with
    cards due its rows show 5 + 10 + 5.
12. kit.js:124-127: every lab import error is shown as the "not ready" line and the error object is dropped: a syntax error in a lab file leaves nothing in the console.
13. Read only: home.js:137-138, kit.js:138-146: a lab still loading when its view or tab is left mounts afterwards and is never stopped. course.js:258-311: `cardCounts` counts stored states of cards
    no longer in a module file, `buildQueue` skips them, so the badge could stay above zero. app.js:70, 125: `main` is never focused after a route change; `document.title` never changes. store.js:
    no `storage` event listener, so two tabs of one browser each write whole documents from their own memory and the later write undoes the other tab's change to the same document.
14. Cosmetic: `.seg` inside `.field` or `.lab-choice` stretches to the full width (app.css:126, 131; labs.css:15); `fmtMin` gives "1 घंटे 55 मिनट" (core.js:118).
