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
/** What the hidden lines of the lab hold, once nothing waits to be said. */
async function hidden(page) {
  await page.waitForTimeout(600);
  return page.locator('.lab .sr[role="status"]').allTextContents();
}
/** Drag a handle (ctx.handle) by so many pixels, holding it a little beside its middle. */
async function drag(page, sel, dx, dy) {
  await page.locator(sel).evaluate((el) => el.parentElement.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForTimeout(100); // the mouse can be quicker than the frame that shows the new scroll position
  const b = await page.locator(sel).boundingBox(), x = b.x + b.width / 2 + 4, y = b.y + b.height / 2 - 3;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 6 });
  await page.mouse.up();
}
/** A finger scrolls the page on the canvas, and holds a handle of at least 44 pixels. */
const touch = (page) => page.evaluate(() => {
  const handles = [...document.querySelectorAll('.lab-handle:not([hidden])')];
  return { canvas: getComputedStyle(handles[0].parentElement.querySelector('canvas')).touchAction, handles: handles.every((el) => getComputedStyle(el).touchAction === 'none' && el.offsetWidth >= 44 && el.offsetHeight >= 44) };
});
/** Tab until an element that matches has the focus. */
async function tabTo(page, sel) {
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press('Tab');
    if (await page.evaluate((s) => document.activeElement.matches(s), sel)) return true;
  }
  return false;
}

const COUNT_FRAMES = 'window.__frames = 0; { const real = window.requestAnimationFrame; window.requestAnimationFrame = (fn) => { window.__frames++; return real.call(window, fn); }; }';

const every = {
  name: 'labs',
  viewport: { width: 320, height: 640 },
  init: COUNT_FRAMES,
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
    t.ok(await page.locator('#lsm-again').isVisible(), 'a way back to the first scores');
    t.ok((await rows(0)).every((r, i) => r[3] !== before[i][3]), 'every probability has changed');
    t.eq((await readouts(page))[1], '100%', 'the total has not');
    await page.waitForFunction(() => document.querySelector('.lab .sr[role="status"]').textContent.includes('“पत्थर” का score 8.0'));
    await page.click('#lsm-again');
    t.eq([await rows(0), await page.locator('#lsm-again').isVisible(), await page.evaluate(() => document.activeElement.id)], [before, false, 'lsm-score'], 'back at the first scores, the focus on the slider');

    // A hundred draws; they are gone when a setting changes.
    await page.click('#lsm-draw');
    const drawn = (await rows(1)).map((r) => Number(r[3]));
    t.eq(drawn.reduce((a, b) => a + b), 100, 'a hundred draws');
    t.ok(drawn[0] > 35 && drawn[0] < 75, `the favourite near its 55%: ${drawn}`);
    t.ok((await status(page)).includes(`“पानी” की गिनती ${drawn[0]} रही`), 'the sentence has the same count');
    const bars = (name) => page.locator('.lab-odds').nth(1).locator('.lab-bar').evaluateAll((els, v) => els.map((el) => (el.style.getPropertyValue(v) * 100).toFixed(1)), name);
    t.eq(await bars('--n'), drawn.map((n) => n.toFixed(1)), 'the dots stand at the counts');
    t.eq(await bars('--p'), (await rows(1)).map((r) => r[2].replace('%', '')), 'the bars are as long as the probabilities');
    await slide(page, '#lsm-k', 2);
    t.eq((await rows(1)).map((r) => r[3]), Array(7).fill('–'), 'the old counts do not stay beside new probabilities');
    t.eq((await rows(1)).filter((r) => r[2] === 'बाहर').length, 5, 'top-k 2 leaves two');
    await page.click('#lsm-draw');
    t.eq((await rows(1)).slice(2).map((r) => r[3]), Array(5).fill('–'), 'and only those are drawn');
    await slide(page, '#lsm-k', 7);
    await slide(page, '#lsm-t', 0.1);
    await page.click('#lsm-draw');
    t.ok(Number((await rows(1))[0][3]) >= 99, 'near temperature 0 nearly always the favourite');

    // The hidden line about the settings does not outlive the scores it was worked out from, said or still waiting.
    await slide(page, '#lsm-t', 3);
    t.ok((await hidden(page))[1].includes('“पानी” की probability'), 'the settings are read out');
    await page.click('#lsm-word-1');
    await slide(page, '#lsm-score', 6);
    let lines = await hidden(page);
    t.ok(lines[0].includes('“लस्सी” का score 6.0'), `the score is read out: ${lines[0]}`);
    t.eq(lines[1], '', 'a new score: nothing old is left about the settings');
    await slide(page, '#lsm-t', 2);
    await slide(page, '#lsm-score', 0);
    lines = await hidden(page);
    t.eq(lines[1], '', 'nor does it come late');
  },
};

