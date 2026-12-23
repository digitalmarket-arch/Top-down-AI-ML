// Feeds every lab's `model` the inputs of tests/fixtures/labs-reference.json and compares with its outputs.
// Run: node --test tests/labs.test.mjs
// The fixture (and the rule behind each number) comes from: python3 tools/build-lab-fixtures.py
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const LABS = new URL('../site/js/labs/', import.meta.url);
const FIX = JSON.parse(fs.readFileSync(new URL('./fixtures/labs-reference.json', import.meta.url), 'utf8'));

/** Same numbers, up to `tol`. Goes into arrays and objects; `at` says where the difference is. */
function near(actual, expected, tol = 1e-6, at = 'value') {
  if (typeof expected === 'number') {
    assert.equal(typeof actual, 'number', `${at} is a number`);
    assert.ok(Math.abs(actual - expected) <= tol, `${at}: got ${actual}, expected ${expected}`);
    return;
  }
  if (Array.isArray(expected)) assert.equal(actual?.length, expected.length, `${at}: length`);
  for (const k of Object.keys(expected)) near(actual?.[k], expected[k], tol, `${at}.${k}`);
}
/** Exactly the same whole numbers; the lab may use a typed array. */
const same = (actual, expected, msg) => assert.deepEqual(Array.from(actual, (v) => (typeof v === 'number' ? v : Array.from(v))), expected, msg);
const zeros = (n) => Array.from({ length: n }, () => new Array(n).fill(0));

/** One check per lab: `m` is its `model`, `f` its part of the fixture, `file` the whole lab file. */
const CHECKS = {
  'lab-first-model'(m, f, file) {
    const chars = m.vocab(f.names);
    assert.deepEqual(chars, f.chars);
    const pairs = m.pairs(f.names, chars);
    const start = zeros(chars.length);
    let W = start;
    const losses = [];
    for (let i = 0; i < 400; i++) { const r = m.step(W, pairs, f.lr); losses.push(r.loss); W = r.W; }
    for (const [n, loss] of f.loss_before_step) near(losses[n], loss, 1e-6, `loss before step ${n}`);
    assert.deepEqual(start, zeros(chars.length), 'step() leaves the table it was given alone');

    // The built-in names, and what the learner is told about them.
    const { NAMES } = file;
    assert.equal(NAMES.length, 200);
    assert.equal(new Set(NAMES).size, NAMES.length, 'no name twice');
    for (const n of NAMES) assert.match(n, /^[a-z]{3,10}$/);

    // sample(): follows the table, stops at the end mark, and is cut at the longest length.
    const only = zeros(4); // . a n u : always writes "anu"
    only[0][1] = only[1][2] = only[2][3] = only[3][0] = 1000;
    assert.deepEqual(m.sample(only, f.chars, () => 0.5), { name: 'anu', cut: false });
    only[3][0] = 0; only[3][1] = 1000; // now it never ends
    const endless = m.sample(only, f.chars, () => 0.5);
    assert.equal(endless.cut, true);
    assert.equal(endless.name, 'anuanuanua');
  },

  'lab-tokenizer'(m, f) {
    for (const c of f.utf8) {
      same(m.utf8(c.text), c.bytes, `bytes of ${c.text}`);
      same(m.codePoints(c.text), c.codePoints, `code points of ${c.text}`);
    }
    for (const c of f.bpe) {
      const r = m.bpeTrain(m.utf8(c.text), c.merges);
      same(r.table, c.table, `merges of ${c.text}`);
      same(r.ids, c.ids, `ids of ${c.text}`);
      same(r.ids.flatMap((id) => m.bytesOf(id, r.table)), m.utf8(c.text), `the tokens of ${c.text} still hold every byte`);
    }
    // Clusters: with the browser's own Intl.Segmenter, and with the fallback for a browser that has none.
    for (const c of f.graphemes) {
      assert.equal(m.graphemes(c.text).length, c.count, `clusters of ${c.text}`);
      assert.equal(m.graphemes(c.text, null).length, c.count, `clusters of ${c.text}, fallback`);
    }
    assert.deepEqual(m.graphemes('क्षत्रिय AI', null), ['क्ष', 'त्रि', 'य', ' ', 'A', 'I']);
    assert.deepEqual(m.graphemes('', null), []);

    // nextPair(): the pair that the next merge takes, and how often it is there.
    assert.deepEqual(m.nextPair([1, 2, 3, 1, 2]), { pair: [1, 2], count: 2 });
    assert.deepEqual(m.nextPair([5, 6, 7]), { pair: [5, 6], count: 1 }, 'a tie goes to the first');
    assert.equal(m.nextPair([5]), null);

    // pieces(): whole characters as text, bytes of a cut character as numbers.
    assert.deepEqual(m.pieces(m.utf8('त्र')), ['त्र']);
    assert.deepEqual(m.pieces([...m.utf8('A्'), 224, 164]), ['A्', 224, 164]);
    assert.deepEqual(m.pieces([141, 224, 164, 183]), [141, 'ष']);
  },

  'lab-pixels'(m, f) {
    near(m.stats(f.gray), { mean: f.mean, min: f.min, max: f.max });
    same(m.threshold(f.gray, f.threshold.t), f.threshold.out);

    // shrink(): every pixel is the average of the square that it covers.
    same(m.shrink([0, 0, 255, 255, 0, 0, 255, 255, 0, 255, 0, 0, 0, 0, 0, 0], 4, 2), [0, 255, 64, 0]);
  },

  'lab-overfit'(m, f) {
    f.fits.forEach((fit, i) => {
      const co = m.polyfit(fit.xs, fit.ys, fit.degree);
      near(co, fit.coeffs, 1e-6, `fit ${i}: coeffs`);
      near(m.mse(fit.xs, fit.ys, co), fit.mse, 1e-6, `fit ${i}: mse`);
      const x = 1.5;
      near(m.polyval(co, x), fit.coeffs.reduce((sum, a, k) => sum + a * x ** k, 0), 1e-6, `fit ${i}: polyval`);
    });
  },

  'lab-neuron'(m, f) {
    for (const [z, y] of f.sigmoid) near(m.sigmoid(z), y, 1e-6, `sigmoid(${z})`);
    f.out.forEach((c, i) => near(m.out(c.w, c.b, c.x), c.y, 1e-6, `case ${i}`));
  },

  'lab-nn-playground'(m, f) {
    near(m.forward(f.net, f.X), { hidden: f.hidden, p: f.p }, 1e-6, 'forward');
    const r = m.lossGrads(f.net, f.X, f.y);
    near(r, { loss: f.loss, grads: f.grads }, 1e-6, 'lossGrads');
    near(m.lossGrads(m.sgdStep(f.net, r.grads, f.lr), f.X, f.y).loss, f.loss_after_one_step, 1e-6, 'loss after one step');
  },
};

