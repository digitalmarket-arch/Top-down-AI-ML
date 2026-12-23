// The time model: how long modules and their repeats take at a given pace. Pure arithmetic in whole minutes and
// whole days, no DOM and no stored data. It mirrors simulate() of tools/build-course-plan.py, so that the site and
// the course plan give the same dates; tests/plan.test.mjs compares the two. Change them only together.

export const GAPS = [2, 7, 30, 90];  // days from the first pass to repeat 1, from repeat 1 to repeat 2, and so on
export const QUIZ_GAP = 7;           // the delayed quiz comes back once, after a week
export const QUIZ_REPEAT = 15;       // minutes for the delayed quiz
export const DAILY_FIXED = 15;       // every study day: 10 minutes of cards and 5 minutes of diary
export const WEEKLY_REVIEW = 30;     // minutes, taken from the last study day of each week
export const REBUILD_CAP = 45;       // the most minutes for one rebuild of a module that is not written yet
export const MIN_DAY = 10;           // the least module work on a study day, however short the day is set

const LAST_DAY = 40000;              // a pace that needs more days than this has no study minutes at all

/** Minutes for one rebuild of a module that has no file yet: 7.5 minutes per module hour, rounded up to 5, capped. */
export const rebuildEstimate = (hours) => Math.min(REBUILD_CAP, 5 * Math.ceil(1.5 * hours));

/** Minutes for module work on day `d`; day 0 is the first study day. `weekend` is in hours. */
export function dayBudget(d, minutes, days, weekend) {
  const w = d % 7;
  if (w >= days) return 0;
  const b = Math.max(MIN_DAY, minutes - DAILY_FIXED);
  return w === days - 1 ? Math.max(0, b + weekend * 60 - WEEKLY_REVIEW) : b;
}

/** Minutes a week left for module steps, repeat rebuilds and delayed quizzes. */
export function weeklyWork(minutes, days, weekend) {
  let sum = 0;
  for (let d = 0; d < 7; d++) sum += dayBudget(d, minutes, days, weekend);
  return sum;
}

/**
 * Day by day: first the repeats that are due (oldest first), then the first pass of the next module in `order`.
 * Finishing a first pass creates rebuild repeat 1 and the delayed quiz; finishing repeat r creates repeat r + 1.
 *   firstPass, rebuild   { id: minutes }
 *   due                  repeats that already exist: { day, minutes, id, round }; round 0 is the delayed quiz
 * Returns the day each first pass finishes, and the last day on which any work was done.
 */
export function simulate({ order, firstPass, rebuild, minutes, days, weekend, due = [] }) {
  let seq = 0; // order of creation: it decides between repeats due on the same day
  const repeat = (day, left, id, round) => ({ day, seq: ++seq, left, id, round });
  let waiting = due.map((r) => repeat(Math.max(0, r.day), r.minutes, r.id, r.round));
  const finish = {};
  const left = order.map((id) => firstPass[id]);
  let i = 0, end = 0;
  for (let d = 0; i < order.length || waiting.length; d++) {
    if (d > LAST_DAY) throw new Error('simulate: this pace never finishes');
    let b = dayBudget(d, minutes, days, weekend);
    if (!b) continue;
    waiting.sort((x, y) => x.day - y.day || x.seq - y.seq);
    const later = [];
    for (const r of waiting) {
      if (r.day > d || !b) break;
      const take = Math.min(b, r.left);
      r.left -= take;
      b -= take;
      end = d;
      if (!r.left && r.round > 0 && r.round < GAPS.length) later.push(repeat(d + GAPS[r.round], rebuild[r.id], r.id, r.round + 1));
    }
    waiting = waiting.filter((r) => r.left > 0).concat(later);
    while (b && i < order.length) {
      const take = Math.min(b, left[i]);
      left[i] -= take;
      b -= take;
      end = d;
      if (!left[i]) {
        const id = order[i++];
        finish[id] = d;
        waiting.push(repeat(d + GAPS[0], rebuild[id], id, 1), repeat(d + QUIZ_GAP, QUIZ_REPEAT, id, 0));
      }
    }
  }
  return { finish, end };
}
