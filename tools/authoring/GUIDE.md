# AI साधना: module authoring guide

You are writing one module of a Hinglish, top-down AI/ML course. Each module is one JSON file at
`site/data/modules/<id>.json`. The exemplar `site/data/modules/p1m1.json` sets the bar for tone, depth
and structure. Read it fully before writing.

## Who the learner is

- A founder in India starting a digital agency. No coding background. Rusty school maths.
- About 1 hour a day (10 min revision, 45 min new work, 5 min diary). Also learning Sanskrit.
- Goals: build and fully understand their own GPT-like model; use AI for agency and client work; vision
  models; research-level depth later.
- They asked for: top-down (project first, concepts after), strong fundamentals, long-term retention, deep
  understanding, Hinglish-first resources, only reputed resources, no compromise on quality.

## Language and voice (strict)

- Write in **Hinglish the way the learner writes it**: Hindi in Devanagari script, technical terms in English
  in Latin script. Example: `Training के दौरान model के weights बदलते हैं।`
- Do **not** translate standard technical terms into शुद्ध Hindi (write `gradient descent`, not
  `प्रवणता अवरोह`). The `hi` field of a concept carries a short Hindi gloss once.
- Do not write whole sentences in English (except code, UI labels the learner must click, and titles of
  resources). Do not write Hindi in Roman script.
- Address the learner as `आप`. Short sentences. Active voice. Warm but direct. No hype, no emoji, no
  exclamation marks, no "यह बहुत आसान है" (never call something easy), no filler.
- Define every jargon word at first use, in the same sentence, in plain words.
- Indian context where it clarifies: ₹, GST 18%, UPI, किराना दुकान, cricket, chai, agency/client examples.
  Never forced. Use Arabic numerals (0-9). Use `₹` for money. Never write the dollar symbol; write `USD 48`.
- End Hindi sentences with `।`.
- Be honest about uncertainty and about things that change (prices, library versions, free quotas): say
  `(दिसंबर 2026 तक)` and tell the learner where to check. Never invent a statistic, price, version number,
  video number, timestamp or quote. If you are not sure of a detail, describe the thing by topic instead.
- Use gender-neutral phrasing where natural (`आप ... करेंगे`, `रहा/रही हूँ` in learner-voice prompts).

## Pedagogy (strict)

Every module runs the same five stages. This is the course's guided form of top-down learning.

| stage key | name on site | what happens |
|---|---|---|
| `run` | चलाओ | The learner runs a complete, working version of the project with guidance. Not everything is understood yet, and the text says so. |
| `study` | समझो | The working thing is studied as a worked example: predict-then-run, small experiments, the video/reading that explains it. |
| `fill` | भरो | Completion tasks: skeleton code or a half-done derivation with `____` blanks that the learner fills. |
| `rebuild` | खुद बनाओ | Rebuild from a blank notebook/page. AI-free. Time-boxed. Says what may be consulted (official docs only). |
| `lock` | पक्का करो | Module quiz (AI-free), explain-in-own-words (Feynman), cards, diary/error log. |

Rules:

- **Project first.** The first step of `run` must have the learner doing something within 15 minutes. Theory
  comes after the thing works. When a prerequisite truly blocks progress, add a short bottom-up drill inside
  `study` and say why.
- **Video is at most about one-third of module minutes.** A `watch` step is at most 30 minutes and is always
  followed by a step where the learner uses what was watched.
- **Predict before running.** `predict` steps make the learner write down an expectation first.
- Every step is self-contained: what to open, exactly what to do, and a done-check starting with
  `हो गया जब:`.
- Step `minutes` are multiples of 5, between 5 and 50 (one sitting). Split longer work into several steps.
  The sum of all step minutes must be within 10% of `hours * 60`.
- **AI tutor contract** (first ~100 coding hours and all checkpoints): try alone 10-15 minutes first; ask AI
  for hints and explanations, never for the finished solution; type every line yourself; predict before
  running. Mark steps that must be done without AI with `"aiFree": true` (all `rebuild` stage steps, the quiz
  step, checkpoint work).
