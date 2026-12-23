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
| Resources | 225 resources: भाषा, कीमत, विषय और module के हिसाब से छाँटना |
| शब्दकोश | 505 तकनीकी शब्द, सरल मतलब के साथ, और किस module में आते हैं |
| तरीका; Tools और खर्च | दो पढ़ने वाले pages: सीखने का तरीका, और कौन-सा tool कब और कितने का |
| डायरी | रोज़ की टिप्पणी, error log (ग़लतियों की बही) और हफ़्ते की समीक्षा |
| Settings | रफ़्तार, theme (उजला या गहरा), backup लेना और लौटाना, सब मिटाना |
| खोज | Modules, शब्द, resources और labs में खोज |

### A3. चार बड़े फ़ैसले और उनकी वजह

**1. Website कहाँ चलेगी: Claude के अंदर एक निजी page ("artifact") के रूप में।**

| रास्ता | फ़ायदा | नुक़सान |
|---|---|---|
| **Claude artifact (चुना गया)** | Website के लिए अलग से कोई भुगतान नहीं; यह आपके Claude account पर चलती है। प्रगति इसी page के database में, आपके account के नाम से सहेजी जाती है, तो phone और laptop दोनों पर वही दिखती है। "गुरु से पूछो" बिना अलग API key के चलता है। Link निजी रहता है | Claude से बँधी रहती है; अपना domain नहीं। गुरु के सवाल आपके Claude plan की usage में गिने जाते हैं। Page delete हुआ तो उसमें सहेजी प्रगति भी जाती है |
| GitHub Pages जैसी free hosting | अपना पता, Claude के बिना भी चलती है | प्रगति सिर्फ़ उसी browser में रहती है (login और database अलग से जोड़ने पड़ेंगे); गुरु के लिए paid API key चाहिए |
| एक अकेली HTML file | सबसे सरल | 62 modules एक file में: धीमी, और हर बदलाव पर पूरी file बदलनी पड़ती है |

बचाव: website सादी files से बनी है और Claude से जुड़े सिर्फ़ दो हिस्से हैं (प्रगति सहेजना और गुरु)। बाद में
दूसरी hosting पर ले जाना हो तो यही दो हिस्से बदलने होंगे। बिना Claude के भी site "सिर्फ़ इस browser में" वाले
mode में चलेगी।

**2. किस तकनीक से बनेगी: सादा HTML, CSS और JavaScript; कोई framework नहीं, कोई build step नहीं।**
आधा code इसी तरह लिखा जा चुका है। कुछ install नहीं करना पड़ता, और आगे कोई भी model एक-एक file बदल सकता है।
React जैसे framework से फ़ायदा कम और झंझट ज़्यादा था: हर content बदलाव पर पूरी site दोबारा बनानी पड़ती।

**3. प्रगति कहाँ सहेजी जाएगी: इस page के अपने database में, आपके account के नाम से; browser में सिर्फ़ तेज़ी
के लिए एक copy।**
Platform खुद कहता है कि browser का storage "ऐसी चीज़ों के लिए नहीं है जो टिकनी ज़रूरी हैं"। यह course सालों
चलेगा; browser साफ़ होते ही सब चला जाए, यह नहीं चल सकता। एक बात याद रखने की है: यह database इसी एक page से
बँधा है। Page delete हुआ तो database भी गया, और नया page बनाने पर वह ख़ाली शुरू होता है। इसलिए site हमेशा
उसी एक page के नए version के रूप में छपेगी। ऊपर से backup file भी रहेगी, जिसे आप laptop के browser से
download कर सकते हैं। Phone के कुछ Claude apps में file save नहीं होती; वहाँ backup का text copy करने का
button मिलेगा।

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
- Reminder या notification। Page बंद होने पर वह कुछ नहीं कर सकता (background में चलने वाला code platform पर
  मना है), इसलिए site reminder नहीं भेज सकती; phone का alarm लगाइए।
- बिना internet के चलना।
- Leaderboard, badges, अंक। ये आदत नहीं, दिखावा बनाते हैं।
- दूसरे learners, teacher का dashboard, payment।

किससे बचना है (अगर ये हुआ तो website चलकर भी नाकाम है):

- **AI से लिखी ग़लत बात।** हर module स्वतंत्र जाँच से गुज़रे; हर संख्या और हर code का output चलाकर देखा जाए।
- **झूठी उम्मीद।** तारीख़ें वही दिखें जो आपकी असली रफ़्तार से निकलती हैं, दोहराव का समय जोड़कर।
- **प्रगति खो जाना।** सबसे बुरा नतीजा। इसीलिए database, browser copy और backup, तीनों।
- **गुरु का जवाब थमा देना।** गुरु इशारा देता है, हल नहीं; checkpoint में बंद रहता है।
- **टूटे या ग़लत links को पक्का बताना।** जिस link की जाँच नहीं हुई, उस पर साफ़ लिखा रहे।

**आपके लिए एक सावधानी:** Claude में यह page कभी delete मत कीजिए; उसमें सहेजी सारी प्रगति उसी के साथ मिट जाती
है। Claude account बदलना हो तो पहले Settings से backup लीजिए।

### A5. अभी की हालत (23 दिसंबर 2026)

- **Design तय है** और लगभग आधा code लिखा है: ढाँचा, शुरुआत, आज, Roadmap, module का page, प्रगति सहेजने और
  cards की तारीख़ निकालने का हिसाब। Cards वाला हिसाब एक जानी-मानी library से 22,400 मानों पर मिलाकर जाँचा गया है।
- **नहीं बना है:** Quiz, गुरु, Revision, Labs, Resources, शब्दकोश, डायरी, Settings, खोज, account में सहेजना,
  17 labs। इन files के बिना site अभी खुलती नहीं है।
- **Content:** 62 में से 1 module लिखा है (`p1m1`)। बाक़ी 61 का नक़्शा तैयार है।
- **Resources:** 218 चुने जा चुके हैं। 57 links का पता web search से जाँचा गया है। 60 के links याद से लिखे गए हैं और अभी जाँचे नहीं गए।
- लिखे हुए code की जाँच में लगभग 50 कमियाँ मिलीं, ज़्यादातर छोटी। वे हिस्सा B14 में दर्ज हैं; बनाने वाला पहले उन्हें
  ठीक करेगा। इनमें से 18 कमियाँ प्रगति सहेजने और हिसाब वाले हिस्से की हैं: उनके लिए 394 जाँचें (tests) लिखी हैं, और
  उनके सुधार चार patch files में तैयार रखे हैं, जिन्हें लगाने पर सारी जाँचें pass होती हैं। ये सुधार अभी code में
  लगाए नहीं गए हैं; यह बनाने वाले का दूसरा कदम है।

### A6. ये फ़ैसले आपके हैं

1. **Hosting:** Claude artifact (मेरी सलाह) या GitHub Pages।
2. **Content की चाल:** पहले site और Phase 0 और 1, बाक़ी phase-दर-phase (मेरी सलाह), या सब एक साथ।
3. **अपने GPT के बाद का क्रम:** agency, फिर vision, फिर research (मेरी सलाह), या कोई और क्रम।
4. **"GPT पहले" वाला छोटा रास्ता:** चार modules टालकर GPT तक 2 से 3 महीने जल्दी पहुँचना। मेरी सलाह: नहीं
   (वजह course plan के हिस्सा 3 में)।
5. **नाम:** "AI साधना" ठीक है, या कुछ और।

### A7. इस document के शब्द

- **Artifact:** Claude के अंदर छपा हुआ एक page, जिसका अपना निजी link होता है।
- **Database:** जानकारी सहेजने की व्यवस्थित जगह; यहाँ इसी page से जुड़ी हुई, आपके Claude account के नाम पर।
- **Browser storage:** browser की अपनी छोटी अलमारी; browser का data साफ़ करने पर ख़ाली हो जाती है।
- **Backup:** आपकी सारी प्रगति की एक file, जिससे सब वापस लाया जा सकता है।
- **Framework, build step:** website बनाने के भारी औज़ार और उनका "पकाने" वाला कदम। यहाँ दोनों नहीं हैं।
- **Sync:** दो जगह रखी जानकारी को एक जैसा रखना (यहाँ: browser और page का database)।
- **Patch file:** code के तैयार बदलावों की एक file, जिसे एक command से लगाया जाता है।
- **Usage:** आपके Claude plan में तय समय के भीतर जितना काम Claude से लिया जा सकता है, उसकी गिनती।
- **FSRS:** cards की अगली तारीख़ तय करने का तरीका: जो card आसान लगा वह देर से लौटता है, जो मुश्किल लगा वह जल्दी।
- **Rebuild:** module का मुख्य काम ख़ाली पन्ने या ख़ाली notebook से, बिना देखे, दोबारा बनाना।
- **Checkpoint:** phase के अंत की बिना-AI वाली जाँच।

