#!/usr/bin/env node
// Validates module JSON files against the authoring guide, and article pages (site/data/pages) against spec B3.
// Usage: node tools/validate.mjs [file ...]   (no args: every module and every page; a file in a folder named
// `pages` is checked as a page)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const briefs = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/authoring/briefs.json'), 'utf8'));
const registry = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/authoring/resources.raw.json'), 'utf8'));
const RES = new Set(registry.map((r) => r.id));
const LABS = new Set(briefs.labs.map((l) => l.id));
const BRIEF = new Map(briefs.modules.map((m) => [m.id, m]));
const norm = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const base = (s) => norm(s.replace(/\s*\([^)]*\)\s*$/, ''));
const TERMS = new Set(briefs.modules.flatMap((m) => m.concepts.flatMap((t) => [norm(t), base(t)])));

let katex = null;
try {
  katex = (await import(path.join(ROOT, 'tools/node_modules/katex/dist/katex.mjs'))).default;
} catch {
  /* KaTeX is optional for validation */
}

const STAGES = ['run', 'study', 'fill', 'rebuild', 'lock'];
const OPTION_PLACE = /(?:option|विकल्प)\s*(?:[1-4]|[A-Da-d]|[कखगघ])(?![\p{L}\p{M}\p{N}])|(?:पहला|पहले|दूसरा|दूसरे|तीसरा|तीसरे|चौथा|चौथे|आख़िरी|ऊपर वाला|नीचे वाला)\s+(?:option|विकल्प)|(?:ऊपर|नीचे) के सभी/iu;
const STEP_TYPES = new Set(['setup', 'do', 'watch', 'read', 'practice', 'predict', 'build', 'explain', 'quiz', 'review']);
const KINDS = new Set(['project', 'foundation', 'checkpoint', 'sprint']);
// Where an article may link inside the site: [Settings](#prefs).
const ROUTES = new Set(['#home', '#today', '#roadmap', '#review', '#labs', '#resources', '#glossary', '#method', '#tools', '#journal', '#prefs', '#search']);
// In a page's title, lede, headings, captions and table heads the view prints the text as it stands.
const MARKUP = /\*\*|\[\[|\]\(|`/;
// The label of a link to a page of the site. pages.js finds the link in the text that md.js has drawn, so whatever
// md.js turns into an element of its own (a module id too) takes the link apart.
const PAGE_LINK = /\[((?:\[\[[^\]]*\]\]|[^[\]])*)\]\((#[a-z]+)\)/g;
const DRAWN = /\*\*|\[\[|`|\$|\b(?:p[0-7]m\d{1,2}|sprint s[1-3])\b/;
const DEV = /[\u0900-\u097F]/g;
const LAT = /[A-Za-z]/g;

function validate(file) {
  const errors = [];
  const warns = [];
  const E = (m) => errors.push(m);
  const W = (m) => warns.push(m);
  let m;
  const raw = fs.readFileSync(file, 'utf8');
  try {
    m = JSON.parse(raw);
  } catch (e) {
    return { errors: [`JSON does not parse: ${e.message}`], warns };
  }
  const id = path.basename(file, '.json');
  const brief = BRIEF.get(id);
  if (!brief) E(`no brief for module id "${id}"`);
  if (m.id !== id) E(`id "${m.id}" does not match file name "${id}"`);
  if (brief) {
    if (m.phase !== brief.phase) E(`phase must be "${brief.phase}"`);
    if (m.title !== brief.title) E(`title must be exactly the brief title: "${brief.title}"`);
    if (m.hours !== brief.hours) E(`hours must be ${brief.hours}`);
    if (m.kind !== brief.kind) E(`kind must be "${brief.kind}"`);
  }
  if (!KINDS.has(m.kind)) E(`kind "${m.kind}" is not valid`);
  const str = (v, name, min = 1, max = 100000) => {
    if (typeof v !== 'string' || v.trim().length < min) { E(`${name}: missing or too short`); return false; }
    if (v.length > max) W(`${name}: longer than ${max} characters (${v.length})`);
    return true;
  };
  str(m.tagline, 'tagline', 8, 110);
  str(m.why, 'why', 60);
  if (!Array.isArray(m.prereq)) E('prereq must be an array');
  else for (const p of m.prereq) if (!BRIEF.has(p)) E(`prereq "${p}" is not a module id`);
  if (!Array.isArray(m.outcomes) || m.outcomes.length < 3 || m.outcomes.length > 5) E('outcomes: need 3-5');
  const pr = m.project || {};
  for (const k of ['name', 'brief', 'deliverable', 'dataset', 'compute', 'stretch']) str(pr[k], `project.${k}`, 3);

  // ---- text checks -------------------------------------------------------
  const texts = [];
  const T = (v, name, opts = {}) => { if (typeof v === 'string') texts.push({ v, name, ...opts }); };

  // ---- stages / steps ----------------------------------------------------
  const stepIds = new Set();
  let total = 0;
  let watch = 0;
  if (!Array.isArray(m.stages) || m.stages.length !== 5) E('stages: need exactly 5');
  else {
    m.stages.forEach((st, i) => {
      if (st.key !== STAGES[i]) E(`stages[${i}].key must be "${STAGES[i]}"`);
      if (!Array.isArray(st.steps) || st.steps.length < 1) { E(`stage ${STAGES[i]}: needs at least 1 step`); return; }
      st.steps.forEach((s, j) => {
        const n = `${st.key}.steps[${j}]`;
        if (!/^s\d+$/.test(s.id || '')) E(`${n}: id must look like s1, s2`);
        if (stepIds.has(s.id)) E(`${n}: duplicate step id ${s.id}`);
        stepIds.add(s.id);
        if (!STEP_TYPES.has(s.type)) E(`${n}: type "${s.type}" is not valid`);
        str(s.title, `${n}.title`, 3, 90);
        if (str(s.detail, `${n}.detail`, 40)) {
          T(s.detail, `${n}.detail`, { hinglish: true });
          if (!/हो गया जब/.test(s.detail)) W(`${n}: detail has no done-check ("हो गया जब:")`);
        }
        T(s.tip, `${n}.tip`);
        T(s.part, `${n}.part`);
        if (!Number.isInteger(s.minutes) || s.minutes % 5 !== 0 || s.minutes < 5 || s.minutes > 50) E(`${n}: minutes must be a multiple of 5 between 5 and 50 (got ${s.minutes})`);
        else { total += s.minutes; if (s.type === 'watch') { watch += s.minutes; if (s.minutes > 30) E(`${n}: a watch step is at most 30 minutes`); } }
        if (s.res !== undefined && !RES.has(s.res)) E(`${n}: resource id "${s.res}" is not in the registry`);
        if (s.res && !s.part) W(`${n}: has res but no part`);
        if ((s.type === 'watch' || s.type === 'read') && !s.res) E(`${n}: watch/read step needs a res`);
        if (s.lab !== undefined && !LABS.has(s.lab)) E(`${n}: lab id "${s.lab}" does not exist`);
        if (st.key === 'rebuild' && s.aiFree !== true) E(`${n}: rebuild steps must have aiFree: true`);
        if (s.type === 'quiz' && s.aiFree !== true) E(`${n}: quiz step must have aiFree: true`);
      });
    });
    const lock = m.stages[4]?.steps || [];
    if (lock.filter((s) => s.type === 'quiz').length !== 1) E('lock stage: needs exactly one quiz step');
    if (!lock.some((s) => s.type === 'explain')) E('lock stage: needs at least one explain step');
    const target = (m.hours || 0) * 60;
    if (Math.abs(total - target) > target * 0.1) E(`step minutes sum to ${total}; must be within 10% of ${target}`);
    if (watch > total * 0.36) E(`watch steps are ${watch} of ${total} minutes; video must stay at or under about one-third`);
  }

  // ---- concepts ----------------------------------------------------------
  const conceptIds = new Set();
  if (!Array.isArray(m.concepts) || m.concepts.length < 5 || m.concepts.length > 11) E(`concepts: need 5-10 (got ${m.concepts?.length})`);
  else {
    const have = new Set();
    m.concepts.forEach((c, i) => {
      const n = `concepts[${i}]`;
      if (!/^c\d+$/.test(c.id || '')) E(`${n}: id must look like c1`);
      if (conceptIds.has(c.id)) E(`${n}: duplicate id`);
      conceptIds.add(c.id);
      str(c.term, `${n}.term`, 2, 60);
      have.add(norm(c.term || '')); have.add(base(c.term || ''));
      str(c.hi, `${n}.hi`, 1, 60);
      str(c.oneLine, `${n}.oneLine`, 15, 200);
      if (str(c.explain, `${n}.explain`, 300)) {
        T(c.explain, `${n}.explain`, { hinglish: true });
        const words = c.explain.split(/\s+/).length;
        if (words < 80) W(`${n}.explain: only ${words} words`);
        if (words > 260) W(`${n}.explain: ${words} words (aim for 90-220)`);
      }
      str(c.analogy, `${n}.analogy`, 20); T(c.analogy, `${n}.analogy`, { hinglish: true });
      str(c.misconception, `${n}.misconception`, 20); T(c.misconception, `${n}.misconception`, { hinglish: true });
      T(c.oneLine, `${n}.oneLine`);
      if (c.lab !== undefined && !LABS.has(c.lab)) E(`${n}: lab id "${c.lab}" does not exist`);
      for (const d of c.deep || []) { if (!RES.has(d.res)) E(`${n}.deep: resource id "${d.res}" is not in the registry`); T(d.part, `${n}.deep.part`); }
    });
    if (brief) {
      const missing = brief.concepts.filter((t) => !have.has(norm(t)) && !have.has(base(t)));
      if (missing.length > Math.max(0, brief.concepts.length - 10)) E(`concepts: brief terms not covered (term must match exactly): ${missing.join(' | ')}`);
    }
  }

  // ---- math --------------------------------------------------------------
  if (!Array.isArray(m.math)) E('math must be an array (may be empty)');
  else {
    if (m.math.length > 5) W('math: more than 5 items');
    m.math.forEach((x, i) => {
      const n = `math[${i}]`;
      for (const k of ['topic', 'need', 'explain', 'handTask', 'answer']) { str(x[k], `${n}.${k}`, 5); T(x[k], `${n}.${k}`); }
      if (x.res !== undefined && !RES.has(x.res)) E(`${n}: resource id "${x.res}" is not in the registry`);
    });
    if (brief && brief.math.length && m.math.length === 0) E('math: the brief lists maths for this module but math is empty');
  }

  // ---- quiz --------------------------------------------------------------
  const counts = { mcq: 0, predict: 0, numeric: 0, explain: 0 };
  const qIds = new Set();
  if (!Array.isArray(m.quiz) || m.quiz.length < 8 || m.quiz.length > 12) E(`quiz: need 8-12 questions (got ${m.quiz?.length})`);
  else m.quiz.forEach((q, i) => {
    const n = `quiz[${i}]`;
    if (!/^q\d+$/.test(q.id || '')) E(`${n}: id must look like q1`);
    if (qIds.has(q.id)) E(`${n}: duplicate id`);
    qIds.add(q.id);
    if (!(q.type in counts)) { E(`${n}: type "${q.type}" is not valid`); return; }
    counts[q.type]++;
    str(q.q, `${n}.q`, 10); T(q.q, `${n}.q`);
    if (q.concept === undefined) E(`${n}: names no concept; the result page needs the id of the one to read again after a wrong answer`);
    else if (!conceptIds.has(q.concept)) E(`${n}: concept "${q.concept}" is not a concept id in this module`);
    // The site mixes the options from the second attempt on, so a text that points at one by its place or letter goes wrong.
    if (q.type === 'mcq' && OPTION_PLACE.test([q.q, q.why, ...(q.options || [])].join(' '))) E(`${n}: names an option by its place or letter; name what it says instead`);
    if (q.type === 'mcq') {
      if (!Array.isArray(q.options) || q.options.length !== 4) E(`${n}: mcq needs exactly 4 options`);
      else { q.options.forEach((o, k) => { str(o, `${n}.options[${k}]`, 1); T(o, `${n}.options`); }); if (new Set(q.options).size !== 4) E(`${n}: options must be distinct`); }
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) E(`${n}: answer must be an index 0-3`);
      str(q.why, `${n}.why`, 30); T(q.why, `${n}.why`);
    } else if (q.type === 'predict') {
      str(q.code, `${n}.code`, 5);
      if ((q.code || '').split('\n').length > 16) W(`${n}: code is longer than 15 lines`);
      if (typeof q.answer !== 'string' || !q.answer.length) E(`${n}: answer must be the exact printed output (string)`);
      str(q.why, `${n}.why`, 20); T(q.why, `${n}.why`);
    } else if (q.type === 'numeric') {
      if (typeof q.answer !== 'number' || !Number.isFinite(q.answer)) E(`${n}: answer must be a number`);
      if (typeof q.tolerance !== 'number' || q.tolerance < 0) E(`${n}: tolerance must be a number >= 0`);
      str(q.why, `${n}.why`, 20); T(q.why, `${n}.why`);
    } else {
      if (!Array.isArray(q.rubric) || q.rubric.length < 3 || q.rubric.length > 5) E(`${n}: rubric needs 3-5 points`);
      else q.rubric.forEach((r) => T(r, `${n}.rubric`));
      str(q.model, `${n}.model`, 60); T(q.model, `${n}.model`, { hinglish: true });
    }
  });
  if (counts.mcq < 3) E(`quiz: need at least 3 mcq (got ${counts.mcq})`);
  if (counts.explain < 2) E(`quiz: need at least 2 explain (got ${counts.explain})`);
  if (counts.predict + counts.numeric < 1) W('quiz: no predict/numeric question (fine only for modules with no code or numbers)');
  const letters = (m.quiz || []).filter((q) => q.type === 'mcq').map((q) => q.answer);
  if (letters.length >= 4 && new Set(letters).size === 1) W('quiz: every mcq has the same answer index');

  // ---- cards -------------------------------------------------------------
  const kIds = new Set();
  if (!Array.isArray(m.cards) || m.cards.length < 8 || m.cards.length > 14) E(`cards: need 8-14 (got ${m.cards?.length})`);
  else m.cards.forEach((c, i) => {
    const n = `cards[${i}]`;
    if (!/^k\d+$/.test(c.id || '')) E(`${n}: id must look like k1`);
    if (kIds.has(c.id)) E(`${n}: duplicate id`);
    kIds.add(c.id);
    str(c.front, `${n}.front`, 8, 260); str(c.back, `${n}.back`, 2, 420);
    T(c.front, `${n}.front`); T(c.back, `${n}.back`);
    if (c.concept !== undefined && !conceptIds.has(c.concept)) E(`${n}: concept "${c.concept}" is not a concept id in this module`);
  });

  // ---- rebuild / checkpoint / tutor / pitfalls ---------------------------
  const rb = m.rebuild || {};
  str(rb.task, 'rebuild.task', 30); T(rb.task, 'rebuild.task', { hinglish: true });
  if (!Array.isArray(rb.criteria) || rb.criteria.length < 2) E('rebuild.criteria: need at least 2');
  else rb.criteria.forEach((c) => T(c, 'rebuild.criteria'));
  if (!Number.isInteger(rb.minutes) || rb.minutes < 10 || rb.minutes > 180) E('rebuild.minutes: integer 10-180');
  const cp = m.checkpoint || {};
  str(cp.title, 'checkpoint.title', 5); str(cp.pass, 'checkpoint.pass', 15); T(cp.pass, 'checkpoint.pass');
  if (!Array.isArray(cp.tasks) || cp.tasks.length < 2) E('checkpoint.tasks: need at least 2');
  else cp.tasks.forEach((c) => T(c, 'checkpoint.tasks'));
  if (!Array.isArray(m.tutorPrompts) || m.tutorPrompts.length < 3 || m.tutorPrompts.length > 5) E('tutorPrompts: need 3-5');
  else m.tutorPrompts.forEach((p) => T(p, 'tutorPrompts'));
  if (!Array.isArray(m.pitfalls) || m.pitfalls.length < 3 || m.pitfalls.length > 6) E('pitfalls: need 3-6');
  else m.pitfalls.forEach((p, i) => { str(p.trap, `pitfalls[${i}].trap`, 8); str(p.fix, `pitfalls[${i}].fix`, 8); T(p.trap, 'pitfalls.trap'); T(p.fix, 'pitfalls.fix'); });
  T(m.why, 'why', { hinglish: true }); T(m.tagline, 'tagline'); T(m.refresh, 'refresh');
  (m.outcomes || []).forEach((o) => T(o, 'outcomes', { hinglish: true }));
  for (const k of Object.keys(pr)) T(pr[k], `project.${k}`);

  checkTexts(texts, raw, E, W);
  return { errors, warns };
}

/** The rules of every text a learner reads. `routes`: the text may link to pages of the site. */
function checkTexts(texts, raw, E, W) {
  for (const { v, name, hinglish, routes } of texts) {
    if (/https?:\/\/|www\./i.test(v)) E(`${name}: contains a URL; use [text](res:id) instead`);
    if (/<\/?[a-z][^>]*>/i.test(v.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, ''))) W(`${name}: looks like HTML`);
    if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(v)) E(`${name}: contains a control character (a LaTeX backslash was probably not doubled in JSON, e.g. \\f or \\t)`);
    const noCode = v.replace(/```[\s\S]*?```/g, ' ').replace(/`[^`\n]*`/g, ' ');
    if ((v.match(/```/g) || []).length % 2) E(`${name}: unbalanced code fence`);
    // maths
    const dollars = (noCode.match(/\$/g) || []).length;
    if (dollars % 2) E(`${name}: odd number of $ signs (never use $ for money; write USD)`);
    for (const mm of noCode.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g)) {
      const tex = mm[1] ?? mm[2];
      if (katex) { try { katex.renderToString(tex, { throwOnError: true, displayMode: mm[1] !== undefined }); } catch (e) { E(`${name}: KaTeX cannot parse "${tex.slice(0, 60)}": ${e.message.slice(0, 90)}`); } }
    }
    // links
    for (const mm of noCode.matchAll(/\]\(res:([^)\s]+)\)/g)) if (!RES.has(mm[1])) E(`${name}: resource id "${mm[1]}" is not in the registry`);
    for (const mm of noCode.matchAll(/\]\((?!res:)([^)]*)\)/g)) if (!(routes && ROUTES.has(mm[1]))) E(`${name}: link target "${mm[1]}" must be res:<id>${routes ? ' or the #route of a page' : ''}`);
    for (const mm of noCode.matchAll(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g)) if (!TERMS.has(norm(mm[1])) && !TERMS.has(base(mm[1]))) E(`${name}: glossary term [[${mm[1]}]] is not a concept term in briefs.json`);
    if (/^#{1,6}\s/m.test(noCode)) E(`${name}: headings are not allowed`);
    if (hinglish) {
      const plain = noCode.replace(/\$\$[\s\S]+?\$\$|\$[^$\n]+?\$/g, ' ').replace(/\[\[[^\]]*\]\]|\]\(res:[^)]*\)/g, ' ');
      const d = (plain.match(DEV) || []).length;
      const l = (plain.match(LAT) || []).length;
      if (d + l > 80 && d / (d + l) < 0.4) W(`${name}: only ${Math.round((100 * d) / (d + l))}% Devanagari; write Hinglish (Hindi in Devanagari, technical terms in English)`);
    }
    if (/[!]{1}(?!\[)/.test(noCode.replace(/!=/g, ''))) W(`${name}: exclamation mark (avoid)`);
  }
  if (/\p{Extended_Pictographic}/u.test(raw.replace(/[₹©®™↔↑↓→←✓✗×÷]/g, ''))) W('contains an emoji or pictograph; remove it');
}

