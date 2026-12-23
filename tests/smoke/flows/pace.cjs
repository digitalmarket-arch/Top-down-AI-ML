// The calculator on the start page: its lines are the forecast of the time model, and follow the chosen pace.
const fs = require('fs');
const path = require('path');
const read = (file) => JSON.parse(fs.readFileSync(path.join(__dirname, '../../..', file), 'utf8'));
const { paces } = read('tests/fixtures/forecast-reference.json');
const months = (key, id) => Math.round(paces.find((p) => p.key === key).finish[id] / 7 / 4.345);
const years = (key, id) => (paces.find((p) => p.key === key).finish[id] / 7 / 4.345 / 12).toFixed(1).replace(/\.0$/, '');
const lines = (page) => page.$$eval('.pace .pace-out b', (all) => all.map((b) => b.textContent));

module.exports = [{
  name: 'pace',
  async run(page, t) {
    await t.go('#home');
    t.eq(await page.$$eval('[aria-labelledby="pace-wk-l"] button', (all) => all.map((b) => b.id)), ['pace-wk-0', 'pace-wk-2', 'pace-wk-4', 'pace-wk-6'], 'the weekend can have 0, 2, 4 or 6 hours');
    let seen = await lines(page);
    t.eq([seen.length, seen[0], seen[4]], [5, `लगभग ${months('A', 'p1m6')} महीने`, `लगभग ${years('A', 'p7m8')} साल`], 'an hour a day: the dates of the course plan');
    await page.click('#pace-wk-2');
    seen = await lines(page);
    t.eq([seen[0], seen[4]], [`लगभग ${months('B', 'p1m6')} महीने`, `लगभग ${years('B', 'p7m8')} साल`], 'two hours at the weekend bring every milestone closer');
    await page.click('#pace-min-30'); await page.click('#pace-days-5'); await page.click('#pace-wk-0');
    t.ok((await lines(page)).every((x) => /^लगभग \d/.test(x)), 'the slowest pace still has a forecast');
  },
}, {
  name: 'pace-done',
  state: { 'aisadhana:v1:doc:prog-p1m1': { u: 1, steps: Object.fromEntries(read('site/data/index.json').modules.p1m1.steps.map(([id]) => [id, { u: 1, d: 1, t: 1, day: '2026-12-20' }])) } },
  async run(page, t) {
    // A course whose phases 0 and 1 are only p1m1, so that a learner can be past the first milestone.
    await page.route('**/data/index.json', async (route) => {
      const ix = read('site/data/index.json');
      ix.phases[0].mods = []; ix.phases[1].mods = ['p1m1'];
      ix.order = ix.order.filter((id) => id === 'p1m1' || !/^p[01]$/.test(ix.modules[id].phase));
      await route.fulfill({ json: ix });
    });
    await t.go('#home');
    const seen = await lines(page);
    t.eq(seen[0], 'पूरा हो चुका', 'a milestone that is reached has no weeks left');
    t.ok(/^लगभग \d/.test(seen[1]), 'the next one has');
  },
}];