const vectors = {
  name: 'labs-vectors',
  viewport: { width: 390, height: 800 },
  async run(page, t) {
    await t.go('#lab-vectors');
    await page.locator('#lve-tip-b').waitFor();
    const value = (k) => page.locator(`#lve-tip-${k}`).getAttribute('aria-valuetext');
    const title = () => lab(page).locator('h3').first().textContent();
    const place = async (k, x, y) => { await page.click(`#lve-which-${k}`); await slide(page, '#lve-x', x); await slide(page, '#lve-y', y); };
    const unit = await page.locator('.lab-canvas').evaluate((el) => (el.clientWidth - 44) / 16);

    // By mouse and by arrow keys. Taking hold of an arrow chooses it.
    t.eq(await touch(page), { canvas: 'auto', handles: true }, 'fingers');
    await drag(page, '#lve-tip-b', 0, 0);
    t.eq(await value('b'), 'मीठा 2, तीखा 4', 'taking hold moves nothing');
    await drag(page, '#lve-tip-a', 2 * unit, 3 * unit);
    t.eq([await value('a'), await page.locator('#lve-which-a').getAttribute('aria-pressed')], ['मीठा 6, तीखा −2', 'true'], 'a drag of 2 right and 3 down');
    t.eq([await page.locator('#lve-x').inputValue(), await page.locator('#lve-y').inputValue()], ['6', '-2'], 'the sliders follow');
    await drag(page, '#lve-tip-a', 900, 0);
    t.eq(await value('a'), 'मीठा 8, तीखा −2', 'it stays in the picture');
    await page.focus('#lve-tip-b');
    for (const k of ['ArrowLeft', 'ArrowDown', 'ArrowDown', 'ArrowRight']) await page.keyboard.press(k);
    t.eq(await value('b'), 'मीठा 2, तीखा 2', 'arrow keys');
    await page.waitForFunction(() => document.querySelector('.lab .sr[role="status"]').textContent.startsWith('Dish: मीठा 2, तीखा 2। Dot product 12'));

    // The four things to see.
    await place('a', 4, 1);
    await place('b', -1, 4);
    t.eq([await title(), await readouts(page)], ['दोनों तीर समकोण पर हैं: dot product 0', ['0', '0', '90°']], 'a right angle');
    await place('b', -4, -1);
    t.eq(await readouts(page), ['−17', '−1', '180°'], 'opposite');
    await place('b', 4, 1);
    t.eq(await readouts(page), ['17', '1', '0°'], 'the same direction');
    await place('b', 0, 0);
    t.eq(await readouts(page), ['0', '0', '–'], 'a dish without a length');
    await place('b', 2, 4);
    await page.click('#lve-twice');
    t.eq(await readouts(page), ['24', '0.65', '49.4°'], 'twice as long: twice the dot product, the same cosine');
    t.ok((await status(page)).includes('Dot product 12 से 24 हुआ'), await status(page));
    await page.click('#lve-which-a');
    await page.click('#lve-twice');
    t.eq((await readouts(page))[0], '48', 'both: four times');
    await page.click('#lve-twice');
    t.eq((await readouts(page))[0], '24', 'and back');
    await slide(page, '#lve-x', 5);
    await page.click('#lve-twice');
    t.ok((await status(page)).includes('चित्र से बाहर'), 'too long for the picture: the button says so');

    // The button answers in the open; the hidden line keeps no numbers from before it, said or still waiting.
    await place('a', 4, 1);
    await place('b', 2, 3);
    await page.focus('#lve-tip-b');
    await page.keyboard.press('ArrowUp');
    t.ok((await hidden(page))[0].includes('Dot product 12'), 'an arrow key is read out');
    await page.click('#lve-twice');
    t.eq([(await readouts(page))[0], ...await hidden(page)], ['24', ''], 'doubled after a pause');
    await page.focus('#lve-tip-b');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowUp');
    await page.click('#lve-which-a');
    await page.click('#lve-twice');
    t.eq([(await readouts(page))[0], ...await hidden(page)], ['48', ''], 'doubled at once');

    // The first experiment: arrows of one length, the largest product in the same direction, the smallest in the opposite one.
    const turn = await page.locator('.lab-try li').first().textContent();
    const [customer, ...dishes] = [...turn.matchAll(/\((−?\d),\s(−?\d)\)/g)].map((m) => m.slice(1).map((v) => Number(v.replace('−', '-'))));
    await place('a', ...customer);
    const seen = [];
    for (const d of dishes) { await place('b', ...d); seen.push((await readouts(page)).join(' ')); }
    t.eq(seen, ['20 0.80 36.9°', '25 1 0°', '15 0.60 53.1°', '0 0 90°', '−25 −1 180°'], 'one turn');

    // On a phone the numbers stand with the whole picture, and the picture holds still while they change.
    for (const [width, height] of [[390, 664], [320, 568]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(100);
      const see = () => page.evaluate(() => {
        const box = (sel) => document.querySelector(sel).getBoundingClientRect();
        const numbers = box('.lab .lab-readouts'), canvas = box('.lab .lab-canvas');
        return { both: Math.max(numbers.bottom, canvas.bottom) - Math.min(numbers.top, canvas.top), room: box('.tabs-bottom').top - box('.topbar').bottom, at: canvas.top + scrollY };
      });
      await place('a', 0, 1);
      await place('b', 0, 1);
      const { both, room, at } = await see();
      t.ok(both <= room, `${width} x ${height}: numbers and picture take ${both} of ${room} px`);
      await place('a', 8, 7);
      await place('b', -7, -6);
      t.eq((await readouts(page))[1], '−0.9999', 'the longest cosine');
      t.eq((await see()).at, at, `${width}: long numbers move nothing`);
    }
  },
};

const kmeans = {
  name: 'labs-kmeans',
  viewport: { width: 390, height: 800 },
  init: COUNT_FRAMES,
  async run(page, t) {
    await t.go('#lab-kmeans');
    await page.locator('#lkm-step').waitFor();
    const title = () => lab(page).locator('h3').first().textContent();
    const button = (id) => page.locator(id).textContent();
    const value = (i) => page.locator(`#lkm-centre-${i}`).getAttribute('aria-valuetext');
    const ended = () => page.waitForFunction(() => document.querySelector('#lkm-run').textContent === 'शुरू से दोबारा');

    // The two half steps, one press each.
    t.eq([await readouts(page), await button('#lkm-step')], [['–', '0', '– · – · –'], '1. हर ग्राहक को पास का केंद्र दीजिए'], 'at the start');
    await page.click('#lkm-step');
    const [first, , sizes] = await readouts(page);
    t.eq(sizes.split(' · ').reduce((a, n) => a + Number(n), 0), 50, 'every customer has a group');
    t.eq(await button('#lkm-step'), '2. केंद्रों को बीच में लाइए', 'the button now says the other half');
    const was = await value(1);
    await page.click('#lkm-step');
    const [second, round] = await readouts(page);
    t.ok(Number(second.replace(',', '')) < Number(first.replace(',', '')) && round === '1', `inertia fell: ${first}, ${second}`);
    t.ok(await value(1) !== was, 'the centres have moved');
    const n = await frames(page);
    await page.waitForFunction((x) => window.__frames > x + 3, n);
    await page.waitForTimeout(700);
    const still = await frames(page);
    await page.waitForTimeout(200);
    t.eq(await frames(page), still, 'nothing runs once they have arrived');

    // To the end; stopped on the way, and left on the way.
    await page.click('#lkm-run');
    t.eq(await button('#lkm-run'), 'रोकिए', 'it can be stopped');
    await page.click('#lkm-run');
    await page.waitForTimeout(700);
    const stopped = await readouts(page);
    await page.waitForTimeout(700);
    t.eq(await readouts(page), stopped, 'and stands still then');
    await page.click('#lkm-run');
    await ended();
    t.eq([await title(), (await readouts(page))[0]], ['बँटवारा पूरा: 3 groups', '729'], 'k = 3 at its end');

    // Without motion it is there at once. The bad start ends worse, and the graph's text says which k is meant.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await t.go('#labs');
    await t.go('#lab-kmeans');
    await page.locator('#lkm-step').waitFor();
    await slide(page, '#lkm-k', 4);
    await page.click('#lkm-start-bad');
    await page.click('#lkm-run');
    t.eq([await title(), await button('#lkm-run')], ['K-means रुक गया, पर अच्छे बँटवारे पर नहीं', 'शुरू से दोबारा'], 'the bad start');
    const text = () => lab(page).innerText();
    t.ok((await text()).includes('k = 4 पर यहाँ का number ख़राब शुरुआत से आया है'), 'the graph warns');
    const graph = () => page.locator('.lab canvas').nth(1).getAttribute('aria-label');
    const poor = Number((await readouts(page))[0].replace(',', ''));
    t.ok((await graph()).includes(`k 4: ${poor.toLocaleString('en-IN')}`), await graph());
    await page.click('#lkm-start-good');
    for (const k of [4, 2, 3, 5, 6]) { await slide(page, '#lkm-k', k); await page.click('#lkm-run'); }
    t.ok((await text()).includes('k = 4 के बाद वह बहुत कम घटता है'), 'all five: the elbow');
    const best = await graph();
    t.ok(!best.includes(`k 4: ${poor.toLocaleString('en-IN')}`), 'the better run takes its place');
    await slide(page, '#lkm-k', 4);
    await page.click('#lkm-start-bad');
    await page.click('#lkm-run');
    t.eq(await graph(), best, 'a worse run afterwards does not');
    await page.click('#lkm-start-good');

    // Own start: by mouse, by arrow keys, and back to it after a run.
    t.eq(await touch(page), { canvas: 'auto', handles: true }, 'fingers');
    const before = await value(3);
    await drag(page, '#lkm-centre-3', -60, 40);
    const own = await value(3);
    t.ok(own !== before, `dragged: ${before}, ${own}`);
    t.eq(await page.locator('.lab-choice [aria-pressed="true"]').count(), 0, 'neither good nor bad any more');
    await page.focus('#lkm-centre-3');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowLeft');
    t.eq(await value(3), own, 'right and left again');
    await page.click('#lkm-run');
    await page.click('#lkm-run');
    t.eq(await value(3), own, '“शुरू से दोबारा” goes back to it');

    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await t.go('#labs');
    await t.go('#lab-kmeans');
    await page.locator('#lkm-run').click();
    await page.waitForTimeout(200);
    await t.go('#labs');
    await page.waitForTimeout(100);
    const left = await frames(page);
    await page.waitForTimeout(250);
    t.eq(await frames(page), left, 'left in the middle of a run: it stops');
  },
};

const backprop = {
  name: 'labs-backprop',
  viewport: { width: 390, height: 664 },
  async run(page, t) {
    await t.go('#lab-backprop');
    await page.locator('#lbp-next').waitFor();
    const title = () => lab(page).locator('h3').first().textContent();
    const boxes = () => page.locator('.lab-graph > :is(div, button)').evaluateAll((els) => els.map((el) => [...el.children].slice(1).map((c) => c.textContent).join(' ').trim()).join(' | '));
    const parts = () => page.locator('.lab-pass b').allTextContents();
    const off = (sel) => page.locator(sel).getAttribute('aria-disabled');

    // By keyboard, forward and backward, one step at a time.
    t.eq([await boxes(), await off('#lbp-push'), await page.locator('#lbp-back').isVisible()], ['2 | −3 | ? | 10 | ? | −2 | ?', 'true', false], 'opens with the inputs alone');
    await page.focus('#lbp-next');
    for (let i = 0; i < 3; i++) await page.keyboard.press('Enter');
    t.eq(await boxes(), '2 | −3 | −6 | 10 | 4 | −2 | −8', 'all the values');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    t.eq([await title(), await parts()], ['Backward pass, कदम\u00a03/7: f का gradient', ['1', '4', '4']], 'upstream times local');
    t.eq(await boxes(), '2 | −3 | −6 | 10 | 4 −2 | −2 4 | −8 1', 'only the boxes that were reached have a gradient');
    t.ok((await hidden(page))[0].includes('f थोड़ा बढ़े, तो L बढ़ेगा'), 'each step is read out');
    // A push before its gradient is there promises nothing; the promise follows with the gradient.
    await page.click('#lbp-push');
    const check = page.locator('.lab .lab-out');
    t.eq(await check.textContent(), 'a को 0.01 बढ़ाया\nL सच में बदला: +0.06', 'what really happened');
    await page.click('#lbp-end');
    t.eq([await boxes(), await off('#lbp-next')], ['2 6 | −3 −4 | −6 −2 | 10 −2 | 4 −2 | −2 4 | −8 1', 'true'], 'at the end');
    t.ok((await check.textContent()).endsWith('Gradient ने कहा था: 0.01 × 6 = +0.06'), await check.textContent());
    t.eq(await page.locator('.lab-back tbody tr').last().innerText(), 'e → b\t−2\t2\t−4', 'the table has every sum');

    // The graph, its slider and the button fit on a phone together; so do the steps and the graph.
    const room = await page.evaluate(() => {
      const box = (sel) => document.querySelector(sel).getBoundingClientRect();
      return { room: box('.tabs-bottom').top - box('.topbar').bottom, steps: box('.lab-graph').bottom - box('#lbp-next').top, tries: box('#lbp-push').bottom - box('.lab-graph').top };
    });
    t.ok(room.steps <= room.room && room.tries <= room.room, `390 x 664: ${JSON.stringify(room)}`);

    // f = 0: only f itself keeps a gradient. The numbers follow the slider at once, and the old check is gone.
    await page.click('#lbp-box-f');
    await slide(page, '#lbp-value', 0);
    t.eq([await boxes(), await readouts(page)], ['2 0 | −3 0 | −6 0 | 10 0 | 4 0 | 0 4 | 0 1', ['0', '4', '0']], 'f = 0');
    t.ok(!await check.isVisible(), 'the old check is gone');
    await page.click('#lbp-end');
    t.eq(await boxes(), '2 | −3 | ? | 10 | ? | 0 | ?', 'from the first step again, with the changed input');
    await page.click('#lbp-back');
    t.eq([await boxes(), await page.locator('#lbp-back').isVisible(), await page.evaluate(() => document.activeElement.id)], ['2 | −3 | ? | 10 | ? | −2 | ?', false, 'lbp-next'], 'back to the start');

    // The neuron, and what is left of its gradients far out.
    const tanh = page.getByText('tanh किसी भी number को −1 और 1 के बीच ले आता है');
    t.eq(await tanh.count(), 0, 'no word on tanh beside the graph that has none');
    await page.click('#lbp-graph-neuron');
    t.ok(await tanh.isVisible(), 'what tanh is, before the first step');
    await page.click('#lbp-end');
    t.ok(await tanh.isVisible(), 'and for whoever goes to the end at once');
    t.ok((await boxes()).startsWith('2 −1.5 | −3 1 | 0 0.5 | 1 0 | 6.881 0.5 | 0.881 0.5'), await boxes());
    await page.click('#lbp-box-b');
    t.ok((await page.locator('label[for="lbp-value"]').textContent()).includes('6.881'), 'the slider says the number itself');
    await slide(page, '#lbp-value', 10);
    t.ok((await boxes()).startsWith('2 −0.004 | −3 0.003 |'), await boxes());
    t.ok((await lab(page).innerText()).includes('vanishing gradient'), 'and it is named');
    t.ok(await tanh.isVisible(), 'with what tanh is still beside it');
    await slide(page, '#lbp-value', -10);
    t.ok((await boxes()).includes('≈0'), `near 0, not 0: ${await boxes()}`);
    await page.click('#lbp-graph-chain');
    t.eq(await boxes(), '2 | −3 | ? | 10 | ? | −2 | ?', 'the other graph has kept its place');

    // Arrows from top to bottom on a phone, from left to right on a wide page; no box covers another.
    for (const width of [320, 390, 1280]) for (const graph of ['chain', 'neuron']) {
      await page.setViewportSize({ width, height: 664 });
      await page.click(`#lbp-graph-${graph}`);
      await page.waitForTimeout(100);
      const seen = await page.locator('.lab-graph > :is(div, button)').evaluateAll((els) => {
        const r = els.map((el) => el.getBoundingClientRect());
        const cut = els.filter((el) => [...el.children].some((c) => c.scrollWidth > c.clientWidth + 1)).length;
        const over = r.some((p, i) => r.some((q, j) => i < j && p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1));
        return { cut, over, down: r.at(-1).top > r[0].bottom && r.at(-1).left < r[0].right };
      });
      t.eq(seen, { cut: 0, over: false, down: width < 700 }, `${graph} at ${width} px`);
      t.eq(await page.locator('.lab-graph path').count(), 6, `${graph} at ${width} px: its arrows`);
    }
    t.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing sticks out');
  },
};

const optimizers = {
  name: 'labs-optimizers',
  viewport: { width: 390, height: 664 },
  init: COUNT_FRAMES,
  async run(page, t) {
    await t.go('#lab-optimizers');
    await page.locator('#lop-run').waitFor();
    const title = () => lab(page).locator('h3').first().textContent();
    const back = page.locator('#lop-back');
    t.eq([await readouts(page), await back.isVisible()], [['12.00', '12.00', '12.00', '+0.18', '−1.8'], false], 'one place for all three');

    // One step by the keyboard; the slider moves the same race at once.
    await page.focus('#lop-step');
    await page.keyboard.press('Enter');
    t.eq(await title(), '1 कदम बाद सबसे कम loss: SGD और Momentum', 'their first step is the same');
    t.ok((await page.locator('.lab-out').textContent()).startsWith('Gradient: x में −1.82, y में −16\n'), 'the sum of the next step');
    t.ok(await back.isVisible(), 'a way back');

    // The run moves by itself, stops at the button and at 40 steps, and then stands still.
    await page.click('#lop-run');
    await page.waitForFunction(() => document.querySelector('.lab h3').textContent.startsWith('3 कदम'));
    await page.click('#lop-run');
    const stopped = await title(), before = await frames(page);
    await page.waitForTimeout(500);
    t.eq([await title(), await frames(page)], [stopped, before], 'stopped by the button');
    await page.click('#lop-run');
    await page.waitForFunction(() => document.querySelector('.lab h3').textContent.startsWith('40 कदम'));
    t.eq([await title(), (await readouts(page)).slice(0, 3)], ['40 कदम बाद सबसे कम loss: SGD', ['0.0011', '0.035', '0.093']], 'after 40 steps');
    t.eq(await page.locator('.lab-watch > :has(+ .lab-readouts)').textContent(), 'अभी का loss (जितना कम, उतना अच्छा)', 'what the three numbers are stands right above them');
    t.ok((await hidden(page))[0].includes('SGD: loss 0.0011, Momentum: loss 0.035, Adam: loss 0.093'), 'the end is read out');
    const still = await frames(page);
    await page.waitForTimeout(400);
    t.eq(await frames(page), still, 'no frames after the end');

    // Picture, numbers, slider and button are on a phone screen together.
    const fit = await page.evaluate(() => {
      const box = (sel) => document.querySelector(sel).getBoundingClientRect();
      return { room: box('.tabs-bottom').top - box('.topbar').bottom, need: box('#lop-run').bottom - box('.lab canvas').top };
    });
    t.ok(fit.need <= fit.room, `390 x 664: ${JSON.stringify(fit)}`);

    // The slider changes who is ahead; the one that runs away stops alone.
    await slide(page, '#lop-rate', 0.02);
    t.eq(await title(), '40 कदम बाद सबसे कम loss: Momentum', 'at 0.02');
    await slide(page, '#lop-rate', 0.12);
    t.eq([await title(), (await readouts(page))[0]], ['40 कदम बाद सबसे कम loss: Adam', 'बेक़ाबू'], 'at 0.12');
    t.ok((await page.locator('.lab-out').textContent()).includes('रुक चुका है'), 'no next step for the one that ran away');
    await page.click('#lop-whose-adam');
    t.ok((await page.locator('.lab-out').textContent()).includes('आम आकार'), 'the sum of Adam');
    await back.click();
    t.eq([(await readouts(page)).slice(0, 3), await back.isVisible(), await page.evaluate(() => document.activeElement.id)], [['12.00', '12.00', '12.00'], false, 'lop-run'], 'back to the start');

    // With reduced motion the race is there at once; leaving while it runs stops it.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await t.go('#labs');
    await t.go('#lab-optimizers');
    await page.click('#lop-run');
    t.ok((await title()).startsWith('40 कदम'), 'without motion');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await t.go('#labs');
    await t.go('#lab-optimizers');
    await page.click('#lop-run');
    await page.waitForTimeout(400);
    await t.go('#labs');
    await page.waitForTimeout(300);
    const left = await frames(page);
    await page.waitForTimeout(500);
    t.eq(await frames(page), left, 'nothing runs on after leaving');
  },
};

// The font of the page, cut down to the one letter प (Anek Devanagari 600, SIL Open Font License): these tests have no network.
const PAGE_FONT = `@font-face { font-family: 'Anek Devanagari'; font-weight: 100 800; unicode-range: U+92A; src: url(data:font/woff2;base64,d09GMgABAAAAAANUABAAAAAABowAAAL3AAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGhQbgQocNAZgP1NUQVRAADwRCAqBOIErCwgAATYCJAMMBCAFhFgHIAwHG2UFyAQeeL3q/UwWcJZA5cmSB6u661nRlaj5/++nboAT+KED/UrRu/8tKaqOV5GNInnDUaRGEg1npJv3oWIeiArD2lIEYMrELpDAjq4BxqRQgZyTV1KDn1Ydj8JZq4634NzbMtqPH3Jr8a+hsvs6gaTtGhnFvEcd7sdcHruPyxhhSFjYJYBTwpbH7YXzuwqvZAGSFmljooiygtodnLlE7dydpLdFakDPLy2RGqAWnweLRqJECJvwLGZp5HM4Kre4Jo9jKEZBBq9/bwSD13pdNL/msvyfOBVM7QLDMdgeNT6BiY7O0TaJCe1op6C5LJHtj4gqtPw24WALwMFqddqi+cpGQQkA6HMYJO2cH9w5qnv0/aZ9NJJCp8PiDpoF6EfSDqEEFXQwyQ2SN1+3srI0suo1tDCaZDzVxHyy8ZSpxoYmUyzqzHtt6qwnL71Rb1J39arxkutCYyzNunbB/r/9e6995/YFPb0TEDz6OWDvjBk8max5c37O+Wlbk2lgdsDgy4HXZgdee3m/mre627HO1XSnZcFwnba9u3Pu3l+Xrh8/ay6L5aeHQ/I3N1mkfDOUDC5+Ctz73ZR9Xnk//K/dn3V/zlvHG2x3RSwDlQQssFz9Z92Ht9bxKRI2uRp5EfvFDgTlI7oro6yG/Vjqq9o4TNkQaotsNHavElF3TBAhJEzCnK+Yhhx2t8t0rx7OMjB9wugMmxOHPIPQg/zumMAYV8wBS0yhqsddVsYAw/TRQi/VqPTRRRYD9KKlHnEto3SOFBVKB9jl5qOMMsgISYQTzghtDNPFIKMjXRgjzl7CZG7eQTjl5FFCJv2o9JCDyjgty2QLHbRwdQ/VmqxDZVjKrwP0oxBJGBFEEH3VTyaXYmrIa6JkbVWygzF6qSJfb2VMrRRnM8Agkyl8NP6pEEUEUUSiUEMnKorEVRUMM0A3Km3dnJmMRZCNTf8RFAKi6eygi7r5GK2E0cYAfYSTSw81TGYQdSzKRoE9cCx024hiU7hP6ObvlpcDAAAA) format('woff2'); }`;

/** “इसे आज़माइए” 2 of lab-conv as a learner does it: at every place that counts as the right edge of the long standing line of प,
 *  around the middle of its height, the kernel for standing lines answers strongly and the one for lying lines with 0. */
async function blindToStanding(page, t, font) {
  const text = await page.locator('.lab-try li').nth(1).textContent();
  t.ok(text.includes('खड़ी रेखा के दाएँ किनारे पर, बीच की ऊँचाई पर'), `the item names the place that is tried here: ${text}`);
  const edge = await page.evaluate(async () => { // the last column of the line, below the bowl
    const { readLetter } = await import('./js/labs/lab-pixels.js');
    return readLetter('प', getComputedStyle(document.documentElement).getPropertyValue('--font-body')).slice(13 * 16, 14 * 16).findLastIndex((v) => v > 0);
  });
  const grip = page.locator('#lcv-window'), seen = [], wanted = [];
  await page.click('#lcv-letter-प');
  for (const kernel of ['vertical', 'horizontal']) {
    await page.click(`#lcv-kernel-${kernel}`);
    for (const row of [6, 7, 8, 9]) for (const column of [edge - 1, edge]) {
      const at = Number(await grip.getAttribute('aria-valuenow')) - 1, [down, right] = [row - Math.floor(at / 14), column - (at % 14)];
      await grip.focus();
      for (let i = 0; i < Math.abs(down); i++) await page.keyboard.press(down > 0 ? 'ArrowDown' : 'ArrowUp');
      for (let i = 0; i < Math.abs(right); i++) await page.keyboard.press(right > 0 ? 'ArrowRight' : 'ArrowLeft');
      const now = (await readouts(page))[0], why = await page.locator('.lab-kern + .lab-stack + .lab-out + .lab-caption').textContent();
      seen.push([kernel, row, column, kernel === 'vertical' ? Number(now.replace('−', '-')) < -300 && why.includes('बायाँ ज़्यादा उजला है') : now === '0' && why.includes('दोनों बराबर हैं')]);
      wanted.push([kernel, row, column, true]);
    }
  }
  t.eq(seen, wanted, `${font}: the right edge of the line`);
}

const conv = {
  name: 'labs-conv',
  viewport: { width: 390, height: 664 },
  init: COUNT_FRAMES,
  async run(page, t) {
    await t.go('#lab-conv');
    const grip = page.locator('#lcv-window'), back = page.locator('#lcv-back');
    await grip.waitFor();
    const title = () => lab(page).locator('h3').first().textContent();
    const at = async () => Number(await grip.getAttribute('aria-valuenow'));
    const sum = () => page.locator('.lab-kern + .lab-stack + .lab-out').textContent();
    t.eq([await title(), await back.isVisible()], ['Kernel: खड़ी रेखा ढूँढने वाला', false], 'opens');
    t.eq((await touch(page)), { canvas: 'auto', handles: true }, 'a finger beside the window scrolls the page');
    const [now, , most] = await readouts(page);
    t.eq(now, most, 'at the strongest answer');
    t.ok((await sum()).endsWith(`= ${now}`), await sum());

    // Yellow is above 0, blue below: the paint of two cells of the feature map, at the largest and at the smallest sum.
    const paint = (place) => page.evaluate((i) => {
      const el = document.querySelector('.lab canvas'), w = el.clientWidth, gap = Math.max(12, w * 0.04), s = Math.min((w - gap - 2) / 32, (el.clientHeight - 28) / 16), k = el.width / w; // as in draw()
      const [r, g, b] = el.getContext('2d').getImageData(Math.round(((w - 32 * s - gap) / 2 + 16 * s + gap + (1.5 + (i % 14)) * s) * k), Math.round((26 + (1.5 + Math.floor(i / 14)) * s) * k), 1, 1).data;
      const named = (name) => { const d = document.createElement('i'); d.style.color = `var(${name})`; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; };
      return { [named('--genda')]: 'yellow', [named('--neel')]: 'blue' }[`rgb(${r}, ${g}, ${b})`] ?? `rgb(${r}, ${g}, ${b})`;
    }, place);
    const lowest = await page.evaluate(async () => {
      const [{ readLetter }, { model, KERNELS }] = await Promise.all([import('./js/labs/lab-pixels.js'), import('./js/labs/lab-conv.js')]);
      const map = model.conv2d(readLetter('प', getComputedStyle(document.documentElement).getPropertyValue('--font-body')), 16, 16, KERNELS.vertical.kernel);
      return map.indexOf(Math.min(...map));
    });
    t.eq([await paint(await at() - 1), await paint(lowest)], ['yellow', 'blue'], 'the two colours');

    // Arrow keys, a drag, and a tap on the feature map move the window; the edges hold it.
    const from = await at();
    await grip.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');
    t.eq(await at(), from + 15, 'one place to the right, one down');
    t.ok(await back.isVisible(), 'a way back');
    t.ok((await hidden(page))[0].startsWith(await grip.getAttribute('aria-valuetext').then((s) => s.split(',').slice(0, 2).join(','))), 'the place is read out');
    const cell = await page.evaluate(() => { const c = document.querySelector('.lab canvas'); return (c.clientWidth - Math.max(12, c.clientWidth * 0.04) - 2) / 32; });
    await drag(page, '#lcv-window', 2 * cell, -1 * cell);
    t.eq(await at(), from + 15 + 2 - 14, 'dragged two places right and one up');
    for (let i = 0; i < 16; i++) await page.keyboard.press('ArrowLeft');
    for (let i = 0; i < 16; i++) await page.keyboard.press('ArrowUp');
    t.eq(await at(), 1, 'the first place');
    const box = await page.locator('.lab canvas').boundingBox();
    await page.mouse.click(box.x + box.width - 1.5 * cell - 2, box.y + 26 + 14.5 * cell);
    t.eq(await at(), 196, 'a tap on the last cell of the feature map');

    // The nine numbers: another preset, one number changed by keyboard, and changed back.
    await page.click('#lcv-kernel-same');
    t.eq([await title(), (await page.locator('.lab-kern b').allTextContents()).join(' ')], ['Kernel: जैसा है वैसा', '× 0 × 0 × 0 × 0 × 1 × 0 × 0 × 0 × 0'], 'a preset');
    await page.click('#lcv-cell-4');
    await page.focus('#lcv-value');
    await page.keyboard.press('ArrowRight');
    t.eq([await title(), await page.locator('#lcv-kernel-same').getAttribute('aria-pressed'), (await readouts(page))[2]], ['Kernel: आपका बनाया हुआ', 'false', '510'], 'an own kernel');
    await page.keyboard.press('ArrowLeft');
    t.eq(await title(), 'Kernel: जैसा है वैसा', 'the same nine numbers again');
    await page.click('#lcv-kernel-blur');
    t.eq(await page.locator('label[for="lcv-value"] output').textContent(), '1/9', 'a ninth is written as one');
    await back.click();
    t.eq([await at(), await title(), await back.isVisible(), await page.evaluate(() => document.activeElement.id)], [from, 'Kernel: खड़ी रेखा ढूँढने वाला', false, 'lcv-slide'], 'back to the start');

    // The slide: from the first place, stopped and taken up again, to the last; then nothing moves.
    const run = page.locator('#lcv-slide');
    await run.click();
    await page.waitForFunction(() => { const v = +document.querySelector('#lcv-window').getAttribute('aria-valuenow'); return v > 3 && v < 100; });
    await run.click();
    const stopped = await at(), still = await frames(page);
    await page.waitForTimeout(400);
    t.eq([await at(), await frames(page), await run.textContent()], [stopped, still, 'Window सरकाइए'], 'stopped');
    await run.click();
    t.ok(await at() >= stopped, 'goes on from there');
    await page.waitForFunction(() => document.querySelector('#lcv-window').getAttribute('aria-valuenow') === '196' && document.querySelector('#lcv-slide').textContent !== 'रोकिए', null, { timeout: 20000 });
    const ended = await frames(page);
    await page.waitForTimeout(400);
    t.eq(await frames(page), ended, 'no frames after the end');

    // “इसे आज़माइए” with the letters as they are really read here.
    const seen = await page.evaluate(async () => {
      const [{ readLetter }, { model, KERNELS }] = await Promise.all([import('./js/labs/lab-pixels.js'), import('./js/labs/lab-conv.js')]);
      const map = (letter, key) => model.conv2d(readLetter(letter, getComputedStyle(document.documentElement).getPropertyValue('--font-body')), 16, 16, KERNELS[key].kernel);
      const row = (list, r) => list.slice(r * 14, r * 14 + 14);
      const stem = row(map('प', 'vertical'), 6), up = stem.lastIndexOf(Math.max(...stem.slice(7))), down = stem.lastIndexOf(Math.min(...stem));
      const line = map('ट', 'vertical').slice(0, 14), lying = map('ट', 'horizontal').slice(0, 14);
      return { left: stem[up] > 300, right: stem[down] < -300 && down > up, ends: line[0] > 0 && line[13] < 0, middle: Math.max(...line.slice(3, 7).map(Math.abs)), lying: Math.min(...lying.slice(3, 7)) > 200 };
    });
    t.eq(seen, { left: true, right: true, ends: true, middle: 0, lying: true }, 'the first and the third experiment');
    await blindToStanding(page, t, 'the font that is here');

    // The picture, its numbers, the nine products and the slider are on a phone screen together; nothing is cut at 320.
    const fit = await page.evaluate(() => {
      const box = (sel) => document.querySelector(sel).getBoundingClientRect();
      return { room: box('.tabs-bottom').top - box('.topbar').bottom, need: box('#lcv-value').bottom - box('.lab canvas').top };
    });
    t.ok(fit.need <= fit.room, `390 x 664: ${JSON.stringify(fit)}`);
    await page.setViewportSize({ width: 320, height: 640 });
    await page.click('#lcv-kernel-blur');
    t.eq(await page.locator('.lab-kern button').evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth).length), 0, 'the products fit');
    t.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing sticks out');

    // With reduced motion a press is one place, and it starts again after the last.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await t.go('#labs');
    await t.go('#lab-conv');
    const first = await at();
    await page.click('#lcv-slide');
    t.eq([await run.textContent(), await at()], ['अगली जगह', first + 1], 'without motion');
  },
};