function validatePage(file) {
  const errors = [];
  const warns = [];
  const E = (m) => errors.push(m);
  const W = (m) => warns.push(m);
  const raw = fs.readFileSync(file, 'utf8');
  let p;
  try { p = JSON.parse(raw); } catch (e) { return { errors: [`JSON does not parse: ${e.message}`], warns }; }
  if (!p || typeof p !== 'object' || Array.isArray(p)) return { errors: ['a page must be an object'], warns };
  const texts = [];
  const T = (v, name, opts = {}) => {
    if (typeof v !== 'string' || !v.trim()) { E(`${name}: missing or empty`); return; }
    // Two prices in one text pass the check for an odd number of dollar signs and are drawn as maths. Pages have no maths.
    if (v.includes('$')) E(`${name}: contains a dollar sign; write ₹ or USD`);
    if (!opts.routes && MARKUP.test(v)) E(`${name}: is printed as plain text; take out the ** , [[ , ]( or backtick`);
    if (opts.routes) for (const [, label, route] of v.matchAll(PAGE_LINK)) if (DRAWN.test(label)) E(`${name}: the label of the link to ${route} holds markup or a module id; use plain words`);
    texts.push({ v, name, ...opts });
  };
  T(p.title, 'title');
  T(p.lede, 'lede');
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(p.updated || '')) E(`updated must be YYYY-MM (got "${p.updated}")`);
  if (!Array.isArray(p.blocks) || !p.blocks.length) E('blocks: need at least 1');
  else p.blocks.forEach((b, i) => {
    const n = `blocks[${i}]`;
    const type = b && b.type;
    if (type === 'h') T(b.text, `${n}.text`);
    else if (type === 'md') T(b.text, `${n}.text`, { hinglish: true, routes: true });
    else if (type === 'note') {
      if (b.kind !== 'info' && b.kind !== 'bad') E(`${n}: note kind "${b.kind}" is not valid (info, bad)`);
      T(b.text, `${n}.text`, { hinglish: true, routes: true });
    } else if (type === 'table') {
      T(b.caption, `${n}.caption`);
      if (!Array.isArray(b.head) || !b.head.length) { E(`${n}: table needs a head`); return; }
      b.head.forEach((c, k) => T(c, `${n}.head[${k}]`));
      if (!Array.isArray(b.rows) || !b.rows.length) { E(`${n}: table needs rows`); return; }
      b.rows.forEach((row, r) => {
        if (!Array.isArray(row) || row.length !== b.head.length) { E(`${n}.rows[${r}]: has ${Array.isArray(row) ? row.length : 'no'} cells, the head has ${b.head.length}`); return; }
        row.forEach((c, k) => T(c, `${n}.rows[${r}][${k}]`, { routes: true }));
      });
    } else E(`${n}: type "${type}" is not valid (h, md, table, note)`);
  });
  checkTexts(texts, raw, E, W);
  return { errors, warns };
}