---

## Part B: builder contract

Read with: `docs/superpowers/specs/2026-12-23-site-code-reference.md` (every existing function, DOM contract and CSS
class, taken from the code), `tools/authoring/GUIDE.md` (module file schema and writing rules), `docs/course-plan.md`
(the course). Where this part names an existing function without describing it, the reference describes it.

### B1. Platform constraints

The page is published as a multi-file Claude artifact. Before coding sync, tutor or backup, call the artifact
server's `guide` (topic `pages`) and `describe_capabilities` (with types) for `db`, `user`, `sample`, `downloads`
and `ui`. Those pages win over this section where they differ; this section was last read against them on
23 December 2026 (runtime contract 0.2.111).

- Entry file `site/index.html`; every other file is loaded by relative path; no server code.
- Scripts, data and images are the page's own files (an image may also be `data:` or `blob:`; an image from
  another host does not load). The platform would also allow scripts from a few CDNs; this site uses none, so
  that it also runs from a plain file server: KaTeX is vendored in `site/vendor/katex/` (B12 names the one case
  in which it is loaded from `cdnjs.cloudflare.com` instead). The only requests to other hosts are the fonts
  stylesheet (`fonts.googleapis.com`) and its font files (`fonts.gstatic.com`), and every view reads well when
  they fail (V18). No `fetch`, XHR or WebSocket to another host: all data is the page's own JSON files.
- Refused or ignored in the sandbox: `alert`, `confirm`, `prompt`, `window.print`, downloads started by the
  page, clipboard reads, camera, microphone, location, Web Share, service workers, `<object>`, `<embed>` and
  iframes of other sites (so no embedded video player). Confirmations are in-page dialogs. A form has nowhere
  to submit: every form handles `submit` in script with `preventDefault()`. `mailto:` and `tel:` links fail
  for many viewers and are not used. External links are plain `<a href>` elements, which the host opens outside
  the page; `window.open` fails for most viewers and is not used. The existing code adds
  `target="_blank" rel="noopener"`: the post-publish list checks that a resource link opens, and the attributes
  go if it does not. `navigator.clipboard.writeText` only inside a click handler, with the refusal caught.
- `index.html` keeps its `<meta name="claude:search">` right after `<title>` (two to four plain sentences, under
  600 characters, on what the page is and what a person does in it). Every viewer can read it, so it names no
  person and nothing from saved data. An edit of `index.html` that makes it untrue corrects it, as the last
  edit. The viewport meta has no `viewport-fit=cover` (that needs `env(safe-area-inset-*)` padding on every bar
  at an edge).
- `localStorage` may be missing or throw, and is not for state that must last. It is a cache here. What a
  learner has stored must still load after every release: keys and ids stay, or are converted.
- A new published version reloads every open page and wipes what was typed, so the page puts that back itself.
  `app.js` already registers `window.claude.hot.snapshot` (the `ui` object, the hash, the scroll position) and
  boots through `hot.ready`; unsent text (diary draft, explanation drafts, rebuild note) lives in the `ui`
  object and so comes back. The snapshot also carries `session` (B6.9), which holds a quiz attempt in progress
  and the tutor conversation. A snapshot is plain JSON.
- Hash routes: only letters, digits and hyphens after `#`. Reserved by the host: `settings`, `sidebar`,
  `customize`, `upgrade`, `downloads`, `comment-*`.
- Limits: 16 MiB per page file, 256 files per publish call, 32 MiB per file, 64 MiB in all.
- Capabilities are reached only with `await claude.use(name)`: it resolves later, never during the script's
  first run, with the capability or with `null`, and `null` can take more than a minute. Apart from `hot`,
  `window.claude` promises no other member: no file reads `window.claude.db` or the like. The object `use` gives
  is frozen. Permission prompts, rate limits and refusals arrive on the calls, never from `use()`.

The site must also run from any static file server with no `window.claude`: local mode, with a visible notice.

### B2. Files

Every file under `site/`, `tests/` and `tools/` at the time of writing (not `tools/node_modules`), with its role.
The reference describes the code of each file.

