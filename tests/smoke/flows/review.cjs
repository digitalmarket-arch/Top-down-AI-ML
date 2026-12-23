// Revision: a card session, its keys, the repeats that are due, and what the page says when there is nothing to show.
const fs = require('fs');
const path = require('path');

const DOC = 'aisadhana:v1:doc:';
const ON = { u: 1, on: { u: 1, v: 1 } };
const index = JSON.parse(fs.readFileSync(path.join(__dirname, '../../../site/data/index.json'), 'utf8'));
const M = index.modules.p1m1;

const today = (page) => page.evaluate(() => import('./js/core.js').then((c) => c.dayNum(c.dayKey())));
const dayNum = (key) => Date.parse(key + 'T00:00:00Z') / 86400000;
const text = (page, sel) => page.locator(sel).innerText();
const front = (page) => page.locator('.flash .front').innerText();
const count = (page) => text(page, '.queues > div:first-child .big');
/** A click with the pause of someone who reads: the page takes a click right after another one for a double click. */
const press = async (page, sel) => { await page.waitForTimeout(450); await page.locator(sel).click(); };
/** Two presses on the middle of a control, wherever the page has moved to in between. The browser calls the second one
 *  click number `nth`. */
async function pressTwice(page, sel, gap, nth) {
  await page.waitForTimeout(450);
  await page.locator(sel).scrollIntoViewIfNeeded();
  const b = await page.locator(sel).boundingBox();
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await page.waitForTimeout(gap);
  await page.mouse.down({ clickCount: nth });
  await page.mouse.up({ clickCount: nth });
}
/** The stored state of a card that was last seen `ago` days ago and is due on day `due`. */
const card = (day, ago, due) => ({ u: 1, s: 5, d: 5, last: dayNum(day) - ago, due: dayNum(due), ivl: 5, reps: 1, lapses: 0, first: dayNum(day) - ago });
/** The rebuild steps of a module, all ticked on one day: that starts the four rebuild repeats. */
const rebuilt = (day, id = 'p1m1') => Object.fromEntries(index.modules[id].steps.filter((s) => s[1] === 3).map((s) => [s[0], { u: 1, d: 1, t: 1, day }]));

