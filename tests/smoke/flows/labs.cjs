// Every lab that the index marks as ready, on the real site: it draws, answers to the keyboard, fits on a small phone,
// stands still until it is asked to move, and stops when its page is left. Then what single labs say, and how a lab loads.
const fs = require('fs');
const path = require('path');

const READY = JSON.parse(fs.readFileSync(path.join(__dirname, '../../../site/data/index.json'), 'utf8')).labs.filter((l) => l.ready).map((l) => l.id);
const TRAIN = { 'lab-first-model': '#lfm-train', 'lab-nn-playground': '#lnn-train' };

const readouts = (page) => page.locator('.lab .lab-readout b').allTextContents();
const frames = (page) => page.evaluate(() => window.__frames);
const lab = (page) => page.locator('.lab');
/** Set a slider the way a drag does. */
const slide = (page, sel, value) => page.locator(sel).evaluate((el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, value);
/** What the visible status lines of the lab say. */
const status = async (page) => (await page.locator('.lab [role="status"]:not(.sr)').allTextContents()).join(' ');
/** Tab until an element that matches has the focus. */
async function tabTo(page, sel) {
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press('Tab');
    if (await page.evaluate((s) => document.activeElement.matches(s), sel)) return true;
  }
  return false;
}

const every = {
  name: 'labs',
  viewport: { width: 320, height: 640 },
  init: 'window.__frames = 0; { const real = window.requestAnimationFrame; window.requestAnimationFrame = (fn) => { window.__frames++; return real.call(window, fn); }; }',
  async run(page, t) {
    t.ok(READY.length >= 6, 'the six labs of the first release are ready');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const id of READY) {
      await t.go('#' + id);
      await page.locator('.lab h3').first().waitFor();
      t.ok(await page.locator('.lab canvas, .lab table').count() > 0, `${id}: a canvas or a table`);
      t.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 320, `${id}: no sideways scroll at 320 px`);

      // With reduced motion nothing moves before it is asked to.
      await page.evaluate(() => document.fonts.ready.then(() => null));
      await page.waitForTimeout(200);
      const still = [await frames(page), await lab(page).innerText()];
      await page.waitForTimeout(400);
      t.eq([await frames(page), await lab(page).innerText()], still, `${id}: stands still when it opens`);

      // The keyboard alone changes a number.
      const slider = '.lab input[type="range"]:not([disabled])';
      const first = (await page.locator(slider).count()) ? slider : '.lab .seg button[aria-pressed="false"]';
      const before = await readouts(page);
      t.ok(await tabTo(page, first), `${id}: Tab reaches its first control`);
      if (first === slider) {
        const ring = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return [s.outlineStyle, parseFloat(s.outlineWidth) >= 2]; });
        t.eq(ring, ['solid', true], `${id}: the focused slider has a ring`);
        await page.keyboard.press('ArrowRight');
        if (String(await readouts(page)) === String(before)) await page.keyboard.press('ArrowLeft'); // it stood at its end
      } else await page.keyboard.press('Enter');
      t.ok(String(await readouts(page)) !== String(before), `${id}: a readout follows, still ${before}`);

      // Leaving stops it, in the middle of a training too.
      if (TRAIN[id]) {
        const n = await frames(page);
        await page.click(TRAIN[id]);
        await page.waitForFunction((x) => window.__frames > x + 3, n);
      }
      await t.go('#labs');
      t.eq(await lab(page).count(), 0, `${id}: is gone when its page is left`);
      await page.waitForTimeout(100);
      const left = await frames(page);
      await page.waitForTimeout(250);
      t.eq(await frames(page), left, `${id}: and no longer running`);
    }

    // The start page.
    await page.setViewportSize({ width: 1280, height: 800 });
    await t.go('#home');
    await page.locator('.hero-lab canvas').waitFor();
    const loss = async () => (await readouts(page))[0];
    const raw = await loss();
    await page.click('.hero-lab #lfm-train');
    await page.waitForFunction((x) => document.querySelector('.hero-lab .lab-readout b').textContent !== x, raw);
    t.ok(Number(await loss()) < Number(raw), 'the training on the start page brings the loss down');
  },
};

