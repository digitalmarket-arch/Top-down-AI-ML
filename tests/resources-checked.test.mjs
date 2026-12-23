// Tests for tools/check-resources-checked.mjs on small made-up folders.
// Usage: node --test tests/resources-checked.test.mjs
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../tools/check-resources-checked.mjs');
const made = [];
after(() => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

// Phase p0 has a module and a sprint. `beta` has no address and carries a doubt. `gamma` belongs to p1.
// `fixes` is the content of resource-fixes.json: an object, a raw string, or undefined for no file.
// resources.json is written as tools/build-index.mjs would write it from these fixes; `built` replaces single entries.
// `source` changes single source entries. `gamma` and `unused` have no Hinglish entry, only a raw one.
function run(fixes, args = ['p0'], built = {}, source = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'res-checked-'));
  made.push(root);
  const put = (p, v) => {
    fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true });
    fs.writeFileSync(path.join(root, p), typeof v === 'string' ? v : JSON.stringify(v));
  };
  put('site/data/index.json', { phases: [{ id: 'p0', mods: ['p0m1', 's1'] }, { id: 'p1', mods: ['p1m1'] }] });
  const entries = [
    { id: 'alpha', url: 'https://alpha.example/a', search: 'alpha search words', mods: ['p0m1'] },
    { id: 'beta', url: '', search: 'beta search words', mods: ['s1'] },
    { id: 'gamma', url: 'https://gamma.example/g', search: 'gamma search words', mods: ['p1m1'] },
    { id: 'unused', url: 'https://unused.example/u', search: 'unused search words', mods: [] },
  ];
  put('site/data/resources.json', entries.map((r) => ({ ...r, ...copied(fixes?.[r.id]), ...built[r.id] })));
  put('tools/authoring/resources.raw.json', entries.map(({ id, url }) => ({ id, url, ...source[id] })));
  put('tools/authoring/resources.hi/part1.json', [
    { id: 'alpha', url: 'https://alpha.example/a', urlConcern: '', ...source.alpha },
    { id: 'beta', url: '', urlConcern: 'beta may have moved', ...source.beta },
  ]);
  if (fixes !== undefined) put('tools/authoring/resource-fixes.json', fixes);
  const r = spawnSync(process.execPath, [SCRIPT, '--root', root, ...args], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}

const copied = (rec) => Object.fromEntries(Object.entries(rec || {}).filter(([k]) => k === 'url' || k === 'checked'));
const DATE = { checked: '2026-12-23' };
const BETA = { url: 'https://beta.example/new', ...DATE };
const listed = (out, id) => new RegExp(`^ +${id}\\b`, 'm').test(out);

test('nothing recorded: lists every resource of the phase with its address or search phrase and doubt', () => {
  const r = run(undefined);
  assert.equal(r.code, 1);
  assert.ok(listed(r.out, 'alpha') && listed(r.out, 'beta'), r.out);
  assert.ok(!listed(r.out, 'gamma') && !listed(r.out, 'unused'), r.out);
  assert.match(r.out, /https:\/\/alpha\.example\/a/);
  assert.match(r.out, /beta search words/);
  assert.match(r.out, /beta may have moved/);
  assert.match(r.out, /\b2 resources\b/);
});

test('several phases are taken together', () => {
  const r = run({}, ['p0', 'p1']);
  assert.ok(listed(r.out, 'alpha') && listed(r.out, 'gamma'), r.out);
  assert.match(r.out, /\b3 resources\b/);
});

test('a checked record passes', () => {
  const r = run({ alpha: DATE, beta: BETA });
  assert.equal(r.code, 0, r.out);
});

test('an empty url with a note passes', () => {
  const r = run({ alpha: DATE, beta: { url: '', note: 'could not be confirmed' } });
  assert.equal(r.code, 0, r.out);
});

test('an empty url without a note does not pass', () => {
  for (const beta of [{ url: '' }, { url: '', note: '  ' }, { url: '', note: '\u200b' }, { url: '', note: '\u3164' }, { url: '', note: '- ?' }, { url: '', note: ['x'] }, { url: '', ...DATE }, DATE]) {
    const r = run({ alpha: DATE, beta });
    assert.equal(r.code, 1);
    assert.ok(listed(r.out, 'beta') && !listed(r.out, 'alpha'), r.out);
  }
});

test('a bad date does not pass', () => {
  for (const checked of ['23-12-2026', '2026-12-3', '', true, '2026-12-23 maybe', '2026-99-99', '2026-02-30', '2099-01-01', '0000-01-01', '2026-11-30', ['2026-12-23']]) {
    const r = run({ alpha: { checked }, beta: BETA });
    assert.equal(r.code, 1, `checked = ${JSON.stringify(checked)}`);
    assert.ok(listed(r.out, 'alpha') && !listed(r.out, 'beta'), r.out);
  }
});

