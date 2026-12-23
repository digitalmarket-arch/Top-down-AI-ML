// Keeps the learner's documents (store.js) and the artifact's database in step. The database is the copy that lasts
// and that every device shares; the browser's copy is a cache. The rules are in the design document, section B4.
//
// One document of the store is one document of the database, at data/users/<id>/<docId>. One listener on that
// collection brings everything: the first state and every later change. What it brings is merged into the store. A
// document that then differs from the server's copy is "dirty", and a queue sends it. Nothing is sent before the
// server itself has answered: a write replaces the whole document, and a cached snapshot can be older than what
// another device has saved.
import { bus } from './core.js';
import { cap } from './caps.js';
import { setRemote, adopt, merge, stable, prune, resetAt, docIds, peek, uiGet, uiSet } from './store.js';

const QUIET = 1500;        // a document is sent this long after its last change, so a burst is one write
const OTHER_TAB = 5000;    // a change made in another tab: that tab sends it itself, this one only when it has not
const MAX_FLYING = 4;      // writes on their way at the same time
const MAX_BYTES = 250000;  // the database refuses a document over 262,144
const ANSWER = 10000;      // no server snapshot after this long: say so
const REOPEN = [5000, 15000, 60000];
const REOPEN_BUDGET = [60000, 300000]; // when the platform says that a budget is used up
const RESEND = [15000, 60000, 300000]; // documents that could not be saved while the listener lives: tried again after
const PAUSE = 30000;
const GONE = ['not_granted', 'capability_disabled', 'capability_removed'];
const FINAL = ['revoked', 'invalid_argument', 'transform_error'];
const WORST_FIRST = ['stopped', 'full', 'too-big', 'unreachable'];
const DIRTY = 'dirty:'; // + docId, a ui key per document: two tabs never write over each other's list

let env = null;       // what a test may replace: cap, setTimeout, clearTimeout, online
let col = null;       // the learner's collection; null while everything stays in this browser
let gone = false;     // the capability was taken away during this visit
let live = null;      // the listener in use: { any, server, cached, stop }
let link = null;      // the problem of the connection: null, 'unreachable' or 'stopped'
let answerTimer = 0;
let reopenTimer = 0;
let tries = 0;        // listeners that ended since the server last answered
let joining = false;  // the store is taking in what the server sent
let paused = 0;       // timer of a pause of the queue
let resendTimer = 0;
let resends = 0;      // times that resendTimer was set since there was last a reason to think that the server is there

const server = new Map();  // docId -> stable() of the server's copy, as far as this page knows it
const dirty = new Set();   // documents that the server does not have as they are here
const timers = new Map();  // docId -> timer; the document is ready when it fires
const ready = new Set();   // documents that go out as soon as there is room
const flying = new Map();  // docId -> { text, by, heard } of the write on its way
const failedOnce = new Set();
const bad = new Map();     // docId -> 'unreachable' | 'full' | 'too-big' | 'stopped', until that document is saved

// ---------------------------------------------------------------- what the page shows
export function problem() {
  if (!col || gone) return null;
  const kinds = [link, ...bad.values()];
  const kind = WORST_FIRST.find((k) => kinds.includes(k));
  if (!kind) return null;
  // `retry`: a new try can help something, though perhaps not the document that is named. A lost connection can be opened
  // again, and these documents sent again; one that is too big or was refused stays so.
  const retry = !!link || kinds.includes('unreachable') || kinds.includes('full');
  // With the document, when it is one that a new try cannot help.
  return kind === 'too-big' || (kind === 'stopped' && link !== kind) ? { kind, doc: [...bad].find(([, k]) => k === kind)[0], retry } : { kind, retry };
}
export function status() {
  if (!col || gone) return 'local';
  if (problem()) return 'error';
  return live && live.server && !dirty.size ? 'synced' : 'saving';
}
let told = '';
function tell() {
  const now = JSON.stringify([status(), problem()]);
  if (now === told) return;
  told = now;
  bus.emit('sync');
}

// ---------------------------------------------------------------- start
export async function initSync(deps = {}) {
  env = { cap, setTimeout: (...a) => setTimeout(...a), clearTimeout: (t) => clearTimeout(t), online: window, ...deps };
  const both = (...ms) => Promise.all([env.cap('db', ...ms), env.cap('user', ...ms)]);
  const [db, user] = await both();
  if (db && user) return connect(db, user);
  // The host can answer after the wait was over. Until then, or for ever, everything stays in this browser.
  both(Infinity).then(([d, u]) => (d && u ? connect(d, u) : null)).catch((e) => console.warn('sync', e));
}

async function connect(db, user) {
  const id = await user.id();
  if (!id || col) return; // without an identity there is no private place, and data never goes to a shared one
  col = db.collection('data/users/' + id);
  for (const docId of docIds()) if (uiGet(DIRTY + docId)) dirty.add(docId);
  setRemote({ touch });
  bus.on('data', changed);
  env.online.addEventListener('online', () => {
    if (live) again();
    else if (link === 'unreachable') listen();
  });
  listen();
}

