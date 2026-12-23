export const meta = {
  name: 'write-course-modules',
  description: 'Write course module JSON files in small batches, then adversarially review and fix each batch',
  phases: [
    { title: 'Write', detail: 'one writer per batch of 1-3 modules' },
    { title: 'Review', detail: 'one adversarial reviewer and editor per batch' },
  ],
}

const ROOT = '/home/user/Top-down-AI-ML'
const SCRATCH = '/tmp/ai-sadhana-scratch/authoring'

const W_SCHEMA = {
  type: 'object',
  properties: {
    modules: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          written: { type: 'boolean' },
          validatorPassed: { type: 'boolean' },
          quizCodePassed: { type: 'boolean' },
          stepCount: { type: 'integer' },
          notes: { type: 'string', description: 'What you decided and why, in 2-5 sentences' },
          couldNotVerify: { type: 'array', items: { type: 'string' }, description: 'Claims, code or details you could not run or confirm' },
          missingResources: { type: 'array', items: { type: 'string' }, description: 'Reputed resources you wanted but the registry lacks' },
        },
        required: ['id', 'written', 'validatorPassed', 'notes'],
      },
    },
  },
  required: ['modules'],
}

const R_SCHEMA = {
  type: 'object',
  properties: {
    modules: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          validatorPassed: { type: 'boolean' },
          quizCodePassed: { type: 'boolean' },
          fixes: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                where: { type: 'string' },
                problem: { type: 'string' },
                severity: { type: 'string', enum: ['high', 'medium', 'low'] },
              },
              required: ['where', 'problem', 'severity'],
            },
          },
          unresolved: { type: 'array', items: { type: 'string' }, description: 'Problems you found but could not fix, or facts still unconfirmed' },
          quality: { type: 'integer', description: 'Honest 1-10 score of the module AFTER your fixes, against the exemplar as 9' },
        },
        required: ['id', 'validatorPassed', 'fixes', 'unresolved', 'quality'],
      },
    },
  },
  required: ['modules'],
}

const COMMON_RULES = `
Hard rules:
- Work from the repository root ${ROOT}.
- Create or edit only these module files: site/data/modules/<id>.json for your module ids. Keep any helper scripts in ${SCRATCH}/ (create it). Do not edit any other file in the repository. Do not use git. Do not commit or push.
- Do not use any paid or account-linked tool or connector (vidIQ, Canva, Figma, Gmail, Google Drive/Calendar/Sheets, Hugging Face, Ahrefs, Tripadvisor and similar). WebSearch is allowed (load it with ToolSearch query "select:WebSearch"; it needs a mode, use "standard").
- Never invent a statistic, price, version number, video number, timestamp, quote or dataset detail. If you cannot confirm something, describe it by topic or say it must be checked, and list it in your report.
- PyTorch (CPU), NumPy, pandas 3 and scikit-learn are installed for checking code. fastai, transformers and GPUs are not. If "import torch" fails, wait a minute and retry once (it may still be installing); if it still fails, say so in your report.`

function writePrompt(ids) {
  return `You are a senior machine-learning educator and a native Hindi writer. You are writing modules of "AI साधना", a top-down, Hinglish AI/ML course website made for one specific learner. The bar is the best course material this learner could get anywhere: technically exact, concrete, honest, and written in natural Hinglish. Nothing generic, nothing padded.

YOUR MODULES, in this order, one JSON file each: ${ids.map((i) => `site/data/modules/${i}.json`).join(', ')}

Before you write anything:
1. Read tools/authoring/GUIDE.md completely. Every rule in it is binding.
2. Read site/data/modules/p1m1.json completely. It is the exemplar. Match its tone, depth, concreteness and structure.
3. For each of your modules run: python3 tools/authoring/brief.py <id>
   It prints the brief (exact title, hours, kind, project, the concept terms you must cover, resources, labs, maths, writer notes), the phase, the exact prereq value to use, everything ALREADY TAUGHT before this module, and what COMES AFTER it.
4. Look up each resource you plan to use: python3 tools/authoring/res.py <id> [<id> ...]. Scan tools/authoring/resources.index.txt for better fits than the brief suggests. For anything that changes with time (prices, free quotas, versions, licences, availability) grep tools/authoring/research-notes.md, and use WebSearch when a detail matters and you are not sure.

How to write each module:
- First walk the learner's real path through the module in your head: what they open, what they type, what they see, where a beginner gets stuck, what they should predict before running. Then write the steps from that walk. Each step is one sitting with a concrete sub-goal and a done-check.
- Project first: the learner is doing something real within the first 15 minutes; explanation follows the working thing. The five stages (run, study, fill, rebuild, lock) are described in the guide.
- The learner had zero coding background at the start of the course. brief.py tells you how many hours they have done before this module and exactly which concepts they have met. Do not assume anything that was not taught. Do not teach in depth what comes later; point forward by module id instead.
- Concepts: explain the idea from what the learner just did or saw in this module's project, define every jargon word in plain words, and give an analogy that truly maps onto the idea (prefer Indian everyday life: किराना दुकान, cricket, chai, UPI, trains, agency and client work). The misconception must be one that beginners really hold.
- All code you show must be correct and runnable in the environment the step names. Run everything that can run here. Fill-in tasks use ____ blanks and must not give the answers away in the same step.
- Maths is just-in-time. Every number in a hand task and its worked answer must be computed with Python by you.
- Quiz questions test understanding and transfer to a new situation, not recall of our wording. Distractors are real misconceptions. Vary which option index is correct across questions. Compute every numeric answer with Python. Explain questions need a rubric and a model answer a tutor could mark against.
- Cards are atomic and answerable in a few seconds.
- Use only resource ids from the registry and only lab ids from the brief. Describe which part of a resource to use by topic or section name, never by invented numbers or timestamps. Pass on each resource's caveats where they affect the learner. Say plainly when a resource is in English and how to work through it.
- Build the JSON with a small Python script (a dict dumped with json.dump(obj, f, ensure_ascii=False, indent=1)); this avoids escaping mistakes in code blocks and LaTeX.

Checks that must pass for every module (fix and re-run until both pass with 0 errors; read the warnings and fix the real ones):
  node tools/validate.mjs site/data/modules/<id>.json
  python3 tools/check_quiz_code.py site/data/modules/<id>.json
Then re-read each finished file once as a strict editor and a strict ML expert: fix any sentence that is vague, any claim that is not exactly true, any step a beginner could not follow, any English sentence or Roman-script Hindi, and any place where the time budget is unrealistic.
${COMMON_RULES}

Report for each module: whether it was written, whether both checks pass, the number of steps, the main decisions you made, anything you could not verify, and any reputed resource you missed in the registry.`
}

