import test from 'node:test';
import assert from 'node:assert/strict';
import { world, makeStorage, clock, at, saved } from './shim.mjs';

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
  B.course.rateCard({ key: 'own:no-such-card', own: 'no-such-card', st: null }, 3);   // a card from an old queue
  assert.deepEqual(B.store.docIds().filter((id) => id.startsWith('own-cards')), []);
  assert.equal(events, 1);                                                             // only the day's activity
  share(A, B, A.store.docIds().find((id) => id.startsWith('own-cards-')));
  assert.deepEqual(B.course.ownCards().map((c) => c.id), ['c1']);
  assert.deepEqual(A.course.ownCards().map((c) => c.id), ['c1']);
});

test('own cards are kept by the month they were made in', async () => {
  clock.set(at('2026-12-31', '22:00'));
  const { course, store } = await world();
  course.saveOwnCard('c1', 'दिसंबर का card', 'हाँ', 'p1m1');
  clock.set(at('2027-01-01', '10:00'));
  course.saveOwnCard('c2', 'जनवरी का card', 'हाँ', '');
  const own = () => store.docIds().filter((id) => id.startsWith('own-cards')).sort();
  assert.deepEqual(own(), ['own-cards-2026-12', 'own-cards-2027-01']);
  assert.deepEqual(course.ownCards().map((c) => c.id), ['c1', 'c2']);
  clock.advance(1000);
  course.saveOwnCard('c1', 'दिसंबर का card, सुधरा हुआ', 'हाँ');                 // an edit stays in the card's own document
  course.rateCard({ key: 'own:c1', own: 'c1', st: null }, 3);                    // and so does a rating
  assert.deepEqual(Object.keys(store.peek('own-cards-2026-12').cards), ['c1']);
  assert.deepEqual(Object.keys(store.peek('own-cards-2027-01').cards), ['c2']);
  assert.equal(store.peek('own-cards-2026-12').cards.c1.reps, 1);
  clock.advance(1000);
  course.deleteOwnCard('c1');
  assert.deepEqual(store.peek('own-cards-2026-12').cards.c1, { u: clock.now, del: 1 });
  assert.deepEqual([course.ownCards().map((c) => c.id), own()], [['c2'], ['own-cards-2026-12', 'own-cards-2027-01']]);
});

test('a save that was still waiting does not undo an erase made in another tab', async () => {
  const storage = makeStorage();
  const A = await world({ storage }), B = await world({ storage });
  A.course.setStep('p1m1', 's1', true);                    // saved 200 ms later
  clock.advance(50);
  B.store.wipeAll();                                       // tab A has not heard of it yet
  clock.runTimers();
  assert.deepEqual(saved(storage)['prog-p1m1'].steps, {});
});

test('a backup never brings an "erase everything" with it', async () => {
  const storage = makeStorage();
  const here = await world({ storage });
  here.course.setStep('p1m1', 's1', true);
  clock.advance(1000);
  const other = await world();
  other.store.wipeAll();                                   // the other browser was erased, then used again
  clock.advance(1000);
  other.course.saveOwnCard('c1', 'front', 'back', '');
  here.store.importAll(copy(other.store.exportAll()));
  clock.runTimers();
  const reloaded = await world({ storage });
  assert.equal(reloaded.store.resetAt(), 0);
  assert.equal(reloaded.course.stepDone('p1m1', 's1'), true);
  assert.deepEqual(reloaded.course.ownCards().map((c) => c.id), ['c1']);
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
