// Tests of tools/check-ids.mjs: published ids never disappear (spec B3, "Stable ids").
// Every case works on its own copy of the module files and runs the script as a child process.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(ROOT, 'tools/check-ids.mjs');

const run = (...args) => {
  const r = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
};

// A temporary copy of the modules with a list; published: the list already holds every id of the copy.
function setup(t, { published = true } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'check-ids-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const modules = path.join(dir, 'modules');
  const list = path.join(dir, 'ids.json');
  fs.cpSync(path.join(ROOT, 'site/data/modules'), modules, { recursive: true });
  fs.writeFileSync(list, '{}\n');
  const w = {
    modules,
    list,
    file: path.join(modules, 'p1m1.json'),
    check: (...more) => run('--modules', modules, '--list', list, ...more),
    readList: () => fs.readFileSync(list, 'utf8'),
    edit(change) {
      const m = JSON.parse(fs.readFileSync(w.file, 'utf8'));
      change(m);
      fs.writeFileSync(w.file, JSON.stringify(m));
    },
  };
  if (published) {
    const r = w.check('--write');
    assert.equal(r.code, 0, r.out);
  }
  return w;
}

test('a list just written from the modules passes, with nothing new or reworded', (t) => {
  const w = setup(t);
  const r = w.check();
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /\b0 missing, 0 reworded, 0 new\b/);
});

test('the list has one id per line, sorted, each with its text', (t) => {
  const w = setup(t);
  const m = JSON.parse(fs.readFileSync(w.file, 'utf8'));
  const list = JSON.parse(w.readList());
  assert.equal(list.p1m1, m.title);
  assert.equal(list['p1m1/s1'], m.stages[0].steps[0].title);
  assert.equal(list['p1m1/c1'], m.concepts[0].term);
  assert.equal(list['p1m1/k1'], m.cards[0].front);
  assert.equal(list['p1m1/q1'], m.quiz[0].q);
  const keys = Object.keys(list);
  assert.equal(w.readList().trim().split('\n').length, keys.length + 2); // and the two braces
  const steps = keys.filter((k) => k.startsWith('p1m1/s')).map((k) => Number(k.slice(6)));
  assert.deepEqual(steps, [...steps].sort((a, b) => a - b)); // s2 before s10
});

test('a deleted item of each kind fails, naming the module and the id', (t) => {
  const w = setup(t);
  w.edit((m) => {
    m.cards = m.cards.filter((c) => c.id !== 'k3');
    m.quiz = m.quiz.filter((q) => q.id !== 'q2');
    m.concepts = m.concepts.filter((c) => c.id !== 'c4');
    m.stages[0].steps = m.stages[0].steps.filter((s) => s.id !== 's1');
  });
  const r = w.check();
  assert.equal(r.code, 1);
  assert.match(r.out, /MISSING +p1m1 card k3\b/);
  assert.match(r.out, /MISSING +p1m1 quiz question q2\b/);
  assert.match(r.out, /MISSING +p1m1 concept c4\b/);
  assert.match(r.out, /MISSING +p1m1 step s1\b/);
  assert.match(r.out, /\b4 missing\b/);
});

test('a changed step title passes and is listed with both texts', (t) => {
  const w = setup(t);
  let before;
  w.edit((m) => { before = m.stages[0].steps[0].title; m.stages[0].steps[0].title = 'नया शीर्षक'; });
  const r = w.check();
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /REWORDED +p1m1 step s1\b/);
  assert.ok(r.out.includes(before));
  assert.ok(r.out.includes('नया शीर्षक'));
  assert.match(r.out, /\b0 missing, 1 reworded, 0 new\b/);
});

test('a predict question whose code changed is listed: its prompt is often the same sentence', (t) => {
  const w = setup(t, { published: false });
  const put = (code) => w.edit((m) => {
    m.quiz = [...m.quiz.filter((q) => q.id !== 'q99'), { id: 'q99', type: 'predict', q: 'यह code क्या छापेगा?', code }];
  });
  put('print(2)');
  assert.equal(w.check('--write').code, 0);
  put('print([1, 2][0])');
  const r = w.check();
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /REWORDED +p1m1 quiz question q99\b/);
});

