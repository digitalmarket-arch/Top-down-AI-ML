// Grading of the module quiz, and its texts for the diary. Pure functions: no DOM, no storage.

// Digits joined by commas or spaces only where a thousands separator can stand (1,50,000 or 150,000), then decimals.
// A number may start with its point (.5), but not right after a letter: the point in Rs.500 ends the short form.
const NUMBER = /\d{1,3}(?:,\d{2,3})*,\d{3}(?!\d)(?:\.\d+)?|\d{1,3}(?: \d{2,3})* \d{3}(?!\d)(?:\.\d+)?|\d+(?:\.\d+)?|(?<![\p{L}\p{M}\d])\.\d+/gu;

const latinDigits = (text) => String(text ?? '').replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966));

/** The one number in what the learner typed (`१,५०,०००`, `20%`, `80 तस्वीरें`), or null when there is none or more than one. */
export function parseNumber(text) {
  const s = latinDigits(text).replace(/−/g, '-').replace(/\s+/g, ' ').trim();
  const found = [...s.matchAll(NUMBER)];
  if (found.length !== 1) return null;
  const [{ 0: num, index }] = found;
  const before = s.slice(0, index);
  const minus = /(^|[^\p{L}\p{M}\d])- ?$/u.test(before);
  return Number(num.replace(/[, ]/g, '')) * (minus ? -1 : 1) || 0; // `|| 0`: never -0
}

// In Latin script only as whole words: there is a `cr` in "credits" and a `lac` in "black". \u093c is the dot of ज़ and ड़.
const SCALES = {
  thousand: /हज\u093c?ार|(?<![a-z])(?:hazaa?r|thousands?)(?![a-z])|\d ?k(?!-?[a-z])/i,
  lakh: /लाख|(?<![a-z])(?:lakh|lac)s?(?![a-z])|\dl(?!-?[a-z])/i,
  crore: /करोड\u093c?|(?<![a-z])(?:crores?|cr)(?![a-z])/i,
  million: /मिलियन|(?<![a-z])millions?(?![a-z])/i,
};
/** The word that multiplies a typed number, or '': parseNumber reads `1.5 lakh`, `2 करोड़` and `80k` as 1.5, 2 and 80. */
export function scaleWord(text) {
  const s = latinDigits(text).normalize('NFC');
  return Object.keys(SCALES).find((k) => SCALES[k].test(s)) || '';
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

// ---------- course text without its markup ----------

const SIGNS = { times: '×', approx: '≈', cdot: '·' };
/** LaTeX as a line of text: known signs, `a/b` for a fraction, and no backslash left. */
const maths = (tex) => tex
  .replace(/\\text\{([^{}]*)\}/g, '$1')
  .replace(/\\d?frac\{([^{}]+)\}\{([^{}]+)\}/g, '$1/$2')
  .replace(/\\([a-zA-Z]+|.)/g, (_, name) => SIGNS[name] || (/[,;:!\\\s]/.test(name) ? ' ' : name)); // \, and its like are only spaces, \\ starts a line

// The same pieces as in md.js, code first: a backslash or a ** in code belongs to the code.
const MARKUP = /```\w*\n?([\s\S]*?)\n?```|`([^`\n]+)`|\$\$([\s\S]+?)\$\$|\$(?!\s)((?:\\\$|[^$\n])+?)\$|\[\[(?:[^\]|]+\|)?([^\]]+)\]\]|\[([^\]]+)\]\(res:[a-z0-9-]+\)|\*\*(?=\S)([\s\S]+?)\*\*|\\([%_${}])/g;
/** Mini-markdown as plain text, for the diary, which shows entries as they were typed. */
export const plain = (text) => String(text).replace(MARKUP, (_, fence, code, display, inline, term, link, bold, sign) => (
  fence ?? code ?? term ?? sign ?? (display || inline ? maths(display || inline) : plain(link ?? bold))));
