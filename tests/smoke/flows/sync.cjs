// The site inside its host with a database: the same sync.js as in tests/sync.test.mjs, here through caps.js.
const fs = require('fs');
const path = require('path');

const CLAUDE = "window.claude = { use: (n) => import('/__fake-db.mjs').then((m) => (window.__fake ||= m.makeFake())[n] || null) };";
const serveFake = (to) => to.route('**/__fake-db.mjs', (route) => route.fulfill({ contentType: 'text/javascript; charset=utf-8', body: fs.readFileSync(path.join(__dirname, '../../fake-db.mjs'), 'utf8') }));
const rail = (page) => page.$eval('#sync', (el) => [el.dataset.s, el.textContent]);
const said = (page) => page.$eval('.rail [role="status"]', (el) => el.textContent);
/** Everything that a screen reader hears from the rail from now on, in order. */
const listen = (page) => page.evaluate(() => {
  window.__heard = [];
  const line = document.querySelector('.rail [role="status"]');
  new MutationObserver(() => window.__heard.push(line.textContent)).observe(line, { childList: true, characterData: true, subtree: true });
});
const heard = (page) => page.evaluate(() => window.__heard);
const control = (page) => page.$eval('#sync', (el) => { const c = el.lastElementChild; return c.tagName === 'A' ? c.getAttribute('href') : c.tagName; });
const reads = (page, s) => page.waitForFunction((want) => document.getElementById('sync').dataset.s === want, s, { timeout: 3000 }).then(() => true, () => false);

