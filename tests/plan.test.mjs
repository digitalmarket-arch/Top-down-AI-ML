// The time model (site/js/plan.js) against the reference: tools/build-course-plan.py, which also writes the fixture.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as plan from '../site/js/plan.js';
const { simulate, weeklyWork, rebuildEstimate, dayBudget } = plan;
const ref = JSON.parse(fs.readFileSync(new URL('./fixtures/forecast-reference.json', import.meta.url)));

test('the constants are those of the reference', () => assert.deepEqual({ gaps: plan.GAPS, quizGap: plan.QUIZ_GAP,
  quizMinutes: plan.QUIZ_REPEAT, dailyFixed: plan.DAILY_FIXED, weeklyReview: plan.WEEKLY_REVIEW,
  rebuildCap: plan.REBUILD_CAP, minDay: plan.MIN_DAY }, ref.model));

for (const p of ref.paces) test(`pace ${p.key} reproduces the reference`, () => {
  const r = simulate({ order: ref.order, firstPass: ref.firstPass, rebuild: ref.rebuild, minutes: p.minutes, days: p.days, weekend: p.weekend });
  assert.deepEqual(r.finish, p.finish);
  assert.equal(r.end, p.end);
  assert.equal(weeklyWork(p.minutes, p.days, p.weekend), p.weeklyMinutes);
});
for (const c of ref.cases) test(`case: ${c.name}`, () => {
  const r = simulate({ order: c.order, firstPass: c.firstPass, rebuild: ref.rebuild, minutes: c.minutes, days: c.days, weekend: c.weekend, due: c.due });
  assert.deepEqual(r.finish, c.finish);
  assert.equal(r.end, c.end);
});
test('rebuildEstimate', () => assert.deepEqual([3, 4, 5, 6, 20].map(rebuildEstimate), [25, 30, 40, 45, 45]));
test('dayBudget', () => {
  assert.equal(dayBudget(0, 60, 7, 0), 45);
  assert.equal(dayBudget(6, 60, 7, 0), 15);
  assert.equal(dayBudget(6, 60, 7, 2), 135);
  assert.equal(dayBudget(5, 60, 5, 0), 0);
  assert.equal(dayBudget(0, 20, 7, 0), 10);
});
test('a week without study minutes is refused instead of running for ever', () => {
  assert.equal(weeklyWork(20, 1, 0), 0);
  assert.throws(() => simulate({ order: ['m'], firstPass: { m: 60 }, rebuild: { m: 25 }, minutes: 20, days: 1, weekend: 0 }), /never finishes/);
});
