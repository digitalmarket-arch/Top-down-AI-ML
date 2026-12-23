// Smoke tests: serves site/ on a free local port and drives it in headless Chromium.
//
//   node tests/smoke/run.cjs [--only <name,...>] [--shots]
//
// Every file in flows/ exports one flow, or an array of flows when the same subject needs more than one start:
//   { name, state, claude, init, viewport, allow, run }      only `name` and `run` are required
//   state     localStorage before the first load: { 'aisadhana:v1:doc:meta': {...} }; what is not a string is
//             stored as JSON. It is set once, so a reload keeps what the page has saved since.
//   claude    script source that defines window.claude, run before every page load
//   init      script source run before every page load, ahead of `claude`
//   viewport  { width, height }, 1280 x 800 by default
//   allow     regular expressions for the console errors and failed requests that the flow expects
//   run(page, t)   the site is first loaded by the first t.go(), so page.route and page.clock can come before it
//
// What `t` offers: ok, eq, go, store, shot (see makeT). A failed check is noted and the flow goes on; a step that
// cannot be done (t.go, a click on something missing) ends that flow only.
//
// --only takes the name of a flow or of a flow file.
const fs = require('fs');
const http = require('http');
const path = require('path');
const util = require('util');

const SITE = path.join(__dirname, '../../site');
const FLOWS = path.join(__dirname, 'flows');
const SHOTS = path.join(__dirname, 'shots');
const DOC = 'aisadhana:v1:doc:';
const FONT_HOST = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
const STEP_MS = 10000;  // the longest wait for one step of a flow
const STALL_MS = 60000; // a flow that neither checks nor moves on for this long is stopped

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const show = (v) => util.inspect(v, { depth: 6, breakLength: 160, maxStringLength: 400 }).slice(0, 1200);
const firstLines = (e, n = 4) => util.stripVTControlCharacters(String((e && e.message) || e)).split('\n').slice(0, n).join('\n').trim().slice(0, 800);

function parseArgs(argv) {
  const opts = { only: null, shots: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--shots') opts.shots = true;
    else if (argv[i] === '--only') {
      opts.only = (argv[++i] || '').split(',').map((s) => s.trim()).filter(Boolean);
      if (!opts.only.length) throw new Error('--only needs a comma-separated list of flow names');
    } else throw new Error(`unknown argument: ${argv[i]}`);
  }
  return opts;
}

/** All flows, and the flow files that could not be read. */
function readFlows() {
  const flows = [];
  const broken = [];
  for (const file of fs.readdirSync(FLOWS).filter((f) => f.endsWith('.cjs')).sort()) {
    try {
      for (const flow of [require(path.join(FLOWS, file))].flat()) {
        if (!flow || typeof flow.name !== 'string' || typeof flow.run !== 'function') throw new Error('a flow needs `name` and `run`');
        const twin = flows.find((f) => f.name === flow.name);
        if (twin) throw new Error(`the name "${flow.name}" is already used in ${twin.file}.cjs`);
        flows.push({ ...flow, file: path.basename(file, '.cjs') });
      }
    } catch (e) { broken.push({ name: file, problems: [`the file could not be read: ${firstLines(e)}`] }); }
  }
  return { flows, broken };
}

function pick(flows, only) {
  if (!only) return flows;
  const known = new Set(flows.flatMap((f) => [f.name, f.file]));
  const unknown = only.filter((n) => !known.has(n));
  if (unknown.length) throw new Error(`no such flow: ${unknown.join(', ')}. Known: ${[...known].join(', ')}`);
  return flows.filter((f) => only.includes(f.name) || only.includes(f.file));
}