function reviewPrompt(ids, w) {
  return `You are the adversarial reviewer and final editor for modules of "AI साधना", a top-down, Hinglish AI/ML course website made for one specific learner (a founder in India, no coding background, about 1 hour a day, who demanded the best possible quality). You are two people at once: a senior ML researcher and teacher who will not let a wrong, vague or sloppy statement reach a beginner, and a native Hindi editor.

Another writer has just produced these files: ${ids.map((i) => `site/data/modules/${i}.json`).join(', ')}
The writer's own report (treat it as a claim, not as truth): ${JSON.stringify(w)}

Assume the files contain errors. Your job is to find them and FIX them in the files. A module that merely passes the validator is not good enough.

Before you review:
1. Read tools/authoring/GUIDE.md completely (the binding rules) and site/data/modules/p1m1.json (the exemplar that sets the bar).
2. For each module run: python3 tools/authoring/brief.py <id>   (brief, exact title/hours/prereq, what was already taught, what comes later)
3. Use python3 tools/authoring/res.py <id> ... to read the registry entry of every resource the module cites.

Review every field of every module. Check at least all of this:
A. Truth. Every technical claim in concept explanations, analogies, misconceptions, maths, quiz answers and their "why", cards, pitfalls and step text. Recompute every number with Python. Run every code block that can run here (fix what fails; for fastai/GPU code check it line by line against what you know of the library). For every mcq confirm that exactly one option is defensible and the answer index points at it; rewrite ambiguous questions. Confirm each predict answer by running check_quiz_code.py. Check that analogies do not teach something false.
B. Top-down pedagogy and feasibility. The first step gets the learner doing something real within 15 minutes. Every step is one sitting, self-contained, with a done-check; a beginner at this point of the course (see "ALREADY TAUGHT") can actually follow it. Nothing assumes knowledge not yet taught; nothing teaches in depth what a later module owns. Fill-in tasks do not leak their answers. The rebuild task is doable in its time box from a blank notebook. Time budgets are honest. Video stays at or under about one-third and is always followed by doing. The concept terms required by the brief are all covered with exactly those terms.
C. Resources. Each cited resource is the right one for that step and is in the registry; the part is described by topic, with no invented video numbers, timestamps or section titles; caveats that affect the learner are passed on; anything time-sensitive is dated and tells the learner where to check. Prefer the Hinglish explanation layer where the registry has a genuinely good one, and the best English source where it is clearly better.
D. Language. Natural Hinglish as the guide defines it: Hindi in Devanagari, technical terms in English in Latin script. Fix Roman-script Hindi, whole English sentences, stiff over-Sanskritised Hindi, translated technical terms, hype, filler, emoji and exclamation marks. "आप" throughout. Every jargon word is defined in plain words where it first appears.
E. Mechanics. Both checks must pass with 0 errors after your edits:
  node tools/validate.mjs site/data/modules/<id>.json
  python3 tools/check_quiz_code.py site/data/modules/<id>.json

Fix directly in the files (load the JSON in a Python script, change it, dump with json.dump(obj, f, ensure_ascii=False, indent=1)). If a part is fundamentally weak (thin or generic steps, a concept explanation that does not explain, a quiz that tests recall of wording) rewrite that part fully. You have the authority and the time.
${COMMON_RULES}

Report for each module: whether both checks pass now, every fix you made (where, what was wrong, severity), what remains unresolved or unconfirmed, and an honest 1-10 quality score after your fixes with the exemplar as 9.`
}

const batches = (args && args.batches) || []
log(`${batches.length} batches: ${batches.map((b) => b.join('+')).join(' | ')}`)

const results = await pipeline(
  batches,
  (ids) => agent(writePrompt(ids), { label: `write:${ids.join('+')}`, phase: 'Write', schema: W_SCHEMA }),
  (w, ids) => {
    if (!w) return { ids, write: null, review: null }
    return agent(reviewPrompt(ids, w), { label: `review:${ids.join('+')}`, phase: 'Review', schema: R_SCHEMA }).then(
      (r) => ({ ids, write: w, review: r }),
      (e) => ({ ids, write: w, review: null, error: String(e && e.message) }),
    )
  },
)
return results.map((r, i) => r || { ids: batches[i], write: null, review: null })
