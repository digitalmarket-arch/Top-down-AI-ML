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
test('a quiz question without a concept is pointed out, but is no error', (t) => {
  const open = validate(t, (m) => { delete m.quiz[0].concept; });
  assert.equal(open.status, 0);
  assert.match(open.stdout, /warn {2}quiz: no concept named for q1;/);
  assert.doesNotMatch(validate(t, () => {}).stdout, /no concept named/);
});
