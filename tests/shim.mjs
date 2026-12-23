// Browser shim for running site/js/{core,store,srs,course}.js under Node (no browser, no build step).
// Import this file BEFORE anything from site/js. It installs, on globalThis:
//   - a controllable clock: Date.now(), new Date() and setTimeout/clearTimeout all follow `clock`
//   - window (addEventListener / matchMedia / requestAnimationFrame), a minimal document, localStorage
//   - fetch() that reads the course data files from the copied site folder (or from in-memory fixtures)
// and it exports `world()`, which loads a FRESH copy of the site modules (their module-level state is
// otherwise shared), so that every scenario starts from an empty store, and two "tabs" or two "devices"
// can exist side by side.
//
// One browser has one localStorage; two devices have two. A plain global cannot be both, so each world's
// modules are given their own `localStorage` name: while a module is loaded for world N, one declaration is
// put in front of its first line (`const localStorage = <the storage of world N>;`). Nothing else in the
// source is touched, line numbers stay the same, and the files on disk are never changed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { register } from 'node:module';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
/**
 * The site folder under test: SITE_DIR=/abs/path/to/site if set; else ./site next to this file (a copy made for
 * an audit); else ../site (this file living in the repository's tests/ folder).
 */
export const SITE = path.resolve(process.env.SITE_DIR || (fs.existsSync(path.join(HERE, 'site', 'js')) ? path.join(HERE, 'site') : path.join(HERE, '..', 'site')));

// ---------------------------------------------------------------- clock and timers
const RealDate = Date;
const realSetTimeout = globalThis.setTimeout;
const realClearTimeout = globalThis.clearTimeout;
let timers = [];
let timerSeq = 0;

export const clock = {
  now: new RealDate(2026, 11, 23, 10, 0, 0).getTime(),
  /** Jump to an absolute time (ms). Timers that became due are run in order. Moving backwards runs nothing. */
  set(ts) { if (ts >= this.now) this.advance(ts - this.now); else this.now = ts; return this.now; },
  /** Move forward by `ms`, running the timers that fall due, each at its own time. */
  advance(ms) {
    const target = this.now + ms;
    for (;;) {
      const next = timers.filter((t) => t.at <= target).sort((a, b) => a.at - b.at || a.id - b.id)[0];
      if (!next) break;
      timers = timers.filter((t) => t !== next);
      if (next.at > this.now) this.now = next.at;
      next.fn(...next.args);
    }
    this.now = target;
    return this.now;
  },
  /** Run every pending timer now (as if enough time had passed) without moving the clock. */
  runTimers() {
    let guard = 0;
    while (timers.length && guard++ < 10000) {
      const next = timers.sort((a, b) => a.at - b.at || a.id - b.id)[0];
      timers = timers.filter((t) => t !== next);
      next.fn(...next.args);
    }
  },
  pending: () => timers.length,
  dropTimers() { timers = []; },
};

class FakeDate extends RealDate {
  constructor(...args) { if (args.length === 0) super(clock.now); else super(...args); }
  static now() { return clock.now; }
}
globalThis.Date = FakeDate;
globalThis.setTimeout = (fn, ms = 0, ...args) => { const id = ++timerSeq; timers.push({ id, at: clock.now + Math.max(0, +ms || 0), fn, args }); return id; };
globalThis.clearTimeout = (id) => { timers = timers.filter((t) => t.id !== id); };
export const real = { Date: RealDate, setTimeout: realSetTimeout, clearTimeout: realClearTimeout };

/** Local wall-clock time -> ms, in whatever time zone the process runs in. at('2026-12-23', '02:59') */
export function at(day, hm = '12:00') {
  const [y, m, d] = day.split('-').map(Number);
  const [hh, mm = 0, ss = 0] = hm.split(':').map(Number);
  return new RealDate(y, m - 1, d, hh, mm, ss).getTime();
}

