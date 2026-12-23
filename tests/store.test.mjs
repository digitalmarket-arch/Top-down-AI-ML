import test from 'node:test';
import assert from 'node:assert/strict';
import { world, makeStorage, clock, at, saved, closeTab, sleepTab } from './shim.mjs';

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
  const here = await world({ storage }), other = await world();
  for (const W of [here, other]) { W.course.setStep('p1m1', 's1', true); W.course.saveEntry({ text: 'diary' }); }
  const day = here.core.dayKey(), before = here.course.activity(day);
  clock.advance(1000);
  other.store.wipeAll();                                   // the other browser was erased, then used again
  clock.advance(1000);
  other.course.saveOwnCard('c1', 'front', 'back', '');
  const backup = copy(other.store.exportAll());
  assert.deepEqual(Object.keys(backup.docs['prog-p1m1']), ['u']); // the file does carry emptied documents
  assert.equal(here.store.importAll(backup), Object.keys(backup.docs).length);
  clock.runTimers();
  const reloaded = await world({ storage });
  assert.equal(reloaded.store.resetAt(), 0);
  assert.equal(reloaded.course.stepDone('p1m1', 's1'), true);
  assert.equal(reloaded.course.journalEntries().length, 1);
  assert.deepEqual(reloaded.course.activity(day), before);
  assert.deepEqual(reloaded.course.ownCards().map((c) => c.id), ['c1']);
});

test('an import knows of an erase that another tab made a moment earlier', async () => {
  const A = await world();
  A.course.setStep('p1m1', 's1', true);
  A.course.setStep('p1m1', 's2', true);
  A.course.saveEntry({ text: 'in the backup' });
  const backup = A.store.exportAll();
  clock.advance(1000);
  A.course.setStep('p1m1', 's3', true);        // after the backup: only the erase decides about this one
  clock.advance(1000);
  const B = await world({ storage: A.storage });
  clock.advance(1000);
  B.store.wipeAll();
  A.store.importAll(backup);                   // before the "storage" event has reached this tab
  const reset = saved(A.storage).meta.reset.at;
  for (const W of [A, await world({ storage: A.storage })]) {
    assert.deepEqual(['s1', 's2', 's3'].map((s) => W.course.stepDone('p1m1', s)), [true, true, false]);
    assert.deepEqual([W.course.journalEntries().map((e) => e.text), W.store.resetAt()], [['in the backup'], reset]);
  }
});

test('restoring a backup does not undo work done since the erase', async () => {
  const storage = makeStorage();
  const { course, store, core } = await world({ storage });
  course.setExplain('p1m1', 'q9', 'old text');
  course.setSettings({ minutes: 30, newCards: 4 });
  course.setStep('p1m1', 's1', true);
  const backup = copy(store.exportAll());
  clock.advance(1000);
  store.wipeAll();
  clock.advance(1000);
  course.setExplain('p1m1', 'q9', 'new text');
  course.setSettings({ minutes: 90 });
  course.setStep('p1m1', 's2', true); course.setStep('p1m1', 's3', true);
  const day = core.dayKey(), since = course.activity(day);
  clock.advance(1000);
  store.importAll(backup);
  clock.runTimers();
  const { course: c } = await world({ storage });
  assert.deepEqual([c.explainDraft('p1m1', 'q9'), c.settings().minutes, c.activity(day)], ['new text', 90, since]);
  assert.deepEqual([c.settings().newCards, c.stepDone('p1m1', 's1')], [4, true]); // and what only the backup has is back
});

const UI = 'aisadhana:v1:ui';
const savedUi = (storage) => JSON.parse(storage.getItem(UI) || '{}');

test('a draft typed in one tab survives another tab being hidden, closed or used', async () => {
  for (const leave of [sleepTab, closeTab, (W) => { W.store.uiSet('tab:p1m1', 'steps'); clock.runTimers(); }, (W) => { W.store.uiSet('draft:diary', ''); closeTab(W); }]) {
    const storage = makeStorage();
    const A = await world({ storage }), B = await world({ storage });
    B.store.uiSet('draft:diary', 'half a page');
    closeTab(B);
    leave(A);
    assert.equal(savedUi(storage)['draft:diary'], 'half a page');
  }
});