test('steps in another order, or in another stage, change nothing', (t) => {
  const w = setup(t);
  w.edit((m) => { m.stages[1].steps.push(m.stages[0].steps.shift()); m.cards.reverse(); });
  const r = w.check();
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /\b0 missing, 0 reworded, 0 new\b/);
});

test('a new card passes and is counted as new', (t) => {
  const w = setup(t);
  w.edit((m) => m.cards.push({ id: 'k99', front: 'नया card', back: 'जवाब' }));
  const r = w.check();
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /\b0 missing, 0 reworded, 1 new\b/);
});

test('--write after a deletion refuses and leaves the list as it was', (t) => {
  const w = setup(t);
  const before = w.readList();
  w.edit((m) => { m.cards.shift(); m.cards.push({ id: 'k99', front: 'नया card', back: 'जवाब' }); });
  const r = w.check('--write');
  assert.equal(r.code, 1);
  assert.match(r.out, /MISSING +p1m1 card k1\b/);
  assert.equal(w.readList(), before);
});

test('--write after an addition keeps every old id and adds the new one', (t) => {
  const w = setup(t);
  const before = JSON.parse(w.readList());
  w.edit((m) => m.cards.push({ id: 'k99', front: 'नया card', back: 'जवाब' }));
  const r = w.check('--write');
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(JSON.parse(w.readList()), { ...before, 'p1m1/k99': 'नया card' });
});

test('a missing module file is named once, not once per id', (t) => {
  const w = setup(t);
  fs.rmSync(w.file);
  const r = w.check();
  assert.equal(r.code, 1);
  assert.equal(r.out.match(/MISSING/g).length, 1);
  assert.match(r.out, /MISSING +module p1m1\b/);
});

test('an empty list passes', (t) => {
  const w = setup(t, { published: false });
  const r = w.check();
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /\b0 missing, 0 reworded, [1-9]\d* new\b/);
});

test('a list that cannot be read fails with its name, and --write does not replace it', (t) => {
  const w = setup(t);
  for (const text of ['{ "p1m1": ', '[]', 'null', '{ "p1m1": 5 }']) {
    fs.writeFileSync(w.list, text);
    for (const more of [[], ['--write']]) {
      const r = w.check(...more);
      assert.equal(r.code, 1, text);
      assert.match(r.out, /ids\.json/);
      assert.doesNotMatch(r.out, /\n +at /); // a message, not a stack trace
      assert.equal(w.readList(), text);
    }
  }
  fs.rmSync(w.list);
  const r = w.check('--write');
  assert.equal(r.code, 1);
  assert.match(r.out, /ids\.json/);
});

test('a module file that is not a JSON object fails with its name', (t) => {
  const w = setup(t);
  const before = w.readList();
  for (const text of ['{ "id": "p1m1", ', 'null']) {
    fs.writeFileSync(w.file, text);
    const r = w.check('--write');
    assert.equal(r.code, 1, text);
    assert.match(r.out, /p1m1\.json/);
    assert.doesNotMatch(r.out, /\n +at /);
    assert.equal(w.readList(), before);
  }
});

test('a list of the wrong shape inside a module fails with the name of the file', (t) => {
  const w = setup(t);
  const before = w.readList();
  const good = fs.readFileSync(w.file, 'utf8');
  for (const [name, change] of [
    ['cards', (m) => { m.cards = {}; }], ['quiz', (m) => { m.quiz = 'q1'; }], ['concepts', (m) => { m.concepts = 5; }],
    ['stages', (m) => { m.stages = {}; }], ['steps', (m) => { m.stages[0].steps = {}; }],
  ]) {
    fs.writeFileSync(w.file, good);
    w.edit(change);
    const r = w.check('--write');
    assert.equal(r.code, 1, name);
    assert.match(r.out, new RegExp(`ERROR .*p1m1\\.json: "${name}" must be a list`));
    assert.doesNotMatch(r.out, /\n +at /);
    assert.equal(w.readList(), before);
  }
});

test('a mistyped option or folder fails instead of passing quietly', (t) => {
  const w = setup(t);
  assert.equal(w.check('--wirte').code, 1);
  const r = run('--modules', path.join(w.modules, 'nowhere'), '--list', w.list);
  assert.equal(r.code, 1);
  assert.match(r.out, /nowhere/);
});

test('the site holds every id of the committed list', () => {
  const r = run();
  assert.equal(r.code, 0, r.out);
});