| file | role |
|---|---|
| `package.json` (repository root) | `npm test`, `npm run smoke`, `npm run check` |
| `site/index.html` | colour tokens and fonts as CSS variables, boot markup, the `claude:search` meta tag, the two scripts |
| `site/css/app.css` | every component style of the site |
| `site/css/labs.css` | styles of the labs and their toolkit |
| `site/js/boot-guard.js` | classic script: says so on the boot screen when a script file did not load |
| `site/js/app.js` | boot, shell (navigation, theme button, sync line), hash router, place kept for Back, hot snapshot |
| `site/js/core.js` | `h()` and DOM helpers, icons, bus, dates and formatting, toast, copy, `session` |
| `site/js/md.js` | mini-markdown, code blocks, glossary popover, resource and module links, KaTeX on demand |
| `site/js/srs.js` | FSRS-5 card scheduler (pure) |
| `site/js/plan.js` | the time model (B5, pure) |
| `site/js/quizlogic.js` | grading helpers of the quiz (B6.1, pure) |
| `site/js/store.js` | the learner's documents in memory and `localStorage`, merge, backup, erase, ui keys |
| `site/js/course.js` | course data loading and all course logic on top of the store (progress, forecast, repeats, cards, diary) |
| `site/js/sync.js` | sync with the artifact's database (B4) |
| `site/js/caps.js` | `cap(name, ms)`: the only file that calls `claude.use` |
| `site/js/ui/dialog.js` | `openModal` and `confirmDialog`: boxes over the page, the in-page replacement for `confirm()` |
| `site/js/ui/redraw.js` | `keepFocus`, `redrawer`, `onePress`, `TWICE`: redrawing while someone is using the page |
| `site/js/ui/seg.js` | `tidy(group)`: a row of choices that does not fit becomes full rows of equal cells |
| `site/js/ui/comment.js` | `commentLine()`: the line that offers a comment on the page (B6.9) |
| `site/js/views/home.js` | start page, pace calculator, onboarding dialog, `seg()` |
| `site/js/views/today.js` | the day's work |
| `site/js/views/roadmap.js` | phases and modules with their progress and finish months |
| `site/js/views/module.js` | one module: its tabs, and the short page of a module not written yet |
| `site/js/views/quiz.js` | the quiz tab of a module (B6.1) |
| `site/js/views/tutor.js` | the tutor tab of a module (B6.2, B8) |
| `site/js/views/review.js` | Revision: card sessions and due repeats (B6.3) |
| `site/js/views/library.js` | resources, glossary, list of labs, page of one lab (B6.4) |
| `site/js/views/pages.js` | the article pages `#method` and `#tools` (B6.5) |
| `site/js/views/journal.js` | the diary: daily note, error log, weekly review (B6.6) |
| `site/js/views/prefs.js` | Settings: pace, cards, theme, where the work is kept, backup, import, erase (B6.7) |
| `site/js/views/search.js` | search over modules, steps, glossary, resources and labs (B6.8) |
| `site/js/labs/kit.js` | lab toolkit: `ctx`, `mountLab`, `labOpener` |
| `site/js/labs/draw.js` | drawing parts that several labs share: marks, legend, shading, a line across a square |
| `site/js/labs/lab-first-model.js` | a tiny model that learns to write Indian first names (B7) |
| `site/js/labs/lab-pixels.js` | a Devanagari letter as a 16 × 16 grid of numbers, and a threshold (B7) |
| `site/js/labs/lab-line-fit.js` | a line fitted by hand and by gradient descent (B7) |
| `site/js/labs/lab-threshold.js` | the threshold of a lead score, the confusion matrix and its rupees (B7) |
| `site/js/labs/lab-overfit.js` | a curve that bends more and more, against points kept aside (B7) |
| `site/js/labs/lab-neuron.js` | one neuron and its decision line (B7) |
| `site/js/labs/lab-nn-playground.js` | a network with one hidden layer, trained step by step (B7) |
| `site/js/labs/lab-kmeans.js` | k-means, one half step at a time (B7) |
| `site/js/labs/lab-vectors.js` | two arrows, the dot product, the cosine and the angle (B7) |
| `site/js/labs/lab-softmax.js` | softmax, temperature, top-k and top-p (B7) |
| `site/js/labs/lab-tokenizer.js` | code points, bytes and byte pair encoding of a Devanagari text (B7) |
| `site/data/index.json` | course map, generated by `tools/build-index.mjs`; never edited by hand |
| `site/data/resources.json` | resource library, generated by `tools/build-index.mjs`; never edited by hand |
| `site/data/modules/p0m1.json`, `p0m2.json`, `p0m3.json`, `s1.json`, `p1m1.json` to `p1m6.json`, `p2m1.json`, `p2m2.json`, `p2m3.json`, `s2.json`, `p2m4.json`, `p2m5.json`, `p2m8.json` | the 17 written modules (B11) |
| `site/data/pages/method.json`, `tools.json` | the two article pages (B3) |
| `site/vendor/katex/katex.min.js`, `katex.min.css` | KaTeX, copied from `tools/node_modules` by `tools/build-index.mjs` |
| `site/vendor/katex/fonts/*.woff2` (20 files) | KaTeX fonts |
| `tests/shim.mjs` | runs the site's modules in Node: clock, `window`, `document`, `localStorage`, `world()` |
| `tests/fake-db.mjs` | a stand-in for the `db` and `user` capabilities |
| `tests/course.test.mjs` | scenario tests of the course logic and the store (D01 to D16) |
| `tests/store.test.mjs` | tests of the store: settings per device, tabs, own cards by month, erase and backup |
| `tests/sync.test.mjs` | tests of `sync.js` against the fake database |
| `tests/srs.test.mjs` | `srs.js` against the `ts-fsrs` package (needs `npm install` in `tools/`) |
| `tests/plan.test.mjs` | `plan.js` against `tests/fixtures/forecast-reference.json` |
| `tests/quizlogic.test.mjs` | the grading helpers |
| `tests/labs.test.mjs` | every lab's `model` against `tests/fixtures/labs-reference.json` |
| `tests/search.test.mjs` | `find()` of the search page |
| `tests/tutor.test.mjs` | `tutorMode`, `buildMessages`, `shorten` |
| `tests/validate.test.mjs` | `tools/validate.mjs` on made-up module and page files |
| `tests/check-ids.test.mjs` | `tools/check-ids.mjs` (stable ids, B3) |
| `tests/resources-checked.test.mjs` | `tools/check-resources-checked.mjs` on made-up folders |
| `tests/fixtures/forecast-reference.json` | dates of the time model, written by `tools/build-course-plan.py` |
| `tests/fixtures/labs-reference.json` | lab maths, written by `tools/build-lab-fixtures.py` |
| `tests/smoke/run.cjs` | smoke runner: serves `site/` and drives it in headless Chromium |
| `tests/smoke/flows/a11y.cjs` | axe-core on every page, and every page walked with Tab and Shift+Tab |
| `tests/smoke/flows/boot.cjs` | every route opens its own page, in both themes, on a phone and a laptop |
| `tests/smoke/flows/comment.cjs` | the comment line at the foot of every module tab |
| `tests/smoke/flows/concept-link.cjs` | the address of one concept |
| `tests/smoke/flows/dialog.cjs` | the in-page confirm dialog, and `h()` with a value on a `<select>` |
| `tests/smoke/flows/home.cjs` | the start page, its dialog, and the pace lines of the roadmap |
| `tests/smoke/flows/host.cjs` | the hot snapshot and `caps.js` |
| `tests/smoke/flows/journal.cjs` | the diary |
| `tests/smoke/flows/labs.cjs` | every built lab: drawing, keyboard, small phone, stillness, stop |
| `tests/smoke/flows/library.cjs` | resources, glossary, list of labs, the frame around a lab |
| `tests/smoke/flows/module.cjs` | the module page: address, tab strip, steps, labs, own cards, rebuild, checkpoint |
| `tests/smoke/flows/modules.cjs` | every written module, tab by tab, with all its steps open |
| `tests/smoke/flows/pace.cjs` | the calculator of the start page against the time model |
| `tests/smoke/flows/pages.cjs` | the two article pages |
| `tests/smoke/flows/prefs.cjs` | Settings |
| `tests/smoke/flows/quiz.cjs` | the module quiz |
| `tests/smoke/flows/review.cjs` | Revision |
| `tests/smoke/flows/router.cjs` | the place on a page after a change of route or tab, and the glossary popover |
| `tests/smoke/flows/search.cjs` | the search page |
| `tests/smoke/flows/shell.cjs` | the frame: boot, fonts, title and focus, theme, a new day, the error page |
| `tests/smoke/flows/storage-blocked.cjs` | a browser that refuses to store |
| `tests/smoke/flows/sync.cjs` | sync inside a host with the fake database |
| `tests/smoke/flows/today.cjs` | Today: rows, short day, weekly review, ticking, a full day |
| `tests/smoke/flows/today-nothing-written.cjs` | Today when every written module is finished |
| `tests/smoke/flows/tutor.cjs` | the tutor tab: rules, ready prompts, and the chat where the host offers `sample` |
| `tests/smoke/shots/` | screenshots written by `run.cjs --shots`; ignored by git |
| `tools/package.json`, `tools/package-lock.json` | KaTeX, `ts-fsrs` and `axe-core` for the tools and tests (`npm install` in `tools/`) |
| `tools/build-index.mjs` | writes `site/data/index.json` and `resources.json`; copies KaTeX into `site/vendor/` |
| `tools/build-course-plan.py` | writes `docs/course-plan.md`, `docs/resources.md` and `tests/fixtures/forecast-reference.json`; holds the Python mirror of the time model |
| `tools/build-lab-fixtures.py` | writes `tests/fixtures/labs-reference.json` (needs NumPy) |
| `tools/validate.mjs` | checks module files against `GUIDE.md` and article pages against B3 |
| `tools/validate-resources.mjs` | checks the Hinglish resource entries against the registry |
| `tools/check-ids.mjs` | fails when a published id is missing from the module files (B3) |
| `tools/check-resources-checked.mjs` | lists the resources of given phases whose link nobody has checked; fails on a stale `resources.json` |
| `tools/check_quiz_code.py` | runs every `predict` quiz snippet and compares its output |
| `tools/authoring/GUIDE.md` | the rules for writing a module |
| `tools/authoring/briefs.json` | the course design: phases, modules, hours, projects, concepts, resources, labs |
| `tools/authoring/course-plan.template.md` | the prose of the course plan, with placeholders |
| `tools/authoring/brief.py` | prints what a writer needs to know about one module |
| `tools/authoring/res.py` | prints registry entries whole |
| `tools/authoring/build_registry.py` | built `resources.raw.json` from the research files |
| `tools/authoring/resources.raw.json` | the resource registry (English research record) |
| `tools/authoring/resources.index.txt` | one line per registry entry, for writers |
| `tools/authoring/resources.hi/part1.json` to `part5.json` | the resources described in Hinglish |
| `tools/authoring/resource-fixes.json` | the results of the link checks: `{ id: { url, checked, note } }` (B3) |
| `tools/authoring/research-notes.md` | the course's fact base for things that change (prices, quotas, versions) |
| `tools/authoring/published.json` | the slug of the published artifact |
| `tools/authoring/published-ids.json` | the ids of the last published version, each with its text (B3) |
| `tools/authoring/workflows/README.md`, `audit-site-code.js`, `resource-library-hinglish.js`, `write-course-modules.js` | workflow scripts used while planning, kept as starting points |

Labs listed in `briefs.json` and not built yet (B7): `lab-backprop`, `lab-optimizers`, `lab-conv`, `lab-bigram`,
`lab-attention`, `lab-diffusion`.

Pure modules (`plan.js`, `quizlogic.js`, `srs.js`, the `model` export of each lab) touch neither the DOM nor
storage and can be imported in Node. Only `caps.js` reads `window.claude` (besides the `hot` hook in `app.js`).

### B3. Data files

`index.json` and `resources.json`: shapes in the reference, section 7. Changes to `tools/build-index.mjs`:
`totals.coreHours` counts the sprints that sit in phases p0 to p4 (457, not 443); each written module's entry
carries `cardIds`, the ids of its cards; each resource carries `checked` (`'YYYY-MM-DD'` or `''`) copied from
`tools/authoring/resource-fixes.json`, whose records may hold `url`, `checked` and `note` (the `note` is for
authors and is not written to `resources.json`); and each resource carries `seen`, true when the registry's
`verified_by_search` is true. `checked` means that on that day a web search showed this address with the same
name and author, or that the page was opened; it does not say that every page was opened. `seen` is less: the
resource showed up in the web search of December 2026, but its address was not compared.

One rule decides a resource's `url`, in `tools/build-index.mjs` and in `tools/build-course-plan.py` (which
writes `docs/resources.md` and follows the rule already). A fix record's `url` wins, also when it is empty.
The address is then dropped when it does not start with `https://`, when it is on `classcentral.com` (a
catalogue page about the resource, not the resource), or when the Hinglish entry has a `urlConcern` (22 today)
and the fix record has no `checked` date. A resource without `url` shows its search phrase. `urlConcern` is an
authoring note, with the suggested address and the evidence for it; it is not written to `resources.json`.

Article page, `site/data/pages/<name>.json`:

```
{ "title": "…", "lede": "…", "updated": "YYYY-MM",
  "blocks": [ { "type": "h", "text": "…" },
              { "type": "md", "text": "mini-markdown" },
              { "type": "table", "head": ["…"], "rows": [["…"]], "caption": "…" },
              { "type": "note", "kind": "info" | "bad", "text": "mini-markdown" } ] }
```

