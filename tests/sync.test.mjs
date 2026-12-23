import test from 'node:test';
import assert from 'node:assert/strict';
import { world, clock, at, sleepTab, closeTab } from './shim.mjs';
import { makeFake } from './fake-db.mjs';

const breathe = () => new Promise((done) => { setImmediate(done); }); // everything that waits only for a promise runs
/** Let `ms` go by, in steps, with the promises settling in between as they do in a browser. */
async function pass(ms) {
  await breathe();
  for (let left = ms; left > 0; left -= 250) { clock.advance(Math.min(left, 250)); await breathe(); }
}
const capOf = (side) => async (name) => side[name] || null;

/** A device with sync running against `side` (a fake, or fake.device()). */
async function device(side, { deps = {}, ...opts } = {}) {
  const w = await world(opts);
  w.sync = await w.load('sync.js');
  w.events = 0;
  w.core.bus.on('sync', () => { w.events++; });
  w.start = async () => { await w.sync.initSync({ cap: capOf(side), online: new EventTarget(), ...deps }); await breathe(); };
  w.said = () => [w.sync.status(), w.sync.problem() && w.sync.problem().kind];
  return w;
}
const writesTo = (fake, id) => fake.writes.filter((x) => x.doc === id);
const DONE = ['synced', null];

test('no host', async () => {
  const fake = makeFake();
  const w = await device(fake, { deps: { cap: async () => null } });
  await w.start();
  w.course.setStep('p1m1', 's1', true);
  await pass(5000);
  assert.deepEqual(w.said(), ['local', null]);
  w.sync.retry();
  await pass(5000);
  assert.deepEqual([fake.writes, fake.opened], [[], 0]);
});

test('no identity', async () => {
  const fake = makeFake();
  fake.noIdentity();
  const w = await device(fake);
  await w.start();
  w.course.setStep('p1m1', 's1', true);
  await pass(5000);
  assert.deepEqual([w.said(), fake.opened, fake.writes], [['local', null], 0, []]);
});

test('a late capability is still used', async () => {
  const fake = makeFake();
  let answer;
  const later = new Promise((done) => { answer = done; });
  const cap = async (name, ms) => (ms === Infinity ? later.then(() => fake[name]) : null);
  const w = await device(fake, { deps: { cap } });
  await w.start();
  w.course.setStep('p1m1', 's1', true);
  await pass(5000);
  assert.deepEqual([w.said(), fake.opened], [['local', null], 0]);
  answer();
  await pass(3000);
  assert.deepEqual(w.said(), DONE);
  assert.ok(fake.remoteGet('prog-p1m1').steps.s1);
});

test('one listener for everything', async () => {
  const fake = makeFake();
  const w = await device(fake);
  for (let i = 0; i < 30; i++) w.store.change('prog-x' + i, (d, now) => { d.steps = { s1: { u: now, d: 1 } }; });
  const paths = [];
  const db = { collection: (path) => { paths.push(path); return fake.db.collection(path); } };
  await device(fake); // a device that is not started opens nothing
  await w.sync.initSync({ cap: async (name) => (name === 'db' ? db : fake.user), online: new EventTarget() });
  await pass(20000);
  assert.deepEqual([fake.listeners, fake.opened, paths], [1, 1, ['data/users/u1']]);
  assert.deepEqual([fake.writes.length, w.said()], [30, DONE]);
});

test('no write before the first server snapshot', async () => {
  const fake = makeFake();
  fake.delay(5000);
  const w = await device(fake);
  await w.start();
  w.course.setStep('p1m1', 's1', true);
  await pass(4500);
  assert.deepEqual([fake.writes, w.said()], [[], ['saving', null]]);
  await pass(3000);
  assert.ok(writesTo(fake, 'prog-p1m1').length === 1);
  assert.deepEqual(w.said(), DONE);
});

test('a cached snapshot is not trusted', async () => {
  const fake = makeFake();
  fake.cacheOnlyFirst();
  fake.delay(5000);
  const w = await device(fake);
  w.course.setStep('p1m1', 's1', true);
  await w.start();
  await pass(4500);
  assert.deepEqual([fake.writes, w.said()], [[], ['saving', null]]);
  await pass(3000);
  assert.equal(writesTo(fake, 'prog-p1m1').length, 1);
});

test('both sides are merged', async () => {
  const fake = makeFake();
  const w = await device(fake);
  w.course.setStep('p1m1', 's1', true);
  fake.remoteSet('prog-p1m1', { u: 5, steps: { s2: { u: 5, d: 1, t: 5, day: '2026-12-22' } } });
  await w.start();
  await pass(3000);
  assert.deepEqual(['s1', 's2'].map((s) => w.course.stepDone('p1m1', s)), [true, true]);
  assert.deepEqual(writesTo(fake, 'prog-p1m1').map((x) => Object.keys(x.data.steps).sort()), [['s1', 's2']]);
  const n = fake.writes.length;
  await pass(10 * 60000);
  assert.deepEqual([fake.writes.length, w.said()], [n, DONE]); // when nothing changes, nothing is written
});

