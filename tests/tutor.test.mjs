import './shim.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { tutorMode, buildMessages, shorten } from '../site/js/views/tutor.js';
const m = JSON.parse(fs.readFileSync('site/data/modules/p1m1.json'));

test('checkpoints are closed', () => assert.equal(tutorMode({ kind: 'checkpoint' }, true), 'closed'));
test('chat needs the capability', () => {
  assert.equal(tutorMode(m, true), 'chat');
  assert.equal(tutorMode(m, false), 'prompts');
});
test('the preface never carries quiz answers', () => {
  const text = JSON.stringify(buildMessages(m, [], 'loss क्या है?'));
  for (const q of m.quiz) for (const secret of [q.why, q.model, ...(q.rubric || [])]) if (secret) assert.ok(!text.includes(JSON.stringify(secret.slice(0, 40)).slice(1, -1)));
  assert.ok(text.includes(m.title));
});
test('the preface carries what the module teaches', () => {
  const [preface] = buildMessages(m, [], 'c');
  assert.equal(preface.role, 'user');
  for (const o of m.outcomes) assert.ok(preface.content.includes(o));
  for (const c of m.concepts) assert.ok(preface.content.includes(c.term) && preface.content.includes(c.oneLine));
});
test('the conversation ends on the question', () => {
  const msgs = buildMessages(m, [{ role: 'user', content: 'a' }, { role: 'assistant', content: 'b' }], 'c');
  assert.deepEqual(msgs.at(-1), { role: 'user', content: 'c' });
  assert.deepEqual(msgs.slice(1, -1), [{ role: 'user', content: 'a' }, { role: 'assistant', content: 'b' }]);
});
test('old turns go, the preface stays', () => {
  const history = Array.from({ length: 60 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: 'x'.repeat(100) + i }));
  const msgs = buildMessages(m, history, 'c');
  assert.equal(msgs[0].role, 'user');
  assert.equal(msgs[0].content, buildMessages(m, [], 'c')[0].content);
  assert.equal(msgs.length, 22);
  assert.equal(msgs.at(-2).content, history.at(-1).content);
  const long = buildMessages(m, history.map((t) => ({ ...t, content: 'y'.repeat(5000) })), 'c');
  assert.equal(long.slice(1, -1).reduce((n, t) => n + t.content.length, 0), 30000);
});
test('a turn that does not fit ends the history: no older turn is sent in its place', () => {
  const history = [{ role: 'user', content: 'old' }, { role: 'assistant', content: 'z'.repeat(30001) }, { role: 'user', content: 'new' }, { role: 'assistant', content: 'reply' }];
  assert.deepEqual(buildMessages(m, history, 'c').slice(1, -1).map((t) => t.content), ['new', 'reply']);
});
test('a conversation that was too long loses the older half of what was sent, in whole pairs', () => {
  const talk = (n) => Array.from({ length: n }, (_, i) => i);
  for (const [had, sent, left] of [[20, 20, 10], [10, 10, 6], [8, 8, 4], [6, 6, 4], [4, 4, 2], [2, 2, 0],
    [60, 20, 10],                        // most of it was not sent: half of 60 would send the same 20 again
    [8, 5, 4], [8, 3, 2], [8, 1, 0]]) {  // the character limit cut a pair in two
    assert.deepEqual(shorten(talk(had), sent), talk(had).slice(had - left), `${sent} of ${had}`);
  }
});