test('an unknown phase id is named', () => {
  const r = run({ alpha: DATE, beta: BETA }, ['p0', 'p9']);
  assert.equal(r.code, 1);
  assert.match(r.out, /p9/);
});

test('a record for an id that is not in the registry is named', () => {
  const r = run({ alpha: DATE, beta: BETA, alhpa: DATE });
  assert.equal(r.code, 1);
  assert.match(r.out, /alhpa/);
});

test('a url that does not start with https:// is named', () => {
  const r = run({ alpha: { url: 'http://alpha.example/a', ...DATE }, beta: BETA });
  assert.equal(r.code, 1);
  assert.match(r.out, /alpha.*http:\/\/alpha\.example\/a/);
});

test('a url that is not a usable address is named', () => {
  const bad = ['https://', 'https://a b', 'https://alpha.example/a b', ' https://alpha.example/a', ['https://alpha.example/a'], null,
    'https:///x', 'https://.', 'https://...', 'https://-', 'https://a', 'https://localhost', 'https://-.-', 'https://alpha..example/a',
    'https://alpha.example:pw@other.example/a', 'https://alpha.example:99999/a',
    'https://alpha\u200b.example/a', 'https://alpha.example/\u200ba', 'https://alpha.example/a\u200d', 'https://alpha.example/a\ufeff',
    'https://alpha.example/a\ufe0f', 'https://alpha.example/\u3164', 'https://alpha.example/a\u2800'];
  for (const url of bad) {
    const r = run({ alpha: { url, ...DATE }, beta: BETA });
    assert.equal(r.code, 1, `url = ${JSON.stringify(url)}`);
    assert.match(r.out, /ERROR alpha: url/);
  }
});

test('a record with an address on classcentral.com is named: the link rule would drop it', () => {
  for (const url of ['https://www.classcentral.com/course/x', 'https://classcentral.com/x']) {
    const r = run({ alpha: { url, ...DATE }, beta: BETA }, ['p0'], { alpha: { url: '' } });
    assert.equal(r.code, 1);
    assert.match(r.out, /ERROR alpha: url.*classcentral\.com/);
  }
});

test('usual forms of an address pass', () => {
  for (const url of ['https://alpha.example', 'https://www.Alpha-Beta.example/@name/a?b=c&d=%20#e', 'https://alpha.example?x=1', 'https://alpha.example:8080/a']) {
    const r = run({ alpha: { url, ...DATE }, beta: BETA });
    assert.equal(r.code, 0, url + '\n' + r.out);
  }
});

test('a fixes file that is not one object is named, without a stack trace', () => {
  for (const file of ['null', '[]', '"text"', '7']) {
    const r = run(file);
    assert.equal(r.code, 1);
    assert.match(r.out, /ERROR .*resource-fixes\.json/);
    assert.doesNotMatch(r.out, /TypeError|\n +at /);
  }
});

test('a record that is not an object is named', () => {
  for (const rec of [null, [], '2026-12-23']) {
    const r = run({ alpha: rec, beta: BETA }, ['p0'], { alpha: {} });
    assert.equal(r.code, 1);
    assert.match(r.out, /ERROR alpha: the record/);
  }
});

test('a resources.json that was not rebuilt after a fix is named, with the command to run', () => {
  const stale = [
    [{ alpha: { url: 'https://alpha.example/new', ...DATE } }, { alpha: { url: 'https://alpha.example/a' } }],
    [{ alpha: DATE }, { alpha: { checked: undefined } }],
    [{ alpha: DATE }, { alpha: { checked: '2026-12-01' } }],
    [{ alpha: {} }, { alpha: DATE }],
  ];
  for (const [fixes, built] of stale) {
    const r = run({ beta: BETA, ...fixes }, ['p0'], built);
    assert.equal(r.code, 1, JSON.stringify(fixes));
    assert.match(r.out, /ERROR alpha: .*run node tools\/build-index\.mjs/);
  }
});

test('a record without a url: the address in resources.json must be the one of the source entry', () => {
  const old = { url: 'https://old-correction.example/x' };
  for (const [id, args] of [['alpha', ['p0']], ['gamma', ['p1']]]) {   // from the Hinglish entry, and from the raw one
    const r = run({ alpha: DATE, beta: BETA, gamma: DATE }, args, { [id]: old });
    assert.equal(r.code, 1, id);
    assert.match(r.out, new RegExp(`ERROR ${id}: url .*run node tools/build-index\\.mjs`));
    assert.equal(run({ alpha: DATE, beta: BETA, gamma: DATE }, args).code, 0, id);
  }
});