const words = {
  name: 'labs-words',
  async run(page, t) {
    const status = page.locator('.lab [role="status"]');

    // lab-first-model: what the page itself does to the names, and the new ones for a screen reader.
    await t.go('#lab-first-model');
    await page.locator('#lfm-names').waitFor();
    t.ok((await lab(page).innerText()).includes('10 अक्षरों पर नाम “…” लगाकर काट दिया जाता है, और 3 से कम अक्षर वाले नाम छोड़ दिए जाते हैं।'), 'it says what “…” means and which names are left out');
    const said = lab(page).locator('.sr[role="status"]');
    t.eq(await said.textContent(), '', 'no names are read out when the page opens');
    await page.click('#lfm-names');
    const shown = await page.locator('.lab-names li').evaluateAll((els) => els.map((li) => li.firstChild.textContent));
    t.eq(await said.textContent(), `नए नाम: ${shown.join(', ')}`, 'the new names are read out');
    await page.click('#lfm-train');
    await page.waitForTimeout(1200);
    t.eq(await said.textContent(), '', 'and nothing during training');
    await page.click('#lfm-train');

    // lab-tokenizer: the numbers from 256, and the legend of the number boxes only where there are such boxes.
    await t.go('#lab-tokenizer');
    await page.locator('#ltk-text').waitFor();
    const text = () => lab(page).innerText();
    const FROM = 'Bytes के number 0 से 255 तक हैं, इसलिए नए tokens के number 256 से शुरू होते हैं।';
    const CUT = 'Number वाले डिब्बों में किसी अधूरे अक्षर के bytes हैं।';
    t.eq([(await text()).includes(FROM), (await text()).includes(CUT)], [true, true], 'क्षत्रिय: both are explained');
    await page.fill('#ltk-text', '2525 AI AI');
    t.ok(await page.locator('.lab-merges').isVisible(), 'digits and English have pairs too');
    t.eq([(await text()).includes(FROM), (await text()).includes(CUT)], [true, false], 'but no cut character');
    await page.fill('#ltk-text', 'AI');
    t.eq([(await text()).includes(FROM), (await text()).includes(CUT)], [false, false], 'a text without pairs has no new token');

    // lab-neuron: a mango exactly on the boundary.
    await t.go('#lab-neuron');
    await page.locator('#lnu-w1').waitFor();
    t.eq(await lab(page).getByRole('heading').count(), 1, 'the first line is a heading');
    for (const [sel, v] of [['#lnu-w1', 0.4], ['#lnu-w2', 0.3], ['#lnu-b', -4.5]]) await slide(page, sel, v);
    const sum = page.locator('.lab .lab-out');
    t.ok((await sum.textContent()).includes('= 0.00\ny = sigmoid(0.00) = 0.50\nजवाब: पका।'), `on the boundary the answer follows the rule: ${await sum.textContent()}`);
    t.eq(await status.textContent(), await lab(page).getByRole('heading').textContent(), 'the count is read out from a line of its own');
    await slide(page, '#lnu-w1', 0.5);
    await slide(page, '#lnu-b', -5);
    await slide(page, '#lnu-w2', 0.3); // 2.4 + 2.58 − 5 = −0.02
    t.ok((await sum.textContent()).includes('sigmoid(−0.02) = 0.495\nजवाब: कच्चा।'), `just below it a third decimal shows why: ${await sum.textContent()}`);
    t.eq((await readouts(page))[1], '0.495', 'also in the readout');

    // lab-nn-playground: the ids of its learning rates have a dot.
    await t.go('#lab-nn-playground');
    const slow = page.locator('[id="lnn-lr-0.01"]');
    await slow.click();
    t.eq(await slow.getAttribute('aria-pressed'), 'true', 'a learning rate is chosen');
  },
};

