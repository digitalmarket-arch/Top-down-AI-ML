# AI साधना website: design

तारीख़: 23 दिसंबर 2026 · स्थिति: आपकी मंज़ूरी के लिए draft

यह document दो हिस्सों में है। **हिस्सा A** आपके पढ़ने के लिए है: website क्या करेगी, कौन-से फ़ैसले लिए गए और
क्यों। **हिस्सा B** (English में) उस model के लिए है जो website बनाएगा: उसमें नाम, नियम और नाप-तौल हैं।
Course खुद `docs/course-plan.md` में है; यह document सिर्फ़ website का है।

---

## हिस्सा A: आपके लिए

### A1. यह क्या है

एक निजी learning website जिसमें पूरा "AI साधना" course चलता है: 62 modules, 8 phases, 945 घंटे का पहला
दौर। Website का काम तीन चीज़ें हैं:

1. **रोज़ बताना कि आज क्या करना है।** आप खोलें और 1 घंटे का काम सामने हो: पहले दोहराव, फिर अगला कदम, फिर
   डायरी।
2. **सीखा हुआ टिकाए रखना।** Cards, दोबारा बनाना (rebuild) और एक हफ़्ते बाद का quiz अपने आप सही दिन पर लौटते हैं।
3. **Concept को हाथ से छूकर समझाना।** 17 छोटे interactive labs, जिनमें आप slider खिसकाकर देखते हैं कि
   model के अंदर क्या बदलता है।

Website वीडियो नहीं दिखाती और code नहीं चलाती। Video YouTube पर चलते हैं, code Google Colab में। Website
बताती है कि कौन-सा हिस्सा देखना है, क्या बनाना है, और जाँचती है कि बात दिमाग़ में बैठी या नहीं।

### A2. Website में क्या-क्या होगा

| हिस्सा | आप वहाँ क्या करते हैं |
|---|---|
| शुरुआत | Course एक नज़र में; अपनी रफ़्तार चुनकर देखना कि कौन-सा पड़ाव कब आएगा; एक चलता हुआ lab |
| आज | आज का काम: दोहराव (10 मिनट), जो rebuild या quiz आज लौटे हैं, अगले कदम (45 मिनट), डायरी (5 मिनट)। "छोटा दिन" का button, जब सिर्फ़ 15 मिनट हों |
| Roadmap | सारे phases और modules, आपकी प्रगति, और आपकी रफ़्तार से हर phase की अनुमानित तारीख़ |
| Module का page | आठ tabs: सार, कदम, Concepts, गणित (जहाँ गणित है), Quiz, Cards, खुद बनाओ, गुरु से पूछो |
| Revision | आज के cards (कितना याद था, यह आप बताते हैं; अगली तारीख़ site तय करती है), और लौटे हुए rebuild और quiz |
| Labs | 17 interactive labs की सूची और हर lab का अपना page |
| Resources | 218 resources: भाषा, कीमत, विषय और module के हिसाब से छाँटना |
| शब्दकोश | 505 तकनीकी शब्द, सरल मतलब के साथ, और किस module में आते हैं |
| तरीका; Tools और खर्च | दो पढ़ने वाले pages: सीखने का तरीका, और कौन-सा tool कब और कितने का |
| डायरी | रोज़ की टिप्पणी, error log (ग़लतियों की बही) और हफ़्ते की समीक्षा |
| Settings | रफ़्तार, theme (उजला या गहरा), backup लेना और लौटाना, सब मिटाना |
| खोज | Modules, शब्द, resources और labs में खोज |

### A3. चार बड़े फ़ैसले और उनकी वजह

**1. Website कहाँ चलेगी: Claude के अंदर एक निजी page ("artifact") के रूप में।**

| रास्ता | फ़ायदा | नुक़सान |
|---|---|---|
| **Claude artifact (चुना गया)** | ₹0 खर्च। प्रगति आपके account में सहेजी जाती है, तो phone और laptop दोनों पर वही दिखती है। "गुरु से पूछो" बिना अलग API key के चलता है। Link निजी रहता है | Claude से बँधी रहती है; अपना domain नहीं |
| GitHub Pages जैसी free hosting | अपना पता, Claude के बिना भी चलती है | प्रगति सिर्फ़ उसी browser में रहती है (login और database अलग से जोड़ने पड़ेंगे); गुरु के लिए paid API key चाहिए |
| एक अकेली HTML file | सबसे सरल | 62 modules एक file में: धीमी, और हर बदलाव पर पूरी file बदलनी पड़ती है |

बचाव: website सादी files से बनी है और Claude से जुड़े सिर्फ़ दो हिस्से हैं (प्रगति सहेजना और गुरु)। बाद में
दूसरी hosting पर ले जाना हो तो यही दो हिस्से बदलने होंगे। बिना Claude के भी site "सिर्फ़ इस browser में" वाले
mode में चलेगी।

**2. किस तकनीक से बनेगी: सादा HTML, CSS और JavaScript; कोई framework नहीं, कोई build step नहीं।**
आधा code इसी तरह लिखा जा चुका है। कुछ install नहीं करना पड़ता, और आगे कोई भी model एक-एक file बदल सकता है।
React जैसे framework से फ़ायदा कम और झंझट ज़्यादा था: हर content बदलाव पर पूरी site दोबारा बनानी पड़ती।

**3. प्रगति कहाँ सहेजी जाएगी: account के database में; browser में सिर्फ़ तेज़ी के लिए एक copy।**
Platform खुद कहता है कि browser का storage "ऐसी चीज़ों के लिए नहीं है जो टिकनी ज़रूरी हैं"। यह course सालों
चलेगा; browser साफ़ होते ही सब चला जाए, यह नहीं चल सकता। ऊपर से backup file भी रहेगी, जिसे आप कभी भी
download कर सकते हैं।

**4. Content कैसे लिखा जाएगा: एक बार में सारे 62 modules नहीं; phase-दर-phase।**
पहले website और Phase 0 और 1 के 10 modules (इनमें से 1 लिखा जा चुका है)। आप सीखना शुरू करते हैं; अगला phase
तब लिखा जाता है जब आप पिछले के बीच में हों। वजहें:

- Phase 5 से 7 तक आप लगभग डेढ़ से तीन साल बाद पहुँचेंगे। आज लिखा गया tools और कीमतों वाला हिस्सा तब तक पुराना
  हो चुका होगा।
- पहले phase पर आपकी राय (कहाँ अटके, किस module में अनुमान से ज़्यादा समय लगा) अगले phases को बेहतर बनाती है।
- 61 modules एक साथ लिखवाने पर ग़लतियाँ पकड़ना मुश्किल है। छोटे batch में हर module की स्वतंत्र जाँच हो पाती है।

सारे 62 modules का नक़्शा (project, concepts, resources, गणित) पहले दिन से Roadmap में दिखेगा; सिर्फ़ अंदर के
कदम बाद में लिखे जाएँगे।

### A4. क्या नहीं होगा, और किससे बचना है

नहीं होगा (जान-बूझकर):

