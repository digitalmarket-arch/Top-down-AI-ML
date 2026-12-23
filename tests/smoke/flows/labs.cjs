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
    await page.click('#lkm-start-good');
    for (const k of [4, 2, 3, 5, 6]) { await slide(page, '#lkm-k', k); await page.click('#lkm-run'); }
    t.ok((await text()).includes('k = 4 के बाद वह बहुत कम घटता है'), 'all five: the elbow');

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

module.exports = [every, words, softmax, vectors, kmeans, loading];
