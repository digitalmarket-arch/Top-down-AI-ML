export const meta = {
  name: 'audit-existing-site-code',
  description: 'Read-only audit of the partly built AI Sadhana site: boot it with stubs, cross-check modules and data, test the planner logic, and map the existing API for the hand-off plan',
  phases: [{ title: 'Audit', detail: 'four independent read-only audits of site/ as it stands' }],
}

const REPO = '/home/user/Top-down-AI-ML'
const SCRATCH = '/tmp/ai-sadhana-scratch/audit'

const COMMON = `
CONTEXT
You are auditing a partly built website so that an accurate hand-off plan can be written for another engineer.
The project is at ${REPO}. The site is a static, no-build, plain ES-module web app under ${REPO}/site
(index.html, css/app.css, css/labs.css, js/core.js, js/md.js, js/srs.js, js/store.js, js/course.js, js/app.js,
js/views/home.js, js/views/today.js, js/views/roadmap.js, js/views/module.js, js/labs/kit.js,
data/index.json, data/resources.json, data/modules/p1m1.json, vendor/katex/*).
It is a Hinglish (Hindi in Devanagari + English technical terms) AI/ML course site called "AI साधना".
The code was written in one pass and has NEVER been run in a browser. These modules are imported by the existing
code but DO NOT EXIST YET (this is expected, not a defect to report): js/views/quiz.js (renderQuiz),
js/views/tutor.js (renderTutor), js/views/review.js (review), js/views/library.js (resources, glossary, labs, labView),
js/views/pages.js (article), js/views/journal.js (journal), js/views/prefs.js (prefs), js/views/search.js (search),
js/sync.js (initSync), and every js/labs/lab-*.js file. Also data/pages/*.json do not exist yet.
Course data tooling lives in ${REPO}/tools (build-index.mjs builds site/data/index.json and resources.json;
validate.mjs validates module JSON; authoring/GUIDE.md documents the module JSON schema; authoring/briefs.json holds the course design).

HARD RULES
- READ-ONLY on the repository: do not create, edit, move or delete anything under ${REPO}. No git commands that change state.
- Do all your own work (copies, scripts, screenshots, notes) only under your own scratch folder given below. Create it with mkdir -p.
- Do not call any MCP tools and do not send anything to outside services. No web access is needed.
- Stop only processes you started yourself (by PID).
- Report only real, specific findings with file and line. Do not pad. If you are unsure whether something is a bug, say so in the finding.
- Your final answer is data for the planner, not a message to a person.
`

const DEFECTS = {
  type: 'array',
  items: {
    type: 'object',
    properties: {
      file: { type: 'string', description: 'path relative to the repo root, e.g. site/js/course.js' },
      line: { type: 'integer' },
      severity: { type: 'string', enum: ['breaks-boot', 'wrong-behaviour', 'visual', 'minor'] },
      problem: { type: 'string' },
      fix: { type: 'string', description: 'the exact change that fixes it' },
      confirmed: { type: 'boolean', description: 'true only if you reproduced it by running code' },
    },
    required: ['file', 'severity', 'problem', 'fix', 'confirmed'],
  },
}

phase('Audit')