module.exports = [
  {
    name: 'review',
    state: { [DOC + 'srs-p1m1']: ON },
    async run(page, t) {
      await t.go('#review');
      await page.locator('#rv-show').waitFor();
      t.eq(await count(page), '6', 'the daily limit of new cards is waiting');
      t.eq(await page.locator('.flash .back, .rate').count(), 0, 'the answer is not on the page before it is asked for');
      const first = await front(page);
      await t.shot('review-front');

      for (let i = 0; i < 6; i++) {
        await press(page, '#rv-show');
        t.eq(await page.locator('.rate button[data-g]').evaluateAll((all) => all.map((b) => b.dataset.g)), ['1', '2', '3', '4'], `card ${i + 1}: four ratings`);
        for (const said of await page.locator('.rate button[data-g] small').allInnerTexts()) t.ok(/^\d+(\.\d)? (दिन|महीना|महीने|साल)$/.test(said), `card ${i + 1}: a rating names its interval (${said})`);
        if (!i) await t.shot('review-answer');
        await press(page, `.rate button[data-g="${i ? 3 : 1}"]`);
        t.eq(await count(page), String(5 - i), `card ${i + 1}: one card less is waiting`);
      }

      t.eq(await front(page), first, 'the card rated 1 comes back at the end');
      t.eq(await page.locator('.rate').count(), 0, 'it is not rated a second time');
      t.eq(await page.locator('.flash button').allInnerTexts(), ['देख लिया'], 'its only button says that it was seen');
      await t.shot('review-again');
      await press(page, '#rv-seen');
      const end = await text(page, '#rv-end');
      t.ok(end.includes('6 cards'), `the summary counts the cards: ${end}`);
      t.ok(/1 पर "फिर से"/.test(end), `the summary counts the "फिर से": ${end}`);
      t.ok(end.includes('कल'), `the summary says when the next cards come: ${end}`);
      t.eq(await page.locator('#rv-end a[href="#today"]').count(), 1, 'the summary leads back to Today');
      await t.shot('review-end');

      const now = await today(page);
      const saved = Object.values((await t.store('srs-p1m1')).cards);
      t.eq(saved.length, 6, 'six cards are stored');
      t.ok(saved.every((c) => c.due > now), 'each is due on a later day');
      const act = Object.values((await t.store('act-' + (await page.evaluate(() => import('./js/core.js').then((c) => c.dayKey().slice(0, 4)))))).days);
      t.eq(act.map((a) => a.cards), [6], 'the repeated card is not counted twice');

      await page.reload();
      await page.locator('.flash').getByText('आज के लिए कुछ बाक़ी नहीं है।').waitFor();
      t.ok((await text(page, '.flash')).includes('कल'), 'with nothing due the page names the next day');
      await t.shot('review-nothing-due');
    },
  },
  {
    name: 'review-keys',
    state: { [DOC + 'srs-p1m1']: ON },
    async run(page, t) {
      await t.go('#review');
      await page.locator('#rv-show').waitFor();
      await page.keyboard.press('3');
      t.eq(await count(page), '6', 'a rating key does nothing before the answer is shown');
      await page.keyboard.press('Space');
      t.eq(await page.locator('.flash .back').count(), 1, 'Space shows the answer');
      t.eq(await page.evaluate(() => window.scrollY), 0, 'Space does not scroll the page as well');
      await page.keyboard.press('Control+3');
      t.eq(await count(page), '6', 'a browser shortcut is not a rating');
      const want = await page.evaluate(() => import('./js/srs.js').then((m) => m.preview(null)));
      await page.keyboard.press('3');
      t.eq(await count(page), '5', '3 rates the card');
      t.eq(Object.values((await t.store('srs-p1m1')).cards).map((c) => c.ivl), [want[3].ivl], 'with the rating of that key');
      t.eq(new Set([1, 2, 3, 4].map((g) => want[g].ivl)).size, 4, 'which no other key would give');
      await page.keyboard.press('Enter');
      t.eq(await page.locator('.flash .back').count(), 1, 'Enter shows the answer');
      await page.keyboard.press('Tab');
      t.eq(await page.evaluate(() => document.activeElement.dataset.g), '1', 'the ratings are one Tab away from the answer');
      await page.keyboard.press('Enter');
      t.eq(await count(page), '4', 'Enter on a rating rates once');
      t.eq(await page.locator('.flash .back').count(), 0, 'and does not open the next card as well');
      t.eq(Object.values((await t.store('srs-p1m1')).cards).map((c) => c.ivl), [want[3].ivl, want[1].ivl], 'two cards are stored, each with its own rating');

      // Space also leads through the second look.
      await page.keyboard.press('Space');
      await page.keyboard.press('1');
      for (let i = 0; i < 3; i++) { await page.keyboard.press('Space'); await page.keyboard.press('4'); }
      t.eq(await page.locator('#rv-seen').count(), 1, 'the cards rated 1 are shown once more');
      await page.keyboard.press('Space');
      await page.keyboard.press('Space');
      t.eq(await page.locator('#rv-end').count(), 1, 'Space goes on to the summary');
    },
  },
  {
    name: 'review-leave',
    state: { [DOC + 'srs-p1m1']: ON },
    async run(page, t) {
      await t.go('#review');
      for (let i = 0; i < 2; i++) { await press(page, '#rv-show'); await press(page, '.rate button[data-g="3"]'); }
      // Leaving in the middle loses nothing, and the keys do nothing on another page.
      await t.go('#today');
      await page.keyboard.press('Space');
      await page.keyboard.press('3');
      t.eq(Object.keys((await t.store('srs-p1m1')).cards).length, 2, 'the keys stop when the page is left');
      await t.go('#review');
      await page.locator('#rv-show').waitFor();
      t.eq(await count(page), '4', 'the session goes on where it stopped');
    },
  },
  {
    // One started module: the link must lead to a module that the learner has seen, whichever modules are written.
    name: 'review-none',
    state: { [DOC + 'prog-p1m1']: { u: 1, steps: { [M.steps[0][0]]: { u: 1, d: 1, t: 1, day: '2026-12-01' } } } },
    viewport: { width: 390, height: 844 },
    async run(page, t) {
      await t.go('#review');
      const link = page.locator('.flash a[href="#m-p1m1-cards"]');
      await link.waitFor();
      t.eq(await count(page), '0', 'no card is waiting');
      t.ok((await text(page, '.flash')).includes('इन cards को Revision में जोड़िए'), 'the page names the button to press');
      await t.shot('review-none');

      // Cards that arrive while the page is open (from another tab, or from the account) start a session.
      const other = await page.context().newPage();
      await other.goto('/#m-p1m1-cards');
      await other.getByRole('button', { name: 'इन cards को Revision में जोड़िए' }).click();
      await page.locator('#rv-show').waitFor();
      t.eq(await count(page), '6', 'cards switched on elsewhere appear without a reload');
      await other.close();
    },
  },
  {
    name: 'review-due',
    state: {
      [DOC + 'prog-p1m1']: { u: 1, steps: rebuilt('2026-12-19'), quiz: { 1: { u: 1, score: 7, total: 10, day: '2026-12-20', wrong: [] } } },
      // Repeats at the edge of the list: a quiz in exactly 7 days, a rebuild in 8.
      [DOC + 'prog-p0m2']: { u: 1, quiz: { 1: { u: 1, score: 7, total: 10, day: '2026-12-23', wrong: [] } } },
      [DOC + 'prog-p0m1']: { u: 1, steps: rebuilt('2026-11-20', 'p0m1'), rebuild: { 1: { u: 1, ok: 1, note: '', day: '2026-11-22' }, 2: { u: 1, ok: 1, note: '', day: '2026-12-01' } } },
      [DOC + 'srs-p1m1']: { ...ON, cards: Object.fromEntries(M.cardIds.map((id, i) => [id, card('2026-12-23', 5, i ? '2026-12-26' : '2026-12-22')])) },
      [DOC + 'own-cards-2026-12']: { u: 1, cards: { a: { u: 1, front: 'Batch size क्या है?', back: 'एक बार में कितने नमूने।\nबड़ा हो तो memory ज़्यादा।', mod: '', del: 0 } } },
    },
    async run(page, t) {
      await page.clock.setFixedTime(new Date(2026, 11, 23, 10, 0));
      await t.go('#review');
      await page.locator('#rv-show').waitFor();
      t.eq(await page.locator('.queues .big').allInnerTexts(), ['2', '1', '0'], 'cards, rebuilds and quizzes due today');
      const rows = await page.locator('.duelist li').allInnerTexts();
      t.eq(await page.locator('.queues p').allInnerTexts(), ['1 दोहराने का, 1 नया', 'बाक़ी है', 'आज कोई नहीं'], 'one rebuild is waiting');
      t.eq(await page.getByText('एक दिन में एक').count(), 0, 'with one there is nothing to choose from');
      t.eq(rows.length, 3, 'what comes in the next 7 days is listed, a rebuild in 8 days is not');
      t.ok(rows[2] && rows[2].includes('7 दिन बाद'), `the last one is a week away: ${rows[2]}`);
      t.ok(rows[0] && rows[0].includes('2 दिन से बाक़ी'), `an overdue rebuild says since when: ${rows[0]}`);
      t.ok(rows[1] && rows[1].includes('4 दिन बाद'), `a quiz of the coming week says when: ${rows[1]}`);
      t.eq(await page.locator('.duelist a').evaluateAll((all) => all.map((a) => a.getAttribute('href'))), ['#m-p1m1-rebuild', '#m-p1m1-quiz', '#m-p0m2-quiz'], 'each leads to its tab');
      t.ok((await front(page)) !== 'Batch size क्या है?', 'a card to repeat comes before a new one');
      await t.shot('review-due');

      // The first card is rated in another tab: this page must not ask for it a second time.
      await page.evaluate(() => import('./js/course.js').then((c) => c.rateCard({ mid: 'p1m1', kid: 'k1', st: c.cardState('p1m1', 'k1') }, 3)));
      t.eq(await front(page), 'Batch size क्या है?', 'a card that is no longer due is passed over');
      await press(page, '#rv-show');
      const promised = await text(page, '.rate button[data-g="3"] small');
      await press(page, '.rate button[data-g="3"]');
      const { ivl } = (await t.store('own-cards-2026-12')).cards.a;
      t.eq(await page.evaluate((n) => import('./js/core.js').then((c) => c.fmtIvl(n)), ivl), promised, 'the interval on the pressed button is the one that is stored');
      const end = await text(page, '#rv-end');
      t.ok(end.includes('1 card '), `one card: ${end}`);
      t.ok(!end.includes('1 पर'), `no "फिर से": ${end}`);
      t.ok(end.includes('24 दिसंबर 2026') === false && end.includes('26 दिसंबर 2026'), `the next card day is the nearest due day: ${end}`);
      t.ok((await t.store('own-cards-2026-12')).cards.a.due > dayNum('2026-12-23'), 'the own card is scheduled');

      await page.reload();
      await page.locator('.flash').getByText('आज कोई card बाक़ी नहीं है।').waitFor(); // first the page says that cards are opening
      t.ok(!(await text(page, '.flash')).includes('आज के लिए कुछ बाक़ी नहीं है'), 'a rebuild is due, so the page does not say that nothing is left');
    },
  },
  {
    // Several repeats are waiting. Today asks for one rebuild and one quiz a day, and Revision must not ask for more.
    name: 'review-due-many',
    viewport: { width: 390, height: 844 },
    state: {
      [DOC + 'prog-p0m1']: { u: 1, steps: rebuilt('2026-12-15', 'p0m1'), quiz: { 1: { u: 1, score: 7, total: 10, day: '2026-12-16', wrong: [] } } },
      [DOC + 'prog-p0m2']: { u: 1, steps: rebuilt('2026-12-10', 'p0m2') },
      [DOC + 'prog-p0m3']: { u: 1, steps: rebuilt('2026-12-18', 'p0m3') },
    },
    async run(page, t) {
      await page.clock.setFixedTime(new Date(2026, 11, 23, 10, 0));
      await t.go('#review');
      t.eq(await page.locator('.queues .big').allInnerTexts(), ['0', '3', '1'], 'three rebuilds and a quiz');
      t.eq(await page.locator('.queues p').allInnerTexts(), ['अभी कोई जुड़ा नहीं', 'बाक़ी हैं; एक दिन में एक काफ़ी है', 'बाक़ी है'], 'they are waiting, and one a day is enough');
      t.eq(await page.locator('.duelist a').evaluateAll((all) => all.map((a) => a.getAttribute('href'))), ['#m-p0m2-rebuild', '#m-p0m1-rebuild', '#m-p0m3-rebuild', '#m-p0m1-quiz'], 'the longest waiting one is the first of the list');
      t.ok((await page.locator('.sec', { has: page.locator('.duelist') }).innerText()).includes('जो सबसे ज़्यादा दिन से बाक़ी है, वह सबसे ऊपर है'), 'which says so');
      await t.shot('review-due-many');
    },
  },
  {
    name: 'review-short-day',
    state: {
      [DOC + 'meta']: { u: 1, settings: { newCards: { u: 1, v: 12 } } },
      [DOC + 'srs-p1m1']: ON,
      'aisadhana:v1:ui': { 'minday:2026-12-23': 1 },
    },
    async run(page, t) {
      await page.clock.setFixedTime(new Date(2026, 11, 23, 10, 0));
      await t.go('#review');
      await page.locator('#rv-show').waitFor();
      for (let i = 0; i < 10; i++) {
        await page.keyboard.press('Space');
        await page.keyboard.press('4');
      }
      const end = await text(page, '#rv-end');
      t.ok(end.startsWith('अभी के cards पूरे हुए') && end.includes('आज के काम पर लौटिए'), `the summary says that these cards are done: ${end}`);
      t.ok(end.includes('10 cards'), `a short day stops after ten cards: ${end}`);
      t.eq(await count(page), '2', 'the head still counts the rest');
      await page.locator('#rv-more').click();
      await page.locator('#rv-show').waitFor();
      t.ok(/1\s*\/\s*2/.test(await text(page, '.flash .prog')), 'the rest can be done as well');
    },
  },
  {
    // Twelve cards to repeat on a short day: two stay for today, so the summary must not send the learner weeks ahead.
    name: 'review-short-day-left',
    state: {
      [DOC + 'srs-p1m1']: { ...ON, cards: Object.fromEntries(M.cardIds.slice(0, 12).map((id) => [id, card('2026-12-23', 6, '2026-12-22')])) },
      'aisadhana:v1:ui': { 'minday:2026-12-23': 1 },
    },
    viewport: { width: 390, height: 844 },
    async run(page, t) {
      await page.clock.setFixedTime(new Date(2026, 11, 23, 10, 0));
      await t.go('#review');
      await page.locator('#rv-show').waitFor();
      for (let i = 0; i < 10; i++) { await page.keyboard.press('Space'); await page.keyboard.press('3'); }
      const end = await text(page, '#rv-end');
      t.eq(await count(page), '2', 'two cards are left');
      t.ok(end.includes('2 cards अभी बाक़ी हैं। आज न हो पाएँ तो कल यहीं मिलेंगे।'), `the summary says that cards are left: ${end}`);
      t.ok(!/अगले cards|2027/.test(end), `and names no later day: ${end}`);
      await t.shot('review-short-day-left');

      await press(page, '#rv-more');
      await page.locator('#rv-show').waitFor();
      for (let i = 0; i < 2; i++) { await page.keyboard.press('Space'); await page.keyboard.press('3'); }
      t.ok((await text(page, '#rv-end')).includes('अगले cards'), 'once all are done it names the next card day');
    },
  },
  ...[{ width: 1280, height: 800 }, { width: 390, height: 844 }].map((viewport) => ({
    // The next control appears where the pressed one was. The second click of a double click must not press it.
    name: `review-double-click-${viewport.width}`,
    state: { [DOC + 'srs-p1m1']: ON },
    viewport,
    async run(page, t) {
      // A slow double click is known by its number only, two taps that a phone counts one by one by their time only.
      const twice = [['double click', (sel) => pressTwice(page, sel, 430, 2)], ['double tap', (sel) => pressTwice(page, sel, 120, 1)]];
      await t.go('#review');
      await page.locator('#rv-show').waitFor();
      for (let i = 0; i < 6; i++) {
        const [how, act] = twice[i % 2];
        const asked = await front(page);
        await act('#rv-show');
        t.eq(await count(page), String(6 - i), `card ${i + 1}: a ${how} on the show button rates nothing`);
        t.eq(await front(page), asked, `card ${i + 1}: the same card is still there`);
        t.eq(await page.locator('.flash .back').count(), 1, `card ${i + 1}: with its answer`);
        await act('.rate button[data-g="1"]');
        t.eq(await count(page), String(5 - i), `card ${i + 1}: a ${how} on a rating rates this card only`);
        if (i < 5) t.eq(await page.locator('.flash .back').count(), 0, `card ${i + 2}: is not opened by it`);
      }
      for (let i = 1; i <= 6; i++) {
        t.ok(new RegExp(`${i}\\s*/\\s*6`).test(await text(page, '.flash .prog')), `second look ${i}: no card is skipped`);
        await twice[i % 2][1]('#rv-seen');
      }
      t.eq(await page.locator('#rv-end').count(), 1, 'the summary stays: the last double click does not press its link');
      t.ok(/#review$/.test(page.url()), 'the page is still Revision');
    },
  })),
  {
    // The page stays open overnight, as it does on a phone.
    name: 'review-new-day',
    state: { [DOC + 'srs-p1m1']: ON },
    async run(page, t) {
      const back = () => page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); });
      await page.clock.setFixedTime(new Date(2026, 11, 23, 22, 0));
      await t.go('#review');
      await page.locator('#rv-show').waitFor();
      for (let i = 0; i < 6; i++) { await page.keyboard.press('Space'); await page.keyboard.press('3'); }
      await back();
      t.eq(await page.locator('#rv-end').count(), 1, 'the summary stays while it is the same day');

      // From the summary.
      await page.clock.setFixedTime(new Date(2026, 11, 24, 8, 0));
      await back();
      await page.locator('#rv-show').waitFor();
      t.eq(await count(page), '6', 'on the next morning the new cards are there');
      t.ok(/1\s*\/\s*6/.test(await text(page, '.flash .prog')), 'and a new session has begun');

      // In the middle of a session: the open card stays, only what depends on the day changes.
      const asked = await front(page);
      await page.keyboard.press('Space');
      await page.clock.setFixedTime(new Date(2026, 11, 25, 8, 0));
      await back();
      t.eq(await front(page), asked, 'an open card stays when the day changes');
      t.eq(await page.locator('.flash .back').count(), 1, 'with its answer');
      t.eq(await page.evaluate(() => document.activeElement.className), 'back', 'and the focus stays with it');
      await page.keyboard.press('3');
      t.ok(/2\s*\/\s*6/.test(await text(page, '.flash .prog')), 'the session goes on');

      // From "nothing due", and without an event: a screen that only went dark sends none.
      for (let i = 0; i < 5; i++) { await page.keyboard.press('Space'); await page.keyboard.press('3'); }
      await page.reload();
      await page.locator('.flash').getByText('आज के लिए कुछ बाक़ी नहीं है।').waitFor();
      await page.clock.setFixedTime(new Date(2027, 0, 20, 8, 0));
      await page.clock.runFor(61000);
      await page.locator('#rv-show').waitFor();
      t.eq(await count(page), '12', 'the page notices the new day by itself');
    },
  },
  {
    name: 'review-load-failed',
    state: { [DOC + 'srs-p1m1']: ON },
    allow: [/data\/modules\/p1m1\.json/],
    async run(page, t) {
      await page.route('**/data/modules/p1m1.json', (route) => route.abort());
      await t.go('#review');
      await page.locator('#rv-retry').waitFor();
      const said = await text(page, '#main');
      t.ok(said.includes(M.title), `the page says which cards are missing: ${said}`);
      t.ok(!said.includes('आज के लिए कुछ बाक़ी नहीं है'), 'and does not say that nothing is due');
      await t.shot('review-load-failed');
      await page.locator('#rv-retry').click();
      await page.waitForFunction(() => document.activeElement.id === 'rv-retry').catch(() => {});
      t.eq(await page.evaluate(() => document.activeElement.id), 'rv-retry', 'after a retry that failed the button still has the focus');
      await page.unroute('**/data/modules/p1m1.json');
      await page.locator('#rv-retry').click();
      await page.locator('#rv-show').waitFor();
      t.eq(await page.locator('#rv-retry').count(), 0, 'the message is gone after a retry that worked');
    },
  },
  ...[{ width: 390, height: 664 }, { width: 360, height: 640 }].map((viewport) => ({
    // The height a phone browser leaves with its own bars on the screen: the first card can be answered at once.
    name: `review-first-screen-${viewport.width}`,
    state: { [DOC + 'srs-p1m1']: ON, [DOC + 'srs-p1m2']: ON },
    viewport,
    async run(page, t) {
      const fits = () => page.evaluate(() => {
        const b = document.querySelector('#rv-show, .rate').getBoundingClientRect();
        return { room: Math.round(document.querySelector('.tabs-bottom').getBoundingClientRect().top - b.bottom), top: b.top > 0, scroll: scrollY };
      });
      await t.go('#review');
      await page.locator('#rv-show').waitFor();
      const f = await fits();
      t.ok(f.room >= 0 && f.scroll === 0, `the button is above the bar without scrolling (${f.room}px to spare)`);
      t.ok(await page.evaluate(() => document.querySelector('.flash .front').getBoundingClientRect().bottom <= document.querySelector('.flash .act').getBoundingClientRect().top), 'and the whole question is above the button');
      await t.shot(`review-first-screen-${viewport.width}`);
      for (let i = 0; i < 6; i++) {
        await page.keyboard.press('Space');
        const r = await fits();
        t.ok(r.room >= 0 && r.top, `card ${i + 1}: so are the ratings (${r.room}px)`);
        await page.keyboard.press('3');
      }
    },
  })),
  {
    name: 'review-own-link',
    state: { [DOC + 'own-cards-2026-12']: { u: 1, cards: { a: { u: 1, front: 'https://example.com/' + 'lambaa'.repeat(30), back: 'https://example.com/' + 'jawaab'.repeat(30), mod: '', del: 0 } } } },
    viewport: { width: 320, height: 640 },
    async run(page, t) {
      const over = () => page.evaluate(() => [document.documentElement, document.querySelector('.flash .card')].map((x) => x.scrollWidth - x.clientWidth));
      await t.go('#review');
      await page.locator('#rv-show').waitFor();
      t.eq(await over(), [0, 0], 'a pasted link on the front stays inside the card (R1)');
      await page.keyboard.press('Space');
      t.eq(await over(), [0, 0], 'and so does one on the back');
      await t.shot('review-own-link');
    },
  },
  {
    // What a screen reader and a keyboard get while data changes elsewhere (R4, R5, R7, R8).
    name: 'review-elsewhere',
    state: {
      [DOC + 'srs-p1m1']: { ...ON, cards: Object.fromEntries(M.cardIds.map((id, i) => [id, card('2026-12-23', 6, i ? '2027-01-20' : '2026-12-22')])) },
      [DOC + 'own-cards-2026-12']: { u: 1, cards: Object.fromEntries(['a', 'b', 'c', 'd'].map((id) => [id, { u: 1, front: `सवाल ${id}`, back: `जवाब ${id}`, mod: '', del: 0 }])) },
      [DOC + 'meta']: { u: 1, settings: { newCards: { u: 1, v: 3 } } },
    },
    async run(page, t) {
      const course = (fn, arg) => page.evaluate(`import('./js/course.js').then((c) => (${fn})(c, ${JSON.stringify(arg)}))`);
      const intervals = () => page.locator('.rate button small').allInnerTexts();
      const active = () => page.evaluate(() => document.activeElement.dataset.g || document.activeElement.id || document.activeElement.className);
      await page.clock.setFixedTime(new Date(2026, 11, 23, 10, 0));
      await t.go('#review');
      await page.locator('#rv-show').waitFor();

      // R5: the button names the question.
      const said = () => page.evaluate(() => document.getElementById(document.querySelector('#rv-show').getAttribute('aria-describedby')).innerText);
      t.eq(await said(), await front(page), 'the button is described by the question');

      // R8: a newer state of the card arrives while its answer is open.
      await page.keyboard.press('Space');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      const old = await intervals();
      await page.evaluate(() => import('./js/store.js').then((s) => { s.change('srs-p1m1', (d) => { d.cards.k1 = { ...d.cards.k1, s: 60, last: d.cards.k1.last - 50 }; }); }));
      const now = await intervals();
      t.ok(String(now) !== String(old), `the intervals follow the newer state: ${old} to ${now}`);
      t.eq(await page.locator('.flash .back').count(), 1, 'the answer is still open');
      t.eq(await active(), '2', 'and the focus is on the same rating');
      await page.keyboard.press('3');
      const { ivl } = (await t.store('srs-p1m1')).cards.k1;
      t.eq(await page.evaluate((n) => import('./js/core.js').then((c) => c.fmtIvl(n)), ivl), now[2], 'the rating gives the interval that was shown');
      t.eq(await said(), await front(page), 'the next question is named too');

      // R7: cards that go away before their second look.
      for (let i = 0; i < 3; i++) { await page.keyboard.press('Space'); await page.keyboard.press('1'); }
      t.eq(await front(page), 'सवाल a', 'the second look starts');
      await course('(c, id) => c.deleteOwnCard(id)', 'b');
      await page.keyboard.press('Space');
      t.eq(await front(page), 'सवाल c', 'a card deleted in another tab is not shown again');
      await course('(c, id) => c.deleteOwnCard(id)', 'c');
      t.eq(await page.locator('#rv-end').count(), 1, 'nor does one stay that is deleted while it is shown');

      // R4: the summary is drawn again only when a number on it changes.
      await page.evaluate(() => { document.querySelector('#rv-back').focus(); document.querySelector('#rv-end').dataset.old = '1'; });
      await course('(c) => c.setStep("p0m1", "s1", true)');
      t.eq([await active(), await page.locator('#rv-end').getAttribute('data-old')], ['rv-back', '1'], 'a change that is not about it leaves the summary alone');
      t.eq(await page.locator('#rv-more').count(), 1, 'one new card is left');
      await course('(c) => c.setSettings({ newCards: 0 })');
      t.eq(await page.locator('#rv-more').count(), 0, 'a number that changes is drawn');
      t.eq([await active(), await page.locator('#rv-end').getAttribute('data-old')], ['rv-back', null], 'and the focus is on the same link of the new summary');
    },
  },
];
