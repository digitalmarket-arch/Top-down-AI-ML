// Course data (read-only files under data/) and everything derived from it together with the learner's
// progress: what is done, what is due, what to do today, and when each phase would finish at their pace.
import { dayKey, dayNum, numDay, addDays, diffDays, norm } from './core.js';
import { doc, peek, change, docIds, device } from './store.js';
import * as srs from './srs.js';
import { GAPS, QUIZ_GAP, QUIZ_REPEAT, rebuildEstimate, weeklyWork, simulate } from './plan.js';

export const course = { index: null, resources: null, resMap: new Map(), glossary: new Map() };
const modCache = new Map();
const pages = new Map();

export const STAGES = [
  { key: 'run', name: 'चलाओ', what: 'पहले पूरा काम चलाकर देखिए। अभी हर line समझना ज़रूरी नहीं।' },
  { key: 'study', name: 'समझो', what: 'जो चलाया, उसे खोलकर पढ़िए: पहले अंदाज़ा, फिर जाँच।' },
  { key: 'fill', name: 'भरो', what: 'आधा बना हुआ काम पूरा कीजिए: ख़ाली जगहें खुद भरिए।' },
  { key: 'rebuild', name: 'खुद बनाओ', what: 'ख़ाली पन्ने या ख़ाली notebook से, बिना देखे और बिना AI के, दोबारा बनाइए।' },
  { key: 'lock', name: 'पक्का करो', what: 'Quiz, अपने शब्दों में व्याख्या और cards, ताकि सीख टिके।' },
];
export const KIND = { project: 'Project', foundation: 'नींव', checkpoint: 'Checkpoint', sprint: 'Agency sprint' };
export const STEP_TYPE = { setup: 'तैयारी', do: 'करके देखिए', watch: 'Video', read: 'पढ़िए', practice: 'अभ्यास', predict: 'पहले अंदाज़ा', build: 'बनाइए', explain: 'समझाइए', quiz: 'Quiz', review: 'दोहराव' };
export const REBUILD_GAPS = GAPS;

const baseTerm = (t) => norm(String(t).replace(/\s*\([^)]*\)\s*$/, ''));