test('offline on both sides', async () => {
  const fake = makeFake();
  const A = await device(fake), B = await device(fake.device());
  A.course.setStep('p1m1', 's1', true);
  const day = A.core.dayKey();
  A.course.logActivity(day, { min: 20 });
  A.course.setSettings({ minutes: 90 });
  await pass(1000);
  B.course.setStep('p1m1', 's2', true);
  B.course.logActivity(day, { min: 25 });
  B.course.setSettings({ theme: 'dark' });
  const alone = [A, B].map((w) => w.course.activity(day).min);
  await A.start();
  await pass(3000);
  await B.start();
  await pass(5000);
  for (const w of [A, B]) {
    assert.deepEqual(['s1', 's2'].map((s) => w.course.stepDone('p1m1', s)), [true, true]);
    assert.deepEqual([w.course.settings().minutes, w.course.settings().theme], [90, 'dark']);
    assert.equal(w.course.activity(day).min, alone[0] + alone[1]);
    assert.deepEqual(w.said(), DONE);
  }
});

test('an empty device erases nothing', async () => {
  const fake = makeFake();
  const A = await device(fake), B = await device(fake.device());
  A.course.saveOwnCard('c1', 'front', 'back', '');
  await A.start();
  await pass(3000);
  B.course.deleteOwnCard('x');
  await B.start();
  await pass(5000);
  for (const w of [A, B]) assert.deepEqual(w.course.ownCards().map((c) => c.id), ['c1']);
});

test('own cards of two months sync as two documents', async () => {
  const fake = makeFake();
  clock.set(at('2026-12-31', '22:00'));
  const w = await device(fake);
  w.course.saveOwnCard('c1', 'दिसंबर का card', 'हाँ', '');
  clock.set(at('2027-01-01', '10:00'));
  w.course.saveOwnCard('c2', 'जनवरी का card', 'हाँ', '');
  await w.start();
  await pass(3000);
  const cards = (id) => writesTo(fake, id).map((x) => Object.keys(x.data.cards));
  assert.deepEqual([cards('own-cards-2026-12'), cards('own-cards-2027-01')], [[['c1']], [['c2']]]);
});

test('a reset reaches a stale device', async () => {
  const fake = makeFake();
  const A = await device(fake), B = await device(fake.device());
  B.course.setStep('p1m1', 's1', true);
  B.course.saveOwnCard('c1', 'front', 'back', ''); // device A never hears of this one
  B.course.setSettings({ minutes: 90 });
  await pass(1000);
  A.course.setStep('p1m1', 's2', true);
  await pass(1000);
  A.store.wipeAll();
  await A.start();
  await pass(3000);
  await B.start();
  await pass(5000);
  for (const w of [A, B]) {
    assert.deepEqual(['s1', 's2'].map((s) => w.course.stepDone('p1m1', s)), [false, false]);
    assert.deepEqual([w.course.ownCards(), w.course.settings().minutes === 90, w.said()], [[], false, DONE]);
  }
});

test('a reset made elsewhere empties the documents that its snapshot does not name', async () => {
  const fake = makeFake();
  const w = await device(fake);
  await w.start();
  w.course.setStep('p1m1', 's1', true);
  await pass(3000);
  fake.remoteSet('meta', { u: clock.now, reset: { u: clock.now, at: clock.now } }); // the other documents are still on their way
  await pass(3000);
  assert.deepEqual([w.course.stepDone('p1m1', 's1'), fake.remoteGet('prog-p1m1').steps, w.said()], [false, {}, DONE]);
});

test('a reset does not write every document at once', async () => {
  const fake = makeFake();
  const w = await device(fake);
  for (let i = 0; i < 40; i++) w.store.change('prog-x' + i, (d, now) => { d.steps = { s1: { u: now, d: 1 } }; });
  await w.start();
  await pass(3000);
  fake.writes.length = 0;
  fake.slowWrites(300);
  await pass(1000);
  w.store.wipeAll();
  await pass(15000);
  assert.equal(fake.writes.length, 41); // the 40 and meta
  assert.deepEqual([fake.maxInFlight, fake.overlapped, w.said()], [4, 0, DONE]);
});

test('frozen snapshot data never breaks a later change', async () => {
  const fake = makeFake();
  fake.remoteSet('prog-p1m1', { u: 5, steps: { s2: { u: 5, d: 1, t: 5, day: '2026-12-22' } } });
  const w = await device(fake);
  await w.start();
  assert.equal(w.course.stepDone('p1m1', 's2'), true);
  w.course.setStep('p1m1', 's2', false);
  w.course.setStep('p1m1', 's3', true);
  await pass(3000);
  assert.deepEqual([w.course.stepDone('p1m1', 's2'), Object.keys(fake.remoteGet('prog-p1m1').steps).sort()], [false, ['s2', 's3']]);
});

test('the server never answers', async () => {
  const fake = makeFake();
  fake.cacheOnlyFirst();
  fake.delay(60000);
  const w = await device(fake);
  w.course.setStep('p1m1', 's1', true);
  await w.start();
  await pass(9500);
  assert.deepEqual(w.said(), ['saving', null]);
  await pass(1000);
  assert.deepEqual([w.said(), fake.writes, fake.listeners, fake.opened], [['error', 'unreachable'], [], 1, 1]);
  w.sync.retry();
  await breathe();
  assert.equal(fake.opened, 1);            // the listener is alive: a second one would not help
  await pass(55000);
  assert.deepEqual([w.said(), fake.opened], [DONE, 1]);
  assert.equal(writesTo(fake, 'prog-p1m1').length, 1);
});

