// Scenario tests for the learning logic of the AI साधना site: site/js/course.js and site/js/store.js
// (with srs.js and core.js). They pin the INTENDED behaviour; an assertion that fails names a defect.
//
//   node course.test.mjs            run against ./site next to this file if there is one (a copy made for the audit),
//                                   else against ../site (this file living in the repository's tests/ folder)
//   node course.test.mjs -v         also list every passing assertion
//   SITE_DIR=/path/to/site node course.test.mjs      run against another copy
//   TZ=America/Los_Angeles node course.test.mjs      the result must not depend on the machine's time zone
// The first line of output is empty, the second is the summary; the exit code is 1 while any assertion fails.
//
// Labels that start with [Dnn] are assertions that fail on the code as first written; nn is the defect
// number used in the audit report (see DEFECTS below). Every other assertion passes on that code.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { clock, at, world, makeStorage, saved, files, real, closeTab, sleepTab, SITE } from './shim.mjs';
import { rebuildEstimate } from '../site/js/plan.js';

const DEFECTS = {
  D01: 'store.merge() invents a `u: 0` key in every map present on both sides (phantom card, diary entry, quiz attempt)',
  D02: 'two tabs of the same browser overwrite each other: whole documents are written from stale memory',
  D03: 'importAll() after wipeAll() restores nothing, but reports success',
  D04: 'forecast/phaseProgress/overall mix step minutes with hours*60: a finished module still has work left',
  D05: 'exportAll()/merge()/adopt() hand out live objects: later changes write into the "snapshot" or the server copy',
  D06: 'dayKey() is an hour off on the two nights a year when the clocks change (zones with summer time)',
  D07: 'cardCounts() counts stored state of cards that are no longer in the module; buildQueue() cannot show them',
  D08: 'a day\'s activity is one last-writer-wins record: two devices on the same day lose one device\'s minutes',
  D09: 'currentModule() falls back to the first module of the course when every available module is finished',
  D10: 'forecast dates are a day late for some paces (floating-point: Math.ceil((cum / perWeek) * 7))',
  D11: 'saving is late: ui conveniences are not saved on pagehide, wipeAll() leaves old drafts, nothing is saved when the page is hidden',
  D12: 'index.json totals.coreHours leaves the agency sprints out; overall(), the phase hours and docs/course-plan.md count them',
  D13: 'a successful rebuild logged on the day the rebuild stage is finished counts as repeat 1: the 2-day repeat is skipped (V3 in the design document)',
  // D14 (tools/validate.mjs + GUIDE.md ask for step ids numbered in order, so an edit to a published module moves
  //      learners' ticks to other steps) is a content-tooling defect; it has no assertion in this file.
  D15: 'storage.ok is still true after loadLocal() in a browser that reads but refuses to write, so app.js never warns',
  D16: 'the settings are one last-writer-wins record: a setting changed on one device is undone by a later change of another setting on a device that had not synced',
  // D17 (a change that changes nothing still stamps the document, and a document with nothing in it then replaces
  //      another device's copy) and the later half of D15 (a write that starts to fail) are pinned in store.test.mjs.
};

