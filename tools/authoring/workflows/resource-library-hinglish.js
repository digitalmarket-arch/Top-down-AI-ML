export const meta = {
  name: 'resource-library-hinglish',
  description: 'Convert the raw English resource registry into the site library entries in Hinglish, then check each part',
  phases: [
    { title: 'Convert', detail: 'one librarian per slice of the registry' },
    { title: 'Check', detail: 'one checker per slice: no new facts, language, links' },
  ],
}

const ROOT = '/home/user/Top-down-AI-ML'
const SCHEMA = {
  type: 'object',
  properties: {
    file: { type: 'string' },
    entries: { type: 'integer' },
    validatorPassed: { type: 'boolean' },
    urlConcerns: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, concern: { type: 'string' }, suggestedUrl: { type: 'string' } }, required: ['id', 'concern'] } },
    notes: { type: 'string' },
  },
  required: ['file', 'entries', 'validatorPassed', 'urlConcerns', 'notes'],
}

const FORMAT = `Each entry of the output array has exactly these fields:
{
  "id": "<copied unchanged>",
  "title": "<copied unchanged>",
  "by": "<copied unchanged>",
  "url": "<copied unchanged, unless you are certain of the official URL; then also set urlConcern>",
  "search": "<a short search phrase, in the resource's own language, that finds this exact resource on YouTube or the web if the link ever breaks, e.g. 'CampusX 100 Days of Machine Learning playlist'>",
  "kind": "video | playlist | course | book | article | paper | docs | tool | dataset | interactive | code | community | programme",
  "lang": "hinglish | hindi | english | hindi-dub | multi",
  "cost": "free | freemium | paid",
  "costNote": "<short Hinglish note on cost if there is anything to say beyond free; prices in rupees where the raw entry has them, otherwise 'USD 49' style; mark unconfirmed prices as unconfirmed; always end a price with '(दिसंबर 2026 तक)'. Empty string when simply free.>",
  "hours": <number of hours as a number when the raw entry states one clearly, otherwise null>,
  "tier": "<copied unchanged: S, A or B>",
  "level": "beginner | intermediate | advanced",
  "what": "<1-2 Hinglish sentences: what this resource is and covers>",
  "use": "<1-2 Hinglish sentences: how the learner should use it in this course>",
  "caveat": "<Hinglish: what to watch out for (old version, paid parts, licence limits, unconfirmed details). Empty string if the raw entry has no caveat.>",
  "urlConcern": "<only when the url looks wrong: an aggregator link, 'unconfirmed', a channel page standing in for a playlist, http instead of https. Say what is wrong in English.>"
}
Mapping rules: kind "video course" becomes "course"; "single video" becomes "video"; "project" becomes "code"; "reference" becomes "docs". lang: "hindi-dub" means an English original with an official Hindi audio track; "multi" for anything else that is not one language. level: "absolute beginner" becomes "beginner"; if the raw level is empty, judge from the description.`

const RULES = `Language: Hinglish exactly as tools/authoring/GUIDE.md defines it (read its "Language and voice" section): Hindi in Devanagari, technical terms and proper names in English in Latin script, Arabic numerals, sentences end with "।", no hype, no emoji, no exclamation marks, never the dollar symbol. Each of what/use/caveat is one line (no line breaks), at most about 350 characters.

The most important rule: NO NEW FACTS. Use only what the raw entry says (covers_en, use_en, caveats_en, cost_en, hours_en, lang_en, level, last_updated, reputation_en). Do not add numbers, dates, prices, version numbers, names or claims that are not in the raw entry. Where the raw entry says something is unconfirmed, keep that in the caveat. The learner is a beginner with about 1 hour a day who is building their own models top-down; "use" should tell them concretely how to use the resource (which part, when, how), as the raw entry describes.

Hard rules: work from ${ROOT}. Write only your own output file. Do not edit any other file. Do not use git. Do not use any paid or account-linked tool or connector. Do not use web search to add facts; you may use WebSearch (ToolSearch "select:WebSearch", mode "standard") only to settle a URL concern.`

function convertPrompt(part, from, to) {
  return `You are the librarian of "AI साधना", a Hinglish AI/ML course website. Convert a slice of the raw English resource registry into the library entries the site shows.

Input: tools/authoring/resources.raw.json is a JSON array. Your slice is the entries with index ${from} to ${to} inclusive (0-based), in the same order. Print them with:
  python3 -c "import json;r=json.load(open('tools/authoring/resources.raw.json'));print(json.dumps(r[${from}:${to + 1}],ensure_ascii=False,indent=1))"

Output: tools/authoring/resources.hi/part${part}.json, a JSON array with one entry per raw entry, same order. Build it with a Python script (json.dump(obj, f, ensure_ascii=False, indent=1)); keep the script outside the repository, in /tmp/ai-sadhana-scratch/authoring/.

${FORMAT}

${RULES}

Check until it passes with 0 errors: node tools/validate-resources.mjs tools/authoring/resources.hi/part${part}.json

Report the file, the number of entries, whether the validator passes, and every URL concern you found (with a suggested official URL only if you are certain of it).`
}

function checkPrompt(part, from, to, w) {
  return `You are the checking editor for the resource library of "AI साधना", a Hinglish AI/ML course website. A librarian converted raw English registry entries (index ${from} to ${to} of tools/authoring/resources.raw.json) into Hinglish entries in tools/authoring/resources.hi/part${part}.json. Their report: ${JSON.stringify(w)}

Assume there are mistakes. Compare every entry with its raw entry, field by field, and FIX the file:
1. No new facts: delete or correct anything (number, date, price, version, name, claim) that the raw entry does not support. Nothing important from caveats_en may be lost: old versions, paid parts, licence limits and unconfirmed details must still be in "caveat".
2. Field mapping is right (kind, lang, cost, level, hours, tier, title, by, url unchanged unless urlConcern is set).
3. Hinglish quality: natural, short, concrete, Devanagari for Hindi and Latin for technical terms and names; no Roman-script Hindi, no whole English sentences, no hype, no emoji, no exclamation marks, no dollar symbol; sentences end with "।".
4. "use" tells a beginner concretely how to use the resource in a top-down course, as the raw entry describes.
5. Every URL: flag aggregator links, "unconfirmed", http links, and channel pages standing in for a specific playlist, in urlConcern.

${FORMAT}

${RULES}

Run until it passes with 0 errors: node tools/validate-resources.mjs tools/authoring/resources.hi/part${part}.json

Report the file, the number of entries, whether the validator passes, every URL concern (yours and the librarian's, deduplicated), and what you fixed.`
}

const slices = (args && args.slices) || []
const out = await pipeline(
  slices,
  (s) => agent(convertPrompt(s.part, s.from, s.to), { label: `convert:part${s.part}`, phase: 'Convert', schema: SCHEMA }),
  (w, s) => {
    if (!w) return { slice: s, convert: null, check: null }
    return agent(checkPrompt(s.part, s.from, s.to, w), { label: `check:part${s.part}`, phase: 'Check', schema: SCHEMA }).then(
      (c) => ({ slice: s, convert: w, check: c }),
      (e) => ({ slice: s, convert: w, check: null, error: String(e && e.message) }),
    )
  },
)
return out.map((r, i) => r || { slice: slices[i], convert: null, check: null })
