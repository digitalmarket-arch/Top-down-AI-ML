// The learner's data. Local-first: every change is kept in memory and in this browser's localStorage at
// once; when the page runs inside Claude with the database capability, sync.js also mirrors each document to
// the learner's private space so progress follows them across devices.
//
// Data is split into small documents. Each document is a tree of maps whose leaves are records carrying
// `u`, the time they were last changed. Two copies of a document are merged leaf by leaf: the newer record
// wins. Deleting is a record with `del: 1`, so a delete on one device is not undone by another.
//
//   meta            { settings: {<name>: {u, v}}, reset: {u, at} }
//   prog-<module>   { steps: {s1: {u, d, t, day}}, quiz: {<ts>: {u, score, total, wrong}}, explain: {q9: {u, text}},
//                     rebuild: {<ts>: {u, ok, note, day}}, checkpoint: {u, pass} }
//   srs-<module>    { on: {u, v}, cards: {k1: {u, s, d, last, due, reps, lapses, first}} }
//   own-cards-<yyyy-mm> { cards: {<id>: {u, front, back, mod, del, s, d, last, due, reps, lapses, first}} }   (the month a card was made in)
//   act-<year>      { days: {"2026-12-23@<device>": {u, min, steps, cards}} }
//   journal-<yyyy-mm> { entries: {<id>: {u, t, day, kind, text, mod, cause, fix, del}} }
import { bus, debounce } from './core.js';

const NS = 'aisadhana:v1:';
const docs = new Map();
const pending = new Set();
export const storage = { ok: true };

function lsGet(k) { try { return localStorage.getItem(k); } catch { storage.ok = false; return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch { if (storage.ok) { storage.ok = false; bus.emit('storage-failed'); } } }
function lsDel(k) { try { localStorage.removeItem(k); } catch { storage.ok = false; } }

export function loadLocal() {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(NS + 'doc:')) continue;
      try { const v = JSON.parse(localStorage.getItem(k)); if (v && typeof v === 'object') docs.set(k.slice(NS.length + 4), v); } catch { /* skip a corrupt entry */ }
    }
    // A browser that lets the site read but not write (blocked or full storage) must be noticed now, while app.js
    // can still warn the learner, not when the first change fails silently.
    localStorage.setItem(NS + 'probe', '1');
    localStorage.removeItem(NS + 'probe');
  } catch { storage.ok = false; }
  // "Erase everything" may have run in a tab that never had some document in memory: nothing older than the reset is loaded.
  const t = resetAt();
  if (t) for (const [id, d] of docs) docs.set(id, prune(d, t));
}

// ---- other tabs of this browser: localStorage is shared, this tab's memory is not ----
const readStored = (id) => { try { return JSON.parse(lsGet(NS + 'doc:' + id) || 'null'); } catch { return null; } };
/** Fold a copy of a document that another tab saved into this tab's memory. True if that changed anything here. */
function absorb(id, incoming) {
  if (!isObj(incoming)) return false;
  const before = stable(docs.get(id));
  const t0 = resetAt();
  docs.set(id, merge(docs.get(id), incoming));
  const t = resetAt();
  if (t && t !== t0) for (const k of [...docs.keys()]) docs.set(k, prune(docs.get(k), t)); // the other tab erased everything
  else if (t) docs.set(id, prune(docs.get(id), t));
  return stable(docs.get(id)) !== before;
}

const flush = debounce(() => {
  absorb('meta', readStored('meta')); // first: an erase made in another tab must be known before anything is written back
  for (const id of pending) {
    absorb(id, readStored(id)); // another tab may have saved this document since this tab read it: add to it, never overwrite it
    const d = docs.get(id);
    if (d) lsSet(NS + 'doc:' + id, JSON.stringify(d)); else lsDel(NS + 'doc:' + id);
  }
  pending.clear();
}, 200);
window.addEventListener('pagehide', () => { flush.flush(); saveUi.flush(); });
// On a phone the page is often frozen and discarded without "pagehide"; "hidden" is the last moment that is sure to come.
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { flush.flush(); saveUi.flush(); } });
// Another tab saved a document: take it in at once, so that this tab shows it.
window.addEventListener('storage', (e) => {
  if (!e.key || !e.key.startsWith(NS + 'doc:') || !e.newValue) return;
  let incoming = null;
  try { incoming = JSON.parse(e.newValue); } catch { return; }
  const id = e.key.slice(NS.length + 4);
  const t0 = resetAt();
  if (absorb(id, incoming)) bus.emit('data', resetAt() !== t0 ? '*' : id);
});

