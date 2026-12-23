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