- Site के अंदर video player या code चलाने की जगह। Colab और YouTube इसके लिए बेहतर हैं।
- Reminder या notification। Platform इसकी इजाज़त नहीं देता; phone का alarm लगाइए।
- बिना internet के चलना।
- Leaderboard, badges, अंक। ये आदत नहीं, दिखावा बनाते हैं।
- दूसरे learners, teacher का dashboard, payment।

किससे बचना है (अगर ये हुआ तो website चलकर भी नाकाम है):

- **AI से लिखी ग़लत बात।** हर module स्वतंत्र जाँच से गुज़रे; हर संख्या और हर code का output चलाकर देखा जाए।
- **झूठी उम्मीद।** तारीख़ें वही दिखें जो आपकी असली रफ़्तार से निकलती हैं, दोहराव का समय जोड़कर।
- **प्रगति खो जाना।** सबसे बुरा नतीजा। इसीलिए database, browser copy और backup, तीनों।
- **गुरु का जवाब थमा देना।** गुरु इशारा देता है, हल नहीं; checkpoint में बंद रहता है।
- **टूटे या ग़लत links को पक्का बताना।** जिस link की जाँच नहीं हुई, उस पर साफ़ लिखा रहे।

### A5. अभी की हालत (23 दिसंबर 2026)

- **Design तय है** और लगभग आधा code लिखा है: ढाँचा, शुरुआत, आज, Roadmap, module का page, प्रगति सहेजने और
  cards की तारीख़ निकालने का हिसाब। Cards वाला हिसाब एक जानी-मानी library से 22,400 मानों पर मिलाकर जाँचा गया है।
- **नहीं बना है:** Quiz, गुरु, Revision, Labs, Resources, शब्दकोश, डायरी, Settings, खोज, account में सहेजना,
  17 labs। इन files के बिना site अभी खुलती नहीं है।
- **Content:** 62 में से 1 module लिखा है (`p1m1`)। बाक़ी 61 का नक़्शा तैयार है।
- **Resources:** 218 चुने जा चुके हैं। इनमें से 74 के links याद से लिखे गए हैं और अभी जाँचे नहीं गए।
- लिखे हुए code की जाँच में लगभग 50 कमियाँ मिलीं, ज़्यादातर छोटी। वे हिस्सा B14 में दर्ज हैं; बनाने वाला पहले उन्हें
  ठीक करेगा। इनमें से 17 कमियाँ प्रगति सहेजने और हिसाब वाले हिस्से की हैं: उनके लिए 393 जाँचें (tests) लिखी हैं, और
  उनके सुधार तैयार रखे हैं, जिन्हें लगाने पर सारी जाँचें pass होती हैं। ये सुधार अभी code में लगाए नहीं गए हैं; यह
  बनाने वाले का दूसरा कदम है।

### A6. ये फ़ैसले आपके हैं

1. **Hosting:** Claude artifact (मेरी सलाह) या GitHub Pages।
2. **Content की चाल:** पहले site और Phase 0 और 1, बाक़ी phase-दर-phase (मेरी सलाह), या सब एक साथ।
3. **अपने GPT के बाद का क्रम:** agency, फिर vision, फिर research (मेरी सलाह), या कोई और क्रम।
4. **"GPT पहले" वाला छोटा रास्ता:** चार modules टालकर GPT तक 2 से 3 महीने जल्दी पहुँचना। मेरी सलाह: नहीं
   (वजह course plan के हिस्सा 3 में)।
5. **नाम:** "AI साधना" ठीक है, या कुछ और।

### A7. इस document के शब्द

- **Artifact:** Claude के अंदर छपा हुआ एक page, जिसका अपना निजी link होता है।
- **Database:** जानकारी सहेजने की व्यवस्थित जगह; यहाँ आपके Claude account से जुड़ी हुई।
- **Browser storage:** browser की अपनी छोटी अलमारी; browser का data साफ़ करने पर ख़ाली हो जाती है।
- **Backup:** आपकी सारी प्रगति की एक file, जिससे सब वापस लाया जा सकता है।
- **Framework, build step:** website बनाने के भारी औज़ार और उनका "पकाने" वाला कदम। यहाँ दोनों नहीं हैं।
- **Sync:** दो जगह रखी जानकारी को एक जैसा रखना (यहाँ: browser और account)।
- **FSRS:** cards की अगली तारीख़ तय करने का तरीका: जो card आसान लगा वह देर से लौटता है, जो मुश्किल लगा वह जल्दी।
- **Rebuild:** module का मुख्य काम खाली notebook से, बिना देखे, दोबारा बनाना।
- **Checkpoint:** phase के अंत की बिना-AI वाली जाँच।

---

## Part B: builder contract

Read with: `docs/superpowers/specs/2026-12-23-site-code-reference.md` (every existing function, DOM contract and CSS
class, taken from the code), `tools/authoring/GUIDE.md` (module file schema and writing rules), `docs/course-plan.md`
(the course). Where this part names an existing function without describing it, the reference describes it.

### B1. Platform constraints

The page is published as a multi-file Claude artifact. Before coding sync, tutor or backup, call the artifact
server's `guide` (topic `pages`) and `describe_capabilities` (with types) for `db`, `user`, `sample`, `downloads`.
Those pages win over this section where they differ.

- Entry file `site/index.html`; every other file is loaded by relative path; no server code.
- Scripts: only the page's own files. The platform would also allow a few CDNs; this site uses none, so that it
  also runs from a plain file server (everything is vendored). Stylesheets may come from `fonts.googleapis.com`,
  fonts from `fonts.gstatic.com`. Images only `data:` or `blob:`. No `fetch`, XHR or WebSocket to another host:
  all data is the page's own JSON files.
- Refused in the sandbox: `alert`, `confirm`, `prompt`, `window.print`, downloads started by the page, clipboard
  reads, camera, microphone, service workers. Confirmations are in-page dialogs. External links are plain
  `<a href>` elements, which the host opens outside the page; `window.open` fails for most viewers and is not
  used. The existing code adds `target="_blank" rel="noopener"`: the post-publish list checks that a resource
  link opens, and the attributes go if it does not. `navigator.clipboard.writeText` only inside a click handler,
  with the refusal caught.
- `index.html` keeps its `<meta name="claude:search">` right after `<title>` (two to four plain sentences, under
  600 characters, on what the page is); correct it when the page changes what it is.
- `localStorage` may be missing or throw, and is not for state that must last. It is a cache here.
- A new published version reloads open pages; `window.claude.hot` keeps UI state (already used in `app.js`).
- Hash routes: only letters, digits and hyphens after `#`. Reserved by the host: `settings`, `sidebar`,
  `customize`, `upgrade`, `downloads`, `comment-*`.
- Limits: 16 MiB per page file, 256 files per publish call, 32 MiB per file, 64 MiB in all.
- Capabilities are reached only with `await claude.use(name)`: it resolves later, never during the script's
  first run, with the capability or with `null`, and `null` can take more than a minute. The object it gives is
  frozen. Permission prompts, rate limits and refusals arrive on the calls, never from `use()`.

The site must also run from any static file server with no `window.claude`: local mode, with a visible notice.

### B2. Files