export const docIds = () => [...docs.keys()];
export const peek = (id) => docs.get(id);
export function doc(id) {
  let d = docs.get(id);
  if (!d) { d = { u: 0 }; docs.set(id, d); }
  return d;
}

// A name for this browser, for counters that two devices must not overwrite (see logActivity). Kept here only, never synced.
export const device = (() => { let v = lsGet(NS + 'device'); if (!v) { v = Math.random().toString(36).slice(2, 8); lsSet(NS + 'device', v); } return v; })();

let remote = null; // set by sync.js: { touch(id) }
export function setRemote(r) { remote = r; }

/**
 * Change a document. `fn(doc, now)` mutates it; every record it touches must get `u = now`. `now` is a time stamp for
 * merging, not the time of day: when this device's clock is behind the one that made the copy it changes, or that
 * erased everything, `now` is just after that. Otherwise the merge would take the older text back.
 */
export function change(id, fn) {
  // Start from what is saved, not from what this tab remembers: a tab left open since yesterday must not undo today's work.
  if (id !== 'meta') absorb('meta', readStored('meta'));
  absorb(id, readStored(id));
  const had = docs.has(id);
  const d = doc(id);
  const before = stable(d);
  const now = Math.max(Date.now(), (d.u || 0) + 1, resetAt());
  fn(d, now);
  if (stable(d) === before) { if (!had) docs.delete(id); return; } // nothing changed: no new time stamp, nothing to save or announce
  d.u = now;
  pending.add(id);
  flush();
  if (remote) remote.touch(id);
  bus.emit('data', id);
}

/** Replace a document with a merged copy that came from the server. Does not mark it for upload. */
export function adopt(id, merged) {
  docs.set(id, JSON.parse(JSON.stringify(merged))); // the store owns its documents: later changes must not write into the caller's object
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
  if (typeof a.u === 'number' || typeof b.u === 'number') out.u = Math.max(a.u || 0, b.u || 0); // maps have no `u`: do not invent one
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
  for (const [id, d] of docs) out.docs[id] = JSON.parse(JSON.stringify(d));
  return out;
}
export function importAll(data) {
  if (!data || data.app !== 'ai-sadhana' || !isObj(data.docs)) throw new Error('यह AI साधना का backup नहीं लगता।');
  // Restoring a backup after "erase everything" is a new change: records older than the reset are re-dated to now.
  // Otherwise the erased (empty, newer) documents win the merge here, and prune() drops the records on every device.
  const t = resetAt();
  const now = Math.max(Date.now(), t + 1); // newer than the erase, also on a device whose clock is behind
  const redate = (x) => {
    if (!isObj(x)) return x;
    const out = {};
    for (const [k, v] of Object.entries(x)) out[k] = redate(v);
    if (typeof out.u === 'number' && out.u < t) out.u = now;
    return out;
  };
  let n = 0;
  for (let [id, incoming] of Object.entries(data.docs)) {
    if (!/^[a-z0-9-]{1,60}$/.test(id) || !isObj(incoming)) continue;
    if (id === 'meta') {
      // Only the button in this browser erases: a marker that came in a file would drop older progress at the next load.
      const { reset, ...rest } = incoming;
      // With no map left, this meta would be one record and would replace the settings here as a whole.
      if (!Object.values(rest).some(isObj)) { n++; continue; }
      incoming = rest;
    }
    const merged = JSON.parse(JSON.stringify(merge(docs.get(id), t ? redate(incoming) : incoming)));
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
  const now = Math.max(Date.now(), ...[...docs.values()].map((d) => (d.u || 0) + 1)); // newer than all it erases, see change()
  for (const id of [...docs.keys(), 'meta']) {
    docs.set(id, id === 'meta' ? { u: now, reset: { u: now, at: now } } : { u: now });
    pending.add(id);
    if (remote) remote.touch(id);
  }
  ui = {};
  saveUi.flush();
  flush.flush();
  bus.emit('data', '*');
}