/* ------------------------------------------------------------------ a very small runner */
const VERBOSE = process.argv.includes('-v');
const out = { pass: 0, fail: 0, failures: [], scenarios: 0 };
let scenarioName = '';
const show = (x) => { let s; try { s = JSON.stringify(x); } catch { s = undefined; } if (s === undefined) s = String(x); return s.length > 260 ? s.slice(0, 260) + '…' : s; };
function mark(ok, label, detail = '') {
  if (ok) { out.pass++; if (VERBOSE) console.log(`  ok    ${label}`); return; }
  out.fail++;
  out.failures.push({ scenario: scenarioName, label, detail });
  if (VERBOSE) console.log(`  FAIL  ${label}\n        ${detail}`);
}
const check = {
  ok: (v, label, detail) => mark(!!v, label, detail === undefined ? `got ${show(v)}` : detail),
  equal: (a, b, label) => mark(Object.is(a, b), label, `got ${show(a)}, want ${show(b)}`),
  same: (a, b, label) => { let ok = true; try { assert.deepEqual(a, b); } catch { ok = false; } mark(ok, label, `got ${show(a)}, want ${show(b)}`); },
  throws: (fn, label) => { let threw = false; try { fn(); } catch { threw = true; } mark(threw, label, 'did not throw'); },
  quiet: (fn, label) => { try { fn(); mark(true, label); } catch (e) { mark(false, label, `threw: ${e && e.message}`); } },
};
async function scenario(name, fn) {
  scenarioName = name; out.scenarios++;
  if (VERBOSE) console.log(`\n${name}`);
  try { await fn(); } catch (e) { mark(false, 'the scenario runs to its end without an exception', String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ')); }
}

/* ------------------------------------------------------------------ helpers that do not use the code under test */
const DAY = 86400000;
const plus = (day, n) => { const [y, m, d] = day.split('-').map(Number); return new real.Date(real.Date.UTC(y, m - 1, d) + n * DAY).toISOString().slice(0, 10); };
const go = (day, hm = '10:00') => clock.set(at(day, hm));
const tick = (ms = 1000) => clock.advance(ms);
const clone = (x) => (x === undefined ? x : JSON.parse(JSON.stringify(x)));
const canon = (x) => (Array.isArray(x) ? '[' + x.map(canon).join(',') + ']' : x && typeof x === 'object' ? '{' + Object.keys(x).sort().map((k) => JSON.stringify(k) + ':' + canon(x[k])).join(',') + '}' : JSON.stringify(x));
const act = (a) => ({ min: a.min, steps: a.steps, cards: a.cards });
const lcg = (seed) => { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };

/* ------------------------------------------------------------------ a small fixture course with round numbers */
// a1 (1 h, steps add up to exactly 60 min, two rebuild-stage steps), a2 (not written yet), b1 (2 h, exactly 120 min,
// 8 cards), b2 (2 h, but its steps add up to 110 min: the authoring guide allows 10% either way), z1 (phase 5, not written).
const st = (id, stage, minutes, type = 'do') => [id, stage, minutes, type, `${id} title`];
const MINI = () => ({
  built: '2026-01-01',
  course: { name: 'mini' },
  phases: [
    { id: 'p0', n: 0, title: 'Zero', mods: ['a1', 'a2'], hours: 3 },
    { id: 'p1', n: 1, title: 'One', mods: ['b1', 'b2'], hours: 4 },
    { id: 'p5', n: 5, title: 'Five', mods: ['z1'], hours: 3 },
  ],
  order: ['a1', 'a2', 'b1', 'b2', 'z1'],
  modules: {
    a1: { id: 'a1', phase: 'p0', title: 'A one', hours: 1, kind: 'project', ready: true, rebuildMin: 15, n: { concepts: 1, quiz: 2, cards: 3, math: 0 }, cardIds: ['k1', 'k2', 'k3'],
      steps: [st('s1', 0, 10, 'setup'), st('s2', 1, 20, 'read'), st('s3', 2, 10, 'practice'), st('s4', 3, 10, 'build'), st('s5', 3, 5, 'build'), st('s6', 4, 5, 'quiz')] },
    a2: { id: 'a2', phase: 'p0', title: 'A two', hours: 2, kind: 'foundation', ready: false },
    b1: { id: 'b1', phase: 'p1', title: 'B one', hours: 2, kind: 'project', ready: true, rebuildMin: 20, n: { concepts: 1, quiz: 2, cards: 8, math: 0 }, cardIds: ['k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'k7', 'k8'],
      steps: [st('s1', 0, 45), st('s2', 1, 30, 'read'), st('s3', 2, 20, 'practice'), st('s4', 3, 20, 'build'), st('s5', 4, 5, 'quiz')] },
    b2: { id: 'b2', phase: 'p1', title: 'B two', hours: 2, kind: 'project', ready: true, rebuildMin: 20, n: { concepts: 1, quiz: 2, cards: 2, math: 0 }, cardIds: ['k1', 'k2'],
      steps: [st('s1', 0, 50), st('s2', 1, 30, 'read'), st('s3', 2, 10, 'practice'), st('s4', 3, 10, 'build'), st('s5', 4, 10, 'quiz')] },
    z1: { id: 'z1', phase: 'p5', title: 'Z one', hours: 3, kind: 'project', ready: false },
  },
  glossary: [], labs: [],
  totals: { hours: 10, coreHours: 7, modules: 5, ready: 3, steps: 16 },
});
const cardsOf = (mid, n) => Array.from({ length: n }, (_, i) => ({ id: `k${i + 1}`, front: `${mid} front ${i + 1}`, back: `${mid} back ${i + 1}`, concept: 'c1' }));
const miniFiles = () => { files.clear(); for (const [mid, n] of [['a1', 3], ['b1', 8], ['b2', 2]]) files.set(`data/modules/${mid}.json`, { id: mid, cards: cardsOf(mid, n) }); };
const mini = async (opts = {}) => { miniFiles(); return world({ index: MINI(), ...opts }); };
const doAll = (c, mid) => { for (const s of c.mod(mid).steps) { tick(); c.setStep(mid, s[0], true); } };

/**
 * What sync.js has to do, reduced to its core. Each device takes merge(its own copy, the other's copy), the
 * settings document first, and then drops what the newest reset erased. The two devices must end up equal.
 */
function syncBoth(A, B) {
  const ids = ['meta', ...new Set([...A.store.docIds(), ...B.store.docIds()].filter((x) => x !== 'meta'))];
  for (const id of ids) {
    const a = clone(A.store.peek(id)), b = clone(B.store.peek(id));
    const forA = A.store.merge(clone(a), clone(b)), forB = B.store.merge(clone(b), clone(a));
    if (forA !== undefined) A.store.adopt(id, clone(forA));
    if (forB !== undefined) B.store.adopt(id, clone(forB));
  }
  for (const W of [A, B]) { const t = W.store.resetAt(); if (t) for (const id of ids) { const d = W.store.peek(id); if (d) W.store.adopt(id, clone(W.store.prune(d, t))); } }
}

const zone0 = Intl.DateTimeFormat().resolvedOptions().timeZone;
const setZone = (tz) => { process.env.TZ = tz; };

/* ================================================================== study day */
await scenario('study day: rolls over at 3 a.m. local time', async () => {
  const { core } = await world({ boot: false });
  const k = (d, hm) => core.dayKey(at(d, hm));
  check.equal(k('2026-12-23', '02:59'), '2026-12-22', '02:59 still belongs to the previous study day');
  check.equal(k('2026-12-23', '03:00'), '2026-12-23', '03:00 starts the new study day');
  check.equal(k('2026-12-23', '12:00'), '2026-12-23', 'noon is today');
  check.equal(k('2026-12-23', '23:59'), '2026-12-23', '23:59 is today');
  check.equal(k('2026-12-24', '00:30'), '2026-12-23', 'half past midnight counts for the day before');
  check.equal(k('2027-01-01', '01:00'), '2026-12-31', 'new-year night belongs to 31 December');
  check.equal(k('2028-03-01', '02:00'), '2028-02-29', 'the night after a leap day belongs to 29 February');
  check.equal(k('2026-03-01', '02:59:59'), '2026-02-28', 'one second before 3 a.m. on 1 March is 28 February');
  go('2026-12-23', '02:30');
  check.equal(core.dayKey(), '2026-12-22', 'dayKey() without an argument reads the clock');
  check.equal(core.addDays('2026-12-31', 1), '2027-01-01', 'addDays crosses a year');
  check.equal(core.addDays('2028-02-28', 2), '2028-03-01', 'addDays crosses a leap day');
  check.equal(core.addDays('2026-03-01', -1), '2026-02-28', 'addDays goes backwards');
  check.equal(core.diffDays('2026-12-23', '2026-12-30'), 7, 'diffDays(a, b) is b - a in days');
  check.equal(core.diffDays('2026-12-30', '2026-12-23'), -7, 'diffDays is negative backwards');
  let round = true;
  for (let i = 0; i < 800; i++) { const d = plus('2026-01-01', i); if (core.numDay(core.dayNum(d)) !== d || core.dayNum(d) - core.dayNum('2026-01-01') !== i) round = false; }
  check.ok(round, 'dayNum/numDay round-trip and count whole days over 800 consecutive days');
  check.equal(core.relDay('2026-12-25', '2026-12-23'), '2 दिन बाद', 'relDay: two days ahead');
  check.equal(core.relDay('2026-12-23', '2026-12-23'), 'आज', 'relDay: today');
});

await scenario('study day: the same rule in every time zone', async () => {
  for (const tz of ['Asia/Kolkata', 'UTC', 'America/Los_Angeles', 'Pacific/Auckland', 'Pacific/Kiritimati', 'Asia/Kathmandu', 'America/St_Johns']) {
    setZone(tz);
    const w = await mini();
    const k = (d, hm) => w.core.dayKey(at(d, hm));
    check.equal(`${k('2026-07-15', '02:59')} ${k('2026-07-15', '03:00')} ${k('2026-07-16', '00:10')}`, '2026-07-14 2026-07-15 2026-07-15', `${tz}: 02:59, 03:00 and 00:10 the next night`);
    go('2026-07-16', '01:30');
    w.course.setStep('a1', 's4', true); tick(); w.course.setStep('a1', 's5', true);
    check.equal(w.course.activity('2026-07-15').steps, 2, `${tz}: ticks at 01:30 count for the study day that began the morning before`);
    check.same(w.course.rebuildDue('a1'), { mid: 'a1', due: '2026-07-17', round: 1 }, `${tz}: the first rebuild repeat is due two study days later`);
    go('2026-07-17', '02:00');
    check.equal(w.course.dueWork().rebuildsNow.length, 0, `${tz}: at 02:00 on the 17th it is still the 16th, so nothing is due yet`);
    go('2026-07-17', '03:00');
    check.equal(w.course.dueWork().rebuildsNow.length, 1, `${tz}: at 03:00 on the 17th the rebuild is due`);
  }
  setZone('America/New_York');
  {
    const { core } = await world({ boot: false });
    check.equal(core.dayKey(at('2026-03-08', '01:30')), '2026-03-07', 'New York, night the clocks go forward: 01:30 is the old study day');
    check.equal(core.dayKey(at('2026-03-08', '03:30')), '2026-03-08', '[D06] New York, night the clocks go forward: 03:30 is already the new study day');
    check.equal(core.dayKey(at('2026-11-01', '02:30')), '2026-10-31', '[D06] New York, night the clocks go back: 02:30 is still the old study day');
    check.equal(core.dayKey(at('2026-11-01', '03:00')), '2026-11-01', 'New York, night the clocks go back: 03:00 is the new study day');
  }
  setZone('Europe/London');
  {
    const { core } = await world({ boot: false });
    check.equal(core.dayKey(at('2026-03-29', '03:30')), '2026-03-29', '[D06] London, night the clocks go forward: 03:30 is already the new study day');
  }
  setZone(zone0);
});

/* ================================================================== settings */
await scenario('settings: defaults and the weekly minutes of module work', async () => {
  go('2026-12-23');
  const { course: c, store } = await mini();
  const s = c.settings();
  check.same({ minutes: s.minutes, days: s.days, weekend: s.weekend, newCards: s.newCards }, { minutes: 60, days: 7, weekend: 0, newCards: 6 }, 'defaults: 60 minutes a day, 7 days a week, no weekend session, 6 new cards a day');
  check.equal(c.weeklyMinutes(), 285, 'default pace: (60 - 15) * 7 - 30 for the weekly review = 285 minutes of module work a week');
  // Each study day leaves minutes - 15, at least 10; the last one adds the weekend hours and gives 30 to the review, never below 0.
  for (const [minutes, days, weekend, want] of [[30, 5, 0, 60], [45, 6, 2, 270], [60, 7, 0, 285], [90, 7, 3, 675], [120, 5, 5, 795], [20, 7, 0, 60], [15, 5, 2, 140]]) {
    check.equal(c.weeklyMinutes({ minutes, days, weekend }), want, `weeklyMinutes: ${minutes} min x ${days} days + ${weekend} h weekend = ${want}`);
  }
  tick(); c.setSettings({ minutes: 90, weekend: 2 });
  check.equal(c.settings().minutes, 90, 'a saved setting is read back');
  check.equal(c.settings().days, 7, 'settings that were not touched keep their defaults');
  check.equal(c.weeklyMinutes(), 75 * 7 + 120 - 30, 'weeklyMinutes() follows the saved settings');
  tick(); c.setSettings({ newCards: 10 });
  check.equal(c.settings().minutes, 90, 'a later change keeps the earlier choices');
  check.equal(c.settings().newCards, 10, 'new cards per day can be changed');
  const copy = c.settings(); copy.minutes = 5;
  check.equal(c.settings().minutes, 90, 'settings() hands out a copy, not the stored record');
  const rec = store.peek('meta').settings;
  check.same([rec.u, Object.keys(rec.minutes).sort(), rec.minutes.v, rec.newCards.v, 'days' in rec], [undefined, ['u', 'v'], 90, 10, false], '[D16] each setting is its own record, so two devices can change different settings');
});

/* ================================================================== steps and activity */
await scenario('setStep: ticking, un-ticking and the day\'s activity', async () => {
  go('2026-12-23', '10:00');
  const { course: c, store } = await mini();
  check.equal(c.stepDone('a1', 's2'), false, 'a step starts not done');
  tick(); c.setStep('a1', 's2', true);
  check.equal(c.stepDone('a1', 's2'), true, 'setStep(…, true) marks the step done');
  check.same(store.peek('prog-a1').steps.s2, { u: clock.now, d: 1, t: clock.now, day: '2026-12-23' }, 'the step record keeps when and on which study day it was ticked');
  check.same(act(c.activity('2026-12-23')), { min: 20, steps: 1, cards: 0 }, 'the step\'s minutes and one step are added to that day');
  tick(); c.setStep('a1', 's2', true);
  check.same(act(c.activity('2026-12-23')), { min: 20, steps: 1, cards: 0 }, 'ticking a done step again adds nothing');
  tick(); c.setStep('a1', 's1', true);
  check.same(act(c.activity('2026-12-23')), { min: 30, steps: 2, cards: 0 }, 'a second step adds up');
  tick(); c.setStep('a1', 's2', false);
  check.equal(c.stepDone('a1', 's2'), false, 'setStep(…, false) un-ticks');
  check.same(act(c.activity('2026-12-23')), { min: 10, steps: 1, cards: 0 }, 'un-ticking takes the minutes and the step back');
  tick(); c.setStep('a1', 's2', false);
  check.same(act(c.activity('2026-12-23')), { min: 10, steps: 1, cards: 0 }, 'un-ticking twice takes nothing more');

  go('2026-12-25', '09:00'); c.setStep('a1', 's3', true);
  check.same(act(c.activity('2026-12-25')), { min: 10, steps: 1, cards: 0 }, 'a tick on another day goes to that day');
  go('2026-12-27', '09:00'); c.setStep('a1', 's1', false);
  check.same(act(c.activity('2026-12-23')), { min: 0, steps: 0, cards: 0 }, 'un-ticking later reverses the day the step was ticked on');
  check.same(act(c.activity('2026-12-27')), { min: 0, steps: 0, cards: 0 }, '…and takes nothing from the day of the un-tick');
  tick(); c.setStep('a1', 's1', true);
  check.same(act(c.activity('2026-12-27')), { min: 10, steps: 1, cards: 0 }, 'ticking it again counts for the new day');

  go('2026-12-29', '01:30'); c.setStep('a1', 's4', true);
  check.equal(store.peek('prog-a1').steps.s4.day, '2026-12-28', 'a tick at 01:30 is recorded on the study day before');
  check.equal(c.activity('2026-12-28').steps, 1, '…and counted there');
  check.equal(c.activity('2026-12-29').steps, 0, '…not on the calendar day');

  go('2026-12-31', '22:00'); c.setStep('a1', 's5', true);
  go('2027-01-01', '02:00'); c.setStep('a1', 's6', true);
  check.same(act(c.activity('2026-12-31')), { min: 10, steps: 2, cards: 0 }, 'new-year night: both ticks belong to 31 December');
  go('2027-01-01', '09:00'); c.setStep('b1', 's1', true);
  check.same(act(c.activity('2027-01-01')), { min: 45, steps: 1, cards: 0 }, '1 January gets its own activity');
  check.ok(store.docIds().includes('act-2026') && store.docIds().includes('act-2027'), 'activity is kept in one document per year');
  go('2027-01-02', '09:00'); c.setStep('a1', 's6', false);
  check.same(act(c.activity('2026-12-31')), { min: 5, steps: 1, cards: 0 }, 'un-ticking in the new year reverses the day in the old year');
});

/* ================================================================== progress */
await scenario('progress, stageProgress, phaseProgress, overall', async () => {
  go('2026-12-23');
  const { course: c } = await mini();
  check.same(c.progress('a1'), { done: 0, total: 6, minDone: 0, minTotal: 60, p: 0, status: 'todo' }, 'a fresh module: 0 of 6 steps, todo');
  tick(); c.setStep('a1', 's1', true); tick(); c.setStep('a1', 's2', true);
  check.same(c.progress('a1'), { done: 2, total: 6, minDone: 30, minTotal: 60, p: 0.5, status: 'doing' }, 'two steps in: doing, 30 of 60 minutes');
  check.same(c.stageProgress('a1', 3), { done: 0, total: 2, min: 15 }, 'stage 4 (rebuild) has two steps, none done');
  doAll(c, 'a1');
  check.same(c.progress('a1'), { done: 6, total: 6, minDone: 60, minTotal: 60, p: 1, status: 'done' }, 'all steps ticked: done');
  check.same(c.stageProgress('a1', 3), { done: 2, total: 2, min: 15 }, 'stage 4 is complete');
  check.same(c.progress('a2'), { done: 0, total: 0, minDone: 0, minTotal: 120, p: 0, status: 'todo' }, 'a module without content: no steps, its hours as the total');
  check.same(c.overall(), { minDone: 60, minTotal: 600, coreDone: 60, coreTotal: 420, modsDone: 1, p: 0.1 }, 'overall(): totals over every module; the core path is phases p0..p4');
  check.same(c.phaseProgress('p0'), { minDone: 60, minTotal: 180, p: 60 / 180 }, 'phase 0: 60 of 180 minutes');
  check.same(c.phaseProgress('p5'), { minDone: 0, minTotal: 180, p: 0 }, 'an untouched phase');
  doAll(c, 'b1');
  check.same(c.overall(), { minDone: 180, minTotal: 600, coreDone: 180, coreTotal: 420, modsDone: 2, p: 0.3 }, 'overall() after two finished modules');
  doAll(c, 'b2');
  check.same(c.progress('b2'), { done: 5, total: 5, minDone: 110, minTotal: 110, p: 1, status: 'done' }, 'b2 (steps add up to 110 min for a 2-hour module) is done');
  check.equal(c.phaseProgress('p1').p, 1, '[D04] a phase whose modules are all finished is 100% done');
  check.equal(c.overall().minDone, 300, '[D04] three finished modules of 1 h + 2 h + 2 h count as 300 minutes done of the 600');
  check.equal(c.overall().modsDone, 3, 'three modules are done');
});

await scenario('the real course index: totals and the first module', async () => {
  go('2026-12-23');
  files.clear();
  const { course: c } = await world();
  const ix = c.course.index;
  check.equal(c.order().length, ix.totals.modules, 'every module is in the learning order');
  check.ok(c.order().every((id) => c.mod(id) && ix.phases.some((p) => p.id === c.mod(id).phase && p.mods.includes(id))), 'every module belongs to the phase that lists it');
  check.equal(c.order().filter((id) => c.mod(id).ready).length, ix.totals.ready, 'totals.ready counts the modules that have content');
  check.equal(ix.phases.reduce((a, p) => a + p.hours, 0), ix.totals.hours, 'phase hours add up to the course hours');
  let inSync = true;
  for (const id of c.order().filter((x) => c.mod(x).ready)) {
    const full = await c.loadModule(id);
    const flat = full.stages.flatMap((sg, si) => sg.steps.map((s) => [s.id, si, s.minutes, s.type, s.title]));
    if (canon(flat) !== canon(c.mod(id).steps) || full.cards.length !== c.mod(id).n.cards || !c.mod(id).steps.some((s) => s[1] === 3)) inSync = false;
  }
  check.ok(inSync, 'index.json agrees with every module file (steps, card count) and each module has a rebuild-stage step');
  const p = c.progress('p1m1');
  const inLesson = (await c.loadModule('p1m1')).stages.flatMap((sg) => sg.steps);
  check.same({ total: p.total, minTotal: p.minTotal, status: p.status }, { total: inLesson.length, minTotal: inLesson.reduce((sum, s) => sum + s.minutes, 0), status: 'todo' }, 'p1m1: progress() counts the steps and minutes that the lesson has');
  const o = c.overall();
  check.equal(o.minTotal, ix.totals.hours * 60, 'overall().minTotal is the whole course');
  check.equal(o.coreTotal, ix.phases.filter((ph) => ph.n <= 4).reduce((a, ph) => a + ph.hours, 0) * 60, 'overall().coreTotal is every module of phases 0 to 4');
  check.equal(o.coreTotal, ix.totals.coreHours * 60, '[D12] index.json totals.coreHours is the same core path that overall() and the phase hours add up to');
  const first = c.order()[0];
  const plan = c.nextSteps(45);
  check.same([plan[0].mid, plan[0].sid], [first, c.mod(first).steps[0][0]], 'the first day starts with the first step of the first module');
  check.ok(plan.reduce((a, s) => a + s.minutes, 0) <= 45, 'the steps of a day fit its 45 minutes');
  check.equal(c.currentModule(), first, 'the current module is the first one that has content and is not finished');
  check.equal(c.rebuildMinutes('p1m1'), (await c.loadModule('p1m1')).rebuild.minutes, 'one rebuild of a written module takes the minutes its file says');
  check.equal(c.rebuildMinutes('p1m1'), 45, '…45 for p1m1');
  const unwritten = c.order().find((id) => !c.mod(id).ready);
  check.equal(c.rebuildMinutes(unwritten), rebuildEstimate(c.mod(unwritten).hours), 'one rebuild of a module that is not written yet is estimated from its hours');
  const steps = c.mod('p1m1').steps;
  for (const s of steps.slice(0, -1)) { tick(); c.setStep('p1m1', s[0], true); }
  const open = c.forecast(); // the rebuild step is done, so its first repeat is waiting before and after the last tick
  check.ok(c.rebuildDue('p1m1') && open.mods.p1m1.day > '2026-12-23', 'one step before the end p1m1 still has work left');
  tick(); c.setStep('p1m1', steps.at(-1)[0], true);
  check.equal(c.progress('p1m1').status, 'done', 'p1m1 can be finished');
  const fc = c.forecast();
  check.same(fc.mods.p1m1, { weeks: 0, day: '2026-12-23' }, '[D04] a finished p1m1 has no work left, although the modules before it are open');
  check.same(fc.mods.s1, open.mods.s1, '…and finishing it does not move s1, which comes before it');
  check.same(c.rebuildDue('p1m1'), { mid: 'p1m1', due: plus('2026-12-23', 2), round: 1 }, 'p1m1: the first rebuild repeat is due two days after its rebuild step');
  tick(); c.setCardsOn('p1m1', true);
  const q = await c.buildQueue();
  check.equal(q.length, 6, 'p1m1 has 12 cards; six new ones come on the first day');
  check.equal(c.cardCounts().now, q.length, 'the badge count equals the queue');
  const written = c.order().filter((id) => c.mod(id).ready);
  for (const id of written) doAll(c, id);
  check.ok(written.every((id) => c.progress(id).status === 'done'), 'every written module can be finished');
  check.same(c.nextSteps(45), [], 'nothing is planned when every module with content is finished');
  const next = c.order()[c.order().indexOf(written.at(-1)) + 1];
  check.same([c.currentModule(), c.mod(next).ready], [next, false], '[D09] with every written module finished, "where you are" is the module after the last one, which is not written yet');
});

/* ================================================================== forecast */
// The day numbers here come from simulate() of tools/build-course-plan.py, run on the same minutes, not from the site.
await scenario('forecast: finish dates from the work still left, at the weekly pace', async () => {
  go('2026-12-23');
  const { course: c } = await mini();
  const daysTo = (f, from = '2026-12-23') => c.order().map((id) => (real.Date.parse(f.mods[id].day) - real.Date.parse(from)) / DAY);
  let f = c.forecast();
  check.equal(f.perWeek, 285, 'default pace is 285 minutes a week');
  check.same(daysTo(f), [1, 4, 7, 12, 18], 'dates: each module\'s hours in learning order, after the repeats that fall due on the way');
  check.same(c.order().map((id) => f.mods[id].weeks), [1, 4, 7, 12, 18].map((n) => n / 7), 'weeks = those days over 7');
  check.same([f.phases.p0, f.phases.p1, f.phases.p5, f.end], [f.mods.a2, f.mods.b2, f.mods.z1, f.mods.z1], 'in order, a phase ends with its last module and the course with the last module');
  tick(); c.setSettings({ minutes: 75 });
  f = c.forecast();
  check.equal(f.perWeek, 390, '75 minutes a day is 390 minutes of module work a week');
  check.same(daysTo(f), [0, 3, 5, 8, 12], 'at 60 minutes of module work a day the dates are 0, 3, 5, 8 and 12 days away');
  check.same(daysTo(c.forecast({ ...c.settings(), minutes: 135 })), [0, 1, 2, 3, 5], 'forecast() takes another pace than the saved one: twice the minutes, sooner dates');
  tick(); c.setStep('a1', 's1', true); tick(); c.setStep('a1', 's2', true);
  f = c.forecast();
  check.same(daysTo(f), [0, 2, 4, 8, 12], 'done minutes come off the module and off what comes after it');
  doAll(c, 'a1');
  f = c.forecast();
  check.same(f.mods.a1, { weeks: 0, day: '2026-12-23' }, 'a finished module has no work left, so its date is today');
  check.same(daysTo(f), [0, 1, 4, 7, 11], 'the next module is ready tomorrow');
  check.same(c.forecast(c.settings(), '2027-03-01').mods.a1, { weeks: 0, day: '2027-03-01' }, 'forecast() can be asked for another day');
  tick(); c.setSettings({ start: '2027-02-01' });
  f = c.forecast();
  check.same([f.mods.a2, f.mods.a1], [{ weeks: 2 / 7, day: '2027-02-03' }, { weeks: 0, day: '2026-12-23' }], 'a start date in the future moves every date of open work; a finished module stays finished');
  tick(); c.setSettings({ start: '2026-11-01' });
  check.same(daysTo(c.forecast()), [0, 1, 4, 7, 11], 'a start date in the past counts from today');
  go('2026-12-30');
  check.same(daysTo(c.forecast(), '2026-12-30'), [0, 2, 4, 7, 11], 'a week without work moves the dates by a week, and the repeat that is overdue by now comes first');
  doAll(c, 'b1'); doAll(c, 'b2');
  f = c.forecast();
  check.same([f.mods.b1, f.mods.b2], [{ weeks: 0, day: '2026-12-30' }, { weeks: 0, day: '2026-12-30' }], '[D04] b1 and b2 (110 step-minutes for a 2-hour module) are finished: no work is left in them, although a2 before them is open');
  check.same([f.mods.a2.day, f.phases.p0.day, f.phases.p1.day], [plus('2026-12-30', 2), plus('2026-12-30', 2), '2026-12-30'], '…only a2 is left before z1');
  check.same(f.end, { weeks: 6 / 7, day: plus('2026-12-30', 6) }, '[D04] what is left of the course is a2 + z1 and the repeats that fall due before z1 ends');
});

await scenario('forecast: the learner\'s own repeats, and modules finished out of order', async () => {
  go('2026-12-23');
  const { course: c } = await mini();
  const daysTo = () => { const f = c.forecast({ ...c.settings(), minutes: 45 }); return c.order().map((id) => (real.Date.parse(f.mods[id].day) - real.Date.parse('2026-12-23')) / DAY); };
  doAll(c, 'a1');
  check.same(daysTo(), [0, 4, 10, 17, 26], 'the rebuild of a1 that is due in two days takes its 15 minutes before new work');
  tick(); c.addQuizAttempt('a1', { score: 1, total: 2 });
  check.same(daysTo(), [0, 4, 10, 18, 26], 'its quiz comes back in a week and takes 15 more');
  const other = (await mini()).course;
  tick(); other.setSettings({ minutes: 75 });
  doAll(other, 'b2');
  const f = other.forecast();
  check.same([f.mods.b1.day, f.mods.b2.day, f.phases.p1], [plus('2026-12-23', 5), '2026-12-23', f.mods.b1], 'a phase whose last module is finished still ends with the module that is open');
  doAll(other, 'a1'); doAll(other, 'b1');
  check.same(other.forecast().phases.p1, { weeks: 0, day: '2026-12-23' }, 'a phase with nothing left ends today');
});

await scenario('forecast: which repeat is waiting, when the quiz comes back, and the end of the course', async () => {
  go('2026-12-23');
  const { course: c } = await mini();
  const daysTo = (x, minutes, from) => { const f = x.forecast({ ...x.settings(), minutes }); return x.order().map((id) => (real.Date.parse(f.mods[id].day) - real.Date.parse(from)) / DAY); };
  // The last repeat brings no other one. Taken for the first, it would bring three more, and later dates.
  go('2026-12-01'); doAll(c, 'a1');
  for (const day of ['2026-12-03', '2026-12-10', '2027-01-09']) { go(day); c.addRebuild('a1', true); }
  go('2027-04-09');
  check.equal(c.rebuildDue('a1').round, 4, 'a1 waits for its fourth and last repeat');
  check.same(daysTo(c, 45, '2027-04-09'), [0, 4, 9, 17, 25], 'the round of a waiting rebuild counts: a first repeat would give 0, 4, 10, 17 and 26');

  // A quiz that is due on day 3 takes its minutes before a1 ends; one that is due on day 4 does not.
  const waits = async (day) => { go(day); const w = (await mini()).course; w.addQuizAttempt('b1', { score: 1, total: 2 }); go('2026-12-23'); return daysTo(w, 30, '2026-12-23'); };
  check.same([await waits('2026-12-19'), await waits('2026-12-20')], [[4, 17, 30, 45, 65], [3, 17, 30, 45, 65]], 'the due day of a waiting quiz counts');

  // The last module of the course done, an earlier one open: the course ends with the open one.
  go('2026-12-23');
  const index = MINI();
  index.order = ['a2', 'a1', 'b1', 'b2']; // b2 is last, and written
  index.phases.pop();
  const last = (await mini({ index })).course;
  doAll(last, 'b2');
  const f = last.forecast();
  check.ok(f.mods.b2.day === '2026-12-23' && f.mods.b1.day > '2026-12-23', 'the last module is finished, the one before it is not');
  check.same(f.end, f.mods.b1, 'the end of the course is the latest end of all modules');
});

await scenario('activity: a repeat rebuild and the delayed quiz count towards the minutes of the week', async () => {
  go('2026-12-01');
  const { course: c } = await mini();
  const min = (day) => c.activity(day).min;
  c.addRebuild('a1', true, ''); tick();
  check.equal(min('2026-12-01'), 0, 'a rebuild logged before the schedule has started is the step itself, which counts when it is ticked');
  doAll(c, 'a1');
  check.equal(min('2026-12-01'), 60, 'the first pass: the minutes of its steps');
  tick(); c.addRebuild('a1', true, ''); tick(); c.addQuizAttempt('a1', { score: 1, total: 2 });
  check.equal(min('2026-12-01'), 60, 'on the day of the first pass the rebuild and the first quiz are not counted twice');
  go('2026-12-03');
  c.addRebuild('a1', false, 'stuck'); tick(); c.addRebuild('a1', true, '');
  check.same(act(c.activity('2026-12-03')), { min: 15, steps: 0, cards: 0 }, 'a repeat counts its minutes, once a day, also when it did not work out');
  check.equal(c.streak('2026-12-03'), 1, 'and makes the day a study day');
  go('2026-12-05'); c.addQuizAttempt('a1', { score: 2, total: 2 });
  check.equal(min('2026-12-05'), 0, 'a quiz taken again before its day is practice, not the repeat');
  go('2026-12-08'); c.addQuizAttempt('a1', { score: 2, total: 2 }); tick(); c.addQuizAttempt('a1', { score: 2, total: 2 });
  check.equal(min('2026-12-08'), 15, 'the delayed quiz counts 15 minutes, once');
});

await scenario('stepsDoneOn: what was ticked on a day, in learning order', async () => {
  go('2026-12-01');
  const { course: c } = await mini();
  c.setStep('b1', 's1', true); tick(); c.setStep('a1', 's2', true);
  go('2026-12-02'); c.setStep('a1', 's1', true);
  check.same(c.stepsDoneOn('2026-12-01').map((s) => `${s.mid}:${s.sid}`), ['a1:s2', 'b1:s1'], 'only the steps of that day');
  check.same(c.stepsDoneOn('2026-12-02'), [{ mid: 'a1', sid: 's1', stage: 0, minutes: 10, type: 'setup', title: 's1 title' }], 'in the shape of nextSteps');
  c.setStep('a1', 's1', false);
  check.same(c.stepsDoneOn('2026-12-02'), [], 'a tick taken back is not listed');
});

await scenario('words for a due day and for a span of time', async () => {
  const { core } = await mini();
  check.same(['2026-12-20', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-28'].map((d) => core.dueLabel(d, '2026-12-23')), ['3 दिन से बाक़ी', '1 दिन से बाक़ी', 'आज', 'कल', '5 दिन बाद'], '[V32] dueLabel: overdue, today, coming');
  check.same([0.2, 1, 1.6, 6, 7, 40, 77, 79, 104, 208].map(core.fmtSpan), ['लगभग 1 हफ़्ता', 'लगभग 1 हफ़्ता', 'लगभग 2 हफ़्ते', 'लगभग 6 हफ़्ते', 'लगभग 2 महीने', 'लगभग 9 महीने', 'लगभग 18 महीने', 'लगभग 1.5 साल', 'लगभग 2 साल', 'लगभग 4 साल'], 'fmtSpan: one week is a हफ़्ता, two are हफ़्ते; months start at two, years at one and a half');
});

await scenario('forecast: whole days, exactly', async () => {
  go('2026-12-23');
  files.clear();
  const { course: c, core } = await world();
  const b = JSON.parse(fs.readFileSync(new URL('./fixtures/forecast-reference.json', import.meta.url))).paces.find((p) => p.key === 'B');
  const f = c.forecast({ ...c.settings(), minutes: 60, days: 7, weekend: 2 });
  check.equal(f.perWeek, 405, 'an hour a day and two hours at the weekend: 405 minutes of module work a week');
  check.equal(core.diffDays('2026-12-23', f.phases.p4.day), b.finish.p4m10, '[D10] the end of phase 4 is the day the course plan gives for this pace');
  check.same(Object.fromEntries(c.order().map((id) => [id, core.diffDays('2026-12-23', f.mods[id].day)])), b.finish, '…and so is the date of every module');
});

/* ================================================================== nextSteps */
await scenario('nextSteps: the next undone steps, in learning order, to fill the budget', async () => {
  go('2026-12-23');
  const { course: c } = await mini();
  const ids = (list) => list.map((s) => `${s.mid}:${s.sid}`);
  check.same(ids(c.nextSteps(45)), ['a1:s1', 'a1:s2', 'a1:s3'], 'budget 45: 10 + 20 + 10 fit, the next 10 would go over');
  check.same(c.nextSteps(45)[0], { mid: 'a1', sid: 's1', stage: 0, minutes: 10, type: 'setup', title: 's1 title' }, 'each item says module, step, stage, minutes, type and title');
  check.same(ids(c.nextSteps(50)), ['a1:s1', 'a1:s2', 'a1:s3', 'a1:s4'], 'budget 50 is filled exactly by four steps');
  check.equal(c.nextSteps(1000).length, 4, 'at most four steps by default');
  check.equal(c.nextSteps(1000, 2).length, 2, 'at most `max` steps');
  check.same(ids(c.nextSteps(1000, 10)), ['a1:s1', 'a1:s2', 'a1:s3', 'a1:s4', 'a1:s5', 'a1:s6', 'b1:s1', 'b1:s2', 'b1:s3', 'b1:s4'], 'after a1 it goes on to b1: a2 has no content and is skipped');
  check.same(ids(c.nextSteps(5)), ['a1:s1'], 'a budget smaller than the first step still returns that step');
  check.same(ids(c.nextSteps(10, 1)), ['a1:s1'], 'the 15-minute day: one step');
  tick(); c.setStep('a1', 's1', true); tick(); c.setStep('a1', 's3', true);
  check.same(ids(c.nextSteps(45)), ['a1:s2', 'a1:s4', 'a1:s5', 'a1:s6'], 'done steps are skipped; a skipped earlier step comes first');
  doAll(c, 'a1');
  check.same(ids(c.nextSteps(45)), ['b1:s1'], 'a 45-minute step fills a 45-minute budget on its own');
  check.same(ids(c.nextSteps(20)), ['b1:s1'], 'never nothing while something is undone');
  check.equal(c.currentModule(), 'b1', 'the current module moves on to the next one with content');
  doAll(c, 'b1'); doAll(c, 'b2');
  check.same(c.nextSteps(45), [], 'everything with content is finished: nothing to plan');
  check.ok(c.currentModule() !== 'a1', '[D09] with every available module finished, the current module is not the first (finished) module of the course', `got ${c.currentModule()}`);
});

/* ================================================================== rebuild schedule */
await scenario('rebuild schedule: 2, 7, 30, 90 days, each from the last successful rebuild', async () => {
  go('2026-12-01', '10:00');
  const { course: c } = await mini();
  check.same(c.REBUILD_GAPS, [2, 7, 30, 90], 'the gaps are 2, 7, 30 and 90 days');
  check.equal(c.rebuildDue('a1'), null, 'nothing is due before the rebuild stage is done');
  for (const s of ['s1', 's2', 's3', 's4']) { tick(); c.setStep('a1', s, true); }
  check.equal(c.rebuildDue('a1'), null, 'one of the two rebuild-stage steps is not enough');
  tick(); c.addRebuild('a1', true, 'tried early');
  check.equal(c.rebuildDue('a1'), null, 'a rebuild logged before the stage is finished does not start the schedule');
  go('2026-12-02', '21:00'); c.setStep('a1', 's5', true);
  check.same(c.rebuildDue('a1'), { mid: 'a1', due: '2026-12-04', round: 1 }, 'all rebuild-stage steps ticked: first repeat two days after the latest tick (the early log does not count)');
  check.same(c.dueWork('2026-12-03').rebuilds, [{ mid: 'a1', due: '2026-12-04', round: 1 }], 'dueWork lists it before it is due');
  check.same(c.dueWork('2026-12-03').rebuildsNow, [], '…but not as due now');
  check.same(c.dueWork('2026-12-04').rebuildsNow, [{ mid: 'a1', due: '2026-12-04', round: 1 }], 'on the day it is due now');
  go('2026-12-04', '20:00'); c.addRebuild('a1', false, 'stuck at the dataloaders');
  check.same(c.rebuildDue('a1'), { mid: 'a1', due: '2026-12-04', round: 1 }, 'a failed rebuild does not advance the schedule');
  go('2026-12-05', '20:00'); c.addRebuild('a1', true, '');
  check.same(c.rebuildDue('a1'), { mid: 'a1', due: '2026-12-12', round: 2 }, 'first success: the next repeat is 7 days after it');
  go('2026-12-14', '20:00'); c.addRebuild('a1', true, 'late');
  check.same(c.rebuildDue('a1'), { mid: 'a1', due: '2027-01-13', round: 3 }, 'second success (two days late): 30 days counted from the day it was done');
  go('2027-01-13', '20:00'); c.addRebuild('a1', false, ''); tick(); c.addRebuild('a1', true, '');
  check.same(c.rebuildDue('a1'), { mid: 'a1', due: '2027-04-13', round: 4 }, 'third success: 90 days');
  check.equal(c.dueWork('2027-04-12').rebuildsNow.length, 0, 'not due the day before');
  go('2027-04-14', '01:00'); c.addRebuild('a1', true, 'done at night');
  check.equal(c.rebuildDue('a1'), null, 'after four successful repeats nothing is due');
  const log = c.rebuilds('a1');
  check.same(log.map((r) => r.ok), [1, 0, 1, 1, 0, 1, 1], 'the log keeps every attempt, oldest first');
  check.same(log.map((r) => r.day), ['2026-12-01', '2026-12-04', '2026-12-05', '2026-12-14', '2027-01-13', '2027-01-13', '2027-04-13'], 'each attempt is on its study day (01:00 counts for the day before)');
  check.equal(log[1].note, 'stuck at the dataloaders', 'the note is kept');
  check.equal(c.checkpoint('a1'), null, 'no checkpoint result before one is recorded');
  tick(); c.setCheckpoint('a1', true);
  check.same(c.checkpoint('a1'), { u: clock.now, pass: 1, day: '2027-04-13' }, 'a passed checkpoint is recorded with its study day');
  tick(); c.setCheckpoint('a1', false);
  check.equal(c.checkpoint('a1').pass, 0, 'a checkpoint can be taken back');
  check.same(c.dueWork('2027-06-01').rebuilds, [], 'a finished schedule is not listed any more');
  tick(); c.setStep('a1', 's5', false);
  check.equal(c.rebuildDue('a1'), null, 'un-ticking a rebuild-stage step stops the schedule');
});

await scenario('rebuild schedule: logging the first build itself is not one of the four repeats', async () => {
  // The Rebuild tab of a module always shows "आज का rebuild" with a "पूरा बन गया" button, also on the day of the first
  // build, and says: after the first time, four more times at gaps of 2, 7, 30 and 90 days.
  go('2026-12-01', '10:00');
  const { course: c } = await mini();
  for (const s of ['s1', 's2', 's3', 's4', 's5']) { tick(); c.setStep('a1', s, true); }
  tick(); c.addRebuild('a1', true, 'my first build');
  check.same(c.rebuildDue('a1'), { mid: 'a1', due: '2026-12-03', round: 1 }, '[D13] steps ticked, then the build logged on the same day: the first repeat is still due 2 days later');
  const { course: c2 } = await mini();
  for (const s of ['s1', 's2', 's3']) { tick(); c2.setStep('a1', s, true); }
  tick(); c2.addRebuild('a1', true, 'my first build');
  for (const s of ['s4', 's5']) { tick(); c2.setStep('a1', s, true); }
  check.same(c2.rebuildDue('a1'), { mid: 'a1', due: '2026-12-03', round: 1 }, '[D13] the build logged before the last rebuild-stage step was ticked, same day: it is not a repeat either');
  const { course: c3 } = await mini();
  for (const s of ['s1', 's2', 's3', 's4', 's5']) { tick(); c3.setStep('a1', s, true); }
  go('2026-12-02', '10:00'); c3.addRebuild('a1', true, 'a day early');
  check.same(c3.rebuildDue('a1'), { mid: 'a1', due: '2026-12-09', round: 2 }, 'a repeat done a day early does count, and the next gap runs from the day it was done');
  tick(); c3.addRebuild('a1', true, 'pressed twice');
  check.same(c3.rebuildDue('a1'), { mid: 'a1', due: '2026-12-09', round: 2 }, 'a second success on the same day is not a second round: the 7-day repeat is not skipped');
  go('2026-12-09', '10:00'); c3.addRebuild('a1', true, '');
  check.same(c3.rebuildDue('a1'), { mid: 'a1', due: '2027-01-08', round: 3 }, 'the next day with a success is the second round');
});

await scenario('repeatsDoneOn: the repeats of a day, not the first pass', async () => {
  go('2026-12-01', '10:00');
  const { course: c } = await mini();
  doAll(c, 'a1');
  tick(); c.addRebuild('a1', true, ''); tick(); c.addQuizAttempt('a1', { score: 1, total: 2 });
  check.same(c.repeatsDoneOn('2026-12-01'), { rebuilds: [], quizzes: [] }, 'the first build and the first quiz are steps of the module');
  go('2026-12-03'); c.addRebuild('a1', false, 'stuck');
  check.same(c.repeatsDoneOn('2026-12-03'), { rebuilds: [{ mid: 'a1', ok: false }], quizzes: [] }, 'a rebuild that got stuck was worked on');
  tick(); c.addRebuild('a1', true, ''); tick(); c.addQuizAttempt('a1', { score: 1, total: 2 });
  check.same(c.repeatsDoneOn('2026-12-03'), { rebuilds: [{ mid: 'a1', ok: true }], quizzes: [] }, 'one entry a day, and a quiz before its day is practice');
  go('2026-12-09'); c.addQuizAttempt('a1', { score: 2, total: 2 });
  check.same([c.repeatsDoneOn('2026-12-09').quizzes, c.repeatsDoneOn('2026-12-03').quizzes], [['a1'], []], 'the delayed quiz belongs to the day it was taken');
  go('2026-12-10'); c.addQuizAttempt('a1', { score: 2, total: 2 });
  check.same(c.repeatsDoneOn('2026-12-10').quizzes, [], 'a quiz after that is practice again');
});

await scenario('dueWork: every module, soonest first', async () => {
  go('2026-11-30', '10:00');
  const { course: c } = await mini();
  c.setStep('b2', 's4', true);
  go('2026-12-01', '10:00'); c.setStep('b1', 's4', true);
  go('2026-12-02', '10:00'); c.setStep('a1', 's4', true); tick(); c.setStep('a1', 's5', true);
  check.same(c.dueWork('2026-12-03').rebuilds.map((r) => `${r.mid} ${r.due}`), ['b2 2026-12-02', 'b1 2026-12-03', 'a1 2026-12-04'], 'rebuilds are sorted by due date, not by course order');
  check.same(c.dueWork('2026-12-03').rebuildsNow.map((r) => r.mid), ['b2', 'b1'], 'due now: everything due today or earlier');
  tick(); c.addQuizAttempt('b1', { score: 1, total: 2, wrong: ['q1'] });
  go('2026-12-03', '10:00'); c.addQuizAttempt('a1', { score: 2, total: 2, wrong: [] });
  check.same(c.dueWork('2026-12-09').quizzes.map((q) => `${q.mid} ${q.due}`), ['b1 2026-12-09', 'a1 2026-12-10'], 'quizzes are sorted by due date');
  check.same(c.dueWork('2026-12-09').quizzesNow.map((q) => q.mid), ['b1'], 'only the quiz that is due is due now');
  go('2026-12-09', '10:00');
  check.same(c.dueWork().quizzesNow.map((q) => q.mid), ['b1'], 'dueWork() without a date means today');
});

/* ================================================================== delayed quiz */
await scenario('delayed quiz: due again 7 days after the first attempt', async () => {
  go('2026-12-01', '10:00');
  const { course: c } = await mini();
  check.equal(c.quizDue('a1'), null, 'no attempt, nothing due');
  check.same(c.quizAttempts('a1'), [], 'no attempts yet');
  c.addQuizAttempt('a1', { score: 6, total: 8, wrong: ['q2', 'q5'] });
  check.same(c.quizAttempts('a1'), [{ t: clock.now, u: clock.now, day: '2026-12-01', score: 6, total: 8, wrong: ['q2', 'q5'] }], 'an attempt keeps its time, study day and result');
  check.same(c.quizDue('a1'), { mid: 'a1', due: '2026-12-08' }, 'due seven days after the first attempt');
  go('2026-12-04', '10:00'); c.addQuizAttempt('a1', { score: 8, total: 8, wrong: [] });
  check.same(c.quizDue('a1'), { mid: 'a1', due: '2026-12-08' }, 'a second attempt before the due day does not count as the delayed quiz');
  check.same(c.dueWork('2026-12-07').quizzesNow, [], 'not due on day 6');
  check.same(c.dueWork('2026-12-08').quizzesNow, [{ mid: 'a1', due: '2026-12-08' }], 'due on day 7');
  check.same(c.dueWork('2026-12-20').quizzesNow, [{ mid: 'a1', due: '2026-12-08' }], 'it stays due until it is taken');
  go('2026-12-10', '10:00'); c.addQuizAttempt('a1', { score: 7, total: 8, wrong: ['q5'] });
  check.equal(c.quizDue('a1'), null, 'an attempt on or after the due day settles it');
  check.same(c.quizAttempts('a1').map((a) => a.day), ['2026-12-01', '2026-12-04', '2026-12-10'], 'attempts are listed oldest first');
  go('2026-12-21', '01:00'); c.addQuizAttempt('b1', { score: 1, total: 2, wrong: ['q1'] });
  check.same(c.quizDue('b1'), { mid: 'b1', due: '2026-12-27' }, 'a first attempt at 01:00 counts from the study day before');
  go('2026-12-27', '23:00'); c.addQuizAttempt('b1', { score: 2, total: 2, wrong: [] });
  check.equal(c.quizDue('b1'), null, 'an attempt exactly on the due day settles it');
});

/* ================================================================== cards */
await scenario('cards: switched on per module, capped new cards, FSRS scheduling', async () => {
  go('2026-12-01', '10:00');
  const { course: c, core, srs } = await mini();
  const agree = async (label) => {
    const cc = c.cardCounts();
    const q = await c.buildQueue();
    check.equal(cc.now, q.length, `${label}: cardCounts().now equals the length of the queue`);
    check.equal(`${cc.due} due + ${cc.freshToday} new`, `${q.filter((x) => x.st && x.st.s).length} due + ${q.filter((x) => !(x.st && x.st.s)).length} new`, `${label}: the same split into due and new`);
    return { cc, q };
  };
  let { cc, q } = await agree('nothing switched on');
  check.same([cc.now, cc.total, q.length], [0, 0, 0], 'no cards are in revision before a module is switched on');
  tick(); c.setCardsOn('b1', true);
  check.equal(c.cardsOn('b1'), true, 'setCardsOn(…, true) switches a module\'s cards on');
  ({ cc, q } = await agree('b1 switched on'));
  check.same(cc, { due: 0, fresh: 8, freshToday: 6, total: 8, learned: 0, now: 6 }, 'eight cards, six may be introduced today');
  check.same(q.map((x) => x.key), ['b1:k1', 'b1:k2', 'b1:k3', 'b1:k4', 'b1:k5', 'b1:k6'], 'the queue holds the first six, in the module\'s order');
  check.same(q[0], { key: 'b1:k1', mid: 'b1', kid: 'k1', front: 'b1 front 1', back: 'b1 back 1', from: 'B one', st: null }, 'a queue item carries the card text and where it is from');
  const tn = core.dayNum('2026-12-01');
  tick();
  const r1 = c.rateCard(q[0], 3);
  check.same(r1, srs.review(null, 3, tn), 'rateCard returns what FSRS says for a new card rated good');
  check.same([r1.ivl, r1.due - tn, r1.reps, r1.lapses], [3, 3, 1, 0], 'a new card rated good comes back in 3 days');
  check.same(c.cardState('b1', 'k1'), { ...r1, first: tn, u: clock.now }, 'the card\'s memory state is stored with the day it was first seen');
  tick();
  const r2 = c.rateCard(q[1], 1);
  check.same([r2.ivl, r2.lapses], [1, 0], 'a new card rated again comes back tomorrow and is not a lapse');
  check.equal(c.activity('2026-12-01').cards, 2, 'each rating is one card of activity');
  ({ cc, q } = await agree('two rated'));
  check.same(cc, { due: 0, fresh: 6, freshToday: 4, total: 8, learned: 2, now: 4 }, 'two learned, four more new ones allowed today');
  for (const item of q) { tick(); c.rateCard(item, 3); }
  ({ cc, q } = await agree('six rated'));
  check.same(cc, { due: 0, fresh: 2, freshToday: 0, total: 8, learned: 6, now: 0 }, 'the daily cap of six new cards is reached; two stay for tomorrow');
  check.equal(c.activity('2026-12-01').cards, 6, 'six cards of activity today');

  go('2026-12-02', '10:00');
  ({ cc, q } = await agree('next day'));
  check.same(q.map((x) => x.key), ['b1:k2', 'b1:k7', 'b1:k8'], 'next day: the card rated again is due, then the two remaining new cards');
  const before = c.cardState('b1', 'k2');
  tick();
  const r3 = c.rateCard(q[0], 3);
  check.same(r3, srs.review(before, 3, tn + 1), 'a second review is scheduled from the stored state and one elapsed day');
  check.same([r3.reps, c.cardState('b1', 'k2').first], [2, tn], 'reps go up; the first-seen day stays');
  tick(); c.rateCard(q[1], 4); tick(); c.rateCard(q[2], 2);
  ({ cc, q } = await agree('day two finished'));
  check.equal(cc.now, 0, 'nothing left on day two');

  go('2026-12-04', '10:00');
  ({ cc, q } = await agree('day four'));
  const dueIds = ['k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'k7', 'k8'].filter((k) => c.cardState('b1', k).due <= tn + 3);
  check.same(q.map((x) => x.kid).sort(), dueIds.sort(), 'due cards are exactly those whose due day is today or earlier');
  check.ok(dueIds.includes('k1') && !dueIds.includes('k7'), 'the cards rated good on day one are due on day four; the one rated easy is not');
  check.ok(q.every((x, i) => i === 0 || q[i - 1].st.due <= x.st.due), 'the most overdue card comes first');
  check.same([c.cardState('b1', 'k7').ivl, c.dueDay(c.cardState('b1', 'k7'))], [16, '2026-12-18'], 'a new card rated easy on 2 December comes back 16 days later; dueDay() gives the date');

  go('2027-06-01', '10:00');
  ({ cc, q } = await agree('six months later'));
  check.same([cc.due, q.length], [8, 8], 'due cards are never capped: all eight are waiting');
  tick(); c.rateCard(q[0], 1);
  check.equal(c.cardState('b1', q[0].kid).lapses, 1, 'forgetting a learned card is a lapse');

  tick(); c.setCardsOn('b1', false);
  ({ cc, q } = await agree('switched off'));
  check.same([cc.now, cc.total, q.length], [0, 0, 0], 'switching a module off takes its cards out of revision');
  check.ok(c.cardState('b1', 'k3') && c.cardState('b1', 'k3').s > 0, '…but keeps what was learned');
  tick(); c.setCardsOn('b1', true);
  ({ cc, q } = await agree('switched on again'));
  check.equal(cc.due, 7, 'switching it on again brings the due cards back');

  tick(); c.setSettings({ newCards: 2 }); tick(); c.setCardsOn('a1', true); tick(); c.setCardsOn('a2', true);
  ({ cc, q } = await agree('second module, cap of two'));
  check.same(q.filter((x) => !x.st).map((x) => x.key), ['a1:k1', 'a1:k2'], 'the cap follows the setting; a module without content is ignored');
  check.equal(cc.total, 11, 'total counts the cards of the modules that are on and have content');
});

await scenario('module files: loaded once, retried after a failure', async () => {
  go('2026-12-01', '10:00');
  const { course: c } = await mini();
  files.delete('data/modules/b2.json');
  check.equal(await c.loadModule('b2').then(() => 'loaded', () => 'failed'), 'failed', 'a module file that cannot be fetched rejects');
  files.set('data/modules/b2.json', { id: 'b2', cards: cardsOf('b2', 2) });
  check.equal(await c.loadModule('b2').then((m) => m.cards.length, () => 'failed'), 2, 'the next call tries again instead of remembering the failure');
  check.equal(c.loadModule('b2'), c.loadModule('b2'), 'a loaded module is cached');
});

await scenario('cards: the badge and the queue agree after a module\'s card list changes', async () => {
  go('2026-12-01', '10:00');
  const A = await mini();
  A.course.setCardsOn('b2', true);
  for (const item of await A.course.buildQueue()) { tick(); A.course.rateCard(item, 3); }
  const backup = JSON.stringify(A.store.exportAll());
  // the course is updated: card k2 of b2 is dropped
  const ix = MINI(); ix.modules.b2.n.cards = 1; ix.modules.b2.cardIds = ['k1'];
  miniFiles(); files.set('data/modules/b2.json', { id: 'b2', cards: cardsOf('b2', 1) });
  go('2026-12-10', '10:00');
  const B = await world({ index: ix });
  B.store.importAll(JSON.parse(backup));
  const q = await B.course.buildQueue();
  const cc = B.course.cardCounts();
  check.same(q.map((x) => x.key), ['b2:k1'], 'the queue shows the one card that still exists');
  check.equal(cc.now, q.length, '[D07] the badge does not count a card that the queue can never show');
});

await scenario('own cards: create, review, edit, delete', async () => {
  go('2026-12-01', '10:00');
  const { course: c, core, store } = await mini();
  c.saveOwnCard('c1', 'front 1', 'back 1', 'a1'); tick(); c.saveOwnCard('c2', 'front 2', 'back 2', '');
  check.same(c.ownCards().map((x) => [x.id, x.front, x.back, x.mod, x.del]), [['c1', 'front 1', 'back 1', 'a1', 0], ['c2', 'front 2', 'back 2', '', 0]], 'own cards are listed with their text and module');
  let q = await c.buildQueue();
  check.same(q.map((x) => [x.key, x.own, x.from, x.st]), [['own:c1', 'c1', 'A one', null], ['own:c2', 'c2', 'आपका अपना card', null]], 'own cards are in revision without switching anything on');
  check.same(c.cardCounts(), { due: 0, fresh: 2, freshToday: 2, total: 2, learned: 0, now: 2 }, 'they are counted as new cards');
  const tn = core.dayNum('2026-12-01');
  tick(); const r = c.rateCard(q[0], 4);
  const saved1 = c.ownCards().find((x) => x.id === 'c1');
  check.same([saved1.front, saved1.s, saved1.due, saved1.first, saved1.reps], ['front 1', r.s, tn + r.ivl, tn, 1], 'a review stores the schedule next to the card\'s text');
  check.equal(c.activity('2026-12-01').cards, 1, 'reviewing an own card is activity too');
  tick(); c.saveOwnCard('c1', 'front 1 (better)', 'back 1 (better)');
  const edited = c.ownCards().find((x) => x.id === 'c1');
  check.same([edited.front, edited.back, edited.mod, edited.s, edited.due], ['front 1 (better)', 'back 1 (better)', 'a1', r.s, tn + r.ivl], 'editing the text keeps the module and the schedule');
  check.equal((await c.buildQueue()).length, c.cardCounts().now, 'badge and queue agree with own cards');
  tick(); c.setCardsOn('b1', true);
  check.same([c.cardCounts().freshToday, (await c.buildQueue()).length], [5, 5], 'own cards share the daily cap of new cards with module cards (one introduced, five to go)');
  const old = JSON.stringify(store.exportAll());
  tick(); c.deleteOwnCard('c2');
  check.same(c.ownCards().map((x) => x.id), ['c1'], 'a deleted card is gone from the list');
  check.ok(!(await c.buildQueue()).some((x) => x.own === 'c2'), '…and from the queue');
  check.same(store.peek('own-cards-2026-12').cards.c2, { u: clock.now, del: 1 }, 'a delete is kept as a record, so that it can win against older copies');
  tick(); c.rateCard({ key: 'own:c2', own: 'c2', st: null }, 3);
  check.ok(!c.ownCards().some((x) => x.id === 'c2'), 'rating a card from an old queue after it was deleted does not bring it back');
  tick(); store.importAll(JSON.parse(old));
  check.ok(!c.ownCards().some((x) => x.id === 'c2'), 'merging an older copy does not bring a deleted card back');
  check.same(c.ownCards().map((x) => x.id), ['c1'], '[D01] …and no other card appears either');
  tick(); c.setCardsOn('b1', false);
  go('2026-12-02', '10:00');
  q = await c.buildQueue();
  check.same(q.map((x) => x.key), [], '[D01] the next day the queue is empty (the one own card is not due yet): no card without text turns up');
});

/* ================================================================== journal */
await scenario('journal: create, list newest first, edit, delete', async () => {
  go('2026-11-30', '22:00');
  const { course: c, store } = await mini();
  const id1 = c.saveEntry({ text: 'first', mod: 'a1' });
  go('2026-12-01', '01:00');
  const id2 = c.saveEntry({ kind: 'error', text: 'late night', cause: 'typo', fix: 'read the traceback' });
  const t2 = clock.now;
  go('2026-12-01', '09:00');
  const id3 = c.saveEntry({ text: 'third' });
  let list = c.journalEntries();
  check.same(list.map((e) => e.id), [id3, id2, id1], 'entries are listed newest first');
  check.same(list[1], { id: id2, doc: 'journal-2026-11', u: t2, t: t2, day: '2026-11-30', kind: 'error', text: 'late night', mod: '', cause: 'typo', fix: 'read the traceback', del: 0 }, 'an entry keeps its time, study day, kind, text, cause and fix');
  check.same([list[0].kind, list[0].mod, list[0].cause, list[0].fix, list[0].doc], ['note', '', '', '', 'journal-2026-12'], 'defaults: a note, in the document of its month');
  check.same([Object.keys(store.peek('journal-2026-11').entries).length, Object.keys(store.peek('journal-2026-12').entries).length], [2, 1], 'one document per month of study days (01:00 on the 1st belongs to the month before)');
  tick(); const again = c.saveEntry({ ...list[1], text: 'late night (edited)' });
  list = c.journalEntries();
  check.same([again, list.length, list[1].text, list[1].t, list[1].doc], [id2, 3, 'late night (edited)', t2, 'journal-2026-11'], 'saving an entry with its id edits it in place');
  const old = JSON.stringify(store.exportAll());
  tick(); c.deleteEntry(list[0]);
  check.same(c.journalEntries().map((e) => e.id), [id2, id1], 'a deleted entry is gone');
  tick(); store.importAll(JSON.parse(old));
  check.ok(!c.journalEntries().some((e) => e.id === id3), 'merging an older copy does not bring a deleted entry back');
  check.same(c.journalEntries().map((e) => e.id), [id2, id1], '[D01] …and no other entry appears either');
});

/* ================================================================== merge */
await scenario('store.merge: newer record wins, maps merge key by key', async () => {
  const { store } = await world({ boot: false });
  const m = store.merge;
  check.same(m(undefined, { u: 1, d: 1 }), { u: 1, d: 1 }, 'merge(undefined, b) is b');
  check.same(m({ u: 1, d: 1 }, undefined), { u: 1, d: 1 }, 'merge(a, undefined) is a');
  const older = { u: 5, d: 1, day: '2026-12-01' }, newer = { u: 7, d: 0, day: '' };
  check.same([m(older, newer), m(newer, older)], [newer, newer], 'of two records the one with the larger u is taken, whichever side it is on');
  const A = { u: 5, steps: { s1: { u: 5, d: 1 }, s2: { u: 3, d: 1 } } };
  const B = { u: 9, steps: { s2: { u: 9, d: 0 }, s3: { u: 4, d: 1 } }, quiz: { 100: { u: 4, score: 1, wrong: ['q1'] } } };
  const a0 = JSON.stringify(A), b0 = JSON.stringify(B);
  const ab = m(A, B);
  check.same([ab.steps.s1, ab.steps.s2, ab.steps.s3, ab.quiz[100], ab.u], [A.steps.s1, B.steps.s2, B.steps.s3, B.quiz[100], 9], 'maps are merged key by key; the document takes the larger u');
  check.same([JSON.stringify(A), JSON.stringify(B)], [a0, b0], 'merge does not change its arguments');
  check.equal(canon(m(A, B)), canon(m(B, A)), 'merge(a, b) equals merge(b, a)');
  const gone = { u: 9, cards: { c: { u: 9, del: 1 } } }, kept = { u: 5, cards: { c: { u: 5, front: 'x', back: 'y', del: 0 } } };
  check.same([m(gone, kept).cards.c, m(kept, gone).cards.c], [{ u: 9, del: 1 }, { u: 9, del: 1 }], 'a newer delete wins over an older copy of the card');
  check.same(m({ u: 2, wrong: ['q1'] }, { u: 3, wrong: [] }), { u: 3, wrong: [] }, 'a record may hold a list; it is still taken whole');
  check.same(m({ u: 5 }, B), B, 'an empty document merges to the other side when that one is newer');
  check.ok(!('u' in ab.steps), '[D01] merge does not add a `u` key to a map (steps, cards, days, entries, quiz, rebuild)', `steps: ${show(ab.steps)}`);
  check.same(m(A, clone(A)), A, '[D01] merging a document with itself gives the same document');
});

await scenario('store.merge: commutative, associative, idempotent on documents the site itself writes', async () => {
  const bad = { commutative: [], associative: [], absorbing: [], idempotent: [], newest: [] };
  let pairs = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const rnd = lcg(seed * 7919);
    const pick = (list) => list[Math.floor(rnd() * list.length)];
    go('2026-10-01', '09:00');
    const op = (W) => {
      clock.advance(60000 + Math.floor(rnd() * 5 * 3600000));
      const c = W.course;
      const mid = pick(['a1', 'b1', 'b2']);
      const k = Math.floor(rnd() * 13);
      if (k < 3) c.setStep(mid, pick(c.mod(mid).steps)[0], rnd() < 0.75);
      else if (k === 3) c.addRebuild(mid, rnd() < 0.6, pick(['', 'note']));
      else if (k === 4) c.addQuizAttempt(mid, { score: Math.floor(rnd() * 3), total: 2, wrong: pick([[], ['q1'], ['q1', 'q2']]) });
      else if (k === 5) c.setCardsOn(mid, rnd() < 0.8);
      else if (k === 6 || k === 7) { const kid = pick(c.mod(mid).cardIds); c.rateCard({ mid, kid, st: c.cardState(mid, kid) }, 1 + Math.floor(rnd() * 4)); }
      else if (k === 8) c.saveOwnCard(pick(['c1', 'c2', 'c3']), 'front ' + Math.floor(rnd() * 99), 'back', pick(['', 'a1']));
      else if (k === 9) { const own = c.ownCards(); if (own.length) { const o = pick(own); if (rnd() < 0.4) c.deleteOwnCard(o.id); else c.rateCard({ own: o.id, st: o.s ? o : null }, 1 + Math.floor(rnd() * 4)); } }
      else if (k === 10) { const list = c.journalEntries(); if (list.length && rnd() < 0.5) { const e = pick(list); if (rnd() < 0.5) c.deleteEntry(e); else c.saveEntry({ ...e, text: 'edited ' + Math.floor(rnd() * 99) }); } else c.saveEntry({ text: 'entry ' + Math.floor(rnd() * 99) }); }
      else if (k === 11) c.setSettings(pick([{ minutes: 90 }, { days: 5 }, { newCards: 8 }, { theme: 'dark' }]));
      else { c.setCheckpoint(mid, rnd() < 0.7); c.setExplain(mid, 'q9', 'because ' + Math.floor(rnd() * 99)); }
    };
    const base = await mini();
    for (let i = 0; i < 14; i++) op(base);
    const start = JSON.stringify(base.store.exportAll());
    const reps = [];
    for (let r = 0; r < 3; r++) { const W = await mini(); W.store.importAll(JSON.parse(start)); reps.push(W); }
    for (let i = 0; i < 36; i++) op(pick(reps));
    const [A, B, C] = reps.map((W) => clone(W.store.exportAll().docs));
    const m = base.store.merge;
    const leaves = (x, path, into) => { if (!x || typeof x !== 'object' || Array.isArray(x)) return into; const nested = Object.entries(x).filter(([, v]) => v && typeof v === 'object' && !Array.isArray(v)); if (!nested.length) { into.set(path, x); return into; } for (const [k, v] of nested) leaves(v, path + '/' + k, into); return into; };
    for (const id of new Set([...Object.keys(A), ...Object.keys(B), ...Object.keys(C)])) {
      pairs++;
      const a = A[id], b = B[id], c3 = C[id];
      const ab = m(clone(a), clone(b));
      if (canon(ab) !== canon(m(clone(b), clone(a)))) bad.commutative.push(`seed ${seed} ${id}`);
      if (canon(m(clone(ab), clone(c3))) !== canon(m(clone(a), m(clone(b), clone(c3))))) bad.associative.push(`seed ${seed} ${id}`);
      if (canon(m(clone(ab), clone(b))) !== canon(ab)) bad.absorbing.push(`seed ${seed} ${id}`);
      if (a && canon(m(clone(a), clone(a))) !== canon(a)) bad.idempotent.push(`seed ${seed} ${id}`);
      const la = leaves(a, '', new Map()), lb = leaves(b, '', new Map()), lm = leaves(ab, '', new Map());
      for (const [p, rec] of lm) { if (typeof rec.u !== 'number' || !rec.u) continue; const want = [la.get(p), lb.get(p)].filter(Boolean).sort((x, y) => y.u - x.u)[0]; if (!want || canon(want) !== canon(rec)) bad.newest.push(`seed ${seed} ${id}${p}`); }
      for (const p of [...la.keys(), ...lb.keys()]) if (!lm.has(p)) bad.newest.push(`seed ${seed} ${id}${p} missing`);
    }
  }
  check.ok(pairs > 40, `the random histories produced enough documents to compare (${pairs})`);
  check.equal(bad.commutative.length, 0, `merge(a, b) = merge(b, a) for every document of 10 random three-device histories${bad.commutative.length ? ': ' + bad.commutative.slice(0, 3) : ''}`);
  check.equal(bad.associative.length, 0, `merge(merge(a, b), c) = merge(a, merge(b, c))${bad.associative.length ? ': ' + bad.associative.slice(0, 3) : ''}`);
  check.equal(bad.absorbing.length, 0, `[D01] merging the same copy in a second time changes nothing more${bad.absorbing.length ? ': ' + bad.absorbing.length + ' documents differ, e.g. ' + bad.absorbing.slice(0, 3) : ''}`);
  check.equal(bad.newest.length, 0, `every record in the result is the newer of the two copies, and none is lost${bad.newest.length ? ': ' + bad.newest.slice(0, 3) : ''}`);
  check.equal(bad.idempotent.length, 0, `[D01] merge(a, a) = a${bad.idempotent.length ? ': ' + bad.idempotent.length + ' documents differ, e.g. ' + bad.idempotent.slice(0, 3) : ''}`);
});

/* ================================================================== backup */
async function richState() {
  go('2026-12-01', '10:00');
  const A = await mini();
  const c = A.course;
  c.setSettings({ minutes: 90, days: 6, newCards: 4, onboarded: 1, start: '2026-12-01' });
  for (const s of ['s1', 's2', 's3', 's4', 's5']) { tick(); c.setStep('a1', s, true); }
  tick(); c.addQuizAttempt('a1', { score: 1, total: 2, wrong: ['q2'] });
  tick(); c.setExplain('a1', 'q9', 'a model is a function with numbers we can change');
  tick(); c.setCardsOn('a1', true);
  for (const item of await c.buildQueue()) { tick(); c.rateCard(item, 3); }
  tick(); c.saveOwnCard('c1', 'own front', 'own back', 'a1');
  tick(); c.saveEntry({ text: 'day one', mod: 'a1' });
  go('2026-12-03', '10:00');
  c.addRebuild('a1', true, 'needed the docs once');
  tick(); c.setCheckpoint('a1', true);
  tick(); c.setStep('b1', 's1', true);
  tick(); c.saveEntry({ kind: 'error', text: 'shape mismatch', cause: 'forgot to flatten', fix: 'print shapes first' });
  return A;
}
const view = async (W) => {
  const c = W.course;
  return {
    settings: (({ u, ...rest }) => rest)(c.settings()),
    progress: ['a1', 'b1', 'b2'].map((id) => c.progress(id)), overall: c.overall(), week: c.week().map(act), streak: c.streak(),
    counts: c.cardCounts(), queue: (await c.buildQueue()).map((x) => x.key), own: c.ownCards().map((x) => [x.id, x.front, x.back]),
    journal: c.journalEntries().map((e) => [e.id, e.text, e.kind]), quiz: c.quizAttempts('a1'), rebuilds: c.rebuilds('a1'),
    due: c.dueWork(), checkpoint: c.checkpoint('a1'), explain: c.explainDraft('a1', 'q9'), cardsOn: c.cardsOn('a1'),
  };
};

await scenario('backup: exportAll() then importAll() into an empty store restores everything', async () => {
  const A = await richState();
  go('2026-12-04', '10:00');
  const data = A.store.exportAll();
  check.same([data.app, data.v, Object.keys(data.docs).sort()], ['ai-sadhana', 1, A.store.docIds().sort()], 'the backup names the app, a version and every document');
  const file = JSON.stringify(data);
  const before = await view(A);
  const B = await mini();
  const n = B.store.importAll(JSON.parse(file));
  check.equal(n, Object.keys(data.docs).length, 'importAll says how many documents it took');
  check.same(clone(B.store.exportAll().docs), JSON.parse(file).docs, 'every document comes back as it was');
  check.same(await view(B), before, 'progress, activity, cards, diary, quiz, rebuilds and settings read the same after the restore');
  tick(300);
  const C = await mini({ storage: B.storage });
  check.same(await view(C), before, 'the restored data is saved in the browser: it is there after a reload');
  for (const [label, junk] of [['nothing', null], ['an empty object', {}], ['another app\'s file', { app: 'other', docs: {} }], ['docs that are a list', { app: 'ai-sadhana', docs: [] }]]) check.throws(() => B.store.importAll(junk), `importAll refuses ${label}`);
  const D = await mini();
  check.equal(D.store.importAll({ app: 'ai-sadhana', v: 1, docs: { 'BAD ID!': { u: 1 }, '../x': { u: 1 }, 'prog-a1': JSON.parse(file).docs['prog-a1'], 'act-2026': 'text' } }), 1, 'documents with an odd id or shape are skipped');
  check.equal(D.course.progress('a1').done, 5, '…and the good one is taken');
});

await scenario('backup: importing merges with what is already there', async () => {
  const A = await richState();
  go('2026-12-04', '10:00');
  const c = A.course;
  const oldFile = JSON.stringify(A.store.exportAll());
  const atBackup = await view(A);
  tick(); c.setStep('a1', 's6', true); tick(); c.setStep('a1', 's1', false); tick(); c.saveEntry({ text: 'after the backup' });
  const now = await view(A);
  tick(); A.store.importAll(JSON.parse(oldFile));
  check.same([c.stepDone('a1', 's6'), c.stepDone('a1', 's1'), c.journalEntries().some((e) => e.text === 'after the backup')], [true, false, true], 'an older backup does not undo newer work');
  check.same((await view(A)).progress, now.progress, 'progress is unchanged by importing an older backup');
  check.same(await view(A), now, '[D01] importing a backup of the same store changes nothing at all');
  check.quiet(() => c.rebuilds('a1').forEach((r) => A.core.fmtDate(r.day)), '[D01] the rebuild log can still be shown after an import (every entry has a day)');
  go('2026-12-08', '10:00');
  check.same(c.quizDue('a1'), { mid: 'a1', due: '2026-12-08' }, '[D01] the delayed quiz still comes due after an import');
  // a second device that already has a little progress of its own
  go('2026-12-05', '10:00');
  const B = await mini();
  B.course.setStep('a1', 's6', true); tick(); B.course.saveOwnCard('c9', 'made on the phone', 'yes', '');
  tick(); B.store.importAll(JSON.parse(oldFile));
  check.same([B.course.progress('a1').done, B.course.progress('b1').done], [6, 1], 'a second device ends up with the union of both');
  check.same(B.course.ownCards().map((x) => x.id).sort(), ['c1', 'c9'], '[D01] …and with both own cards, and nothing else');
  check.same(atBackup.journal.length, 2, 'the backup held two diary entries');
  check.same(B.course.journalEntries().length, 2, 'the second device shows those two entries');
});

await scenario('backup and server copies are not tied to the live store', async () => {
  const A = await richState();
  const snap = A.store.exportAll();
  const before = JSON.stringify(snap.docs);
  tick(); A.course.setStep('b1', 's2', true); tick(); A.course.saveEntry({ text: 'written after the export' });
  check.equal(JSON.stringify(snap.docs), before, '[D05] a backup taken with exportAll() does not change when the learner carries on');
  const B = await mini();
  const fromServer = { u: 5, steps: { s9: { u: 5, d: 1, t: 5, day: '2026-01-01' } } };
  const kept = JSON.stringify(fromServer);
  B.store.adopt('prog-a1', B.store.merge(B.store.peek('prog-a1'), fromServer));
  tick(); B.course.setStep('a1', 's1', true);
  check.equal(B.course.stepDone('a1', 's1'), true, 'a document adopted from the server can be changed afterwards');
  check.equal(JSON.stringify(fromServer), kept, '[D05] a local change after adopt(merge(local, remote)) does not write into the remote object');
});

/* ================================================================== reset */
await scenario('wipeAll: erases everything and records when', async () => {
  const A = await richState();
  go('2026-12-05', '10:00');
  A.store.uiSet('tab:a1', 'steps');
  check.equal(A.store.resetAt(), 0, 'no reset time before a reset');
  tick(400); A.store.wipeAll();
  const t = clock.now;
  const c = A.course;
  check.equal(A.store.resetAt(), t, 'the reset time is recorded');
  check.same([c.progress('a1').done, c.progress('b1').done, c.overall().minDone, c.streak(), c.cardCounts().total, c.ownCards().length, c.journalEntries().length, c.quizAttempts('a1').length, c.rebuilds('a1').length, c.cardsOn('a1'), c.checkpoint('a1'), c.explainDraft('a1', 'q9')],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, false, null, ''], 'no progress, activity, cards, diary, quiz or rebuild is left');
  check.same((({ u, ...rest }) => rest)(c.settings()), { minutes: 60, days: 7, weekend: 0, newCards: 6, theme: 'auto', onboarded: 0, start: '' }, 'settings are back to their defaults');
  check.same(c.dueWork(), { rebuilds: [], quizzes: [], rebuildsNow: [], quizzesNow: [] }, 'nothing is due');
  check.equal(A.store.uiGet('tab:a1', 'none'), 'none', 'the conveniences kept in this browser are cleared too');
  const disk = saved(A.storage);
  check.ok(Object.entries(disk).every(([id, d]) => (id === 'meta' ? canon(d) === canon({ u: t, reset: { u: t, at: t }, settings: {} }) : canon(d) === canon({ u: t }))), '[D16] the erased documents are written to the browser at once (the settings map stays, emptied)', show(disk));
  closeTab(A);
  const B = await mini({ storage: A.storage });
  check.same([B.course.progress('a1').done, B.store.resetAt()], [0, t], 'after a reload everything is still erased and the reset time is known');
  check.equal(B.store.uiGet('tab:a1', 'none'), 'none', '[D11] after erasing and reloading, the old conveniences (open tab, unsent drafts) are gone as well');
  tick(); B.course.setStep('a1', 's1', true);
  check.equal(B.course.progress('a1').done, 1, 'the learner can start again after a reset');
});

await scenario('prune: records older than the reset are dropped wherever they turn up', async () => {
  const { store } = await world({ boot: false });
  const doc = { u: 900, steps: { s1: { u: 100, d: 1 }, s2: { u: 500, d: 1 }, s3: { u: 900, d: 1 } }, quiz: { 100: { u: 100, score: 1 } }, checkpoint: { u: 100, pass: 1 }, on: { u: 700, v: 1 } };
  const keep = JSON.stringify(doc);
  check.same(store.prune(doc, 500), { u: 900, steps: { s2: { u: 500, d: 1 }, s3: { u: 900, d: 1 } }, quiz: {}, on: { u: 700, v: 1 } }, 'records older than the reset time go; records at or after it stay');
  check.equal(JSON.stringify(doc), keep, 'prune does not change its argument');
  check.same(store.prune(doc, 0), doc, 'without a reset time nothing is dropped');
  check.same(store.prune({ u: 900, settings: { u: 100, minutes: 90 }, reset: { u: 500, at: 500 } }, 500), { u: 900, reset: { u: 500, at: 500 } }, 'old settings go, the reset record itself stays');
});

await scenario('reset on one device reaches another device through merge + prune', async () => {
  go('2026-12-01', '10:00');
  const A = await mini(); const B = await mini();
  A.course.setStep('a1', 's1', true); tick(); A.course.setStep('a1', 's2', true); tick(); A.course.saveOwnCard('c1', 'old card', 'x', '');
  tick(); syncBoth(A, B);
  check.equal(B.course.progress('a1').done, 2, 'the second device has the first device\'s progress after a sync');
  go('2026-12-05', '10:00'); A.store.wipeAll();
  go('2026-12-05', '11:00'); A.course.setStep('a1', 's3', true);
  go('2026-12-05', '12:00'); B.course.setStep('a1', 's4', true);        // B was offline and has not heard of the reset
  tick(); syncBoth(A, B);
  for (const [name, W] of [['the device that was reset', A], ['the other device', B]]) {
    check.same(['s1', 's2', 's3', 's4'].map((s) => W.course.stepDone('a1', s)), [false, false, true, true], `${name}: work from before the reset is gone, work after it is kept`);
    check.equal(W.course.ownCards().filter((x) => x.front).length, 0, `${name}: the old own card is gone`);
    check.equal(W.store.resetAt(), at('2026-12-05', '10:00'), `${name}: knows the reset time`);
  }
});

await scenario('after a reset, progress made on one device still reaches the other', async () => {
  go('2026-12-01', '10:00');
  const A = await mini(); const B = await mini();
  A.course.setStep('a1', 's1', true); tick(); syncBoth(A, B);
  go('2026-12-02', '10:00'); B.course.setStep('a1', 's2', true); tick(); syncBoth(A, B);      // both now hold both steps
  go('2026-12-05', '10:00'); A.store.wipeAll();                                                 // erase everything on A
  go('2026-12-05', '12:00'); B.course.addQuizAttempt('a1', { score: 2, total: 2, wrong: [] }); // B, still offline, takes the quiz
  tick(); syncBoth(A, B);
  check.same([A, B].map((W) => [W.course.progress('a1').done, W.course.quizAttempts('a1').filter((x) => x.day).length]), [[0, 1], [0, 1]], 'after the sync both devices have no old steps and the one quiz attempt made after the reset');
  go('2026-12-06', '10:00'); A.course.setStep('a1', 's3', true);                                // the learner starts again on A
  tick(); syncBoth(A, B);
  check.equal(A.course.stepDone('a1', 's3'), true, 'the device where the step was ticked keeps it');
  check.equal(B.course.stepDone('a1', 's3'), true, '[D01] the other device receives the step ticked after the reset');
  check.equal(canon(B.store.peek('prog-a1')), canon(A.store.peek('prog-a1')), '[D01] both devices hold the same document after syncing');
});

await scenario('reset, then restoring a backup', async () => {
  const A = await richState();
  go('2026-12-04', '10:00');
  const file = JSON.stringify(A.store.exportAll());
  const before = await view(A);
  go('2026-12-04', '10:05'); A.store.wipeAll();
  go('2026-12-04', '10:10');
  const n = A.store.importAll(JSON.parse(file));
  check.ok(n > 0, 'importAll reports documents restored');
  check.same((await view(A)).progress, before.progress, '[D03] a backup made before "erase everything" can be restored after it: the steps are back');
  check.same([A.course.ownCards().length, A.course.journalEntries().length, A.course.cardsOn('a1')], [1, 2, true], '[D03] …and so are the own card, the diary and the cards in revision');
  const again = A.store.prune(A.store.peek('prog-a1'), A.store.resetAt());
  check.equal(!!(again.steps && again.steps.s1 && again.steps.s1.d), true, '[D03] the restored records are not dropped again by the reset (prune) on the next sync');
});

await scenario('reset, a new start, then restoring a backup', async () => {
  const A = await richState();
  go('2026-12-04', '10:00');
  const file = JSON.stringify(A.store.exportAll());
  go('2026-12-04', '10:05'); A.store.wipeAll();
  go('2026-12-04', '10:06'); A.course.setStep('b1', 's2', true); // the learner starts again, then wants the old progress back
  go('2026-12-04', '10:10'); A.store.importAll(JSON.parse(file));
  check.same(['a1', 'b1'].map((id) => A.course.progress(id).done), [5, 2], '[D03] the restore is whole: every module of the backup is back, not only the one touched since the erase, and the new step is kept');
});

/* ================================================================== streak and week */
await scenario('streak and week', async () => {
  go('2026-12-10', '10:00');
  const { course: c } = await mini();
  check.equal(c.streak(), 0, 'no activity, no streak');
  check.same(c.week().map((d) => d.day), [4, 5, 6, 7, 8, 9, 10].map((n) => `2026-12-${String(n).padStart(2, '0')}`), 'week() is the last seven study days, oldest first, today last');
  check.ok(c.week().every((d) => d.min === 0 && d.steps === 0 && d.cards === 0), 'an empty week is all zeros');
  c.setStep('a1', 's1', true);
  check.equal(c.streak(), 1, 'active today: 1');
  go('2026-12-11', '10:00'); c.setStep('a1', 's2', true);
  go('2026-12-12', '10:00'); c.setStep('a1', 's3', true);
  check.equal(c.streak(), 3, 'three days in a row');
  go('2026-12-13', '09:00');
  check.equal(c.streak(), 3, 'before today\'s session the streak still stands (it ends yesterday)');
  go('2026-12-14', '09:00');
  check.equal(c.streak(), 0, 'a missed day breaks it');
  c.setStep('a1', 's4', true);
  check.equal(c.streak(), 1, 'a new streak starts');
  go('2026-12-15', '10:00'); c.setCardsOn('a1', true);
  const q = await c.buildQueue(); tick(); c.rateCard(q[0], 3);
  check.equal(c.streak(), 2, 'a day with only card reviews counts');
  go('2026-12-16', '10:00'); c.setStep('a1', 's5', true);
  check.equal(c.streak(), 3, 'and the next day');
  tick(); c.setStep('a1', 's5', false);
  check.equal(c.streak(), 2, 'un-ticking the only step of today takes today out again');
  check.same(c.week().map(act), [[10, 1, 0], [20, 1, 0], [10, 1, 0], [0, 0, 0], [10, 1, 0], [0, 0, 1], [0, 0, 0]].map(([min, steps, cards]) => ({ min, steps, cards })), 'week() shows each day\'s minutes, steps and cards');
  check.equal(c.streak('2026-12-12'), 3, 'streak(day) answers for another day');
  check.same(c.week('2026-12-12').map((d) => d.day)[6], '2026-12-12', 'week(day) ends on that day');
  go('2026-12-17', '02:00');
  check.equal(c.streak(), 2, 'at 02:00 it is still yesterday\'s study day');
});

await scenario('streak across the new year', async () => {
  go('2026-12-30', '10:00');
  const { course: c } = await mini();
  c.setStep('a1', 's1', true);
  go('2026-12-31', '23:30'); c.setStep('a1', 's2', true);
  go('2027-01-01', '10:00'); c.setStep('a1', 's3', true);
  go('2027-01-02', '10:00'); c.setStep('a1', 's4', true);
  check.equal(c.streak(), 4, 'a streak runs across 31 December into the new year\'s document');
  check.same(c.week().map((d) => d.min), [0, 0, 0, 10, 20, 10, 10], 'week() reads from both years');
});

/* ================================================================== this browser */
await scenario('saving in the browser and reloading', async () => {
  go('2026-12-01', '10:00');
  const storage = makeStorage();
  storage.setItem('some-other-site-key', 'x');
  const A = await mini({ storage });
  A.course.setStep('a1', 's1', true);
  tick(250);
  check.equal(saved(storage)['prog-a1'].steps.s1.d, 1, 'a change is written to localStorage within a quarter of a second');
  A.course.setStep('a1', 's2', true); A.course.setSettings({ minutes: 45 });
  closeTab(A);
  check.same([saved(storage)['prog-a1'].steps.s2.d, saved(storage).meta.settings.minutes.v], [1, 45], '[D16] closing the page right after a change still saves it (pagehide)');
  storage.setItem('aisadhana:v1:doc:prog-b1', '{not json');
  storage.setItem('aisadhana:v1:doc:prog-b2', '"a string"');
  const B = await mini({ storage });
  check.same([B.course.progress('a1').done, B.course.settings().minutes, B.course.activity('2026-12-01').steps], [2, 45, 2], 'after a reload the progress, settings and activity are there');
  check.same([B.course.progress('b1').done, B.course.progress('b2').done, B.store.storage.ok], [0, 0, true], 'a damaged entry is skipped without breaking the rest');
  B.store.uiSet('draft:diary', 'half a sentence');
  check.equal(B.store.uiGet('draft:diary', ''), 'half a sentence', 'ui conveniences can be set and read');
  B.store.uiSet('draft:diary', '');
  check.equal(B.store.uiGet('draft:diary', 'none'), 'none', 'an empty value removes the key');
  B.store.uiSet('draft:diary', 'typed just before closing the tab');
  closeTab(B);
  const C = await mini({ storage });
  check.equal(C.store.uiGet('draft:diary', ''), 'typed just before closing the tab', '[D11] a draft typed in the last 300 ms before the page is closed is saved on pagehide, like the documents are');
});

await scenario('the phone puts the page to sleep right after a change', async () => {
  go('2026-12-01', '10:00');
  const storage = makeStorage();
  const A = await mini({ storage });
  A.course.setStep('a1', 's1', true);
  A.store.uiSet('draft:diary', 'half a line');
  sleepTab(A); // "visibilitychange: hidden", then the page is frozen and discarded: no "pagehide", no timer ever runs
  const B = await mini({ storage });
  check.equal(B.course.stepDone('a1', 's1'), true, '[D11] a step ticked just before the page is hidden is saved (pagehide is not sure to come on a phone)');
  check.equal(B.store.uiGet('draft:diary', ''), 'half a line', '[D11] …and so is the draft');
});

await scenario('a browser that refuses storage', async () => {
  go('2026-12-01', '10:00');
  const A = await mini({ storage: makeStorage({ failRead: true, failWrite: true }) });
  check.equal(A.store.storage.ok, false, 'storage.ok is false when localStorage cannot be read');
  A.course.setStep('a1', 's1', true); tick(300);
  check.equal(A.course.progress('a1').done, 1, 'the site still works in memory for this visit');
});

await scenario('a browser that reads but does not save', async () => {
  go('2026-12-01', '10:00');
  const storage = makeStorage({ failWrite: true });
  const A = await mini({ storage });
  check.equal(A.store.storage.ok, false, '[D15] storage.ok is already false after loadLocal(): that is when app.js decides whether to warn the learner');
  A.course.setStep('a1', 's1', true); tick(300);
  check.same([A.store.storage.ok, Object.keys(saved(storage)).length, A.course.progress('a1').done], [false, 0, 1], 'after the first failed write storage.ok is false; nothing is saved, the visit still works in memory');
});

await scenario('two tabs of the same browser', async () => {
  go('2026-12-01', '10:00');
  const storage = makeStorage();
  const A = await mini({ storage });
  const B = await mini({ storage });           // a second tab opened before any work was done
  A.course.setStep('a1', 's1', true); tick(300); // tab A ticks a step; it is saved
  B.hear();                                     // the browser tells tab B that another tab wrote (the "storage" event)
  B.course.setStep('a1', 's2', true); tick(300); // tab B ticks another step
  A.hear();
  check.same([A.course.stepDone('a1', 's1'), A.course.stepDone('a1', 's2')], [true, true], '[D02] the first tab learns of the step ticked in the second tab');
  closeTab(A); closeTab(B);
  const C = await mini({ storage });
  check.same([C.course.stepDone('a1', 's1'), C.course.stepDone('a1', 's2')], [true, true], '[D02] after a reload both steps are done: the second tab did not overwrite the first tab\'s step');
  check.same(act(C.course.activity('2026-12-01')), { min: 30, steps: 2, cards: 0 }, '[D02] …and the day\'s activity has both');
});

await scenario('two tabs: erase everything in one of them', async () => {
  go('2026-12-01', '10:00');
  const storage = makeStorage();
  const A = await mini({ storage });
  A.course.setStep('a1', 's1', true); tick(); A.course.setStep('a1', 's2', true); tick(300);
  const B = await mini({ storage });           // a second tab, opened with two steps done
  go('2026-12-01', '11:00'); A.store.wipeAll(); // "erase everything" in the first tab
  B.hear();
  tick(); B.course.setStep('a1', 's3', true); tick(300); // the learner starts again in the second tab
  A.hear();
  closeTab(A); closeTab(B);
  const C = await mini({ storage });
  check.same(['s1', 's2', 's3'].map((s) => C.course.stepDone('a1', s)), [false, false, true], '[D02] the erased steps stay erased: the other tab does not write its old copy back');
  check.equal(C.store.resetAt(), at('2026-12-01', '11:00'), 'the reset time is kept');
});

await scenario('two tabs: erase everything also covers a document the erasing tab never loaded', async () => {
  go('2026-12-01', '10:00');
  const storage = makeStorage();
  const A = await mini({ storage });
  const B = await mini({ storage });
  B.course.saveEntry({ text: 'written in the other tab' }); tick(300); // a new document (this month's diary) that tab A does not have in memory
  go('2026-12-01', '11:00'); A.store.wipeAll();
  closeTab(A); closeTab(B);
  const C = await mini({ storage });
  check.same(C.course.journalEntries().map((e) => e.text), [], '[D02] after "erase everything" and a reload, a diary entry written in another tab before the erase is gone too');
});

await scenario('two tabs: one was left open since yesterday', async () => {
  go('2026-12-01', '10:00');
  const storage = makeStorage();
  const A = await mini({ storage });                        // the tab of day 1; it stays open
  A.course.setStep('a1', 's1', true); tick(300);
  go('2026-12-02', '10:00');
  const B = await mini({ storage });                        // day 2: a new tab, where the learner does three steps
  for (const s of ['s2', 's3', 's4']) { tick(); B.course.setStep('a1', s, true); }
  tick(300); closeTab(B);
  go('2026-12-02', '21:00');
  A.course.setStep('a1', 's5', true); tick(300);            // back in the old tab, which was asleep and heard nothing
  closeTab(A);
  const C = await mini({ storage });
  check.same(['s1', 's2', 's3', 's4', 's5'].filter((s) => C.course.stepDone('a1', s)), ['s1', 's2', 's3', 's4', 's5'], '[D02] one step ticked in the old tab does not undo the three steps done in the new tab');
  check.same(act(C.course.activity('2026-12-02')), { min: 45, steps: 4, cards: 0 }, '[D02] …and the day keeps the minutes of all four steps');
});

await scenario('two devices on the same day', async () => {
  go('2026-12-01', '10:00');
  const A = await mini(); const B = await mini();
  A.course.setStep('a1', 's1', true);            // 10 minutes on the laptop
  go('2026-12-01', '20:00'); B.course.setStep('a1', 's2', true); // 20 minutes on the phone, before the two have synced
  tick(); syncBoth(A, B);
  check.same([A.course.progress('a1').done, B.course.progress('a1').done], [2, 2], 'both devices have both steps after a sync');
  check.same(act(A.course.activity('2026-12-01')), { min: 30, steps: 2, cards: 0 }, '[D08] the day\'s activity has the minutes of both devices');
});

/* ------------------------------------------------------------------ summary */
// `node course.test.mjs | head -3` closes the pipe early: stop quietly instead of dying on the write error.
process.stdout.on('error', (e) => { if (e && e.code === 'EPIPE') process.exit(out.fail ? 1 : 0); throw e; });
const byDefect = new Map();
for (const f of out.failures) { const m = /^\[(D\d\d)\]/.exec(f.label); const k = m ? m[1] : 'unexpected'; (byDefect.get(k) || byDefect.set(k, []).get(k)).push(f); }
console.log(`\ncourse.test.mjs: ${out.scenarios} scenarios, ${out.pass + out.fail} assertions: ${out.pass} passed, ${out.fail} failed  (site: ${path.relative(process.cwd(), SITE) || '.'}, time zone: ${zone0})`);
for (const k of [...byDefect.keys()].sort()) {
  console.log(`\n${k}${DEFECTS[k] ? ': ' + DEFECTS[k] : ''}  (${byDefect.get(k).length})`);
  for (const f of byDefect.get(k)) console.log(`  - ${f.scenario}\n      ${f.label}\n      ${f.detail}`);
}
process.exitCode = out.fail ? 1 : 0;