const convFont = {
  name: 'labs-conv-font',
  viewport: { width: 390, height: 664 },
  async run(page, t) {
    await page.route('https://fonts.googleapis.com/**', (route) => route.fulfill({ status: 200, contentType: 'text/css', body: PAGE_FONT }));
    await t.go('#home');
    await page.waitForFunction(() => document.fonts.load("600 100px 'Anek Devanagari'", 'प').then((fonts) => fonts.length > 0));
    await t.go('#lab-conv');
    await page.locator('#lcv-window').waitFor();
    await blindToStanding(page, t, 'the font of the page');
  },
};

/** Do these parts of the lab (found by selector) stand together between the bars at the top and the bottom of a phone? */
const together = (page, ...sels) => page.evaluate((all) => {
  const boxes = all.map((sel) => document.querySelector('.lab ' + sel).getBoundingClientRect());
  const takes = Math.max(...boxes.map((b) => b.bottom)) - Math.min(...boxes.map((b) => b.top));
  const room = document.querySelector('.tabs-bottom').getBoundingClientRect().top - document.querySelector('.topbar').getBoundingClientRect().bottom;
  return { fits: takes <= room, takes: Math.round(takes), room: Math.round(room) };
}, sels);

/** Is a full cell of a heat table told by a word for light or dark? One of the two themes makes it wrong. */
const shades = async (page) => (await lab(page).innerText()).match(/\S*(गहर|हल्क)\S*/g);