test('a listener that ends is opened again', async () => {
  const fake = makeFake();
  const w = await device(fake);
  await w.start();
  await pass(3000);
  fake.delay(2000);
  fake.endListener({ code: 'unavailable' });
  assert.deepEqual([w.said(), fake.listeners], [['error', 'unreachable'], 0]);
  await pass(4500);
  assert.equal(fake.opened, 1);
  await pass(1000);
  assert.equal(fake.opened, 2);
  fake.endListener({ code: 'unavailable' }); // before it has answered: the next wait is longer
  await pass(14500);
  assert.deepEqual([fake.opened, w.said()], [2, ['error', 'unreachable']]);
  await pass(1000);
  assert.equal(fake.opened, 3);
  await pass(2000);
  assert.deepEqual([w.said(), fake.listeners], [DONE, 1]);
});

test('coming back online opens a listener at once', async () => {
  const fake = makeFake();
  const online = new EventTarget();
  const w = await device(fake, { deps: { online } });
  await w.start();
  fake.endListener({ code: 'resource_exhausted' });
  await pass(30000);
  assert.equal(fake.opened, 1);              // a budget: the first wait is a minute
  online.dispatchEvent(new Event('online'));
  await pass(1000);
  assert.deepEqual([fake.opened, w.said()], [2, DONE]);
  await pass(60000);
  assert.equal(fake.opened, 2);              // the timer that was waiting opens no other
});

test('a terminal code is not retried', async () => {
  const fake = makeFake();
  const online = new EventTarget();
  const w = await device(fake, { deps: { online } });
  await w.start();
  fake.endListener({ code: 'revoked' });
  assert.deepEqual(w.said(), ['error', 'stopped']);
  w.course.setStep('p1m1', 's1', true);
  online.dispatchEvent(new Event('online'));
  await pass(10 * 60000);
  assert.deepEqual([fake.opened, fake.writes, w.said()], [1, [], ['error', 'stopped']]);
  w.sync.retry();
  await pass(3000);
  assert.deepEqual([fake.opened, w.said(), writesTo(fake, 'prog-p1m1').length], [2, DONE, 1]);
});

test('a capability that is taken away leaves the browser copy', async () => {
  const fake = makeFake();
  const w = await device(fake);
  await w.start();
  fake.failNextWrite(1, 'not_granted');
  w.course.setStep('p1m1', 's1', true);
  await pass(10 * 60000);
  assert.deepEqual([w.said(), fake.listeners, fake.opened], [['local', null], 0, 1]);
  assert.equal(w.course.stepDone('p1m1', 's1'), true);
});

test('a failed write is tried once more, then waits', async () => {
  const fake = makeFake();
  const w = await device(fake);
  await w.start();
  fake.failNextWrite(2);
  w.store.change('prog-p1m1', (d, now) => { d.steps = { s1: { u: now, d: 1 } }; });
  await pass(2000);
  assert.deepEqual([fake.writes.length, w.said()], [1, ['saving', null]]);
  await pass(10000);                         // its own two failed writes have come back as snapshots meanwhile
  assert.deepEqual([fake.writes.length, w.said()], [2, ['error', 'unreachable']]);
  fake.remoteSet('prog-p1m2', { u: 5, steps: { s1: { u: 5, d: 1 } } });
  await pass(1000);
  assert.deepEqual([fake.writes.length, w.said()], [3, DONE]);
});

test('a server that recovers silently gets what is waiting', async () => {
  const fake = makeFake();
  const A = await device(fake), B = await device(fake.device());
  await A.start(); await B.start();
  fake.failNextWrite(4);                     // the tick and the minutes of the day, two tries each
  A.course.setStep('p1m1', 's1', true);
  await pass(10000);
  assert.deepEqual([fake.writes.length, A.said()], [4, ['error', 'unreachable']]);
  await pass(20000);                         // nothing happens on the page or elsewhere
  assert.deepEqual([fake.writes.length, A.said(), B.course.stepDone('p1m1', 's1')], [6, DONE, true]);
  await pass(60 * 60000);
  assert.equal(fake.writes.length, 6);
});

test('a server that stays away is tried ever more slowly', async () => {
  const fake = makeFake();
  const w = await device(fake);
  await w.start();
  fake.failNextWrite(100);
  w.store.change('prog-p1m1', (d, now) => { d.steps = { s1: { u: now, d: 1 } }; });
  await pass(5000);
  const said = w.events;
  const tries = [];
  for (const ms of [20000, 60000, 5 * 60000, 5 * 60000, 5 * 60000]) { await pass(ms + 5000); tries.push(fake.writes.length); }
  assert.deepEqual(tries, [4, 6, 8, 10, 12]); // after 15 s, 60 s, then every 5 minutes, two tries each
  assert.deepEqual([w.said(), w.events], [['error', 'unreachable'], said]); // the text in the rail does not flicker meanwhile
});

