// Spaced-repetition scheduler: FSRS-5 with the published default weights, long-term mode (every review
// schedules a whole number of days; no same-day learning steps). tests/srs.test.mjs checks this file
// number for number against the reference implementation (the ts-fsrs package).
//
// A card's memory state: s = stability in days (the interval at which recall probability falls to 90%),
// d = difficulty from 1 to 10, last = the study day of the last review, due = the study day it is next due.

export const W = [0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192, 1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621];
const DECAY = -0.5;
const FACTOR = 19 / 81;
const RETENTION = 0.9;
const MAX_IVL = 36500;
const r8 = (x) => +x.toFixed(8);
const clamp = (x, lo, hi) => Math.min(Math.max(x, lo), hi);
const MODIFIER = r8((Math.pow(RETENTION, 1 / DECAY) - 1) / FACTOR);

/** Probability of recalling a card `t` days after the last review, given stability `s`. */
export const retrievability = (t, s) => r8(Math.pow(1 + (FACTOR * t) / s, DECAY));

const initStability = (g) => Math.max(W[g - 1], 0.1);
const constrainD = (d) => Math.min(Math.max(r8(d), 1), 10);
const initDifficulty = (g) => constrainD(W[4] - Math.exp((g - 1) * W[5]) + 1);
const nextInterval = (s) => Math.min(Math.max(1, Math.round(s * MODIFIER)), MAX_IVL);

function nextDifficulty(d, g) {
  const delta = -W[6] * (g - 3);
  const damped = d + r8((delta * (10 - d)) / 9);
  return constrainD(r8(W[7] * initDifficulty(4) + (1 - W[7]) * damped));
}
function recallStability(d, s, r, g) {
  const hard = g === 2 ? W[15] : 1;
  const easy = g === 4 ? W[16] : 1;
  return r8(clamp(s * (1 + Math.exp(W[8]) * (11 - d) * Math.pow(s, -W[9]) * (Math.exp((1 - r) * W[10]) - 1) * hard * easy), 0.01, MAX_IVL));
}
function forgetStability(d, s, r) {
  return r8(clamp(W[11] * Math.pow(d, -W[12]) * (Math.pow(s + 1, W[13]) - 1) * Math.exp((1 - r) * W[14]), 0.01, MAX_IVL));
}

/**
 * All four outcomes of reviewing a card now.
 * @param card  null/undefined or {s, d} for a card that has been reviewed before
 * @param elapsed  whole days since the last review (ignored for a new card)
 * @returns {1:{s,d,ivl}, 2:{...}, 3:{...}, 4:{...}}  keyed by grade: 1 again, 2 hard, 3 good, 4 easy
 */
export function preview(card, elapsed = 0) {
  const out = {};
  if (!card || !card.s) {
    for (const g of [1, 2, 3, 4]) out[g] = { s: initStability(g), d: initDifficulty(g) };
  } else {
    const r = retrievability(Math.max(0, elapsed), card.s);
    out[1] = { s: clamp(card.s, 0.01, forgetStability(card.d, card.s, r)), d: nextDifficulty(card.d, 1) };
    for (const g of [2, 3, 4]) out[g] = { s: recallStability(card.d, card.s, r, g), d: nextDifficulty(card.d, g) };
  }
  let again = nextInterval(out[1].s);
  let hard = nextInterval(out[2].s);
  let good = nextInterval(out[3].s);
  let easy = nextInterval(out[4].s);
  again = Math.min(again, hard);
  hard = Math.max(hard, again + 1);
  good = Math.max(good, hard + 1);
  easy = Math.max(easy, good + 1);
  out[1].ivl = again; out[2].ivl = hard; out[3].ivl = good; out[4].ivl = easy;
  return out;
}

/** Apply a grade. `todayNum` and the stored day numbers are whole study-day numbers. */
export function review(card, grade, todayNum) {
  const isNew = !card || !card.s;
  const elapsed = isNew ? 0 : Math.max(0, todayNum - card.last);
  const next = preview(card, elapsed)[grade];
  return {
    s: next.s,
    d: next.d,
    last: todayNum,
    due: todayNum + next.ivl,
    ivl: next.ivl,
    reps: ((card && card.reps) || 0) + 1,
    lapses: ((card && card.lapses) || 0) + (!isNew && grade === 1 ? 1 : 0),
  };
}

export const isDue = (card, todayNum) => !!card && !!card.s && card.due <= todayNum;
