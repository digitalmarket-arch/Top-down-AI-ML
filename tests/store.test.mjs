import test from 'node:test';
import assert from 'node:assert/strict';
import { world, makeStorage, clock } from './shim.mjs';

const copy = (x) => (x === undefined ? x : JSON.parse(JSON.stringify(x)));
/** What sync does for one document: each device takes the merge of both copies. */
function share(A, B, id) {
  const a = copy(A.store.peek(id)), b = copy(B.store.peek(id));
  const forA = A.store.merge(copy(a), copy(b)), forB = B.store.merge(copy(b), copy(a));
  if (forA !== undefined) A.store.adopt(id, forA);
  if (forB !== undefined) B.store.adopt(id, forB);
}

test('settings changed on two devices both survive', async () => {
  const A = await world(), B = await world();
  A.course.setSettings({ minutes: 90 });
  clock.advance(1000);
  B.course.setSettings({ theme: 'dark' });
  share(A, B, 'meta');
  for (const W of [A, B]) assert.deepEqual([W.course.settings().minutes, W.course.settings().theme], [90, 'dark']);
  assert.deepEqual(Object.keys(A.store.peek('meta').settings.minutes).sort(), ['u', 'v']);
});

test('a change that changes nothing leaves no trace', async () => {
  const A = await world(), B = await world();
  A.course.saveOwnCard('c1', 'front', 'back', '');
  clock.advance(1000);
  let events = 0;
  B.core.bus.on('data', () => { events++; });
  B.course.deleteOwnCard('no-such-card');
  assert.equal(B.store.peek('own-cards'), undefined);
  assert.equal(events, 0);
  share(A, B, 'own-cards');
  assert.deepEqual(B.course.ownCards().map((c) => c.id), ['c1']);
  assert.deepEqual(A.course.ownCards().map((c) => c.id), ['c1']);
});

test('a write that fails later is announced once', async () => {
  const storage = makeStorage();
  const { store, course, core } = await world({ storage });
  assert.equal(store.storage.ok, true);
  let told = 0;
  core.bus.on('storage-failed', () => { told++; });
  storage._opts.failWrite = true;
  course.setStep('p1m1', 's1', true); clock.runTimers();
  course.setStep('p1m1', 's2', true); clock.runTimers();
  assert.equal(store.storage.ok, false);
  assert.equal(told, 1);
});

test('remaining minutes of a module', async () => {
  const { course } = await world();
  assert.equal(course.remaining('p0m1'), 180);          // not written yet: its planned 3 hours
  assert.equal(course.remaining('p1m1'), 360);          // 6 hours, nothing ticked
  course.setStep('p1m1', 's1', true);                   // 15 of 355 step minutes
  assert.equal(course.remaining('p1m1'), 345);
  for (const s of course.mod('p1m1').steps) course.setStep('p1m1', s[0], true);
  assert.equal(course.remaining('p1m1'), 0);
});

test('fmtMin', async () => {
  const { core } = await world();
  assert.deepEqual([45, 60, 115, 120, 150].map(core.fmtMin), ['45 मिनट', '1 घंटा', '1 घंटा 55 मिनट', '2 घंटे', '2 घंटे 30 मिनट']);
});