- Maths is just-in-time: only what this module needs, tied to where it is used, with a hand task. Put it in
  `math`. The four milestone derivations (see briefs) must include a complete worked `answer` whose every
  number you have computed with Python.
- Spiral: reuse the course's datasets (Devanagari characters, Itihasa/Hindi text, Bank Marketing) and refer
  back to earlier modules by id when a concept returns.
- Retention: cards are atomic (one idea each), quiz questions test understanding and transfer, and the
  `rebuild` task is something that can be redone from blank in the scheduled repeats (+2 days, +1 week,
  +1 month, +3 months; the site schedules these).

## Resources (strict)

- Use only resource ids from `tools/authoring/resources.raw.json`. Refer to a resource with the step field
  `"res": "<id>"` plus `"part"` (which part, described by topic or section title), or inline in text as
  `[shown text](res:<id>)`.
- **Never write a URL** in module text. Never cite a resource that is not in the registry. If you believe an
  essential, reputed resource is missing, list it in your final report (do not add it to the module).
- Prefer Hinglish resources (CampusX and others in the registry) as the *explanation layer* where they are
  genuinely good, and the best English resource where it is clearly better (Karpathy, fast.ai, 3Blue1Brown
  with Hindi audio). Say plainly when a resource is in English and how to work with it (short chunks, pause,
  type along, use captions).
- Respect the `caveats_en` of each resource (old versions, paid parts, licence limits) and pass the relevant
  caveat on to the learner in Hinglish.
- You may use WebSearch to confirm a detail (for example which topic a video covers). Do not spend the
  learner's or the owner's paid credits: do not use vidIQ or any other paid/account tool.

## Labs

Interactive labs live in the site. Use only lab ids from `briefs.json` → `labs`. Attach a lab to a step with
`"lab": "<id>"` or to a concept with `"lab": "<id>"`. Tell the learner what to try in the lab and what to
notice.

## Text format (mini-markdown) inside JSON strings