test('hiding the page and coming back to it send what is waiting', async () => {
  for (const event of ['hidden', 'visible']) {
    const fake = makeFake();
    const w = await device(fake);
    await w.start();
    fake.failNextWrite(2);
    w.store.change('prog-p1m1', (d, now) => { d.steps = { s1: { u: now, d: 1 } }; });
    await pass(10000);
    assert.deepEqual([fake.writes.length, w.said()], [2, ['error', 'unreachable']]);
    if (event === 'hidden') sleepTab(w); else w.fire('document:visibilitychange');
    await pass(1000);
    assert.deepEqual([fake.writes.length, w.said()], [3, DONE], event);
  }
});

test('a connection that comes back sends what is waiting, even when it brings nothing new', async () => {
  const fake = makeFake();
  const w = await device(fake);
  await w.start();
  fake.failNextWrite(2);
  w.store.change('prog-p1m1', (d, now) => { d.steps = { s1: { u: now, d: 1 } }; });
  await pass(10000);
  assert.deepEqual([fake.writes.length, w.said()], [2, ['error', 'unreachable']]);
  fake.blink();
  await pass(1000);
  assert.deepEqual([fake.writes.length, w.said()], [3, DONE]);
});

test('a field without a value does not keep a document waiting', async () => {
  const fake = makeFake();
  const w = await device(fake);
  await w.start();
  w.store.change('prog-p1m1', (d, now) => { d.rebuild = { 1: { u: now, ok: 1, note: undefined } }; }); // JSON drops it
  await pass(60000);
  assert.deepEqual([fake.writes.length, w.said()], [1, DONE]);
});

test('a budget error pauses the queue', async () => {
  const fake = makeFake();
  const w = await device(fake);
  await w.start();
  fake.failNextWrite(1, 'resource_exhausted');
  w.store.change('prog-p1m1', (d, now) => { d.steps = { s1: { u: now, d: 1 } }; });
  await pass(29000);
  assert.deepEqual([fake.writes.length, w.said()], [1, ['saving', null]]);
  await pass(4000);
  assert.deepEqual([fake.writes.length, w.said()], [2, DONE]);
});

test('a full database is said until the document itself is saved', async () => {
  const fake = makeFake();
  const w = await device(fake);
  await w.start();
  const tick = (id, step) => w.store.change(id, (d, now) => { (d.steps ||= {})[step] = { u: now, d: 1 }; });
  fake.failNextWrite(1, 'quota_exceeded');
  tick('prog-p1m1', 's1');
  await pass(60000);
  assert.deepEqual([fake.writes.length, w.said()], [1, ['error', 'full']]);
  tick('prog-p1m2', 's1');                   // a document that the server has room for
  await pass(60000);
  assert.deepEqual([fake.writes.length, w.said()], [2, ['error', 'full']]);
  w.sync.retry();
  await pass(1000);
  assert.deepEqual([fake.writes.length, w.said()], [3, DONE]);
});

test('a document that is refused is not sent again', async (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const fake = makeFake();
  const w = await device(fake);
  await w.start();
  const tick = (id, step) => w.store.change(id, (d, now) => { (d.steps ||= {})[step] = { u: now, d: 1 }; });
  fake.failNextWrite(1, 'invalid_argument');
  tick('prog-p1m1', 's1');
  await pass(3000);
  tick('prog-p1m1', 's2');
  tick('prog-p1m2', 's1');
  w.sync.retry();
  await pass(60000);
  assert.deepEqual(fake.writes.map((x) => x.doc), ['prog-p1m1', 'prog-p1m2']);
  assert.deepEqual([w.said(), warn.mock.callCount()], [['error', 'stopped'], 1]);
});

test('one write in flight per document', async () => {
  const fake = makeFake();
  const w = await device(fake);
  await w.start();
  fake.slowWrites(4000);
  for (const step of ['s1', 's2', 's3']) { w.store.change('prog-p1m1', (d, now) => { (d.steps ||= {})[step] = { u: now, d: 1 }; }); await pass(2000); }
  await pass(20000);
  assert.deepEqual([fake.overlapped, w.said()], [0, DONE]);
  assert.deepEqual(Object.keys(fake.writes.at(-1).data.steps), ['s1', 's2', 's3']);
  assert.ok(fake.writes.length <= 3);
});

test('two devices write the same document at the same time', async () => {
  const fake = makeFake();
  const A = await device(fake), B = await device(fake.device());
  await A.start(); await B.start();
  fake.slowWrites(3000);
  A.store.change('prog-p1m1', (d, now) => { d.steps = { s1: { u: now, d: 1 } }; });
  await pass(1000);
  B.store.change('prog-p1m1', (d, now) => { d.steps = { s2: { u: now, d: 1 } }; }); // sent before A's has arrived
  await pass(30000);
  assert.deepEqual(Object.keys(fake.remoteGet('prog-p1m1').steps).sort(), ['s1', 's2']);
  for (const w of [A, B]) assert.deepEqual([Object.keys(w.store.peek('prog-p1m1').steps).sort(), w.said()], [['s1', 's2'], DONE]);
});

test('a write that another device overwrites before it is confirmed is sent again', async () => {
  const fake = makeFake();
  const w = await device(fake);
  await w.start();
  const old = { u: 5, steps: { s2: { u: 5, d: 1 } } };
  fake.remoteSet('prog-p1m1', old);
  await pass(1000);
  fake.slowWrites(1000, 1000);
  w.store.change('prog-p1m1', (d, now) => { d.steps.s1 = { u: now, d: 1 }; });
  await pass(3000);                          // the server has it, and this page has not heard so yet
  fake.remoteSet('prog-p1m1', old);          // a device that knew only the old copy
  await pass(15000);
  assert.deepEqual([Object.keys(fake.remoteGet('prog-p1m1').steps).sort(), w.said()], [['s1', 's2'], DONE]);
});