const args = process.argv.slice(2);
const isPage = (f) => path.basename(path.dirname(f)) === 'pages';
const jsonIn = (dir) => { const d = path.join(ROOT, dir); return fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith('.json')).map((f) => path.join(d, f)) : []; };
const files = args.length ? args.map((a) => path.resolve(a)) : [...jsonIn('site/data/modules'), ...jsonIn('site/data/pages')];
let bad = 0;
for (const f of files) {
  const { errors, warns } = isPage(f) ? validatePage(f) : validate(f);
  const rel = path.relative(ROOT, f);
  if (errors.length) bad++;
  console.log(`${errors.length ? 'FAIL' : 'ok  '} ${rel}  (${errors.length} errors, ${warns.length} warnings)`);
  for (const e of errors) console.log(`   ERROR ${e}`);
  for (const w of warns) console.log(`   warn  ${w}`);
}
if (!args.length) {
  const have = new Set(files.filter((f) => !isPage(f)).map((f) => path.basename(f, '.json')));
  const missing = briefs.modules.map((m) => m.id).filter((i) => !have.has(i));
  console.log(`\n${files.length} files, ${bad} failing, ${missing.length} modules not written yet${missing.length ? ': ' + missing.join(' ') : ''}`);
}
process.exit(bad ? 1 : 0);