const loading = {
  name: 'labs-loading',
  allow: [/lab-neuron\.js/],
  async run(page, t) {
    let answer;
    const hold = () => new Promise((asked) => { answer = null; page.__hold = (route) => { answer = route; asked(); }; });
    await page.route('**/js/labs/lab-neuron.js', (route) => page.__hold(route));
    const line = lab(page).getByRole('status');
    const retry = lab(page).getByRole('button', { name: 'दोबारा कोशिश कीजिए' });
    const focused = () => page.evaluate(() => document.activeElement.textContent);

    let asked = hold();
    await t.go('#lab-neuron');
    await asked;
    t.eq(await line.textContent(), 'Lab खुल रही है…', 'the slot says at once that the lab is on its way');
    await answer.abort();
    await retry.waitFor();
    t.eq(await line.textContent(), 'यह lab खुल नहीं पाया।', 'and that it did not come');

    // Again, with the keyboard; it fails once more.
    asked = hold();
    await retry.focus();
    await page.keyboard.press('Enter');
    await asked;
    t.eq([await line.textContent(), await retry.count(), await focused()], ['Lab खुल रही है…', 0, 'Lab खुल रही है…'], 'a retry says the same, and the focus is on that line');
    await answer.abort();
    await retry.waitFor();
    t.eq([await line.textContent(), await focused()], ['यह lab खुल नहीं पाया।', 'दोबारा कोशिश कीजिए'], 'after a second failure the focus is on the new button');

    asked = hold();
    await page.keyboard.press('Enter');
    await asked;
    await answer.continue();
    await page.locator('#lnu-w1').waitFor();
    t.ok(!(await lab(page).innerText()).includes('Lab खुल रही है'), 'the line is gone when the lab is there');
    t.eq(await focused(), await lab(page).getByRole('heading').textContent(), 'and the focus is on its heading');
  },
};

const softmax = {
  name: 'labs-softmax',
  viewport: { width: 390, height: 800 },
  async run(page, t) {
    await t.go('#lab-softmax');
    await page.locator('#lsm-score').waitFor();
    const rows = (n) => page.locator('.lab-odds').nth(n).locator('tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.children].map((c) => c.textContent.trim())));
    const title = () => lab(page).locator('h3').first().textContent();

    // Choose a word and change its score, by keyboard alone: all bars answer, the total stays.
    const before = await rows(0);
    await page.focus('#lsm-word-6');
    await page.keyboard.press('Enter');
    t.eq(await page.locator('#lsm-word-6').getAttribute('aria-pressed'), 'true', 'Enter chooses a word');
    t.eq(await page.locator('#lsm-score').inputValue(), '-2', 'the slider shows its score');
    await page.focus('#lsm-score');
    await page.keyboard.press('End');
    t.ok((await title()).startsWith('सबसे आगे “पत्थर”: 9'), `the heading follows: ${await title()}`);
    t.ok((await rows(0)).every((r, i) => r[3] !== before[i][3]), 'every probability has changed');
    t.eq((await readouts(page))[1], '100%', 'the total has not');
    await page.waitForFunction(() => document.querySelector('.lab .sr[role="status"]').textContent.includes('“पत्थर” का score 8.0'));
    await slide(page, '#lsm-score', -2);

    // A hundred draws; they are gone when a setting changes.
    await page.click('#lsm-draw');
    const drawn = (await rows(1)).map((r) => Number(r[3]));
    t.eq(drawn.reduce((a, b) => a + b), 100, 'a hundred draws');
    t.ok(drawn[0] > 35 && drawn[0] < 75, `the favourite near its 55%: ${drawn}`);
    t.ok((await status(page)).includes(`“पानी” की गिनती ${drawn[0]} रही`), 'the sentence has the same count');
    await slide(page, '#lsm-k', 2);
    t.eq((await rows(1)).map((r) => r[3]), Array(7).fill('–'), 'the old counts do not stay beside new probabilities');
    t.eq((await rows(1)).filter((r) => r[2] === 'बाहर').length, 5, 'top-k 2 leaves two');
    await page.click('#lsm-draw');
    t.eq((await rows(1)).slice(2).map((r) => r[3]), Array(5).fill('–'), 'and only those are drawn');
    await slide(page, '#lsm-k', 7);
    await slide(page, '#lsm-t', 0.1);
    await page.click('#lsm-draw');
    t.ok(Number((await rows(1))[0][3]) >= 99, 'near temperature 0 nearly always the favourite');
  },
};

module.exports = [every, words, softmax, loading];