test('two records of the same moment do not send each other in circles', async () => {
  const fake = makeFake();
  const A = await device(fake), B = await device(fake.device());
  A.store.adopt('prog-p1m1', { u: 9, steps: { s1: { u: 9, d: 1 } } });
  B.store.adopt('prog-p1m1', { u: 9, steps: { s1: { u: 9, d: 0 } } });
  await A.start(); await B.start();
  await pass(60000);
  assert.ok(fake.writes.length <= 3, `${fake.writes.length} writes`);
  assert.deepEqual(A.store.peek('prog-p1m1'), B.store.peek('prog-p1m1'));
});

test('waiting writes go out when the page is hidden', async () => {
  const fake = makeFake();
  const w = await device(fake);
  await w.start();
  w.store.change('prog-p1m1', (d, now) => { d.steps = { s1: { u: now, d: 1 } }; });
  await pass(500);
  assert.equal(fake.writes.length, 0);
  sleepTab(w);
  assert.equal(writesTo(fake, 'prog-p1m1').length, 1);
});

test('waiting writes go out on pagehide too', async () => {
  const fake = makeFake();
  const w = await device(fake);
  await w.start();
  w.store.change('prog-p1m1', (d, now) => { d.steps = { s1: { u: now, d: 1 } }; });
  await pass(500);
  assert.equal(fake.writes.length, 0);
  closeTab(w);                               // "pagehide" alone, without "visibilitychange"
  assert.equal(writesTo(fake, 'prog-p1m1').length, 1);
});

test('dirty documents survive a reload', async () => {
  const fake = makeFake();
  fake.delay(5000);
  const w = await device(fake);
  await w.start();
  w.course.setStep('p1m1', 's1', true);
  await pass(500);
  closeTab(w);                               // the server had not answered yet, so nothing could be sent
  assert.equal(fake.writes.length, 0);
  assert.equal(JSON.parse(w.storage.getItem('aisadhana:v1:ui'))['dirty:prog-p1m1'], 1);
  fake.delay(0);
  const again = await device(fake, { storage: w.storage });
  await again.start();
  await pass(3000);
  assert.equal(writesTo(fake, 'prog-p1m1').length, 1);
  assert.deepEqual([again.said(), again.store.uiGet('dirty:prog-p1m1')], [DONE, undefined]);
});

test('two tabs keep their unsent documents side by side', async () => {
  const fake = makeFake();
  fake.delay(60000);                         // the server does not answer while these tabs are open
  const one = await device(fake);
  const two = await device(fake, { storage: one.storage });
  await one.start();
  await two.start();
  one.course.setStep('p1m1', 's1', true);
  two.course.setStep('p0m1', 's1', true);
  await pass(1000);
  const kept = () => Object.keys(JSON.parse(one.storage.getItem('aisadhana:v1:ui'))).filter((k) => k.startsWith('dirty:prog-')).sort();
  assert.deepEqual(kept(), ['dirty:prog-p0m1', 'dirty:prog-p1m1']);
  closeTab(one);
  closeTab(two);
  fake.delay(0);
  const next = await device(fake, { storage: one.storage });
  await next.start();
  await pass(5000);
  assert.deepEqual([writesTo(fake, 'prog-p1m1').length, writesTo(fake, 'prog-p0m1').length, next.said(), kept()], [1, 1, DONE, []]);
});

/** Two tabs of one browser with sync running in both, everything saved. */
async function twoTabs(fake) {
  const one = await device(fake);
  one.store.change('prog-p1m1', (d, now) => { d.steps = { s1: { u: now, d: 1 } }; });
  one.store.change('prog-p1m2', (d, now) => { d.steps = { s1: { u: now, d: 1 } }; });
  await one.start();
  await pass(3000);
  const two = await device(fake.device(), { storage: one.storage }); // every tab has its own connection
  await two.start();
  await pass(3000);
  one.hear(); two.hear();
  assert.deepEqual([one.said(), two.said()], [DONE, DONE]);
  fake.writes.length = 0;
  return { one, two };
}
/** The tab is gone without a word (a crash): what it had stored is there, what it still wanted to send never goes. */
const crash = (fake, w, stored) => { clock.advance(300); assert.ok(stored(w)); clock.dropTimers(); };

test('a change of a tab that dies before its write is sent by the other tab', async () => {
  const fake = makeFake();
  const { one, two } = await twoTabs(fake);
  one.store.change('prog-p1m1', (d, now) => { d.steps.s2 = { u: now, d: 1 }; });
  crash(fake, one, (w) => JSON.parse(w.storage.getItem('aisadhana:v1:doc:prog-p1m1')).steps.s2);
  two.hear();
  assert.deepEqual([two.course.stepDone('p1m1', 's2'), two.said()], [true, ['saving', null]]); // the account does not have it
  await pass(10000);
  assert.deepEqual([Object.keys(fake.remoteGet('prog-p1m1').steps), two.said()], [['s1', 's2'], DONE]);
});

