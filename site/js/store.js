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
export const storage = { ok: true, wrote: true }; // ok: this browser keeps what it is given; wrote: the last save of documents was kept whole

/** The browser refused: whoever shows where the work is kept hears of it, once. */
function refused() { if (!storage.ok) return; storage.ok = false; bus.emit('storage-failed'); }
function lsGet(k) { try { return localStorage.getItem(k); } catch { refused(); return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch { refused(); return false; } }
function lsDel(k) { try { localStorage.removeItem(k); } catch { refused(); } }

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
function storedIds() {
  const out = [];
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(NS + 'doc:')) out.push(k.slice(NS.length + 4)); } } catch { refused(); }
  return out;
}
/** Fold a copy of a document that another tab saved into this tab's memory. True if that changed anything here. */
function absorb(id, incoming) {
  if (!isObj(incoming)) return false;
  const before = stable(docs.get(id));
  const t0 = resetAt();
  docs.set(id, merge(docs.get(id), incoming));
  const t = resetAt();
  if (t && t !== t0) { // the other tab erased everything: the drafts this tab remembers go as well
    for (const k of [...docs.keys()]) docs.set(k, prune(docs.get(k), t));
    reloadUi();
  } else if (t) docs.set(id, prune(docs.get(id), t));
  return stable(docs.get(id)) !== before;
}

/**
 * What this tab took in by the way: the storage event that comes later finds nothing new in it. So the page and sync.js
 * hear of it here; they would otherwise never know. `t0`: resetAt() before it was taken in.
 */
function announce(ids, t0) {
  if (resetAt() !== t0) bus.emit('data', '*'); else for (const id of ids) bus.emit('data', id);
}

