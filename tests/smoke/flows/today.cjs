// Today: the rows of a day, the short day, the weekly review, ticking, and the page of a module not written yet
// (spec B6.9; defects V5, V25, V27), and a full day: what it holds, and that doing the work never makes it longer.
const index = require('../../../site/data/index.json');

const DOC = 'aisadhana:v1:doc:';
const M = index.modules.p1m1;
const M2 = index.modules.p1m2;
const LONG = M2.steps.findIndex((s) => s[2] >= 40); // its first step that is longer than a day of 30 minutes
const DAY = Date.parse('2026-12-23T00:00:00Z') / 86400000;
const ticked = (id, day, only) => ({ u: 1, steps: Object.fromEntries(index.modules[id].steps.filter((s) => !only || only.includes(s[0])).map((s) => [s[0], { u: 1, d: 1, t: 1, day }])) });
const minutes = (page) => page.locator('.plan .t').evaluateAll((all) => all.map((x) => Number((/^(\d+) मिनट$/.exec(x.textContent) || [0, 0])[1])));
const sum = (list) => list.reduce((a, b) => a + b, 0);
const DUE = '2026-12-26'; // a Saturday
const worked = (...days) => ({ u: 1, days: Object.fromEntries(days.map((d) => [d + '@x', { u: 1, min: 30, steps: 2, cards: 0 }])) });
const steps = (id, stages) => index.modules[id].steps.filter((s) => stages.includes(s[1])).map((s) => s[0]);
/** The rows of the plan: [time, title, done], without the card row and the row that only says something. */
const plan = (page) => page.locator('.plan > li').evaluateAll((all) => all.map((li) => [li.querySelector('.t').textContent, li.querySelector('h3').textContent, li.dataset.done === '1' ? 'done' : '']).filter((r) => r[0]));
/** The minutes that the page still asks for. */
const asked = async (page) => sum((await plan(page)).filter((r) => !r[2]).map((r) => Number((/^(\d+) मिनट$/.exec(r[0]) || [0, 0])[1])));
const at = (page, day) => page.clock.setFixedTime(new Date(day + 'T10:00:00'));
const title = (id) => index.modules[id].title;
const step = (id, sid) => index.modules[id].steps.find((s) => s[0] === sid)[4];
const focused = (page) => page.evaluate(() => document.activeElement.id);
/** A click with the pause of someone who reads: a click right after another one counts as the second half of a double click. */
const press = async (page, sel) => { await page.waitForTimeout(450); await page.locator(sel).click(); };
/** Two clicks on one spot, wherever the page has moved to in between. The browser calls the second one click number `nth`. */
async function pressTwice(page, box, gap, nth) {
  await page.waitForTimeout(450);
  await box.scrollIntoViewIfNeeded();
  const b = await box.boundingBox();
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await page.waitForTimeout(gap);
  await page.mouse.down({ clickCount: nth });
  await page.mouse.up({ clickCount: nth });
}
const cardsDue = (id, day) => ({ u: 1, on: { u: 1, v: 1 }, cards: Object.fromEntries(index.modules[id].cardIds.map((k) => [k, { u: 1, s: 5, d: 5, last: day - 6, due: day - 1, ivl: 5, reps: 1, lapses: 0, first: day - 6 }])) });