test('an erase of a tab that dies before its writes is sent by the other tab', async () => {
  const fake = makeFake();
  const { one, two } = await twoTabs(fake);
  one.store.wipeAll();
  crash(fake, one, (w) => JSON.parse(w.storage.getItem('aisadhana:v1:doc:meta')).reset);
  two.hear();
  assert.deepEqual(two.said(), ['saving', null]);
  await pass(10000);
  assert.ok(fake.remoteGet('meta').reset.at);
  for (const id of ['prog-p1m1', 'prog-p1m2']) assert.equal(fake.remoteGet(id).steps?.s1, undefined, id);
  assert.deepEqual(two.said(), DONE);
});

// The second tab changes something of its own before its storage event comes. It then takes the other tab's work in by
// the way, and the event finds nothing new: sync.js has to hear of it all the same.
for (const [what, act] of [
  ['a setting', (w) => w.course.setSettings({ minutes: 30 })],
  ['an erase', (w) => w.store.wipeAll()],
]) {
  test(`${what} of a tab that died is sent, also when the other tab was just at work`, async () => {
    const fake = makeFake();
    const { one, two } = await twoTabs(fake);
    act(one);
    crash(fake, one, (w) => w.storage.getItem('aisadhana:v1:doc:meta'));
    const seen = [];
    two.core.bus.on('data', (id) => seen.push(id));
    two.course.setStep('p1m2', 's2', true);
    assert.ok(seen.includes(what === 'an erase' ? '*' : 'meta'), 'the page is told as well');
    two.hear();
    assert.deepEqual(two.said(), ['saving', null]);
    await pass(10000);
    assert.deepEqual(two.said(), DONE);
    assert.deepEqual(fake.remoteGet('meta'), JSON.parse(two.storage.getItem('aisadhana:v1:doc:meta')));
    assert.ok(fake.remoteGet('prog-p1m2').steps.s2, 'and its own change');
    if (what === 'an erase') assert.equal(fake.remoteGet('prog-p1m1').steps?.s1, undefined);
  });
}

test('a change that the other tab sends itself is not sent twice', async () => {
  const fake = makeFake();
  const { one, two } = await twoTabs(fake);
  fake.slowWrites(1000);
  one.store.change('prog-p1m1', (d, now) => { d.steps.s2 = { u: now, d: 1 }; });
  await pass(250);
  two.hear();
  await pass(60000);
  assert.deepEqual([fake.writes.length, one.said(), two.said()], [1, DONE, DONE]);
});

test('a change that came from the server causes no write in any tab', async () => {
  const fake = makeFake();
  const { one, two } = await twoTabs(fake);
  const phone = fake.remoteGet('prog-p1m1');
  fake.remoteSet('prog-p1m1', { u: clock.now, steps: { ...phone.steps, s9: { u: clock.now, d: 1 } } });
  await pass(250);
  one.hear(); two.hear();
  assert.deepEqual([one.said(), two.said()], [DONE, DONE]);
  await pass(60000);
  assert.deepEqual([two.course.stepDone('p1m1', 's9'), fake.writes, one.said(), two.said()], [true, [], DONE, DONE]);
});

test('a change from another tab waits for the server like any other', async () => {
  const fake = makeFake();
  fake.delay(5000);
  const one = await device(fake);
  const two = await device(fake, { storage: one.storage });
  await two.start();
  one.store.change('prog-p1m1', (d, now) => { d.steps = { s1: { u: now, d: 1 } }; }); // sync is not running in this tab
  await pass(300);
  two.hear();
  await pass(4000);
  assert.deepEqual(fake.writes, []);
  await pass(8000);
  assert.deepEqual([writesTo(fake, 'prog-p1m1').length, two.said()], [1, DONE]);
});

test('an erase keeps the list of what is still to be sent', async () => {
  const fake = makeFake();
  fake.delay(60000);
  const w = await device(fake);
  await w.start();
  w.course.setStep('p1m1', 's1', true);
  await pass(1000);
  w.store.wipeAll();                         // empties the ui object; the emptied documents still have to go out
  await pass(1000);
  const ui = JSON.parse(w.storage.getItem('aisadhana:v1:ui'));
  assert.deepEqual([ui['dirty:prog-p1m1'], ui['dirty:meta']], [1, 1]);
});

test('a document over the size cap is not sent', async () => {
  const fake = makeFake();
  const w = await device(fake);
  await w.start();
  const text = 'डायरी '.repeat(650);          // one entry, under the input cap of 4,000 characters
  w.store.change('journal-2026-12', (d, now) => { d.entries = {}; for (let i = 0; i < 30; i++) d.entries['e' + i] = { u: now, t: now, day: '2026-12-23', kind: 'diary', text }; });
  const body = JSON.stringify(w.store.peek('journal-2026-12'));
  assert.ok(body.length < 250000 && Buffer.byteLength(body) > 250000);
  await pass(3000);
  assert.deepEqual([writesTo(fake, 'journal-2026-12').length, w.sync.status(), w.sync.problem()], [0, 'error', { kind: 'too-big', doc: 'journal-2026-12', retry: false }]);
  w.course.setStep('p1m1', 's1', true);
  await pass(3000);
  assert.deepEqual([writesTo(fake, 'prog-p1m1').length, w.said()], [1, ['error', 'too-big']]);
  w.store.change('journal-2026-12', (d, now) => { for (const id of Object.keys(d.entries).slice(5)) d.entries[id] = { u: now, del: 1 }; });
  await pass(3000);
  assert.deepEqual([writesTo(fake, 'journal-2026-12').length, w.said()], [1, DONE]);
});

