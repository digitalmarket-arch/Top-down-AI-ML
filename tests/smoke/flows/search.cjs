// Search: results in groups, a hit that opens its place, nothing found, a query that survives a reload, and
// resources that arrive late or not at all.
const UI = 'aisadhana:v1:ui';
const savedUi = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{}'), UI);
const untilSaved = (page, q) => page.waitForFunction(([k, want]) => JSON.parse(localStorage.getItem(k) || '{}').q === want, [UI, q]);
const groups = (page) => page.locator('#sr-out section h2').evaluateAll((l) => l.map((x) => x.firstChild.textContent.trim()));
const count = (page, what) => page.locator('#sr-n').filter({ hasText: what }).waitFor();

module.exports = [{
  name: 'search',
  async run(page, t) {
    await t.go('#search');
    t.eq(await page.getByLabel('क्या खोजना है').getAttribute('id'), 'sr-q', 'the box has a label');
    t.ok((await page.locator('#sr-out').innerText()).includes('शब्दकोश'), 'an empty box says what can be searched');
    t.eq(await page.locator('.hits').count(), 0, 'and lists nothing');
    t.eq(await page.evaluate(() => document.activeElement.id), 'sr-q', 'the page opens with the focus in its box');
    await t.shot('search-empty');

    await page.fill('#sr-q', 'token');
    await count(page, 'नतीजे');
    t.ok((await page.locator('.hits').count()) >= 2, 'at least two groups');
    t.eq(await page.locator('#sr-q').evaluate((el) => el === document.activeElement), true, 'typing goes on in the box');
    const total = (await page.locator('#sr-out h2 .muted').allInnerTexts()).reduce((n, x) => n + Number(x), 0);
    t.eq(await page.locator('#sr-n').innerText(), `कुल ${total} नतीजे`, 'the line on top counts all groups');
    await t.shot('search-token');

    // The first hit, by keyboard, opens its place; the way back shows the same results.
    const first = page.locator('.hits a').first();
    const want = await first.getAttribute('href');
    await first.focus();
    await page.keyboard.press('Enter');
    await page.locator('#sr-q').waitFor({ state: 'detached' });
    t.eq(await page.evaluate(() => location.hash), want, 'the first hit changes the route');
    await page.goBack();
    await page.locator('.hits').first().waitFor();
    t.eq(await page.inputValue('#sr-q'), 'token', 'the query is there after Back');
    t.eq(await page.evaluate(() => { const a = document.activeElement; return [a.id, a.value.slice(a.selectionStart, a.selectionEnd), scrollY]; }), ['sr-q', 'token', 0], 'selected, so that the next word replaces it, and the page is at its top');

    // A word of the glossary opens its own concept, not the top of the tab.
    await page.fill('#sr-q', 'epoch');
    const term = page.locator('#sr-out section').filter({ has: page.locator('h2', { hasText: 'शब्दकोश' }) }).locator('a[href*="-concepts"]').first();
    const concept = await term.getAttribute('href');
    t.ok(/-concepts-c\d+$/.test(concept), `a glossary hit names its concept: ${concept}`);
    await term.click();
    await page.waitForFunction((id) => { const c = document.getElementById(`c-${id}`); return c && c.contains(document.activeElement) && Math.abs(c.getBoundingClientRect().top) < 90; }, concept.split('-').pop());
    await t.go('#search');

    // More than 20 in a group: 20 are shown and the rest is counted.
    await page.fill('#sr-q', 'model');
    await page.locator('.rest').first().waitFor();
    const sec = page.locator('#sr-out section').filter({ has: page.locator('.rest') }).first();
    const all = Number(await sec.locator('h2 .muted').innerText());
    t.eq(await sec.locator('.hits li').count(), 20, 'at most 20 of a group');
    t.ok((await sec.locator('.rest').innerText()).includes(String(all - 20)), 'the rest is counted');

    // A step opens unfolded, and a resource in the list that carries its warnings.
    await page.fill('#sr-q', 'fastbook chapter 1');
    await page.locator('.hits a[href="#m-p1m1-steps"]', { hasText: 'fastbook chapter 1' }).click();
    await page.locator('.step[data-open="1"]').waitFor();
    t.ok((await page.locator('.step[data-open="1"]').innerText()).includes('fastbook chapter 1'), 'the step that was found is the open one');
    await t.go('#search');
    await page.fill('#sr-q', '100 days of machine');
    await page.locator('.hits a[href="#resources"]', { hasText: '100 Days of Machine Learning' }).click();
    await page.waitForFunction((k) => JSON.parse(localStorage.getItem(k) || '{}').resf, UI);
    t.eq((await savedUi(page)).resf, { q: '100 Days of Machine Learning' }, 'the resources page is asked for this one');
    t.eq(await page.evaluate(() => location.hash), '#resources', 'and opened');

    await t.go('#search');
    await page.fill('#sr-q', 'zzqqxx');
    await page.locator('#sr-out .empty').waitFor();
    t.eq(await page.locator('#sr-n[role="status"]').innerText(), 'कुछ नहीं मिला।', 'nothing found is said in the line that is read out');
    t.ok(!(await page.locator('#sr-out').innerText()).includes('कुछ नहीं मिला'), 'and only there');
    t.eq(await page.locator('.hits').count(), 0, 'and nothing is listed');
    await t.shot('search-none');

    await page.fill('#sr-q', 'औजार'); // typed without the dot of औज़ार
    await untilSaved(page, 'औजार');
    await page.reload();
    await page.locator('.hits').first().waitFor();
    t.eq(await page.inputValue('#sr-q'), 'औजार', 'a reload keeps the query');

    await page.fill('#sr-q', '');
    await page.locator('.hits').first().waitFor({ state: 'detached' });
    t.eq(await page.locator('#sr-n').innerText(), '', 'an emptied box counts nothing');

    // 320 px: nothing is wider than the screen.
    await page.setViewportSize({ width: 320, height: 640 });
    await page.fill('#sr-q', 'kaggle');
    await page.locator('.hits').first().waitFor();
    t.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 320), 'fits 320 px');
  },
}, {
  name: 'search-resources-late',
  allow: [/resources\.json/],
  async run(page, t) {
    let answer = 'fail';
    let release = null;
    await page.route('**/data/resources.json', async (route) => {
      if (answer === 'fail') return route.fulfill({ status: 500, body: '' });
      await new Promise((done) => { release = done; });
      return route.continue();
    });
    await t.go('#search');
    await page.fill('#sr-q', 'karpathy');
    await page.locator('.note.bad').waitFor();
    t.ok(await page.getByRole('button', { name: 'दोबारा कोशिश कीजिए' }).isVisible(), 'a failed load can be tried again');
    await page.fill('#sr-q', 'token');
    await page.locator('.hits').first().waitFor();
    t.ok(!(await groups(page)).includes('Resources'), 'the rest of the search works without the resources');

    answer = 'late';
    await page.fill('#sr-q', 'nptel');
    await page.getByRole('button', { name: 'दोबारा कोशिश कीजिए' }).click();
    await count(page, 'load हो');
    t.eq(await page.locator('#sr-out .empty').count(), 0, 'nothing is called missing while the list is on its way');
    release();
    await page.locator('#sr-out section').filter({ has: page.locator('a[href="#resources"]') }).waitFor();
    t.eq(await groups(page), ['Resources'], 'the resources join the results by themselves');
  },
}];
