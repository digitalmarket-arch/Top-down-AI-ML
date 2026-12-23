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

const lineFit = {
  name: 'labs-line-fit',
  async run(page, t) {
    const heading = () => page.locator('.lab h3').first().textContent();
    const steps = async () => Number((await readouts(page))[1]);
    const text = (sel) => page.locator(sel).textContent();
    const rate = (r) => page.locator(`[id="llf-rate-${r}"]`).click();
    const done = () => page.waitForFunction(() => document.querySelector('#llf-run').textContent !== 'रोकिए');
    await t.go('#lab-line-fit');
    await page.locator('#llf-step').waitFor();
    t.eq(await readouts(page), ['35.85', '0'], 'opens with a line that misses');
    const line = async () => [await text('label[for="llf-m"] output'), await text('label[for="llf-c"] output')];
    const off = (sel) => page.locator(sel).getAttribute('aria-disabled');
    const curves = () => page.locator('.lab canvas').nth(1).getAttribute('aria-label');
    t.eq([await text('#llf-back'), await off('#llf-back')], ['पहली रेखा पर लौटाइए', 'true'], 'there is nowhere to go back to yet');
    t.eq(await page.locator('.lab canvas').evaluateAll((all) => all.map((el) => el.style.touchAction)), ['auto', 'auto'], 'a finger on a picture scrolls the page');

    // By hand, a step, and by hand again: always the same two numbers.
    await page.click('#llf-step');
    t.eq(await readouts(page), ['6.09', '1'], 'one step');
    t.eq(await text('label[for="llf-m"] output'), '2.39', 'the slider says the slope itself, not the nearest tenth');
    t.ok((await text('.lab .lab-out')).includes('नया m = 2.389 − 0.03 × 4.56 =\u00a02.252'), `the next step is written out: ${await text('.lab .lab-out')}`);
    await page.focus('#llf-m');
    await page.keyboard.press('ArrowRight');
    t.eq([await text('label[for="llf-m"] output'), await text('label[for="llf-c"] output'), await steps()], ['2.50', '10.26', 0], 'the hand takes over from there; only what it moved has changed');
    await page.click('#llf-step');
    t.eq(await text('#llf-back'), 'शुरुआत पर लौटाइए', 'after a step, back means the start of this run');
    await page.click('#llf-back');
    t.eq([await line(), await steps()], [['2.50', '10.26'], 0], 'back to where the hand left it');
    t.eq([await text('#llf-back'), await off('#llf-back')], ['पहली रेखा पर लौटाइए', 'false'], 'and from there to the first line');
    await page.click('#llf-back');
    t.eq([await line(), await readouts(page), await off('#llf-back')], [['1.00', '10.00'], ['35.85', '0'], 'true'], 'the first line again');

    // The three learning rates from the first line, and the pause button.
    await page.click('#llf-run');
    await page.waitForFunction(() => Number(document.querySelectorAll('.lab .lab-readout b')[1].textContent) > 2);
    await page.click('#llf-run');
    const paused = await steps();
    await page.waitForTimeout(400);
    t.ok(paused < 100 && await steps() === paused, `it stops when asked, at ${paused}`);
    await rate(0.06);
    t.eq(await readouts(page), ['35.85', '0'], 'another learning rate starts from the same line');
    await page.click('#llf-run');
    await done();
    t.eq(await heading(), 'Loss बेक़ाबू हो गया', 'too large');
    const at = await readouts(page);
    await page.focus('#llf-step');
    await page.keyboard.press('Enter');
    t.eq(await readouts(page), at, 'and no further step is taken');
    await page.waitForTimeout(800);
    t.ok((await text('.lab .sr[role="status"]')).startsWith('Loss बेक़ाबू हो गया।'), 'the end of a run is read out');
    await rate(0.0003);
    await page.click('#llf-run');
    await done();
    t.eq([await heading(), await steps()], ['रेखा points से दूर है', 100], 'too small');

    // The earlier runs stay to compare, until a slider makes a new start.
    t.ok(/learning rate 0\.0003 पर 100 कदम बाद.*पिछली दौड़, learning rate 0\.03: .*पिछली दौड़, learning rate 0\.06: /.test(await curves()), `three runs in one picture: ${await curves()}`);
    await slide(page, '#llf-c', 12);
    t.ok(!(await curves()).includes('पिछली दौड़'), `a new start, no old run: ${await curves()}`);

    // A run that has blown up, and then only the other slider: the line is one that the sliders show, and steps work again.
    await rate(0.06);
    await page.click('#llf-run');
    await done();
    t.eq([await heading(), await off('#llf-step'), await off('#llf-run')], ['Loss बेक़ाबू हो गया', 'true', 'true'], 'blown up');
    await slide(page, '#llf-c', 8);
    const [m0, c0] = await line();
    t.ok(['−2.00', '8.00'].includes(m0) && c0 === '8.00', `both numbers within their sliders: ${m0}, ${c0}`);
    t.eq([await steps(), await off('#llf-step'), await off('#llf-run')], [0, 'false', 'false'], 'steps are possible again');
    t.ok((await lab(page).innerText()).includes('या “एक कदम” दबाइए') && !(await lab(page).innerText()).includes('training रोक दी गई'), 'and the words say so too');
    await rate(0.03);
    const high = Number((await readouts(page))[0].replace(/,/g, ''));
    await page.click('#llf-step');
    t.ok(await steps() === 1 && Number((await readouts(page))[0].replace(/,/g, '')) < high / 2, 'a step with a good learning rate mends it');

    // Leaving in the middle of a run stops it; with reduced motion a run is one change.
    await page.click('#llf-run');
    await t.go('#labs');
    t.eq(await lab(page).count(), 0, 'left while running');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await t.go('#lab-line-fit');
    await page.click('#llf-run');
    t.eq(await readouts(page), ['3.16', '100'], 'all steps at once');
    await page.setViewportSize({ width: 320, height: 640 });
    await rate(0.06);
    await page.click('#llf-run');
    t.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 320, 'long numbers fit on a small phone');
  },
};

