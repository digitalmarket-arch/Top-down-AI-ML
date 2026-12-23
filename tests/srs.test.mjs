// Checks site/js/srs.js against the reference FSRS implementation (ts-fsrs, long-term mode, no fuzz).
// Run: node tests/srs.test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { preview, review, retrievability, W } from '../site/js/srs.js';

const require = createRequire(new URL('../tools/package.json', import.meta.url));
const { fsrs, generatorParameters, createEmptyCard, default_w } = require('ts-fsrs');

assert.deepEqual(W, [...default_w], 'weights match the reference defaults');

const f = fsrs(generatorParameters({ enable_short_term: false, enable_fuzz: false }));
const DAY = 86400000;
const start = Date.UTC(2026, 0, 5, 12, 0, 0);

// deterministic pseudo-random sequences of grades and gaps
let seed = 12345;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

let checked = 0;
for (let trial = 0; trial < 400; trial++) {
  let ref = createEmptyCard(new Date(start));
  let mine = null;
  let day = 0;
  for (let step = 0; step < 14; step++) {
    const grade = 1 + Math.floor(rnd() * 4);
    const now = new Date(start + day * DAY);
    const elapsed = mine ? day - mine.last : 0;
    // all four previews must agree
    const refAll = f.repeat(ref, now);
    const myAll = preview(mine, elapsed);
    for (const g of [1, 2, 3, 4]) {
      assert.equal(myAll[g].ivl, refAll[g].card.scheduled_days, `interval, trial ${trial} step ${step} grade ${g}`);
      assert.ok(Math.abs(myAll[g].s - refAll[g].card.stability) < 1e-7, `stability, trial ${trial} step ${step} grade ${g}: ${myAll[g].s} vs ${refAll[g].card.stability}`);
      assert.ok(Math.abs(myAll[g].d - refAll[g].card.difficulty) < 1e-7, `difficulty, trial ${trial} step ${step} grade ${g}: ${myAll[g].d} vs ${refAll[g].card.difficulty}`);
      checked++;
    }
    ref = refAll[grade].card;
    mine = review(mine, grade, day);
    assert.equal(mine.reps, ref.reps);
    assert.equal(mine.lapses, ref.lapses, `lapses, trial ${trial} step ${step}`);
    // next review: sometimes early, sometimes on time, sometimes late
    const gap = Math.max(1, Math.round(mine.ivl * (0.4 + rnd() * 1.6)));
    day += gap;
  }
}
assert.ok(Math.abs(retrievability(10, 10) - 0.9) < 1e-6, 'recall is 90% when elapsed days equal stability');
console.log(`srs: ${checked} schedule values match ts-fsrs`);