test('an address may be empty in resources.json only where the link rule drops it', () => {
  const empty = { alpha: { url: '' } };
  const stale = /ERROR alpha: url .*run node tools\/build-index\.mjs/;
  assert.match(run({ alpha: DATE }, ['p0'], empty).out, stale);
  assert.doesNotMatch(run({ alpha: DATE }, ['p0'], empty, { alpha: { url: 'http://alpha.example/a' } }).out, stale);
  assert.doesNotMatch(run({ alpha: DATE }, ['p0'], empty, { alpha: { url: 'https://www.classcentral.com/a' } }).out, stale);
  const doubt = { alpha: { urlConcern: 'alpha may have moved' } };
  assert.doesNotMatch(run({ alpha: { note: 'not found yet' } }, ['p0'], empty, doubt).out, stale);
  assert.match(run({ alpha: DATE }, ['p0'], empty, doubt).out, stale);   // the date settles the doubt, so the address is shown
});

// Runs a copy of tools/build-index.mjs on made-up sources: id -> [raw entry, Hinglish entry or null, fix record or null].
function build(sources) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'res-build-'));
  made.push(root);
  const put = (p, v) => {
    fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true });
    fs.writeFileSync(path.join(root, p), typeof v === 'string' ? v : JSON.stringify(v));
  };
  const rows = Object.entries(sources);
  const column = (i) => rows.filter(([, row]) => row[i]).map(([id, row]) => [id, row[i]]);
  put('tools/build-index.mjs', fs.readFileSync(path.join(path.dirname(SCRIPT), 'build-index.mjs'), 'utf8'));
  put('tools/authoring/briefs.json', { course: { name: 'x' }, phases: [], modules: [], labs: [] });
  put('tools/authoring/resources.raw.json', column(0).map(([id, r]) => ({ id, title: id, by: 'someone', ...r })));
  put('tools/authoring/resources.hi/part1.json', column(1).map(([id, r]) => ({ id, title: id, by: 'someone', ...r })));
  put('tools/authoring/resource-fixes.json', Object.fromEntries(column(2)));
  const r = spawnSync(process.execPath, [path.join(root, 'tools/build-index.mjs')], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return Object.fromEntries(JSON.parse(fs.readFileSync(path.join(root, 'site/data/resources.json'), 'utf8')).map((e) => [e.id, e]));
}

test('build-index.mjs copies url and checked of a fix record, and leaves its note out', () => {
  const { alpha } = build({ alpha: [{ url: 'https://alpha.example/a' }, null, { ...BETA, note: 'for authors' }] });
  assert.equal(alpha.url, BETA.url);
  assert.equal(alpha.checked, BETA.checked);
  assert.ok(!('note' in alpha));
});

test('build-index.mjs: the link rule of the website design, B3', () => {
  const A = 'https://a.example/a', B = 'https://b.example/b', doubt = 'may have moved';
  const cases = [
    ['the source address', [{ url: A }, { url: A }, null], A],
    ['the address of a fix record wins', [{ url: A }, { url: A }, { url: B, ...DATE }], B],
    ['also when it is empty', [{ url: A }, { url: A }, { url: '', note: 'gone' }], ''],
    ['not https', [{ url: 'http://a.example/a' }, null, null], ''],
    ['a catalogue page', [{ url: 'https://www.classcentral.com/a' }, null, DATE], ''],
    ['in doubt', [{ url: A }, { url: B, urlConcern: doubt }, null], ''],
    ['in doubt, with a record that has no date', [{ url: A }, { url: B, urlConcern: doubt }, { url: A, note: 'x' }], ''],
    ['in doubt, then checked', [{ url: A }, { url: B, urlConcern: doubt }, DATE], B],
  ];
  const got = build(Object.fromEntries(cases.map(([id, row]) => [id, row])));
  for (const [id, row, url] of cases) {
    assert.equal(got[id].url, url, id);
    assert.equal(got[id].checked, row[2]?.checked || '', id);
    assert.ok(!('urlConcern' in got[id]), id);
  }
});

test('build-index.mjs: seen follows the registry, and every entry has a search phrase', () => {
  const got = build({ yes: [{ verified_by_search: true }, { search: 'own phrase' }, null], no: [{ verified_by_search: false }, null, null], unsaid: [{}, null, null] });
  assert.deepEqual([got.yes.seen, got.no.seen, got.unsaid.seen], [true, false, false]);
  assert.deepEqual([got.yes.search, got.no.search], ['own phrase', 'no someone']);
});

test('unreadable JSON is named', () => {
  const r = run('{ "alpha": ');
  assert.equal(r.code, 1);
  assert.match(r.out, /resource-fixes\.json/);
});

test('no phase: says how to use it', () => {
  const r = run({}, []);
  assert.equal(r.code, 1);
  assert.match(r.out, /Usage: node tools\/check-resources-checked\.mjs/);
});
