// Grading of the module quiz. Pure functions: no DOM, no storage.

// Digits joined by commas or spaces only where a thousands separator can stand (1,50,000 or 150,000), then decimals.
// A number may start with its point (.5), but not right after a letter: the point in Rs.500 ends the short form.
const NUMBER = /\d{1,3}(?:,\d{2,3})*,\d{3}(?!\d)(?:\.\d+)?|\d{1,3}(?: \d{2,3})* \d{3}(?!\d)(?:\.\d+)?|\d+(?:\.\d+)?|(?<![\p{L}\p{M}\d])\.\d+/gu;

/** The one number in what the learner typed (`१,५०,०००`, `20%`, `80 तस्वीरें`), or null when there is none or more than one. */
export function parseNumber(text) {
  const s = String(text ?? '').replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966)).replace(/−/g, '-').replace(/\s+/g, ' ').trim();
  const found = [...s.matchAll(NUMBER)];
  if (found.length !== 1) return null;
  const [{ 0: num, index }] = found;
  const before = s.slice(0, index);
  const minus = /(^|[^\p{L}\p{M}\d])- ?$/u.test(before);
  return Number(num.replace(/[, ]/g, '')) * (minus ? -1 : 1) || 0; // `|| 0`: never -0
}

export function gradeNumeric(item, text) {
  const n = parseNumber(text);
  if (n === null) return false;
  const noise = 4 * Number.EPSILON * Math.max(Math.abs(n), Math.abs(item.answer)); // 0.68 - 0.67 is a hair more than 0.01
  return Math.abs(n - item.answer) <= item.tolerance + noise;
}

/** Printed output without the differences nobody can see: line ends, spaces after a line, blank lines around it. */
export const normOutput = (text) => String(text ?? '').replace(/\r\n/g, '\n').replace(/[^\S\n]+$/gm, '').replace(/^\n+|\n+$/g, '');
export const gradePredict = (item, text) => normOutput(text) === normOutput(item.answer);

/** `ticked` holds the indexes of the rubric points that the learner's own answer covered. */
export const gradeExplain = (item, ticked) => ticked.length >= Math.ceil(0.6 * item.rubric.length);

/** The order in which attempt number `attempt` (from 0) shows n options: as written the first time, mixed after that. */
export function optionOrder(n, attempt) {
  const order = [...Array(n).keys()];
  if (!attempt || n < 2) return order;
  let seed = attempt * 7919;
  const random = () => { // mulberry32: small, and the same everywhere for the same seed
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  do {
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  } while (order.every((v, i) => v === i));
  return order;
}