Table cells and notes go through `inline()`. Title, lede, headings, captions and table heads are printed as plain text;
the validator refuses markup there, and inside the label of a link to a page of the site. `method.json` is written from course plan sections 4, 5, 6 and 12;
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
with four changes, each pinned by a test (B14: D08, D16, D17, D18):

- **Activity per device.** `act-<yyyy>.days['<dayKey>@<device>'] = { u, min, steps, cards }`. `device` is a
  six-character id made once per browser, exported by `store.js` and kept under the `localStorage` key
  `aisadhana:v1:device`; it is never synced and a reset does not erase it. `logActivity` adds without clamping
  (an un-tick on another device subtracts); `activity(day)` adds up every record of the day, including an old
  record stored under the bare day key, and clamps each sum at 0.
- **Settings per field.** `meta.settings.<name> = { u, v }`. `settings()` returns plain values over the
  defaults; `setSettings(patch)` writes only the names in the patch. A setting changed on a device that has not
  synced then never undoes another setting. After a reset the map stays, emptied. A stored value outside the range
  that B6.7 offers (a backup edited by hand) counts as the default, so that it cannot keep Today or Settings from
  opening.
- **A change that changes nothing leaves no trace.** `change(id, fn)` compares the document before and after
  `fn`: when nothing changed there is no new `u`, nothing is saved, no `data` event, and a document that did not
  exist is not created. A document with nothing nested merges as one record and replaces an older copy whole.
  That is how a reset works and it must not happen by accident.
- **Own cards by month.** `own-cards-<yyyy-mm>.cards[<id>]`, the month being that of the study day on which the
  card was made (`dayKey().slice(0, 7)`), as the diary already does. An edit, a rating and a delete act on the
  document that holds the card; a rating or a delete of a card that is in no document does nothing. One
  document for all own cards would grow without end, and the database refuses a document over 256 KiB (about 70
  cards at the input cap in Devanagari). The site was never published with the single document, so there is
  nothing to convert.

A record stays flat (numbers, strings, arrays): `merge` treats an object that holds another object as a map.
Merging is last-writer-wins on time stamps. A stamp is the device's clock, but always later than the copy it
changes and later than the last reset: `max(Date.now(), doc.u + 1, resetAt() + 1)` in `change()`, and later than
every document in `wipeAll()`. So a stamp never goes back when a clock that ran ahead is corrected, and a device
whose clock is behind can edit, un-tick and erase what it has received from another device, and work after an erase
stays. It loses only a true conflict: two devices changed the same record and neither had seen the other's change.
A stamp can therefore be ahead of the clock and only orders changes: days and times that mean something (`day`, `t`,
the keys of quiz attempts and rebuilds) come from the clock itself.

One browser, several tabs: a tab merges what is stored into its memory before every change and before every
write, and on the `storage` event; what was new in it is announced as `data` each time (the event that comes later
finds nothing new). At load, and whenever a newer reset marker arrives, records older than the
reset are dropped (D02). The `ui` object (open tabs, filters, unsent drafts; never synced) is shared by the tabs
too: a tab writes only the keys it changed, over what is stored at that moment, and writes nothing when it
changed nothing. When a newer reset marker arrives from another tab, its unsaved keys are dropped and the stored
object, emptied by the reset, is read again.

Input caps, enforced in the views: explanation draft 4,000 characters, diary entry 4,000, rebuild note 1,000,
own card side 600.

**Sync (`sync.js`, `caps.js`).** The artifact's database is the copy that lasts; `localStorage` is a cache that
makes the first paint instant. The database belongs to this one artifact: it is erased when the artifact is
deleted, and another artifact starts with an empty one (B12).

```
caps.js   cap(name, ms = 60000) → Promise<capability | null>     null when there is no host, on error or on timeout;
                                                                 one `use` call per name; `ms = Infinity` waits without a limit
sync.js   initSync(deps = {}) → Promise<void>     deps: test replacements for cap, setTimeout, clearTimeout, online
          status()  → 'local' | 'saving' | 'synced' | 'error'
          problem() → null | { kind: 'unreachable' | 'too-big' | 'full' | 'stopped', doc?: <docId>, retry: boolean }
          retry()   → boolean     false when the call has started nothing
```

1. `initSync()` runs after the first render. `db = await cap('db')`, `user = await cap('user')`, then
   `id = await user.id()`. When `db` or `user` is `null`, or `id` is `null` (no identity in this visit: signed
   out, or a guest): status `local`, and Settings plus the rail say "सिर्फ़ इस browser में सहेजा जा रहा है"। No
   path is built from a missing id, and nothing is ever written to a path that others share. A capability that
   answers after `cap`'s timeout is still used: `initSync` also waits on `cap(name, Infinity)` and starts over
   when that resolves with a capability.
2. Documents live at `data/users/<id>/<docId>`, one database document per store document.
   `col = db.collection('data/users/' + id)`: three segments name a collection, four a document.
3. **One listener for everything:** `col.onSnapshot(next, error)`, opened once. It brings the first state and
   every later change, from this device and from others. It is one listener on the collection, not one per
   document: a view may hold 64 subscriptions, and a learner ends up with about 250 documents (the types name
   1,000 as the largest `limit` of a query). A collection snapshot has `docs` (each with `id`, `exists` as a
   boolean, not a method, and `data()`, which is frozen: copy before changing), `docChanges()` and
   `metadata.fromCache`. `fromCache` is true for a copy kept from an earlier visit, during a gap in the
   connection, and for a collection too large to read whole; a definitive snapshot follows by itself.
   - Every snapshot is merged into the store (step 4), cached or not: merging only adds.
   - **Nothing is written before a snapshot from the server (`metadata.fromCache === false`) has arrived on the
     listener in use.** A cached snapshot can be empty, or older than what another device saved, and a write
     replaces the whole document. Documents changed meanwhile stay dirty. Once the server has answered, the
     queue runs; a later cached snapshot is merged like any other and does not stop it (the platform does not
     promise a further snapshot when only this flag changes, so waiting for one could stall).
   - A page's own write shows in its snapshots before the server has it (`metadata.hasPendingWrites` of that
     document is true) and is taken back when it fails. Such a document is merged, but it is not the server's
     copy: nothing is compared with it, and taking it back does not count as a sign that the server is there.
   - A timer of 10 seconds starts with the subscription. If no server snapshot has come when it fires: status
     `error`, `problem()` `unreachable`. The listener stays, and the first server snapshot clears the problem.
     The page is never reloaded, and no second listener is opened while this one lives.
   - `error(e)` is the listener's end; it fires at most once. By `e.code`: `unavailable`, or a code not named
     here: `unreachable`, and a new listener is opened after 5 s, then 15 s, then 60 s, then every 60 s, and at
     once on the `online` event or `retry()`. `resource_exhausted` (a budget of the platform): the same, but the
     first wait is 60 s and the later ones 5 minutes. `not_granted`, `capability_disabled`,
     `capability_removed`: status `local`. `revoked`, `invalid_argument`, `transform_error`: `stopped`, with no
     automatic retry.
   - `retry()` opens a new listener at once when none is alive. While one is alive it opens none (the platform
     keeps trying by itself) and only sends the waiting writes again if a server snapshot has been seen. It
     returns whether it has started anything, so that no page announces a try that does not happen.
4. `meta` is merged first. Reset rule: `t = max(local resetAt, remote meta.reset.at)`; `prune(doc, t)` on both
   copies. Then per document: `merged = merge(local, remote)`; `adopt(id, merged)` when it differs from the local copy
   (`stable()`); mark it dirty when it differs from the remote copy. Local documents the server lacks are marked
   dirty too, but only from a server snapshot. A listener's first snapshot and its first server snapshot are
   compared document by document; after those, only the documents that `docChanges()` names. A change that comes
   from another tab of the same browser is compared too, once the server has answered: that tab sends it itself,
   and this one sends it 5 s later when it has not (a phone may have killed that tab).
