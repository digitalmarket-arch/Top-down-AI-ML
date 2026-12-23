#!/usr/bin/env node
// Builds the files the site reads at start-up:
//   site/data/index.json      course map: phases, learning order, per-module summary, glossary, labs
//   site/data/resources.json  the resource library (Hinglish entries where written, else from the raw registry)
//   site/vendor/katex/        KaTeX copied from tools/node_modules (so maths renders without a CDN)
// Usage: node tools/build-index.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const briefs = rd('tools/authoring/briefs.json');
const raw = rd('tools/authoring/resources.raw.json');
const modDir = path.join(ROOT, 'site/data/modules');

// ---- learning order: sprints are slotted in after their `after` module ----
const order = briefs.modules.filter((m) => m.phase !== 's');
for (const s of briefs.modules.filter((m) => m.phase === 's')) {
  const i = order.findIndex((m) => m.id === s.after);
  order.splice(i + 1, 0, s);
}

const modules = {};
const glossary = [];
const resUse = {};
const labUse = {};
const use = (map, key, id) => { (map[key] ||= []).includes(id) || map[key].push(id); };
let ready = 0;
let totalSteps = 0;

for (const b of order) {
  const file = path.join(modDir, `${b.id}.json`);
  let mod = null;
  if (fs.existsSync(file)) {
    try { mod = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { console.warn(`skip ${b.id}: ${e.message}`); }
    if (mod && (!Array.isArray(mod.stages) || mod.stages.length !== 5)) { console.warn(`skip ${b.id}: no stages`); mod = null; }
  }
  const realPhase = b.phase === 's' ? order.find((m) => m.id === b.after).phase : b.phase;
  const meta = { id: b.id, phase: realPhase, title: b.title, hours: b.hours, kind: b.kind, project: b.project, ready: !!mod };
  if (b.phase === 's') meta.sprint = true;
  if (mod) {
    ready++;
    meta.tagline = mod.tagline;
    meta.steps = mod.stages.flatMap((st, si) => st.steps.map((s) => [s.id, si, s.minutes, s.type, s.title]));
    totalSteps += meta.steps.length;
    meta.n = { concepts: mod.concepts.length, quiz: mod.quiz.length, cards: mod.cards.length, math: mod.math.length };
    meta.cardIds = mod.cards.map((c) => c.id); // cardCounts() counts only cards the module still has
    meta.rebuildMin = mod.rebuild?.minutes || 45;
    const text = JSON.stringify(mod);
    for (const m of text.matchAll(/\(res:([a-z0-9-]+)\)/g)) use(resUse, m[1], b.id);
    for (const st of mod.stages) for (const s of st.steps) { if (s.res) use(resUse, s.res, b.id); if (s.lab) use(labUse, s.lab, b.id); }
    for (const c of mod.concepts) {
      glossary.push({ t: c.term, h: c.hi, o: c.oneLine, m: b.id, c: c.id });
      if (c.lab) use(labUse, c.lab, b.id);
      for (const d of c.deep || []) use(resUse, d.res, b.id);
    }
    for (const x of mod.math) if (x.res) use(resUse, x.res, b.id);
  } else {
    for (const t of b.concepts) glossary.push({ t: t.replace(/\s*\([^)]*\)\s*$/, ''), m: b.id });
    for (const r of b.resources) use(resUse, r, b.id);
    for (const l of b.labs) use(labUse, l, b.id);
  }
  meta.labs = Object.keys(labUse).filter((l) => labUse[l].includes(b.id));
  modules[b.id] = meta;
}

const phases = briefs.phases.filter((p) => p.id !== 's').map((p) => {
  const mods = order.filter((m) => modules[m.id].phase === p.id).map((m) => m.id);
  return { ...p, mods, hours: mods.reduce((a, id) => a + modules[id].hours, 0) };
});

const labsDir = path.join(ROOT, 'site/js/labs');
const labs = briefs.labs.map((l) => ({ ...l, mods: labUse[l.id] || [], ready: fs.existsSync(path.join(labsDir, `${l.id}.js`)) }));

const coreIds = order.filter((m) => /^p[0-4]$/.test(modules[m.id].phase)).map((m) => m.id); // by the phase a module is placed in: the sprints count
const index = {
  built: new Date().toISOString().slice(0, 10),
  course: { name: briefs.course.name },   // the brief also describes the learner; that stays out of the published site
  phases,
  order: order.map((m) => m.id),
  modules,
  glossary,
  labs,
  totals: {
    hours: order.reduce((a, m) => a + m.hours, 0),
    coreHours: coreIds.reduce((a, id) => a + modules[id].hours, 0),
    modules: order.length,
    ready,
    steps: totalSteps,
  },
};
fs.mkdirSync(path.join(ROOT, 'site/data'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'site/data/index.json'), JSON.stringify(index));