module.exports = [{
  name: 'sync',
  claude: CLAUDE,
  async run(page, t) {
    await serveFake(page);
    await t.go('#m-p1m1-steps');
    t.ok(await reads(page, 'synced'), 'the rail says that the work is saved');
    await page.locator('#main input[type="checkbox"]').first().check();
    t.ok(await reads(page, 'saving'), 'a tick is on its way');
    t.ok(await reads(page, 'synced'), 'within 3 seconds it is saved');
    t.eq(await rail(page), ['synced', 'सहेजा गया'], 'the rail when everything is saved');
    t.eq(await said(page), '', 'and a screen reader is not told of every tick');
    t.ok(await page.evaluate(() => window.__fake.writes.some((w) => w.doc === 'prog-p1m1' && w.path === 'data/users/u1/prog-p1m1')), 'the tick is in the database');
    await t.shot('sync-saved');

    // A tick made on the phone shows on the open page.
    await page.evaluate(() => window.__fake.remoteSet('srs-p1m1', { u: 5, on: { u: 5, v: 1 }, cards: {} }));
    t.eq(await page.evaluate(() => import('./js/store.js').then((m) => m.peek('srs-p1m1'))), { u: 5, on: { u: 5, v: 1 }, cards: {} }, 'a change from another device arrives');

    await page.evaluate(() => window.__fake.endListener({ code: 'revoked' }));
    t.eq(await rail(page), ['error', 'Sync रुका है'], 'the rail when sync has stopped');
    t.eq(await said(page), 'Sync रुका है', 'a screen reader hears of it');
    await t.shot('sync-stopped');
    // Settings draws the same state from the same sync.js (its own flows use a stand-in for it).
    await page.evaluate(() => { location.hash = '#prefs'; });
    await page.waitForSelector('#pf-sync');
    t.eq(await page.$eval('#pf-sync', (el) => el.dataset.s), 'error', 'Settings knows that sync has stopped');
    t.ok((await page.locator('#pf-sync-problem').textContent()).startsWith('Sync रुक गया है।'), 'and says what it means');
    const again = page.locator('#sync button');
    t.eq(await again.count(), 1, 'the text is a button');
    await again.focus();
    await page.keyboard.press('Enter');
    t.ok(await reads(page, 'synced'), 'the button connects again');
    t.eq(await page.evaluate(() => [window.__fake.opened, window.__fake.listeners]), [2, 1], 'one listener is open');
    t.eq(await page.locator('#sync button').count(), 0, 'a status that needs nothing is no button');
    t.ok(await page.$eval('#sync', (el) => el.contains(document.activeElement)), 'X15: the focus stays at the text that was the button');
    t.eq(await said(page), 'Sync फिर चल रहा है', 'and a screen reader hears that it is back');
  },
}, {
  // X14: what a new try cannot cure leads to Settings, where the problem is explained.
  name: 'sync-refused',
  claude: CLAUDE,
  allow: [/refused/],
  async run(page, t) {
    await serveFake(page);
    await t.go('#m-p1m1-steps');
    t.ok(await reads(page, 'synced'), 'connected');
    await page.evaluate(() => window.__fake.failNextWrite(1, 'invalid_argument'));
    await page.evaluate(() => import('./js/course.js').then((m) => m.setSettings({ minutes: 45 })));
    t.ok(await reads(page, 'error'), 'the database refuses one document');
    t.eq([await rail(page), await control(page)], [['error', 'Sync रुका है'], '#prefs'], 'the rail leads to Settings');
    await page.locator('#sync a').click();
    await page.waitForSelector('#pf-sync-problem p');
    t.ok((await page.locator('#pf-sync-problem').textContent()).includes('page दोबारा खोलकर देखिए'), 'where the text says what helps');
    t.ok(await page.locator('#pf-retry').isHidden(), 'and no button promises more');
    // The connection fails as well: now a try helps.
    await page.evaluate(() => window.__fake.endListener({ code: 'revoked' }));
    t.eq(await control(page), 'BUTTON', 'a stopped connection can be tried again');
    await page.locator('#sync button').focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('#sync').lastElementChild.tagName === 'A', null, { timeout: 3000 }).catch(() => {});
    t.eq(await control(page), '#prefs', 'with the connection back, the refused document is what is left');
    t.ok(await page.$eval('#sync', (el) => el.contains(document.activeElement)), 'and the focus did not get lost');
  },
}, {
  name: 'sync-too-big-rail',
  claude: CLAUDE,
  async run(page, t) {
    await serveFake(page);
    await t.go('#today');
    t.ok(await reads(page, 'synced'), 'connected');
    await page.evaluate(() => import('./js/store.js').then((m) => m.change('journal-2026-12', (d, now) => { d.entries = { a: { u: now, text: 'x'.repeat(260000) } }; })));
    t.ok(await reads(page, 'error'), 'a document over the limit');
    t.eq(await control(page), '#prefs', 'the rail leads to Settings');
    await page.evaluate(() => window.__fake.endListener({ code: 'unavailable' }));
    t.eq(await control(page), 'BUTTON', 'with the connection lost as well, a new try helps the rest of the work');
    await page.locator('#sync button').click();
    await page.waitForFunction(() => document.querySelector('#sync').lastElementChild.tagName === 'A', null, { timeout: 3000 }).catch(() => {});
    t.eq([await control(page), await page.evaluate(() => window.__fake.opened)], ['#prefs', 2], 'connected again, the big document is what is left');
  },
}, {
  // X16: this browser keeps nothing, but the account does.
  name: 'sync-storage',
  claude: CLAUDE,
  init: "Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };",
  async run(page, t) {
    await serveFake(page);
    await t.go('#m-p1m1-steps');
    t.ok(await reads(page, 'synced'), 'connected');
    const toasts = () => page.$$eval('.toast', (all) => all.map((el) => el.textContent));
    await page.waitForSelector('.toast', { timeout: 3000 }).catch(() => {});
    t.eq((await toasts()).length, 1, 'one warning');
    t.ok(!(await toasts())[0].includes('चला जाएगा'), 'which does not say that the work goes when the page closes');
    t.eq((await rail(page))[1], 'सहेजा गया', 'the rail says that the work is saved');
    t.eq(await said(page), '', 'nothing has stopped, so nothing is said to have come back');
    await listen(page);
    await page.evaluate(() => window.__fake.endListener({ code: 'revoked' }));
    t.eq([(await rail(page))[0], (await rail(page))[1], await control(page)], ['error', 'सहेजा नहीं जा रहा', '#prefs'], 'without the account nothing is kept any more');
    t.ok((await toasts()).some((x) => x.includes('चला जाएगा')), 'and now the learner is warned of that');
    const retry = () => page.evaluate(() => import('./js/sync.js').then((m) => m.retry()));
    await retry();
    t.ok(await reads(page, 'synced'), 'the account is back');
    await page.evaluate(() => window.__fake.endListener({ code: 'revoked' }));
    t.eq(await heard(page), ['सहेजा नहीं जा रहा', 'Sync फिर चल रहा है', 'सहेजा नहीं जा रहा'], 'every stop and every return is said');
  },
}, {
  // A new try that fails is not a return. (Here with a stand-in for sync.js, whose states can be set.)
  name: 'sync-said',
  async run(page, t) {
    await page.route('**/js/sync.js', (route) => route.fulfill({ contentType: 'text/javascript; charset=utf-8', body: `
      window.__sync = 'synced';
      export const status = () => window.__sync, problem = () => (window.__sync === 'error' ? { kind: 'unreachable', retry: true } : null), retry = () => true, initSync = async () => {};` }));
    await t.go('#today');
    await listen(page);
    for (const s of ['synced', 'saving', 'synced', 'error', 'saving', 'error', 'saving', 'synced', 'saving', 'error', 'local']) {
      await page.evaluate((now) => { window.__sync = now; return import('./js/core.js').then(({ bus }) => bus.emit('sync')); }, s);
    }
    t.eq(await heard(page), ['Sync रुका है', 'Sync फिर चल रहा है', 'Sync रुका है', 'सिर्फ़ इस browser में सहेजा जा रहा है'], 'a stop and a return are said once, a try is not');
  },
}, {
  // A diary month that the database would refuse, in Settings.
  name: 'sync-too-big',
  claude: CLAUDE,
  async run(page, t) {
    await serveFake(page);
    await t.go('#prefs');
    t.ok(await reads(page, 'synced'), 'everything is saved');
    /** Thirty long entries, of which only the first `n` are left. */
    const diary = (n) => page.evaluate((left) => import('./js/store.js').then((m) => m.change('journal-2026-12', (d, now) => {
      d.entries = Object.fromEntries(Array.from({ length: 30 }, (_, i) => ['e' + i, i < left ? { u: now, t: now, day: '2026-12-23', kind: 'diary', text: 'डायरी '.repeat(650) } : { u: now, del: 1 }]));
    })), n);
    await diary(30);
    t.ok(await reads(page, 'error'), 'the rail shows a problem');
    t.ok((await page.locator('#pf-sync-problem').textContent()).startsWith('डायरी का दिसंबर 2026 वाला हिस्सा इतना बड़ा हो गया है'), 'Settings names what is too big');
    t.ok(!(await page.locator('#pf-retry').isVisible()), 'and offers no try that cannot work');
    await t.shot('sync-too-big');
    await page.evaluate(() => window.__fake.endListener({ code: 'unavailable' }));
    t.ok((await page.locator('#pf-sync-problem').textContent()).startsWith('डायरी का दिसंबर 2026 वाला हिस्सा'), 'with the connection lost as well it still names the document');
    await page.locator('#pf-retry').click();
    await page.locator('#pf-retry').waitFor({ state: 'hidden', timeout: 3000 });
    t.eq(await page.evaluate(() => window.__fake.opened), 2, 'and the button, which is there now, connects again');
    await diary(5);
    t.eq(await page.locator('#pf-sync-problem').textContent(), '', 'the problem is gone as soon as it is smaller');
    t.ok(await reads(page, 'synced'), 'and then it is saved');
  },
}, {
  // Two pages of one browser, each with a connection of its own. The first one dies before it has sent its change.
  name: 'sync-two-tabs',
  claude: CLAUDE,
  async run(page, t) {
    await serveFake(page.context());
    await t.go('#m-p1m1-steps');
    const first = await page.context().newPage();
    await first.goto('/#m-p1m1-steps');
    for (const p of [page, first]) t.ok(await reads(p, 'synced'), 'both pages are connected');
    await first.locator('#main input[type="checkbox"]').first().check();
    t.ok(await reads(page, 'saving'), 'the other page does not say "saved" for a tick that only the browser has');
    await first.close(); // without "pagehide", as when a phone kills the page
    t.eq(await page.evaluate(() => window.__fake.writes.length), 0, 'nothing has been sent yet');
    await page.waitForFunction(() => window.__fake.writes.some((w) => w.doc === 'prog-p1m1'), null, { timeout: 9000 });
    t.ok(await reads(page, 'synced'), 'it is saved from the page that is left');
  },
}, {
  name: 'sync-none',
  async run(page, t) {
    await t.go('#today');
    await page.waitForTimeout(300); // sync.js is loaded after the first drawing
    t.eq(await rail(page), ['local', 'सिर्फ़ इस browser में सहेजा जा रहा है'], 'the rail without a host');
  },
}];