Allowed in longer text fields: paragraphs separated by a blank line (`\n\n`), `**bold**`, `` `inline code` ``,
fenced code blocks (```` ```python ````), lists (`- item` or `1. item`), inline maths `$...$` and display
maths `$$...$$` (KaTeX syntax; remember JSON needs `\\frac`, `\\sigma`), glossary links `[[Term]]` (the term
must be a concept term listed in `briefs.json`, matched case-insensitively; `[[Term|दिखने वाला text]]` is
allowed), and resource links `[text](res:<id>)`.

Not allowed: raw HTML, URLs, images, tables, headings (`#`), the dollar symbol for money.

## JSON schema

```jsonc
{
  "id": "p2m4",                 // must match the file name and briefs.json
  "phase": "p2",
  "title": "…",                 // exactly the title from briefs.json
  "tagline": "…",               // one sentence, under 90 characters
  "hours": 14,                  // exactly the hours from briefs.json
  "kind": "project",            // project | foundation | checkpoint | sprint (from briefs)
  "prereq": ["p2m3"],           // module ids that must come before (usually the previous one)
  "outcomes": ["…"],            // 3-5; each says what the learner can DO without help afterwards
  "why": "…",                   // 2-4 sentences: why this, why now
  "project": {
    "name": "…", "brief": "…", "deliverable": "…",
    "dataset": "…", "compute": "…", "stretch": "…"
  },
  "stages": [                   // exactly these five keys, in this order, each with at least 1 step
    {"key": "run", "steps": [
      {"id": "s1", "type": "setup", "title": "…", "minutes": 15, "detail": "…",
       "res": "resource-id", "part": "…", "tip": "…", "lab": "lab-id", "aiFree": false}
    ]},
    {"key": "study", "steps": []},
    {"key": "fill", "steps": []},
    {"key": "rebuild", "steps": []},
    {"key": "lock", "steps": []}
  ],
  "concepts": [                 // 5-10; cover the concept terms listed for this module in briefs.json
    {"id": "c1", "term": "Epoch", "hi": "दौर", "oneLine": "…",    // term: exactly as in briefs
     "explain": "…",            // 90-220 words, mini-markdown
     "analogy": "…",            // a concrete, preferably Indian, analogy (1-3 sentences)
     "misconception": "…",      // a common wrong belief and the correction
     "lab": "lab-id",           // optional
     "deep": [{"res": "resource-id", "part": "…"}]}   // optional, 0-3
  ],
  "math": [                     // 0-4; empty array if the module needs no maths
    {"id": "m1", "topic": "…", "need": "…", "explain": "…",
     "res": "resource-id", "part": "…", "handTask": "…", "answer": "…"}
  ],
  "quiz": [                     // 8-12 questions; "concept" as in cards
    {"id": "q1", "concept": "c1", "type": "mcq", "q": "…", "options": ["…", "…", "…", "…"], "answer": 1, "why": "…"},
    {"id": "q2", "type": "predict", "q": "…", "code": "print(2 ** 3)", "answer": "8", "why": "…"},
    {"id": "q3", "type": "numeric", "q": "…", "answer": 80, "tolerance": 0, "unit": "तस्वीरें", "why": "…"},
    {"id": "q4", "type": "explain", "q": "…", "rubric": ["…", "…", "…"], "model": "…"}
  ],
  "cards": [ {"id": "k1", "front": "…", "back": "…", "concept": "c1"} ],   // 8-14
  "rebuild": {"task": "…", "criteria": ["…"], "minutes": 45},
  "checkpoint": {"title": "…", "tasks": ["…"], "pass": "…"},
  "tutorPrompts": ["…"],        // 3-5 ready-to-use prompts that keep the AI in tutor role
  "pitfalls": [ {"trap": "…", "fix": "…"} ],   // 3-6
  "refresh": "…"                // optional: what in this module ages fast and where to check
}
```

Field rules:

- Step `type`: `setup` | `do` | `watch` | `read` | `practice` | `predict` | `build` | `explain` | `quiz` |
  `review`. Step ids are `s1`, `s2`, … unique in the module. Ids are permanent: a learner's ticks, card states and
  drafts are stored under them. Once a module is published never renumber or reuse the id of a step, card,
  question or concept; a new one gets the next unused number, wherever it is placed.
- The `lock` stage contains exactly one step of type `quiz` (the learner takes this module's quiz on the
  site) and at least one `explain` step.
- Quiz: at least 3 `mcq` (exactly 4 options; `answer` is the 0-based index; distractors are real
  misconceptions; `why` says why the right one is right and why the tempting wrong one is wrong); at least 2
  `explain` (3-5 rubric points and a model answer); `predict` or `numeric` questions wherever the module has
  code or numbers (at least 2 in such modules).
  - `concept`: the id of the one concept in this module to read again after a wrong answer. The result page links
    to it. Leave it out only when no concept of the module fits; the site then looks for concept terms in the
    question and, if it finds none, links to the whole concepts tab.
  - `predict`: `code` must be pure Python 3 standard library or NumPy only, under 15 lines, deterministic.
    `answer` is the exact printed output. **Run it.**
  - `numeric`: `answer` is a number; `tolerance` is the absolute tolerance; compute it with Python.
- Cards: one idea per card; front is a question; back is short; include at least 2 "why" cards and 2
  application cards; no yes/no questions; no lists longer than 3 items.
- `checkpoint.tasks` are done without AI. For `kind: "checkpoint"` modules the checkpoint is the main event
  and must be demanding and specific (time box, what is allowed, what to hand in).

## Checks you must run before you finish

From the repository root:

```
node tools/validate.mjs site/data/modules/<id>.json
python3 tools/check_quiz_code.py site/data/modules/<id>.json
```

Both must pass with no errors. Fix every error and re-run. Warnings should be read and fixed where they
point at a real problem.

## Practical notes

- Find resources in `tools/authoring/resources.index.txt` (one line each). Print full entries, including
  `use_en` and `caveats_en`, with `python3 tools/authoring/res.py <id> [<id> ...]`.
- A concept `term` must be the term from `briefs.json`. You may drop a trailing parenthetical qualifier such
  as `(पहली झलक)` or `(विस्तार से)`: `Gradient descent (पहली झलक)` may be written as `Gradient descent`.
- `[[Term]]` links may point at any concept term of any module in `briefs.json` (with or without its
  parenthetical qualifier).
- Size follows hours. One step is one sitting of at most 45-50 minutes, so a module has roughly one step per
  40-45 minutes of its hours: a 6-hour module has about 14 steps (like the exemplar), a 14-hour module about
  20, a 30-hour module about 40. In a long project every sitting gets its own step with a concrete sub-goal
  and its own done-check ("हो गया जब:"); never write "keep working on the project" steps. Concepts, quiz and
  cards stay within the counts in the schema however long the module is.
- The easiest way to produce valid JSON with code blocks and maths is a small Python script that builds a
  dict and calls `json.dump(obj, f, ensure_ascii=False, indent=1)`. Keep such scripts out of the repository
  (use the scratchpad directory).
- Do not commit, do not edit files other than the module files you were assigned.

## Things the site already has (use these exact names in text)

- `आज` page: plans each day's session (10 min Revision, about 45 min of the next step, 5 min डायरी).
- `Revision`: spaced-repetition cards, scheduled rebuilds (+2 days, +1 week, +1 month, +3 months) and the
  delayed repeat of each module quiz one week later. You never need to tell the learner to schedule these.
- `डायरी`: daily notes, the `error log` (mistake, cause, fix), weekly review.
- `Labs`: the interactive labs. `शब्दकोश`: glossary. `Resources`: the library with links.
- `गुरु से पूछो`: the built-in AI tutor on each module page; it gives hints, not solutions.
- Module ids written as plain text (`p3m7`) become links automatically. Write sprints as `sprint s2`.

## Known facts about the course datasets (do not contradict; tell learners to verify what they see)

- Devanagari Handwritten Character Dataset (`devanagari-dataset`): 92,000 grayscale images, 32x32 pixels,
  46 classes (36 consonant characters and 10 digits), 2,000 images per class; the standard split is 78,200
  train and 13,800 test. Kaggle hosts copies as image folders; folder names differ between copies, so the
  learner should list the folders (`ls`) instead of trusting a name in our text.
- Bank Marketing (`bank-marketing`): the 45,211-row file is `bank-full.csv`, separated by `;`, with 16 input
  columns and the target `y` (`yes`/`no`; about 11.7% are `yes`). Columns: age, job, marital, education,
  default, balance, housing, loan, contact, day, month, duration, campaign, pdays, previous, poutcome, y.
  (Loaded through the `ucimlrepo` package, the `day` column is called `day_of_week`.) `duration` is only known
  after the call ends, so using it to predict the outcome is leakage. Always have the learner print
  `df.columns` and `df.shape` first.
- Itihasa (`itihasa`): about 93,000 Sanskrit shlokas from the Ramayana and the Mahabharata with English
  translations. Do not state split sizes or file names from memory; have the learner inspect the dataset.
- Text from sanskritdocuments.org must not be used as training data (the site forbids AI ingestion). Do not
  suggest it as a data source.

## Tools on this machine for checking your work

- Python 3.13 with NumPy, pandas 3, scikit-learn and (from the Phase 3 batches on) PyTorch on CPU. Run every
  number, every code block you can, and every `predict` snippet. fastai, transformers and GPUs are not
  available here; keep such code canonical and short, and say in your report what you could not run.
- No dataset downloads are possible here except what scikit-learn bundles (`load_digits`, `load_iris`,
  `load_breast_cancer`, `load_wine`, `load_diabetes`). Use those or tiny made-up arrays to test code.
- pandas here is version 3: old idioms such as chained assignment and `inplace=True` on a column no longer
  work the way old tutorials show. Write code that runs on pandas 3 and tell the learner when a linked
  tutorial shows an older idiom.
