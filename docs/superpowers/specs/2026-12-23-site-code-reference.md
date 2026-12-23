# AI साधना site: reference of the existing code

> First written by a read-only audit on 23 December 2026, before any fix. Rewritten whole in Task 17c so that it is
> true of the code at commit `a92ae0b` (17 modules written, 11 labs built, sync, tutor and every view in place).
> Names and parameter orders are copied from the code. Line numbers are left out on purpose, because they shift with
> every change: search for the name. Task 17b will change how the router loads views (each view's file loaded when it
> is first needed) and when `resources.json` is fetched; it updates sections 1 and 5 itself.

Read from `site/` (index.html, css/app.css, css/labs.css, every file in js/, js/ui/, js/views/ and js/labs/), the data
files in `site/data/`, `tests/smoke/run.cjs` with the flows in `tests/smoke/flows/`, and the tools in `tools/`.

Ground rules of the code base: plain ES modules, no build step, no framework; the only vendored library is KaTeX. DOM
is built with `h()`; no HTML string is ever inserted. UI text is Hinglish, hard-coded in the JS. A "day key" is a
`YYYY-MM-DD` string for a study day that runs from 03:00 to 03:00 local time; a "day number" is the integer the
scheduler uses for the same day. Content at this commit: 62 modules in the index, 17 written (`p0m1`, `p0m2`, `p0m3`,
`s1`, `p1m1` to `p1m6`, `p2m1`, `p2m2`, `p2m3`, `s2`, `p2m4`, `p2m5`, `p2m8`); 8 phases; 17 labs listed, 11 built;
505 glossary entries; 225 resources; 2 article pages.

## 1. How the app runs

### Boot (index.html, js/boot-guard.js, js/app.js)
`index.html` holds the colour tokens (`:root`), `#app` (with `#boot` > `#boot-msg`, text "Course खुल रहा है।"),
`#toasts[aria-live=polite]`, then `<script src="js/boot-guard.js">` and `<script type="module" src="js/app.js">`.
`boot-guard.js` is a classic script: it listens for `error` in the capture phase and, when a `<script>` failed to load
while `#boot-msg` is still there, writes "Site की एक file load नहीं हुई। Page दोबारा खोलकर देखिए।" into it.

`app.js` imports every view, `sync.js` and `ui/dialog.js` statically, so one missing file stops the whole app at the
boot text (boot-guard then says so). The only dynamic import is a lab file, in `labs/kit.js`.

`start(saved)`, in order:
1. `loadLocal()`; `uiRestore(saved.ui)` and `Object.assign(session, saved.session)` when a snapshot is given;
   `applyTheme()`.
2. `await loadIndex()`. On failure `#boot-msg` reads "Course की सूची load नहीं हो सकी। Page दोबारा खोलकर देखिए।" and
   start stops (no retry).
3. `setLookups({ term: termEntries, res: (id) => course.resMap.get(id) || null, mod })` for md.js.
4. `buildShell($('#app'))` replaces the boot block; the Google Fonts `<link>` (Anek Devanagari and JetBrains Mono,
   `display=swap`) is appended to `<head>` only now, so the first drawing never waits for that host; `drawSync()`.
5. `loadResources().catch(() => {})`: started, not awaited. A view that needs resources awaits `loadResources()` itself.
6. `location.hash = saved.hash` if it differs; `watchPlace()`; `hashchange` → `render(kept())`; a click on a link to
   the open address that names a concept (`#m-<id>-concepts-c<n>`) → `render()`; `bus.on('data')` → `refreshCounts()`,
   `applyTheme()` on `'*'` and `'meta'`, `drawSync()` and `warnStorage()` on `'*'`; a change of the system colour
   scheme → `applyTheme()`; `bus.on('onboard', openOnboarding)`; `refreshCounts()`.
7. `await render(saved.y is a number ? { y: saved.y } : kept())`.
8. `setInterval(checkDay, 60000)` and `visibilitychange` → `checkDay`.
9. `initSync()` (errors go to `console.warn`); `bus.on('sync')` and `bus.on('storage-failed')` → `drawSync`; after the
   sync answer or 5 s, whichever is first, `warnStorage()`, and from then on also on those two events.

Shell built by `buildShell(app)`: `#app` > `div.shell` + `nav.tabs-bottom`. `div.shell` > `aside.rail` + a `div` that
holds `header.topbar` and `main.main#main[tabindex=-1]`, where the views draw.
- `aside.rail` > `a.wordmark[href=#home][aria-label]` (text "AI " + `span` "साधना"), `nav.nav[aria-label=मुख्य]` (one
  nav link per NAV entry, an `hr` for the gap), `div.rail-foot` > `div.row` (`a.btn.quiet.small[href=#search]` "खोजिए"
  + the theme button), `div.sync#sync[data-s=local]` > `i` + `span`, and `p.sr[role=status]` (says aloud when keeping
  stops and when it is back).
- `header.topbar` > wordmark, `a.iconbtn[href=#search][aria-label=खोजिए]`, the theme button.
- `nav.tabs-bottom[aria-label=मुख्य]` > `a[data-nav]` for today, roadmap, review, labs (icon + plain `span`) +
  `button[data-nav=more][aria-haspopup=dialog]` "और".
- NAV (key, label, icon): today आज · roadmap Roadmap · review Revision · labs Labs · resources Resources · glossary
  शब्दकोश · gap · method तरीका · tools "Tools और खर्च" · journal डायरी · prefs Settings. A nav link is
  `a[href=#key][data-nav=key]` > icon + `span.lbl`; the review link also holds `span.count[data-count=review][hidden]`.
- The "more" button: `openModal(div.sheet[role=dialog][aria-modal=true][aria-label="और pages"])` > `nav.nav` with
  the NAV entries that are not in the bottom bar, plus "खोजिए" (`#search`) and "Course के बारे में" (`#home`); a click
  on a link closes it.
- The theme button (`button.iconbtn[data-theme-btn]`, in the rail foot and in the topbar): its icon (`sun` or `moon`)
  shows the theme in force, its `aria-label` says what a press does; a press calls `setSettings({ theme })` with the
  opposite of the theme in force.
- The rail shows above 900 px; the topbar and bottom bar at 900 px and below.

Exports of app.js: `applyTheme(changes = hostWatch.takeRecords())`, `rerender()` (= `render(place())`: draw the open
route again and hold the place) and `errorPage(e, again = reopen)`. A view may import them from `'../app.js'`
(prefs.js takes `applyTheme`, pages.js `errorPage`); that import is circular, so use them only inside functions, never
at module top level.

### Route to view
`render(at)`:
1. `mine = ++turn` (serial number); the previous `holdAt` is let go; `route = parse(location.hash)`;
   `key = route.view + ':' + (route.id || '')`.
2. The same hash asked for again before its first drawing was done (a double click) is still a new page and keeps the
   wanted place: `at = at || current.at`.
3. `sameView = key === current.key && current.done`. The previous cleanup runs (errors go to the console);
   `markNav(route)`; `#main` is emptied unless `sameView`.
4. `cleanup = await VIEWS[route.view](main, route, sameView)`. A throw or rejection goes to the console and, if no newer
   render has started, to `errorPage(e)`.
5. A render that a newer one overtook calls its own cleanup at once and stops there.
6. `document.title = '<text of the first h1 in #main> | AI साधना'`. After a route change (not `sameView`, not the first
   page of a visit) the focus goes to `#main`, unless the view has put it inside `#main` itself.
7. Scroll: with `at`, `holdAt(at)`; for a route that names a concept whose `#c-<id>` exists, nothing (module.js has
   scrolled to it); a new page goes to the top; on `sameView`, the tab strip `.mtabs` is scrolled to the top of the
   screen if it is above it. All router scrolls use `behavior: 'instant'`.

The place kept for Back and Forward:
- `place()` → `{ y, id, top }`: the scroll position and the first `.step` or `.concept` whose bottom is below the top
  bar, with its distance from the top of the window; only `{ y }` when there is none on the screen.
- `watchPlace()`: `history.scrollRestoration = 'manual'`; a scroll (150 ms after it stops) and every click (capture
  phase, before a link leads away) call `keepPlace()`, which stores `place()` in `history.state.place` with
  `replaceState`, but only once the page has settled (`settled` is false while a page is drawn).
- `kept()` → `history.state.place` or undefined. `hashchange` renders with `kept()`: Back and Forward return to the old
  place, a new link starts at the top.
- `holdAt({ y, id, top })`: scrolls so that the element `id` stands at `top` again (or to `y`), and keeps doing so on
  every size change of `#main` (a lab that arrives late, a view that scrolls in its next frame) until a wheel, touch,
  pointer or key event, the next render, or 10 s.
- `rerender()` keeps the place the same way.

`errorPage(e, again = reopen)`: `#main` > `div.page.narrow` > `.head` h1 "यह page खुल नहीं पाया।", `div.note.bad` (an
advice line and `p.mono` with the error message), and a button "दोबारा कोशिश कीजिए" that calls `again`. The default
`reopen` draws the route again as a new page.

`checkDay()` (every minute and on `visibilitychange`): when the study day has changed since the page was drawn, the
page is visible, nothing that takes typing has the focus and no `.scrim` is open: `refreshCounts()`, then `rerender()`
for every route except `#review` (which looks after the new day itself); a focused control that was redrawn gets the
focus back by id, else `#main`.

### Contract of a view function
`view(el, route, sameView)`
- `el`: `<main id="main">`, in the document. It is empty, except when `sameView` is true: then the DOM of the previous
  render is still inside.
- `route`: `{ view }`, `{ view: 'module', id, tab, at }` or `{ view: 'lab', id }`. `method` and `tools` are wrapped:
  `article(el, route, name)` gets the page name `'method'` or `'tools'` as its third argument.
- `sameView`: true when the previous render had the same `view:id` key and had finished (a tab change inside one
  module, `rerender()`, a new study day). No view reads it at this commit; module.js redraws its whole page each time.
- It may be sync or async (it is awaited). It fills `el` itself and replaces, not adds: every view ends with
  `clear(el).append(page)` (module.js through `keepFocus`). `page` is `div.page` (or `div.page.narrow`, the reading
  width) that starts with `div.head` > optional `div.fill` (`style --p` 0 to 1 draws progress in the title bar), `h1`,
  `p.lede`, optional `ul.meta`.
- Return value: a cleanup function, or anything else (ignored). It is called once: at the start of the next render
  (also a same-view render), or at once if a newer render started while this view was still loading.
- The router does not stop a slow async view from writing into `el` after the learner moved on. Async views guard
  themselves: they keep `const at = location.hash` and draw nothing when `location.hash !== at` after an await
  (module.js, `resources` in library.js, pages.js).
- A view may draw its own error page with `errorPage(e, again)` (pages.js, when its JSON did not load).
- Element ids such as `ph-<phaseId>`, `st-<stepId>`, `c-<conceptId>` cannot be link targets: every hash is a route.
  The address of one concept is the route `#m-<id>-concepts-<conceptId>`.

```js
export function roadmap(el) {                      // the smallest pattern: draw, redraw on data, return the unsubscribe
  const draw = () => { clear(el).append(h('div', { class: 'page' }, h('div', { class: 'head' }, h('h1', { text: '…' })))); };
  draw();
  return bus.on('data', draw);
}
```
Where the learner types or presses while data can change, the view redraws through `redrawer` (section 3,
ui/redraw.js) instead of at once: today.js, module.js (cards and rebuild tabs) and journal.js (the list).

### Events on the bus
There is no reactive layer. A view that shows learner data subscribes itself. `bus.emit` is synchronous; each
listener runs in its own `try`/`catch`.

| event | payload | emitted by |
|---|---|---|
| `data` | a document id: `meta`, `prog-<mid>`, `srs-<mid>`, `own-cards-<yyyy-mm>`, `act-<yyyy>`, `journal-<yyyy-mm>` | `store.change()` (every write helper in course.js), `store.adopt()` (sync), the `storage` event of another tab, and the delayed save when it finds that another tab changed a stored document |
| `data` | `'*'` | `importAll()`, `wipeAll()`, and any of the above when it brought an erase from another tab |
| `data` | `'meta'` | home.js, an extra emit after onboarding when the hash is already `#today` |
| `storage-failed` | none | store.js, the first time a `localStorage` read or write throws after load; a failed write probe in `loadLocal()` only sets `storage.ok = false`, which app.js reads after start (`warnStorage`) |
| `sync` | none | sync.js, whenever `[status(), problem()]` changes |
| `onboard` | none | today.js, the button `#td-pace`; app.js answers with `openOnboarding()` |