const bigram = {
  name: 'labs-bigram',
  viewport: { width: 390, height: 664 },
  async run(page, t) {
    await t.go('#lab-bigram');
    await page.locator('#lbi-next').waitFor();
    const row = () => page.locator('.lab-chart > b').textContent();
    const name = () => page.locator('.lab-name').textContent();
    const start = [await row(), await name()];
    t.eq(start[0], 'नाम सबसे ज़्यादा s से शुरू होते हैं: 200 में से 33 बार', 'a row is explained when the page opens');
    t.eq(await page.locator('#lbi-again').isVisible(), false, 'nothing to go back from');
    t.eq(await shades(page), null, 'the key to the table holds in both themes');

    // Experiment 1: letter by letter, each from the row of the letter before, until the name ends.
    for (let i = 0; i < 12; i++) {
      await page.click('#lbi-next');
      const now = await name(), said = await status(page);
      if (!now.endsWith('_')) { t.ok(said.includes(now.endsWith('…') ? 'काट दिया' : `नाम पूरा हुआ: ${now}।`), said); break; }
      const letter = now.at(-2).toLowerCase();
      t.ok((await row()).startsWith(`${letter} के बाद`) && said.includes(`अगला अक्षर अब ${letter} की row से`), `${now}: ${await row()} | ${said}`);
    }
    t.ok(!(await name()).endsWith('_'), 'the name comes to an end');
    t.ok((await page.locator('#lbi-next').textContent()).startsWith('पहला'), 'then the next press begins a new one');
    const near = await together(page, '.lab-canvas', '.lab-draw', '.lab-draw + p');
    t.ok(near.fits, `experiment 1: ${JSON.stringify(near)}`);

    // Another way to a row: the list, and a touch on the table.
    await page.selectOption('#lbi-row', { label: 'n' });
    t.ok((await row()).startsWith('n के बाद सबसे ज़्यादा a आता है: 93 में से 31'), await row());
    t.ok((await hidden(page))[0].includes('n के बाद'), 'read out');
    await page.locator('.lab canvas').first().click({ position: { x: 100, y: 34 } });
    t.ok((await row()).startsWith('नाम सबसे ज़्यादा s'), 'a touch on the first row of the table');
    t.eq(await page.locator('.lab canvas').first().evaluate((el) => getComputedStyle(el).touchAction), 'auto', 'a finger scrolls on it');
    await page.click('#lbi-again');
    t.eq([await row(), await name(), await page.locator('#lbi-again').isVisible()], [...start, false], 'the way back');

    // Experiments 2 and 3: smoothing gives the word a number, and costs the real names some of theirs.
    const names = () => page.locator('.lab-ten li').evaluateAll((els) => els.map((li) => li.firstChild.textContent));
    const first = await names();
    t.eq([first.length, await readouts(page)], [10, ['1.93', 'हद नहीं', '443']], 'without smoothing');
    t.ok((await lab(page).innerText()).includes('“priya”: p के बाद r और i के बाद y असली नामों में कभी नहीं आए।'), 'and why there is no number');
    await slide(page, '#lbi-smooth', 1);
    t.eq(await readouts(page), ['2.13', '2.82', '0'], 'with smoothing 1');
    await slide(page, '#lbi-smooth', 10);
    t.ok(Number((await readouts(page))[0]) > 2.13 && String(await names()) !== String(first), 'smoothing 10: worse, and other names');
    t.ok((await lab(page).innerText()).includes('यह smoothing का असर है'), 'the strange pairs are counted');
    const both = await together(page, '#lbi-smooth', '.lab-trio', '.lab-ten');
    t.ok(both.fits, `experiments 2 and 3: ${JSON.stringify(both)}`);
    await page.click('#lbi-again2');
    t.eq([await readouts(page), await names(), await page.evaluate(() => document.activeElement.id)], [['1.93', 'हद नहीं', '443'], first, 'lbi-smooth'], 'the way back');
    await page.click('#lbi-ten');
    t.ok(String(await names()) !== String(first), 'other names');

    // Whatever is typed, there is an answer in words and no Infinity.
    for (const [text, says] of [['Asha ', '“asha” का NLL 1.72 है'], ['राम', 'सूची में नहीं है'], ['', 'ऊपर कोई नाम लिखिए'], ['zz', 'z के बाद z']]) {
      await page.fill('#lbi-word', text);
      const all = await lab(page).innerText();
      t.ok(all.includes(says) && !/NaN|Infinity|undefined/.test(all), `typed “${text}”`);
      t.ok(all.includes('नाम की अच्छाई नहीं नापता'), 'the number is no mark for the name');
    }
  },
};