/** Fills the diary of the month until the database would refuse it. */
const overfill = (w) => w.store.change('journal-2026-12', (d, now) => { d.entries = {}; for (let i = 0; i < 30; i++) d.entries['e' + i] = { u: now, t: now, day: '2026-12-23', kind: 'diary', text: 'डायरी '.repeat(650) }; });
const TOO_BIG = ['error', 'too-big'];

test('a document that was too big is no problem once an erase elsewhere has emptied it', async () => {
  const fake = makeFake();
  const A = await device(fake), B = await device(fake.device());
  await A.start(); await B.start();
  overfill(A);
  await pass(3000);
  assert.deepEqual(A.said(), TOO_BIG);
  await pass(1000);
  B.store.wipeAll();
  await pass(5000);
  assert.deepEqual([A.course.journalEntries(), A.said()], [[], DONE]);
});

test('a document that was too big is no problem once another device or another tab has made it smaller', async () => {
  const fake = makeFake();
  const w = await device(fake);
  const tab = await device(fake, { storage: w.storage }); // sync is not running in this one
  await w.start();
  const small = (d, now) => { for (const id of Object.keys(d.entries).slice(5)) d.entries[id] = { u: now, del: 1 }; };
  overfill(w);
  await pass(3000);
  assert.deepEqual(w.said(), TOO_BIG);
  const shorter = JSON.parse(JSON.stringify(w.store.peek('journal-2026-12')));
  small(shorter, clock.now);
  fake.remoteSet('journal-2026-12', shorter);
  await breathe();
  assert.equal(w.sync.problem(), null, 'at once, not only after a write');
  await pass(3000);
  assert.deepEqual(w.said(), DONE);

  overfill(w);
  await pass(3000);
  assert.deepEqual(w.said(), TOO_BIG);
  tab.hear();
  tab.store.change('journal-2026-12', small);
  await pass(300);
  w.hear();
  assert.equal(w.sync.problem(), null);
  await pass(10000);
  assert.deepEqual([Object.values(fake.remoteGet('journal-2026-12').entries).filter((e) => !e.del).length, w.said()], [5, DONE]);
});

test('retry() says whether a try started, and measures a document that was too big', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const fake = makeFake();
  const w = await device(fake);
  assert.equal(w.sync.retry(), false, 'no database');
  fake.delay(20000);
  await w.start();
  await pass(12000);
  assert.deepEqual([w.said(), w.sync.retry()], [['error', 'unreachable'], false], 'the platform is connecting: there is nothing to start');
  await pass(10000);

  overfill(w);
  await pass(3000);
  assert.deepEqual([w.said(), w.sync.retry()], [TOO_BIG, false], 'still too big');
  await pass(3000);
  assert.deepEqual([w.said(), writesTo(fake, 'journal-2026-12').length], [TOO_BIG, 0]);
  const d = w.store.peek('journal-2026-12'); // smaller without a word from the store
  for (const id of Object.keys(d.entries).slice(5)) delete d.entries[id];
  assert.equal(w.sync.retry(), true);
  assert.equal(w.sync.problem(), null);
  await pass(1000);
  assert.deepEqual([w.said(), writesTo(fake, 'journal-2026-12').length], [DONE, 1]);

  fake.failNextWrite(1, 'quota_exceeded');
  w.store.change('prog-p1m1', (x, now) => { x.steps = { s1: { u: now, d: 1 } }; });
  await pass(3000);
  assert.deepEqual([w.said(), w.sync.retry()], [['error', 'full'], true]);
  await pass(1000);
  fake.failNextWrite(1, 'invalid_argument');
  w.store.change('prog-p1m1', (x, now) => { x.steps.s2 = { u: now, d: 1 }; });
  await pass(3000);
  assert.deepEqual([w.said(), w.sync.retry()], [['error', 'stopped'], false], 'a refused document is not sent again');
  fake.delay(0);
  fake.endListener({ code: 'revoked' });
  assert.equal(w.sync.retry(), true, 'a new listener');
});