`setStep` and `rateCard` each emit two `data` events (the document, then `act-<yyyy>`); a change also announces any
document it took in from another tab first. `uiSet` emits nothing. Listeners at this commit: app.js (badge, theme,
sync line), today.js (`redrawer`, every id), roadmap.js (full redraw, every id), module.js (`'*'`, `prog-<id>`,
`srs-<id>`, `own-cards-*`), quiz.js (`'*'`, `prog-<id>`, only while the intro shows), review.js, `resources` in
library.js (`'*'`, `prog-*`: the current module may have changed), journal.js (`'*'`, `journal-*`), prefs.js (`data`,
`sync`, `storage-failed`), sync.js (`data`). A full redraw replaces the DOM inside the write call: clear a draft before
the call that emits `data` (today.js, module.js and journal.js do), and expect anything held only in the DOM to be gone
after it.

### Nav highlight, review badge, theme, sync line
- `markNav(route)` on every render: nav key = `roadmap` for a module, `labs` for a lab, else the view name. Every
  `[data-nav]` with that key gets `aria-current="page"`; the bottom "more" button gets it when the key is not one of the
  four bottom tabs.
- `refreshCounts` (debounced 120 ms; at start, on every `data` event and on a new day): `n = cardCounts().now +
  dueWork().rebuildsNow.length + dueWork().quizzesNow.length`; each `[data-count="review"]` gets `hidden = !n` and the
  text `n` or `99+`.