5. Writes. `store.setRemote({ touch })` marks a document dirty; the set of dirty ids is kept in the `ui` object, one
   key per document (`dirty:<docId>`, so that two tabs never write over each other's), and a reload sends them again. A queue sends a dirty document 1,500 ms after its last change (a burst is one
   write), one write in flight per document and at most 4 in flight in all (a reset or an import dirties every
   document at once). A write is `col.doc(id).set(copy)` of the whole merged document; a snapshot that arrives
   while a document is dirty is merged in before the write, and a document leaves the dirty set only when its
   `set` has resolved. The snapshot handler itself never writes: it marks documents dirty and the queue sends
   them, and a document equal to the server's copy is never sent. When the page becomes hidden
   (`visibilitychange` to hidden, or `pagehide`), waiting writes and `unreachable` documents are sent at once,
   without the debounce and within the same limits. A rejected write, by `e.code`: `unavailable`, or a code not
   named here: one more try after 1 to 3 seconds (random); if that fails too the document stays dirty with
   `unreachable`, and is sent again with the next server snapshot that brings something new or ends a gap, the next
   write that succeeds, the `online` event, the page becoming visible, `retry()` or its own next change. Because
   none of these may ever happen, a timer sends the `unreachable` documents again after 15 s, then 60 s, then every
   5 minutes, while the listener is alive and the server has answered on it. Each of the other reasons, except a
   change, starts these waits over.
   `resource_exhausted`: the queue pauses for 30 seconds. `quota_exceeded`: `full`, sent again only with
   `retry()` or a change of that document.
   `invalid_argument` or `transform_error` (also what a viewer who may not write gets): `stopped`, that document
   is not sent again in this visit, with a `console.warn`. `revoked` and the three lifecycle codes: as in step 3.
6. `status()` is `local` as in step 1; `error` while `problem()` is not null; `saving` before the first server
   snapshot and while a document is dirty or being written; otherwise `synced`. Every change of either emits
   `sync` on the `bus`. A problem ends with what cures it. A problem of the connection (`unreachable`,
   `stopped`): a server snapshot. A problem of one document: `unreachable` when it is sent again
   (by the timer or while the page is being hidden: when it is saved, so that the text does not flicker),
   `too-big` when it measures under the cap again, `full` and `stopped` when that document is saved (another
   document's success does not end them: a full database still takes writes to documents that exist).
   Of several, `problem()` gives the first of `stopped`, `full`, `too-big`, `unreachable`. Its `retry` is about all of
   them: true when a new try can help something, because the connection is `unreachable` or `stopped`, or a document is
   waiting as `unreachable` or `full`.
7. The rail's `#sync[data-s]` and its text follow `status()`: `saving` "सहेजा जा रहा है", `synced` "सहेजा गया",
   `error` "Sync रुका है" (a button that calls `retry()` while `problem().retry` is true), `local` as above. When a
   new try cannot help, because all that is wrong is a document that is `too-big` or was refused (`stopped` while the
   listener is alive; `problem()` then names the document in `doc`), the text is a link to `#prefs` instead. When the browser stores nothing and
   there is no account copy it is "सहेजा नहीं जा रहा", in the look of `error`, also a link to `#prefs`. A hidden
   `role="status"` line in the rail says when the keeping stops ("Sync रुका है", "सहेजा नहीं जा रहा") and when it is
   back (`synced`), and nothing else: not that a new try has begun, for it can fail again. Settings shows the same, with a button for a new try exactly while `problem().retry` is true, and, for a problem, one line: `unreachable` "Account से अभी जुड़ नहीं पा रहे। आपका काम इस browser में
   सुरक्षित है; जुड़ते ही account में चला जाएगा।"; `too-big` "<नाम> इतना बड़ा हो गया है कि account में नहीं सहेजा
   जा सकता। वह इस browser में है; backup ले लीजिए।" (the document named in words: the diary or the own cards of
   a month, a module by its title); `full` "Account का database भर गया है। नया काम सिर्फ़ इस browser में है;
   backup ले लीजिए।"; `stopped` "Sync रुक गया है। आपका काम इस browser में सहेजा जा रहा है; backup ले लीजिए और
   page दोबारा खोलकर देखिए।"
8. Before a write the document is measured as it will be sent:
   `new TextEncoder().encode(JSON.stringify(doc)).length`. Over 250,000 bytes it is not sent (the database's
   limit is 262,144 bytes and 32 levels of nesting): `too-big` with its id. Its data stays in the browser and
   the other documents keep syncing. It is measured again whenever it changes, also from another tab or by an
   erase, and with `retry()`; so alone it gets no button in Settings: a new try would find the same size.