// ---- resources ----
const hiDir = path.join(ROOT, 'tools/authoring/resources.hi');
const hi = {};
if (fs.existsSync(hiDir)) {
  for (const f of fs.readdirSync(hiDir).filter((x) => x.endsWith('.json'))) {
    try { for (const r of JSON.parse(fs.readFileSync(path.join(hiDir, f), 'utf8'))) hi[r.id] = r; } catch (e) { console.warn(`skip ${f}: ${e.message}`); }
  }
}
const fixes = fs.existsSync(path.join(ROOT, 'tools/authoring/resource-fixes.json')) ? rd('tools/authoring/resource-fixes.json') : {};
const lang = (s = '') => (/hinglish/i.test(s) ? 'hinglish' : /dub/i.test(s) && /hindi/i.test(s) ? 'hindi-dub' : /hindi/i.test(s) && /english/i.test(s) ? 'multi' : /hindi/i.test(s) ? 'hindi' : /english/i.test(s) ? 'english' : 'multi');
const cost = (s = '') => (/^free(?!mium)/i.test(s.trim()) && !/paid|\bpro\b|subscription/i.test(s) ? 'free' : /^paid/i.test(s.trim()) ? 'paid' : /free/i.test(s) ? 'freemium' : 'paid');
// The registry has a few kinds the site does not know; an entry without Hinglish text would carry them through.
const KINDS = { 'video course': 'course', 'single video': 'video', project: 'code', reference: 'docs' };
const resources = raw.map((r) => {
  const h = hi[r.id];
  const base = h
    ? { ...h }
    : { id: r.id, title: r.title, by: r.by, url: r.url, kind: KINDS[r.kind] || r.kind, lang: lang(r.lang_en), cost: cost(r.cost_en), costNote: r.cost_en || '', hours: null, tier: r.tier, what: r.covers_en || '', use: r.use_en || '', caveat: r.caveats_en || '', search: `${r.title} ${r.by}`, draft: true };
  base.cat = r.cat;
  base.tier = base.tier || r.tier;
  base.mods = resUse[r.id] || [];
  // The link rule (website design, B3; the same in build-course-plan.py): a fix record's url wins, also when it is
  // empty; then an address that is not https, a classcentral.com page or an unchecked doubt is dropped.
  // `urlConcern` and the record's `note` are for authors; they stay out of the published file.
  const fix = fixes[r.id] || {};
  const { urlConcern, ...entry } = base;
  const url = fix.url ?? base.url ?? '';
  const drop = !url.startsWith('https://') || url.includes('classcentral.com') || (urlConcern && !fix.checked);
  return { ...entry, url: drop ? '' : url, checked: fix.checked || '', seen: r.verified_by_search === true };
});
fs.writeFileSync(path.join(ROOT, 'site/data/resources.json'), '[\n' + resources.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n');

// ---- vendor KaTeX ----
const kSrc = path.join(ROOT, 'tools/node_modules/katex/dist');
const kDst = path.join(ROOT, 'site/vendor/katex');
if (fs.existsSync(kSrc) && !fs.existsSync(path.join(kDst, 'katex.min.js'))) {
  fs.mkdirSync(path.join(kDst, 'fonts'), { recursive: true });
  for (const f of ['katex.min.js', 'katex.min.css']) fs.copyFileSync(path.join(kSrc, f), path.join(kDst, f));
  for (const f of fs.readdirSync(path.join(kSrc, 'fonts')).filter((x) => x.endsWith('.woff2'))) fs.copyFileSync(path.join(kSrc, 'fonts', f), path.join(kDst, 'fonts', f));
}

const unknownRes = Object.keys(resUse).filter((id) => !raw.some((r) => r.id === id));
console.log(`index.json: ${order.length} modules (${ready} written), ${totalSteps} steps, ${glossary.length} glossary entries, ${labs.filter((l) => l.ready).length}/${labs.length} labs`);
console.log(`resources.json: ${resources.length} (${Object.keys(hi).length} in Hinglish)${unknownRes.length ? ' UNKNOWN: ' + unknownRes.join(',') : ''}`);