const attention = {
  name: 'labs-attention',
  viewport: { width: 390, height: 664 },
  async run(page, t) {
    await t.go('#lab-attention');
    await page.locator('#lat-story-3').waitFor();
    const who = () => page.locator('.lab-chart > b').textContent();
    const cells = (sel) => page.locator(`${sel} tbody tr`).evaluateAll((els) => els.map((tr) => [...tr.children].map((c) => c.innerText.trim())));
    const start = [await who(), await readouts(page), await cells('.lab-heat')];
    t.eq(start[0], '“उसने” का सबसे बड़ा weight “रवि” पर है: 0.704', 'the story when the page opens');
    t.eq((await cells('.lab-att'))[0], ['रवि', '4', '2.83', '', '0.704'], 'score, ÷ √2, weight');
    t.eq(await shades(page), null, 'the key to the table of weights holds in both themes');

    // Experiment 1: another word, then another query.
    await page.click('#lat-story-4');
    t.ok((await who()).startsWith('“पी” का सबसे बड़ा weight “चाय” पर'), await who());
    await page.click('#lat-story-3');
    await slide(page, '#lat-q0', 0);
    await slide(page, '#lat-q1', 2);
    t.ok((await who()).startsWith('“उसने” का सबसे बड़ा weight “चाय” पर'), await who());
    const [x, y] = (await readouts(page))[1].match(/[\d.]+/g).map(Number);
    t.ok(y > 2 && x < 1, `the output is now mostly the value of चाय: ${x}, ${y}`);
    t.ok(/“उसने” की query \(0,\s2\)/.test(await lab(page).innerText()), 'the sum on paper follows');
    t.ok((await hidden(page))[0].startsWith('“उसने” का सबसे बड़ा weight “चाय”'), 'read out');
    await page.click('#lat-again');
    t.eq([await who(), await readouts(page), await cells('.lab-heat'), await page.locator('#lat-again').isVisible(), await page.evaluate(() => document.activeElement.id)], [...start, false, 'lat-story-3'], 'the way back');

    // Experiment 2: the same key twice.
    await page.click('#lat-story-2');
    await slide(page, '#lat-k0', 2);
    await page.click('#lat-story-3');
    t.ok((await who()).startsWith('“उसने” का सबसे बड़ा weight “रवि” और “लाया” पर है: हर एक'), await who());
    await page.click('#lat-again');

    // Experiment 3: the mask.
    await page.click('#lat-mask-on');
    t.eq((await cells('.lab-att')).map((r) => r[4]), ['0.735', '0.043', '0.043', '0.179', 'कटा'], 'what comes later is cut, the rest is shared anew');
    t.eq((await cells('.lab-heat')).map((r) => r.filter((c) => c.startsWith('×')).length), [4, 3, 2, 1, 0], 'crossed out in the whole table');
    await page.click('#lat-story-0');
    for (const v of [-3, 0, 3]) { await slide(page, '#lat-q0', v); t.eq((await cells('.lab-att')).map((r) => r[4]), ['1', 'कटा', 'कटा', 'कटा', 'कटा'], `the first word, query ${v}`); }
    for (const sel of ['#lat-q1', '#lat-mask-on']) {
      const near = await together(page, '#lat-story-0', '.lab-att', sel);
      t.ok(near.fits, `${sel}: ${JSON.stringify(near)}`);
    }
    await page.click('#lat-again');

    // Own numbers: the reference sum of the fixture, a decimal, a box without a number.
    await page.click('#lat-mode-own');
    t.eq([await page.locator('.lab-nums input').count(), await page.locator('#lat-q0').isVisible(), await page.locator('.lab-qkv').isVisible()], [18, false, false], 'boxes in place of the sliders');
    t.eq((await cells('.lab-att')).map((r) => r[4]), ['0.401', '0.401', '0.198'], 'the first token');
    await page.fill('#lat-k-3-1', '१.५');
    t.eq((await cells('.lab-att'))[2].slice(1, 3), ['1.5', '1.06'], 'a decimal in Devanagari digits');
    await page.fill('#lat-k-3-1', '');
    t.ok(/एक number चाहिए.*शब्द 3, Key, पहला number/.test(await status(page)), 'an empty box says so');
    t.eq((await cells('.lab-att'))[2][1], '1.5', 'and the number before it stays');
    await page.fill('#lat-k-3-1', '-2');
    t.eq([(await cells('.lab-att'))[2][1], (await status(page)).trim()], ['−2', ''], 'a minus');
    await page.setViewportSize({ width: 320, height: 568 });
    t.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 320, 'the boxes fit at 320 px');
    await page.click('#lat-again');
    t.eq([await page.inputValue('#lat-k-3-1'), await page.locator('#lat-again').isVisible()], ['0', false], 'the way back here too');
    await page.click('#lat-mode-story');
    t.eq(await who(), start[0], 'and the story is as it was');

    // Each side goes back alone: what was typed stays, a box without a number too, and the other way round.
    await page.click('#lat-mode-own');
    await page.fill('#lat-q-1-1', '7');
    await page.fill('#lat-v-3-2', '');
    await page.click('#lat-own-1');
    await page.click('#lat-mode-story');
    t.eq(await page.locator('#lat-again').isVisible(), false, 'the story has not changed');
    await page.click('#lat-story-2');
    t.ok((await hidden(page))[0].startsWith('“लाया”'), 'and is read out, whatever stands in the boxes');
    await page.click('#lat-again');
    t.eq([await who(), await page.locator('#lat-again').isVisible()], [start[0], false], 'the story goes back');
    await slide(page, '#lat-q0', 0);
    const changed = await who();
    await page.click('#lat-mode-own');
    t.eq([await page.inputValue('#lat-q-1-1'), await page.inputValue('#lat-v-3-2'), await page.locator('#lat-own-1').getAttribute('aria-pressed')], ['7', '', 'true'], 'the typed numbers are still there');
    t.ok(/शब्द 3, Value, दूसरा number/.test(await status(page)), 'and the empty box still says so');
    await page.click('#lat-again');
    t.eq([await page.inputValue('#lat-q-1-1'), await page.inputValue('#lat-v-3-2'), (await status(page)).trim()], ['1', '6', ''], 'the boxes go back');
    await page.click('#lat-mode-story');
    t.eq(await who(), changed, 'and leave the story alone');
  },
};