async function getJson(path) {
  const r = await fetch(path, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return r.json();
}

export async function loadIndex() {
  course.index = await getJson('data/index.json');
  for (const g of course.index.glossary) {
    const k = baseTerm(g.t);
    (course.glossary.get(k) || course.glossary.set(k, []).get(k)).push(g);
  }
  return course.index;
}
export function loadModule(id) {
  if (!modCache.has(id)) modCache.set(id, getJson(`data/modules/${id}.json`).catch((e) => { modCache.delete(id); throw e; }));
  return modCache.get(id);
}
let resLoading = null;
export function loadResources() {
  if (!resLoading) {
    resLoading = getJson('data/resources.json').then((list) => {
      course.resources = list;
      for (const r of list) course.resMap.set(r.id, r);
      return list;
    }).catch((e) => { resLoading = null; throw e; });
  }
  return resLoading;
}
export function loadPage(name) {
  if (!pages.has(name)) pages.set(name, getJson(`data/pages/${name}.json`).catch((e) => { pages.delete(name); throw e; }));
  return pages.get(name);
}

export const mod = (id) => (course.index ? course.index.modules[id] : null);
export const order = () => course.index.order;
export const phaseOf = (id) => course.index.phases.find((p) => p.id === mod(id).phase);
export const termEntries = (t) => course.glossary.get(baseTerm(t)) || null;

// ---------- settings ----------
const DEFAULTS = { minutes: 60, days: 7, weekend: 0, newCards: 6, theme: 'auto', onboarded: 0, start: '' };
const whole = (lo, hi) => (v) => Number.isInteger(v) && v >= lo && v <= hi;
const isDay = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && numDay(dayNum(v)) === v;
// What Settings can choose from. A value outside it (a backup edited by hand, a damaged copy from another device) counts
// as the default: without study minutes there is no forecast, and then neither Today nor Settings itself could open.
const VALID = { minutes: whole(30, 120), days: whole(5, 7), weekend: whole(0, 6), newCards: whole(0, 20), theme: (v) => ['auto', 'light', 'dark'].includes(v), start: (v) => v === '' || isDay(v) };
export function settings() {
  const out = { ...DEFAULTS };
  for (const [k, r] of Object.entries((peek('meta') && peek('meta').settings) || {})) if (r && typeof r === 'object' && 'v' in r && (!VALID[k] || VALID[k](r.v))) out[k] = r.v;
  return out;
}
export function setSettings(patch) {
  change('meta', (d, now) => { const s = (d.settings ||= {}); for (const [k, v] of Object.entries(patch)) s[k] = { u: now, v }; });
}
/** Minutes for modules in a week at this pace (steps, rebuilds, delayed quizzes): what cards, diary and the weekly review leave. */
export const weeklyMinutes = (s = settings()) => weeklyWork(s.minutes, s.days, s.weekend);

// ---------- steps and progress ----------
export const stepDone = (mid, sid) => { const p = peek('prog-' + mid); return !!(p && p.steps && p.steps[sid] && p.steps[sid].d); };
export function setStep(mid, sid, done) {
  const m = mod(mid);
  const st = m && m.steps && m.steps.find((x) => x[0] === sid);
  const minutes = st ? st[2] : 0;
  const prev = peek('prog-' + mid) && peek('prog-' + mid).steps && peek('prog-' + mid).steps[sid];
  if (!!(prev && prev.d) === !!done) return;
  const today = dayKey();
  change('prog-' + mid, (d, now) => { (d.steps ||= {})[sid] = { u: now, d: done ? 1 : 0, t: done ? Date.now() : 0, day: done ? today : '' }; });
  const day = done ? today : (prev && prev.day) || today;
  logActivity(day, { min: done ? minutes : -minutes, steps: done ? 1 : -1 });
}
export function logActivity(day, add) {
  change('act-' + day.slice(0, 4), (d, now) => {
    const key = day + '@' + device; // one record per day and device; activity() adds them up, so no device overwrites another's count
    const cur = (d.days ||= {})[key] || { min: 0, steps: 0, cards: 0 };
    d.days[key] = { u: now, min: (cur.min || 0) + (add.min || 0), steps: (cur.steps || 0) + (add.steps || 0), cards: (cur.cards || 0) + (add.cards || 0) };
  });
}
export function activity(day) {
  const d = peek('act-' + day.slice(0, 4));
  const out = { min: 0, steps: 0, cards: 0 };
  for (const [k, v] of Object.entries((d && d.days) || {})) {
    if (k !== day && !k.startsWith(day + '@')) continue;
    out.min += v.min || 0; out.steps += v.steps || 0; out.cards += v.cards || 0;
  }
  out.min = Math.max(0, out.min); out.steps = Math.max(0, out.steps); out.cards = Math.max(0, out.cards);
  return out;
}
export function progress(mid) {
  const m = mod(mid);
  if (!m || !m.steps) return { done: 0, total: 0, minDone: 0, minTotal: (m ? m.hours : 0) * 60, p: 0, status: 'todo' };
  let done = 0, minDone = 0, minTotal = 0;
  for (const s of m.steps) { minTotal += s[2]; if (stepDone(mid, s[0])) { done++; minDone += s[2]; } }
  const p = minTotal ? minDone / minTotal : 0;
  return { done, total: m.steps.length, minDone, minTotal, p, status: done === 0 ? 'todo' : done === m.steps.length ? 'done' : 'doing' };
}
/** Minutes of a module's planned hours that are done: its hours times the share of its step minutes that are ticked. */
const doneMin = (id, pr = progress(id)) => (pr.total ? Math.round(pr.p * mod(id).hours * 60) : 0);
/** Minutes of a module's planned hours still to do: 0 when it is done, never 0 while a step is open. */
export function remaining(mid) {
  const pr = progress(mid);
  return pr.status === 'done' ? 0 : Math.max(1, mod(mid).hours * 60 - doneMin(mid, pr));
}
/** Minutes for one rebuild from an empty notebook: from the module's file, or an estimate while it is not written. */
export const rebuildMinutes = (mid) => mod(mid).rebuildMin || rebuildEstimate(mod(mid).hours);
export function stageProgress(mid, si) {
  const m = mod(mid);
  const steps = (m.steps || []).filter((s) => s[1] === si);
  return { done: steps.filter((s) => stepDone(mid, s[0])).length, total: steps.length, min: steps.reduce((a, s) => a + s[2], 0) };
}
export function phaseProgress(pid) {
  const ph = course.index.phases.find((p) => p.id === pid);
  let minDone = 0, minTotal = 0;
  for (const id of ph.mods) { minDone += doneMin(id); minTotal += mod(id).hours * 60; }
  return { minDone, minTotal, p: minTotal ? minDone / minTotal : 0 };
}
export function overall() {
  let minDone = 0, minTotal = 0, coreDone = 0, coreTotal = 0, modsDone = 0;
  for (const id of order()) {
    const pr = progress(id);
    const t = mod(id).hours * 60;
    const dm = doneMin(id, pr);
    minDone += dm; minTotal += t;
    if (/^p[0-4]$/.test(mod(id).phase)) { coreDone += dm; coreTotal += t; }
    if (pr.status === 'done') modsDone++;
  }
  return { minDone, minTotal, coreDone, coreTotal, modsDone, p: minTotal ? minDone / minTotal : 0 };
}

/**
 * When each module, each phase and the course would be finished at this pace: the time model of plan.js on the work
 * that is still open and the repeats that are already waiting. Days count from the start day, or from today.
 */
export function forecast(s = settings(), today = dayKey()) {
  const start = s.start && s.start > today ? s.start : today;
  const open = [], due = [], firstPass = {}, rebuild = {};
  for (const id of order()) {
    firstPass[id] = remaining(id);
    if (firstPass[id]) open.push(id);
    rebuild[id] = rebuildMinutes(id);
    const rb = rebuildDue(id), qz = quizDue(id);
    if (rb) due.push({ day: diffDays(start, rb.due), minutes: rebuild[id], id, round: rb.round });
    if (qz) due.push({ day: diffDays(start, qz.due), minutes: QUIZ_REPEAT, id, round: 0 });
  }
  const { finish } = simulate({ order: open, firstPass, rebuild, minutes: s.minutes, days: s.days, weekend: s.weekend, due });
  const none = { weeks: 0, day: today };
  const mods = {};
  for (const id of order()) mods[id] = id in finish ? { weeks: finish[id] / 7, day: addDays(start, finish[id]) } : none;
  const latest = (ids) => ids.reduce((a, id) => (mods[id].day > a.day ? mods[id] : a), none); // the last module can be finished before an earlier one
  const phases = Object.fromEntries(course.index.phases.map((ph) => [ph.id, latest(ph.mods)]));
  return { perWeek: weeklyMinutes(s), mods, phases, end: latest(order()) };
}

/** The next steps not yet done, in learning order, to fill about `budget` minutes. */
export function nextSteps(budget, max = 4) {
  const out = [];
  let used = 0;
  for (const mid of order()) {
    const m = mod(mid);
    if (!m.ready) continue;
    for (const s of m.steps) {
      if (stepDone(mid, s[0])) continue;
      if (out.length && (used + s[2] > budget || out.length >= max)) return out;
      out.push({ mid, sid: s[0], stage: s[1], minutes: s[2], type: s[3], title: s[4] });
      used += s[2];
      if (used >= budget) return out;
    }
  }
  return out;
}
/** The steps that were ticked on `day`, in learning order and in the shape of nextSteps. */
export function stepsDoneOn(day) {
  const out = [];
  for (const mid of order()) {
    const ticks = (peek('prog-' + mid) || {}).steps || {};
    for (const s of mod(mid).steps || []) {
      const r = ticks[s[0]];
      if (r && r.d && r.day === day) out.push({ mid, sid: s[0], stage: s[1], minutes: s[2], type: s[3], title: s[4] });
    }
  }
  return out;
}
export function currentModule() {
  const ids = order();
  let last = -1;
  for (let i = 0; i < ids.length; i++) { if (!mod(ids[i]).ready) continue; if (progress(ids[i]).status !== 'done') return ids[i]; last = i; }
  return ids[Math.min(last + 1, ids.length - 1)]; // everything available is finished: the module that comes next in learning order
}

export function streak(today = dayKey()) {
  let n = 0;
  let d = today;
  const active = (k) => { const a = activity(k); return a.min > 0 || a.cards > 0; };
  if (!active(d)) d = addDays(d, -1);
  while (active(d)) { n++; d = addDays(d, -1); }
  return n;
}
export function week(today = dayKey()) {
  const out = [];
  for (let i = 6; i >= 0; i--) { const k = addDays(today, -i); out.push({ day: k, ...activity(k) }); }
  return out;
}

// ---------- quiz, rebuild, checkpoint ----------
export function quizAttempts(mid) {
  const p = peek('prog-' + mid);
  return Object.entries((p && p.quiz) || {}).map(([t, v]) => ({ t: +t, ...v })).sort((a, b) => a.t - b.t);
}
export function addQuizAttempt(mid, a) {
  const t = Date.now(); // the time of the attempt; `now` is only the stamp that orders changes
  const day = dayKey(t);
  const waiting = quizDue(mid);
  change('prog-' + mid, (d, now) => { (d.quiz ||= {})[t] = { u: now, day, ...a }; });
  if (waiting && day >= waiting.due) logActivity(day, { min: QUIZ_REPEAT }); // the first attempt is a step of the module and counts there
}
export function explainDraft(mid, qid) { const p = peek('prog-' + mid); return (p && p.explain && p.explain[qid] && p.explain[qid].text) || ''; }
export function setExplain(mid, qid, text) { change('prog-' + mid, (d, now) => { (d.explain ||= {})[qid] = { u: now, text }; }); }
export function rebuilds(mid) {
  const p = peek('prog-' + mid);
  return Object.entries((p && p.rebuild) || {}).map(([t, v]) => ({ t: +t, ...v })).filter((r) => !r.del).sort((a, b) => a.t - b.t);
}
export function addRebuild(mid, ok, note) {
  const t = Date.now();
  const day = dayKey(t);
  const first = firstRebuildDay(mid); // the first rebuild is a step of the module and counts there; a repeat counts once a day
  const repeat = first && day > first && !rebuilds(mid).some((r) => r.day === day);
  change('prog-' + mid, (d, now) => { (d.rebuild ||= {})[t] = { u: now, ok: ok ? 1 : 0, note: note || '', day }; });
  if (repeat) logActivity(day, { min: rebuildMinutes(mid) });
}
export function checkpoint(mid) { const p = peek('prog-' + mid); return (p && p.checkpoint) || null; }
export function setCheckpoint(mid, pass) { change('prog-' + mid, (d, now) => { d.checkpoint = { u: now, pass: pass ? 1 : 0, day: dayKey() }; }); }

/** The day the first rebuild was finished: the latest tick among the module's rebuild-stage steps, once all are ticked. */
function firstRebuildDay(mid) {
  const m = mod(mid);
  if (!m || !m.steps) return '';
  const p = peek('prog-' + mid);
  const rs = m.steps.filter((s) => s[1] === 3);
  if (!rs.length || !p || !p.steps) return '';
  let last = '';
  for (const s of rs) { const r = p.steps[s[0]]; if (!r || !r.d) return ''; if (r.day > last) last = r.day; }
  return last;
}
/** Next repeat of a module's rebuild: {mid, due, round (1-4)} or null when not started or all four are done. A day counts once, however often it was logged. */
export function rebuildDue(mid) {
  const first = firstRebuildDay(mid);
  if (!first) return null;
  const ok = [...new Set(rebuilds(mid).filter((r) => r.ok && r.day > first).map((r) => r.day))]; // the first build itself is not one of the four repeats
  if (ok.length >= REBUILD_GAPS.length) return null;
  const from = ok.length ? ok[ok.length - 1] : first;
  return { mid, due: addDays(from, REBUILD_GAPS[ok.length]), round: ok.length + 1 };
}
/** The delayed repeat of a module quiz: due one week after the first attempt, until a later attempt exists. */
export function quizDue(mid) {
  const a = quizAttempts(mid);
  if (!a.length) return null;
  const first = a[0].day || dayKey(a[0].t);
  const due = addDays(first, QUIZ_GAP);
  if (a.some((x) => (x.day || dayKey(x.t)) >= due)) return null;
  return { mid, due };
}
/** The repeats that were done on `day`: { rebuilds: [{ mid, ok }], quizzes: [mid] }. A rebuild that got stuck is one too. */
export function repeatsDoneOn(day) {
  const out = { rebuilds: [], quizzes: [] };
  for (const mid of order()) {
    const first = firstRebuildDay(mid);
    const tries = first && day > first ? rebuilds(mid).filter((r) => r.day === day) : [];
    if (tries.length) out.rebuilds.push({ mid, ok: tries.some((r) => r.ok) });
    const quizDays = quizAttempts(mid).map((a) => a.day || dayKey(a.t));
    if (quizDays.length && quizDays.find((d) => d >= addDays(quizDays[0], QUIZ_GAP)) === day) out.quizzes.push(mid);
  }
  return out;
}
export function dueWork(today = dayKey()) {
  const rb = [], qz = [];
  for (const mid of order()) {
    const r = rebuildDue(mid); if (r) rb.push(r);
    const q = quizDue(mid); if (q) qz.push(q);
  }
  const by = (a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0);
  return { rebuilds: rb.sort(by), quizzes: qz.sort(by), rebuildsNow: rb.filter((x) => x.due <= today), quizzesNow: qz.filter((x) => x.due <= today) };
}

// ---------- cards ----------
export const cardsOn = (mid) => { const d = peek('srs-' + mid); return !!(d && d.on && d.on.v); };
export function setCardsOn(mid, on) { change('srs-' + mid, (d, now) => { d.on = { u: now, v: on ? 1 : 0 }; }); }
export const cardState = (mid, kid) => { const d = peek('srs-' + mid); return (d && d.cards && d.cards[kid]) || null; };
// Own cards are kept one document per month (`own-cards-<yyyy-mm>`, like the diary), so that no document grows
// without end: the database refuses a document over 256 KiB. A card stays in the document of the month it was made in.
const OWN = 'own-cards-';
const ownDocs = () => docIds().filter((id) => id.startsWith(OWN)).sort();
const ownDoc = (id) => ownDocs().find((d) => { const c = peek(d).cards; return !!(c && c[id]); });
export function ownCards() {
  const out = [];
  for (const d of ownDocs()) for (const [id, c] of Object.entries(peek(d).cards || {})) if (!c.del) out.push({ id, ...c });
  return out;
}
export function saveOwnCard(id, front, back, mid) {
  change(ownDoc(id) || OWN + dayKey().slice(0, 7), (d, now) => { const cur = (d.cards ||= {})[id] || {}; d.cards[id] = { ...cur, u: now, front, back, mod: mid || cur.mod || '', del: 0 }; });
}
export function deleteOwnCard(id) { const at = ownDoc(id); if (at) change(at, (d, now) => { d.cards[id] = { u: now, del: 1 }; }); }

/** Counts for badges, from stored state only (no module files needed). */
export function cardCounts(today = dayKey()) {
  const tn = dayNum(today);
  let due = 0, fresh = 0, introduced = 0, total = 0, learned = 0;
  for (const id of docIds()) {
    if (!id.startsWith('srs-')) continue;
    const mid = id.slice(4);
    const d = peek(id);
    const m = mod(mid);
    if (!d || !d.on || !d.on.v || !m || !m.n) continue;
    const cards = d.cards || {};
    let seen = 0;
    for (const kid of m.cardIds || Object.keys(cards)) { // only cards the module still has; state of dropped cards is ignored, as in buildQueue
      const c = cards[kid];
      if (!c || !c.s) continue;
      seen++;
      if (c.due <= tn) due++;
      if (c.first === tn) introduced++;
    }
    learned += seen;
    total += m.n.cards;
    fresh += Math.max(0, m.n.cards - seen);
  }
  for (const c of ownCards()) {
    total++;
    if (!c.s) fresh++; else { learned++; if (c.due <= tn) due++; if (c.first === tn) introduced++; }
  }
  const limit = settings().newCards;
  const freshToday = Math.max(0, Math.min(fresh, limit - introduced));
  return { due, fresh, freshToday, total, learned, now: due + freshToday };
}

/** Build today's review queue. Loads the module files that hold the card text. */
export async function buildQueue(today = dayKey()) {
  const tn = dayNum(today);
  const dueList = [], freshList = [];
  let introduced = 0;
  for (const mid of order()) {
    if (!cardsOn(mid) || !mod(mid).ready) continue;
    let m;
    try { m = await loadModule(mid); } catch { continue; }
    for (const k of m.cards) {
      const st = cardState(mid, k.id);
      const item = { key: `${mid}:${k.id}`, mid, kid: k.id, front: k.front, back: k.back, from: mod(mid).title, st };
      if (!st || !st.s) freshList.push(item);
      else { if (st.first === tn) introduced++; if (st.due <= tn) dueList.push(item); }
    }
  }
  for (const c of ownCards()) {
    const item = { key: `own:${c.id}`, own: c.id, front: c.front, back: c.back, from: c.mod && mod(c.mod) ? mod(c.mod).title : 'आपका अपना card', st: c.s ? c : null };
    if (!c.s) freshList.push(item); else { if (c.first === tn) introduced++; if (c.due <= tn) dueList.push(item); }
  }
  dueList.sort((a, b) => a.st.due - b.st.due);
  const room = Math.max(0, settings().newCards - introduced);
  return [...dueList, ...freshList.slice(0, room)];
}
export function rateCard(item, grade, today = dayKey()) {
  const tn = dayNum(today);
  const next = srs.review(item.st, grade, tn);
  const first = item.st && item.st.first ? item.st.first : tn;
  if (item.own) { const at = ownDoc(item.own); if (at) change(at, (d, now) => { d.cards[item.own] = { ...d.cards[item.own], ...next, first, u: now }; }); } // a card that is in no document is not invented
  else change('srs-' + item.mid, (d, now) => { (d.cards ||= {})[item.kid] = { ...next, first, u: now }; });
  logActivity(today, { cards: 1 });
  return next;
}
export const dueDay = (st) => numDay(st.due);

// ---------- journal ----------
export function journalEntries() {
  const out = [];
  for (const id of docIds()) {
    if (!id.startsWith('journal-')) continue;
    const d = peek(id);
    for (const [eid, e] of Object.entries((d && d.entries) || {})) if (!e.del) out.push({ id: eid, doc: id, ...e });
  }
  return out.sort((a, b) => b.t - a.t);
}
export function saveEntry(entry) {
  const t = entry.t || Date.now();
  const day = entry.day || dayKey(t);
  const id = entry.id || t.toString(36) + Math.random().toString(36).slice(2, 6);
  const docId = entry.doc || 'journal-' + day.slice(0, 7);
  change(docId, (d, now) => { (d.entries ||= {})[id] = { u: now, t, day, kind: entry.kind || 'note', text: entry.text || '', mod: entry.mod || '', cause: entry.cause || '', fix: entry.fix || '', del: 0 }; });
  return id;
}
export function deleteEntry(entry) { change(entry.doc, (d, now) => { if (d.entries && d.entries[entry.id]) d.entries[entry.id] = { u: now, del: 1 }; }); }

export { doc };
