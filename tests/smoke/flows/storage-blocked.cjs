// A browser that refuses to store: the site says so once and works for as long as the page is open (D15, X16).
const refuse = "window.__native ||= Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };";
const toasts = (page) => page.$$eval('.toast', (all) => all.map((el) => el.textContent));
const rail = (page) => page.$eval('#sync', (el) => [el.dataset.s, el.lastElementChild.textContent, el.lastElementChild.getAttribute('href')]);
const NOWHERE = ['error', 'सहेजा नहीं जा रहा', '#prefs'];
const LOST = 'यह browser progress सहेजने नहीं दे रहा; इस बार का काम page बंद होते ही चला जाएगा।';
const ticked = (page, n) => page.evaluate((s) => import('./js/course.js').then((m) => m.stepDone('p1m1', s)), 's' + n);

module.exports = [{
  name: 'storage-blocked',
  init: refuse,
  async run(page, t) {
    await t.go('#m-p1m1-steps');
    await page.waitForSelector('.toast', { timeout: 3000 }).catch(() => {});
    t.eq(await toasts(page), [LOST], 'the learner hears it at the start');
    t.eq(await rail(page), NOWHERE, 'and the rail does not claim otherwise');
    await t.shot('storage-blocked');
    await page.setViewportSize({ width: 390, height: 844 });
    const box = await page.locator('.toast').boundingBox().catch(() => null);
    t.ok(box && box.x >= 0 && box.x + box.width <= 390 && box.width > 300, 'on a phone the warning uses the width of the screen, and no more');
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.locator('#cb-p1m1-s1').check();
    await t.go('#today');
    await t.go('#m-p1m1-steps');
    t.eq([await ticked(page, 1), await page.locator('#cb-p1m1-s1').isChecked()], [true, true], 'a tick holds for as long as the page is open');
    t.eq((await toasts(page)).length <= 1, true, 'the warning is not repeated');
  },
}, {
  name: 'storage-fails-later',
  async run(page, t) {
    await t.go('#m-p1m1-steps');
    await page.waitForTimeout(300);
    t.eq(await toasts(page), [], 'nothing to warn of at the start');
    await page.evaluate(refuse);
    await page.locator('#cb-p1m1-s1').check();
    await page.waitForSelector('.toast', { timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(450); // a click right after another one counts as its second half
    await page.locator('#cb-p1m1-s2').check();
    await page.waitForTimeout(500);
    t.eq((await toasts(page)).filter((x) => x === LOST).length, 1, 'a browser that is full from now on is announced, once');
    t.eq(await rail(page), NOWHERE, 'the rail follows');
    // An erase makes room.
    await page.evaluate(() => { Storage.prototype.setItem = window.__native; });
    await page.evaluate(() => import('./js/store.js').then((m) => m.wipeAll()));
    t.eq((await rail(page)).slice(0, 2), ['local', 'सिर्फ़ इस browser में सहेजा जा रहा है'], 'when storing works again the rail says so');
  },
}];
