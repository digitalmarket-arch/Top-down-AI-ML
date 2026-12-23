// Small shared helpers: DOM builder, icons, dates, formatting, events.

export function h(tag, attrs, ...kids) {
  const el = tag === 'frag' ? document.createDocumentFragment() : document.createElement(tag);
  let value;
  if (attrs && tag !== 'frag') {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'style' && typeof v === 'object') for (const [p, val] of Object.entries(v)) el.style.setProperty(p, val);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'value') value = v;
      else if (k === 'checked') el.checked = !!v;
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, String(v));
    }
  }
  append(el, kids);
  // After the children: a <select> can only take the value of an <option> it already has.
  if (value !== undefined) el.value = value;
  return el;
}

export function append(el, kids) {
  for (const kid of kids.flat(Infinity)) {
    if (kid === null || kid === undefined || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

export const clear = (el) => { while (el.firstChild) el.firstChild.remove(); return el; };
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const ICONS = {
  today: 'M4 6.5h16M7 3.5v3M17 3.5v3M5 6.5h14a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7.5a1 1 0 0 1 1-1ZM8 12l2.6 2.6L16 9.4',
  roadmap: 'M4 5h16M7 5v6M12 5v10M17 5v14M5.5 11h3M10.5 15h3M15.5 19h3',
  review: 'M7 4h11a1 1 0 0 1 1 1v12M5 7h11a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1ZM8 12h5M8 15.5h3',
  labs: 'M9 3.5h6M10 3.5v6L4.8 18.3A1.2 1.2 0 0 0 5.9 20h12.2a1.2 1.2 0 0 0 1.1-1.7L14 9.5v-6M7.5 14.5h9',
  resources: 'M5 4.5h4v15H5zM9 4.5h4v15H9zM14.2 6.2l3.8-1 3 13.6-3.8 1z',
  glossary: 'M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4ZM5 17a3 3 0 0 1 3-3h10M9 8h5',
  method: 'M12 3.5a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2v.7h5.2v-.7c0-.8.4-1.5 1-2A6 6 0 0 0 12 3.5ZM9.8 20h4.4',
  tools: 'M4 7h16M4 12h16M4 17h10M17.5 15v5M15 17.5h5',
  journal: 'M6 3.5h11a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H6zM6 3.5v17M9.5 8h5M9.5 11.5h5',
  prefs: 'M5 7h9M18 7h1M5 12h2M11 12h8M5 17h7M16 17h3M16 5v4M9 10v4M14 15v4',
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.5 15.5 20 20',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  ext: 'M9 5H5v14h14v-4M13 5h6v6M19 5l-8 8',
  down: 'M6 9l6 6 6-6',
  close: 'M6 6l12 12M18 6 6 18',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M5.3 18.7l1.5-1.5M17.2 6.8l1.5-1.5',
  moon: 'M19.5 14.2A8 8 0 0 1 9.8 4.5 8 8 0 1 0 19.5 14.2Z',
  home: 'M4 11.5 12 5l8 6.5M6 10v9.5h12V10',
};

export function icon(name, size = 20) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', size);
  svg.setAttribute('height', size);
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', name === 'more' ? '3' : '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', ICONS[name] || '');
  svg.append(p);
  return svg;
}

// ---- events ----
const listeners = new Map();
export const bus = {
  on(type, fn) { (listeners.get(type) || listeners.set(type, new Set()).get(type)).add(fn); return () => listeners.get(type).delete(fn); },
  emit(type, data) { for (const fn of [...(listeners.get(type) || [])]) { try { fn(data); } catch (e) { console.error(e); } } },
};

export function debounce(fn, ms) {
  let t = 0;
  const d = (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
  d.flush = (...a) => { clearTimeout(t); fn(...a); };
  return d;
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ---- dates: a study day runs from 3 a.m. to 3 a.m., so a late-night session counts for that day ----
const DAY = 86400000;
const pad = (n) => String(n).padStart(2, '0');
export function dayKey(ts = Date.now()) {
  const d = new Date(ts);
  if (d.getHours() < 3) d.setDate(d.getDate() - 1); // by the wall clock, so it is right on the nights the clocks change too
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export const dayNum = (key) => { const [y, m, d] = key.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / DAY); };
export const numDay = (n) => { const d = new Date(n * DAY); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
export const addDays = (key, n) => numDay(dayNum(key) + n);
export const diffDays = (a, b) => dayNum(b) - dayNum(a);

const fDate = new Intl.DateTimeFormat('hi-IN-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const fShort = new Intl.DateTimeFormat('hi-IN-u-nu-latn', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const fMonth = new Intl.DateTimeFormat('hi-IN-u-nu-latn', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const fWeekday = new Intl.DateTimeFormat('hi-IN-u-nu-latn', { weekday: 'long', timeZone: 'UTC' });
const fWd = new Intl.DateTimeFormat('hi-IN-u-nu-latn', { weekday: 'short', timeZone: 'UTC' });
const asUTC = (key) => new Date(dayNum(key) * DAY);
export const fmtDate = (key) => fDate.format(asUTC(key));
export const fmtShort = (key) => fShort.format(asUTC(key));
export const fmtMonth = (key) => fMonth.format(asUTC(key));
export const fmtWeekday = (key) => fWeekday.format(asUTC(key));
export const fmtWd = (key) => fWd.format(asUTC(key));

export function fmtMin(m) {
  m = Math.round(m);
  if (m < 60) return `${m} मिनट`;
  const hrs = Math.floor(m / 60);
  const r = m % 60;
  const unit = hrs === 1 ? 'घंटा' : 'घंटे';
  return r ? `${hrs} ${unit} ${r} मिनट` : `${hrs} ${unit}`;
}
export const fmtHours = (x) => `${Number.isInteger(x) ? x : x.toFixed(1)} ${x === 1 ? 'घंटा' : 'घंटे'}`;
export function fmtIvl(days) {
  if (days < 1) return 'आज';
  if (days === 1) return '1 दिन';
  if (days < 30) return `${days} दिन`;
  if (days < 365) return `${Math.round(days / 30.4)} महीने`.replace(/^1 महीने/, '1 महीना');
  return `${(days / 365).toFixed(1)} साल`;
}
export function relDay(key, today = dayKey()) {
  const d = diffDays(today, key);
  if (d === 0) return 'आज';
  if (d === 1) return 'कल';
  if (d === -1) return 'कल (बीता हुआ)';
  if (d > 1) return `${d} दिन बाद`;
  return `${-d} दिन पहले`;
}
/** For cards and rebuilds: a coming day as relDay says it, a day that has passed as the days it has been waiting. */
export function dueLabel(key, today = dayKey()) {
  const late = diffDays(key, today);
  return late > 0 ? `${late} दिन से बाक़ी` : relDay(key, today);
}
export function fmtSpan(weeks) {
  const months = weeks / 4.345;
  if (months < 1.5) { const n = Math.max(1, Math.round(weeks)); return `लगभग ${n} ${n === 1 ? 'हफ़्ता' : 'हफ़्ते'}`; }
  if (months < 18) return `लगभग ${Math.round(months)} महीने`; // never one: from 1.5 on, that is 2
  const y = months / 12;
  return `लगभग ${y.toFixed(1).replace(/\.0$/, '')} साल`;
}

export function toast(msg, ms = 2600) {
  const box = document.getElementById('toasts');
  if (!box) return;
  const t = h('div', { class: 'toast', text: msg });
  box.append(t);
  setTimeout(() => t.remove(), ms);
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall through */ }
  try {
    const ta = h('textarea', { class: 'sr', value: text });
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch { return false; }
}

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const norm = (s) => String(s || '').toLowerCase().normalize('NFKC').replace(/\s+/g, ' ').trim();
export const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * State of the open page that a new published version must not lose: `quiz` (an attempt in progress) and `tutor`
 * (the conversation). Plain JSON. app.js hands it to the host's snapshot; it is never stored or synced.
 */
export const session = {};