| file | state | responsibility |
|---|---|---|
| `site/index.html`, `css/app.css`, `css/labs.css` | exist | tokens, fonts, boot markup; component styles |
| `site/js/app.js`, `core.js`, `md.js`, `srs.js`, `store.js`, `course.js` | exist | shell and router; DOM helpers; mini-markdown; FSRS; documents; course logic |
| `site/js/views/home.js`, `today.js`, `roadmap.js`, `module.js` | exist | four views |
| `site/js/labs/kit.js` | exists | lab toolkit |
| `site/js/plan.js` | new | pure time model (B5) |
| `site/js/quizlogic.js` | new | pure grading helpers (B6.1) |
| `site/js/ui/dialog.js` | new | `confirmDialog({ title, body, okLabel, danger, word }) → Promise<boolean>`: the in-page replacement for `confirm()` |
| `site/js/caps.js` | new | the only file that calls `claude.use` |
| `site/js/sync.js` | new | account database sync (B4) |
| `site/js/views/quiz.js`, `tutor.js`, `review.js`, `library.js`, `pages.js`, `journal.js`, `prefs.js`, `search.js` | new | B6 |
| `site/js/labs/lab-*.js` | new, 17 | B7 |
| `site/data/index.json`, `resources.json` | generated by `tools/build-index.mjs` | never edited by hand |
| `site/data/modules/<id>.json` | 1 of 62 exists | course content (B11) |
| `site/data/pages/method.json`, `tools.json` | new | two article pages (B3) |
| `tests/*.test.mjs`, `tests/smoke/` | 1 exists | B13 |

Pure modules (`plan.js`, `quizlogic.js`, `srs.js`, the `model` export of each lab) touch neither the DOM nor
storage and can be imported in Node. Only `caps.js` reads `window.claude` (besides the `hot` hook in `app.js`).

### B3. Data files

`index.json` and `resources.json`: shapes in the reference, section 7. Three changes to `tools/build-index.mjs`:
`totals.coreHours` counts the sprints that sit in phases p0 to p4 (457, not 443); each written module's entry
carries `cardIds`, the ids of its cards; and each resource carries `checked` (`'YYYY-MM-DD'` or `''`) copied from
`tools/authoring/resource-fixes.json`, whose entries may hold `url`, `checked` and `note`. A resource whose
Hinglish entry has a `urlConcern` (22 today) and no record in that file is written with an empty `url`, so the
library shows its search phrase; `tools/build-course-plan.py` already does the same in `docs/resources.md`.
`urlConcern` is an authoring note, with the suggested address and the evidence for it; it is not written to
`resources.json`.

Article page, `site/data/pages/<name>.json`:

```
{ "title": "…", "lede": "…", "updated": "YYYY-MM",
  "blocks": [ { "type": "h", "text": "…" },
              { "type": "md", "text": "mini-markdown" },
              { "type": "table", "head": ["…"], "rows": [["…"]], "caption": "…" },
              { "type": "note", "kind": "info" | "bad", "text": "mini-markdown" } ] }
```

Table cells and notes go through `inline()`. `method.json` is written from course plan sections 4, 5, 6 and 12;
`tools.json` from section 10. Neither page states a duration or a finish date (those come from the planner), and
every price carries its month ("दिसंबर 2026 तक").

**Stable ids.** Once a version is published, module ids, step ids, concept ids, card ids and quiz ids never
change and are never reused. A new item takes the next unused number wherever it is placed in the module, so ids
need not be in reading order (D14: the validator and the writing guide no longer ask for that). Ticks, card
states and drafts are stored under these ids. `tools/authoring/published-ids.json` lists the ids of the last
published version, each with its title or first words; `node tools/check-ids.mjs` fails when one of them is
missing from the module files, and lists the ids whose text changed so the writer can confirm it is still the
same item.

### B4. Learner data

Documents, record shapes and the merge rule are in the reference, section 3 (store.js). They stay as they are,
with three changes, each pinned by a test (B14: D08, D16, D17):

- **Activity per device.** `act-<yyyy>.days['<dayKey>@<device>'] = { u, min, steps, cards }`. `device` is a
  six-character id made once per browser, exported by `store.js` and kept under the `localStorage` key
  `aisadhana:v1:device`; it is never synced and a reset does not erase it. `logActivity` adds without clamping
  (an un-tick on another device subtracts); `activity(day)` adds up every record of the day, including an old
  record stored under the bare day key, and clamps each sum at 0.
- **Settings per field.** `meta.settings.<name> = { u, v }`. `settings()` returns plain values over the
  defaults; `setSettings(patch)` writes only the names in the patch. A setting changed on a device that has not
  synced then never undoes another setting. After a reset the map stays, emptied.
- **A change that changes nothing leaves no trace.** `change(id, fn)` compares the document before and after
  `fn`: when nothing changed there is no new `u`, nothing is saved, no `data` event, and a document that did not
  exist is not created. A document with nothing nested merges as one record and replaces an older copy whole.
  That is how a reset works and it must not happen by accident.

A record stays flat (numbers, strings, arrays): `merge` treats an object that holds another object as a map.
Merging is last-writer-wins on the devices' clocks, so a device whose clock is behind loses a conflict.

One browser, several tabs: a tab merges what is stored into its memory before every change and before every
write, and on the `storage` event; at load, and whenever a newer reset marker arrives, records older than the
reset are dropped (D02).

Input caps, enforced in the views: explanation draft 4,000 characters, diary entry 4,000, rebuild note 1,000,
own card side 600.

**Sync (`sync.js`, `caps.js`).** The account database is the copy that lasts; `localStorage` is a cache that
makes the first paint instant.

```
caps.js   cap(name, ms = 60000) → Promise<capability | null>     null when there is no host, on error or on timeout
sync.js   initSync() → Promise<void>      status() → 'local' | 'saving' | 'synced' | 'error'      retry() → void
```

1. `initSync()` runs after the first render. `db = await cap('db')`, `user = await cap('user')`. Either one
   `null`: status `local`, and Settings plus the rail say "सिर्फ़ इस browser में सहेजा जा रहा है"। A capability
   that answers after `cap`'s timeout is still used: `caps.js` keeps the pending promise and `initSync` starts
   over when it resolves with a capability.
2. Documents live at `data/users/<await user.id()>/<docId>`, one database document per store document.
3. Read every document of that collection (`db.collection('data/users/' + id)`: three segments name a
   collection, four a document) and wait for an answer from the server. A snapshot has `exists` (a boolean, not
   a method), `data()` (frozen: copy before changing) and `metadata.fromCache`; a collection's snapshot has
   `docs`. Nothing found with `fromCache` true proves nothing. **No write happens before this read has
   succeeded.** A read that has not answered within 10 seconds counts as failed. On failure: status `error`,
   retry with backoff (5 s, 15 s, 60 s, then every 60 s) and on the `online` event; the page is never reloaded.
4. `meta` is merged first. Reset rule: `t = max(local resetAt, remote meta.reset.at)`; `prune(doc, t)` on both
   copies. Then per document: `merged = merge(local, remote)`; `adopt(id, merged)` when it differs from the local copy
   (`stable()`); queue a write when it differs from the remote copy. Local documents the server lacks are queued.
5. Writes: `store.setRemote({ touch })` marks a document dirty; one write in flight per document; 1,500 ms
   debounce; a write sends the whole merged document; a snapshot that arrives while a document is dirty is merged
   in before the write. The set of dirty ids is kept in the `ui` object so a reload sends them again.
