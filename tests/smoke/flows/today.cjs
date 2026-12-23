// Today: the rows of a session, the short day, the weekly review, ticking, and the page of a module not written yet
// (spec B6.9; defects V5, V25, V27).
const index = require('../../../site/data/index.json');

const DOC = 'aisadhana:v1:doc:';
const M = index.modules.p1m1;
const ticked = (id, day, only) => ({ u: 1, steps: Object.fromEntries(index.modules[id].steps.filter((s) => !only || only.includes(s[0])).map((s) => [s[0], { u: 1, d: 1, t: 1, day }])) });
const minutes = (page) => page.locator('.plan .t').evaluateAll((all) => all.map((x) => Number((/^(\d+) मिनट$/.exec(x.textContent) || [0, 0])[1])));
const sum = (list) => list.reduce((a, b) => a + b, 0);
const focused = (page) => page.evaluate(() => document.activeElement.id);

module.exports = [
  {
    name: 'today',
    state: { [DOC + 'prog-p0m1']: ticked('p0m1', '2026-12-25'), [DOC + 'srs-p0m1']: { u: 1, on: { u: 1, v: 1 } } },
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

      // The review row opens the diary with its kind, and is gone after the entry.
      await weekly.locator('a').click();
      await page.getByLabel('इस हफ़्ते क्या बना').fill('पहला module पूरा हुआ।');
      t.ok(/#journal$/.test(page.url()), 'the review row leads to the diary');
      await page.click('#jn-save');
      await t.go('#today');
      t.eq(await weekly.count(), 0, 'after the entry the row is gone');
      await page.clock.setFixedTime(new Date(2026, 11, 27, 10, 0));
      await t.go('#review');
      await t.go('#today');
      t.eq(await weekly.count(), 0, 'also on the Sunday of the same week');
      await page.clock.setFixedTime(new Date(2027, 0, 2, 10, 0));
      await t.go('#review');
      await t.go('#today');
      t.eq(await weekly.count(), 1, 'and it is back a week later');

      // A module that is not written yet: when the learner gets there.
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
];