const flush = debounce(() => {
  let all = true;
  const t0 = resetAt();
  const news = [];
  const take = (id) => { if (absorb(id, readStored(id))) news.push(id); };
  take('meta'); // first: an erase made in another tab must be known before anything is written back
  for (const id of pending) {
    take(id); // another tab may have saved this document since this tab read it: add to it, never overwrite it
    const d = docs.get(id);
    if (d) all = lsSet(NS + 'doc:' + id, JSON.stringify(d)) && all; else lsDel(NS + 'doc:' + id);
  }
  pending.clear();
  storage.wrote = all;
  announce(news, t0);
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
 * The time stamp of a new change: the clock, but always later than the last erase and than the `times` it replaces.
 * A clock that ran ahead and was then corrected would otherwise make today's work older than yesterday's, and lose it.
 */
const stampAfter = (...times) => Math.max(Date.now(), resetAt() + 1, ...times.map((t) => (t || 0) + 1));

/**
 * Change a document. `fn(doc, now)` mutates it; every record it touches must get `u = now`. `now` only orders
 * changes and can be ahead of the clock: for a day or a time the learner sees, use Date.now().
 */
export function change(id, fn) {
  // Start from what is saved, not from what this tab remembers: a tab left open since yesterday must not undo today's work.
  const t0 = resetAt();
  const news = [...new Set(['meta', id])].filter((x) => absorb(x, readStored(x)));
  const had = docs.has(id);
  const d = doc(id);
  const before = stable(d);
  const now = stampAfter(d.u);
  fn(d, now);
  if (stable(d) !== before) {
    d.u = now;
    pending.add(id);
    flush();
    if (remote) remote.touch(id);
    if (!news.includes(id)) news.push(id);
  } else if (!had) docs.delete(id); // nothing changed: no new time stamp, nothing to save
  announce(news, t0);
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
// Every tab has its own copy in memory, so a tab saves only the keys it changed itself: writing the whole object would
// put this tab's old copy over a draft that another tab has just saved.
const readUi = () => { try { const v = JSON.parse(lsGet(NS + 'ui') || '{}'); return isObj(v) ? v : {}; } catch { return {}; } };
let ui = readUi();
const uiTouched = new Set(); // keys changed here and not saved yet
function reloadUi() { uiTouched.clear(); ui = readUi(); }
const saveUi = debounce(() => {
  if (!uiTouched.size) return;
  const meta = readStored('meta');
  if (meta && meta.reset && meta.reset.at > resetAt()) { reloadUi(); return; } // erased in another tab a moment ago: nothing typed before that is written back
  const out = readUi();
  for (const k of uiTouched) if (k in ui) out[k] = ui[k]; else delete out[k];
  if (lsSet(NS + 'ui', JSON.stringify(out))) uiTouched.clear();
}, 300);
export const uiGet = (k, dflt) => (k in ui ? ui[k] : dflt);
export function uiSet(k, v) {
  if (v === undefined || v === '' || v === null) {
    if (!(k in ui)) return; // nothing to clear here: what is stored under this key is another tab's
    delete ui[k];
  } else ui[k] = v;
  uiTouched.add(k);
  saveUi();
}
/** Everything, for the snapshot taken before the page is replaced by a new version. Saves what was still waiting. */
export const uiAll = () => { saveUi.flush(); return ui; };
/** Put a snapshot back. In memory only: uiAll() has saved this tab's changes, the rest may be older than what is stored. */
export function uiRestore(saved) { if (isObj(saved)) ui = { ...ui, ...saved }; }

// ---- backup ----
export function exportAll() {
  const out = { app: 'ai-sadhana', v: 1, at: new Date().toISOString(), docs: {} };
  for (const [id, d] of docs) out.docs[id] = JSON.parse(JSON.stringify(d));
  return out;
}
export function importAll(data) {
  if (!data || data.app !== 'ai-sadhana' || !isObj(data.docs)) throw new Error('यह AI साधना का backup नहीं लगता।');
  absorb('meta', readStored('meta')); // first, as in change(): an erase that another tab made a moment ago decides what follows
  // Restoring a backup after "erase everything": records older than the reset are re-dated to just after it.
  // Otherwise the erased (empty, newer) documents win the merge here, and prune() drops the records on every device.
  // Not to the time of the import: work done since the reset is newer than the backup and must win.
  const t = resetAt();
  const redate = (x) => {
    if (!isObj(x)) return x;
    const out = {};
    for (const [k, v] of Object.entries(x)) out[k] = redate(v);
    if (typeof out.u === 'number' && out.u < t) out.u = t + 1;
    return out;
  };
  let n = 0;
  for (let [id, incoming] of Object.entries(data.docs)) {
    if (!/^[a-z0-9-]{1,60}$/.test(id) || !isObj(incoming)) continue;
    n++;
    // Only the button in this browser erases: a marker that came in a file would drop older progress at the next load.
    if (id === 'meta') { const { reset, ...rest } = incoming; incoming = rest; }
    // Nothing nested: a document emptied by an erase in the browser the backup comes from. It holds nothing to restore,
    // and merge() would take it for one newer record and replace the document here as a whole.
    if (!Object.values(incoming).some(isObj)) continue;
    const merged = JSON.parse(JSON.stringify(merge(docs.get(id), t ? redate(incoming) : incoming)));
    docs.set(id, merged);
    pending.add(id);
    if (remote) remote.touch(id);
  }
  flush.flush(); // at once, so that the page can say whether it was stored (storage.wrote)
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
  for (const id of storedIds()) absorb(id, readStored(id)); // also what another tab saved and this one never read
  const now = stampAfter(...[...docs.values()].map((d) => d.u));
  uiTouched.clear();
  ui = {};
  lsSet(NS + 'ui', '{}'); // before the marker: a tab that sees the marker reads this object again
  for (const id of [...docs.keys(), 'meta']) {
    docs.set(id, id === 'meta' ? { u: now, reset: { u: now, at: now } } : { u: now });
    pending.add(id);
    if (remote) remote.touch(id);
  }
  flush.flush();
  if (storage.wrote) storage.ok = true; // every document has just been stored: a browser that was full has room again
  bus.emit('data', '*');
}