6. Live changes from another device (`onSnapshot`): merge and `adopt`.
7. The rail's `#sync[data-s]` and its text follow `status()`: `saving` "सहेजा जा रहा है", `synced` "सहेजा गया",
   `error` "Sync रुका है" (the text is a button that calls `retry()`), `local` as above.
8. A document larger than the size cap in the capability's types is not sent: status `error` with the reason,
   data stays local.

**Backup.** `exportAll()` → `downloads.save({ filename: 'ai-sadhana-backup-YYYY-MM-DD.json', data })`, called
from the button's click; when the capability is missing or the save is refused (the viewer may decline it), a
read-only text area with the JSON and a Copy button. Import takes a `.json` file or pasted
text. `importAll(data)` merges it (newer record wins) and returns the number of documents read; it throws on a
file that is not a backup of this site. After a reset, records of the backup that are older than the reset are
re-dated to the time of the import, so a backup made before "erase everything" comes back whole and the reset
rule does not drop it again; a reset marker inside the backup is ignored (D03). The screen compares
`stable(exportAll().docs)` before and after the import and says either how many documents were read or
"इस backup में कुछ नया नहीं था।"; an import asks for a plain in-page confirmation first.

### B5. Time model

One model produces every duration and date, in the course plan and on the site. The reference implementation is
`simulate()` in `tools/build-course-plan.py`; `site/js/plan.js` mirrors it in whole minutes and whole days, and
`tests/fixtures/forecast-reference.json` (62 finish days and the end day for four paces) pins the two together.

```
GAPS = [2, 7, 30, 90]   QUIZ_GAP = 7   QUIZ_REPEAT = 15   DAILY_FIXED = 15   WEEKLY_REVIEW = 30   REBUILD_CAP = 45   MIN_DAY = 10
rebuildEstimate(hours)                 → min(45, 5 * ceil(1.5 * hours))
dayBudget(d, minutes, days, weekend)   → w = d % 7; 0 when w >= days; else b = max(10, minutes - 15);
                                         when w == days - 1: b = max(0, b + weekend * 60 - 30)
weeklyWork(minutes, days, weekend)     → sum of dayBudget(0..6)                    (60, 7, 0 → 285;  60, 7, 2 → 405)
simulate({ order, firstPass, rebuild, minutes, days, weekend, due = [] }) → { finish: { id: day }, end: day }
```

`simulate` walks day by day from day 0. Each day's budget goes first to repeats that are due, oldest due day
first and then in the order they were created, part of one allowed; then to the first pass of the next module in
`order` (`firstPass[id]` minutes). When a first pass ends on day `d` it creates a rebuild repeat (round 1, due
`d + 2`, `rebuild[id]` minutes) and a quiz repeat (round 0, due `d + 7`, 15 minutes). When rebuild round `r < 4`
is finished on day `d` it creates round `r + 1`, due `d + GAPS[r]`. `due` holds repeats that already exist:
`{ day, minutes, id, round }`, ahead of generated ones in creation order. `end` is the last day any work was done.

On the site (`course.js`):

- `weeklyMinutes(s)` returns `weeklyWork(s.minutes, s.days, s.weekend)`.
- Done minutes of a module are scaled to its planned hours: `round(hours * 60 * minDone / minTotal)` over its
  steps, 0 for a module without steps. Phase and overall progress use this, so a finished module counts exactly
  `hours * 60`. `remaining(mid)` is 0 when the module is done, else `max(1, hours * 60 - done minutes)`.
- `rebuildMinutes(mid)`: `rebuildMin` from the index when the module is written, else `rebuildEstimate(hours)`.
- `forecast(s = settings(), today = dayKey())` keeps its shape (`perWeek`, `mods`, `phases`, `end`, each
  `{ weeks, day }`). It calls `simulate` with the modules that still have first-pass minutes, in course order, and
  with `due` built from `rebuildDue` and `quizDue` of every module (day relative to the start day, floor 0). The
  start day is `s.start` when that is in the future, else `today`. `day = addDays(start, finish)`,
  `weeks = finish / 7`; a finished module gets `{ weeks: 0, day: today }`. `phases[id]` is the latest entry among
  the phase's modules and `end` the latest of all modules; repeats that run on after the last first pass are not
  part of `end`.
- `forecast` may run on every redraw: keep it under 5 ms or cache it until the next `data` event.
- `home.js`: `WEEKEND_OPTS` becomes 0, 2, 4, 6 hours, so the four paces of the course plan can be chosen;
  `paceLines` uses `forecast`.

A forecast is not a schedule: real due dates come from `rebuildDue` and `quizDue` and always win.

### B6. Views

Every view follows the view contract in the reference, section 1: fill `el`, replace rather than add, return a
cleanup function, subscribe to `bus` for its own documents. Text is Hinglish and follows the voice rules in
`GUIDE.md` (आप; short sentences; no hype, emoji or exclamation marks; `।`). Ids named below are fixed, because
the smoke test uses them.

**B6.1 Quiz: `renderQuiz(body, m)` in `views/quiz.js`; helpers in `quizlogic.js`.**

```
parseNumber(text)          → number | null    Devanagari digits, commas, spaces, a leading minus, one decimal point, a trailing %
                                              or unit word (`80 तस्वीरें` is 80); null for no number or more than one (`80 से 20`)
gradeNumeric(item, text)   → boolean          |parseNumber(text) - item.answer| <= item.tolerance
normOutput(text)           → string           \r\n to \n; trailing spaces off every line; blank lines off both ends
gradePredict(item, text)   → boolean          normOutput(text) === normOutput(item.answer)
gradeExplain(item, ticked) → boolean          ticked.length >= ceil(0.6 * item.rubric.length)
optionOrder(n, attempt)    → number[]         identity for attempt 0; a seeded shuffle of 0..n-1 after that
```

- Intro (`.quiz-intro`): number of questions; "पहले बिना notes और बिना AI के"; earlier attempts with day and
  score; a banner when `quizDue(mid)` is due today or earlier. `#qz-start` begins an attempt.
- Questions (`.q[data-q=<id>]`) appear one below another, each answered and checked on its own. `mcq`: click an
  option, it locks, right and wrong are marked, `why` appears. `numeric` and `predict`: input and `जाँचिए`.
  `explain`: a text area (draft saved with `setExplain`), then `Model जवाब देखिए` shows the rubric as checkboxes
  and the model answer; the learner ticks what their answer covered. No answer, `why`, rubric or model text is
  in the DOM before its question is checked.
- From the second attempt on, `mcq` options are shown in `optionOrder(4, attempt)`.
- `#qz-finish` unlocks when every question is checked: score (`.score`), the missed questions with a link to
  their concept, a button that writes one error-log entry per missed question (`saveEntry`, kind `error`), and
  `फिर से कीजिए`. Under 70% it names the concepts to read again before the repeat.
- Finishing calls `addQuizAttempt(mid, { score, total, wrong: [question ids] })` and ticks the module's `quiz`
  step (`setStep`). Leaving mid-attempt saves nothing except explanation drafts. The attempt object is flat (an
  array is fine, a nested object is not) and has no key `u` or `day`: `addQuizAttempt` sets those.