test('a draft that was sent stays cleared, whatever an older tab remembers', async () => {
  const storage = makeStorage();
  storage.setItem(UI, JSON.stringify({ 'draft:diary': 'half a page' }));
  const A = await world({ storage }), B = await world({ storage });
  B.store.uiSet('draft:diary', '');
  closeTab(B);
  A.store.uiSet('open:p1m1', 's2');
  closeTab(A);
  assert.deepEqual(savedUi(storage), { 'open:p1m1': 's2' });
});

test('an erase in one tab also ends the drafts of the other tabs', async () => {
  // The other tab is only hidden; or it has a draft waiting and hears of the erase; or it saves before it has heard.
  const ways = [(A) => sleepTab(A), (A) => { A.hear(); sleepTab(A); }, () => clock.runTimers()];
  for (const way of ways) for (const waiting of [false, true]) {
    const storage = makeStorage();
    const A = await world({ storage }), B = await world({ storage });
    A.store.uiSet('draft:diary', 'private text');
    if (!waiting) clock.runTimers();
    B.store.wipeAll();
    assert.deepEqual(savedUi(storage), {});                // written at once
    way(A);
    assert.deepEqual(savedUi(storage), {});
    A.hear();
    assert.equal(A.store.uiGet('draft:diary', ''), '');
    A.store.uiSet('draft:diary', 'a new start');           // and the tab goes on working
    closeTab(A);
    assert.deepEqual(savedUi(storage), { 'draft:diary': 'a new start' });
  }
});

test('a snapshot put back after a new version does not overwrite a newer draft', async () => {
  const storage = makeStorage();
  const A = await world({ storage }), B = await world({ storage });
  A.store.uiSet('draft:diary', 'old'); clock.runTimers();
  A.store.uiSet('open:p1m1', 's2');
  const snapshot = copy(A.store.uiAll());                  // saves what was waiting
  assert.deepEqual(savedUi(storage), { 'draft:diary': 'old', 'open:p1m1': 's2' });
  B.store.uiSet('draft:diary', 'newer'); clock.runTimers();
  const again = await world({ storage });
  again.store.uiRestore(snapshot);
  assert.equal(again.store.uiGet('open:p1m1', ''), 's2');
  closeTab(again);
  assert.equal(savedUi(storage)['draft:diary'], 'newer');
});

test('work done after a fast clock was corrected is kept', async () => {
  clock.set(at('2027-01-05', '15:00'));                    // three hours ahead
  const storage = makeStorage();
  const A = await world({ storage });
  A.course.setStep('p1m1', 's1', true); clock.runTimers(); // 15 minutes
  clock.set(at('2027-01-05', '12:00'));
  A.course.setStep('p1m1', 's2', true);                    // 25 minutes
  A.course.setStep('p1m1', 's1', false);
  clock.runTimers();
  for (const { course } of [A, await world({ storage })]) {
    assert.deepEqual([course.stepDone('p1m1', 's1'), course.stepDone('p1m1', 's2')], [false, true]);
    assert.deepEqual(course.activity('2027-01-05'), { min: 25, steps: 1, cards: 0 });
  }
});