/**
 * The store holds something new. What the learner did here has been touched already, and take() compares what the server
 * sent. What is left came from another tab, which may be closed before it has sent it. Before the server has answered
 * nothing can be compared; its first snapshot is then compared with every document.
 */
function changed(docId) {
  if (docId === '*') for (const id of dirty) uiSet(DIRTY + id, 1); // "erase everything" empties the ui object too
  if (joining || !live || !live.server) return;
  for (const id of docId === '*' ? docIds() : [docId]) compare(id, true, OTHER_TAB);
  tell();
}

// ---------------------------------------------------------------- the listener
function listen() {
  env.clearTimeout(reopenTimer);
  env.clearTimeout(answerTimer);
  gone = false;
  const me = live = { any: false, server: false, cached: false, stop: null };
  answerTimer = env.setTimeout(() => { if (live === me) { link ||= 'unreachable'; tell(); } }, ANSWER);
  me.stop = col.onSnapshot((snap) => { if (live === me) take(me, snap); }, (e) => { if (live === me) ended(e && e.code); });
  tell();
}

function ended(code) {
  env.clearTimeout(answerTimer);
  live = null;
  if (GONE.includes(code)) { gone = true; link = null; } else if (FINAL.includes(code)) link = 'stopped';
  else {
    link = 'unreachable';
    const waits = code === 'resource_exhausted' ? REOPEN_BUDGET : REOPEN;
    reopenTimer = env.setTimeout(listen, waits[Math.min(tries, waits.length - 1)]);
    tries++;
  }
  tell();
}

/** The person asks to try again. False when that starts nothing: the platform is still connecting, or nothing here can be sent. */
export function retry() {
  if (!col) return false;
  if (!live) { listen(); return true; }
  return again('full') > 0 && live.server;
}

const plain = (doc) => (doc === undefined ? undefined : JSON.parse(JSON.stringify(doc))); // as it is sent: no undefined fields
/** Two different records of the same moment: every device must keep the same one, or they overwrite each other for ever. */
const blend = (a, b) => (stable(a) < stable(b) ? merge(a, b) : merge(b, a));

/** Merge the server's copy of a document into the store. Both copies lose what is older than the last reset. */
function join(id, theirs) {
  const t = id === 'meta' ? Math.max(resetAt(), (theirs && theirs.reset && theirs.reset.at) || 0) : resetAt();
  const mine = plain(peek(id));
  const merged = blend(prune(mine, t), prune(theirs, t));
  if (merged === undefined || stable(merged) === stable(mine)) return;
  joining = true;
  try { adopt(id, merged); } finally { joining = false; }
}

function take(me, snap) {
  const fromServer = !snap.metadata.fromCache;
  // The first snapshot and the first one from the server are compared document by document, the others by what changed.
  const whole = !me.any || (fromServer && !me.server);
  const docs = new Map(); // docId -> the copy that came, or undefined when the server has none
  if (whole) for (const d of snap.docs) docs.set(d.id, d);
  else for (const c of snap.docChanges()) if (c.type !== 'removed') docs.set(c.doc.id, c.doc); else if (fromServer) docs.set(c.doc.id, undefined);
  if (whole && fromServer) for (const id of [...docIds(), ...dirty, ...server.keys()]) if (!docs.has(id)) docs.set(id, undefined);
  // The connection is known to work when the server says something new, not when a failed write of ours is taken back.
  let news = !me.server || me.cached;
  me.any = true;
  me.cached = !fromServer;

  const fresh = new Set();
  if (fromServer) {
    me.server = true;
    for (const [id, d] of docs) {
      // Our own write shows here before the server has it, and is then not the server's copy.
      if (d && d.metadata.hasPendingWrites) continue;
      const text = d && stable(d.data());
      if (server.get(id) !== text) { news = true; fresh.add(id); }
      if (d) server.set(id, text); else server.delete(id);
      if (flying.has(id)) flying.get(id).heard = true;
    }
  }

  const before = resetAt();
  if (docs.get('meta')) join('meta', docs.get('meta').data());
  if (resetAt() > before) for (const id of docIds()) if (!docs.has(id)) docs.set(id, undefined); // a reset concerns every document
  for (const [id, d] of docs) if (id !== 'meta') join(id, d && d.data());

  // Nothing is written from here (this runs inside the platform's callback): the queue does that a moment later.
  if (me.server) for (const id of docs.keys()) compare(id, fresh.has(id));
  if (fromServer) {
    env.clearTimeout(answerTimer);
    tries = 0;
    link = null;
    if (news) again();
  }
  tell();
}