**B6.2 Tutor: `renderTutor(body, m)` in `views/tutor.js`.** See B8.

**B6.3 Revision: `review(el)` in `views/review.js`.**

- Head counts (`.queues`): cards for today (`cardCounts().now`), rebuild repeats due, quiz repeats due.
- Card session (`.flash`): `buildQueue()`; front, `#rv-show` ("जवाब दिखाइए"), back, four buttons
  `.rate button[data-g="1".."4"]` (फिर से, मुश्किल, ठीक, आसान), each with its next interval from
  `srs.preview(card, elapsed)` through `fmtIvl`. Keys: Space or Enter shows the answer, 1 to 4 rate.
  `rateCard(item, grade)` saves at once; closing mid-session loses nothing. It is called once per queue item:
  every call counts one card in the day's activity.
- Cards rated 1 are shown once more at the end of the session, with the single button `देख लिया` and no rating
  (the schedule works in whole days).
- End of session: how many cards, how many "फिर से", when the next card is due, a link to `#today`.
- `.duelist`: rebuild and quiz repeats due now and in the next 7 days, linking to `#m-<id>-rebuild` and
  `#m-<id>-quiz`.
- Nothing due: "आज के लिए कुछ बाकी नहीं है।" and the next due day. No cards switched on yet: how to switch
  them on in a module's Cards tab.

**B6.4 Library: `resources`, `glossary`, `labs`, `labView` in `views/library.js`.**

- `resources(el)`: awaits `loadResources()`. Filters (`.filters`): text `#rs-q`, category (11), language, cost,
  tier, and "सिर्फ़ मेरे अभी के module के"। State in the `ui` key `resf`. Each `.res`: title, author, chips
  (language, cost, tier, hours), `what`, `use`, `caveat`, the modules that use it, and the link. With an empty
  `url`: the `search` phrase with a Copy button and "इसका पक्का link अभी नहीं है"। With `checked`: "Link जाँचा
  गया: <month>"; without: "Link अभी जाँचा नहीं गया"। Entries with `draft: true` say that the description is
  still in English. The count of shown and total entries is always visible.
- `glossary(el)`: text filter `#gl-q` over term, Hindi gloss and one-line meaning; grouped by first letter; the
  letter bar scrolls with `scrollIntoView` (a hash would be a route). An entry links to `#m-<m>-concepts`;
  entries of unwritten modules show the term, the module and "अभी लिखा नहीं गया"।
- `labs(el)`: `.labgrid` of the 17 labs: title, `what`, modules that use it; labs that are not built are listed
  as "अभी बना नहीं" and are not links.
- `labView(el, route)`: head, `mountLab(route.id, slot)`, the modules that use the lab. The cleanup stops the
  lab also when the view is left before the lab file has loaded.

**B6.5 Articles: `article(el, route, name)` in `views/pages.js`.** `loadPage(name)`; `.page.narrow > .article`;
blocks as in B3; `updated` shown under the title; a load failure shows the standard error note with a retry.

**B6.6 Diary: `journal(el)` in `views/journal.js`.**

| kind | fields in the form | stored as |
|---|---|---|
| `note` | one text box | `text` |
| `error` | क्या ग़लत हुआ या मैंने क्या ग़लत माना था · सही क्या है और ग़लती क्यों हुई · अगली बार क्या करूँगा | `text`, `cause`, `fix` |
| `weekly` | इस हफ़्ते क्या बना · कहाँ अटका · अगले हफ़्ते का एक लक्ष्य | `text`, `cause`, `fix` |

A kind switch, an optional module, `#jn-text`, `#jn-save`. The draft lives in the `ui` object and is cleared
before the redraw that follows a save. List (`.entries`): newest first, grouped by month, filter by kind and
module, edit, delete behind an in-page confirm (both pass the `{ id, doc }` that `journalEntries()` returned).
An `error` entry has `इसे card बनाइए`, which opens the own-card
form filled from the entry (`saveOwnCard`). The ui key `jform` preselects a kind when the page is opened from
elsewhere.

**B6.7 Settings: `prefs(el)` in `views/prefs.js`.** Pace (minutes, days, weekend hours, start date; only the
listed values can be chosen, since a week without study minutes has no forecast) with the live lines of
`paceLines`; new cards per day (0 to 20, default 6); theme (auto, light, dark); sync status with retry;
`#pf-export`, `#pf-import` (B4, Backup), `#pf-reset` (reset needs the word `मिटाओ` typed into an in-page dialog, then
`wipeAll()`; the dialog is `confirmDialog` from `ui/dialog.js`, shared with the diary); a last block with the
build date, the counts and a plain statement that the course text was written with AI and checked, and how to
report a mistake.

**B6.8 Search: `search(el)` in `views/search.js`.** `#sr-q`, debounced 150 ms, query kept in the `ui` key `q`.
Searches the index and resources only: module titles, taglines and project lines; step titles of written
modules; glossary terms with their Hindi gloss; resources (title, author, `what`); labs. Both sides go through
`norm()`; every word of the query must occur; ranking: title starts with the query, title contains it, other
fields. Groups in `.hits`, at most 20 per group with a count of the rest. Empty query: a line on what can be
searched; nothing found: "कुछ नहीं मिला"। The matching is one pure function,
`find(query, { index, resources }) → [{ key, total, hits: [{ title, sub, href }] }]`.

**B6.9 Changes to existing views.**

- Shell: after a route change (not on `sameView`) set `document.title` to "<page title> | AI साधना" and move
  focus to `#main`.
- Today: a short day is 10 minutes of cards and 5 of diary; the step row stays as optional with no minutes
  added. When `mod(currentModule()).ready` is false (every written module is done) Today names that module, says
  it is not written yet, shows no step row and offers Revision. On Saturday and Sunday a 30-minute
  weekly-review row shows until a `weekly` entry exists in the current Monday-to-Sunday week; it opens `#journal`
  with `jform = 'weekly'`.
- Module page, unwritten module: also says the module will be written with its phase and shows when the learner
  would reach it (`forecast`). Checkpoint modules: the tutor tab is replaced by the notice in B8.
- The defects in B14.

### B7. Labs

Toolkit and rules: reference, section 3 (labs/kit.js). Each lab file exports `mount(root, ctx)` and `model`, an
object of pure functions with no DOM access, also at import time. `tests/labs.test.mjs` runs every `model`
against `tests/fixtures/labs-reference.json`, written by `python3 tools/build-lab-fixtures.py`, which also
states the exact rule for each number. Tolerance: 1e-6 absolute, 1e-6 relative for the diffusion schedule.

Every lab has: a canvas or table that reacts at once; two to four controls; readouts with the live numbers; one
line saying what to notice; and `tryThis` with three experiments, the last one a question the learner must
predict before trying. No lab starts moving by itself when `ctx.reduced` is true. Names, bitmaps and points are
built into the lab file (no downloads): Devanagari letters are rendered to a small canvas with the page font and
read back as a grid.