module.exports = [
  {
    name: 'today',
    state: { [DOC + 'act-2026']: worked('2026-12-25'), [DOC + 'prog-p0m1']: ticked('p0m1', '2026-12-25'), [DOC + 'srs-p0m1']: { u: 1, on: { u: 1, v: 1 } } },
    async run(page, t) {
      await page.clock.setFixedTime(new Date(2026, 11, 26, 10, 0)); // a Saturday
      await t.go('#today');
      const weekly = page.locator('.plan li', { hasText: 'हफ़्ते का review' });
      t.eq(await weekly.locator('.t').innerText(), '30 मिनट', 'on a Saturday the weekly review is in the plan, with its 30 minutes');
      t.ok(sum(await minutes(page)) <= 60, `the rows fit the hour of the day: ${await minutes(page)}`);
      await t.shot('today-saturday');

      // The short day: 10 minutes of cards, 5 of diary, the step as an offer (V5).
      await page.locator('#td-short').focus();
      await page.keyboard.press('Enter');
      t.eq(await focused(page), 'td-short', 'the focus stays on the short-day button');
      t.eq(await minutes(page), [10, 0, 5], 'a short day adds up to 15 minutes; the step adds none');
      t.eq(await page.locator('.plan li').nth(1).locator('.t').innerText(), 'चाहें तो', 'the step is marked optional');
      await t.shot('today-short');
      await page.locator('#td-short').click();

      // The review row opens the diary with its kind, and is gone after the entry. Its minutes are spent.
      const before = (await plan(page)).filter((r) => r[1] !== 'हफ़्ते का review');
      await page.waitForTimeout(450); // a click right after another one counts as its second half
      await weekly.locator('a').click();
      await page.getByLabel('इस हफ़्ते क्या बना').fill('पहला module पूरा हुआ।');
      t.ok(/#journal$/.test(page.url()), 'the review row leads to the diary');
      await page.click('#jn-save');
      await t.go('#today');
      t.eq(await weekly.count(), 0, 'after the entry the row is gone');
      t.eq(await plan(page), before, 'and nothing else changes: writing the review does not make the day longer');
      await page.clock.setFixedTime(new Date(2026, 11, 27, 10, 0));
      await t.go('#review');
      await t.go('#today');
      t.eq(await weekly.count(), 0, 'also on the Sunday of the same week');
      await page.clock.setFixedTime(new Date(2027, 0, 2, 10, 0));
      await t.go('#review');
      await t.go('#today');
      t.eq(await weekly.count(), 0, 'a week in which nothing was done has nothing to review');
      await page.evaluate(() => import('./js/course.js').then((c) => c.logActivity('2026-12-30', { cards: 3 })));
      await t.go('#review');
      await t.go('#today');
      t.eq(await weekly.count(), 1, 'and it is back at the end of the next week with work in it');

      // A module that is not written yet: when the learner gets there. The index is served as it was before p2m1 was written.
      const { steps: gone, ...entry } = index.modules.p2m1;
      await page.route('**/data/index.json', (route) => route.fulfill({ json: { ...index, modules: { ...index.modules, p2m1: { ...entry, ready: false } } } }));
      await page.reload();
      const [from, to] = await page.evaluate(async () => {
        const [c, core] = await Promise.all([import('./js/course.js'), import('./js/core.js')]);
        const f = c.forecast();
        const before = c.order().slice(0, c.order().indexOf('p2m1')).map((id) => f.mods[id].day).sort().pop();
        return [core.fmtDate(before), core.fmtDate(f.mods.p2m1.day)];
      });
      await t.go('#m-p2m1');
      const said = await page.locator('.pending-mod').innerText();
      t.ok(said.includes('अभी लिखा नहीं गया') && said.includes('Phase 2'), `an unwritten module says that it comes with its phase: ${said.slice(0, 200)}`);
      t.ok(said.includes(from) && said.includes(to), `and when the learner would reach it (${from}) and finish it (${to})`);
      await t.shot('today-unwritten-module');
    },
  },
  {
    // Ticking: a step done today stays on the page, the focus stays on it, and the day comes to an end.
    name: 'today-tick',
    state: { [DOC + 'prog-p0m1']: ticked('p0m1', '2026-12-22'), [DOC + 'meta']: { u: 1, settings: { onboarded: { u: 1, v: 1 } } } },
    viewport: { width: 390, height: 844 },
    async run(page, t) {
      await page.clock.setFixedTime(new Date(2026, 11, 23, 10, 0));
      await t.go('#today');
      const boxes = page.locator('.plan input[type="checkbox"]');
      const ids = await boxes.evaluateAll((all) => all.map((x) => x.id));
      t.ok(ids.length > 1, `the hour holds more than one step: ${ids}`);
      t.eq(await page.locator('.plan li[data-done="1"]').count(), 0, 'nothing is struck out before anything is done, not even the cards of a learner who has none');

      await boxes.first().focus();
      await page.keyboard.press('Space');
      t.eq(await focused(page), ids[0], 'the focus stays on the box that was ticked (V27)');
      t.ok(await page.locator('#' + ids[0]).isChecked(), 'the step stays on the page, ticked');
      t.ok((await page.locator('#toasts').innerText()).trim() === 'Step पूरा हुआ।', 'the message promises nothing (V25)');
      t.eq(await boxes.evaluateAll((all) => all.map((x) => x.id)), ids, 'the day does not grow when a step is done');
      await page.keyboard.press('Space');
      t.eq([await focused(page), await page.locator('#' + ids[0]).isChecked()], [ids[0], false], 'a mistaken tick can be taken back');

      for (const id of ids) { await page.locator('#' + id).focus(); await page.keyboard.press('Space'); }
      t.ok((await page.locator('.plan').innerText()).includes('आज का नया काम पूरा हुआ'), 'when the time for new work is used up the page says so');
      t.eq(await page.locator('.plan .t', { hasText: 'चाहें तो' }).count(), 1, 'and offers one more step, without asking for it');
      await t.shot('today-done');

      // A change from another tab while the diary is being written: drawn when the box is left, and no press is lost.
      await page.fill('#td-diary', 'आज का काम');
      await page.locator('#td-diary').focus();
      await page.evaluate(() => import('./js/course.js').then((c) => c.logActivity('2026-12-22', { cards: 3 })));
      t.eq(await page.inputValue('#td-diary'), 'आज का काम', 'the text is left alone');
      await page.locator('#td-save').click();
      t.eq(await page.inputValue('#td-diary'), '', 'one press on the save button is enough');
      t.eq(await focused(page), 'td-save', 'and the focus stays on it');
      t.eq(await page.locator('.side .big').first().textContent(), '2दिन', 'the change that came meanwhile is on the page');
    },
  },
  {
    // The minutes of the week: what counts towards the target.
    name: 'today-week',
    state: { [DOC + 'prog-p1m1']: ticked('p1m1', '2026-12-18', M.steps.filter((s) => s[1] === 3).map((s) => s[0])) },
    async run(page, t) {
      await page.clock.setFixedTime(new Date(2026, 11, 23, 10, 0));
      await t.go('#today');
      const side = page.locator('.side > div').first();
      t.ok((await side.innerText()).includes('modules का काम'), `the weekly minutes are called what they are: ${await side.innerText()}`);
      t.ok(!(await side.innerText()).includes('नया काम'), 'not new work only (X11)');
      t.ok(/दोबारा बनाना.*quiz/.test(await side.innerText()), 'a line says what else counts');
      const before = sum(await minutes(page));
      t.ok(before <= 60, `a rebuild that is due takes its time from the new steps: ${await minutes(page)}`);

      await t.go('#m-p1m1-rebuild');
      await page.locator('#rb-ok').click();
      await t.go('#today');
      t.ok((await side.innerText()).includes(`${M.rebuildMin} मिनट modules का काम`), `the repeat counts: ${await side.innerText()}`);
      t.eq(await side.locator('.big').textContent(), '1दिन', 'a day with only a rebuild is a study day');
    },
  },
  {
    // The very first visit is on a Saturday: there is no week to look back on.
    name: 'today-first-saturday',
    viewport: { width: 390, height: 844 },
    async run(page, t) {
      await at(page, DUE);
      await t.go('#today');
      const review = page.locator('.plan li', { hasText: 'हफ़्ते का review' });
      t.eq(await review.count(), 0, 'no review is asked for');
      t.eq(await page.locator('.plan .btn').first().getAttribute('href'), '#m-p0m1-steps', 'the first action is the first step');
      const before = await plan(page);
      await page.locator('.plan input[type="checkbox"]').first().click();
      t.eq(await review.count(), 0, 'nor is it after the first step of that day');
      t.eq((await plan(page)).slice(0, before.length).map((r) => r[1]), before.map((r) => r[1]), 'which leaves the rows as they were');
      await t.shot('today-first-saturday');
      await at(page, '2026-12-27');
      await t.go('#review');
      await t.go('#today');
      t.eq(await review.count(), 1, 'on Sunday there is a day to look back on');
    },
  },
  ...[true, false].map((ok) => ({
    // Two rebuilds and a quiz are waiting: one rebuild a day, done or stuck, and the rest of the day stays as it was.
    name: ok ? 'today-rebuild-done' : 'today-rebuild-stuck',
    viewport: { width: 390, height: 844 },
    state: {
      [DOC + 'prog-p0m1']: { ...ticked('p0m1', '2026-12-17'), quiz: { 1: { u: 1, day: '2026-12-20', score: 1, total: 2, wrong: [] } } },
      [DOC + 'prog-p0m2']: ticked('p0m2', '2026-12-18'),
      [DOC + 'prog-p0m3']: ticked('p0m3', '2026-12-18'),
    },
    async run(page, t) {
      await at(page, '2026-12-28'); // a Monday
      await t.go('#today');
      const before = await plan(page);
      t.eq(before.slice(0, 2), [['20 मिनट', `दोबारा बनाइए: ${title('p0m1')}`, ''], ['15 मिनट', `एक हफ़्ते बाद का quiz: ${title('p0m1')}`, '']], 'the longest waiting rebuild, one of three, and the quiz');
      t.eq([before.length, await asked(page)], [5, 60], `with new steps and the diary they fill the hour: ${JSON.stringify(before)}`);

      await t.go('#m-p0m1-rebuild');
      await page.locator(ok ? '#rb-ok' : '#rb-no').click();
      await t.go('#today');
      t.eq(await plan(page), [[...before[0].slice(0, 2), 'done'], ...before.slice(1)], 'the rebuild is struck out, no other takes its place, and the rest of the day is unchanged');
      t.ok((await page.locator('.plan li[data-done="1"]').innerText()).includes(ok ? 'पूरा बना' : 'अटके'), 'the row says how it went');
      await t.shot(ok ? 'today-rebuild-done' : 'today-rebuild-stuck');

      await page.evaluate(() => import('./js/course.js').then((c) => c.addQuizAttempt('p0m1', { score: 2, total: 2, wrong: [] })));
      t.eq(await plan(page), [...before.slice(0, 2).map((r) => [...r.slice(0, 2), 'done']), ...before.slice(2)], 'the same after the quiz');
      for (const id of await page.locator('.plan input[type="checkbox"]').evaluateAll((all) => all.map((x) => x.id))) await press(page, '#' + id);
      t.eq(await asked(page), 5, 'after the steps only the diary is left: the day comes to an end');

      await at(page, '2026-12-29');
      await t.go('#review');
      await t.go('#today');
      t.eq((await plan(page))[0][1], `दोबारा बनाइए: ${title(ok ? 'p0m2' : 'p0m1')}`, ok ? 'the next one comes on the next day' : 'the one that got stuck is back on the next day');
    },
  })),
  {
    // A step that is longer than the time left is begun; the day ends only when nothing worth it is left.
    name: 'today-begin',
    state: Object.fromEntries(['p0m1', 'p0m2', 'p0m3', 's1', 'p1m1'].map((id) => [`${DOC}prog-${id}`, ticked(id, '2026-12-28')])),
    async run(page, t) {
      await at(page, '2026-12-29'); // a Tuesday; the first repeats are due on the 30th
      await t.go('#today');
      const [s1, s2] = [step('p1m2', 's1'), step('p1m2', 's2')];
      const rows = [['25 मिनट', s1, ''], ['30 मिनट', s2, ''], ['5 मिनट', 'डायरी: आज की तीन lines', '']];
      t.eq(await plan(page), rows, 'the hour is used up: the second step of 35 minutes is begun');
      t.ok((await page.locator('.plan li', { hasText: s2 }).innerText()).includes('पूरा step 35 मिनट का है; आज जितना हो पाए'), 'and the row says so');
      await t.shot('today-begin');
      await press(page, '#td-p1m2-s1');
      t.eq(await plan(page), [[...rows[0].slice(0, 2), 'done'], ...rows.slice(1)], 'after the first step the second is still to be begun');
      t.ok(!(await page.locator('.plan').innerText()).includes('पूरा हुआ'), 'the new work is not called finished while half of the hour is left');
      await press(page, '#td-p1m2-s2');
      t.ok((await page.locator('.plan').innerText()).includes('आज का नया काम पूरा हुआ'), 'after the second it is');
      t.eq(await asked(page), 5, 'and only the diary is left');
    },
  },
  {
    // Nothing else takes time, and the step is longer than the whole day: it is still only begun.
    name: 'today-long-step',
    viewport: { width: 390, height: 844 },
    state: {
      [DOC + 'meta']: { u: 1, settings: { minutes: { u: 1, v: 30 }, onboarded: { u: 1, v: 1 } } },
      ...Object.fromEntries(['p0m1', 'p0m2', 'p0m3', 's1', 'p1m1'].map((id) => [`${DOC}prog-${id}`, ticked(id, '2026-12-28')])),
      [DOC + 'prog-p1m2']: ticked('p1m2', '2026-12-28', M2.steps.slice(0, LONG).map((s) => s[0])),
    },
    async run(page, t) {
      await at(page, '2026-12-29'); // a Tuesday; the first repeats are due on the 30th
      await t.go('#today');
      const [, , full, , name] = M2.steps[LONG];
      t.eq(await plan(page), [['25 मिनट', name, ''], ['5 मिनट', 'डायरी: आज की तीन lines', '']], `a step of ${full} minutes takes what the 30 minutes leave`);
      t.ok((await page.locator('.plan li', { hasText: name }).innerText()).includes(`पूरा step ${full} मिनट का है; आज जितना हो पाए उतना काफ़ी है, बाक़ी कल वहीं से।`), 'and the row says that this is enough');
      await t.shot('today-long-step');
    },
  },
  {
    // A step ticked ahead of its turn: taking the tick back removes its row, and the focus with it.
    name: 'today-untick-ahead',
    state: { [DOC + 'prog-p0m1']: ticked('p0m1', '2026-12-23', [index.modules.p0m1.steps.at(-1)[0]]) },
    viewport: { width: 390, height: 844 },
    async run(page, t) {
      await at(page, '2026-12-23');
      await t.go('#today');
      const box = `#td-p0m1-${index.modules.p0m1.steps.at(-1)[0]}`;
      await page.locator(box).focus();
      const y = await page.evaluate(() => window.scrollY);
      await page.keyboard.press('Space');
      t.eq(await page.locator(box).count(), 0, 'the row is gone');
      t.eq(await focused(page), 'td-plan', 'the focus is on the list it stood in');
      t.eq(await page.evaluate(() => window.scrollY), y, 'and the page has not moved');
      await page.keyboard.press('Tab');
      t.ok(await page.evaluate(() => document.activeElement.matches('.plan a, .plan button, .plan input')), 'the next Tab leads to a control of the list');
    },
  },
  {
    // The pace dialog, opened from Today: its button is gone after the first save.
    name: 'today-pace',
    async run(page, t) {
      await at(page, '2026-12-23');
      await t.go('#today');
      await page.locator('#td-pace').focus();
      await page.evaluate(() => import('./js/course.js').then((c) => c.logActivity('2026-12-22', { cards: 3 })));
      t.eq(await focused(page), 'td-pace', 'a change from elsewhere leaves the focus on the button');
      await page.keyboard.press('Enter');
      await page.getByRole('button', { name: 'आज का काम देखिए' }).focus();
      await page.keyboard.press('Enter');
      t.eq([await page.locator('.dialog').count(), await page.locator('#td-pace').count()], [0, 0], 'the pace is saved');
      await page.waitForTimeout(100);
      t.eq(await focused(page), 'td-short', 'and the focus is on the button that stays');
    },
  },
  {
    // A short day ends after its ten cards, however many are waiting.
    name: 'today-short-end',
    viewport: { width: 390, height: 844 },
    state: { [DOC + 'srs-p1m1']: cardsDue('p1m1', DAY), [DOC + 'srs-p1m2']: cardsDue('p1m2', DAY), 'aisadhana:v1:ui': { 'minday:2026-12-23': 1 } },
    async run(page, t) {
      await at(page, '2026-12-23');
      await t.go('#today');
      const waiting = M.cardIds.length + M2.cardIds.length;
      const first = page.locator('.plan > li').first();
      t.eq([(await plan(page))[0], await first.locator('.btn.primary').count()], [['10 मिनट', 'Revision: 10 cards', ''], 1], 'ten cards are asked for');
      await first.locator('a').click();
      const rate = async (n) => { await page.locator('#rv-show').waitFor(); for (let i = 0; i < n; i++) { await page.keyboard.press('Space'); await page.keyboard.press('3'); } };
      await rate(9);
      await t.go('#today');
      t.eq((await plan(page))[0][2], '', 'nine are not enough');
      await t.go('#review');
      await rate(1);
      await t.go('#today');
      t.eq((await plan(page))[0], ['10 मिनट', 'Revision: 10 cards', 'done'], 'after ten the row is struck out');
      t.eq(await asked(page), 5, 'and only the diary is left');
      const said = await first.innerText();
      t.ok(said.includes(`${waiting - 10} cards अभी बाक़ी हैं`) && said.includes('मन हो तभी आज कीजिए'), `the row says how many wait and that they are optional: ${said}`);
      t.eq(await page.locator('.plan .btn.primary').count(), 0, 'Revision is no longer the main button');
      t.ok((await page.locator('.lede').innerText()).includes('अब डायरी काफ़ी है'), 'the line at the top says what is left');
      await t.shot('today-short-end');
      await press(page, '#td-short');
      t.ok((await plan(page))[0][1].startsWith(`Revision: ${waiting - 10} cards`), 'on a full day the others are asked for');
    },
  },
  ...[{ width: 1280, height: 800 }, { width: 390, height: 844 }].map((viewport) => ({
    // After a tick another box can stand under the pointer. The second click of a double click must not tick it.
    name: `today-double-click-${viewport.width}`,
    viewport,
    state: { [DOC + 'prog-p0m1']: ticked('p0m1', '2026-12-22', ['s1']) },
    async run(page, t) {
      await page.clock.setFixedTime(new Date(2026, 11, 23, 10, 0));
      await t.go('#today');
      const done = async () => Object.entries((await t.store('prog-p0m1')).steps).filter(([, s]) => s.d).map(([id]) => id).sort();
      const open = page.locator('.plan li:not([data-done]) .check');
      const want = ['s1'];
      // A slow double click is known by its number only, two taps that a phone counts one by one by their time only.
      for (const [gap, nth, how] of [[430, 2, 'double click'], [120, 1, 'double tap'], [30, 2, 'quick double click']]) {
        const box = page.locator('#' + await open.last().getAttribute('id')); // the last one moves up most
        want.push((await box.getAttribute('id')).split('-').pop());
        await pressTwice(page, box, gap, nth);
        t.eq(await done(), [...want].sort(), `a ${how} on a box ticks this step only`);
      }
      const word = open.first().locator('xpath=..');
      want.push((await open.first().getAttribute('id')).split('-').pop());
      await pressTwice(page, word, 60, 2);
      t.eq(await done(), [...want].sort(), 'the same on the words beside the box');
      await press(page, `#td-p0m1-${want.at(-1)}`);
      want.pop();
      t.eq(await done(), [...want].sort(), 'a later click takes the tick back');
      const box = open.first();
      await box.focus();
      const id = await box.getAttribute('id');
      await page.keyboard.press('Space');
      await page.keyboard.press('Space');
      t.eq([await done(), await focused(page)], [[...want].sort(), id], 'two quick presses with the keyboard are two presses');
    },
  })),
  {
    // In the lessons a session is the running computer of a notebook. For the learner's own sitting the pages use Hindi.
    name: 'today-words',
    async run(page, t) {
      const said = async (where) => t.ok(!/session/i.test(await page.locator('body').innerText()), `${where} does not call the learner's time a session`);
      await at(page, DUE);
      for (const route of ['#home', '#roadmap', '#today', '#review', '#journal', '#prefs', '#method', '#tools']) {
        await t.go(route);
        await said(route);
      }
      await t.go('#today');
      t.eq([await page.locator('h1').innerText(), await page.title()], ['आज का काम', 'आज का काम | AI साधना'], 'Today is named for the work');
      await page.locator('#td-pace').click();
      await said('the pace dialog');
      await page.getByRole('button', { name: 'आज का काम देखिए' }).click();
      await press(page, '#td-short');
      t.eq(await page.locator('#td-short').innerText(), 'पूरा काम दिखाइए', 'the button of the short day');
      await t.go('#home');
      t.eq(await page.locator('.hero a.btn.primary').innerText(), 'आज का काम खोलिए', 'the way in from the start page');
    },
  },
  ...[30, 45, 60, 90, 120].map((day) => ({
    // Everything is due at once, on a Saturday: the page asks for no more than the time it names.
    name: `today-full-${day}`,
    viewport: { width: 390, height: 844 },
    state: {
      [DOC + 'meta']: { u: 1, settings: { minutes: { u: 1, v: day }, onboarded: { u: 1, v: 1 } } },
      [DOC + 'act-2026']: worked('2026-12-24'),
      [DOC + 'srs-p0m1']: { u: 1, on: { u: 1, v: 1 } },
      [DOC + 'prog-p1m1']: { ...ticked('p1m1', '2026-12-10', steps('p1m1', [3])), quiz: { 1: { u: 1, day: '2026-12-14', score: 1, total: 2, wrong: [] } } },
    },
    async run(page, t) {
      await at(page, DUE);
      await t.go('#today');
      const rows = await plan(page);
      t.ok(await asked(page) <= day, `the rows stay within ${day} minutes: ${JSON.stringify(rows)}`);
      t.ok(await asked(page) > day - 10, 'and leave no time worth using');
      const review = rows.find((r) => r[1] === 'हफ़्ते का review');
      t.eq(review[0], day === 30 ? '22 मिनट' : '30 मिनट', 'the review has its place, shorter on the shortest day');
      const quiz = page.locator('.plan li', { hasText: 'एक हफ़्ते बाद का quiz' });
      t.eq(await quiz.locator('.t').innerText(), day === 120 ? '15 मिनट' : 'कल भी चलेगा', 'the quiz waits when there is no room for it');
      t.eq(await quiz.getByText('आज इसे छोड़ सकते हैं').count(), day === 120 ? 0 : 1, 'and the page says that it may');
      const rebuild = { 30: 'कल भी चलेगा', 45: 'कल भी चलेगा', 60: '22 मिनट', 90: '45 मिनट', 120: '45 मिनट' }[day];
      t.eq(await page.locator('.plan li', { hasText: 'दोबारा बनाइए' }).locator('.t').innerText(), rebuild, 'the rebuild of 45 minutes gets the time that is left, or waits');
      await t.shot(`today-full-${day}`);
    },
  })),
];