test('problem() says whether a new try can help, whatever problem it names', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const fake = makeFake();
  const w = await device(fake);
  await w.start();
  const change = (id) => w.store.change(id, (d, now) => { d.steps = { s1: { u: now, d: 1 } }; });
  const doc = 'journal-2026-12';
  overfill(w);
  await pass(3000);
  assert.deepEqual(w.sync.problem(), { kind: 'too-big', doc, retry: false }, 'a big document alone');
  const told = w.events;
  fake.endListener({ code: 'unavailable' });
  assert.deepEqual([w.sync.problem(), w.events], [{ kind: 'too-big', doc, retry: true }, told + 1], 'the connection is lost as well, and that is announced');
  assert.equal(w.sync.retry(), true, 'and a try does start something');
  await pass(1000);
  assert.deepEqual(w.sync.problem(), { kind: 'too-big', doc, retry: false }, 'connected again');

  fake.failNextWrite(1, 'invalid_argument');
  change('prog-p1m1');
  await pass(3000);
  assert.deepEqual(w.sync.problem(), { kind: 'stopped', doc: 'prog-p1m1', retry: false }, 'a refused document alone');
  fake.failNextWrite(1, 'quota_exceeded');
  change('prog-p1m2');
  await pass(3000);
  assert.deepEqual([w.sync.problem(), w.sync.retry()], [{ kind: 'stopped', doc: 'prog-p1m1', retry: true }, true], 'and one that waits because the database is full');
  await pass(1000);
  assert.equal(w.sync.problem().retry, false, 'which has gone out');
  fake.failNextWrite(2, 'unavailable');
  change('prog-p1m3');
  await pass(6000);
  assert.deepEqual(w.sync.problem(), { kind: 'stopped', doc: 'prog-p1m1', retry: true }, 'or because the server was not reached');
  fake.endListener({ code: 'revoked' });
  assert.deepEqual(w.sync.problem(), { kind: 'stopped', retry: true }, 'a stopped connection');
});

test('every change of the status is announced, and nothing else', async () => {
  const fake = makeFake();
  const w = await device(fake);
  const seen = [];
  w.core.bus.on('sync', () => seen.push(w.sync.status()));
  await w.start();
  await pass(3000);
  w.course.setStep('p1m1', 's1', true);
  w.course.setStep('p1m1', 's2', true);
  await pass(3000);
  fake.endListener({ code: 'revoked' });
  assert.deepEqual(seen.slice(-3), ['saving', 'synced', 'error']);
  assert.ok(seen.every((s, i) => s !== seen[i - 1]), seen.join(' '));
});

// ---- devices whose clocks differ ----
/** Run `fn` on a device whose clock is `ms` behind. */
const behind = (ms, fn) => { clock.now -= ms; try { return fn(); } finally { clock.now += ms; } };
const HOUR = 3600000;
async function pair() {
  const fake = makeFake();
  const phone = await device(fake), laptop = await device(fake.device());
  await phone.start(); await laptop.start();
  return { fake, phone, laptop };
}

test('a clock that is behind does not undo a later edit', async () => {
  const { fake, phone, laptop } = await pair();
  phone.course.setStep('p1m1', 's1', true);
  phone.course.saveEntry({ id: 'e1', text: 'phone' });
  await pass(4000);
  const [entry] = laptop.course.journalEntries();
  behind(HOUR, () => {
    laptop.course.saveEntry({ ...entry, text: 'laptop' });
    laptop.course.setStep('p1m1', 's1', false);
  });
  await pass(5000);
  for (const w of [phone, laptop]) assert.deepEqual([w.course.journalEntries().map((e) => e.text), w.course.stepDone('p1m1', 's1'), w.said()], [['laptop'], false, DONE]);
  assert.equal(fake.remoteGet(entry.doc).entries.e1.text, 'laptop');
});

test('work after an erase made elsewhere stays, also when the clock is behind', async () => {
  const { phone, laptop } = await pair();
  phone.course.setStep('p1m1', 's1', true);
  await pass(4000);
  const backup = laptop.store.exportAll();
  phone.store.wipeAll();
  await pass(4000);
  behind(HOUR, () => {
    laptop.course.setStep('p1m1', 's2', true);
    laptop.course.saveEntry({ text: 'new' });
  });
  await pass(5000);
  const has = (w) => [['s1', 's2'].map((s) => w.course.stepDone('p1m1', s)), w.course.journalEntries().length, w.said()];
  for (const w of [phone, laptop]) assert.deepEqual(has(w), [[false, true], 1, DONE]);
  behind(HOUR, () => laptop.store.importAll(backup)); // restoring a backup is new work too
  await pass(5000);
  for (const w of [phone, laptop]) assert.deepEqual(has(w), [[true, true], 1, DONE]);
});

test('an erase on a device whose clock is behind erases everywhere', async () => {
  const { fake, phone, laptop } = await pair();
  phone.course.setStep('p1m1', 's1', true);
  phone.course.setSettings({ minutes: 90 });
  await pass(4000);
  behind(HOUR, () => laptop.store.wipeAll());
  await pass(5000);
  for (const w of [phone, laptop]) assert.deepEqual([w.course.stepDone('p1m1', 's1'), w.course.settings().minutes === 90, w.said()], [false, false, DONE]);
  assert.equal(fake.remoteGet('prog-p1m1').steps?.s1, undefined);
});

test('a record keeps the study day of the device that made it, whatever time stamp it needs', async () => {
  const { phone, laptop } = await pair();
  phone.course.setStep('p1m1', 's1', true);  // the phone's clock is two days ahead of the laptop's
  await pass(4000);
  behind(48 * HOUR, () => {
    const today = laptop.core.dayKey();
    laptop.course.addQuizAttempt('p1m1', { score: 1, total: 2 });
    laptop.course.addRebuild('p1m1', true, '');
    laptop.course.setCheckpoint('p1m1', true);
    assert.deepEqual([laptop.course.quizAttempts('p1m1')[0].day, laptop.course.rebuilds('p1m1')[0].day, laptop.course.checkpoint('p1m1').day], [today, today, today]);
  });
});
