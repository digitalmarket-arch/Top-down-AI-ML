// Today when every written module is finished and the next one is not written yet (review focus 2, defect D09).
const index = require('../../../site/data/index.json');

const DOC = 'aisadhana:v1:doc:';
const done = (m) => ({ u: 1, steps: Object.fromEntries(m.steps.map((s) => [s[0], { u: 1, d: 1, t: s[2], day: '2026-12-01' }])) });
const written = Object.values(index.modules).filter((m) => m.ready);
const next = index.order[index.order.findLastIndex((id) => index.modules[id].ready) + 1];

module.exports = {
  name: 'today-nothing-written',
  state: Object.fromEntries(written.map((m) => [`${DOC}prog-${m.id}`, done(m)])),
  viewport: { width: 390, height: 844 },
  async run(page, t) {
    await page.clock.setFixedTime(new Date(2026, 11, 23, 10, 0)); // a Wednesday
    await t.go('#today');
    const plan = await page.locator('.plan').innerText();
    const { title } = index.modules[next];
    t.ok(plan.includes(title), `the page names the module that comes next (${title}): ${plan}`);
    t.ok(plan.includes('अभी लिखा नहीं गया'), 'and says that it is not written yet');
    t.eq(await page.locator('.plan a[href="#review"]').count(), 1, 'it offers Revision');
    t.eq(await page.locator('.plan input[type="checkbox"], .plan a[href$="-steps"]').count(), 0, 'there is no step row');
    t.ok(!/\b0\/0\b/.test(await page.locator('.side').innerText()), 'the side does not count steps that do not exist');
    t.ok(/20\d\d/.test(await page.locator('.side').innerText()), 'the forecast still works');
    await t.shot('today-nothing-written');

    await page.locator('.plan a[href="#review"]').click();
    await page.locator('.flash').waitFor();
    t.ok(/#review$/.test(page.url()), 'the offer leads to Revision');
  },
};