| lab (first phase that needs it) | the learner does and sees | `model` |
|---|---|---|
| `lab-first-model` (0) | a character model trains on about 200 built-in Indian first names in Latin letters; loss falls; new names appear before, during and after training | `vocab(names)`, `pairs(names, chars)`, `step(W, pairs, lr) → { W, loss }` (loss before the update) |
| `lab-tokenizer` (1) | typed text as bytes, code points and grapheme clusters; BPE merges learned one at a time | `utf8(text)`, `codePoints(text)`, `bpeTrain(ids, merges) → { ids, table }` |
| `lab-pixels` (1) | a Devanagari letter as a 16 by 16 grid of numbers; edit a pixel; threshold slider | `stats(gray) → { mean, min, max }`, `threshold(gray, t)` |
| `lab-overfit` (1) | noisy points split into training and validation; degree slider; both errors plotted against degree | `polyfit(xs, ys, degree)` (increasing power), `polyval(coeffs, x)`, `mse(xs, ys, coeffs)` |
| `lab-neuron` (1) | two weights and a bias move a decision line over 2D points; output shown as shading | `sigmoid(z)`, `out(w, b, x)` |
| `lab-nn-playground` (1) | a small network trains live on circles, XOR or a spiral; hidden units, learning rate, activation | `forward(net, X) → { hidden, p }`, `lossGrads(net, X, y) → { loss, grads }`, `sgdStep(net, grads, lr)` |
| `lab-threshold` (2) | threshold slider over scored leads; confusion matrix, precision, recall and profit in ₹ | `confusion(scores, labels, t)`, `metrics(cm)`, `profit(cm, gain, cost)` |
| `lab-line-fit` (2) | drag slope and intercept and watch the loss; then run gradient descent step by step | `mse(pts, m, c)`, `grad(pts, m, c)`, `gdStep(pts, m, c, lr)` |
| `lab-softmax` (2) | logits as bars; temperature, top-k, top-p; sample 100 times | `softmax(logits, T = 1)`, `topK(probs, k)`, `topP(probs, p) → { kept, probs }` |
| `lab-kmeans` (2) | assign and update steps on 2D points; pick k; move the start centroids | `assign(points, centroids)`, `update(points, labels, centroids)`, `inertia(points, labels, centroids)` |
| `lab-vectors` (2) | rotate and stretch two arrows; dot product, lengths, cosine, angle | `dot(a, b)`, `norm(a)`, `cosine(a, b)`, `angleDeg(a, b)` |
| `lab-backprop` (3) | step forward, then backward, through two small graphs; each node shows value and gradient | `GRAPHS.chain`, `GRAPHS.neuron`, `forward(graph, inputs)`, `backward(graph, values)` |
| `lab-optimizers` (3) | SGD, momentum and Adam race on one loss surface; learning-rate slider | `grad(p)`, `sgd(p, g, lr)`, `momentum(state, g, lr, beta)`, `adam(state, g, lr, b1, b2, eps)` |
| `lab-conv` (3) | a 3 by 3 kernel slides over a Devanagari letter; feature map; presets and an editable kernel | `conv2d(img, w, h, kernel)` (no padding, no flip) |
| `lab-bigram` (4) | the count table of which letter follows which, from the built-in names; sampling from it | `table(names) → { chars, counts }`, `probs(counts, smooth = 0)`, `nll(names, chars, probs)` |
| `lab-attention` (4) | query, key and value vectors for 3 to 5 tokens; scores, softmax weights, output; causal mask switch | `scores(Q, K)`, `weights(scores, causal = false)`, `output(weights, V)` |
| `lab-diffusion` (6) | noise added step by step to a letter; linear against cosine schedule | `abarLinear(T, first, last)`, `abarCosine(T, s, betaMax)`, `noisy(x0, eps, abar)` |

Labs are built with the phase that first needs them: six for the first release.

### B8. Tutor ("गुरु से पूछो")

- The five rules are always shown (`.contract`), word for word from course plan section 6.
- `m.tutorPrompts` (`.prompts`): each with `Copy`; this works everywhere.
- Chat (`.chat`, `#tu-input`, `#tu-send`) only when `cap('sample')` returns the capability; the first call is
  made from a click, because the host asks for consent then. `not_granted` or no capability: the chat is absent
  and a line says to paste the prompts into one's own AI assistant. `rate_limited`: say so and disable sending
  for 60 seconds.
- Every call sends, ahead of the conversation: the role (a patient tutor who answers in Hinglish with technical
  terms in English), the five rules restated as instructions (ask what the learner tried; hints and questions
  before explanations; never a finished solution or full code; ask for a prediction before any code is run), and
  the module's title, outcomes and concept one-liners. Quiz answers, model answers and rubrics are never sent.
- Replies stream in through `onText({ text })`, where `text` is the whole answer so far (assign it, do not
  append); `signal` (a new `AbortController` per call) backs a Stop button. Calls pass `cache: false` and never
  `modelTier: 'quick'`. A call rejects with `{ code, message }`. The conversation lives in memory only and the
  page says so; each reply has `Copy` and `डायरी में जोड़िए`.
- Two pure functions carry the rules: `tutorMode(m, hasSample) → 'closed' | 'chat' | 'prompts'` and
  `buildMessages(m, history, question) → messages`.
- In a checkpoint module the tab shows only: "यह checkpoint बिना AI के है। गुरु यहाँ बंद है; अटकें तो अपनी
  डायरी और पुराने काम देखिए।"

### B9. Design language

Tokens, fonts and component classes exist (reference, section 6); new views use them and add no palette. What
makes the site itself: the शिरोरेखा, the headline bar of Devanagari, across the top of every page, filling with
progress; the "मोरपंख" colours (नील for links and actions, मोर teal for done and correct, गेंदा for in progress,
कुमकुम for wrong and destructive); one type family, Anek Devanagari, for both scripts, with JetBrains Mono for
code. Content sits on the page, not in rows of identical cards; a border or a number appears only where it
carries information. Digits are Latin; money as `₹1,50,000`; dates as `23 दिसंबर 2026`. Motion only answers an
action, except bars growing once on first draw.

### B10. Quality floor

- Works from 320 px wide; rail from 901 px, bottom bar below.
- Every control reachable and usable by keyboard, with a visible focus ring; dialogs trap focus and close on
  Escape; every input has a label.
- Text contrast at least 4.5 to 1 in both themes; state is never shown by colour alone.
- `prefers-reduced-motion` respected.
- First paint from cached data without waiting for sync; module files, resources, KaTeX and labs load on demand.
- No uncaught error and no console error on any route, in local mode and with capabilities present.
- A failed file load shows what failed and a retry, never an empty page.
- No inline event handler and no inline script: behaviour lives in the site's own script files.

### B11. Content

`tools/authoring/GUIDE.md` is the contract for a module file. Per module:

1. `python3 tools/authoring/brief.py <id>` prints the brief, the neighbours and the resources.
2. A writer produces `site/data/modules/<id>.json`.
3. `node tools/validate.mjs <file>` and `python3 tools/check_quiz_code.py <file>` pass.
4. An independent reviewer, which did not write the file, answers the quiz blind, checks every factual claim and
   number against the named resource or a search, checks that each `part` pointer exists in its resource, and
   checks voice and jargon against the guide. It returns findings; the writer fixes; the reviewer confirms.
5. `node tools/build-index.mjs`.