const built = fs.readdirSync(LABS).filter((n) => /^lab-.*\.js$/.test(n)).map((n) => n.slice(0, -3));

for (const [id, check] of Object.entries(CHECKS)) {
  test(id, { skip: built.includes(id) ? false : 'not built yet' }, async () => {
    const file = await import(new URL(`${id}.js`, LABS)); // no DOM here: an import that needs one fails
    assert.equal(typeof file.mount, 'function', 'exports mount(root, ctx)');
    check(file.model, FIX[id], file);
  });
}

/**
 * Mounts a lab on a stand-in for the kit, without a browser: elements only hold what they were given and nothing is
 * drawn. Returns the buttons and sliders by id, `finish()` (runs the animation to its end) and `text(part)` (what the
 * visible element holding `part` says).
 */
function mountPlain(mount) {
  const all = [], byId = {}, loops = [];
  const el = (attrs = {}) => {
    const e = { hidden: false, textContent: '', ...attrs, dataset: {}, style: {}, append() {}, setAttribute() {}, addEventListener() {} };
    all.push(e);
    return e;
  };
  const control = (id, api) => (byId[id] = api);
  mount(el(), {
    h: (tag, attrs) => el({ ...attrs, textContent: attrs?.text ?? '' }),
    clear: (e) => e,
    hero: false, reduced: false,
    caption: (text) => el({ textContent: text }),
    button: (text, onclick, { id }) => control(id, el({ textContent: text, click: onclick })),
    slider: ({ id, oninput }) => control(id, { el: el(), move: oninput }),
    readout: () => ({ el: el(), set() {} }),
    canvas: () => ({ el: el(), canvas: el(), redraw() {}, size: () => [600, 240], toLocal: () => [0, 0] }),
    controls: () => el(), readouts: () => el(), tryThis: () => el(),
    loop(fn) { const l = { running: false, start() { l.running = true; }, stop() { l.running = false; }, fn }; loops.push(l); return l; },
    rng: () => Math.random,
  });
  return {
    ...byId,
    finish() { for (const l of loops) for (let i = 0; l.running; i++) { assert.ok(i < 5000, 'the animation ends'); l.fn(50); } },
    text: (part) => all.find((e) => !e.hidden && e.textContent.includes(part))?.textContent,
  };
}

test('lab-first-model: the grey line tells how many names its own run read', async () => {
  const { mount } = await import(new URL('lab-first-model.js', LABS));
  const train = (lab) => { lab['lfm-train'].click(); lab.finish(); };
  // The slider jumps (a click or Home), or passes every value on the way (a drag).
  for (const way of [[10], [190, 100, 10]]) {
    const lab = mountPlain(mount);
    train(lab);
    for (const v of way) lab['lfm-count'].move(v);
    assert.match(lab.text('पिछली training'), /200 नामों पर.* loss 1\.97 /);
    train(lab); // 10 names
    assert.match(lab.text('पिछली training'), /200 नामों पर.* loss 1\.97 /);
    lab['lfm-count'].move(200);
    assert.match(lab.text('पिछली training'), / 10 नामों पर.* loss 1\.15 /);
    train(lab); // 200 names, then once more from the start with the same names
    lab['lfm-train'].click();
    assert.match(lab.text('पिछली training'), /200 नामों पर.* loss 1\.97 /);
  }
});

test('every lab file has a check here', () => {
  assert.deepEqual(built.filter((id) => !CHECKS[id]), []);
});
