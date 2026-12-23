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
function run(fixes, args = ['p0']) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'res-checked-'));
  made.push(root);
  const put = (p, v) => {
    fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true });
    fs.writeFileSync(path.join(root, p), typeof v === 'string' ? v : JSON.stringify(v));
  };
  put('site/data/index.json', { phases: [{ id: 'p0', mods: ['p0m1', 's1'] }, { id: 'p1', mods: ['p1m1'] }] });
  put('site/data/resources.json', [
    { id: 'alpha', url: 'https://alpha.example/a', search: 'alpha search words', mods: ['p0m1'] },
    { id: 'beta', url: '', search: 'beta search words', mods: ['s1'] },
    { id: 'gamma', url: 'https://gamma.example/g', search: 'gamma search words', mods: ['p1m1'] },
    { id: 'unused', url: 'https://unused.example/u', search: 'unused search words', mods: [] },
  ]);
  put('tools/authoring/resources.hi/part1.json', [{ id: 'alpha', urlConcern: '' }, { id: 'beta', urlConcern: 'beta may have moved' }]);
  if (fixes !== undefined) put('tools/authoring/resource-fixes.json', fixes);
  const r = spawnSync(process.execPath, [SCRIPT, '--root', root, ...args], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}

const DATE = { checked: '2026-12-23' };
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
  const r = run({ alpha: DATE, beta: { url: 'https://beta.example/new', ...DATE } });
  assert.equal(r.code, 0, r.out);
});

test('an empty url with a note passes', () => {
  const r = run({ alpha: DATE, beta: { url: '', note: 'could not be confirmed' } });
  assert.equal(r.code, 0, r.out);
});

test('an empty url without a note does not pass', () => {
  for (const beta of [{ url: '' }, { url: '', note: '  ' }]) {
    const r = run({ alpha: DATE, beta });
    assert.equal(r.code, 1);
    assert.ok(listed(r.out, 'beta') && !listed(r.out, 'alpha'), r.out);
  }
});

test('a bad date does not pass', () => {
  for (const checked of ['23-12-2026', '2026-12-3', '', true, '2026-12-23 maybe']) {
    const r = run({ alpha: { checked }, beta: DATE });
    assert.equal(r.code, 1, `checked = ${JSON.stringify(checked)}`);
    assert.ok(listed(r.out, 'alpha') && !listed(r.out, 'beta'), r.out);
  }
});

test('an unknown phase id is named', () => {
  const r = run({ alpha: DATE, beta: DATE }, ['p0', 'p9']);
  assert.equal(r.code, 1);
  assert.match(r.out, /p9/);
});

test('a record for an id that is not in the registry is named', () => {
  const r = run({ alpha: DATE, beta: DATE, alhpa: DATE });
  assert.equal(r.code, 1);
  assert.match(r.out, /alhpa/);
});

test('a url that does not start with https:// is named', () => {
  const r = run({ alpha: { url: 'http://alpha.example/a', ...DATE }, beta: DATE });
  assert.equal(r.code, 1);
  assert.match(r.out, /alpha.*http:\/\/alpha\.example\/a/);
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