const threshold = {
  name: 'labs-threshold',
  async run(page, t) {
    const heading = () => page.locator('.lab h3').first().textContent();
    const at = () => page.inputValue('#lth-t');
    const cells = () => page.locator('.lab-cm td b').allTextContents();
    await t.go('#lab-threshold');
    await page.locator('#lth-t').waitFor();
    t.eq([await heading(), await cells(), await readouts(page)], ['नफ़ा ₹9,750: 15 calls, 6 customer', ['6', '9', '3', '42'], ['40%', '67%', '80%']], 'opens at 0.50');
    const sum = () => page.locator('.lab .lab-out').textContent();
    t.eq(await sum(), 'नफ़ा = customer × कमाई − calls × ख़र्च\n6 × ₹2,000 − 15 × ₹150 =\u00a0₹9,750', 'the profit is written out');

    // The ends.
    await page.focus('#lth-t');
    await page.keyboard.press('Home');
    t.eq([await cells(), await readouts(page)], [['9', '51', '0', '0'], ['15%', '100%', '15%']], 'threshold 0 calls everybody');
    t.ok((await sum()).endsWith('\n9 × ₹2,000 − 60 × ₹150 =\u00a0₹9,000'), `the sum for everybody: ${await sum()}`);
    await page.keyboard.press('End');
    t.eq([await cells(), await readouts(page)], [['0', '0', '9', '51'], ['0 ÷ 0', '0%', '85%']], 'threshold 1 calls nobody');
    t.ok((await lab(page).innerText()).includes('precision निकल ही नहीं सकती'), 'and says why there is no precision');

    // The line in the picture: a click brings it, a drag moves it, a drag that begins elsewhere does not.
    for (const n of [0, 1]) {
      const canvas = page.locator('.lab canvas').nth(n);
      await canvas.scrollIntoViewIfNeeded();
      const box = await canvas.boundingBox();
      const x = (v) => box.x + 38 + v * (box.width - 52), y = box.y + box.height / 2;
      await page.mouse.click(x(0.31), y);
      t.eq(await at(), '0.31', `picture ${n}: a click`);
      await page.mouse.move(x(0.31) + 16, y);
      await page.mouse.down();
      await page.mouse.move(x(0.31) + 18, y + 30, { steps: 3 });
      t.eq(await at(), '0.31', `picture ${n}: a hold that goes up or down moves nothing`);
      await page.mouse.move(x(0.6) + 16, y, { steps: 4 });
      t.eq(await at(), '0.6', `picture ${n}: a drag keeps the distance between finger and line`);
      await page.mouse.up();
      t.eq(await at(), '0.6', `picture ${n}: and letting go does not make the line jump`);
      await page.mouse.move(x(0.6), y);
      await page.mouse.down();
      await page.mouse.move(box.x - 40, y, { steps: 4 });
      t.eq(await at(), '0', `picture ${n}: past the end`);
      await page.mouse.up();
      await page.mouse.move(x(0.8), y);
      t.eq(await at(), '0', `picture ${n}: let go`);
      t.eq(await canvas.evaluate((el) => el.style.touchAction), 'pan-y', `picture ${n}: a finger still scrolls the page`);
    }

    // On a phone the table follows the picture that it counts, before the curve; on a wide page it stands beside both.
    const places = () => page.evaluate(() => {
      const [one, two] = document.querySelectorAll('.lab canvas');
      return [one, document.querySelector('.lab-cm'), two].map((el) => el.getBoundingClientRect()).map((r) => ({ x: r.left, right: r.right, y: r.top, below: r.bottom }));
    });
    const was = page.viewportSize();
    await page.setViewportSize({ width: 390, height: 844 });
    let [marks, matrix, money] = await places();
    t.ok(marks.below <= matrix.y && matrix.below <= money.y, `390 px: picture, table, curve at ${[marks, matrix, money].map((r) => Math.round(r.y))}`);
    await page.setViewportSize({ width: 1280, height: 800 });
    [marks, matrix, money] = await places();
    t.ok(matrix.x >= marks.right && Math.abs(money.x - marks.x) < 1 && marks.below <= money.y, `1280 px: the table beside both pictures, ${JSON.stringify([marks, matrix, money])}`);
    await page.setViewportSize(was);

    // The money moves the best threshold.
    await slide(page, '#lth-t', 0.31);
    t.eq(await heading(), 'नफ़ा ₹11,800: 28 calls, 8 customer', 'the best threshold for these prices');
    t.ok((await lab(page).innerText()).includes('इन दामों पर इससे ज़्यादा नफ़ा किसी और threshold पर नहीं।'), 'and the page says so');
    await slide(page, '#lth-cost', 500);
    t.ok((await lab(page).innerText()).includes('threshold 0.63 से 0.66 पर'), 'a dear call moves it');
    t.ok((await sum()).endsWith('\n8 × ₹2,000 − 28 × ₹500 =\u00a0₹2,000'), `the sum with a dear call: ${await sum()}`);
    await page.waitForTimeout(800);
    t.ok((await page.locator('.lab .sr[role="status"]').textContent()).startsWith(await heading()), 'the result is read out once it stands still');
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

module.exports = [every, words, lineFit, threshold, loading];
