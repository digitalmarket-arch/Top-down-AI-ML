import './shim.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { find } from '../site/js/views/search.js';
const data = { index: JSON.parse(fs.readFileSync('site/data/index.json')), resources: JSON.parse(fs.readFileSync('site/data/resources.json')) };

test('every word must occur; title matches come first', () => {
  const g = find('gradient descent', data).find((x) => x.key === 'glossary');
  assert.ok(g && /^gradient descent/i.test(g.hits[0].title));
});
test('a module id finds the module', () => assert.equal(find('p4m8', data)[0].hits[0].href, '#m-p4m8'));
test('case, spacing and Devanagari are handled', () => {
  assert.deepEqual(find('  TOKEN ', data).map((x) => x.key), find('token', data).map((x) => x.key));
  assert.ok(find('पहला', data).some((x) => x.key === 'modules'));   // a word of seven module titles
});
test('nothing found gives an empty list', () => assert.deepEqual(find('zzqqxx', data), []));
test('groups are capped at 20 and report the total', () => {
  for (const g of find('a', data)) { assert.ok(g.hits.length <= 20); assert.ok(g.total >= g.hits.length); }
});

// A small course in which every hit is known. Only what `find` reads is in it.
const small = {
  index: {
    order: ['p0m1', 'p0m2', 'p1m1', 'p1m10'],
    modules: {
      p0m1: { id: 'p0m1', title: 'सबसे छोटा loop', project: 'औज़ार चालू करना।', ready: false },
      p0m2: { id: 'p0m2', title: 'पाँच चीज़ें', project: 'Loop वाला project, p1m1 की तैयारी।', ready: false },
      p1m1: { id: 'p1m1', title: 'Loop और list', project: 'गिनती करना।', tagline: 'पहले चलाइए।', ready: true, steps: [['s1', 0, 15, 'do', 'पहला loop'], ['s2', 1, 20, 'read', 'दूसरा कदम']] },
      p1m10: { id: 'p1m10', title: 'आख़िरी', project: 'सब जोड़ना।', ready: false },
    },
    glossary: [{ t: 'For loop', h: 'दोहराने वाला ढाँचा', o: 'गुप्त मतलब।', m: 'p1m1', c: 'c1' }, { t: 'Loop', m: 'p0m1' }],
    labs: [{ id: 'lab-loop', title: 'दौड़', what: 'एक loop कदम-दर-कदम।', mods: ['p1m1'], ready: false }],
  },
  resources: [{ id: 'r1', title: 'Python', by: 'Loop Guru', what: 'Loops की playlist।', use: 'गुप्त सलाह।', url: 'https://example.com' }],
};
const titles = (q, key) => (find(q, small).find((g) => g.key === key) || { hits: [] }).hits.map((x) => x.title);

test('the order inside a group: exact module id, title starts with it, title contains it, other fields', () => {
  assert.deepEqual(titles('loop', 'modules'), ['Loop और list', 'सबसे छोटा loop', 'पाँच चीज़ें']);
  assert.deepEqual(titles('loop', 'glossary'), ['Loop', 'For loop']);
  assert.deepEqual(titles('P1M1', 'modules'), ['Loop और list', 'पाँच चीज़ें', 'आख़िरी'], 'p1m10 only contains the id');
});
test('the groups keep one order, and the words of a query may come from different fields', () => {
  assert.deepEqual(find('loop', small).map((g) => g.key), ['modules', 'steps', 'glossary', 'resources', 'labs']);
  assert.deepEqual(titles('playlist guru', 'resources'), ['Python']);
  assert.deepEqual(titles('playlist zzz', 'resources'), []);
});
test('only the listed fields are searched', () => {
  assert.deepEqual(find('गुप्त', small), []);
  assert.deepEqual(find('example.com', small), []);
});
test('Hindi typed without its small dots is found', () => {
  assert.deepEqual(titles('औजार', 'modules'), ['सबसे छोटा loop']);
  assert.deepEqual(titles('पांच चीजें', 'modules'), ['पाँच चीज़ें']);
  assert.deepEqual(titles('ढां\u200dचा', 'glossary'), ['For loop'], 'phone keyboards add an invisible joiner');
});
test('a hit leads to the place that shows it', () => {
  const href = (q, key) => find(q, small).find((g) => g.key === key).hits[0].href;
  assert.equal(href('दूसरा', 'steps'), '#m-p1m1-steps');
  assert.equal(href('for loop', 'glossary'), '#m-p1m1-concepts-c1', 'the concept itself, not the top of its tab');
  assert.equal(href('python', 'resources'), '#resources');
  assert.equal(href('दौड़', 'labs'), '#lab-loop');
  assert.equal(find('सबसे', small)[0].hits[0].href, '#m-p0m1');
  assert.equal(find('loop', small).find((g) => g.key === 'glossary').hits[0].href, '#m-p0m1', 'an unwritten module has no concepts page');
});
test('what is not written or built yet says so', () => {
  const sub = (q, key) => find(q, small).find((g) => g.key === key).hits[0].sub;
  assert.match(sub('सबसे', 'modules'), /अभी लिखा नहीं गया/);
  assert.doesNotMatch(sub('list', 'modules'), /अभी लिखा नहीं गया/);
  assert.match(sub('loop', 'glossary'), /अभी लिखा नहीं गया/);
  assert.match(sub('दौड़', 'labs'), /अभी बना नहीं/);
});
test('an empty query and resources that have not loaded are no error', () => {
  assert.deepEqual(find('  ', small), []);
  assert.deepEqual(find('loop', { index: small.index, resources: null }).map((g) => g.key), ['modules', 'steps', 'glossary', 'labs']);
});