// ---------------------------------------------------------------- window, document, storage
export function makeStorage(opts = {}) {
  const m = new Map();
  return {
    get length() { return m.size; },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => { if (opts.failRead) throw new Error('SecurityError'); return m.has(String(k)) ? m.get(String(k)) : null; },
    setItem: (k, v) => { if (opts.failWrite) throw new Error('QuotaExceededError'); m.set(String(k), String(v)); },
    removeItem: (k) => { m.delete(String(k)); },
    clear: () => m.clear(),
    _map: m,
    _opts: opts,
  };
}

const winListeners = new Map(); // type -> Set<fn>; shared by every world, like several tabs would not be, see world().fire
const win = {
  addEventListener(type, fn) { (winListeners.get(type) || winListeners.set(type, new Set()).get(type)).add(fn); },
  removeEventListener(type, fn) { winListeners.get(type)?.delete(fn); },
  matchMedia: (q) => ({ media: q, matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
  requestAnimationFrame: (fn) => globalThis.setTimeout(() => fn(clock.now), 16),
  cancelAnimationFrame: (id) => globalThis.clearTimeout(id),
  scrollTo() {},
  scrollY: 0,
};
globalThis.window = win;
globalThis.requestAnimationFrame = win.requestAnimationFrame;
globalThis.matchMedia = win.matchMedia;
globalThis.document = {
  getElementById: () => null,
  querySelector: () => null,
  querySelectorAll: () => [],
  // document events live in the same registry as window events, under 'document:<type>'
  addEventListener(type, fn) { win.addEventListener('document:' + type, fn); },
  removeEventListener(type, fn) { win.removeEventListener('document:' + type, fn); },
  documentElement: { getAttribute: () => null, setAttribute() {}, removeAttribute() {} },
  activeElement: null,
  visibilityState: 'visible',
};
globalThis.localStorage = makeStorage();

/** Fire a window event (e.g. 'pagehide') at the listeners registered by one world, or by all of them. */
export function fire(type, ev = {}, only = null) {
  for (const fn of [...(winListeners.get(type) || [])]) { if (!only || only.has(fn)) fn({ type, ...ev }); }
}

// ---------------------------------------------------------------- fetch: course data from disk or fixtures
export const files = new Map(); // 'data/modules/x1.json' -> object (served instead of the file on disk)
export const fetchLog = [];
globalThis.fetch = async (url) => {
  const rel = String(url).replace(/^\.?\//, '').split('?')[0];
  fetchLog.push(rel);
  if (files.has(rel)) { const body = JSON.stringify(files.get(rel)); return { ok: true, status: 200, json: async () => JSON.parse(body), text: async () => body }; }
  const file = path.join(SITE, rel);
  if (!file.startsWith(SITE + path.sep) || !fs.existsSync(file)) return { ok: false, status: 404, json: async () => { throw new Error('404'); }, text: async () => '' };
  const body = fs.readFileSync(file, 'utf8');
  return { ok: true, status: 200, json: async () => JSON.parse(body), text: async () => body };
};

// ---------------------------------------------------------------- fresh module instances per "world"
// A resolve hook: whatever a module loaded with ?world=N imports gets the same ?world=N, so N names one
// private copy of core/store/srs/course. A load hook: such a module sees the localStorage of its own world.
// The files on disk are never changed.
const worlds = (globalThis.__auditWorlds = new Map()); // N -> { storage }
const hook = `
export async function resolve(specifier, context, nextResolve) {
  const r = await nextResolve(specifier, context);
  const m = context.parentURL && /[?&]world=([\\w-]+)/.exec(context.parentURL);
  if (m && r.url.startsWith('file:') && !/[?&]world=/.test(r.url)) return { ...r, url: r.url + (r.url.includes('?') ? '&' : '?') + 'world=' + m[1] };
  return r;
}
export async function load(url, context, nextLoad) {
  const r = await nextLoad(url, context);
  const m = /[?&]world=(\\d+)/.exec(url);
  if (!m || r.format !== 'module' || r.source == null) return r;
  const src = typeof r.source === 'string' ? r.source : Buffer.from(r.source).toString('utf8');
  return { ...r, source: 'const localStorage = globalThis.__auditWorlds.get(' + m[1] + ').storage; ' + src };
}`;
register('data:text/javascript,' + encodeURIComponent(hook));

let worldSeq = 0;
/**
 * Load a fresh instance of the site logic.
 *   storage: a makeStorage() to use as this world's localStorage (default: a new empty one).
 *            Pass another world's `storage` to model a second tab of the same browser.
 *   boot:    run store.loadLocal() and course.loadIndex() like app.js start() does (default true).
 *   index:   an object to use as course.index instead of data/index.json (a fixture course).
 * Every world reads and writes its own `storage` (see the note at the top), whichever world was made last.
 */
export async function world({ storage = makeStorage(), boot = true, index = null } = {}) {
  clock.runTimers();
  globalThis.localStorage = storage;
  const n = ++worldSeq;
  worlds.set(n, { storage });
  const mine = new Set();
  /** Run `load`, and count the window and document listeners registered meanwhile as this world's. */
  const own = async (load) => {
    const before = new Map([...winListeners].map(([k, v]) => [k, new Set(v)]));
    const got = await load();
    for (const [type, set] of winListeners) for (const fn of set) if (!before.get(type)?.has(fn)) mine.add(fn);
    return got;
  };
  const u = (f) => pathToFileURL(path.join(SITE, 'js', f)).href + '?world=' + n;
  const load = (f) => own(() => import(u(f)));
  const core = await load('core.js');
  const store = await load('store.js');
  const srs = await load('srs.js');
  const course = await load('course.js');
  const heard = new Map(storage._map);
  const w = {
    n, core, store, srs, course, storage,
    /** Load another file of site/js into this world, for example w.load('sync.js'). */
    load,
    fire: (type, ev) => fire(type, ev, mine),
    /** Deliver the browser's "storage" events to this tab: one for every key that changed since it last heard. */
    hear() {
      for (const [k, v] of [...storage._map]) if (heard.get(k) !== v) { const oldValue = heard.has(k) ? heard.get(k) : null; heard.set(k, v); w.fire('storage', { key: k, newValue: v, oldValue, storageArea: storage }); }
      for (const k of [...heard.keys()]) if (!storage._map.has(k)) { const oldValue = heard.get(k); heard.delete(k); w.fire('storage', { key: k, newValue: null, oldValue, storageArea: storage }); }
    },
  };
  if (boot) {
    store.loadLocal();
    if (index) course.course.index = index; else await course.loadIndex();
  }
  return w;
}
/** Kept for older scripts: worlds no longer share a global localStorage, so this only runs the pending timers. */
export function use(w) { clock.runTimers(); globalThis.localStorage = w.storage; return w; }
/**
 * The tab is closed (or reloaded): its window gets "pagehide", and whatever it still had on a timer never runs.
 * This drops EVERY pending timer, so call it only when no other open tab has something waiting.
 */
export function closeTab(w) { w.fire('pagehide'); clock.dropTimers(); }

/**
 * The phone puts the page to sleep and later throws it away (the learner switched apps): the document gets
 * "visibilitychange" with visibilityState "hidden", then nothing runs any more; "pagehide" is not delivered.
 * Like closeTab(), this drops EVERY pending timer.
 */
export function sleepTab(w) {
  globalThis.document.visibilityState = 'hidden';
  w.fire('document:visibilitychange');
  globalThis.document.visibilityState = 'visible';
  clock.dropTimers();
}

/** What is saved in a storage, parsed: { 'prog-p1m1': {...}, ... } */
export function saved(storage, ns = 'aisadhana:v1:doc:') {
  const out = {};
  for (const [k, v] of storage._map) if (k.startsWith(ns)) out[k.slice(ns.length)] = JSON.parse(v);
  return out;
}
