import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** What the validator says about p1m1 after `edit` has changed it. */
function validate(t, edit) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'validate-'));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'site/data/modules/p1m1.json'), 'utf8'));
  edit(m);
  const file = path.join(dir, 'p1m1.json');
  fs.writeFileSync(file, JSON.stringify(m));
  return spawnSync(process.execPath, [path.join(ROOT, 'tools/validate.mjs'), file], { encoding: 'utf8' });
}

test('a quiz question names a concept of its own module', (t) => {
  const bad = validate(t, (m) => { m.quiz[1].concept = 'c99'; });
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /ERROR quiz\[1\]: concept "c99" is not a concept id/);
});
test('a quiz question without a concept is an error', (t) => {
  const open = validate(t, (m) => { delete m.quiz[0].concept; });
  assert.equal(open.status, 1);
  assert.match(open.stdout, /ERROR quiz\[0\]: names no concept/);
  assert.equal(validate(t, () => {}).status, 0);
});
test('no text of a question points at an option by its place or letter', (t) => {
  for (const words of ['तीसरा विकल्प सही है।', 'Option B इसलिए ग़लत है।', 'सही जवाब है: ऊपर के सभी।', 'विकल्प 2 लुभाता है।']) {
    const bad = validate(t, (m) => { m.quiz.find((q) => q.type === 'mcq').why += ` ${words}`; });
    assert.equal(bad.status, 1, words);
    assert.match(bad.stdout, /names an option by its place or letter/, words);
  }
  const fine = validate(t, (m) => { m.quiz.find((q) => q.type === 'mcq').why += ' दूसरी बार चलाइए; menu में option Runtime चुनिए, और विकल्प एक ही है।'; });
  assert.equal(fine.status, 0, fine.stdout);
});

/** What the validator says about the page tools.json after `edit` has changed it. */
function validatePage(t, edit) {
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'validate-')), 'pages');
  t.after(() => fs.rmSync(path.dirname(dir), { recursive: true }));
  fs.mkdirSync(dir);
  const p = JSON.parse(fs.readFileSync(path.join(ROOT, 'site/data/pages/tools.json'), 'utf8'));
  edit(p);
  const file = path.join(dir, 'tools.json');
  fs.writeFileSync(file, JSON.stringify(p));
  return spawnSync(process.execPath, [path.join(ROOT, 'tools/validate.mjs'), file], { encoding: 'utf8' });
}

test('a page field that is printed as plain text holds no mini-markdown', (t) => {
  assert.equal(validatePage(t, () => {}).status, 0);
  const table = (p) => p.blocks.find((b) => b.type === 'table');
  const fields = [
    ['title', (p, x) => { p.title += x; }],
    ['lede', (p, x) => { p.lede += x; }],
    ['blocks\\[\\d+\\]\\.text', (p, x) => { p.blocks.find((b) => b.type === 'h').text += x; }],
    ['blocks\\[\\d+\\]\\.caption', (p, x) => { table(p).caption += x; }],
    ['blocks\\[\\d+\\]\\.head\\[0\\]', (p, x) => { table(p).head[0] += x; }],
  ];
  for (const [name, add] of fields) {
    for (const markup of [' **ज़ोर**', ' [[GPU]]', ' [Colab](res:colab)', ' `code`']) {
      const bad = validatePage(t, (p) => add(p, markup));
      assert.equal(bad.status, 1, name + markup);
      assert.match(bad.stdout, new RegExp(`ERROR ${name}: is printed as plain text`), name + markup);
    }
  }
});
test('the label of a link to a page of the site holds no markup', (t) => {
  const say = (text) => validatePage(t, (p) => { p.blocks.find((b) => b.type === 'md').text += ` ${text}`; });
  for (const label of ['**आज** का page', '`आज` page', '[[GPU]] वाला page', 'Module p0m2 वाला page', 'page $x$']) {
    const bad = say(`[${label}](#today) खोलिए।`);
    assert.equal(bad.status, 1, label);
    assert.match(bad.stdout, /ERROR blocks\[\d+\]\.text: the label of the link to #today holds markup/, label);
  }
  const fine = say('**[आज](#today)** खोलिए।');
  assert.equal(fine.status, 0, fine.stdout);
});