const results = await parallel([
  () => agent(`${COMMON}
YOUR JOB: boot the site in a real browser and report exactly what works and what does not.
Scratch folder: ${SCRATCH}/smoke

Steps
1. cp -r ${REPO}/site ${SCRATCH}/smoke/site . All patches go into this COPY only.
2. In the COPY, create minimal stubs for the missing modules so the app can load:
   js/views/quiz.js (export function renderQuiz(body, m) {}), js/views/tutor.js (export function renderTutor(body, m) {}),
   js/views/review.js (export function review(el) {...}), js/views/library.js (export resources, glossary, labs, labView),
   js/views/pages.js (export function article(el, route, name) {...}), js/views/journal.js (journal), js/views/prefs.js (prefs),
   js/views/search.js (search), js/sync.js (export async function initSync() {}).
   Each stub view should put a simple heading into el so you can tell the route rendered.
3. Serve the copy: python3 -m http.server 8731 --directory ${SCRATCH}/smoke/site (background; remember the PID and kill it at the end).
4. Write a Playwright script in ${SCRATCH}/smoke (Playwright is pre-installed: require('playwright'), chromium.launch();
   do not install anything). Launch with proxy: { server: process.env.HTTPS_PROXY } so Google Fonts can load, deviceScaleFactor 1.
   Collect console errors, page errors and failed requests for every step.
5. Visit, at 1280x900 and again at 400x800: #home, #today, #roadmap, #m-p1m1, #m-p1m1-steps, #m-p1m1-concepts, #m-p1m1-math,
   #m-p1m1-quiz, #m-p1m1-cards, #m-p1m1-rebuild, #m-p2m1 (a module with no content yet), #prefs.
   Save a full-page screenshot of each as PNG under ${SCRATCH}/smoke/shots/.
6. Exercise real interactions at 1280x900: on #home press the start button and complete the pace dialog; on #m-p1m1-steps open a step and tick
   its checkbox, check that the header progress text and the tab counter change, reload the page and check the tick persisted
   (localStorage); on #m-p1m1-cards press the button that adds the cards to Revision; on #today check the plan lists a revision item
   and next steps; toggle the theme button in the top bar at 400px; on #m-p1m1-rebuild press the "पूरा बन गया" button.
7. If the app fails to boot or a route throws, find the root cause in the code. To keep testing, patch the COPY (never the repo)
   and record the patch as a defect with the exact fix. Continue until every listed route has been exercised.
8. Look at the screenshots yourself (Read tool) and list concrete visual defects at both widths: horizontal overflow, text that is
   cut off or overlapping, unstyled or obviously broken blocks, wrong fonts (Devanagari must render in Anek Devanagari if fonts loaded),
   illegible contrast in light or dark. Be specific about which element.
9. Kill your server.

Return: whether the unpatched site (with only the stubs added) boots, per-route results, every defect, and a short honest
overall assessment of the visual quality of #home, #roadmap and #m-p1m1-steps.`, {
    label: 'smoke:boot-in-browser', phase: 'Audit',
    schema: {
      type: 'object',
      properties: {
        bootsWithStubsOnly: { type: 'boolean' },
        routes: { type: 'array', items: { type: 'object', properties: {
          hash: { type: 'string' }, width: { type: 'integer' }, rendered: { type: 'boolean' },
          errors: { type: 'array', items: { type: 'string' } }, screenshot: { type: 'string' } }, required: ['hash', 'width', 'rendered', 'errors'] } },
        interactions: { type: 'array', items: { type: 'object', properties: {
          what: { type: 'string' }, worked: { type: 'boolean' }, note: { type: 'string' } }, required: ['what', 'worked'] } },
        defects: DEFECTS,
        patchedCopyDir: { type: 'string' },
        screenshotsDir: { type: 'string' },
        visualAssessment: { type: 'string' },
      },
      required: ['bootsWithStubsOnly', 'routes', 'interactions', 'defects', 'screenshotsDir', 'visualAssessment'],
    },
  }),

  () => agent(`${COMMON}
YOUR JOB: a static cross-file consistency audit. Write small Node or Python scripts in your scratch folder to do this mechanically, then
read the code to confirm each finding by eye.
Scratch folder: ${SCRATCH}/static

Check all of these
1. Imports vs exports: for every import in ${REPO}/site/js/**/*.js, the imported name must be exported by the target file.
   (Missing target files from the expected list above are not defects; list them once under notes.)
2. Syntax: every .js file must parse as an ES module (copy to a .mjs file in scratch and run node --check).
3. Identifiers: within each file, find names that are used but never defined or imported, and imports that are never used.
4. CSS vocabulary: extract every class name the JS puts on elements (class: '...', className, classList, and class names inside
   template strings) and every data-attribute the CSS styles. Report classes used in JS that have no rule in css/app.css or css/labs.css
   and are clearly meant to be styled (ignore pure hooks). Also report CSS components defined but used nowhere yet ONLY as a compact list
   in notes, because the unwritten views will use them.
5. Data contract for the course index: read ${REPO}/tools/build-index.mjs and ${REPO}/site/data/index.json, then list every property the JS
   reads from the index (course.index.*, module meta from mod(id), phases, labs, glossary entries, totals) and from resources.json entries.
   Report every property that the JS reads but the builder does not write, or writes under a different name or shape.
6. Data contract for a module file: compare the fields site/js/views/module.js reads from a module (m.*, stage and step fields, concepts,
   math, cards, rebuild, checkpoint, pitfalls, refresh, project) with the schema enforced by ${REPO}/tools/validate.mjs and the exemplar
   ${REPO}/site/data/modules/p1m1.json. Report mismatches.
7. index.html: every file it references must exist; ids the JS looks up (#app, #boot, #boot-msg, #toasts and any others) must exist.
8. Hash routes: every href="#..." the JS generates must be a route that js/app.js parse() accepts.

Return the defects and a notes string (missing expected files, unused CSS components list, anything the planner should know).`, {
    label: 'static:cross-file-audit', phase: 'Audit',
    schema: { type: 'object', properties: { defects: DEFECTS, notes: { type: 'string' } }, required: ['defects', 'notes'] },
  }),

  () => agent(`${COMMON}
YOUR JOB: test the learning logic by running it. The logic lives in ${REPO}/site/js/course.js (progress, forecast, planner, rebuild and quiz
schedules, card queue, journal) and ${REPO}/site/js/store.js (documents, merge, prune, export/import, reset), using ${REPO}/site/js/srs.js and
${REPO}/site/js/core.js. Copy site/js and site/data into your scratch folder and test the COPY with Node (ES modules; add a package.json with
"type": "module" in the copy). These files expect a browser: write a small shim (globalThis.window, document, localStorage, fetch that reads
the data files from disk, matchMedia, requestAnimationFrame as needed) BEFORE importing them. Keep the shim in its own file.
Scratch folder: ${SCRATCH}/logic

Write scenario tests (plain node:assert, one file ${SCRATCH}/logic/course.test.mjs, runnable with node) that pin the INTENDED behaviour below, run them,
and for every failure decide whether the code or your test is wrong by reading the code.

Intended behaviour
- Study day rolls over at 3 a.m. local time (core.js dayKey).
- A learner's settings: minutes per day (default 60), days per week (7), weekend extra hours (0), new cards per day (6).
  Weekly minutes of NEW work = max(10, minutes - 15) * days + weekend * 60.
- setStep(moduleId, stepId, true) marks a step done, adds its minutes and one step to that day's activity; un-ticking reverses it.
- progress(moduleId) = done/total steps and minutes; status todo | doing | done. overall() totals, with the core path = phases p0..p4.
- forecast() gives each module and phase a finish date from the work still left, in learning order, at the weekly pace.
- nextSteps(budget, max) returns the next undone steps in learning order, only from modules whose content exists (ready), filling about budget
  minutes, never returning nothing when something is undone, at most max steps.
- Rebuild schedule: once ALL steps of a module's 4th stage ("rebuild", stage index 3) are ticked, the first repeat is due 2 days after the latest
  of those ticks; each successful logged rebuild moves to the next gap: 2, 7, 30, 90 days (each counted from the previous successful rebuild);
  after four successful repeats nothing is due. A failed rebuild does not advance the schedule.
- Delayed quiz: 7 days after the first attempt of a module quiz the quiz is due again, until an attempt exists on or after that day.
- Cards: a module's cards enter revision only after setCardsOn(moduleId, true). New cards introduced per study day are capped by the setting;
  due cards are those whose due day <= today. rateCard() schedules with FSRS (srs.js) and records one card of activity.
  cardCounts() must agree with buildQueue() about how many cards are waiting today.
- Own cards can be created, reviewed and deleted (deleted ones never come back, also after merge with an older copy).
- Journal entries: create, list newest first, delete.
- store.merge(a, b): leaf records (objects with numeric u and no nested objects) are taken from whichever copy has the larger u; maps merge key by key;
  merge is commutative and idempotent for well-formed documents. exportAll() then importAll() into an empty store restores everything.
  wipeAll() erases all progress and records a reset time; prune(doc, resetAt) drops records older than the reset.
- streak() counts consecutive active days ending today or yesterday; week() returns the last 7 days oldest first.

Also read the code for logic errors that tests would not catch (timezone handling, mutation of shared objects, records that nest objects and so break
merge, anything that would lose a learner's progress). Report each defect with a minimal reproduction in the problem text and an exact fix.
Return the defects, the path of your test file and shim, how many assertions pass against the unmodified code, and notes.`, {
    label: 'logic:planner-and-store-tests', phase: 'Audit',
    schema: { type: 'object', properties: { defects: DEFECTS, testFile: { type: 'string' }, shimFile: { type: 'string' },
      passing: { type: 'integer' }, failing: { type: 'integer' }, notes: { type: 'string' } }, required: ['defects', 'testFile', 'passing', 'failing', 'notes'] },
  }),

  () => agent(`${COMMON}
YOUR JOB: write an exact, compact reference of the code that already exists, so that an engineer who writes the missing files can use it without
reading every line. Accuracy matters more than length: copy names and parameter orders from the code, never from memory.
Scratch folder: ${SCRATCH}/reference
Write ONE markdown file: ${SCRATCH}/reference/site-code-reference.md (English, plain, no marketing words), with these sections:

1. "How the app runs": boot sequence in js/app.js, how a route maps to a view, the exact contract of a view function (arguments it receives, what it
   must put into the element, what it may return and when that is called, what "sameView" means), how views re-render on data changes (the bus event
   names and payloads actually emitted), how the nav and the review count badge are updated, and the hot-reload snapshot.
2. "Routes": every hash the router accepts and which view it opens (copy from parse() and VIEWS).
3. "core.js", "md.js", "srs.js", "store.js", "course.js", "labs/kit.js": one subsection each, listing every export with its exact signature,
   what it returns, and side effects. For store.js include the localStorage keys and the document ids and shapes written by course.js
   (derive the shapes from the code that writes them). For md.js describe the mini-markdown it accepts. For labs/kit.js describe the lab
   contract (what a lab module must export, every helper on ctx with its options, and labOpener/mountLab).
4. "What the existing views do": home.js, today.js, roadmap.js, module.js: for each, the exports, which course/store functions it calls,
   which ui draft keys (uiGet/uiSet keys) and element ids it uses, and the helper functions it exports for other views (for example seg, MIN_OPTS,
   paceLines, resRow).
5. "Imports the existing code expects from files that do not exist yet": for each missing file, the exact names imported from it, how each is called
   (arguments) and what the caller does with the return value.
6. "CSS vocabulary": from css/app.css and css/labs.css, list the component classes grouped by component (shell, page head, sections, prose,
   controls, home, roadmap, today, module, quiz, revision, lists, dialogs, tutor, labs), each with the child classes and data-attributes the
   CSS styles, in one or two lines per component, plus the design tokens (CSS custom properties) defined in index.html.
7. "Course data files": the exact shape of site/data/index.json and resources.json as written by tools/build-index.mjs.

Keep it under about 500 lines. Return the file path and a short list of anything in the code that looked wrong while you read it.`, {
    label: 'reference:existing-code-map', phase: 'Audit',
    schema: { type: 'object', properties: { file: { type: 'string' }, lines: { type: 'integer' }, suspicious: { type: 'array', items: { type: 'string' } } }, required: ['file', 'suspicious'] },
  }),
])

return { smoke: results[0], staticAudit: results[1], logic: results[2], reference: results[3] }