Batches follow the phases. First release: Phase 0 and 1 (p0m1, p0m2, p0m3, s1, p1m2 to p1m6 to write; p1m1
exists). Each later phase is written when the learner is about halfway through the phase before it, using the
diary's error log and the difference between planned and logged minutes as input. Volatile facts are searched at
writing time and dated.

Resource links: every resource used by a phase is opened or searched before that phase is published; the result
goes into `resource-fixes.json` (`url`, `checked`, `note`), one record for every resource the phase uses. A
link that cannot be confirmed loses its `url` and keeps its search phrase. An entry's `urlConcern` says what
was doubted and which address a web search suggested: confirm that one first.

### B12. Publishing

`node tools/build-index.mjs`, all tests, then publish the contents of `site/` with the artifact server's
`publish_files` (title "AI साधना"; `index.html` at the root; paths as in `site/`). For a new page: publish, then
`declare_capabilities` with `{ db: {}, user: {}, sample: {}, downloads: true }`, then check with
`read_declaration`. Later versions: `list_files`, republish with `slug` and `base_version`. After every publish,
open the page and run the post-publish list in the plan. The artifact stays private; sharing is the owner's
action.

### B13. Tests

- `node --test "tests/*.test.mjs"` (Node 22 does not take a folder) runs: `srs.test.mjs` (exists),
  `course.test.mjs` (exists: 40 scenarios from the audit, with the storage and clock shim `shim.mjs`),
  `store.test.mjs` (exists), `plan.test.mjs` (fixture, all four paces), `quizlogic.test.mjs`, `labs.test.mjs`
  (fixture), `sync.test.mjs` (a fake database object), `search.test.mjs`, `tutor.test.mjs`.
- `node tests/smoke/run.cjs` serves `site/`, opens every route at 390 and 1280 px in both themes with headless
  Chromium, fails on any console error, uncaught error or failed request, drives one pass through the main
  flows, and writes screenshots to `tests/smoke/shots/` (not committed).
- `node tools/validate.mjs`, `node tools/validate-resources.mjs`, `python3 tools/check_quiz_code.py` for data.

### B14. Known defects in the existing code

Found by the audit of 23 December 2026: reference, section 8, plus the list below. Each is fixed test-first in
the plan.

| id | where | what is wrong | rule after the fix |
|---|---|---|---|
| D01 | `store.js` `merge` | a `u` key is written into every nested map; readers then see a phantom card, diary entry, quiz attempt or rebuild, and the rebuild tab throws; after a reset an emptied map carrying `u` replaces a map with records | `u` is written only where an input has a numeric `u`: documents keep it, maps never get one |
| D02 | `store.js` | two tabs of one browser overwrite each other's documents; a tab left open since yesterday undoes today's work; an erase in one tab is undone by the other | B4: merge what is stored before every change, before every write and on the `storage` event; prune by the reset marker at load |
| D03 | `store.js` `importAll` | after a reset, importing an older backup restores nothing and still reports success | B4, Backup: records older than the reset are re-dated at import |
| D04 | `course.js` totals | done minutes are step sums, totals are `hours * 60`: a finished module still has work left, a phase never reads as finished | scale done minutes to `hours * 60` (B5) |
| D05 | `store.js` | `exportAll`, `merge` and `adopt` hand out live objects; a frozen database snapshot would end up inside the store | copy at those three borders |
| D06 | `core.js` `dayKey` | an hour off on the two nights a year when clocks change (no effect in India) | compare the wall clock with 03:00: `if (d.getHours() < 3) d.setDate(d.getDate() - 1)` |
| D07 | `course.js` `cardCounts` | counts stored states of cards that are no longer in the module | count only ids in the module's `cardIds` |
| D08 | `course.js` activity | one last-writer-wins record a day: a second device loses the first one's minutes | one record per day and device, added up when read (B4) |
| D09 | `course.js` `currentModule` | with every written module finished, "where you are" falls back to the first module of the course | the first written module that is not done; with all of them done, the module after the last done one (not written yet) |
| D10 | `course.js` `forecast` | dates a day late at some paces (floating point); repeats and the weekly review are ignored | whole-number arithmetic first, then replaced by the time model (B5) |
| D11 | `store.js` saving | conveniences are saved 300 ms late and not on `pagehide`; a reset leaves old drafts; a phone that freezes a hidden page saves nothing | documents and the ui object are written on `pagehide` and when the page becomes hidden; a reset writes the emptied ui object at once |
| D12 | `tools/build-index.mjs` | `totals.coreHours` (443) leaves out the sprints | 457 |
| D13 | `course.js` `rebuildDue` | a rebuild logged as done on the day the first rebuild was finished counts as repeat 1, so the 2-day repeat is skipped | repeats count only on a later day (`day > first`) |
| D14 | `tools/validate.mjs`, `GUIDE.md` | both ask for step ids numbered in reading order, so adding a step to a published module means renumbering, and every stored tick after it lands on another step | ids are permanent (B3); the warning and the sentence are removed |
| D15 | `store.js`, `app.js` | a browser that lets the site read but not write is not noticed at start; a write that starts to fail later is never announced | a write probe at load; the first failed write emits `storage-failed` on the bus and `app.js` shows the same warning as at start |
| D16 | `course.js` settings | the settings are one record: a setting changed on one device is undone when another setting is changed later on a device that had not synced | one record per setting (B4) |
| D17 | `store.js` `change` | a change that changes nothing still stamps the document; a document with nothing in it then replaces another device's copy (`deleteOwnCard` with an unknown id erases the other device's own cards) | such a change leaves no trace (B4) |
| V1 | `today.js`, `module.js` | a saved diary text or rebuild note stays in its box, and a second click saves it again | clear the draft before the redraw |
| V2 | `app.css` | `.resrow` is styled only inside `.step-b`; `.inl` has no rule | style both wherever they appear |
| V3 | `course.js` `rebuildDue` | the same finding as D13 | D13 |
| V4 | `app.js` `render` | two overlapping renders keep only the second cleanup; the first view's listener stays | serial numbers; a stale view is cleaned up at once |
| V5 | `today.js` | a short day is announced as 15 minutes and its rows add up to 20 | B6.9 |
| V6 | `home.js`, `kit.js` | a lab whose file arrives after the view was left is mounted and never stopped | stop it at once |
| V7 | `app.js` | focus is never moved after a route change and `document.title` never changes | B6.9 |
| V8 | `home.js` `openOnboarding` | starts from the calculator's last values also after settings were saved | the calculator's values only before onboarding; saved settings afterwards |
| V9 | `app.css`, `core.js` | `.seg` inside `.field` stretches to full width; `fmtMin(115)` reads "1 घंटे 55 मिनट" | natural width; "1 घंटा 55 मिनट" |
| V10 | `app.css` | `.concept:first-child` never matches, because an intro paragraph comes first | `.concept:first-of-type` |
| V11 | `app.css` | `.pace-out b { white-space: nowrap }` also hits the phase title: the start page overflows at 320 px | `.pace-out li > b` |
| V12 | `app.css` | list spacing covers `.md ul` and `.md ol` but not `ul.md` and `ol.md`, which the views also use | add both selectors |
| V13 | `today.js` | unused import `course` | remove it |
| V14 | `tools/build-index.mjs` | a resource without a Hinglish entry keeps its raw `kind` (four values outside the vocabulary) | map `video course` to `course`, `single video` to `video`, `project` to `code`, `reference` to `docs` |
| V15 | `module.js` rebuild | the toast promises a next repeat even when the schedule has not started | not done: "दर्ज हुआ। जहाँ अटके वही अगली बार का निशाना है।"; done and `rebuildDue(id)` exists: "Rebuild दर्ज हुआ। अगला अपने दिन पर Revision में आएगा।"; otherwise "Rebuild दर्ज हुआ।" |
| V16 | `app.js` router | a tab change inside one module leaves the scroll where it was; "पहला कदम खोलिए" lands in the middle of the list | when only the tab changed and `.mtabs` is above the viewport, scroll it to the top |
| V17 | `app.js`, `app.css` | `scroll-behavior: smooth` makes a route change glide from the old scroll position for about a second | the router's own scrolls use `behavior: 'instant'` |
| V18 | `index.html` fonts | the fonts stylesheet blocks first paint: with that host stalled for 6 s the page is blank for 6 s; one family in the URL (Tiro Devanagari Sanskrit) is never used | `app.js` appends the fonts `<link>` after the shell is drawn; the URL names only Anek Devanagari and JetBrains Mono with `display=swap`; `--font-shloka` is removed |
| V19 | `app.css` hero | from 1041 to about 1365 px wide the start page's headline breaks into four one-word lines | `.hero.solo { grid-template-columns: 1fr }`; with the lab column, `font-size: clamp(44px, 4.4vw, 82px)` |
| V20 | `home.js` | the lab column of the hero is created even when the lab is not ready | the column exists only when `lab.ready`; otherwise the section has class `solo` |
| V21 | `app.css` hero | at large sizes the first matra touches the headline bar | `.hero h1 { padding-top: 0.2em }` |
| V22 | `index.html` | `--font-mono` names no Devanagari family: Hindi in time labels, tile hours and code comments falls back to a system font | add `"Anek Devanagari", "Noto Sans Devanagari", "Nirmala UI"` before `monospace` |
| V23 | `app.css` | dark theme: the tick of a checked box is white on teal (2.13 to 1); light theme: string tokens in code are at 4.47 to 1 | the tick uses `var(--paper)`; the string colour is darkened to at least 4.5 to 1 |
| V24 | `app.js` theme | the theme button is only in the top bar, which is hidden from 901 px; it cannot return to "auto"; its icon never changes | Settings is where the theme is chosen (auto, light, dark); the button, also in the rail footer, flips light and dark and its icon shows the theme in force |
| V25 | `today.js` | after ticking a step the toast says a next step was added when none was | "Step पूरा हुआ।" |
| V26 | `home.js` onboarding dialog | Tab leaves the dialog, focus is not returned on close, the page behind scrolls | same behaviour as `ui/dialog.js`: focus kept inside, returned on close, body scroll locked |
| V27 | `module.js`, `today.js` | a redraw after the learner's own action drops keyboard focus to `<body>` | controls that trigger a redraw have ids; after the redraw focus goes to the element with the same id |
| V28 | `md.js` glossary popover | it stays on screen after a route change; by keyboard its link is reached only after the rest of the page | closed on `hashchange`; inserted right after its term; the term has `aria-expanded`; Escape returns focus to the term |
| V29 | `module.js` | an unknown tab name in the address shows another tab while the address keeps the wrong name | `history.replaceState` to the tab that is shown |
| V30 | `index.html` | a script file that fails to load leaves "Course खुल रहा है।" on screen for ever | `js/boot-guard.js`, a classic script loaded before `app.js`, listens for `error` in the capture phase; for a failed script it writes "Site की एक file load नहीं हुई। Page दोबारा खोलकर देखिए।" into `#boot-msg` |
| V31 | `roadmap.js` | the kind label and the hours run together ("नींव3 घं") | the gap comes from CSS: `.mod .kind { margin-right: 8px }` |
| V32 | `core.js` `relDay` | an overdue item reads "अगली बार: 5 दिन पहले" | `dueLabel(key, today = dayKey())`: a future day as `relDay` gives it, today "आज", a past day "N दिन से बाक़ी"; used for cards and rebuilds |
| V33 | `app.css` | up to 600 px wide the module's tab strip wraps into two rows | one row that scrolls sideways; the current tab is scrolled into view |
| V34 | `kit.js` `mountLab` | every import error reads "lab not ready" and the error is dropped: a broken lab file leaves no trace | `console.warn` with the error; for a lab the index marks `ready`: "यह lab खुल नहीं पाया।" with a retry |
| V35 | `core.js` `h` | attributes are applied before children, so `h('select', { value }, options)` leaves the first option selected | `value` is applied after the children |
| V36 | `app.js` error page | says that the course file did not load for every exception a view throws | "यह page खुल नहीं पाया।" with a retry |

