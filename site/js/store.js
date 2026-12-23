// The learner's data. Local-first: every change is kept in memory and in this browser's localStorage at
// once; when the page runs inside Claude with the database capability, sync.js also mirrors each document to
// the learner's private space so progress follows them across devices.
//
// Data is split into small documents. Each document is a tree of maps whose leaves are records carrying
// `u`, the time they were last changed. Two copies of a document are merged leaf by leaf: the newer record
// wins. Deleting is a record with `del: 1`, so a delete on one device is not undone by another.
//
//   meta            { settings: {u, ...} }
//   prog-<module>   { steps: {s1: {u, d, t, day}}, quiz: {<ts>: {u, score, total, wrong}}, explain: {q9: {u, text}},
//                     rebuild: {<ts>: {u, ok, note, day}}, checkpoint: {u, pass} }
//   srs-<module>    { on: {u, v}, cards: {k1: {u, s, d, last, due, reps, lapses, first}} }
//   own-cards       { cards: {<id>: {u, front, back, mod, del, s, d, last, due, reps, lapses, first}} }
//   act-<year>      { days: {"2026-12-23": {u, min, steps, cards}} }
//   journal-<yyyy-mm> { entries: {<id>: {u, t, day, kind, text, mod, cause, fix, del}} }
import { bus, debounce } from './core.js';

const NS = 'aisadhana:v1:';
const docs = new Map();
const pending = new Set();
export const storage = { ok: true };

function lsGet(k) { try { return localStorage.getItem(k); } catch { storage.ok = false; return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch { storage.ok = false; } }
function lsDel(k) { try { localStorage.removeItem(k); } catch { storage.ok = false; } }

export function loadLocal() {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(NS + 'doc:')) continue;
      try { const v = JSON.parse(localStorage.getItem(k)); if (v && typeof v === 'object') docs.set(k.slice(NS.length + 4), v); } catch { /* skip a corrupt entry */ }
    }
  } catch { storage.ok = false; }
}

const flush = debounce(() => {
  for (const id of pending) { const d = docs.get(id); if (d) lsSet(NS + 'doc:' + id, JSON.stringify(d)); else lsDel(NS + 'doc:' + id); }
  pending.clear();
}, 200);
window.addEventListener('pagehide', () => flush.flush());

export const docIds = () => [...docs.keys()];
export const peek = (id) => docs.get(id);
export function doc(id) {
  let d = docs.get(id);
  if (!d) { d = { u: 0 }; docs.set(id, d); }
  return d;
}

let remote = null; // set by sync.js: { touch(id) }
export function setRemote(r) { remote = r; }

/** Change a document. `fn(doc, now)` mutates it; every record it touches must get `u = now`. */
export function change(id, fn) {
  const d = doc(id);
  const now = Date.now();
  fn(d, now);
  d.u = now;
  pending.add(id);
  flush();
  if (remote) remote.touch(id);
  bus.emit('data', id);
}

/** Replace a document with a merged copy that came from the server. Does not mark it for upload. */
export function adopt(id, merged) {
  docs.set(id, merged);
  pending.add(id);
  flush();
  bus.emit('data', id);
}

const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const isRecord = (x) => isObj(x) && typeof x.u === 'number' && !Object.values(x).some(isObj);
export function merge(a, b) {
  if (a === undefined) return b;
  if (b === undefined) return a;
  if (!isObj(a) || !isObj(b)) return a;
  if (isRecord(a) || isRecord(b)) return (b.u || 0) > (a.u || 0) ? b : a;
  const out = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (k !== 'u') out[k] = merge(a[k], b[k]);
  out.u = Math.max(a.u || 0, b.u || 0);
  return out;
}
export function stable(x) {
  if (Array.isArray(x)) return '[' + x.map(stable).join(',') + ']';
  if (isObj(x)) return '{' + Object.keys(x).sort().map((k) => JSON.stringify(k) + ':' + stable(x[k])).join(',') + '}';
  return JSON.stringify(x);
}

// ---- conveniences kept only in this browser (never synced): open tabs, filters, unsent drafts ----
let ui = {};
try { ui = JSON.parse(lsGet(NS + 'ui') || '{}') || {}; } catch { ui = {}; }
const saveUi = debounce(() => lsSet(NS + 'ui', JSON.stringify(ui)), 300);
export const uiGet = (k, dflt) => (k in ui ? ui[k] : dflt);
export function uiSet(k, v) { if (v === undefined || v === '' || v === null) delete ui[k]; else ui[k] = v; saveUi(); }
export const uiAll = () => ui;
export function uiRestore(saved) { if (saved && typeof saved === 'object') { ui = { ...ui, ...saved }; saveUi(); } }

// ---- backup ----
export function exportAll() {
  const out = { app: 'ai-sadhana', v: 1, at: new Date().toISOString(), docs: {} };
  for (const [id, d] of docs) out.docs[id] = d;
  return out;
}
export function importAll(data) {
  if (!data || data.app !== 'ai-sadhana' || !isObj(data.docs)) throw new Error('यह AI साधना का backup नहीं लगता।');
  let n = 0;
  for (const [id, incoming] of Object.entries(data.docs)) {
    if (!/^[a-z0-9-]{1,60}$/.test(id) || !isObj(incoming)) continue;
    const merged = merge(docs.get(id), incoming);
    docs.set(id, merged);
    pending.add(id);
    if (remote) remote.touch(id);
    n++;
  }
  flush();
  bus.emit('data', '*');
  return n;
}
/** Erase everything. A reset time is kept in `meta`; any record older than it is dropped wherever it turns up. */
export const resetAt = () => (docs.get('meta') && docs.get('meta').reset && docs.get('meta').reset.at) || 0;
export function prune(d, t) {
  if (!t || !isObj(d)) return d;
  const out = {};
  for (const [k, v] of Object.entries(d)) {
    if (!isObj(v)) { out[k] = v; continue; }
    if (isRecord(v)) { if ((v.u || 0) >= t) out[k] = v; continue; }
    out[k] = prune(v, t);
  }
  return out;
}
export function wipeAll() {
  const now = Date.now();
  for (const id of [...docs.keys(), 'meta']) {
    docs.set(id, id === 'meta' ? { u: now, reset: { u: now, at: now } } : { u: now });
    pending.add(id);
    if (remote) remote.touch(id);
  }
  ui = {};
  saveUi();
  flush.flush();
  bus.emit('data', '*');
}