**Backup.** `exportAll()` → `downloads.save({ filename: 'ai-sadhana-backup-YYYY-MM-DD.json', data })`, called
straight from the button's click (the capability is fetched when the view opens, not in the click), with the
button disabled until the promise settles: one prompt can be open at a time. The running save belongs to the
visit, not to one drawing of the page: a learner who leaves Settings and comes back finds the button still
disabled, and the outcome is shown in the Settings page that is open then, or at its next opening. It resolves `{ status: 'saved' }`
when the learner accepted and the file went to the browser or the app, which is not proof that it was stored:
"Backup की file save के लिए दे दी गई है। देख लीजिए कि वह आपके Downloads में है।" It rejects with
`{ code, message }`. `declined` (the learner said no): nothing more. `rate_limited`: "थोड़ी देर बाद फिर
कोशिश कीजिए।" `host_unavailable` (the app around the page cannot save files; today some Claude Android apps):
a read-only text area with the JSON and a Copy button, with "इस app में file save नहीं हो सकती। Text copy कर
लीजिए, या यही page laptop के browser में खोलकर backup लीजिए।", and the download is not offered again in this
visit. Any other code, and a missing capability: the text area with Copy, and "यहाँ file नहीं बन सकी। Backup का
text नीचे है; उसे copy कर लीजिए।" Import takes a `.json` file or pasted
text. `importAll(data)` merges it (newer record wins) and returns the number of documents read; it throws on a
file that is not a backup of this site. It reads the stored `meta` first, so that it knows of an erase that
another tab made a moment earlier. After a reset, records of the backup that are older than the reset are
re-dated to just after the reset (`resetAt() + 1`), so a backup made before "erase everything" comes back whole,
the reset rule does not drop it again, and work done since the reset is newer and wins. A backup never erases: a
reset marker inside it is ignored, and so is a document with nothing nested, which is what an erase leaves behind
in the browser the backup comes from (D03). The screen compares
`stable(exportAll().docs)` before and after the import and says either how many documents were read ("Backup वापस आ
गया। आपके data के 2 हिस्से पढ़े गए।") or "इस backup में कुछ नया नहीं था।"; an import asks for a plain in-page confirmation first.
An import and an erase are written at once and `storage.wrote` says whether the browser kept them. When it did not
and the account does not have them either (`status()` is `local` or `error`), the page says so next to the button
instead of reporting success.

### B5. Time model

One model produces every duration and date, in the course plan and on the site. The reference implementation is
`simulate()` in `tools/build-course-plan.py`; `site/js/plan.js` mirrors it in whole minutes and whole days, and
`tests/fixtures/forecast-reference.json` (the seven constants, 62 finish days and the end day for four paces)
pins the two together.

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
`GUIDE.md` (आप; short sentences; no hype, emoji or exclamation marks; `।`). The learner's own sitting is never
called a "session" ("आज का काम", "लंबा समय"): in the lessons that word means the running computer of a notebook.
Ids named below are fixed, because the smoke test uses them.

**B6.1 Quiz: `renderQuiz(body, m)` in `views/quiz.js`; helpers in `quizlogic.js`.**

```
parseNumber(text)          → number | null    Devanagari digits, commas, spaces, a leading minus, one decimal point, a trailing %
                                              or unit word (`80 तस्वीरें` is 80); null for no number or more than one (`80 से 20`)
gradeNumeric(item, text)   → boolean          |parseNumber(text) - item.answer| <= item.tolerance
normOutput(text)           → string           \r\n to \n; trailing spaces off every line; blank lines off both ends
gradePredict(item, text)   → boolean          normOutput(text) === normOutput(item.answer)
gradeExplain(item, ticked) → boolean          ticked.length >= ceil(0.6 * item.rubric.length)
scaleWord(text)            → 'thousand' | 'lakh' | 'crore' | 'million' | ''    the word (either script) that multiplies the number, or `80k`, `80 K`, `1.5L`
plain(text)                → string           mini-markdown and LaTeX as plain text, for the diary entry of a missed question
optionOrder(n, attempt)    → number[]         identity for attempt 0; after that a seeded shuffle of 0..n-1 that is
                                              never the identity when n > 1
```

- Intro (`.quiz-intro`): number of questions; "पहले बिना notes और बिना AI के"; earlier attempts with day and
  score; a banner when `quizDue(mid)` is due today or earlier. `#qz-start` begins an attempt. When saved data
  changes under the open intro (sync), the button stays the same element; the banner and the earlier attempts
  stand below it, so that they cannot push it away.
- Questions (`.q[data-q=<id>]`) appear one below another, each answered and checked on its own. `mcq`: click an
  option, it locks, right and wrong are marked, `why` appears. `numeric` and `predict`: input and `जाँचिए`.
  `explain`: a text area (draft saved with `setExplain`), then `नमूना जवाब देखिए` shows the rubric as checkboxes
  and the model answer; the learner ticks what their answer covered. A number typed with a scale word (`1.5 लाख`,
  `2 crore`, `80k`, `1.5L`) is asked for again in digits, unless the question's unit is that word. No answer, `why`, rubric or model text is
  in the DOM before its question is checked.
- From the second attempt on, `mcq` options are shown in `optionOrder(4, attempt)`.
- While an opened explanation has no tick, `#qz-unticked` beside `#qz-finish` names it; the button works all the same.
- `#qz-finish` unlocks when every question is checked: score (`.score`), the missed questions with a link to
  their concept, a button that writes one error-log entry per missed question (`saveEntry`, kind `error`), and
  `फिर से कीजिए`. A missed explanation shows the learner's text, the points left out and the model answer. That the
  error log was written is said in the row of the button, not in a toast. Under 70% it names the concepts to read
  again before the repeat. With every answer right, `#qz-next` links to the steps still open, or to `#today`.
  Every question carries `concept`, the id of the concept to read again (`tools/validate.mjs` asks for it).
- Finishing calls `addQuizAttempt(mid, { score, total, wrong: [question ids] })` and ticks the module's `quiz`
  step (`setStep`). The attempt object is flat (an array is fine, a nested object is not) and has no key `u` or
  `day`: `addQuizAttempt` sets those.
- An attempt in progress is kept in `session.quiz = { mid, n, done }` (B6.9): the module, the attempt's number
  and, per checked question id, what was entered and whether it was right; plain JSON. There is one at a time:
  leaving the tab and coming back continues it, a new published version does not lose it, and starting an
  attempt in another module replaces it. Finishing clears it. Nothing of it is stored: closing the page
  mid-attempt keeps only the explanation drafts.

**B6.2 Tutor: `renderTutor(body, m)` in `views/tutor.js`.** See B8.

**B6.3 Revision: `review(el)` in `views/review.js`.**

- Head counts (`.queues`): cards for today (`cardCounts().now`), rebuild repeats due, quiz repeats due. All that
  wait are counted; since Today asks for one of each kind a day, with more than one the count says "बाक़ी हैं; एक दिन में
  एक काफ़ी है", and a line above the list says that the longest waiting one is at its top.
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
- Nothing due: "आज के लिए कुछ बाक़ी नहीं है।" and the next due day. No cards switched on yet: how to switch
  them on in a module's Cards tab.

**B6.4 Library: `resources`, `glossary`, `labs`, `labView` in `views/library.js`.**

- `resources(el)`: awaits `loadResources()`. Filters (`.filters`): text `#rs-q`, category (11), language, cost,
  tier, and "सिर्फ़ मेरे अभी के module के: <title> (<code>)". State in the `ui` key `resf`. Everything but the text box stands in a native
  `<details>`, "और छाँटिए": always open on a wide screen, closed on a phone unless one of them is set, so that the
  title of the first entry is on the first screen. What the tiers and "Link का पता जाँचा गया" mean is in a second one
  on the same line; the results follow the count directly. While the filters are open on a phone, the count stays above
  the bottom bar, so that a chosen filter shows its effect at once. Each `.res`: title, author, chips
  (language, cost, tier, hours), `what`, and the link. `use`, `caveat`, `costNote` (when not free) and the modules
  that use it, by title with the code after it, are in a native `<details>` per entry, "और पढ़िए", closed at first:
  with every text open one entry fills a phone screen and the list cannot be scanned. Entries far from the screen are
  not laid out (`content-visibility`); the view keeps their heights when it is left, so that an old scroll position
  shows the same entry again. With an empty `url`: the `search` phrase with a Copy
  button and "इसका पक्का link अभी नहीं है"। With `checked`: "Link का पता जाँचा गया: <date>"; otherwise with `seen`:
  "Search में दिखा था; link का पता अभी जाँचा नहीं गया"; otherwise "Link अभी जाँचा नहीं गया"। `docs/resources.md` uses the same
  three steps. Every resource with a link also shows, small, "न खुले तो यह खोजिए:" with its `search` phrase and a
  Copy button. Entries with `draft: true` say that the description is still in English. The count of shown and
  total entries is always visible.
- `glossary(el)`: text filter `#gl-q` over term, Hindi gloss and one-line meaning; grouped by first letter; the
  letter bar stays at the top while one reads (on phones one row that scrolls sideways) and scrolls with
  `scrollIntoView` (a hash would be a route). An entry links to its concept, `#m-<m>-concepts-<c>` (B6.9);
  entries of unwritten modules show the term, the module and "अभी लिखा नहीं गया"।
- `labs(el)`: `.labgrid` of the 17 labs: title, `what`, modules that use it by title; labs that are not built are listed
  as "अभी बना नहीं" and are not links.
- `labView(el, route)`: head, `mountLab(route.id, slot, { ready })`, the modules that use the lab. The cleanup
  stops the lab also when the view is left before the lab file has loaded.
- A lab that the index does not mark `ready` is never requested: `mountLab(id, el, { ready: false })` draws
  "यह lab अभी तैयार नहीं है।" and imports nothing, and `labOpener(id, title, ready)` passes the flag on.
  `labView`, `module.js` and `home.js` give it the index's value. A missing file would be a failed request and a
  console
  error on a published page (B10).

**B6.5 Articles: `article(el, route, name)` in `views/pages.js`.** `loadPage(name)`; `.page.narrow > .article`;
blocks as in B3; `updated` shown under the title; a load failure shows the error page of the router (`errorPage` in
`app.js`: the same words everywhere) with a retry, whose button is off and reads "खोल रहे हैं…" until the answer. The
text does not wait for `resources.json`: until it is there a resource link leads to `#resources`, afterwards it gets
its address in place.

**B6.6 Diary: `journal(el)` in `views/journal.js`.**

| kind | fields in the form | stored as |
|---|---|---|
| `note` | one text box | `text` |
| `error` | क्या ग़लत हुआ या मैंने क्या ग़लत माना था · सही क्या है और ग़लती क्यों हुई · अगली बार क्या करूँगा | `text`, `cause`, `fix` |
| `weekly` | इस हफ़्ते क्या बना · कहाँ अटका · अगले हफ़्ते का एक लक्ष्य | `text`, `cause`, `fix` |

A kind switch, an optional module, `#jn-text`, `#jn-save`. The drafts live in the `ui` object and are cleared
before the redraw that follows a save: one key for each kind (`draft:jn:note`, `:error`, `:weekly`), one for the
open edit and card forms (`draft:jn:open`), and `jkind` for the chosen kind. A tab writes a key only when that part
changed in it, so it cannot wipe a text that is being written in another tab. List (`.entries`): newest first, grouped by month, filter by kind and
module, edit, delete behind an in-page confirm (both pass the `{ id, doc }` that `journalEntries()` returned).
An `error` entry has `इसे card बनाइए`, which opens the own-card
form filled from the entry (`saveOwnCard`). The ui key `jform` preselects a kind when the page is opened from
elsewhere.

**B6.7 Settings: `prefs(el)` in `views/prefs.js`.** Pace (minutes, days, weekend hours, start date; only the
listed values can be chosen, since a week without study minutes has no forecast) with the live lines of
`paceLines`; new cards per day (0 to 20, default 6); theme (auto, light, dark); sync status with retry and the
problem line (B4); `#pf-export`, `#pf-import` (B4, Backup), `#pf-reset` (reset needs the word `मिटाओ` typed into an
in-page dialog, then `wipeAll()`; the dialog is `confirmDialog` from `ui/dialog.js`, shared with the diary); a
last block with the build date, the counts, a plain statement that the course text was written with AI and
checked, the sentence "ग़लती दिखे तो Claude की chat में module का नाम और ग़लती लिखकर बताइए।" (no `mailto:` link),
and the platform's Share control as an empty `<claude-share>` tag: it draws itself where
sharing is offered and nothing anywhere else (B12).

**B6.8 Search: `search(el)` in `views/search.js`.** `#sr-q`, debounced 150 ms, query kept in the `ui` key `q`.
Searches the index and resources only: module ids, titles, taglines and project lines; step titles of written
modules; glossary terms with their Hindi gloss; resources (title, author, `what`); labs. Both sides go through
`norm()`; every word of the query must occur; ranking: an exact module id, then title starts with the query,
title contains it, other fields. Groups in `.hits`, at most 20 per group with a count of the rest. Empty
query: a line on what can be searched; nothing found: "कुछ नहीं मिला।" in the status line `#sr-n`, with a hint below.
The page opens with the focus in `#sr-q` and the saved words selected. A glossary hit of a written module links to
its concept (B6.9). The matching is one pure function,
`find(query, { index, resources }) → [{ key, total, hits: [{ title, sub, href }] }]`.

**B6.9 Changes to existing views.**

- Shell: after a route change (not on `sameView`) set `document.title` to "<page title> | AI साधना" and move
  focus to `#main`, unless the view has put it on something of its own. A render that another one has overtaken
  touches neither scroll, focus nor title.
- A page that is still open when the study day changes is drawn again at the same place: when it becomes visible,
  or within a minute while it is visible, but not while the focus is in a text box. Revision does this itself.
- Everything that lies over the page (questions, the pace dialog, the "और" sheet) goes through `openModal` in
  `ui/dialog.js`: focus kept inside and given back, Escape or a press and release on the scrim closes it, the page
  behind does not scroll.
- Back, Forward and a reload lead to the place where the learner left the page; a link opens a page at its top. The
  browser's own restoring is off (`history.scrollRestoration = 'manual'`), since it can come before the page is
  drawn and is then undone by the router. The router keeps the place (the scroll position, and the step or
  concept at the top of the screen: the steps come back with one step open, so the same number of pixels can be
  another step) in `history.state.place` of the entry when the scrolling stops and before a click, never while a
  page is being drawn, and `hashchange` draws with it.
- A page that is asked for once more before it is drawn (two quick clicks) is still a new page: it opens at its top or
  its kept place, with the focus on it.
- A click on a link to the address that is already open does nothing, unless the address names a concept: then the
  page is drawn again, so that it leads to the concept once more. (For any other page a redraw would cut off an
  answer of गुरु or start a Revision session again.)
- Narrow layout: whatever is scrolled to, by a link or by the keyboard, stops clear of the top and the bottom bar
  (`scroll-padding` on `html`).
- A row of choices (`.seg`) that does not fit in one row becomes full rows of equal cells (`tidy` in `ui/seg.js`).
- A single concept has an address of its own, `#m-<id>-concepts-<concept id>` (`route.at`). The concepts tab opens
  with that concept at the top of the screen and the focus on its heading; the router leaves scroll and focus
  alone. An id the module does not have opens the tab as without it. Every link that means one concept (glossary
  popover, glossary, search, quiz result) uses this address.
- `session`, exported by `core.js`: a plain object, empty at load, for state of the open page that a new
  published version must not lose. It is never written to `localStorage` and never synced. `app.js` adds it to
  the `hot` snapshot and copies `saved.session` back into it in `start`, before the first render. Its two keys:
  `quiz` (B6.1) and `tutor` (B8).
- After a redraw the focus is on the control with the same id; when that one is gone, on something of the page that
  stays, without scrolling (`keepFocus(root, draw, fallback)` in `ui/redraw.js`; on Today the list `#td-plan`, after the
  pace dialog `#td-short`).
- Where another control comes under the pointer after a press, a second click within 400 ms, or one that the browser
  counts as part of a double click, does nothing (`onePress` in `ui/redraw.js`): the cards of Revision, Today, and
  after "हो गया" the steps of a module. Presses with the keyboard always count.
- The calculator of the start page and the pace dialog begin with the ui key `pace` until the learner has saved a pace
  (`onboarded`), then with the settings.
- The button on the first tab of a module opens the first step that is not done, not the one opened last.
- "काम के बाद मिलाइए" of a checkpoint stays open when its tab is drawn again.
- A display formula that is wider than its place has a shade at an edge while there is more of it on that side. It is
  drawn in CSS over the colour of the ground, `--ground` (by default the page).
- Today: a short day is 10 minutes of cards and 5 of diary; the step row stays as optional with no minutes
  added. Once 10 cards were answered that day the row of Revision is struck out, also when more are waiting; it then says
  how many, and that they are optional today. When `mod(currentModule()).ready` is false (every written module is done) Today names that module, says
  it is not written yet, shows no step row and offers Revision. On Saturday and Sunday a 30-minute
  weekly-review row shows until a `weekly` entry exists in the current Monday-to-Sunday week, but only when an
  earlier day of that week has some activity (minutes, cards or a diary entry): on a first visit there is nothing
  to look back on. It opens `#journal` with `jform = 'weekly'`.
- Today, a full day: the rows with minutes never ask for more than `settings.minutes`. They are filled in this
  order: cards, diary, the weekly review (shorter when fewer than 30 minutes are left; with extra weekend hours its
  30 minutes come on top), one rebuild and one delayed quiz, the longer waiting one first, then new steps. A
  rebuild or a step that is longer than the time left is begun when 10 minutes or more remain, and shows those
  minutes; any other repeat that does not fit stands last, as "कल भी चलेगा", with a line that it may wait. Work done
  today keeps its share, a stuck rebuild and the saved review too, so that doing the work never adds more of it:
  a rebuild or quiz logged today is struck out like a ticked step and no other is offered that day. "आज का नया काम
  पूरा हुआ" shows only when no step fits and fewer than 10 minutes are left.
- Rebuild schedule: a day counts for one successful repeat at most, however often it was logged, and a second press
  on the two rebuild buttons within 400 ms is ignored.
- Module page, unwritten module: also says the module will be written with its phase and shows when the learner
  would reach it (`forecast`). Checkpoint modules: the tutor tab is replaced by the notice in B8.
- Every tab of a written module ends with one line (`commentLine()`, `.remark`): "कुछ ग़लत दिखा, या कोई बात उलझी हुई
  लगी? उस जगह पर comment छोड़ दीजिए, ताकि उसे ठीक किया जा सके।" and the button "Comment छोड़िए" inside
  `<claude-comment hidden>`. The viewer takes `hidden` off its tag where comments are offered; until then nothing of
  the line shows. No script of ours takes part.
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
- Chat (`.chat`, `#tu-input`, `#tu-send`) only when `cap('sample')` returns the capability; without it the chat
  is absent and a line says to paste the prompts into one's own AI assistant. A line above `#tu-input` reads
  "गुरु के जवाब आपके Claude plan की usage में गिने जाते हैं।": a call that reaches Claude spends the viewer's own
  usage. The first call is made from a click, because the host asks for consent then.
- Every call sends `buildMessages(m, history, question)`: a first `user` turn with the role (a patient tutor
  who answers in Hinglish with technical terms in English), the five rules restated as instructions (ask what
  the learner tried; hints and questions before explanations; never a finished solution or full code; ask for a
  prediction before any code is run) and the module's title, outcomes and concept one-liners; then the
  conversation; then the question as the last `user` turn. `sample` has no system prompt and no `system` role;
  two `user` turns in a row are allowed and are read as one. Of the conversation only the last 20 messages
  are sent, and of those only as many of the newest as fit in 30,000 characters; the first turn is never
  dropped. Quiz answers, model answers and rubrics are never sent.
- Replies stream in through `onText({ text })`, where `text` is the whole answer so far (assign it, do not
  append). From the call until `onText` first fires, the reply's place reads "गुरु सोच रहे हैं…": the first text
  can take a while, and the same wait covers the consent dialog. The page sets no timeout of its own. `signal`
  (a new `AbortController` per call) backs a Stop button. Calls pass `cache: false` and never
  `modelTier: 'quick'`. A call that resolves with `truncated: true` adds "जवाब बीच में कट गया; छोटा सवाल पूछिए।"
- A question and its reply join `turns` together, when the call resolves or when it rejects with some text
  (`e.text`). A call that ends with no text leaves `turns` as they were: the pending pair leaves the chat and
  the question goes back into `#tu-input`, so the learner can change it or send it again.
- A call rejects with `{ code, message, text?, reason? }`, and the page never sends a call again by itself:
  - `cancelled` (the Stop button): `e.text` stays as the reply; no error line.
  - `not_granted`, `sampling_disabled`, `not_declared`, `capability_disabled`, `capability_removed`: the chat
    is removed for this visit and the line about pasting the prompts shows; the learner is not asked again. The
    question stands under that line as plain text with a Copy button (`#tu-question`); `e.text` is dropped.
  - `rate_limited` with `e.reason === 'usage_limit'`: "आपके Claude plan की सीमा अभी पूरी हो गई है। थोड़ी देर बाद
    पूछिए; तब तक नीचे के prompts अपने AI assistant में चिपका सकते हैं।", and sending stays enabled. Any other
    `rate_limited`: "बहुत जल्दी-जल्दी सवाल हो गए। एक मिनट रुकिए।", and sending is disabled for 60 seconds.
  - `session_expired`: "Claude में दोबारा sign in कीजिए।"
  - `refused`: what was shown of the reply is removed (`e.text` is absent), and the line reads "गुरु इस सवाल का
    जवाब नहीं दे पाए; सवाल बदलकर पूछिए।"
  - `prompt_too_large`: the longer part of the call is to blame. If that is the question (always so without earlier
    messages), nothing is removed and the line reads "सवाल बहुत लंबा है। Error का सिर्फ़ आख़िरी हिस्सा चिपकाकर फिर
    पूछिए।" If it is the conversation that was sent along, the older half of what was sent goes, in whole pairs of
    question and answer (`shorten(turns, sent)`; an odd pair stays), and so does all that was not sent. The line reads
    "बातचीत लंबी हो गई थी, इसलिए उसका पुराना हिस्सा हटा दिया है। सवाल फिर पूछिए।" Only when a single pair was sent is the
    conversation emptied: "बातचीत लंबी हो गई थी, इसलिए वह पूरी हटा दी है। सवाल पिछले जवाब के बारे में हो, तो वह बात भी साथ
    लिखकर फिर पूछिए।"
  - any other code: "गुरु का जवाब नहीं आ पाया। थोड़ी देर बाद फिर पूछिए।"; `e.text`, if there is one, stays and
    is marked "अधूरा"।
- The conversation lives in memory only, as `session.tutor = { mid, turns }` (B6.9; `turns` is a list of
  `{ role: 'user' | 'assistant', content, cut? }`, the `history` that `buildMessages` takes), and the page says so.
  `cut: true` is on a reply that broke off: it is marked "अधूरा", also after a redraw; it is never sent. The
  conversation survives a tab change and a new published version; it is gone when the page is closed or another
  module's tutor is used. Each reply has `Copy` and `डायरी में जोड़िए`.
- Leaving the tab or the page while an answer is arriving stops the call; a line next to the Stop button says so
  beforehand. Text that had arrived joins `turns` with its question, marked `cut`; without any text the question goes
  back into `#tu-input`. On return one line says, once, why the answer stopped.
- Three pure functions carry the rules: `shorten` (above), `tutorMode(m, hasSample) → 'closed' | 'chat' | 'prompts'` and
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
goes into `resource-fixes.json` (`url`, `checked`, `note`), one record for every resource the phase uses. The
site then says "Link का पता जाँचा गया", never that the page was opened, because a search result that shows the
same address, name and author is enough for `checked`. A
link that cannot be confirmed loses its `url` and keeps its search phrase. An entry's `urlConcern` says what
was doubted and which address a web search suggested: confirm that one first.

### B12. Publishing

**One artifact for the life of the course.** Learner data lives in the artifact's own database (B4): a second
artifact starts with an empty one, and deleting the artifact erases the data. So every release after the first
is a new version of the same artifact, and no task ever calls `delete_artifact`. The artifact's `slug` is kept
in `tools/authoring/published.json` (`{ "slug": "…" }`). It is an address, not a secret: the page stays private.

**Before the first publish.** `guide` with `intent: "other"` (the server asks for it once per new artifact; a
learning app with its own files fits none of the account's artifact types, so it stays a plain page), then
`guide` topic `pages`. `publish_files` is the only tool that can carry this site: if the session does not offer
it, or it cannot attach files, stop and tell the owner (`publish_version` takes a single HTML document).

**Files the site did not write.** `publish_files` asks that a file Claude did not write is read whole before it
is published. Here that is `site/vendor/katex/`: 22 files of the `katex` package, 20 of them binary fonts.

1. `cmp` each of the 22 with its original under `tools/node_modules/katex/dist/` (installed by `npm ci` against
   the lockfile's hashes): no difference.
2. Read `katex.min.css` and `katex.min.js` whole.
3. A font cannot be read as text. Draw a specimen of every one (a page that sets letters, digits and symbols in
   each KaTeX family, opened in headless Chromium) and look at the screenshot.

If the publish tool, or its rule, still does not let the fonts through, do not work around it. Leave
`site/vendor/` out of the publish and load the same KaTeX version's stylesheet, script and fonts from
`cdnjs.cloudflare.com` (first check that it serves that version; `md.js` holds the one place that names the
path), answer those requests in the smoke run from `tools/node_modules/katex/dist/` with `page.route`, and tell
the owner which of the two was done.

**First publish.** `node tools/build-index.mjs`, all tests, then `publish_files` with one entry per file under
`site/` (`as`: the path relative to `site/`, so `index.html` is at the root; `path`: the absolute path),
`title: "AI साधना"`, `icon: "book"` and no `slug`. The result gives `slug`, `version` and `url`: write the slug
to `published.json` at once. Then `read_declaration` (slug), which `declare_capabilities` asks for first, and
`declare_capabilities` with the `slug`, the version that `read_declaration` returned as `base_version`, and the
whole declaration `{ db: {}, user: {}, sample: {}, downloads: true, ui: { claims: "all" } }`. Declaring
publishes a new version by itself, with the page's content carried over; `read_declaration` once more confirms
the five capabilities.

`ui: { claims: "all" }` removes the platform's row of Share, Comment and who-is-here, as the platform asks of
an app. The site draws two of the three itself: Share, as a `<claude-share>` tag in Settings (B6.7), and Comment, as
a `<claude-comment>` tag around a button, at the foot of every tab of a module (B6.9). Settings names the chat instead: a comment there would mark no place in a lesson.

**Every later release.** Take the slug from `published.json` (or from `list_artifacts` with
`query: "AI साधना"`); a publish without `slug` creates a second artifact with an empty database, so it is never
made. `get_artifact` (the live version and the `read` value), `read_declaration` and `list_files`; then
`publish_files` with `slug`, that version as `base_version`, the changed files under the same `as` paths, and
`remove` for paths that are no longer under `site/`; no `title` and no `icon`; `shared_live` only when the
`read` value is not `owner`. On a conflict, read again and redo the publish from
the current state: never old content against a new version. A release that needs a new capability declares it
first (the whole declaration), then publishes the code that uses it. After the publish, `read_declaration`
shows the declaration unchanged.

After every publish, run the post-publish list in the plan. The artifact stays private; sharing is the owner's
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
| D05 | `store.js` | `exportAll`, `merge` and `adopt` hand out live objects; a frozen database snapshot would end up inside the store | copy in `adopt`, `exportAll` and `importAll`; `merge` may keep returning the records it was given |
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
| D18 | `course.js` own cards | every own card lives in the one document `own-cards`, which only grows; the database refuses a document over 256 KiB, so from about 70 full-length cards on none of them would reach the account; rating a card that is in no document creates a card without text | one document per month, `own-cards-<yyyy-mm>`; a rating or delete of an unknown card does nothing (B4) |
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
| V29 | `module.js` | an unknown tab name in the address shows another tab while the address keeps the wrong name | `location.replace('#m-<id>-<tab shown>')`: no new history entry, and it fires `hashchange`, which the host's address bar follows (`history.replaceState` fires none) and which the router answers as a same-view render |
| V30 | `index.html` | a script file that fails to load leaves "Course खुल रहा है।" on screen for ever | `js/boot-guard.js`, a classic script loaded before `app.js`, listens for `error` in the capture phase; for a failed script it writes "Site की एक file load नहीं हुई। Page दोबारा खोलकर देखिए।" into `#boot-msg` |
| V31 | `roadmap.js` | the kind label and the hours run together ("नींव3 घं") | the gap comes from CSS: `.mod .kind { margin-right: 8px }` |
| V32 | `core.js` `relDay` | an overdue item reads "अगली बार: 5 दिन पहले" | `dueLabel(key, today = dayKey())`: a future day as `relDay` gives it, today "आज", a past day "N दिन से बाक़ी"; used for cards and rebuilds |
| V33 | `app.css` | up to 600 px wide the module's tab strip wraps into two rows | one row that scrolls sideways; the current tab is scrolled into view |
| V34 | `kit.js` `mountLab` | every import error reads "lab not ready" and the error is dropped: a broken lab file leaves no trace | `console.warn` with the error; for a lab the index marks `ready`: "यह lab खुल नहीं पाया।" with a retry |
| V35 | `core.js` `h` | attributes are applied before children, so `h('select', { value }, options)` leaves the first option selected | `value` is applied after the children |
| V36 | `app.js` error page | says that the course file did not load for every exception a view throws | "यह page खुल नहीं पाया।" with a retry |

D01 to D13, D15 and D16 are pinned by the assertions with the same labels in `tests/course.test.mjs`: on the
code as committed 50 of its 388 assertions fail, and every failing one carries its defect's label. D17, the later
half of D15, `remaining` and V9 are pinned by the five tests of `tests/store.test.mjs`; D18 by a sixth test,
which the fourth patch adds. D14 is a tooling rule without a test.

Four patch files next to this document hold fixes that were run against those tests. They apply to the code as
committed with `git apply`, in this order:

1. `2026-12-23-validated-fixes-site.patch` and `2026-12-23-validated-fixes-tools.patch`: the audit's fixes for
   D01 to D15. With them and a rebuilt index, 385 of the 388 assertions pass (the three left are D16), in eight
   time zones.
2. `2026-12-23-validated-fixes-extra.patch`: D16, D17, the `storage-failed` event, `remaining` and V9. With it
   all 388 assertions and the five tests of `tests/store.test.mjs` pass.
3. `2026-12-23-validated-fixes-own-cards.patch`: D18. It changes a stored shape, so it also changes the tests
   that name the document: one assertion of `tests/course.test.mjs`, one test of `tests/store.test.mjs`, and
   it adds the test `own cards are kept by the month they were made in`. With it the 388 assertions and six
   tests pass, in four time zones.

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