function serve() {
  const server = http.createServer((req, res) => {
    let file = '';
    try { file = path.join(SITE, decodeURIComponent(new URL(req.url, 'http://x').pathname)); } catch { /* a bad address is a 404 */ }
    if (file === SITE + path.sep) file = path.join(SITE, 'index.html');
    if (!file.startsWith(SITE + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((ready, fail) => { server.on('error', fail).listen(0, '127.0.0.1', () => ready(server)); });
}

/** What a flow gets as `t`. `note(text)` records a failure, `beat()` says that the flow is still moving. */
function makeT(page, base, { shots, note, beat }) {
  const at = () => (page.url().startsWith(base) ? page.url().slice(base.length) : page.url());
  const drawn = () => { const m = document.getElementById('main'); return !document.getElementById('boot') && !!m && m.childElementCount > 0 && !window.__smokeWait; };
  // A forgotten `await` would pass every t.ok. The promise itself is let go of; its own failure says nothing new.
  const notAwaited = (values, label) => { for (const v of values) if (v instanceof Promise) v.catch(() => {}); note(`${label}: not awaited (at ${at()})`); };
  return {
    ok(cond, label) { beat(); if (cond instanceof Promise) notAwaited([cond], label); else if (!cond) note(`${label}: expected a true value, saw ${show(cond)} (at ${at()})`); },
    eq(a, b, label) { beat(); if (a instanceof Promise || b instanceof Promise) notAwaited([a, b], label); else if (!util.isDeepStrictEqual(a, b)) note(`${label}: expected ${show(b)}, saw ${show(a)} (at ${at()})`); },
    /** Open a route and wait until its view has drawn. The first call loads the site. */
    async go(hash = '') {
      beat();
      const want = hash.replace(/^#?/, '#').replace(/^#$/, '');
      if (!page.url().startsWith(base)) await page.goto(base + '/' + want);
      else {
        // The old view stays in place until the new one is ready when only the tab changes, so "has content" is
        // not enough: wait for the first drawing after the change.
        await page.evaluate((to) => {
          const main = document.getElementById('main');
          if (location.hash === to || !main) { location.hash = to; return; }
          window.__smokeWait = true;
          const seen = new MutationObserver(() => { if (main.childElementCount) { window.__smokeWait = false; seen.disconnect(); } });
          seen.observe(main, { childList: true });
          location.hash = to;
        }, want);
      }
      try { await page.waitForFunction(drawn); } catch (e) {
        const seen = await page.evaluate(() => {
          const boot = document.getElementById('boot');
          const main = document.getElementById('main');
          return boot ? `#boot is still there and reads "${boot.innerText.split(/\s+/).join(' ')}"` : !main ? 'there is no #main' : main.childElementCount ? 'the old view is still there' : '#main is empty';
        }).catch(() => firstLines(e));
        throw new Error(`t.go('${hash}') did not get a drawn page: ${seen}`);
      }
      beat();
    },
    /** A stored document, or null. store.js saves 200 ms late, so a later timer of the same page is awaited first
     *  (with a paused page.clock it never comes: advance the clock before calling this). */
    async store(docId) {
      beat();
      await Promise.race([page.evaluate(() => new Promise((done) => { setTimeout(done, 250); })), sleep(1500)]);
      return page.evaluate((key) => JSON.parse(localStorage.getItem(key)), DOC + docId);
    },
    /** With --shots: a picture of the whole page as tests/smoke/shots/<name>.png. Otherwise nothing. */
    async shot(name) {
      beat();
      if (!shots) return;
      if (!/^[\w-]+$/.test(name)) throw new Error(`a screenshot name has only letters, digits, - and _: ${name}`);
      await page.evaluate(() => document.fonts.ready.then(() => null));
      await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true });
      beat();
    },
  };
}

/** Run one flow in its own browser context. Returns its failures. */
async function runFlow(browser, base, flow, { shots, setNote }) {
  const problems = [];
  let open = true;
  let checks = 0;
  let last = Date.now();
  const note = (text) => { if (open) problems.push(text); };
  setNote((text) => problems.push(text)); // closing the page is what brings some of these to light
  // With --shots the real fonts are asked for; a machine without a network then only gets plainer pictures.
  const expected = (url, text = '') => (shots && FONT_HOST.test(url)) || (flow.allow || []).some((re) => url.search(re) >= 0 || text.search(re) >= 0);

  const localStorage = Object.entries(flow.state || {}).map(([name, v]) => ({ name, value: typeof v === 'string' ? v : JSON.stringify(v) }));
  const context = await browser.newContext({ baseURL: base, viewport: flow.viewport || { width: 1280, height: 800 }, storageState: { cookies: [], origins: [{ origin: base, localStorage }] } });
  let watch = null;
  try {
    context.setDefaultTimeout(STEP_MS);
    if (!shots) await context.route(FONT_HOST, (route) => route.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    const before = [flow.init, flow.claude].filter(Boolean).join('\n;\n');
    if (before) await context.addInitScript(before);

    context.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      const from = msg.location().url;
      if (!expected(from, msg.text())) note(`console error: ${firstLines(msg.text())} (from ${from || 'the page'})`);
    });
    context.on('weberror', (err) => note(`uncaught error: ${firstLines((err.error() && err.error().stack) || err.error())}`));
    context.on('requestfailed', (req) => {
      if (!expected(req.url())) note(`failed request: ${req.url()} (${(req.failure() || {}).errorText})`);
    });

    const page = await context.newPage();
    const beat = () => { last = Date.now(); };
    const t = makeT(page, base, { shots, note, beat });
    for (const k of ['ok', 'eq']) { const check = t[k]; t[k] = (...a) => { checks++; check(...a); }; }
    const stalled = new Promise((_, fail) => {
      watch = setInterval(() => { if (Date.now() - last > STALL_MS) fail(new Error(`stopped: nothing happened for ${STALL_MS / 1000} s`)); }, 1000);
    });
    const run = Promise.resolve().then(() => flow.run(page, t));
    run.catch(() => {}); // after a stall the closed page rejects it once more
    await Promise.race([run, stalled]);
    await sleep(100); // an error of the last step can arrive a moment later
    if (!checks) note('the flow made no check');
  } catch (e) {
    note(`the flow stopped: ${firstLines(e, 6)}`);
  } finally {
    clearInterval(watch);
    open = false;
    await context.close().catch(() => {});
  }
  return { problems, checks };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const { flows, broken } = readFlows();
  const chosen = pick(flows, opts.only);
  const failed = [...broken];
  if (opts.shots) fs.mkdirSync(SHOTS, { recursive: true });

  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await require('playwright').chromium.launch();
  // A step that a flow forgot to await must not take the other flows down with it.
  let noteNow = () => {};
  process.on('unhandledRejection', (e) => noteNow(`a step that was not awaited failed: ${firstLines(e)}`));
  try {
    for (const flow of chosen) {
      const started = Date.now();
      const { problems, checks } = await runFlow(browser, base, flow, { shots: opts.shots, setNote: (fn) => { noteNow = fn; } })
        .catch((e) => ({ problems: [`the flow could not start: ${firstLines(e)}`], checks: 0 }));
      console.log(`${problems.length ? 'FAIL' : 'ok  '} ${flow.name}  (${checks} checks, ${((Date.now() - started) / 1000).toFixed(1)} s)`);
      if (problems.length) failed.push({ name: flow.name, problems });
    }
  } finally {
    await browser.close().catch(() => {});
    server.close();
  }

  if (!failed.length) { console.log(`\nPASS: ${chosen.length} flows`); return; }
  console.log('\nFailures:');
  for (const f of failed) {
    console.log(`\n${f.name}`);
    const counts = new Map();
    for (const p of f.problems) counts.set(p, (counts.get(p) || 0) + 1);
    for (const [p, n] of counts) console.log(`  - ${p.replace(/\n/g, '\n    ')}${n > 1 ? `  [${n} times]` : ''}`);
  }
  console.log(`\nFAIL: ${failed.map((f) => f.name).join(', ')}`);
  process.exitCode = 1;
}

main().catch((e) => { console.error(`smoke: ${e.message}`); process.exitCode = 1; });