const diffusion = {
  name: 'labs-diffusion',
  viewport: { width: 390, height: 664 },
  async run(page, t) {
    await t.go('#lab-diffusion');
    await page.locator('#ldi-t').waitFor();
    await page.waitForFunction(() => document.querySelectorAll('.lab-pic canvas')[4].width > 60);
    const title = (i) => page.locator('.lab b').filter({ hasText: /^Step|^Noise ठीक|^अक्षर/ }).nth(i).textContent();
    const pictures = () => page.locator('.lab-pic canvas').evaluateAll((els) => els.map((el) => el.toDataURL()));
    const graph = () => page.locator('.lab-side canvas').evaluate((el) => el.toDataURL());
    /** How far two pictures are apart: the average difference of a grey, 0 to 255. */
    const apart = (a, b) => page.evaluate(async ([p, q]) => {
      const read = async (src) => { const im = new Image(); im.src = src; await im.decode(); const g = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height }).getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, im.width, im.height).data; };
      const [x, y] = [await read(p), await read(q)];
      return x.reduce((sum, v, i) => sum + Math.abs(v - y[i]), 0) / x.length;
    }, [a, b]);

    const open = [await title(0), await readouts(page), await pictures()];
    t.eq(open.slice(0, 2), ['Step 300: linear में noise ज़्यादा, अक्षर कम; cosine में अक्षर ज़्यादा, noise कम', ['0.63', '0.78', '0.89', '0.46']], 'when the page opens');
    const text = await lab(page).innerText();
    t.ok(text.includes('नया चित्र बनाते समय कोई असली चित्र छिपा नहीं होता'), 'a new picture is not dug out of the noise');
    t.ok(text.includes('यह network का वापसी का रास्ता नहीं है'), 'nor is the slider the way of a network');
    t.ok(!text.includes('भारी'), 'no word that can also mean “full of”');

    // Experiment 1: at step 0 both are the clean letter; at 700 linear has nearly lost it.
    await slide(page, '#ldi-t', 0);
    const [clean, clean2] = await pictures();
    t.eq([clean === clean2, await readouts(page)], [true, ['1', '0', '1', '0']], 'step 0');
    await slide(page, '#ldi-t', 700);
    t.eq([await title(0), await readouts(page)], ['Step 700: linear में अक्षर लगभग मिट चुका है; cosine में noise ज़्यादा, अक्षर कम', ['0.08', '>0.99', '0.45', '0.89']], 'step 700');
    t.ok((await hidden(page))[0].startsWith('Step 700'), 'read out');
    const near = await together(page, '.lab-pics', '#ldi-t', '.lab-chart > b');
    t.ok(near.fits, `experiment 1: ${JSON.stringify(near)}`);

    // Experiment 3: the way to a step does not matter. Other noise: other pictures, the same graph and numbers.
    const [first, curve, parts] = [await pictures(), await graph(), await readouts(page)];
    await slide(page, '#ldi-t', 1000);
    for (const v of [900, 100, 650, 700]) await slide(page, '#ldi-t', v);
    t.eq(await pictures(), first, 'step 700 again: the same pictures');
    await page.click('#ldi-noise');
    t.ok((await pictures())[0] !== first[0] && await graph() === curve && String(await readouts(page)) === String(parts), 'other noise');

    // Experiment 2, the way back: exact with the noise known; the same mistake is small early and ruins the letter late.
    t.eq([await title(1), (await apart((await pictures())[4], (await pictures())[4]))], ['Noise ठीक-ठीक पता है: अक्षर पूरा लौट आया', 0], 'nothing guessed wrong');
    await slide(page, '#ldi-t2', 100);
    t.eq(await page.inputValue('#ldi-t'), '100', 'both sliders are the same step');
    const exact = (await pictures())[4];
    await slide(page, '#ldi-miss', 0.1);
    const early = await apart(exact, (await pictures())[4]);
    t.eq(await title(1), 'अक्षर लगभग वैसा ही लौटा', 'step 100');
    await slide(page, '#ldi-t2', 800);
    const late = await apart(exact, (await pictures())[4]);
    t.eq(await title(1), 'अक्षर वापस नहीं आया', 'step 800');
    t.ok(early < 10 && late > 40, `off by ${early} and ${late} greys`);
    const both = await together(page, '.lab-pics3', '#ldi-t2', '#ldi-miss');
    t.ok(both.fits, `experiment 2: ${JSON.stringify(both)}`);

    await page.click('#ldi-again');
    t.eq([await title(0), await readouts(page), await pictures(), await page.locator('#ldi-again').isVisible(), await page.evaluate(() => document.activeElement.id)], [...open, false, 'ldi-t'], 'the way back to the first state');
  },
};

module.exports = [every, words, lineFit, threshold, softmax, vectors, kmeans, backprop, optimizers, conv, convFont, bigram, attention, diffusion, loading];