test('an erase and a corrected clock: what is new stays, what is old goes', async () => {
  clock.set(at('2027-01-08', '15:00'));                    // two days ahead
  const storage = makeStorage();
  const A = await world({ storage });
  A.course.setStep('p1m1', 's1', true); clock.runTimers();
  A.store.wipeAll();
  const now = clock.set(at('2027-01-06', '12:00'));
  A.course.setSettings({ minutes: 90 });
  A.course.setStep('p1m1', 's2', true);
  A.course.saveOwnCard('c1', 'front', 'back', '');
  A.course.saveEntry({ text: 'diary' });
  A.course.addQuizAttempt('p1m1', { score: 3, total: 4 });
  A.course.addRebuild('p1m1', true, '');
  A.course.setCheckpoint('p1m1', true);
  clock.runTimers();
  const { course } = await world({ storage });
  assert.deepEqual([course.settings().minutes, course.stepDone('p1m1', 's2'), course.ownCards().length, course.journalEntries().length], [90, true, 1, 1]);
  // Days and times are the clock's, not the stamp's.
  const [quiz] = course.quizAttempts('p1m1'), [rebuild] = course.rebuilds('p1m1');
  assert.deepEqual([quiz.t, quiz.day, rebuild.t, rebuild.day], [now, '2027-01-06', now, '2027-01-06']);
  assert.equal(course.checkpoint('p1m1').day, '2027-01-06');
  // An erase now removes all of it, although the clock says it is earlier than the last erase; also what another
  // tab saved and this one never heard of.
  const B = await world({ storage });
  B.course.setStep('p0m1', 's1', true); clock.runTimers();
  A.store.wipeAll();
  assert.deepEqual([A.course.stepDone('p1m1', 's2'), A.course.ownCards().length, A.course.journalEntries().length, A.course.settings().minutes], [false, 0, 0, 60]);
  assert.deepEqual(Object.entries(saved(storage)).filter(([id, d]) => id !== 'meta' && Object.keys(d).join() !== 'u'), []);
  assert.equal((await world({ storage })).course.settings().minutes, 60);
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

test('a browser that stops reading as well is noticed too', async () => {
  const storage = makeStorage();
  const { store, course, core } = await world({ storage });
  let told = 0;
  core.bus.on('storage-failed', () => { told++; });
  storage._opts.failRead = storage._opts.failWrite = true;
  course.setStep('p1m1', 's1', true); clock.runTimers();
  assert.deepEqual([store.storage.ok, told], [false, 1]);
  assert.equal(course.stepDone('p1m1', 's1'), true); // the work itself is still there while the page is open
});

test('an import and an erase know at once whether they were stored', async () => {
  const storage = makeStorage();
  const { store, course } = await world({ storage });
  course.setStep('p1m1', 's1', true); clock.runTimers();
  const backup = store.exportAll();
  store.importAll(backup);
  assert.equal(store.storage.wrote, true);
  storage._opts.failWrite = true;
  store.importAll(backup);
  assert.deepEqual([store.storage.wrote, store.storage.ok], [false, false]);
  store.wipeAll();
  assert.equal(store.storage.wrote, false);
  assert.ok(saved(storage)['prog-p1m1'].steps);                                  // the old progress is still there
  storage._opts.failWrite = false;
  store.wipeAll();                                                               // rewrites every document: all is stored again
  assert.deepEqual([store.storage.wrote, store.storage.ok, Object.keys(saved(storage)['prog-p1m1'])], [true, true, ['u']]);
});

test('a stored setting that cannot be chosen counts as the default', async () => {
  const { store, course } = await world();
  const usual = course.settings();
  const put = (key, v) => { clock.advance(1000); store.change('meta', (d, now) => { (d.settings ||= {})[key] = { u: now, v }; }); };
  for (const [key, values] of Object.entries({
    minutes: ['abc', null, 0, -60, '60', 1e9, 60.5], days: [null, 0, 8, '7'], weekend: [-4, 'x', 100],
    newCards: [-1, 21, 2.5, 'x'], theme: ['neon', null, 1], start: ['garbage', null, 20261223, '2026-13-01', '2026-02-30', '0002-06-01', '2026-1-5'],
  })) for (const v of values) {
    put(key, v);
    assert.equal(course.settings()[key], usual[key], `${key}: ${JSON.stringify(v)}`);
    course.forecast();
  }
  for (const [key, v] of [['minutes', 30], ['minutes', 120], ['days', 5], ['weekend', 6], ['newCards', 0], ['newCards', 20], ['theme', 'dark'], ['start', '2028-02-29'], ['start', '']]) {
    put(key, v);
    assert.equal(course.settings()[key], v, `${key}: ${v}`);
  }
});

test('remaining minutes of a module', async () => {
  const { course } = await world();
  assert.equal(course.remaining('p0m1'), 180);          // not written yet: its planned 3 hours
  assert.equal(course.remaining('p1m1'), 360);          // 6 hours, nothing ticked
  course.setStep('p1m1', 's1', true);                   // its share of the step minutes, taken off the 360
  const steps = course.mod('p1m1').steps;
  assert.equal(course.remaining('p1m1'), 360 - Math.round((steps[0][2] / steps.reduce((sum, s) => sum + s[2], 0)) * 360));
  for (const s of course.mod('p1m1').steps) course.setStep('p1m1', s[0], true);
  assert.equal(course.remaining('p1m1'), 0);
});

test('fmtMin', async () => {
  const { core } = await world();
  assert.deepEqual([45, 60, 115, 120, 150].map(core.fmtMin), ['45 मिनट', '1 घंटा', '1 घंटा 55 मिनट', '2 घंटे', '2 घंटे 30 मिनट']);
});