D01 to D13, D15 and D16 are pinned by the assertions with the same labels in `tests/course.test.mjs`: on the
code as committed 50 of its 388 assertions fail, and every failing one carries its defect's label. D17, the later
half of D15, `remaining` and V9 are pinned by `tests/store.test.mjs`. D14 is a tooling rule without a test.

Three patch files next to this document hold fixes that were run against those tests. They apply to the code as
committed with `git apply`, in this order:

1. `2026-12-23-validated-fixes-site.patch` and `2026-12-23-validated-fixes-tools.patch`: the audit's fixes for
   D01 to D15. With them and a rebuilt index, 385 of the 388 assertions pass (the three left are D16), in eight
   time zones.
2. `2026-12-23-validated-fixes-extra.patch`: D16, D17, the `storage-failed` event, `remaining` and V9. With it
   all 388 assertions and the five tests of `tests/store.test.mjs` pass.

V1 to V36 were found by reading the code and by driving it in a browser with placeholder files for the missing
views. The audit also tried 22 exact replacements on a copy of the code; they are listed in
`2026-12-23-audit-candidate-fixes.md` next to this document. Sixteen of them serve V-rows and were tried by hand
in a browser, not by an automated test. The other six touch `course.js` and `core.js`; the patch files above
supersede them, and that list marks them.

What the audit found sound and no task needs to touch: every import resolves to an export; no undefined name; no
sideways scroll on any existing route from 340 to 1600 px (V11 is the one case at 320 px); text contrast of at
least 4.5 to 1 in both themes apart from V23; a `localStorage` that cannot be read (the site says so and works for
the session; one that can be read but not written is D15); a missing `index.json` (a message, not an empty
page); KaTeX loading on demand. In the logic: the study day rolling over at 03:00, the rebuild schedule of 2, 7,
30 and 90 days, the delayed quiz, the card scheduler (22,400 values equal to the reference implementation), merge
being order-independent on generated histories of three devices, and a reset travelling between two devices.

### B15. Left to the builder

Internal structure of the new view files; exact wording of interface text within the voice rules; layout
details within the existing CSS vocabulary; how `forecast` is cached; the fake database used in tests; the
built-in names and points of the labs. Anything that changes a stored shape, an id, a route or the time model
is not left open: change this document first.