- Theme: `settings().theme` is `'auto'`, `'light'` or `'dark'`. `applyTheme()` sets `data-theme` on `<html>` to the
  chosen theme; on `auto` to the one the host set last (a `MutationObserver` watches the host's changes to the
  attribute), and removes it when the host set none (then the device's colour scheme decides). It also repaints every
  `[data-theme-btn]`. Settings offers all three choices (`#pf-theme-auto`, `-light`, `-dark`).
- `#sync[data-s]`: `local`, `saving`, `synced` or `error` (also for "nowhere": blocked storage and no account). Its last
  child is a `span` with the status text, a `button.btn.quiet.small` that calls `retry()` when a new try can help, or an
  `a.btn.quiet.small[href=#prefs]` when only Settings can explain. Texts: local "सिर्फ़ इस browser में सहेजा जा रहा
  है", saving "सहेजा जा रहा है", synced "सहेजा गया", error "Sync रुका है", nowhere "सहेजा नहीं जा रहा". It sits in the
  rail, so it shows only above 900 px; Settings shows the same state in `#pf-sync`.
- `warnStorage()`: a 6-second toast, once per state, when `storage.ok` is false: that the work is kept only in the
  Claude account, or that it is kept nowhere.

### Hot-reload snapshot
`hot = window.claude && window.claude.hot`. If `hot.snapshot` exists it is given a function that returns
`{ ui: uiAll(), hash: location.hash, y: window.scrollY, session }`. If `hot.ready` exists, `hot.ready(start)` (the host
calls `start` with the saved snapshot); otherwise `start(hot.data || {})`. On restore the ui keys are merged in, the
`session` object (an open quiz attempt, the tutor conversation) is put back, the hash is set and the page is held at
`y`. app.js is the only file that reads `window.claude.hot`; `caps.js` is the only file that calls `claude.use`.
`index.html` has the `claude:search` meta tag right after `<title>`.

## 2. Routes
From `parse()` and `VIEWS` in app.js. The leading `#` is dropped first.

| hash | route object | view function (file) |
|---|---|---|
| empty | `{ view: 'today' }` if `settings().onboarded`, else `{ view: 'home' }` | `today` / `home` |
| `#home`, `#today`, `#roadmap` | `{ view: <same word> }` | `home` (views/home.js), `today` (today.js), `roadmap` (roadmap.js) |
| `#m-<id>`, `#m-<id>-<tab>`, `#m-<id>-<tab>-c<n>` | `{ view: 'module', id, tab, at }` (`tab` and `at` are `''` when absent) | `moduleView` (views/module.js) |
| `#review` | `{ view: 'review' }` | `review` (views/review.js) |
| `#labs`, `#resources`, `#glossary` | `{ view: <same word> }` | `labs`, `resources`, `glossary` (views/library.js) |
| `#lab-<name>` | `{ view: 'lab', id: 'lab-<name>' }` | `labView` (views/library.js) |
| `#method`, `#tools` | `{ view: 'method' }`, `{ view: 'tools' }` | `article(el, route, 'method')`, `article(el, route, 'tools')` (views/pages.js) |
| `#journal`, `#prefs`, `#search` | `{ view: <same word> }` | `journal` (journal.js), `prefs` (prefs.js), `search` (search.js) |
| anything else, also `#module` and `#lab` | `{ view: 'home' }` | `home` |

- Module: the hash must match `/^m-(p[0-7]m\d{1,2}|s[1-3])(?:-([a-z]+)(?:-(c\d+))?)?$/` and the id must be in
  `index.modules`. Tabs of a written module: `about steps concepts math quiz cards rebuild tutor` (`math` only when the
  module has maths). Without a tab: the remembered tab (ui key `tab:<id>`), else `steps` when a step is done, else
  `about`. An unknown tab name: `location.replace('#m-<id>-<tab shown>')`, which fires `hashchange` and draws again.
  `at` is used only on the concepts tab. A module that is not written shows its short page, whatever the tab.
- Lab: the hash must match `/^lab-[a-z0-9-]+$/` and be an id in `index.labs`, ready or not; a lab that is not ready
  shows its page with the line "यह lab अभी तैयार नहीं है।".
- Reserved by the host and never used as routes: `settings`, `sidebar`, `customize`, `upgrade`, `downloads`,
  `comment-*` (spec B1).

## 3. Shared modules

### core.js
```
h(tag, attrs, ...kids)        → Element; tag 'frag' → DocumentFragment (attrs ignored)
append(el, kids)              → el; kids is an array, same rules as h          clear(el) → el, emptied
$(sel, root = document)       → first match or null        $$(sel, root = document) → Array of matches
icon(name, size = 20)         → <svg> 24x24 viewBox, stroke currentColor, aria-hidden
bus.on(type, fn)              → unsubscribe function       bus.emit(type, data): synchronous, each listener in try/catch
debounce(fn, ms)              → d; d(...a) restarts the timer; d.flush(...a) cancels it and calls fn now
uid()                         → short unique string (time in base 36 + 5 random characters)
dayKey(ts = Date.now())       → 'YYYY-MM-DD': the local date, the day before when the wall clock is before 03:00
dayNum(key) → integer         numDay(n) → key         addDays(key, n) → key         diffDays(a, b) → dayNum(b) - dayNum(a)
fmtDate(key) '23 दिसंबर 2026'   fmtShort(key) '23 दिस॰'   fmtMonth(key) 'दिसंबर 2026'   fmtWeekday(key) 'बुधवार'   fmtWd(key) 'बुध'
fmtMin(m)        '45 मिनट' | '1 घंटा' | '1 घंटा 55 मिनट' | '5 घंटे 55 मिनट'        fmtHours(x)  '6 घंटे' | '5.3 घंटे' | '1 घंटा'
fmtIvl(days)     'आज' | '1 दिन' | '3 दिन' | '1 महीना' | '2 महीने' | '1.2 साल'
relDay(key, today = dayKey())   'आज' | 'कल' | 'कल (बीता हुआ)' | 'N दिन बाद' | 'N दिन पहले'
dueLabel(key, today = dayKey()) a coming day as relDay gives it, a past day 'N दिन से बाक़ी' (for cards and rebuilds)
fmtSpan(weeks)   'लगभग 3 हफ़्ते' | 'लगभग 13 महीने' | 'लगभग 1.7 साल'
toast(msg, ms = 2600)         appends div.toast to #toasts, removes it after ms
copyText(text)                → Promise<boolean>: navigator.clipboard, then a hidden textarea and execCommand('copy')
esc(s) HTML-escape            norm(s) lower case + NFKC + single spaces + trim            reduceMotion() → boolean
session                       {}: state of the open page that a new published version must not lose: `quiz` (an
                              attempt in progress, quiz.js) and `tutor` (the conversation, tutor.js). Plain JSON;
                              in the hot snapshot, never stored or synced
```
- `h` attribute rules, in the object's key order; `null`, `undefined` and `false` are skipped: `class` → `className`;
  `text` → `textContent` (set before kids are added); `style` as an object → `el.style.setProperty(name, value)` per
  entry, so use CSS names (`'margin-top'`, `'--p'`); `on<event>` with a function → `addEventListener`; `checked` →
  `.checked`; `value` → `.value`, set after the kids, so `h('select', { value }, options)` selects the right option;
  `true` → empty attribute (`hidden: true`); anything else → `setAttribute(k, String(v))` (`for`, `aria-*`, `data-*`,
  `tabindex`, `role`, `min`, `max`).
- `h` kids are flattened to any depth; `null`, `undefined`, `false` are skipped; nodes are appended; any other value
  becomes a text node (`0` and `''` included).
- Icon names: `today roadmap review labs resources glossary method tools journal prefs search more ext down close sun
  moon home`.
- Exported, and imported by no other file: `append` (used by `h`), `fmtShort`, `esc`.

### md.js
```
setLookups(l)                 l = { term(key) → glossary entries[] | null, res(id) → resource | null, mod(id) → module entry | null }
md(src, cls = 'md')           → div.<cls> with the parsed blocks (empty div for empty or missing src)
inline(text, into = document.createDocumentFragment())   → into; parses inline marks and appends, e.g. inline(str, h('li')). text must be a string.
codeBlock(code, lang)         → div.codewrap > pre[tabindex=0] > code, plus button.copy "Copy" (toast on success or failure)
termKey                       = norm (imported by no other file)
```
Mini-markdown accepted:
- Blocks: a blank line, a fence or a list line ends a paragraph. A fence line (three backticks, optional language)
  opens a `codeBlock` that runs to the next fence line. Lines starting `- ` or `* ` → `ul`; `1. ` or `1) ` → `ol`
  (`start` from the first number when above 1); a line indented two or more spaces continues the previous item. Other
  lines are joined with a space into one `p`.
- Inline, in this priority: `` `code` `` → `code` · `$$…$$` → `span.math-d` · `$…$` → `span.math-i` · `[[term]]` or
  `[[term|shown]]` → `button.term[aria-expanded]` · `[text](res:<id>)` → `a.reslink[data-res]` · `**bold**` → `strong`
  · bare module ids `p3m7` and `sprint s2` → `a.modlink[href=#m-<id>]` when the id exists.
- A term button opens `div.pop[role=dialog][aria-label="शब्द का मतलब"]`, inserted right after the term (so Tab goes
  from the one to the other) and placed inside the window. It holds the entry (`b` term + `span.hi`, `p` one line) and a
  link: `#m-<module>-concepts-<concept id>` ("पूरी व्याख्या पढ़िए") when the entry has a one-line text, else
  `#m-<module>` ("वह module देखिए"). It closes on a second press of the term, a press or focus outside it, Escape
  (focus back to the term) and `hashchange`. An unknown term shows "यह शब्द शब्दकोश में अभी नहीं है।".
- A resource link: the resource's `url` in a new tab (`target=_blank rel=noopener`, `title` "<title> (<by>)") with the
  `ext` icon tied to the last word in `span.signed`; `#resources` when the id is unknown, the resource has no url, or
  resources are not loaded yet (pages.js fills these in later, see section 4). Links are resolved when the node is
  built, not when it is clicked.
- Not supported, shown as typed: headings, tables, quotes, nested lists, italics, images, plain URLs or
  `[x](https://…)`. A link to a page of the site, `[label](#route)`, is turned into a link only by pages.js.
- Two `$` signs in one paragraph are read as maths and there is no escape, so money cannot be written with `$`
  (GUIDE.md forbids it in module text; the same holds for any page text passed through `md`).
- Code colouring: Python when the language is empty, `py`, `python` or `python3` (`tok-c`, `tok-s`, `tok-k`,
  `tok-n`); in every language three or more underscores get `tok-blank` (a blank to fill in). Inline code is never
  coloured, only blanks.
- Maths: KaTeX is loaded on first use from `vendor/katex/katex.min.css` and `katex.min.js`; until then the TeX shows
  as text.

### srs.js
FSRS-5, default weights, long-term mode: every review schedules whole days, no same-day steps; target retention 0.9;
maximum interval 36500 days. Pure functions, no DOM. `node tests/srs.test.mjs` compares it with the `ts-fsrs` package
(needs `npm install` in `tools/`).
```
W                             the 19 weights
retrievability(t, s)          → probability of recall t days after the last review, for stability s
preview(card, elapsed = 0)    → { 1: {s, d, ivl}, 2: {…}, 3: {…}, 4: {…} }   grade 1 again, 2 hard, 3 good, 4 easy
                                card null or without s = new card; elapsed = whole days since card.last
review(card, grade, todayNum) → { s, d, last: todayNum, due: todayNum + ivl, ivl, reps, lapses }
isDue(card, todayNum)         → boolean (imported by no other file)
```
`ivl` is at least 1 day and strictly longer for each higher grade. `s` = stability in days, `d` = difficulty 1 to 10;
`last`, `due` are day numbers. course.js does not re-export these: review.js imports `preview` itself and passes
`elapsed = max(0, todayNum - st.last)`, as `rateCard` does. The name `review` clashes with the view.

### plan.js (the time model) and its mirror tools/build-course-plan.py
Pure arithmetic in whole minutes and whole days; no DOM, no stored data. `tools/build-course-plan.py` has the same
model (`day_budget`, `weekly_work`, `rebuild_estimate`, `simulate`), writes `tests/fixtures/forecast-reference.json`
from it, and `tests/plan.test.mjs` compares the two. Change them only together (spec B5).
```
GAPS = [2, 7, 30, 90]         days from the first pass to rebuild repeat 1, from repeat 1 to repeat 2, and so on
QUIZ_GAP = 7                  the delayed quiz comes back once, a week after the first pass
QUIZ_REPEAT = 15              minutes for the delayed quiz
DAILY_FIXED = 15              every study day: 10 minutes of cards and 5 of diary
WEEKLY_REVIEW = 30            minutes, taken from the last study day of each week
REBUILD_CAP = 45              the most minutes for one rebuild of a module that is not written yet
MIN_DAY = 10                  the least module work on a study day
rebuildEstimate(hours)        → min(45, 5 * ceil(1.5 * hours)): rebuild minutes of an unwritten module
dayBudget(d, minutes, days, weekend) → module minutes on day d (day 0 = first study day; weekend in hours):
                                0 when d % 7 >= days; else max(10, minutes - 15), and on the last study day of the
                                week max(0, that + weekend * 60 - 30)
weeklyWork(minutes, days, weekend) → the sum of dayBudget over one week
simulate({ order, firstPass, rebuild, minutes, days, weekend, due = [] }) → { finish: { id: day }, end }
```
`simulate` goes day by day: first the repeats that are due (oldest day first, then order of creation), then the first
pass of the next module in `order`. Finishing a first pass creates rebuild repeat 1 (`GAPS[0]` days later) and the
delayed quiz (`QUIZ_GAP` days later, round 0); finishing repeat r creates repeat r + 1. `due` holds repeats that
already exist: `{ day, minutes, id, round }`. It throws "simulate: this pace never finishes" past day 40000.

### store.js
localStorage keys: `aisadhana:v1:doc:<docId>` (one JSON document each), `aisadhana:v1:ui` (one JSON object of UI keys,
never synced), `aisadhana:v1:device` (this browser's name) and, for a moment at load, `aisadhana:v1:probe`. At import
the module reads the `ui` key and the device name and registers `pagehide`, `visibilitychange` and `storage`
listeners, so it needs `window`, `document` and `localStorage` (tests/shim.mjs provides them in Node).

Data model: a document is a tree of maps; the leaves are records: plain objects with a numeric `u` (time stamp of the
last change, ms) and no plain object inside (arrays are fine). The document root also has `u`; maps never do. A delete
is the record `{ u, del: 1 }`.
```
storage                       { ok, wrote }: ok false once localStorage has refused (a write probe at load, or any later
                              read or write); wrote: the last save of documents was kept whole
loadLocal()                   load every document; a write probe sets storage.ok; documents are pruned by resetAt()
docIds() → string[]           peek(id) → document | undefined (read only)          doc(id) → document, created as { u: 0 } if absent
device                        a short random name of this browser, kept in localStorage only; activity records use it
setRemote(r)                  r = { touch(id) }; set by sync.js
change(id, fn)                takes in what another tab stored of `meta` and of `id` first; fn(doc, now) mutates the
                              document and stamps each touched record with u = now; when something changed: doc.u = now,
                              saved after 200 ms, remote.touch(id); when nothing changed it leaves no trace. Then emits
                              ('data', id) for the document and for every document it took in ('*' after an erase)
adopt(id, merged)             replace a document with a copy of a merged one from the server; saved locally; emits ('data', id);
                              no remote.touch
merge(a, b) → merged          an undefined side loses; if either side is a record the larger u wins (tie: a); maps merge
                              key by key; `u` is written only where an input has a numeric u
stable(x) → string            JSON with sorted keys, for comparing two copies
uiGet(k, dflt)                uiSet(k, v): undefined, '' and null delete the key (0 is kept); only the keys this tab
                              changed are written, 300 ms later, over what is stored
uiAll() → the object          (saves what was waiting first)            uiRestore(saved): merge saved keys over the current ones, in memory
exportAll()                   → { app: 'ai-sadhana', v: 1, at: ISO time, docs: { <id>: copy of the document } }
importAll(data) → number      throws Error('यह AI साधना का backup नहीं लगता।') unless data.app === 'ai-sadhana' and
                              data.docs is an object; merges every document whose id matches /^[a-z0-9-]{1,60}$/
                              (a backup's `meta.reset` is dropped; a document with nothing nested is skipped; after an
                              erase, records older than it are re-dated to just after it); writes at once, so that
                              storage.wrote tells whether it was stored; remote.touch; emits ('data', '*'); returns how many were read
resetAt() → ms or 0           meta.reset.at          prune(d, t) → copy without records whose u < t
wipeAll()                     takes in every stored document, then every document becomes { u: now } and meta
                              { u: now, reset: { u: now, at: now } }; the emptied ui object and the documents are written
                              at once; emits ('data', '*'); settings fall back to defaults
```
- Time stamps: `now = max(Date.now(), resetAt() + 1, doc.u + 1)`, so a corrected clock never makes new work older than
  old work. `now` only orders changes: for a day or a time the learner sees, use `Date.now()` and `dayKey()`.
- Saving: documents 200 ms after a change, and at once on `pagehide` and when the page becomes hidden (the ui object
  too). Before writing, each document is merged with what another tab stored meanwhile, so two tabs add to each other's
  work instead of overwriting it. The `storage` event folds another tab's save into memory at once and emits `data`.
- `announce(ids, t0)` (internal) emits `('data', '*')` when the reset time changed meanwhile, else one event per id.

Documents and shapes, as written by course.js (`u` on every record and on the root):

| id | shape | writers |
|---|---|---|
| `meta` | `{ settings: { <name>: { v } }, reset?: { at } }`, one record per setting: `minutes, days, weekend, newCards, theme, onboarded, start` | `setSettings`, `wipeAll` |
| `prog-<mid>` | `{ steps: { <sid>: { d: 0/1, t: ms or 0, day: key or '' } }, quiz: { <ms>: { day, score, total, wrong: [qid] } }, explain: { <qid>: { text } }, rebuild: { <ms>: { ok: 0/1, note, day } }, checkpoint: { pass: 0/1, day } }` | `setStep`, `addQuizAttempt`, `setExplain`, `addRebuild`, `setCheckpoint` |
| `srs-<mid>` | `{ on: { v: 0/1 }, cards: { <kid>: { s, d, last, due, ivl, reps, lapses, first } } }` | `setCardsOn`, `rateCard` |
| `own-cards-<yyyy-mm>` (the month a card was made in) | `{ cards: { <id>: { front, back, mod, del: 0, and after the first rating s, d, last, due, ivl, reps, lapses, first } } }`; deleted: `{ del: 1 }` | `saveOwnCard`, `rateCard`, `deleteOwnCard` |
| `act-<yyyy>` | `{ days: { '<dayKey>@<device>': { min, steps, cards } } }`, one record per day and browser, added up by `activity(day)` | `logActivity` |
| `journal-<yyyy-mm>` | `{ entries: { <id>: { t, day, kind: 'note' / 'error' / 'weekly', text, mod, cause, fix, del: 0 } } }`; deleted: `{ del: 1 }` | `saveEntry`, `deleteEntry` |

`last`, `due`, `first` are day numbers; `day` is a day key; `t` and the map keys `<ms>` are `Date.now()` values, never
the stamp `now` of `change()`.

UI keys in use (`aisadhana:v1:ui`): `pace` (home calculator), `tab:<mid>`, `open:<mid>` (step to open), `draft:ocf:<mid>`,
`draft:ocb:<mid>` (own card in a module), `draft:rb:<mid>` (rebuild note), `draft:diary` (Today),
`draft:jn:note`, `draft:jn:error`, `draft:jn:weekly`, `draft:jn:open` (diary), `jkind`, `jform` (diary form kind; `jform`
is set by Today's weekly-review link for one visit), `draft:tutor:<mid>`, `minday:<dayKey>` (short day), `resf`
(resource filters), `q` (search query), `dirty:<docId>` (sync.js: a document the server does not have yet).

### course.js
State: `course = { index, resources, resMap: Map(id → resource), glossary: Map(term key → entries[]) }`. Constants:
`STAGES` (five `{ key, name, what }`: run चलाओ, study समझो, fill भरो, rebuild खुद बनाओ, lock पक्का करो); `KIND`
(project, foundation, checkpoint, sprint → label); `STEP_TYPE` (setup, do, watch, read, practice, predict, build,
explain, quiz, review → label); `REBUILD_GAPS` (= `GAPS` of plan.js).
```
loadIndex()                   async → index; fetch data/index.json (no-cache); fills course.glossary. Call once.
loadModule(id)                → Promise<module JSON> from data/modules/<id>.json; cached, so do not change the object; a failed load is tried again next time
loadResources()               → Promise<array>; fills course.resources and course.resMap; cached; a failed load is tried again next time
loadPage(name)                → Promise<JSON> from data/pages/<name>.json; cached, retried after a failure
mod(id)                       → index entry, undefined for an unknown id, null before the index is loaded
order() → module ids          phaseOf(id) → phase object          termEntries(t) → entries[] | null (ignores case and a trailing "(…)")
settings()                    → { minutes: 60, days: 7, weekend: 0, newCards: 6, theme: 'auto', onboarded: 0, start: '' } with
                                each saved value that is valid (minutes 30-120, days 5-7, weekend 0-6, newCards 0-20,
                                theme auto/light/dark, start '' or a real day); an invalid one counts as the default
setSettings(patch)            one record per key of patch, stamped now
weeklyMinutes(s = settings()) → weeklyWork(s.minutes, s.days, s.weekend): module minutes a week
stepDone(mid, sid) → boolean
setStep(mid, sid, done)       no-op when unchanged; writes the step, then logActivity(±minutes, ±1 step) on the day it was ticked
logActivity(day, add)         add = { min?, steps?, cards? } deltas to this browser's record of the day
activity(day)                 → { min, steps, cards }: the sum over every browser, floor 0
progress(mid)                 → { done, total, minDone, minTotal, p, status: 'todo' | 'doing' | 'done' } (step minutes; a module
                                without steps: minTotal = hours * 60, p 0)
remaining(mid)                → minutes of the module's hours still to do: 0 when done, at least 1 while a step is open
rebuildMinutes(mid)           → index rebuildMin, else rebuildEstimate(hours)
stageProgress(mid, si)        → { done, total, min } for stage index 0-4
phaseProgress(pid)            → { minDone, minTotal, p }; minutes are the modules' hours * 60, done minutes scaled to them
overall()                     → { minDone, minTotal, coreDone, coreTotal, modsDone, p } (core = modules placed in p0-p4, sprints included)
forecast(s = settings(), today = dayKey()) → { perWeek, mods: { <id>: { weeks, day } }, phases: { <pid>: { weeks, day } }, end }
nextSteps(budget, max = 4)    → [{ mid, sid, stage, minutes, type, title }]: undone steps of written modules, in order, to fill
                                budget minutes; at least one if any is left
stepsDoneOn(day)              → the steps ticked on that day, in learning order, in the shape of nextSteps
currentModule()               → the first written module that is not done; when all are done, the module after the last
                                written one (not written yet)
streak(today = dayKey()) → n  week(today = dayKey()) → 7 × { day, min, steps, cards }, oldest first
quizAttempts(mid)             → [{ t, day, score, total, wrong }], oldest first
addQuizAttempt(mid, a)        stores { day, …a } under Date.now(); a delayed repeat also logs QUIZ_REPEAT minutes
explainDraft(mid, qid) → text setExplain(mid, qid, text)
rebuilds(mid)                 → [{ t, ok, note, day }], oldest first      addRebuild(mid, ok, note): a repeat after the first day
                                logs rebuildMinutes(mid) once a day
checkpoint(mid)               → { pass, day } | null                       setCheckpoint(mid, pass)
rebuildDue(mid)               → { mid, due, round: 1-4 } | null           quizDue(mid) → { mid, due } | null
repeatsDoneOn(day)            → { rebuilds: [{ mid, ok }], quizzes: [mid] }: repeats done that day (a stuck rebuild counts)
dueWork(today = dayKey())     → { rebuilds, quizzes, rebuildsNow, quizzesNow }, each sorted by due; "Now" = due <= today
cardsOn(mid) → boolean        setCardsOn(mid, on)          cardState(mid, kid) → stored record | null
ownCards()                    → [{ id, front, back, mod, … }] not deleted, from every own-cards-* document
saveOwnCard(id, front, back, mid)   new cards go to own-cards-<this month>, an edit stays in its document
deleteOwnCard(id)             does nothing for an unknown id
cardCounts(today = dayKey())  → { due, fresh, freshToday, total, learned, now }; now = due + freshToday. Stored state only.
buildQueue(today = dayKey())  → Promise<item[]>: due cards (earliest first), then new cards up to today's remaining allowance
rateCard(item, grade, today = dayKey()) → { s, d, last, due, ivl, reps, lapses }; saves it, adds one card to today's activity
dueDay(st) → day key          journalEntries() → [{ id, doc, t, day, kind, text, mod, cause, fix }], newest first
saveEntry(entry) → id         entry = { text, kind = 'note', mod, cause, fix, and to edit: id, doc, t, day }
deleteEntry(entry)            needs entry.doc and entry.id          doc: re-export of store.doc
```
- `forecast`: days count from `s.start` when it is later than today, else from today. The modules with `remaining > 0`
  go to `simulate` in learning order with their remaining minutes; every module's `rebuildMinutes`; the repeats that
  already wait (`rebuildDue`, `quizDue`) as `due`. A module that is done gets `{ weeks: 0, day: today }`; a phase and
  `end` take the latest day of their modules.
- `rebuildDue`: the first rebuild is the latest tick day among the stage-3 steps, once all are ticked. Repeats count
  only on a later day, one per day; each later due day = day of the last OK repeat (or the first day) +
  `REBUILD_GAPS[OK repeats so far]`. `null` before that and after four. `quizDue`: first attempt day + 7, until an
  attempt exists on or after that day.
- `cardCounts`: modules whose cards are switched on and that are written (only ids in `cardIds`), plus own cards.
  `freshToday = min(fresh, settings().newCards - cards first rated today)`.
- `buildQueue` items: module card `{ key: '<mid>:<kid>', mid, kid, front, back, from, st }`; own card
  `{ key: 'own:<id>', own, front, back, from, st }`. `st` is the stored state, or `null` for a new card; `from` is the
  module title, or "आपका अपना card". It loads the JSON of every module with cards on and skips one that fails.
  `rateCard` does not change `item`; an own card that is in no document gets no state (only the day's card count).
- `saveOwnCard`: the caller makes the id (`uid()`).

### sync.js
Keeps the store and the artifact's database in step (spec B4). Every document of the store is one database document at
`data/users/<user id>/<docId>`; one listener on that collection brings the first state and every later change.
```
initSync(deps = {})           async; asks caps for 'db' and 'user' (60 s); with both, connects; else keeps waiting without a
                              limit and connects on a late answer. deps replace cap, setTimeout, clearTimeout, online (tests)
status()                      → 'local' (no account) | 'saving' | 'synced' | 'error'
problem()                     → null | { kind: 'unreachable' | 'stopped' | 'full' | 'too-big', retry: boolean, doc? }
                                (the worst kind first; `doc` names a document that a new try cannot help)
retry()                       → boolean: false when it starts nothing (still connecting, or nothing can be sent)
```
- Nothing is written before the server's first snapshot. A changed document is sent 1.5 s after its last change
  (`QUIET`), at most 4 at a time; one over 250,000 bytes is `too-big`; on `pagehide` and when hidden every waiting
  document goes at once. A document not yet on the server is remembered in the ui key `dirty:<docId>`, so a reload
  sends it again.
- What the server sends is pruned by the reset time, merged (`blend`: the same order on every device) and given to
  `store.adopt`. `setRemote({ touch })` tells it of every local change.

### caps.js
```
cap(name, ms = 60000)         → Promise<capability | null>: claude.use(name), asked once per name; null outside Claude, on a
                                refusal or after ms. cap(name, Infinity) waits without a limit.
```
Callers: sync.js (`db`, `user`), tutor.js (`sample`), prefs.js (`downloads`).

### quizlogic.js
Pure grading helpers (spec B6.1); tests in `tests/quizlogic.test.mjs`.
```
parseNumber(text)             → the one number in the text (Devanagari digits, 1,50,000, 20%, a leading minus) or null
scaleWord(text)               → 'thousand' | 'lakh' | 'crore' | 'million' | '' : the word that multiplies a typed number
gradeNumeric(item, text)      → |n - answer| <= tolerance (plus float noise)
normOutput(text)              → printed output without line-end and trailing-space differences
gradePredict(item, text)      → normOutput equal
gradeExplain(item, ticked)    → ticked.length >= ceil(0.6 * rubric.length)
optionOrder(n, attempt)       → index order: as written for attempt 0, shuffled (never as written) after that, same for the same attempt
plain(text)                   → mini-markdown as plain text (code kept, maths as a line of text), for the diary
```

### ui/dialog.js
```
openModal(box, { first, onClose } = {}) → close(): puts box in a div.scrim over the page, focus on `first` or the first
                              link or button; Tab stays inside; Escape (capture phase), a press on the scrim (not a drag
                              that began in the box) and hashchange close it; closing unlocks body scroll and returns the
                              focus to the opener, or to #main when the opener is gone; onClose runs once
confirmDialog({ title, body, okLabel = 'ठीक है', danger = false, word }) → Promise<boolean>
                              div.dialog[role=dialog][aria-modal] > h2#cd-title, p#cd-body, optional input#cd-word
                              (the ok button stays disabled until `word` is typed; spaces around it do not count),
                              button#cd-ok, button#cd-no "रहने दीजिए". True only through #cd-ok. The focus starts on
                              the input, else on #cd-no when danger, else on #cd-ok.
```
Used by app.js (the "more" sheet), home.js (onboarding), module.js, journal.js and prefs.js (`confirmDialog`).

### ui/redraw.js
```
keepFocus(root, draw, fallback = '') run draw (which replaces root's content); if the focus was inside root and its
                              element is gone, focus the element with the same id, else root.querySelector(fallback)
TWICE = 400                   ms: a second press this soon belongs to a double click
onePress(root, first = 'a, button, input, label') → stop(): after a press on `first`, the next click in root within
                              TWICE ms (or with detail > 1) is swallowed, so the second click of a double click does not
                              press the control that moved under the pointer; keyboard clicks always count
redrawer(root, draw, fallback) → { ask(), stop() }: ask() redraws through keepFocus at once, or as soon as no text box in
                              root has the focus and no pointer is held down
```
Users: today.js (`redrawer(el, draw, '#td-plan')`, `onePress(el)`, `keepFocus` for the short-day button), module.js
(`onePress(body, '.step .check, .step .finish')`, `redrawer(body, drawTab)` for the cards and rebuild tabs, `TWICE` for
the rebuild buttons, `keepFocus` around the whole page), review.js (`onePress(flash)`, `keepFocus`), journal.js
(`redrawer(list, drawList)`).

### ui/seg.js
`tidy(group)` → group: measures a `.seg` row of choices once it is on the page and on every size change; when the
choices wrap, it sets `data-grid` to `row` (fewer than 4), `2` (4) or `3` (more), and app.css lays them out as full rows
of equal cells. Used by `seg()` in home.js, the kind row of the diary, and `ctx.choice` in labs.

### ui/comment.js
`commentLine()` → `div.remark` > `p` (the offer, in Hinglish) + `claude-comment[hidden]` > `button.btn.small` "Comment
छोड़िए". The host's viewer drives the button and takes `hidden` off its tag where comments are offered; app.css shows
the line only then. Used at the foot of every tab of a written module (module.js). Settings has a `claude-share` tag in
its last section for the same kind of host-drawn control.

### labs/kit.js and labs/draw.js
A lab is one file `js/labs/<id>.js`, id matching `/^lab-[a-z0-9-]+$/` and listed in `briefs.json` → `labs`. It exports
`mount(root, ctx)` and `model` (its pure maths, fed by `tests/labs.test.mjs` with the numbers of
`tests/fixtures/labs-reference.json`, which `tools/build-lab-fixtures.py` writes); most labs export more, see "Other exports of the lab files" below. `root` is an empty `div.lab[data-lab=<id>]` (also class `lab-hero` on the start
page). `mount` is called synchronously and may return a stop function; a returned promise is ignored. Rules in the file
header: no outside libraries or network; works from 320 px wide; every control reachable by keyboard; colours only from
`ctx.colors()`; text in Hinglish; no animation that starts by itself when `ctx.reduced` is true.

| ctx member | returns | notes |
|---|---|---|
| `h`, `clear`, `hero`, `reduced` | the core.js functions; two booleans | `hero`: mounted with `{ hero: true }`; `reduced`: reduced-motion setting at mount time |
| `colors()` | `{ paper, surface, ink, 'ink-2', line, neel, mor, genda, kumkum, 'neel-soft', 'mor-soft', 'genda-soft', 'kumkum-soft', 'code-bg', ink2, mono, body }` | current token values as strings; call again in every draw |
| `onTheme(fn)` | nothing | `fn` runs when `data-theme` on `<html>` or the system colour scheme changes |
| `canvas({ aspect = 0.56, minH = 180, maxH = 460, label = '', draw })` | `{ el, canvas, redraw(), size() → [W, H], toLocal(event) → [x, y] }` | `el` is `div.lab-canvas`; the canvas has `role=img` and `aria-label=label`; height = width × aspect within minH and maxH; `draw(g, W, H)` gets a cleared 2D context in CSS pixels, on resize, theme change and `redraw()` |
| `handle(chart, { id, label, min, max, onstart, onmove, onkey })` | `{ el, place(x, y, onTop = false), say(text, now) }` | `div.lab-handle[role=slider][tabindex=0]`, 44 px, over a canvas made by `canvas()`; dragged by mouse or finger (`onmove(x, y)` in canvas pixels), moved by arrow keys (`onkey(dx, dy)`, up is dy = 1); `say` sets `aria-valuetext` and `aria-valuenow` |
| `slider({ id, label, min, max, step = 1, value, fmt = (v) => String(v), oninput })` | `{ el, input, value, set(v) }` | `label.lab-slider` > `span` (label + `output`) + `input[type=range]`; `oninput(number)`; `value` is a getter; `set` does not call `oninput` |
| `button(label, onclick, { primary = false, id } = {})` | `button.btn.small` | |
| `choice({ id, label, options, value, onchange })` | `{ el, value, set(v) }` | `div.lab-choice` > `span` + `div.seg[role=group]` (through `tidy`); `options` = `[[value, text], …]`; buttons get id `<id>-<value>`, `data-v` and `aria-pressed`; `set` does not call `onchange` |
| `readout(label, value = '')` | `{ el, set(text) }` | `div.lab-readout` > `span` + `b.num` |
| `live()` | `{ el, say(text) }` | `p.sr[role=status]`: `say` reads the text out once nothing new came for 500 ms (one message per drag); `say('')` empties it at once |
| `controls(...kids)`, `readouts(...kids)` | `div.lab-controls`, `div.lab-readouts` | pass nodes (`slider.el`), not the helper objects |
| `tryThis(items)`, `caption(text)` | `div.lab-try`, `p.lab-caption` | `items`: plain strings under the heading "इसे आज़माइए" |
| `loop(fn)` | `{ start(), stop(), running }` | `fn(dtMs)` per frame (dt at most 64) while the lab is on screen and the tab is visible; does not start itself |
| `rng(seed = 1)` | `() => number` in [0, 1) | same seed, same sequence |
| `onStop(fn)` | nothing | `fn` runs at unmount |

On unmount everything registered through ctx is stopped, then the function `mount` returned is called, then `root` is
removed.
- `mountLab(id, el, opts = {})` → Promise<stop function>. Rejects with `bad lab id` for a bad id. Appends the root to
  `el`. Without `opts.ready` (the lab's `ready` in the index) nothing is requested and the root shows the muted line
  "यह lab अभी तैयार नहीं है।". With it: `p.muted[role=status]` "Lab खुल रही है…", then `import('./<id>.js')`. A failed
  import goes to `console.warn` and shows "यह lab खुल नहीं पाया।" with a button "दोबारा कोशिश कीजिए" (the retry adds
  `#<n>` to the address, so the browser really asks again). A file that arrives after the root left the page is never
  started. If `mount` throws: `console.error` and `p.note.bad` "यह lab चल नहीं सका। Page दोबारा खोलकर देखिए।".
  `opts.hero` gives the large form.
- `labOpener(id, title, ready)` → `div.lab-open`: a `button.btn.small` that mounts or removes the lab in place ("Lab
  खोलिए: <title>" / "Lab बंद कीजिए"), a link `a.small[href=#<id>]` "पूरे page पर खोलिए" and `div.lab-slot`. The element
  has a method `stop()`; whoever throws the element away calls it (module.js keeps these in its `stops` list).
- `labs/draw.js` (shared drawing of the labs with two groups of points): `mark(g, c, group, x, y)` (group 1 a marigold
  dot with a dark edge, group 0 a blue square), `legend(items)` → `ul.lab-legend` of `[kind, text]` (`i[data-kind]`
  draws the mark, see labs.css), `shade(g, c, box, ps, n)` (colours a box by sigmoid outputs on an (n+1)² grid),
  `crossing([w1, w2], b, lo, hi)` → the two points where the line w·x + b = 0 crosses the square, or null.
- Built labs: `lab-first-model`, `lab-pixels`, `lab-line-fit`, `lab-threshold`, `lab-overfit`, `lab-neuron`,
  `lab-nn-playground`, `lab-kmeans`, `lab-vectors`, `lab-softmax`, `lab-tokenizer`. Their control ids carry a short
  prefix of their own (`lfm-`, `llf-`, `lth-`, `lnu-`, `lnn-`, `lkm-`, `lve-`, `lsm-`, `ltk-`, …), which the smoke flow
  `labs` uses.
- Other exports of the lab files. `tests/labs.test.mjs` imports each lab file whole and hands it to that lab's check as
  the third argument (`check(file.model, FIX[id], file)`), which tests these names too. The pattern for a new lab: the
  data the learner sees and every sentence worked out from numbers are exported as plain values and pure functions (no
  DOM), so that the test can reach them. `lab-pixels` and `lab-tokenizer` export only `mount` and `model`. Two names
  occur in more than one lab with different meanings (`START`, `tell`).
  - `lab-first-model`: `NAMES` → array of the 200 first names the model reads (lower case a to z, 3 to 10 letters, none
    twice; mixed so that the first 10 are as varied as all of them).
  - `lab-kmeans`: `CUSTOMERS` → 50 `[visits a month, average bill in ₹100]`. `GOOD`, `BAD` → for k = 2 to 6, k starting
    centres (`GOOD[k]` ends at the smallest inertia known for that k, `BAD[k]` gets stuck far above it).
    `tell(s, best)` → `{ title, line }` about a run `s` of `model.begin`/`model.half` (`phase` start, assigned, updated
    or done); `best` is the smallest inertia known for its k. `tellElbow(tried, best)` → one string about the ks run to
    the end so far (`tried` and `best`: k → inertia).
  - `lab-line-fit`: `MONTHS` → 12 `[ad money in ₹1,000, leads]`. `FROM` → `[1, 10]`, the `[slope, intercept]` where
    the runs start. `RATES` → `[0.0003, 0.03, 0.06]`, too small, good and too large. `RUN` → 100, the steps of one long
    run. `LIMIT` → 10000, a loss above it has run away. `SLIDERS` → `[[-2, 8], [0, 20]]`, the ranges of slope and
    intercept. `namePlaces(curves, box, floor)` → `[{ x, y }, …]`, the top left corner of each curve's name in the
    picture of the losses (`curves`: `{ line: [[x, y], …], w }`, `box`: `{ x0, x1, y0, y1 }`, `floor`: the y of one
    more line to keep clear of).
  - `lab-neuron`: `MANGOES` → 16 `[yellow, soft, ripe]`, both inputs 0 to 10, ripe 1 or 0.
  - `lab-nn-playground`: `whyNot({ activation, rate, units }, losses)` → one string: why training ended short of all
    the points (no activation, a rate above or below the one that suits, else too few units or a new start).
  - `lab-overfit`: `FIRST_SET` → 8, the seed of the first points (`model.sales(ctx.rng(FIRST_SET))`; "नए आँकड़े
    लीजिए" adds 1).
  - `lab-softmax`: `WORDS` → 7 `[word, score at the start]`. `pct(p)` → a percent with one decimal ("0%" and "100%"
    only for exactly 0 and 1, "<0.1%" and ">99.9%" next to them). `tellScores(scores, chosen)` → `{ title, line }`.
    `tellNext(r, { T, k, p })` → one string about temperature, top-k and top-p (`r` is what `model.next` gave).
    `tellDraws(counts, probs, earlier)` → one string about the 100 draws (`earlier`: the counts of the leading word in
    the draws before, with the same settings).
  - `lab-threshold`: `SCORES` → the 60 scores of the model (two decimals, between 0 and 1; the first 9 bought).
    `LABELS` → 60 × 1 (bought) or 0. `START` → `{ t: 0.5, cost: 150, gain: 2000 }`. `COST` → `[10, 600]`, ₹ for one
    call. `GAIN` → `[500, 10000]`, ₹ earned from one customer. `stack(xs, gap)` → the row of each mark (0 is the
    lowest) so that marks in one row are at least `gap` apart.
  - `lab-vectors`: `EDGE` → 8 (both numbers of an arrow run from −8 to 8, whole numbers). `START` →
    `{ a: [4, 1], b: [2, 4] }` (a the customer, b the dish). `TURN` → `{ customer, dishes }`, the arrows of the first
    experiment, all 5 long. `cosText(c)` → a cosine as text: two decimals, more where two would show 1 or 0 for what
    is only near it, "−" as the minus. `tell(a, b)` → `{ kind, title, line }`, `kind` one of zero, right, same,
    opposite, near, far. `tellScale(a, b, which, times)` → one string about making arrow `which` ('a' or 'b') `times`
    (2 or 0.5) as long.

## 4. What the views do
Every view below is a function of the view contract (section 1) unless it says otherwise.

### views/home.js
Exports: `home(el)`, `openOnboarding()`, `seg(id, label, options, value, onPick)`, `MIN_OPTS`, `DAY_OPTS`,
`WEEKEND_OPTS`, `paceLines(s)`.
- `home(el)`: sync, no bus subscription. `div.page` > `section.hero` (or `section.hero.solo` when the first-model lab is
  not ready) > `div.hero-text` (h1 of two `span`s, `p.lede`, a row with "आज से शुरू कीजिए" (opens onboarding) or the
  link `#today` once onboarded, and the link `#roadmap`), `div.hero-lab` (only when `lab-first-model` is ready; the lab
  is mounted there with `{ hero: true, ready }` and the cleanup stops it), `ul.facts`; then four `section.sec`: `ol.loop`
  from `STAGES`; the phases as `ul.pace-out`; the pace calculator (`div.pace`); how memory is kept (link `#method`);
  and a last line with what is written so far and `index.built`.
- `seg(…)` → `div.field` > `span#<id>-l` + `div.seg[role=group][aria-labelledby=<id>-l]` (through `tidy`) with one
  `button#<id>-<value>[aria-pressed]` per `[value, text]` option. A click moves the pressed state and calls
  `onPick(value)`. No setter; `value` is compared with `===`.
- `MIN_OPTS` 30, 45, 60, 90, 120 minutes; `DAY_OPTS` 5, 6, 7 days; `WEEKEND_OPTS` 0, 2, 4, 6 hours; each
  `[number, Hinglish label]`.
- `paceLines(s)` → `{ perWeek, rows: [{ label, hours, weeks, by, text }] }` for `s = { minutes, days, weekend, start }`:
  five milestones (to the end of phase 1, 3, 4, 5, and the whole course), from `forecast(s)`; `by` = `fmtMonth` of the
  finish day, `text` = "पूरा हो चुका" when every module up to there is done, else `fmtSpan(weeks)`.
- The calculator starts from the saved settings and, before onboarding only, the ui key `pace` on top of them; a pick
  writes `pace`. Ids `pace-min`, `pace-days`, `pace-wk`.
- `openOnboarding()`: `openModal(div.dialog[role=dialog][aria-modal=true][aria-labelledby=ob-h])` with three `seg`s
  (`ob-min`, `ob-days`, `ob-wk`) and `input[type=date]#ob-start`. Confirm "आज का काम देखिए" →
  `setSettings({ minutes, days, weekend, start, onboarded: 1 })`, close, go to `#today` (or, already there, emit
  `('data', 'meta')` and focus `#td-short`). "अभी नहीं", Escape and a scrim click close it.

### views/today.js
Export: `today(el)`; sync. Draws the day's work from `planDay` (internal) and redraws through `redrawer(el, draw,
'#td-plan')` on every `data` event, and when the page comes back (`visibilitychange`, `focus`) on a new study day.
`onePress(el)` guards double clicks. Returns a cleanup that stops all of these.
- `planDay(day, s, cards, doneSteps)` (internal) fills `s.minutes` in a fixed order: cards (`cards` minutes) and diary
  (5), the weekly review (30, on Saturday or Sunday when an earlier day of that week has something to look back on; from
  the extra weekend hours when there are any), one rebuild and one delayed quiz (the longer waiting first; a rebuild
  longer than what is left is begun when 10 or more minutes remain), then new steps (up to 4; one that does not fit is
  begun when 10 or more minutes remain). What was done today keeps its share, so doing the work never adds more. It
  returns `{ review, done, now, later, steps, offer }`.
- `ol.plan#td-plan[tabindex=-1]` rows (`li` > `div.t` time + `div` with h3, p, actions; `li[data-done=1]` strikes the
  title): Revision (a link `#review` while cards wait), the weekly review (link `#journal`, sets ui `jform` to `weekly`), today's
  done repeats, the repeats to do (`#m-<mid>-rebuild`, `#m-<mid>-quiz`), the steps ticked today, the next steps (link
  `#m-<mid>-steps`, which also sets ui `open:<mid>`; `label` with checkbox `#td-<mid>-<sid>`), the diary
  (`textarea#td-diary`, `#td-save`, link `#journal`), and the repeats that wait for another day ("कल भी चलेगा").
- Short day (ui `minday:<dayKey>`, the button `#td-short[aria-pressed]`): cards (10 minutes, at most `SHORT_DAY` = 10
  cards) and diary (5 minutes); the next step is offered as "चाहें तो" and adds no minutes; repeats are left out. With
  everything written done, a row says so (or names the next module, not written yet).
- `aside.side`: streak and 7-day bars (`.week > i[style=--v][data-today]`, `.week > span` weekday), percent to the own
  GPT (`overall().coreDone / coreTotal`, `.meter`) with `fmtMonth(forecast.phases.p4.day)`, and the current module.
- `#td-pace` "अपनी रफ़्तार चुनिए" (only before onboarding) emits `onboard`.
- ui keys: `minday:<dayKey>`, `draft:diary`; writes `open:<mid>` and `jform`. Imports `SHORT_DAY` from review.js and
  `QUIZ_REPEAT`, `WEEKLY_REVIEW` from plan.js.

### views/roadmap.js
Export: `roadmap(el)`; sync; returns `bus.on('data', draw)`; full redraw on every `data` event. Bars grow from 0 on the
first draw unless reduced motion is set. No ui keys.
- DOM: `div.page` > `div.head[style=--p]` (h1, `p.lede` with `totals.coreHours`, `ul.meta` with the weekly minutes, the
  remaining span and a link `#prefs`) + per phase `section.phase#ph-<pid>[style=--p]` > `div.fill`, `div.phase-info`
  (`.n`, h2, goal, proof, `p.eta`: "पूरा हो चुका" or hours and the finish month), `ul.mods > li > a.mod[href=#m-<id>]
  [data-s=todo|doing|done]` (`span.id` > id + `span.kind` and hours; `b` title; `span.small.muted` step count while
  doing; `span.pending` "content जुड़ रहा है" for an unwritten module).

### views/module.js
Exports: `moduleView(el, route)` (async), `resRow(resId, part, label = 'Resource')` and `LANG` (language labels, also
used by library.js).
- `resRow` → `div.resrow`: `b` label, link (`a.ext` to the url in a new tab, or `#resources`), `span.chip` language,
  optional `span.chip.warn` cost ("Paid" / "कुछ हिस्सा paid"), optional line "कौन-सा हिस्सा: " + `inline(part)`.
  Unknown id → label + the id. It reads `course.resMap`.
- Unwritten module (`ready: false`): awaits `loadResources()` (a failure is ignored), then a short page: `.head`
  (crumb, h1, meta), `.pending-mod` with when the learner would reach it at this pace (`forecast`), the project line,
  the concept terms as `ul.termlist > li.chip`, up to 8 resources. Returns `null`.
- Written module: `await Promise.all([loadModule(id), loadResources()])`; draws nothing when the hash changed
  meanwhile. Then `div.page` > `div.head[style=--p]` (`p.crumb`, h1, `p.lede`, `ul.meta` with `li[data-r=count]`) +
  `nav.mtabs[aria-label]` (`a#mt-<tab>[href=#m-<id>-<tab>][aria-current=true|false]`, counters `span.c[data-c=<tab>]`;
  the current tab is scrolled to the middle of the strip) + `div.mbody` + `commentLine()`. A tab change is a hash
  change, so the whole view runs again; the page is put in through `keepFocus`.
- Tabs: `about` (why, outcomes, prerequisites, project `dl`, button-link to the steps, pitfalls `ul.pit`, `refresh`
  note, next module); `steps` (five `section.stage`, each `ol.steps` of `li.step#st-<sid>[data-done][data-open]` with
  `div.step-h` > checkbox `#cb-<mid>-<sid>`, `button.step-t[aria-expanded][aria-controls]`, `button.step-x`; body
  `div.step-b#sb-<sid>` filled on first open with `resRow`, `md(detail)` (a last paragraph starting "हो गया जब" gets
  class `when`), `labOpener`, `div.note.tip`, and `div.row.step-end` with a link to the quiz or cards tab where the step
  is one, and `button.finish`. Ticking closes the step and opens the next undone one; the ui key `open:<mid>` names the
  step to open and scroll to); `concepts` (`article.concept#c-<cid>`, `.one`, `labOpener`, `.twocol`, `ul.deep` of
  `resRow`; a route with `at` focuses that concept's h3 and scrolls to it); `math` (`article.concept` per topic: need,
  explain, `resRow`, a hand task in `div.note` with `md(…, 'md inl')`, the answer behind a button); `quiz` →
  `renderQuiz(body, m)`; `cards` (`#mc-on` switches cards on or off, `ul.cardlist` with each card's next day, own cards
  with `#oc-del-<id>`, the form `#oc-front`, `#oc-back`, `#oc-save`, title `#oc-h`); `rebuild` (task, criteria,
  schedule, `#rb-note`, `#rb-ok`, `#rb-no` (a second press within `TWICE` is ignored), `ul.attempts`, checkpoint with
  `details.pass > summary#cp-how` and `#cp-pass`); `tutor` → `renderTutor(body, m)`.
- On `data` for `'*'`, `prog-<id>`, `srs-<id>`, `own-cards-*`: the head is patched; the steps tab patches its rows in
  place (focus stays); the cards and rebuild tabs redraw through `redrawer`; the other tabs are never redrawn (quiz and
  tutor keep their own state until their stop function runs).
- ui keys: `tab:<mid>`, `open:<mid>`, `draft:ocf:<mid>`, `draft:ocb:<mid>`, `draft:rb:<mid>`.
- Module JSON fields it reads: `title, tagline, hours, kind, why, outcomes, prereq, project.{name, brief, deliverable,
  dataset, compute, stretch}, pitfalls[{trap, fix}], refresh, stages[].steps[{id, type, title, minutes, detail, res,
  part, tip, lab, aiFree}], concepts[{id, term, hi, oneLine, explain, analogy, misconception, lab, deep[{res, part}]}],
  math[{topic, need, explain, res, part, handTask, answer}], quiz.length, cards[{id, front, back}], rebuild.{task,
  criteria, minutes}, checkpoint.{title, tasks, pass}`; quiz.js and tutor.js read the rest. Not read by any code:
  `cards[].concept`, `math[].id`, `stages[].key`.

### views/quiz.js
Export: `renderQuiz(body, m)` → the unsubscribe of its `data` listener. `body` is the emptied `div.mbody`, `m` the
cached module JSON (copy before reordering). It draws one of three states: the intro (`div.quiz-intro`, `#qz-start`,
past results, the due repeat; the only part that follows saved data), an attempt (`div.qlist` of `article.q[data-q]`
with `p.qn#qn-<qid>`, `md(q, 'qt md')`, code; per type: `div.opts` of `button.opt[data-i][data-s]`, a `form.ans` with
`#qz-<qid>` and `div.ans-row`, or an explanation box with a rubric to tick (`#qz-<qid>-<k>`); feedback in
`div.why[data-ok]`; `div.row.qend` with `#qz-finish` and `#qz-unticked`), or the result (`div.score`, `#qz-read`
(concepts to read again under 70 %), `#qz-next`, `#qz-log` (writes the missed questions to the diary as `error`
entries, once), `#qz-again`, and the missed questions as `article.q.missed`).
- The attempt in progress lives in `session.quiz = { mid, n, done }`, so a tab change or a new published version does
  not lose it; the last result lives in a module-level variable for the open page. Finishing calls `addQuizAttempt`
  (`{ score, total, wrong }`) and ticks the module's quiz step.
- Quiz items (GUIDE.md): mcq `{ id, type, concept, q, options[4], answer: index from 0, why }`; predict `{ id, type,
  concept, q, code, answer: exact output, why }`; numeric `{ id, type, concept, q, answer, tolerance, unit, why }`;
  explain `{ id, type, concept, q, rubric[3-5], model }`. `concept` names the concept to read again; without it the
  concept is guessed from the words. Explanation drafts are kept with `setExplain`; a draft older than the last attempt
  is not shown.

### views/tutor.js
Exports: `renderTutor(body, m)` → stop function; `tutorMode(m, hasSample)` → `'closed'` (checkpoint modules) |
`'chat'` | `'prompts'`; `buildMessages(m, history, question)` → the messages of one call (a standing preface as the first
user turn, up to 20 recent turns within 30,000 characters, the question); `shorten(turns, sent)` → what stays of a
conversation after a call was too long.
- DOM: `div.tutor` > `h2.hang` with the five rules (`ol.contract`), a section "गुरु से बात" with the chat or the line
  `#tu-paste` (and `#tu-question` with a kept question), and the ready prompts (`ul.prompts`, Copy buttons).
- The chat appears only when `cap('sample')` gives the capability: `div.chat[role=log]` of `div.msg.me` /
  `div.msg.ai` (+ `div.row.msg-acts`: Copy, "डायरी में जोड़िए"), `textarea#tu-input`, `#tu-send`, `#tu-stop`,
  `#tu-usage`. The conversation lives in `session.tutor = { mid, turns }` (one module at a time, never stored); the
  unsent question in the ui key `draft:tutor:<mid>`. Errors of the host (`rate_limited`, `prompt_too_large`, `refused`,
  `not_granted` and the like) each have their own line.

### views/review.js
Exports: `review(el)` and `SHORT_DAY` (= 10, also used by today.js).
- DOM: `div.page` > `div.head` (with `.fill` and `--p` for today's share of cards) + `div.queues` (three boxes: today's
  cards, due rebuilds, due quizzes) + a slot for module files that did not load (with `#rv-retry`) + `div.flash` (the
  session) + `section.sec` (`ul.duelist` of rebuilds and quizzes due in the next 7 days).
- The session: `.flash` > `div.prog` + `div.card` (`.from`, `.front#rv-q`, `.back#rv-a`) + either `div.row.act` with
  `#rv-show` / `#rv-seen` or `div.rate[role=group]` with `button#rv-g1`…`#rv-g4[data-g]` (interval from srs `preview`
  in `small`), and `p.hint` (`.keys` with the keyboard line). Cards rated "फिर से" come back once at the end without a
  rating. The end: `div.card#rv-end` with `#rv-back` and, when more cards wait, `#rv-more`. Nothing to ask: `div.empty`
  with what comes next.
- Keys: Space or Enter shows the answer (or ends a second look), 1 to 4 rate. On a short day the session takes at most
  `SHORT_DAY` cards. `onePress(flash)` guards double clicks. A new study day while the page is open restarts what is not
  under way.

### views/library.js
Exports: `resources(el)` (async), `glossary(el)`, `labs(el)`, `labView(el, route)`.
- `resources`: awaits `loadResources()` (draws nothing when the hash changed meanwhile). `div.filters` (`#rs-q`,
  `details.more` with `#rs-cat`, `#rs-lang`, `#rs-cost`, `#rs-tier`, `#rs-now` "only my current module",
  `details.tiernote`), `#rs-n` (count, `role=status`), `#rs-clear`, `p.empty`, then one `section.sec` per category with
  `article.res[data-id]` entries (`h3`, `.by`, `.tags` with `span.tier[data-t]` and chips, `p`, `details` with use,
  caveat, cost note and `ul.modlist`, `div.act` with the "खोलिए" link, `div.src` with the link state and the search
  phrase `span.phrase` with a Copy button). Filters are kept in the ui key `resf`. The heights of the entries are
  remembered for the next visit, so that Back finds the same entry.
- `glossary`: `#gl-q`, `nav.alpha` of letter buttons, `#gl-n`, one `section` per letter (`h2.gloss-letter`,
  `ul.gloss`); an entry links to its concept (`#m-<mid>-concepts-<cid>`) or says that its module is not written yet.
- `labs`: `ul.labgrid` of `a.labcard[href=#<id>]` (ready) or `div.labcard` + chip "अभी बना नहीं", with `ul.modlist`.
- `labView`: `.head` with a crumb to `#labs`, the lab mounted with `mountLab(id, slot, { ready })`, the modules that use
  it.

### views/pages.js
Export: `article(el, route, name)` (async). `loadPage(name)`, then `div.page.narrow` > `.head` (h1 `title`, `p.lede`,
`ul.meta` "पिछला update: <month>") + `div.article`: every `h` block opens a `section.sec` with an h2; `md` blocks go
through `md()`, `note` blocks become `div.note.<kind>`, `table` blocks become `table.atable` (`.stack` with three columns
or more: one block per row on a phone, each cell labelled from `data-label`), with explicit table roles. Inside text,
`[label](#route)` becomes a link to a page of the site. Resource links drawn before `resources.json` arrived get their
address when it does. A page that does not load shows `errorPage(e, retry)`.

### views/journal.js
Exports: `journal(el)`, `CARD_CAP` (600 characters a card side), `cut(s, n)` (the first n characters, never half a
character pair) and `cardSide(side, id, value, onInput, full = '')` → `{ area, els }` (one side of an own card with its
count `#<id>-n`; module.js uses it too).
- The form (`div.form`): a row of kinds (`#jn-k-note`, `#jn-k-error`, `#jn-k-weekly`) "रोज़ की डायरी", "Error log",
  "हफ़्ते का review"; their boxes (`#jn-text`, `#jn-cause`, `#jn-fix`; 4,000 characters per entry); `#jn-mod`;
  `#jn-save`. Each kind keeps its own draft (`draft:jn:<kind>`).
- The list: `h2#jn-list`, filters `#jn-fk` and `#jn-fm`, months as `h3.sub` + `ul.entries` of `li[data-id]` (`.when#jw-
  <id>` with date, kind chip and module link; `p.txt` or `dl.err`; buttons `#jb-card-<id>` (error entries: make a card),
  `#jb-edit-<id>`, `#jb-del-<id>`). An entry opens in place as an edit form (`#je-<id>-<field>`, `#je-<id>-save`,
  `#je-<id>-cancel`) or a card form (`#jc-<id>-front`, `#jc-<id>-back`, `#jc-<id>-save`, `#jc-<id>-cancel`); open forms
  live in `draft:jn:open`.
- Changes from elsewhere redraw only the list, through `redrawer`; the form is never touched.

### views/prefs.js
Export: `prefs(el)`. The page is built once; later changes are written into the elements that are there.
- Pace: `seg`s `pf-min`, `pf-days`, `pf-wk`, `input[type=date]#pf-start`, and the lines of `paceLines` with their
  months (`.pace-when`). Cards: `select#pf-cards` (0 to 20 new cards a day). Theme: `seg` `pf-theme` (auto, light,
  dark). A setting is written only when it changed.
- Where the work is kept: `div.sync#pf-sync` > `i` + `#pf-sync-now`, `#pf-sync-problem` (a line per `problem()` kind),
  `#pf-retry`.
- Backup: `#pf-export` (the host's `downloads` capability saves a file; without it, the text in `#pf-text-out` with
  `#pf-copy`), `#pf-show`, `#pf-export-said`. Import: `#pf-pick` (hidden `input[type=file]#pf-file`), `#pf-text-in`,
  `#pf-import`, `#pf-import-said`; both ask `confirmDialog` first and say when nothing new came or nothing could be
  stored. Erase: `#pf-reset` asks `confirmDialog` with the word "मिटाओ", empties `session`, calls `wipeAll()`;
  `#pf-reset-said`. The answers are `aria-live` regions.
- About: the counts and the build day of the index, and a `claude-share` tag.

### views/search.js
Exports: `search(el)` and `find(query, data)` (pure; `data` = `{ index, resources }` → groups `{ key, total, hits }`
for modules, steps, glossary, resources, labs; every word of the query must occur; at most 20 hits a group; tested in
`tests/search.test.mjs`).
- DOM: `div.page.narrow` > `.head`, `input[type=search]#sr-q` (focused, its words selected), `#sr-n` (count,
  `role=status`), `#sr-out` with one `section.sec` per group (`ul.hits` of `li` > `a` + `p`). A hit can write ui keys
  before it leads away (`open:<mid>` for a step, `resf` for a resource). The query is kept in the ui key `q`. Resources
  are searched once they have loaded; a failed load says so with a retry.

## 5. Which file imports which
Only the edges that matter for a change.
- `app.js` imports every view, `sync.js` (`status`, `problem`, `retry`, `initSync`) and `ui/dialog.js`
  (`openModal`). `prefs.js` imports `applyTheme` and `pages.js` imports `errorPage` from `app.js` (circular: use inside
  functions only).
- Views that import other views: `module.js` → `quiz.js` (`renderQuiz`), `tutor.js` (`renderTutor`), `journal.js`
  (`CARD_CAP`, `cardSide`, `cut`); `library.js` → `module.js` (`LANG`); `prefs.js` → `home.js` (`seg`, `paceLines`,
  `MIN_OPTS`, `DAY_OPTS`, `WEEKEND_OPTS`); `today.js` → `review.js` (`SHORT_DAY`).
- The host: only `caps.js` calls `claude.use`; only `app.js` reads `window.claude.hot`. `cap()` is called by `sync.js`
  (`db`, `user`), `tutor.js` (`sample`) and `prefs.js` (`downloads`). No file reads any other member of `window.claude`.
- Storage: only `store.js` touches `localStorage`. `course.js` writes through `change()`; views write through
  `course.js`, except `uiGet`/`uiSet` (many views), `peek` (quiz.js), and `exportAll`, `importAll`, `wipeAll`,
  `stable`, `storage` (prefs.js). `sync.js` alone calls `setRemote`, `adopt`, `merge`, `prune`, `resetAt`.
- Time model: `plan.js` is imported by `course.js` (`GAPS`, `QUIZ_GAP`, `QUIZ_REPEAT`, `rebuildEstimate`, `weeklyWork`,
  `simulate`) and `today.js` (`QUIZ_REPEAT`, `WEEKLY_REVIEW`).
- Labs: `kit.js` is imported by `home.js` and `library.js` (`mountLab`) and `module.js` (`labOpener`); it imports
  `ui/seg.js`. A lab file imports nothing except, in some labs, `./draw.js` (which imports `h` from `core.js`); everything
  else reaches it through `ctx`. Nothing imports a lab file except the dynamic import in `mountLab`.
- `ui/redraw.js`: today.js, module.js, review.js, journal.js. `ui/dialog.js`: app.js, home.js, module.js, journal.js,
  prefs.js. `ui/seg.js`: home.js, journal.js, kit.js. `ui/comment.js`: module.js.

## 6. CSS vocabulary
Tokens are defined in `index.html` (`:root`); `css/app.css` and `css/labs.css` only use them.
- Colours, light / dark: `--paper` #F4F6FA / #0F1330 (page) · `--surface` #FFFFFF / #171C42 (panels) · `--ink` #151A3A
  / #E9ECFA (text, title bars) · `--ink-2` #4A5173 / #A9B0D6 (secondary text) · `--line` #D5DAE8 / #2B3263 (hairlines)
  · `--neel` #2A3FA8 / #8FA2FF (links, primary) · `--mor` #0B7A75 / #45C4BA (done, correct) · `--genda` #E9A100 /
  #FFC23D (highlight, in progress) · `--kumkum` #B4303F / #FF8A8A (wrong, destructive) · soft backgrounds `--neel-soft`
  #E4E8FA / #232C66, `--mor-soft` #DAF0EE / #123D44, `--genda-soft` #FBEEC4 / #4A3A10, `--kumkum-soft` #F8E0E3 /
  #4B1E2A · `--code-bg` #EBEEF7 / #0A0E26 · text on fills `--on-neel` #FFFFFF / #0F1330, `--on-genda` #151A3A in both.
- Dark applies under `prefers-color-scheme: dark` unless `<html data-theme="light">`, and always under
  `data-theme="dark"`.
- Fonts: `--font-display`, `--font-body` (Anek Devanagari, then Devanagari system fonts), `--font-mono` (JetBrains Mono,
  then Devanagari fonts before `monospace`). The fonts stylesheet is appended by app.js after the shell is drawn. Body:
  18px/1.75 (17px at 900 px and below).
- Local variables: `--gut` (side gutter, set on `.main`), `--edge` (from the text to the rail or the screen edge, set
  on `.page`; title bars start there), `--rail`, `--p` (0 to 1: `.head .fill`, `.phase .fill`, `.meter > i`), `--v` (0
  to 1: `.week i`), `--ground` (the background a scrolling formula's edge shades blend into: `.note`, `.flash .card`,
  `.msg.ai`).

Components (child classes and state attributes the CSS styles):
- Utilities: `.sr` (visually hidden), `.num` (tabular digits), `.muted`, `.small`, `.mono`, `[hidden]`.
- Shell: `.shell` > `.rail` (`.wordmark` + `span`; `.nav` with `a`, `a[aria-current="page"]`, `.lbl`, `.count`, `hr`;
  `.rail-foot` with `.row`, `.iconbtn`; `.sync[data-s="synced"|"saving"|"error"] > i`) and `.main` > `.page`,
  `.page.narrow`. Narrow: `.topbar`, `.tabs-bottom` (`a`, `button`, `[aria-current="page"]`, `.count`). `.iconbtn`.
  `.boot` (the start-up text) is styled in index.html. `.main:focus` has no ring.
- Page head and sections: `.head` (9px bar across the top) > `.fill`, `h1`, `.lede`, `.meta` (`b`); `.crumb` (`a`).
  Sections: `.sec > h2` or `h2.hang` (4px bar over the heading); `h3.sub`.
- Prose: `.md` (`p`, `ul`, `ol`, `li`, `strong`, `code`; also `ul.md`, `ol.md`), `.md.inl` (a hand task that starts in
  the line of its label); `.codewrap` (`pre`, `code`, `.copy`); `.tok-k`, `.tok-s`, `.tok-c`, `.tok-n`, `.tok-blank`;
  `.katex`, `.katex-display` (scrolls sideways with shaded edges); `button.term`; `a.reslink` (`.signed`), `a.ext`,
  `a.modlink`; `.pop` (`b`, `.hi`, `p`).
- Controls: `.btn` (`.primary`, `.quiet`, `.small`, `.danger`, `[disabled]`); `.row`; `.field` (`> span` label) and
  `label.lab`; `input[type=text|number|date|search]`, `select`, `textarea`; `.seg` (`button[aria-pressed="true"]`,
  `[data-grid="row"|"2"|"3"]` from ui/seg.js); `.check` (square checkbox); `.chip` (`.ok`, `.warn`, `.solid`);
  `.panel`; `.note` (`.info`, `.bad`); `.empty`; `.meter > i`; `.form`; `#toasts`, `.toast`.
- Home: `.hero` (`.solo`; `h1 span`, `.lede`, `.lede b`), `.hero-lab`; `.facts` (`li`, `b`, `span`); `.loop` (`li`,
  `b`, `span`); `.pace`; `.pace-out` (`li`, `li > b`), `.pace-when` (`b`, `small`).
- Roadmap: `.phase` > `.fill`, `.phase-info` (`.n`, `h2`, `p`, `.eta`), `.mods` > `.mod[data-s="doing"|"done"]` (`.id`,
  `b`, `.kind`, `.pending`).
- Today: `.today` > `.plan` (`> li`, `.t`, `h3`, `p`, `li[data-done="1"]`) and `.side > div` (`h3`, `.big`, `.big
  small`); `.week` (`i`, `i[data-today="1"]`, `span`).
- Module: `.mtabs` (`a[aria-current="true"]`, `.c`); `.overview` (`h3`); `.outcomes`; `.proj` (`dl`, `dt`, `dd`);
  `.stage` (`> header` with `.k`, `h2`, `p`; `> .what`); `.steps`; `.step[data-done="1"]`, `.step[data-open="1"]`;
  `.step-h`; `.step-t` (`b`, `.m`, `.sid`); `.step-x`; `.step-b` (`.when`, `.lab-open`, `.tip`); `.step-end`;
  `.finish` (hidden on a done step); `.resrow`; `.aifree`; `.concept` (`h3`, `h3 small`, `.one`; the first of its type
  gets the top bar); `.twocol` (`> div`, `> div.mis`, `h4`); `.deep`; `.pit` (`li`, `b`); `.pass` (`summary`,
  `.note`); `.pending-mod`; `.termlist`; `.remark` (shown only while its `claude-comment` has no `hidden`).
- Quiz: `.quiz-intro`; `.q` (`.qn`, `.qt`; `.q:first-of-type` gets the top bar); `.opts` > `.opt[data-s="right"|
  "wrong"]`, `.opt[disabled]` (`.l` letter, `small`); `.why[data-ok="1"|"0"]` (`.verdict`, `h3`); `.ans`, `.ans-row`
  (`input`, `textarea`); `.hint`; `.after`; `.mine` (`.txt`, `.out`); `.qend`; `.rubric` (`li`, `.check`, `label`);
  `.score` (`b`); `#qz-next`; `.missed` (`.mine`, `.md`, `.lead`, `.read`); `.attempts`.
- Revision: `.queues` (`> div`, `h3`, `.big`, `p`); `.flash` (`.prog`, `.card`, `.from`, `.front`, `.back`, `.act`,
  `.hint`, `.keys`); `.rate` (four `button`s with `small`; `button[data-g="1"]` red border, `[data-g="3"]` teal border);
  `.cardlist` (`li`, `.b`, `.btn`); `.duelist` (`li`).
- Lists: `.filters` (`.field`, `.field.grow`, `.field.wide`, `details.more` > `.picks`, `details.tiernote`); `.modlist`
  (`li`); `.res` (`h3`, `.by`, `.tags`, `p`, `p.cav`, `summary`, `.act`, `.src`, `.phrase`; laid out only near the
  screen with `content-visibility: auto`); `.tier[data-t="S"]`; `.gloss` (`li`, `b`, `.hi`, `p`, `.where`, `a`);
  `.alpha` (`button`); `.gloss-letter`; `.labgrid` (`.labcard`, `b`, `p`, `.where`, `.modlist`); `.entries` (`li`,
  `.when`, `.txt`, `.err` with `dt`, `dd`); `.article` (`.md`, `.note`, `.atable`); `.atable` (`caption`, `th`, `td`,
  `.stack`); `.sources`; `.hits` (`li`, `.k`, `a`, `p`), `.rest`; `#sr-n`, `#sr-out`.
- Dialogs: `.scrim` (fixed overlay, centres its child); `.dialog` (`h2`); `.sheet` (`.nav a`).
- Tutor: `.tutor` (`.form`); `.prompts` (`li`: text + action); `#tu-question .txt`; `.chat`; `.msg.me`, `.msg.ai`;
  `.msg-acts`; `#tu-input`; `.contract`.
- Labs (labs.css): `.lab` (`> h3`, `.lab-title`, `> .lab-part`), `.lab-hero`; `.lab-canvas` (`canvas`); `.lab-handle`;
  `.lab-controls`; `.lab-readouts`; `.lab-readout` (`span`, `b`); `.lab-slider` (`output`, `input[type="range"]`);
  `.lab-choice` (`.seg button`); `.lab-caption`; `.lab-try` (`b`, `ul`, `li`); `.lab-open` (`.lab-slot`);
  `.lab-legend` (`li`, `i[data-kind]`); `.lab-chart`, `.lab-two`, `.lab-side`, `.lab-stack`, `.lab-plane`,
  `.lab-wide`, `.lab-watch`; `.lab-grid`; `.lab-out`; `.lab table`, `td`, `th`; and the parts of single labs:
  `.lab-names[data-stage="raw"]` and `.lab-steps` (first-model), `.lab-pixbox`, `.lab-pix`, `.lab-near`, `.lab-four`,
  `.lab-after` (pixels), `.lab-split`, `.lab-toks`, `.lab-tok`, `.lab-merges` (tokenizer), `.lab-split`, `.lab-cm`,
  `.lab-sums` (threshold), `.lab-odds`, `.lab-bar` (softmax), `.lab-groups` (k-means).
- No rule exists for: `.hero-text`, `.mbody`, `.qlist`, `.math-i`, `.math-d`.
- Breakpoints (max-width unless named): 1200 min-width and 620 to 1199 `.hero` with its lab; 1080 `.today`; 900 shell,
  `.overview`, `.alpha` and the scroll padding under the two bars; 860 `.loop`; 820 `.gloss`; 760 `.pace`, `.phase`,
  `.mtabs` (one row that scrolls), `.twocol`, `.queues`, `.flash`; 700 `.pit`, `.cardlist`, `.filters`, `.res`,
  `.atable`; 560 `.step-b`; 520 `.plan`; 480 `.seg` and the hero buttons; labs.css 480 `.lab-four` and container queries
  at 400 (pixels) and 600 (threshold) px. Reduced motion switches transitions off and smooth scrolling; print hides the
  rail, topbar and bottom bar; with `hover: none` the code copy button is always visible and the keyboard line of
  Revision is hidden.

## 7. Course data files
Both are written by `node tools/build-index.mjs` from `tools/authoring/briefs.json`,
`tools/authoring/resources.raw.json`, `tools/authoring/resources.hi/*.json`, `tools/authoring/resource-fixes.json` and
the module files found in `site/data/modules/`. The script also copies KaTeX into `site/vendor/katex/` from
`tools/node_modules` if it is not there.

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
      tagline, steps: [ [stepId, stageIndex 0-4, minutes, type, title], … ], n: { concepts, quiz, cards, math },
      cardIds: [card ids], rebuildMin } },                  // rebuildMin = the module's rebuild.minutes, else 45
  glossary: [ { t: term, h: Hindi gloss, o: one line, m: module id, c: concept id } ],   // unwritten modules give { t, m } only
  labs: [ { id, title, what, mods: [module ids], ready } ],   // ready = site/js/labs/<id>.js existed when the index was built
  totals: { hours, coreHours, modules, ready, steps }         // now 945, 457, 62, 17, 334
}
```
A sprint's `phase` is the phase of the module it follows; `coreHours` counts every module placed in p0 to p4, sprints
included. `labs[].ready` and `modules[].ready` change only when the index is built again, so run the script after
adding a lab file or a module file. Fields that no code reads: `course`, `modules[].sprint`, `modules[].labs`,
`totals.steps`.

### site/data/resources.json (an array, one object per line: one entry per registry item, 225, in registry order)
```
Hinglish entry: id, title, by, url, search (a search phrase), kind, lang, cost, costNote, hours (number | null), tier,
                level, what, use, caveat, cat, mods, checked ('YYYY-MM-DD' or ''), seen (boolean)
fallback entry (no Hinglish text written for the id): id, title, by, url, kind, lang, cost, costNote, hours: null, tier,
                what, use, caveat (these three in English), search, draft: true, cat, mods, checked, seen
lang: 'hinglish' | 'hindi' | 'english' | 'hindi-dub' | 'multi'       cost: 'free' | 'freemium' | 'paid'       tier: 'S' | 'A' | 'B'
level: 'beginner' | 'intermediate' | 'advanced'       mods: [module ids that use the resource]
cat: hinglish | llm | python | tools | core | vision | research | maths | data | community | science
kind: video | playlist | course | book | article | paper | docs | tool | dataset | interactive | code | community | programme
```
- `url` follows the one link rule of spec B3: a fix record's `url` wins, also when empty; then an address that does not
  start with `https://`, a `classcentral.com` page, or an entry with a `urlConcern` and no `checked` date gets `''`.
  `urlConcern` and the fix record's `note` are not written to this file.
- State at this commit: 225 entries, all with Hinglish text (none with `draft`), 2 with an empty `url`, 196 with a
  `checked` date, 151 with `seen`.
- Fields that no code reads: `kind`, `level`.

### site/data/pages/<name>.json (`method.json`, `tools.json`)
`{ title, lede, updated: 'YYYY-MM', blocks: [ { type: 'h', text } | { type: 'md', text } | { type: 'table', head,
rows, caption } | { type: 'note', kind: 'info' | 'bad', text } ] }` (spec B3). Checked by `node tools/validate.mjs`.

### site/data/modules/<id>.json
The schema and the writing rules are in `tools/authoring/GUIDE.md`; `node tools/validate.mjs` checks them, `node
tools/check-ids.mjs` checks that no published id disappeared, `python3 tools/check_quiz_code.py` runs the predict
snippets. Top-level fields: `id, phase, title, tagline, hours, kind, prereq, outcomes, why, project, stages, concepts,
math, quiz, cards, rebuild, checkpoint, tutorPrompts, pitfalls, refresh`.

### Checks and tests
- `npm test` (at the repository root) = `node --test "tests/*.test.mjs"`; `npm run smoke` = `node tests/smoke/run.cjs`;
  `npm run check` = `node tools/validate.mjs && node tools/validate-resources.mjs`.
- `tests/smoke/run.cjs [--only <name,...>] [--shots]` serves `site/` on a free local port and drives it in headless
  Chromium. Every file in `tests/smoke/flows/` exports one flow or an array: `{ name, state, claude, init, viewport,
  allow, run }`, only `name` and `run` required. `state` is localStorage before the first load (`'aisadhana:v1:doc:meta'`
  and the like); `claude` and `init` are script source run before every page load (`claude` defines `window.claude`);
  `viewport` defaults to 1280 × 800; `allow` lists the console errors and failed requests the flow expects. `run(page,
  t)` gets `t.ok`, `t.eq` (a failed check is noted and the flow goes on), `t.go(hash)` (opens a route and waits for its
  first drawing), `t.store(docId)` (a stored document) and `t.shot(name)` (with `--shots`, a picture in
  `tests/smoke/shots/`, which git ignores). Font requests are answered with an empty stylesheet unless `--shots`.
- `node tools/check-resources-checked.mjs <phase id> [...]` fails while a resource used by those phases has no checked
  link in `tools/authoring/resource-fixes.json`, or when `site/data/resources.json` was not rebuilt after a record or a
  source address changed: run it before the resources of a phase go on the page.
- `python3 tools/build-lab-fixtures.py` (NumPy) writes `tests/fixtures/labs-reference.json`, the numbers that
  `tests/labs.test.mjs` asks of each lab's `model`; run it after changing the maths of a lab, and only together with the
  definitions in spec B7.
- Node tests run the site files with `tests/shim.mjs` (a controllable clock, a minimal `window`, `document` and
  `localStorage`, and `world()`, a fresh copy of the site modules per tab or device) and `tests/fake-db.mjs` (a stand-in
  for the `db` and `user` capabilities).

## 8. Known problems listed by the audit, and where each stands
The audit of 23 December 2026 listed these fourteen. Each was checked against the code at `a92ae0b`; all are fixed.
Spec B14 holds the full defect list (D01 to D18, V1 to V36) with the rule after each fix.
1. `merge()` put a `u` key into every nested map, so readers saw a phantom card, entry, attempt or rebuild (D01).
   **Fixed** in Task 2 (`4dc02c8`): `merge` writes `u` only where an input has a numeric `u`.
2. The diary save on Today and the rebuild note in a module redrew before the draft was cleared, so the text stayed and
   a second click saved it again (V1). **Fixed** in Task 13b (`2e29984`): both clear the box and the ui draft before
   `saveEntry` / `addRebuild`.
3. Phase, overall and forecast totals used `hours * 60` while done minutes were step sums, so a finished phase never
   read "पूरा हो चुका" (D04). **Fixed** in Task 2 (`4dc02c8`): done minutes are scaled to the module's hours
   (`doneMin`, `remaining`); roadmap.js shows "पूरा हो चुका" at `p >= 1`.
4. After `wipeAll()`, importing an older backup restored nothing and still counted the documents (D03). **Fixed** in
   Task 2 (`4dc02c8`) and its review (`fc35ce0`): `importAll` re-dates records older than the erase; Settings says when
   a backup brought nothing new.
5. `.resrow` was styled only inside `.step-b`; `.inl` had no rule (V2). **Fixed** in Task 7 (`8f3853e`): `.resrow` and
   `.md.inl` are styled wherever they appear.
6. Two overlapping renders of one route kept only the second cleanup, so the first view's listener stayed (V4).
   **Fixed** in Task 13a (`90812a1`): every render has a serial number, and an overtaken one cleans up at once.
7. A full redraw on `data` dropped keyboard focus to `body` (V27). **Fixed** in Task 13b (`2e29984`): `keepFocus` and
   `redrawer` (ui/redraw.js) give the focus back by id; today.js, module.js, review.js and journal.js use them.
8. The ui object was saved 300 ms late and not on `pagehide`, so a draft typed just before closing was lost, and so was
   the ui reset of `wipeAll()` (D11). **Fixed** in Task 2 (`4dc02c8`): documents and the ui object are written on
   `pagehide` and when the page becomes hidden; `wipeAll` writes the emptied ui object at once.
9. `totals.coreHours` (443) left out the sprints (D12). **Fixed** in Task 2 (`4dc02c8`): it counts every module placed in
   p0 to p4, now 457.
10. An OK rebuild logged on the day the rebuild steps were ticked counted as repeat 1, so the 2-day repeat was skipped
    (D13). **Fixed** in Task 2 (`4dc02c8`): repeats count only on a later day (`r.day > first`).
11. With every written module done, `currentModule()` returned `p0m1` and Today showed "0/0 steps"; a short day said
    15 minutes while its rows added up to 20 (D09, V5). **Fixed**: `currentModule` in Task 2 (`4dc02c8`) returns the
    module after the last written one; the short day in Task 13b (`2e29984`) is cards (10) and diary (5), and its step
    is offered as "चाहें तो" without minutes.
12. Every lab import error was shown as "not ready" and the error was dropped (V34). **Fixed** in Task 7 (`8f3853e`):
    `mountLab` requests nothing for a lab that is not ready, and for a ready one logs the error with `console.warn` and
    offers a retry.
13. Read only in the audit: a lab still loading when its view was left was mounted afterwards and never stopped (V6);
    `cardCounts` counted stored states of cards no longer in a module (D07); `#main` was never focused and
    `document.title` never changed after a route change (V7); no `storage` event listener, so two tabs undid each
    other's changes (D02). **All fixed**: V6 in Task 7 (`8f3853e`, `mountLab` starts no lab whose root left the page);
    D07 and D02 in Task 2 (`4dc02c8`, `cardIds`; the `storage` listener and the merge before every change and write);
    V7 in Task 13a (`90812a1`).
14. Cosmetic: `.seg` inside `.field` or `.lab-choice` stretched to the full width; `fmtMin(115)` gave "1 घंटे 55 मिनट"
    (V9). **Fixed**: `.seg` keeps its natural width (`align-self: flex-start`, `be4efd3`, then Task 13a `90812a1`; full rows
    only through `ui/seg.js`); `fmtMin` in Task 2 (`4dc02c8`) says "1 घंटा 55 मिनट".

Found while this file was rewritten (read only, not checked in a browser):
- `labs.css` uses `.lab-split` for two different things: the tokenizer's list of letters (`ul.lab-split`) and the
  threshold lab's layout box (`div.lab-split`). Every tokenizer rule leaks into the threshold lab: the base rule
  `.lab-split { display: flex; flex-wrap: wrap; list-style: none }` lays out the threshold's `div.lab-split`;
  `.lab-split li` puts a 4 px top bar on each item of its `ul.lab-sums`; `.lab-split li > div` makes each readout a flex
  column; `.lab-split li > div > span` draws a 1 px box around the label. Seen on the page at 390 and 1280 px:
  'Precision', 'Recall' and 'Accuracy' each sit in a thin box under a thick bar, the percentage below. **Open**; the cure
  is to rename one of the two classes (Task 17b).