/** Is this document on the server as it is here? If not, see that it is sent after `ms`. `news`: one of the two copies is a new one. */
function compare(id, news, ms = QUIET) {
  const mine = plain(peek(id));
  if (mine === undefined || stable(mine) === server.get(id)) { if (!flying.has(id)) clean(id); return; }
  mark(id);
  if (bad.get(id) === 'too-big' && fits(mine)) bad.delete(id); // whoever has made it smaller
  if (!waits(id) && (news || !bad.has(id))) later(id, ms);
}

// ---------------------------------------------------------------- the queue
const waits = (id) => timers.has(id) || ready.has(id) || flying.has(id); // it is sent without a further reason
function mark(id) { if (!dirty.has(id)) { dirty.add(id); uiSet(DIRTY + id, 1); } } // kept in this browser: a reload sends it again
function clean(id) {
  env.clearTimeout(timers.get(id));
  timers.delete(id);
  ready.delete(id);
  bad.delete(id);
  failedOnce.delete(id);
  if (dirty.delete(id)) uiSet(DIRTY + id, null);
}

/** store.js: the learner has changed this document. */
function touch(id) {
  mark(id);
  later(id, QUIET);
  tell();
}

function later(id, ms) {
  if (bad.get(id) === 'stopped') return; // the database refuses this document: not again in this visit
  env.clearTimeout(timers.get(id));
  timers.set(id, env.setTimeout(() => { timers.delete(id); ready.add(id); pump(); tell(); }, ms));
}

/**
 * Send again what could not be saved: `also` names a kind that waits for a person, besides the unreachable ones. What
 * was too big is measured again. Returns how many documents go out.
 */
function again(also) {
  env.clearTimeout(resendTimer);
  resendTimer = resends = 0;
  let n = 0;
  for (const [id, kind] of bad) {
    if (kind !== 'unreachable' && kind !== also && !(kind === 'too-big' && fits(plain(peek(id))))) continue;
    bad.delete(id);
    ready.add(id);
    n++;
  }
  env.setTimeout(() => { pump(); tell(); }, 0);
  return n;
}

/** Try the unreachable documents without a sign that it will work. The problem stays on show until one is saved. */
function resend() {
  for (const [id, kind] of bad) if (kind === 'unreachable' && !waits(id)) ready.add(id);
  pump();
}

function pump() {
  if (!live || !live.server || paused) return;
  for (const id of ready) {
    if (flying.size >= MAX_FLYING) return;
    if (!flying.has(id)) { ready.delete(id); send(id); }
  }
}

const fits = (doc) => new TextEncoder().encode(JSON.stringify(doc)).length <= MAX_BYTES; // measured as it is sent

function send(id) {
  const doc = plain(peek(id));
  const text = stable(doc);
  if (doc === undefined || text === server.get(id)) { clean(id); return; }
  if (!fits(doc)) { bad.set(id, 'too-big'); return; }
  if (bad.get(id) === 'too-big') bad.delete(id);
  const write = { text, by: live, heard: false };
  flying.set(id, write);
  col.doc(id).set(doc).then(() => saved(id, write), (e) => failed(id, write, e)).then(() => { pump(); tell(); });
}

function saved(id, write) {
  flying.delete(id);
  bad.delete(id);
  failedOnce.delete(id);
  // If the server's copy changed meanwhile, that change may have come after this write: only an equal copy is a proof.
  if (!write.heard) server.set(id, write.text);
  compare(id, true);
  again(); // the server can be reached
}

function failed(id, write, e) {
  flying.delete(id);
  const code = e && e.code;
  if (code === 'resource_exhausted') {
    ready.add(id);
    paused ||= env.setTimeout(() => { paused = 0; pump(); tell(); }, PAUSE);
  } else if (code === 'quota_exceeded') bad.set(id, 'full');
  else if (code === 'invalid_argument' || code === 'transform_error') {
    bad.set(id, 'stopped');
    env.clearTimeout(timers.get(id));
    timers.delete(id);
    ready.delete(id);
    console.warn(`sync: the database refused "${id}"`, e);
  } else if ((code === 'revoked' || GONE.includes(code)) && live && live === write.by) {
    ready.add(id);
    live.stop();
    ended(code);
  } else if (!failedOnce.has(id)) {
    failedOnce.add(id);
    later(id, 1000 + Math.random() * 2000);
  } else {
    failedOnce.delete(id);
    bad.set(id, 'unreachable');
    // Nothing may ever happen on this page again, and the server can recover without a word.
    resendTimer ||= env.setTimeout(() => { resendTimer = 0; resend(); tell(); }, RESEND[Math.min(resends++, RESEND.length - 1)]);
  }
}

/** The page is being hidden, perhaps for good: do not wait for the end of a burst. */
function sendNow() {
  for (const [id, timer] of timers) { env.clearTimeout(timer); ready.add(id); }
  timers.clear();
  resend();
}
// Registered here and not in initSync(), after store.js has registered its own: the browser's copy is saved first.
window.addEventListener('pagehide', sendNow);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') sendNow(); else if (col) again(); });
