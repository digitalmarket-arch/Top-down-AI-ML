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
/** The kit's ctx.rng, so that a check sees the same built-in points as the learner. */
const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** The letter प as lab-pixels reads it, 16 rows of 16 numbers, in the font of the page and in the one that stood in for it here. */
const PA = {
  'Anek Devanagari': `00000000000000000000000000000000 00abbbbbbbbbbbbbbbbbbbbbbbbb8e00 00d8ffffffffffffffffffffffffd300 00304fffffa63c3c3c3cdaffdc3c3400
    000019ffff8b00000000cfffd1000000 000019ffff8b00000000cfffd1000000 000019ffff8b00000000cfffd1000000 000018ffff9000000000cfffd1000000
    000009feffc300000013f0ffd1000000 000000ceffffa65e6dd6f7ffd1000000 0000004efdffffffffbbcfffd1000000 0000000042b1dad49310cfffd1000000
    00000000000000000000cfffd1000000 00000000000000000000cfffd1000000 00000000000000000000a5cba7000000 00000000000000000000000000000000`,
  fallback: `00000000000000000000000000000000 00009fcfcfcfcfcfcfcfcfcfcf870000 0000c4ffffffffffffffffffffa60000 000056cdffc5707070a3ffec70490000
    000000a5ff980000005cffdd00000000 000000a5ff980000005cffdd00000000 000000a5ff980000005cffdd00000000 000000a5ff990000005cffdd00000000
    00000093ffd10d000eadffdd00000000 00000037fdffefcbf2ffffdd00000000 000000005ef4ffffffffffdd00000000 000000000015607b6573ffdd00000000
    0000000000000000005cffdd00000000 0000000000000000005cffdd00000000 0000000000000000005cffdd00000000 00000000000000000006100e00000000`,
};

/** One check per lab: `m` is its `model`, `f` its part of the fixture, `file` the whole lab file. */
/** The number that a page writes as `words` is `value`, rounded to the decimals that it shows. */
const wrote = (words, value, msg) => {
  const v = Number(words.replace(/[,₹%]/g, '').replace('−', '-')), nd = (words.split('.')[1] || '').length;
  assert.ok(words !== '' && Math.abs(v - value) <= 0.5 * 10 ** -nd + 1e-9, `${words} should be ${value}: ${msg}`);
};
/** The same for a number that carries “≈” where it was rounded to 0 or 1: it must be near, and not it. */
const wroteNear = (words, value, msg) => {
  wrote(words.replace('≈', ''), value, msg);
  if (words.startsWith('≈')) assert.ok(Number(words.replace('≈', '').replace('−', '-')) !== value || Math.abs(value) === 1, msg);
};
/** The groups of `re` in `text`; the test fails if it does not match. */
const read = (text, re, msg) => { const g = text.match(re); assert.ok(g, `${re} not found: ${msg}`); return g.slice(1); };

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

    // partOf(): is this token only a part of a character? Then the page says what its numbers are.
    const word = m.bpeTrain(m.utf8('कककक'), 2); // 224 164 → 256, then 256 149 → 257
    assert.deepEqual([224, 256, 257].map((id) => m.partOf(id, word.table)), [true, true, false]);
    assert.deepEqual(m.utf8('AI 25').map((id) => m.partOf(id, [])), [false, false, false, false, false], 'English and digits have one byte each');
  },

  'lab-pixels'(m, f) {
    near(m.stats(f.gray), { mean: f.mean, min: f.min, max: f.max });
    same(m.threshold(f.gray, f.threshold.t), f.threshold.out);

    // shrink(): every pixel is the average of the square that it covers.
    same(m.shrink([0, 0, 255, 255, 0, 0, 255, 255, 0, 255, 0, 0, 0, 0, 0, 0], 4, 2), [0, 255, 64, 0]);
  },

  'lab-overfit'(m, f, file) {
    f.fits.forEach((fit, i) => {
      const co = m.polyfit(fit.xs, fit.ys, fit.degree);
      near(co, fit.coeffs, 1e-6, `fit ${i}: coeffs`);
      near(m.mse(fit.xs, fit.ys, co), fit.mse, 1e-6, `fit ${i}: mse`);
      const x = 1.5;
      near(m.polyval(co, x), fit.coeffs.reduce((sum, a, k) => sum + a * x ** k, 0), 1e-6, `fit ${i}: polyval`);
    });

    // The built-in points, for the first 20 sets that the learner can meet.
    for (let set = 0; set < 20; set++) {
      const { few, many, held } = m.sales(rng(file.FIRST_SET + set));
      assert.deepEqual([few.xs.length, many.xs.length, held.xs.length], [12, 40, 12]);
      assert.deepEqual(many.xs.slice(0, 12), few.xs, 'the 40 points are the 12 and 28 more');
      const small = m.errors(few, held, 11), large = m.errors(many, held, 11);
      small.forEach((r, i) => { if (i) assert.ok(r.train <= small[i - 1].train + 1e-6, `set ${set}: training error does not rise at degree ${r.degree}`); });
      near(small[10].train, 0, 1e-6, `set ${set}: degree 11 goes through all 12 points`);
      assert.ok(large[10].train > 1, `set ${set}: it cannot go through 40`);
      assert.ok(Math.min(...large.slice(3).map((r) => r.held)) < large[0].held / 1.5, `set ${set}: a straight line is too stiff`);

      // The heading: a curve that goes through all its points is never praised, however small its validation error is.
      const said = (rows) => { const best = rows.reduce((a, r) => (r.held < a.held ? r : a)); return rows.map((r) => m.state(r, best)); };
      assert.ok(['wild', 'lucky'].includes(said(small)[10]), `set ${set}: degree 11 learned the 12 points by heart, not ${said(small)[10]}`);
      assert.equal(said(large)[10], 'good', `set ${set}: with 40 points it did not`);
      for (const rows of [small, large]) said(rows).forEach((state, i) => {
        assert.equal(state === 'stiff', i < 3, `set ${set}: degree ${i + 1} is ${state}`);
        if (state === 'good') assert.ok(rows[i].held <= 1.3 * Math.min(...rows.map((r) => r.held)), `set ${set}: degree ${i + 1} is not among the best`);
      });
    }
    const row = (degree, train, held) => ({ degree, train, held });
    assert.equal(m.state(row(5, 3.5, 5.2), row(4, 3.7, 5)), 'good');
    assert.equal(m.state(row(9, 0.1, 5), row(9, 0.1, 5)), 'lucky', 'the smallest validation error, but learned by heart');
    assert.equal(m.state(row(4, 5, 8), row(7, 4, 5)), 'close', 'below the best degree, and clearly worse than it');
    assert.equal(m.state(row(9, 2.5, 8), row(4, 4, 5)), 'wild');
    // What the page says about the first set: validation error falls, then rises; more points bring it down again.
    const { few, many, held } = m.sales(rng(file.FIRST_SET));
    const at = m.errors(few, held, 11).map((r) => r.held);
    const best = at.indexOf(Math.min(...at)) + 1;
    assert.ok(best >= 3 && best <= 7, `best degree ${best}`);
    assert.ok(at[0] > 2 * at[best - 1] && at[10] > 2 * at[best - 1], `U shape: ${at}`);
    assert.ok(m.errors(many, held, 11)[10].held < at[10] / 2);
  },

  'lab-line-fit'(m, f, file) {
    // The fixture: three steps from (0, 0), each with the gradients that it used.
    near(m.mse(f.pts, f.start.m, f.start.c), f.start.mse, 1e-6, 'mse at the start');
    near(m.grad(f.pts, f.start.m, f.start.c), f.start.grad, 1e-6, 'gradients at the start');
    let at = [f.start.m, f.start.c];
    f.steps.forEach((s, i) => {
      near(m.grad(f.pts, ...at), s.grad, 1e-6, `step ${i}: gradients`);
      at = m.gdStep(f.pts, ...at, f.lr);
      near(at, [s.m, s.c], 1e-6, `step ${i}: m and c`);
      near(m.mse(f.pts, ...at), s.mse, 1e-6, `step ${i}: mse`);
    });
    // best(): no place around it is lower, and the gradients there are 0.
    const { MONTHS, RATES, FROM, RUN, LIMIT, SLIDERS } = file;
    const best = m.best(MONTHS);
    near(m.grad(MONTHS, best.m, best.c), [0, 0], 1e-9, 'gradients at the best line');
    for (const [dm, dc] of [[0.01, 0], [-0.01, 0], [0, 0.01], [0, -0.01]]) assert.ok(m.mse(MONTHS, best.m + dm, best.c + dc) > best.loss);
    // Its limit parts the learning rates that arrive from those that run away.
    for (const [rate, away] of [[0.99 * best.limit, false], [1.01 * best.limit, true]]) {
      let line = FROM;
      for (let i = 0; i < 2000; i++) line = m.gdStep(MONTHS, ...line, rate);
      assert.equal(m.mse(MONTHS, ...line) > LIMIT, away, `rate ${rate}`);
    }

    /** One run from a start: the lines, the losses, and what the page says after every step. */
    const run = (from, rate, steps) => {
      const lines = [from], losses = [m.mse(MONTHS, ...from)], said = [m.tell({ m: from[0], c: from[1], losses, rate }, best)];
      for (let i = 0; i < steps && losses.at(-1) <= LIMIT; i++) {
        const line = m.gdStep(MONTHS, ...lines.at(-1), rate);
        lines.push(line);
        losses.push(m.mse(MONTHS, ...line));
        said.push(m.tell({ m: line[0], c: line[1], losses, rate }, best));
      }
      return { line: lines.at(-1), lines, losses, said };
    };
    const [small, good, large] = RATES;

    // From the first line: what the three learning rates are there to show.
    const start = m.mse(MONTHS, ...FROM);
    const slow = run(FROM, small, RUN), fine = run(FROM, good, RUN), wild = run(FROM, large, RUN);
    assert.ok(fine.losses.at(-1) < 1.2 * best.loss, `good: ${fine.losses.at(-1)}`);
    assert.ok(slow.losses.at(-1) < start / 2 && slow.losses.at(-1) > 2.5 * best.loss, `too small: falls, but is far from done: ${slow.losses.at(-1)}`);
    assert.ok(wild.losses.at(-1) > LIMIT && wild.losses.length < 30, `too large: runs away in ${wild.losses.length} steps`);
    assert.ok(run(FROM, good, 4 * RUN).losses.at(-1) - best.loss < 0.005, 'the good one arrives when it goes on');
    // The slope learns fast and the intercept slowly.
    const early = run(FROM, good, 10).line;
    assert.ok(Math.abs(early[0] - best.m) < 0.5 * Math.abs(FROM[0] - best.m), 'after 10 steps m has done more than half of its way');
    assert.ok(Math.abs(early[1] - best.c) > 0.9 * Math.abs(FROM[1] - best.c), 'and c nearly nothing');

    // What the page says, from starts all over the sliders: every sentence, number and direction is read back and compared.
    const N = '(−?[\\d,.]*\\d)', least = `इन points पर किसी सीधी रेखा का loss ${N} से कम नहीं हो सकता`;
    const check = (from, rate, steps) => {
      const { lines, losses, said } = run(from, rate, steps), name = `from ${from}, rate ${rate}`;
      const move = (n) => Math.hypot(lines[n][0] - lines[n - 1][0], lines[n][1] - lines[n - 1][1]);
      said.forEach(({ kind, title, text }, n) => {
        const now = losses[n], prev = losses[n - 1], gap = now - best.loss, msg = `${name}, step ${n} (${prev} → ${now}): ${kind}: ${title} ${text}`;
        const part = (prev - now) / (prev - best.loss); // of the way that was left
        assert.doesNotMatch(title + text, /NaN|undefined|Infinity|null|-\d/, msg);
        assert.equal(kind, !n ? 'hand' : now > LIMIT ? 'broken' : rate === large && now > prev ? 'worse'
          : rate !== large && now.toFixed(2) === best.loss.toFixed(2) ? 'floor' : 'falls', msg);
        if (kind === 'hand' || kind === 'falls') {
          assert.equal(title, gap < 0.05 ? 'रेखा सबसे अच्छी जगह के पास है' : now < 2 * best.loss ? 'रेखा points के क़रीब है' : 'रेखा points से दूर है', msg);
        }
        if (kind === 'hand') {
          const [loss, miss, again, rest] = read(text, new RegExp(`^Loss ${N} है, यानी रेखा आम तौर पर लगभग ${N} leads से चूकती है \\(${N} का वर्गमूल\\)। (.*)$`), msg);
          wrote(loss, now, msg); wrote(miss, Math.sqrt(now), msg); wrote(again, now, msg);
          if (gap < 0.05) wrote(read(rest, new RegExp(`^${least}, क्योंकि points खुद एक सीध में नहीं हैं।$`), msg)[0], best.loss, msg);
          else assert.match(rest, /^Sliders से रेखा को points के पास लाइए, या “एक कदम” दबाइए।$/, msg);
        } else if (kind === 'broken') {
          const [count, first, last, at] = read(text, new RegExp(`^(\\d+) कदम में loss ${N} से ${N} पर पहुँच गया, .* Learning rate ${N} पर हर कदम इतना लंबा है`), msg);
          assert.deepEqual([Number(count), Number(at)], [n, rate], msg);
          wrote(first, losses[0], msg); wrote(last, now, msg);
        } else if (kind === 'worse') {
          assert.match(title, /loss बढ़ गया/, msg);
          const [was, is] = read(text, new RegExp(`^पिछले कदम पर loss ${N} था, अब ${N} है। कदम इतना लंबा था`), msg);
          wrote(was, prev, msg); wrote(is, now, msg);
          assert.notEqual(was, is, `a rise can be seen in the numbers: ${msg}`);
        } else if (kind === 'floor') {
          const [count, loss, low] = read(text, new RegExp(`^(\\d+) कदम बाद loss ${N} है। ${least}। वह 0 नहीं हुआ`), msg);
          assert.equal(Number(count), n, msg);
          wrote(loss, now, msg); wrote(low, best.loss, msg);
        } else {
          const [count, first, last, low, rest] = read(text, new RegExp(`^(\\d+) कदम में loss ${N} से घटकर ${N} हुआ। ${least}।(.*)$`), msg);
          assert.equal(Number(count), n, msg);
          wrote(first, losses[0], msg); wrote(last, now, msg); wrote(low, best.loss, msg);
          assert.ok(now < prev && now < losses[0] && first !== last, `it falls, and the numbers show it: ${msg}`);
          // At a rate that will run away again, no word more. Else a word on small steps, where the last one was small.
          if (rate === large || part >= 0.03) assert.equal(rest, '', msg);
          else if (rate === small) {
            const [share] = read(rest, /^ Learning rate बहुत छोटा है: पिछले कदम ने बचे हुए रास्ते का सिर्फ़ (1% से भी कम|लगभग \d+%) तय किया।$/, msg);
            if (share === '1% से भी कम') assert.ok(part < 0.01, msg); else wrote(share.replace('लगभग ', ''), 100 * part, msg);
          } else {
            const [how, ...at] = read(rest, new RegExp(`^ (अब कदम छोटे हो गए हैं|यह कदम छोटा था)। m ${N} है और c ${N}; सबसे कम loss m = ${N} और c = ${N} पर है।$`), msg);
            assert.equal(how === 'अब कदम छोटे हो गए हैं', n > 1, msg);
            if (n > 1) assert.ok(move(n) < move(n - 1), `the last step is shorter than the one before: ${msg}`);
            [...lines[n], best.m, best.c].forEach((v, i) => wrote(at[i], v, msg));
          }
        }
      });
      return losses;
    };
    const [[mLo, mHi], [cLo, cHi]] = SLIDERS;
    const starts = [FROM, [3.1, 6.3], [3.1, 6.2], [3.2, 6], [3.2, 5.9], [2.7, 8], [2, 10.8]];
    // A line that a long good run has left just above the smallest loss: there the large rate brings the loss down first.
    check(run(FROM, good, 5 * RUN).lines.find((line) => m.mse(MONTHS, ...line).toFixed(2) === '2.81'), large, 3 * RUN);
    for (let i = 0; i <= 5; i++) for (let k = 0; k <= 5; k++) starts.push([mLo + ((mHi - mLo) * i) / 5, cLo + ((cHi - cLo) * k) / 5]);
    for (const from of starts) for (const rate of RATES) {
      const losses = check(from, rate, 2 * RUN), name = `from ${from}, rate ${rate}`;
      assert.ok(losses[0] < LIMIT, `${name}: no line of the sliders counts as run away`);
      assert.ok(rate !== large || losses.at(-1) > LIMIT, `${name}: this rate runs away from everywhere, also from the best line`);
      assert.ok(rate === large || losses.at(-1) < losses[0] + 1e-9, `${name}: the others never`);
    }
    // The last item of “try this”: from every line of the sliders with a loss below 3.5, the large rate runs away in one long run.
    let close = 0;
    for (let a = 10 * mLo; a <= 10 * mHi; a++) for (let b = 10 * cLo; b <= 10 * cHi; b++) {
      if (m.mse(MONTHS, a / 10, b / 10) >= 3.5) continue;
      close++;
      assert.ok(check([a / 10, b / 10], large, RUN).at(-1) > LIMIT, `from ${a / 10}, ${b / 10}`);
    }
    assert.ok(close > 50, `such a line is found without much searching: ${close}`);

    // The names in the picture of the losses, for the comparison that “try this” asks for: each stands free, at its own curve.
    for (const [width, height] of [[202, 132], [272, 132], [407, 162]]) for (const order of [[large, good, small], [small, good, large], [large, small, good]]) {
      const box = { x0: 38, x1: 38 + width, y1: 24, y0: 24 + height }, Y = (v) => box.y0 - (v / 100) * height;
      const curves = order.map((rate) => {
        const all = run(FROM, rate, RUN).losses, out = all.findIndex((v) => v > 100), line = (out > 0 ? all.slice(0, out) : all).map((v, n) => [box.x0 + (n / RUN) * width, Y(v)]);
        if (out > 0) line.push([box.x0 + (out / RUN) * width, box.y1]);
        return { line, w: rate === good ? 29 : 45 };
      });
      const places = file.namePlaces(curves, box, Y(best.loss));
      const away = ({ x, y }, w, line) => {
        let d = Infinity;
        for (let i = 1; i < line.length; i++) for (let k = 0; k <= 40; k++) {
          const px = line[i - 1][0] + ((line[i][0] - line[i - 1][0]) * k) / 40, py = line[i - 1][1] + ((line[i][1] - line[i - 1][1]) * k) / 40;
          d = Math.min(d, Math.hypot(Math.max(x - px, 0, px - x - w), Math.max(y - py, 0, py - y - 12)));
        }
        return d;
      };
      places.forEach((p, i) => {
        const msg = `${width} px, order ${order}, name ${order[i]} at ${p.x}, ${p.y}`;
        const d = curves.map((c) => away(p, curves[i].w, c.line));
        assert.ok(d[i] >= 3 && d[i] < 13, `${msg}: next to its own curve, ${d[i]}`);
        d.forEach((v, k) => { if (k !== i) assert.ok(v > 1.8 * d[i], `${msg}: clearly further from ${order[k]}, ${d}`); });
        assert.ok(p.x >= box.x0 && p.x + curves[i].w <= box.x1 + 1 && p.y >= box.y1 && p.y + 12 <= box.y0, `${msg}: inside`);
        places.forEach((q, k) => { if (k < i) assert.ok(p.x > q.x + curves[k].w || q.x > p.x + curves[i].w || Math.abs(p.y - q.y) >= 12, `${msg}: not on another name`); });
      });
    }
    // Which way a gradient pushes the line.
    assert.match(m.push('m', -3), /^Minus .*m बढ़ेगा/);
    assert.match(m.push('m', 3), /^Plus .*m घटेगा/);
    assert.match(m.push('c', -3), /^Minus .*c बढ़ेगा.*ऊपर/);
    assert.match(m.push('c', 3), /^Plus .*c घटेगा.*नीचे/);
    assert.match(m.push('c', -0.004), /^लगभग 0/, 'shown as 0.00');
  },

  'lab-threshold'(m, f, file) {
    for (const c of f.cases) {
      const cm = m.confusion(f.scores, f.labels, c.t);
      assert.deepEqual(cm, c.cm, `threshold ${c.t}`);
      near(m.metrics(cm), { precision: c.precision, recall: c.recall, accuracy: c.accuracy }, 1e-6, `threshold ${c.t}`);
      assert.equal(m.profit(cm, f.gain, f.cost), c.profit);
    }
    assert.deepEqual(m.metrics({ tp: 0, fp: 0, fn: 2, tn: 8 }), { precision: null, recall: 0, accuracy: 0.8 }, 'nobody called: 0/0 is no number');
    assert.equal(m.metrics({ tp: 0, fp: 3, fn: 0, tn: 1 }).recall, null, 'no customer at all: the same');

    // The built-in leads.
    const { SCORES, LABELS, START, COST, GAIN } = file;
    assert.equal(SCORES.length, 60);
    assert.equal(LABELS.length, 60);
    assert.equal(LABELS.filter((y) => y === 1).length, 9);
    for (const v of SCORES) assert.ok(v > 0 && v < 1 && v === Math.round(v * 100) / 100, `${v} has two decimals`);
    const TS = Array.from({ length: 101 }, (_, i) => i / 100);
    const at = (t) => m.confusion(SCORES, LABELS, t);
    assert.deepEqual(at(0), { tp: 9, fp: 51, fn: 0, tn: 0 }, 'threshold 0 calls everybody');
    assert.deepEqual(at(1), { tp: 0, fp: 0, fn: 9, tn: 51 }, 'threshold 1 calls nobody');

    // The best threshold depends on the money, and moves the way the lab lets the learner find out.
    const best = (cost, gain) => m.best(SCORES, LABELS, gain, cost);
    const [cheap, usual, dear, poor] = [best(40, 2000), best(START.cost, START.gain), best(500, 2000), best(START.cost, 500)];
    assert.ok(cheap.to < usual.from - 0.05 && usual.to < dear.from - 0.2 && usual.to < poor.from - 0.2, JSON.stringify([cheap, usual, dear, poor]));
    const start = m.profit(at(START.t), START.gain, START.cost);
    assert.ok(start > 0 && start < usual.profit, 'it opens with a profit that can be improved');
    // Accuracy misleads: the best threshold is far less accurate than calling nobody.
    assert.ok(m.metrics(at(usual.to)).accuracy < m.metrics(at(1)).accuracy - 0.1);

    // Over all thresholds and much of the money: the best is the best, and every sentence agrees with the numbers.
    for (const cost of [COST[0], 40, 150, 330, 500, COST[1]]) for (const gain of [GAIN[0], 600, 1000, 2000, GAIN[1]]) {
      const top = best(cost, gain);
      const profits = TS.map((t) => m.profit(at(t), gain, cost));
      assert.equal(top.profit, Math.max(...profits), `cost ${cost}, gain ${gain}`);
      TS.forEach((t, i) => {
        if (t >= top.from && t <= top.to) assert.equal(profits[i], top.profit, `${t} is one of the best`);
        if (t > top.to) assert.ok(profits[i] < top.profit, 'a tie goes to fewer calls');
        const cm = at(t), calls = cm.tp + cm.fp, now = profits[i];
        const { title, text, accuracy } = m.tell(SCORES, LABELS, t, gain, cost);
        const msg = `threshold ${t}, cost ${cost}, gain ${gain}: ${JSON.stringify(cm)}, ${now}, best ${JSON.stringify(top)}\n${title}\n${text}\n${accuracy}`;
        assert.doesNotMatch(title + text + accuracy, /NaN|undefined|Infinity|null|-\d|(^|[^\d,])0 (calls|leads|customer|बार)/, msg);
        const [money, count] = read(title, /^(.+?): (.+)$/, msg);
        /** What a sum of money is called, and that the amount is right. */
        const sum = (words) => (now ? wrote(read(words, now > 0 ? /^नफ़ा (₹[\d,]+)$/ : /^नुक़सान (₹[\d,]+)$/, msg)[0], Math.abs(now), msg) : assert.match(words, /^(न नफ़ा, न नुक़सान|नफ़ा ₹0)$/, msg));
        sum(money);
        if (!calls) {
          assert.equal(count, 'एक भी call नहीं', msg);
          const [highest, missed] = read(text, /^Threshold सबसे ऊँचे score \(([\d.]+)\) से ऊपर है, इसलिए किसी को call नहीं किया। .* सारे (\d+) customer छूट गए। /, msg);
          assert.deepEqual([Number(highest), Number(missed)], [Math.max(...SCORES), 9], msg);
        } else {
          assert.deepEqual(read(count, /^(\d+) calls?, (\d+) customer$/, msg).map(Number), [calls, cm.tp], msg);
          const [who, won, wasted, missed] = read(text, /^(.+?) को call किया: (\d+) customer (?:बने|बना), (एक भी call बेकार नहीं|\d+ calls? बेकार) (?:गईं|गई)। (कोई customer नहीं छूटा|\d+ customer छूट (?:गए|गया))। /, msg);
          assert.deepEqual([Number(who.match(/(\d+) leads?$/)[1]), Number(won), parseInt(wasted) || 0, parseInt(missed) || 0], [calls, cm.tp, cm.fp, cm.fn], msg);
          assert.equal(/^Threshold इतना नीचे है कि सारे/.test(who), calls === 60, msg);
        }
        // The way to the best threshold: how many calls and customers, and in which direction. Worked out here, not by the lab.
        const most = Math.max(...profits), there = at(TS[profits.lastIndexOf(most)]);
        if (!most) assert.match(text, /इन दामों पर किसी भी threshold पर नफ़ा नहीं बनता। सबसे अच्छा नतीजा ₹0 है, यानी call न करना।$/, msg);
        else if (now === most) assert.match(text, /इन दामों पर इससे ज़्यादा नफ़ा किसी और threshold पर नहीं।$/, msg);
        else {
          const [profit, from, to, k, kWay, j] = read(text, /सबसे ज़्यादा नफ़ा (₹[\d,]+) है, threshold ([\d.]+)(?: से ([\d.]+))? पर: वहाँ (\d+) calls? (ज़्यादा|कम) (?:हैं|है) और customer (उतने ही|\d+ (?:ज़्यादा|कम))।$/, msg);
          wrote(profit, most, msg);
          const same = TS.filter((v) => { const o = at(v); return o.tp === there.tp && o.fp === there.fp; });
          assert.deepEqual([Number(from), Number(to || from)], [same[0], same.at(-1)], msg);
          const way = (words) => (words === 'उतने ही' ? 0 : parseInt(words) * (/ज़्यादा/.test(words) ? 1 : -1));
          assert.deepEqual([way(`${k} ${kWay}`), way(j)], [there.tp + there.fp - calls, there.tp - cm.tp], msg);
        }
        // Accuracy next to calling nobody; it is called misleading only where it is.
        const right = cm.tp + cm.tn;
        const [nobody, all, no, rest] = read(accuracy, /^किसी को call न करें, तब भी accuracy (\d+%) रहती है, क्योंकि (\d+) में से (\d+) leads वैसे भी customer नहीं बने। (.*)$/, msg);
        wrote(nobody, 85, msg);
        assert.deepEqual([all, no], ['60', '51'], msg);
        if (!calls) assert.match(rest, /^अभी यही हो रहा है: .* customer एक भी नहीं मिला।$/, msg);
        else {
          const [share, next, but, worth] = read(rest, /^अभी accuracy (\d+%) है, यानी (उससे कम|उससे ज़्यादा|उतनी ही), (फिर भी|और) (.+) है।$/, msg);
          wrote(share, (100 * right) / 60, msg);
          assert.equal(next, right < 51 ? 'उससे कम' : right > 51 ? 'उससे ज़्यादा' : 'उतनी ही', msg);
          assert.equal(but === 'फिर भी', right <= 51 && now > 0, msg);
          sum(worth);
        }
      });
    }

    // Marks in one row never cover each other, and stay at their own score.
    const xs = SCORES.map((v) => v * 200), levels = file.stack(xs, 11);
    xs.forEach((x, i) => xs.forEach((x2, j) => { if (i < j && levels[i] === levels[j]) assert.ok(Math.abs(x - x2) >= 11); }));
  },

  'lab-neuron'(m, f, file) {
    for (const [z, y] of f.sigmoid) near(m.sigmoid(z), y, 1e-6, `sigmoid(${z})`);
    f.out.forEach((c, i) => near(m.out(c.w, c.b, c.x), c.y, 1e-6, `case ${i}`));
    assert.equal(m.sigmoid(-1000), 0);
    assert.equal(m.sigmoid(1000), 1);

    // z(): what the page writes out, with 2 decimals. A mango on the boundary has y = 0.5, not a hair less.
    const chosen = [4.8, 8.6]; // the mango chosen at the start
    assert.ok(m.out([0.4, 0.3], -4.5, chosen) < 0.5, 'the plain sum misses 0.5 by rounding');
    assert.equal(m.sigmoid(m.z([0.4, 0.3], -4.5, chosen)), 0.5);
    assert.equal(m.z([0.4, 0.3], -4.5, chosen).toFixed(2), '0.00', 'not -0.00');
    assert.equal(m.z([-1, 0.5], 2, [1.5, 3]), 2);
    // yText(): 0.50 is never written for a y that is less.
    assert.deepEqual([0, -0.01, -0.02, -0.03, 0.01, 3].map((z) => m.yText(m.sigmoid(z))), ['0.50', '0.498', '0.495', '0.49', '0.50', '0.95']);

    // The built-in mangoes [yellow, soft, ripe], and what the page says about them.
    const { MANGOES } = file;
    const right = (w, b) => MANGOES.filter(([x1, x2, ripe]) => (m.out(w, b, [x1, x2]) >= 0.5) === (ripe === 1)).length;
    assert.equal(MANGOES.length, 16);
    assert.equal(right([0.5, 0.5], -5.5), 16, 'both inputs together sort all');
    assert.equal(right([1, 1], -11), 16, 'everything doubled: the same line');
    for (let i = -40; i <= 40; i++) for (const w of [1, -1]) {
      assert.ok(right([w, 0], i / 4) < 16, 'yellow alone does not');
      assert.ok(right([0, w], i / 4) < 16, 'soft alone does not');
    }
  },

  'lab-nn-playground'(m, f, { whyNot }) {
    near(m.forward(f.net, f.X), { hidden: f.hidden, p: f.p }, 1e-6, 'forward');
    const r = m.lossGrads(f.net, f.X, f.y);
    near(r, { loss: f.loss, grads: f.grads }, 1e-6, 'lossGrads');
    near(m.lossGrads(m.sgdStep(f.net, r.grads, f.lr), f.X, f.y).loss, f.loss_after_one_step, 1e-6, 'loss after one step');
    near(m.lossGrads(f.net, f.X, f.y), r, 0, 'sgdStep() leaves the net it was given alone');

    // Gradients of the other activations, against a small change of each weight. (In the fixture one
    // sum is exactly 0, where the slope of ReLU jumps; these points stay clear of it.)
    const X = [[1.5, 2], [-1, 0.6]];
    for (const activation of ['relu', 'linear']) {
      const net = { ...f.net, activation };
      const { grads } = m.lossGrads(net, X, f.y);
      const slope = (nudge) => { const l = (e) => { const n = structuredClone(net); nudge(n, e); return m.lossGrads(n, X, f.y).loss; }; return (l(1e-5) - l(-1e-5)) / 2e-5; };
      for (const j of [0, 1]) {
        near(grads.W1[j][0], slope((n, e) => { n.W1[j][0] += e; }), 1e-6, `${activation} W1`);
        near(grads.b1[j], slope((n, e) => { n.b1[j] += e; }), 1e-6, `${activation} b1`);
        near(grads.W2[j], slope((n, e) => { n.W2[j] += e; }), 1e-6, `${activation} W2`);
      }
    }
    // Very sure and wrong: still a number.
    assert.ok(Number.isFinite(m.lossGrads({ ...f.net, b2: 1000 }, f.X, f.y).loss));

    // What the page says about the built-in points, with the learner's own settings.
    const train = (kind, units, activation, lr, start) => {
      const { X, y } = m.points(kind, rng(1));
      let net = m.init(units, activation, rng(start));
      let last;
      const losses = [];
      for (let i = 0; i <= 1500; i++) { last = m.lossGrads(net, X, y); losses.push(last.loss); if (i < 1500) net = m.sgdStep(net, last.grads, lr); }
      return { right: m.right(m.forward(net, X).p, y), of: y.length, loss: last.loss, why: whyNot({ activation, rate: lr, units }, losses) };
    };
    for (let start = 1; start <= 3; start++) {
      assert.ok(train('circle', 2, 'tanh', 1, start).right < 100, 'two lines cannot go round the circle');
      assert.equal(train('circle', 3, 'tanh', 1, start).right, 100, 'three can');
      assert.ok(train('circle', 8, 'linear', 1, start).right < 70, 'without an activation: one straight line');
      assert.equal(train('spiral', 8, 'tanh', 1, start).right, 100, 'eight units learn the spiral');
      assert.ok(train('spiral', 3, 'tanh', 1, start).right < 95, 'three do not');
      assert.equal(train('xor', 4, 'tanh', 1, start).right, 100);
      assert.ok(train('circle', 4, 'tanh', 0.01, start).loss > 5 * train('circle', 4, 'tanh', 1, start).loss, 'a small learning rate is slow');
    }

    // Why a run ended short. Each of these settings gets all the points at learning rate 1, so only the rate may be blamed.
    const blames = (why, { long = false, short = false, units = false, weights = false }, msg) => {
      for (const [part, wanted] of [[/हर कदम बहुत लंबा/, long], [/हर कदम पर weights बहुत थोड़े बदलते हैं/, short], [/Learning rate 1 /, long || short], [/Hidden units बढ़ाकर/, units], [/नए weights से/, weights]]) {
        assert.equal(part.test(why), wanted, `${msg}: ${part} in “${why}”`);
      }
    };
    for (const [kind, activation, units, lr] of [
      ['circle', 'relu', 4, 10], ['circle', 'relu', 8, 10], ['spiral', 'tanh', 8, 10], ['xor', 'relu', 6, 10], // stuck, or loss jumping about
      ['spiral', 'tanh', 8, 0.01], ['circle', 'tanh', 4, 0.01], ['spiral', 'tanh', 8, 0.1], // hardly moved, or still falling
    ]) {
      const name = `${kind}, ${activation}, ${units} units, rate ${lr}`, run = train(kind, units, activation, lr, 1);
      assert.ok(run.right < 100, `${name}: ends short`);
      assert.equal(train(kind, units, activation, 1, 1).right, 100, `${name}: rate 1 gets them all`);
      blames(run.why, lr > 1 ? { long: true } : { short: true }, name);
    }
    assert.match(train('circle', 4, 'relu', 10, 1).why, /ReLU/, 'units that give 0 for ever are named');
    assert.doesNotMatch(train('spiral', 8, 'tanh', 10, 1).why, /ReLU/);
    // At rate 1 the network itself is the reason, whether loss stands still or still falls; 8 units is the most there is.
    blames(train('circle', 2, 'tanh', 1, 1).why, { units: true, weights: true }, 'two units');
    blames(train('spiral', 6, 'tanh', 1, 5).why, { units: true, weights: true }, 'loss still falls');
    blames(train('spiral', 8, 'relu', 1, 1).why, { weights: true }, 'eight units');
    // Without an activation no rate helps.
    for (const lr of [0.01, 1, 10]) assert.match(train('circle', 8, 'linear', lr, 1).why, /एक सीधी रेखा/);
  },

  'lab-softmax'(m, f, { WORDS, tellScores, tellNext, tellDraws, pct }) {
    near(m.softmax(f.logits), f.T1);
    near(m.softmax(f.logits, 0.5), f.T0_5);
    near(m.softmax(f.logits, 2), f.T2);
    near(m.topK(f.T1, f.topK.k), f.topK.probs);
    const cut = m.topP(f.T1, f.topP.p);
    assert.deepEqual(cut.kept, f.topP.kept);
    near(cut.probs, f.topP.probs);

    // Large scores do not overflow. Temperature 0 is what it comes to near 0: the highest score takes all, equal ones share.
    near(m.softmax([1000, 1000, 0]), [0.5, 0.5, 0]);
    near(m.softmax([-1000, -1001]), m.softmax([1, 0]));
    assert.deepEqual(m.softmax([1, 3, 2], 0), [0, 1, 0]);
    assert.deepEqual(m.softmax([3, 3, 2], 0), [0.5, 0.5, 0]);

    // The cuts: ties go to the first; p = 1 drops nothing, however small; 0.7 + 0.2 reaches 0.9; one word always stays.
    assert.deepEqual(m.topK([0.25, 0.25, 0.25, 0.25], 1), [1, 0, 0, 0]);
    assert.deepEqual(m.topP([1, 1e-30], 1).kept, [0, 1]);
    assert.deepEqual(m.topP([0.7, 0.2, 0.1], 0.9).kept, [0, 1]);
    assert.deepEqual(m.topP([0.6, 0.4], 0.1).kept, [0]);
    assert.deepEqual(m.topP([0, 1, 0], 1).kept, [1], 'what top-k took away does not come back');

    // Draws follow the probabilities, and never give a word that was taken away.
    assert.deepEqual([0, 0.49, 0.5, 0.999999].map((u) => m.pick([0.5, 0, 0.5], u)), [0, 0, 2, 2]);
    assert.equal(m.pick([0.3, 0.7 - 1e-12, 0], 1 - 1e-16), 1, 'a total a hair below 1');
    const many = m.draw([0.6, 0.3, 0.1, 0], 100000, rng(1));
    near(many.map((n) => n / 100000), [0.6, 0.3, 0.1, 0], 0.01);

    // Percent as the page writes them: never 0 for a word that can come, never 100 for one that need not.
    assert.deepEqual([0, 1e-9, 0.0005, 0.1234, 0.99949, 0.9999, 1].map(pct), ['0%', '<0.1%', '0.1%', '12.3%', '99.9%', '>99.9%', '100%']);

    const start = WORDS.map(([, score]) => score);
    assert.ok(WORDS.length >= 6 && WORDS.length <= 8);
    const names = WORDS.map(([w]) => w);
    // The first part, over many scores.
    for (const [scores, title] of [[start, /^सबसे आगे “पानी”: 5\d\.\d%$/], [start.map((z, i) => (i === 1 ? 4 : z)), /^सबसे आगे “पानी” और “लस्सी”: हर एक 40\.6%$/], [start.map(() => 2), /^सातों शब्द बराबर: हर एक 14\.3%$/]]) {
      const said = tellScores(scores, 1);
      assert.match(said.title, title);
      assert.ok(said.line.includes(`score ${scores[1].toFixed(1)}`), said.line);
      assert.ok(said.line.includes(pct(m.softmax(scores)[1])), said.line);
    }
    // The second part: every sentence against the numbers it stands on.
    const all = [start, start.map(() => 0), start.map((z, i) => (i === 1 ? 4 : z)), start.map((z, i) => (i === 6 ? 8 : -4))];
    for (const scores of all) for (const T of [0.1, 0.5, 1, 1.5, 3]) for (const k of [1, 2, 5, 7]) for (const p of [0.1, 0.5, 0.9, 1]) {
      const r = m.next(scores, { T, k, p }), text = tellNext(r, { T, k, p }), msg = `${scores} T ${T} k ${k} p ${p}: ${text}`;
      near(r.probs.reduce((a, b) => a + b), 1, 1e-9, msg);
      const left = r.probs.filter((v) => v > 0).length;
      assert.equal(left + r.byK.length + r.byP.length, 7, msg);
      assert.equal(/जैसा model ने सीखा/.test(text), T === 1, msg);
      const top = scores.indexOf(Math.max(...scores)), before = pct(r.learned[top]), after = pct(r.heated[top]);
      assert.equal(/बढ़कर/.test(text), T < 1 && before !== after, msg);
      assert.equal(/घटकर/.test(text), T > 1 && before !== after, msg);
      assert.equal(/फ़ासला बढ़ाया/.test(text), T < 1 && before !== after, msg);
      assert.equal(/फ़ासला घटाया/.test(text), T > 1 && before !== after, msg);
      const gone = [...r.byK, ...r.byP], tie = gone.some((i) => r.probs.some((v, j) => v > 0 && r.heated[i] === r.heated[j]));
      assert.equal(/बराबर वालों में/.test(text), tie, msg);
      assert.equal(/Top-k ने/.test(text), r.byK.length > 0, msg);
      assert.equal(/Top-p ने/.test(text), r.byP.length > 0, msg);
      assert.equal(/कोई शब्द नहीं हटा/.test(text), left === 7, msg);
      assert.equal(/अब सिर्फ़/.test(text), left === 1, msg);
      assert.doesNotMatch(text, /undefined|NaN/, msg);
    }
    // What the lab promises about its own words.
    const at = (o) => m.next(start, { T: 1, k: 7, p: 1, ...o }).probs;
    assert.ok(at({ T: 0.1 })[0] > 0.999, 'near 0 the favourite nearly always');
    assert.ok(at({ T: 3 })[6] > 0.03, 'a high temperature lets the stone in');
    assert.deepEqual(m.next(start, { T: 3, k: 7, p: 0.8 }).byP, [5, 6], 'top-p takes it away, and the tea with it');
    assert.equal(at({ T: 3, k: 3 }).filter((v) => v > 0).length, 3);
    near(m.softmax(start.map((z, i) => (i === 1 ? 4 : z)), 0.1).slice(0, 2), [0.5, 0.5], 1e-3);

    // After the draws: the counts are the ones that were drawn.
    const counts = [52, 24, 14, 6, 4, 0, 0];
    const text = tellDraws(counts, m.next(start, { T: 1, k: 7, p: 1 }).probs, [47, 55]);
    assert.match(text, /“पानी” की गिनती 52/);
    assert.match(text, /“चाय” और “पत्थर” की गिनती 0/);
    assert.match(text, /47, 55/);
    const sure = tellDraws([100, 0, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0, 0], []);
    assert.match(sure, /सौ बार/);
    assert.doesNotMatch(sure, /गिनती 0/, 'words that were taken away are not missed');
    const nearly = tellDraws([100, 0, 0, 0, 0, 0, 0], at({ T: 0.1 }), []);
    assert.match(nearly, /बाकी 6 शब्दों की गिनती 0/);
    assert.doesNotMatch(nearly, /थोड़ी अलग/, 'no promise of a scatter that will not show');
    assert.equal(new Set(names).size, names.length);
  },

  'lab-vectors'(m, f, { START, EDGE, TURN, tell, tellScale, cosText }) {
    for (const c of f.cases) near({ dot: m.dot(c.a, c.b), norm_a: m.norm(c.a), norm_b: m.norm(c.b), cosine: m.cosine(c.a, c.b) }, { dot: c.dot, norm_a: c.norm_a, norm_b: c.norm_b, cosine: c.cosine }, 1e-6, `${c.a} · ${c.b}`);
    for (const c of f.cases) near(m.angleDeg(c.a, c.b), c.angle_deg, 2e-6, `angle ${c.a}, ${c.b}`); // written with 6 decimals
    // An arrow without a length has no direction: cosine is taken as 0, and there is no angle.
    assert.equal(m.cosine([0, 0], [3, 1]), 0);
    assert.equal(m.cosine([0, 0], [0, 0]), 0);
    assert.equal(m.angleDeg([0, 0], [3, 1]), null);
    for (let x = -9; x <= 9; x++) for (let y = -9; y <= 9; y++) if (x || y) assert.ok(m.angleDeg([x, y], [x * 7, y * 7]) < 1e-4, 'rounding never makes a NaN');

    // Never a rounded 1 or 0 for something that is only near it.
    assert.deepEqual([1, 0.9999999999999998, 0.999998, 0.997, 0.654, 0.002, 0, -0.002, -0.99999, -1].map(cosText), ['1', '1', '0.9999', '0.997', '0.65', '0.002', '0', '−0.002', '−0.9999', '−1']);

    // Every sentence, for every place of both arrows on a coarser grid.
    const words = { same: /एक ही दिशा/, opposite: /उल्टी दिशाओं/, right: /समकोण/, zero: /लंबाई 0/ };
    const seen = new Set();
    const grid = [];
    for (let x = -EDGE; x <= EDGE; x += 2) for (let y = -EDGE; y <= EDGE; y += 2) grid.push([x, y]);
    for (const a of grid) for (const b of grid) {
      const { kind, title, line } = tell(a, b), msg = `${a} · ${b}: ${title} ${line}`, d = m.dot(a, b), cross = a[0] * b[1] - a[1] * b[0];
      seen.add(kind);
      const is = !m.norm(a) || !m.norm(b) ? 'zero' : d === 0 ? 'right' : cross === 0 ? (d > 0 ? 'same' : 'opposite') : d > 0 ? 'near' : 'far';
      assert.equal(kind, is, msg);
      for (const [k, re] of Object.entries(words)) assert.equal(re.test(title), k === is, msg);
      assert.doesNotMatch(title + line, /NaN|undefined|null|Infinity/, msg);
      if (is === 'right') assert.equal(/दोनों का गुणा 0/.test(line), a[0] * b[0] === 0, msg);
      if (is === 'near') assert.match(line, /90° से कम.*0 से बड़ा/, msg);
      if (is === 'far') assert.match(line, /90° से ज़्यादा.*0 से छोटा/, msg);
      if (is === 'near' && m.cosine(a, b) < 0.9) assert.doesNotMatch(line, /काफ़ी पास/, msg);
      if (is === 'near' || is === 'far') assert.equal(/लगभग समकोण/.test(line), Math.abs(m.cosine(a, b)) < 0.2, msg);
      if (is === 'zero') assert.equal(/^दोनों/.test(title), !m.norm(a) && !m.norm(b), msg);
    }
    assert.equal(seen.size, 6, [...seen].join());

    // Doubling: the dot product doubles, the cosine stays. At the start both arrows have room for it.
    const { a, b } = START;
    assert.ok(Math.max(...a, ...b) * 2 <= EDGE);
    const said = tellScale(a, b, 'b', 2);
    assert.ok(said.includes(`${m.dot(a, b)} से ${2 * m.dot(a, b)}`), said);
    assert.ok(said.includes(`Cosine ${cosText(m.cosine(a, b))} ही रहा`), said);
    assert.match(tellScale([1, 0], [0, 1], 'b', 2), /Dot product 0 ही रहा/);
    assert.match(tellScale(a, [0, 0], 'b', 2), /लंबाई 0 है/);
    assert.doesNotMatch(tellScale(a, [0, 0], 'a', 2), /Cosine/, 'nothing about a cosine that is not there');
    assert.match(tellScale(a, b, 'a', 0.5), /12 से 6 हुआ, यानी वह भी आधा/);
    // “एक ही दिशा में”: from there the dot product grows only when an arrow gets longer, and the line says that.
    for (const a of grid) for (const b of grid) {
      if (tell(a, b).kind !== 'same') continue;
      assert.match(tell(a, b).line, /तभी बढ़ेगा, जब कोई तीर और लंबा हो/);
      for (let x = -EDGE; x <= EDGE; x++) for (let y = -EDGE; y <= EDGE; y++) if (m.dot(a, [x, y]) > m.dot(a, b)) assert.ok(m.norm([x, y]) > m.norm(b), `${a} · ${b}, then ${x},${y}`);
    }
    // “इसे आज़माइए”, one turn: every arrow equally long, so the products follow the angles alone.
    assert.deepEqual(TURN.dishes.map((d) => m.dot(TURN.customer, d)), [20, 25, 15, 0, -25]);
    assert.deepEqual(TURN.dishes.map((d) => tell(TURN.customer, d).kind), ['near', 'same', 'near', 'right', 'opposite']);
    for (const v of [TURN.customer, ...TURN.dishes]) assert.equal(m.norm(v), 5);
    // The longer dish wins by the dot product, the other one by the cosine.
    assert.ok(m.dot(a, [8, 8]) > m.dot(a, [3, 1]) && m.cosine(a, [8, 8]) < m.cosine(a, [3, 1]));
  },

  'lab-kmeans'(m, f, { CUSTOMERS, GOOD, BAD, tell, tellElbow }) {
    let C = f.start;
    f.iterations.forEach((it, i) => {
      const labels = m.assign(f.points, C);
      same(labels, it.labels, `labels ${i}`);
      const next = m.update(f.points, labels, C);
      near(next, it.centroids, 1e-6, `centroids ${i}`);
      near(m.inertia(f.points, labels, next), it.inertia, 1e-6, `inertia ${i}`);
      C = next;
    });
    assert.deepEqual(f.start, [[1, 1], [1.5, 2]], 'update() leaves the centroids it was given alone');
    // Ties go to the lower index; an empty cluster keeps its centroid.
    same(m.assign([[1, 0], [2, 0]], [[0, 0], [2, 0], [2, 0]]), [0, 1]);
    assert.deepEqual(m.update([[1, 1], [3, 1]], [0, 0], [[0, 0], [9, 9]]), [[2, 1], [9, 9]]);

    assert.ok(CUSTOMERS.length >= 40 && CUSTOMERS.length <= 60);
    assert.equal(new Set(CUSTOMERS.map(String)).size, CUSTOMERS.length, 'no customer hides another');
    const best = {}, stuck = {};
    const rand = rng(3);
    for (let k = 2; k <= 6; k++) {
      assert.deepEqual([GOOD[k].length, BAD[k].length], [k, k]);
      const good = m.finish(CUSTOMERS, GOOD[k]), bad = m.finish(CUSTOMERS, BAD[k]);
      best[k] = good.inertia;
      stuck[k] = bad.inertia;
      assert.ok(good.rounds >= 3 && bad.rounds >= 2, `k ${k}: there is something to watch`);
      assert.ok(bad.inertia > 1.3 * good.inertia, `k ${k}: the bad start ends worse, ${bad.inertia} against ${good.inertia}`);
      assert.deepEqual(m.assign(CUSTOMERS, bad.centroids), bad.labels, `k ${k}: and really stops there`);
      for (const end of [good, bad]) assert.equal(new Set(end.labels).size, k, `k ${k}: no centre ends without customers`);
      // “हमें इससे छोटा inertia नहीं मिला”
      for (let i = 0; i < 300; i++) {
        const own = m.finish(CUSTOMERS, Array.from({ length: k }, () => [20 * rand(), 20 * rand()]));
        assert.ok(own.inertia >= good.inertia - 1e-6, `k ${k}: a random start found ${own.inertia}`);
      }
      if (k > 2) assert.ok(best[k] < best[k - 1], `k ${k}: a larger k looks better`);
    }

    // The sentences, along every half step of many runs.
    const phases = new Set();
    for (let k = 2; k <= 6; k++) for (const start of [GOOD[k], BAD[k], ...Array.from({ length: 30 }, () => Array.from({ length: k }, () => [20 * rand(), 20 * rand()]))]) {
      let s = m.begin(start);
      assert.match(tell(s, best[k]).title, new RegExp(`${k} केंद्र`));
      for (let i = 0; s.phase !== 'done'; i++) {
        assert.ok(i < 100, 'it ends');
        const before = s;
        s = m.half(CUSTOMERS, s);
        phases.add(s.phase);
        const { title, line } = tell(s, best[k]), msg = `k ${k}, ${s.phase}: ${title} ${line}`;
        assert.doesNotMatch(title + line, /NaN|undefined|Infinity/, msg);
        assert.ok(before.inertia === null || s.inertia <= before.inertia + 1e-9, `${msg}: inertia never rises`);
        const empty = start.flatMap((_, j) => (s.labels.includes(j) ? [] : [j + 1]));
        assert.equal(/एक भी ग्राहक नहीं/.test(line), empty.length > 0, msg);
        for (const j of empty) assert.ok(line.includes(String(j)), msg);
        if (s.phase === 'assigned' && before.labels) assert.ok(title.startsWith(`${s.changed} ग्राहक`) && s.changed > 0, msg);
        if (s.phase === 'done') {
          const near = s.inertia <= 1.05 * best[k];
          assert.equal(/पूरा/.test(title), near, msg);
          assert.equal(/दूसरी शुरुआत से/.test(line), !near, msg);
          assert.ok(line.includes(Math.round(s.inertia).toLocaleString('en-IN')), msg);
          assert.equal(/इससे छोटा inertia नहीं मिला/.test(line), Math.round(s.inertia) <= Math.round(best[k]), msg);
        }
      }
    }
    assert.deepEqual([...phases].sort(), ['assigned', 'done', 'updated']);

    // The bend, only from runs that were made, and not from a bad one.
    assert.match(tellElbow({}, best), /अभी कोई/);
    assert.match(tellElbow({ 2: best[2], 4: best[4] }, best), /k = 2, 4/);
    assert.doesNotMatch(tellElbow({ 2: best[2], 4: best[4] }, best), /elbow/);
    assert.match(tellElbow(best, best), /k = 4 के बाद/);
    const mixed = tellElbow({ ...best, 5: stuck[5] }, best);
    assert.match(mixed, /k = 5 .*ख़राब शुरुआत/);
    assert.doesNotMatch(mixed, /के बाद/);
  },

  'lab-backprop'(m, f, { STEP, num, steps, reached, tellStep, meaning, tellProbe, tellSlope, TANH, isStart }) {
    assert.equal(STEP, 0.01);
    for (const name of ['chain', 'neuron']) {
      const graph = m.GRAPHS[name], values = m.forward(graph, f[name].in);
      near(values, { ...f[name].in, ...f[name].forward }, 1e-6, `${name}: values`);
      near(m.backward(graph, values), f[name].grad, 1e-6, `${name}: gradients`);
      assert.deepEqual(Object.keys(values).sort(), Object.keys(f[name].grad).sort(), `${name}: a value and a gradient for every box`);
      assert.deepEqual(graph.start, f[name].in, `${name}: opens with the numbers of the fixture`);
    }
    // Every gradient against a small change of its input, over many inputs; a box that feeds two others adds both ways up.
    const rand = rng(5);
    for (const graph of Object.values(m.GRAPHS)) for (let i = 0; i < 200; i++) {
      const inputs = Object.fromEntries(graph.inputs.map((id) => [id, 4 * rand() - 2]));
      const grads = m.backward(graph, m.forward(graph, inputs));
      for (const id of graph.inputs) {
        const at = (e) => m.forward(graph, { ...inputs, [id]: inputs[id] + e })[graph.out];
        near(grads[id], (at(1e-5) - at(-1e-5)) / 2e-5, 1e-6, `d${graph.out}/d${id}`);
      }
    }
    const twice = { inputs: ['a'], out: 's', nodes: [{ id: 'b', op: 'add', from: ['a', 'a'] }, { id: 's', op: 'add', from: ['b', 'a'] }] };
    assert.deepEqual(m.backward(twice, m.forward(twice, { a: 5 })), { a: 3, b: 1, s: 1 });

    // Numbers as the page writes them: exact in the first graph, and never a plain 0 or 1 for what is only near it.
    assert.deepEqual([-6, 0, -0, 1087.125, -0.5, 1 / 3, 0.0004, -0.0004, 1e-14, 0.99999, -0.99999, 0.1 + 0.2].map(num), ['−6', '0', '0', '1,087.125', '−0.5', '0.333', '≈0', '≈0', '≈0', '≈1', '≈−1', '0.3']);

    // The steps: every box with an operation once forward; then the last box, and each arrow once backward.
    const order = (graph) => steps(graph).map((s) => (s.pass === 'back' ? `${s.id}<${s.from}` : s.pass === 'seed' ? `${s.id}=1` : s.id));
    assert.deepEqual(order(m.GRAPHS.chain), ['e', 'd', 'L', 'L=1', 'd<L', 'f<L', 'e<d', 'c<d', 'a<e', 'b<e']);
    assert.deepEqual(order(m.GRAPHS.neuron), ['n', 'o', 'o=1', 'n<o', 'x1<n', 'w1<n', 'x2<n', 'w2<n', 'b<n']);

    // Every sentence at every step, over many inputs: its numbers are read back and multiplied here.
    const N = '(≈?−?[\\d,.]*\\d)', back = (words) => Number(words.replace(/[≈,]/g, '').replace('−', '-'));
    /** A change of a box as the page writes it, with its sign. */
    const moved = (words, value, msg) => {
      if (words === '0') return near(value, 0, 1e-12, msg);
      if (words === '≈0') return near(value, 0, 0.000005, msg);
      assert.equal(words[0], value > 0 ? '+' : '−', msg);
      return near(Number(words.slice(1).replace(/,/g, '')), Math.abs(value), 0.0000051, msg);
    };
    let differ = 0;
    const many = (graph) => [graph.start, ...Array.from({ length: 60 }, () => Object.fromEntries(graph.inputs.map((id) => { const [lo, hi] = graph.range(id); return [id, Math.round(2 * (lo + (hi - lo) * rand())) / 2]; })))];
    for (const [name, graph] of Object.entries(m.GRAPHS)) for (const inputs of many(graph)) {
      const values = m.forward(graph, inputs), grads = m.backward(graph, values), all = steps(graph);
      for (let at = 0; at <= all.length; at++) {
        const said = tellStep(graph, inputs, at), msg = `${name} ${JSON.stringify(inputs)}, step ${at}: ${JSON.stringify(said)}`;
        assert.doesNotMatch(JSON.stringify(said), /NaN|undefined|Infinity|[^\w]-\d|\+ −|× −/, msg);
        const step = all[at - 1], known = reached(graph, at);
        assert.equal(known.values.size, graph.inputs.length + Math.min(at, graph.nodes.length), msg);
        assert.equal(known.grads.size, Math.max(0, at - graph.nodes.length), msg);
        if (!step) { assert.equal(said.parts, null, msg); continue; }
        if (step.pass === 'forward') {
          assert.match(said.title, new RegExp(`^Forward pass, कदम\\s${at}/${graph.nodes.length}: ${step.id} `), msg);
          near(back(read(said.sum, new RegExp(`= ${N}$`), msg)[0]), values[step.id], 0.0011, msg);
          continue;
        }
        assert.match(said.title, new RegExp(`^Backward pass, कदम\\s${at - graph.nodes.length}/${all.length - graph.nodes.length}: ${step.id} `), msg);
        if (step.pass === 'seed') { assert.equal(grads[step.id], 1); continue; }
        // upstream × local = the gradient that goes on, and why the local one is what it is.
        const [up, local, out] = said.parts, node = graph.nodes.find((n) => n.id === step.from);
        assert.ok(up.why.includes(`${step.from} का gradient`) && out.why.includes(`${step.id} का gradient`), msg);
        wroteNear(up.text, grads[step.from], msg);
        wroteNear(out.text, grads[step.id], msg);
        const k = node.from.indexOf(step.id), partner = node.op === 'mul' ? node.from[1 - k] : node.op === 'neuron' && k < 4 ? node.from[k ^ 1] : null;
        if (partner) { wroteNear(local.text, values[partner], msg); assert.ok(local.why.includes(`${partner} का value`), msg); }
        else if (node.op === 'tanh') { near(grads.n, 1 - values.o ** 2, 1e-9, msg); wroteNear(local.text, grads.n, msg); assert.ok(local.why.includes('1 − o²'), msg); }
        else { assert.equal(local.text, '1', msg); assert.match(local.why, /जोड़ में हमेशा 1/, msg); }
      }
      for (const id of [...graph.inputs, ...graph.nodes.map((n) => n.id)]) {
        const text = meaning(id, grads[id], graph.out), g = grads[id], msg = `${name} ${id} ${g}: ${text}`;
        assert.ok(text.startsWith(`${id} थोड़ा बढ़े, तो ${graph.out} `), msg);
        if (Math.abs(g) < 0.0005) assert.match(text, g === 0 ? /नहीं बदलेगा/ : /लगभग नहीं बदलेगा/, msg);
        else {
          const [way, by] = read(text, /(बढ़ेगा|घटेगा): .*0\.01 .* ([\d.,]+) (?:बढ़ेगा|घटेगा)/, msg);
          assert.equal(way === 'बढ़ेगा', g > 0, msg);
          near(Number(by.replace(/,/g, '')), 0.01 * Math.abs(g), 0.0000051, msg);
        }
      }
      // The push by 0.01: what really happened against what the gradient had promised.
      for (const id of graph.inputs) {
        const p = tellProbe(graph, inputs, id, true), msg = `${name} ${JSON.stringify(inputs)}, ${id}: ${JSON.stringify(p)}`;
        near([p.real, p.promise], [m.forward(graph, { ...inputs, [id]: inputs[id] + 0.01 })[graph.out] - values[graph.out], 0.01 * grads[id]], 1e-9, msg);
        assert.doesNotMatch(p.sum + p.line, /NaN|undefined|-\d/, msg);
        if (name === 'chain') { near(p.real, p.promise, 1e-9, 'only products and sums: the promise is kept exactly'); assert.match(p.line, /ठीक बराबर/, msg); }
        else {
          assert.equal(/ठीक बराबर/.test(p.line), grads[id] === 0, msg);
          const [real, promise] = [/सच में बदला: (.+)/, /कहा था: .* = (.+)$/].map((re) => read(p.sum, re, msg)[0]);
          differ += real !== promise;
          if (/ज़रा-सा फ़र्क/.test(p.line)) assert.notEqual(real, promise, `a difference is only named where it shows: ${msg}`);
          else assert.equal(real, promise, msg);
        }
        // Each number stands behind its own words: what L really did, and what the gradient had said.
        const [real, g, promise] = read(p.sum, /^[a-z]\d? को 0\.01 बढ़ाया\n[Lo] सच में बदला: (\S+)\nGradient ने कहा था: 0\.01 × (\S+) = (\S+)$/, msg);
        moved(real, p.real, msg);
        moved(promise, p.promise, msg);
        wroteNear(g.replace(/[()]/g, ''), grads[id], msg);
        assert.doesNotMatch(tellProbe(graph, inputs, id, false).sum, /Gradient ने कहा/, 'no promise from a gradient that is not there yet');
      }
    }
    assert.ok(differ > 20, `places where the two numbers differ on the page: ${differ}`);
    // What tanh is: always between −1 and 1, and the flatter the further from 0.
    assert.match(TANH, /−1 और 1 के बीच.* 0 से जितना दूर जाएँ, उसकी रेखा उतनी सपाट/);
    const slopes = [0, 1, 2, 3, 5, 8].map((n) => m.backward(m.GRAPHS.neuron, m.forward(m.GRAPHS.neuron, { x1: 0, w1: 0, x2: 0, w2: 0, b: n })).n);
    assert.ok(slopes[0] === 1 && slopes.every((v, i) => !i || v < slopes[i - 1]) && slopes.at(-1) < 1e-5, `${slopes}`);
    // What tanh lets through: called flat only where it is.
    const neuron = m.GRAPHS.neuron;
    for (let b = -10; b <= 10; b += 0.5) {
      const values = m.forward(neuron, { ...neuron.start, b }), through = 1 - values.o ** 2, text = tellSlope(values);
      assert.equal(/vanishing gradient/.test(text), through < 0.01, `n ${values.n}: ${text}`);
      wroteNear(read(text, new RegExp(`n = ${N}`), text)[0], values.n, text);
      const seen = tellStep(neuron, { ...neuron.start, b }, 4).parts;
      assert.equal(seen[2].text === '≈0', through < 0.0005, 'a tiny gradient is not written as 0');
      assert.notEqual(seen[2].text, '0');
    }

    // “इसे आज़माइए”. 1: at the start all four inputs keep their promise, and the numbers differ.
    const chain = m.GRAPHS.chain;
    assert.deepEqual(chain.inputs.map((id) => tellProbe(chain, chain.start, id, true).real.toFixed(4)), ['0.0600', '-0.0400', '-0.0200', '0.0400']);
    // 2: b = 10 instead of 6.88: next to nothing arrives at w1, with the same x1.
    const w1 = (b) => m.backward(neuron, m.forward(neuron, { ...neuron.start, b })).w1;
    assert.ok(w1(neuron.start.b) > 0.999 && Math.abs(w1(10)) < 0.005, `${w1(neuron.start.b)}, ${w1(10)}`);
    assert.match(tellSlope(m.forward(neuron, { ...neuron.start, b: 10 })), /vanishing gradient/);
    // 3: with f = 0 only f itself still has a gradient.
    const zero = m.backward(chain, m.forward(chain, { ...chain.start, f: 0 }));
    assert.deepEqual(chain.inputs.map((id) => zero[id] || 0), [0, 0, 0, 4]);

    assert.ok(isStart(chain, { ...chain.start }, 0));
    assert.ok(!isStart(chain, { ...chain.start }, 1) && !isStart(chain, { ...chain.start, a: 3 }, 0));
  },

  'lab-optimizers'(m, f, file) {
    const { NAMES, START, STEPS, LIMIT, RATE, BETA, B1, B2, EPS, VIEW, tellRace, tellOne, tellSum, lossText } = file;
    near(m.grad(f.start), f.grad_at_start);
    near(m.sgd(f.start, m.grad(f.start), f.sgd.lr), f.sgd.after1);
    let s = m.begin(f.start);
    for (const p of f.momentum.after) { s = m.momentum(s, m.grad(s.p), f.momentum.lr, f.momentum.beta); near(s.p, p, 1e-6, 'momentum'); }
    s = m.begin(f.start);
    for (const p of f.adam.after) { s = m.adam(s, m.grad(s.p), f.adam.lr, f.adam.b1, f.adam.b2, f.adam.eps); near(s.p, p, 1e-6, 'adam'); }
    assert.deepEqual(f.start, [1, 1], 'nothing changes the place it was given');
    for (const p of [[-2, 1], [0.3, -0.7]]) near(m.grad(p), [0, 1].map((i) => { const at = (e) => m.loss(p.map((v, j) => v + (i === j ? e : 0))); return (at(1e-5) - at(-1e-5)) / 2e-5; }), 1e-6, 'the gradient is the slope of the loss');
    assert.deepEqual([BETA, B1, B2, EPS], [0.9, 0.9, 0.999, 1e-8]);

    // Loss as the page writes it: never a plain 0, and small numbers keep two digits.
    assert.deepEqual([12, 1000.4, 0.8999, 0.0331, 0.00113, 0.0000094].map(lossText), ['12.00', '1,000', '0.90', '0.033', '0.0011', '0.0000094']);

    const RATES = Array.from({ length: Math.round((RATE.max - RATE.min) / RATE.step) + 1 }, (_, i) => Math.round(100 * (RATE.min + i * RATE.step)) / 100);
    const crossed = (track) => track.filter((v, i) => i && v.p[1] * track[i - 1].p[1] < 0).length;
    const N = '(−?[\\d,.]*\\d)', back = (words) => Number(words.replace(/,/g, '').replace('−', '-'));
    // Every rate of the slider and every step: who is ahead, who has run away, how each one went, and the sum of its next step.
    for (const rate of RATES) for (let n = 0; n <= STEPS; n++) {
      const race = m.race(rate, n), said = tellRace(race, rate, n);
      const name = `rate ${rate}, step ${n}`, alive = Object.entries(race).filter(([, t]) => t.at(-1).loss <= LIMIT);
      assert.ok(race.adam.length === n + 1, `${name}: Adam never stops`);
      assert.doesNotMatch(said.title + said.line, /NaN|undefined|Infinity|-\d/, name);
      for (const [key, track] of Object.entries(race)) {
        const end = track.at(-1), out = end.loss > LIMIT, msg = `${name}: ${tellOne(key, track)}`;
        assert.ok(out || track.length === n + 1, `${msg}: stops only when it has run away`);
        assert.ok(track.slice(0, -1).every((v) => v.loss <= LIMIT), msg);
        assert.equal(said.line.includes(`${NAMES[key]} कदम ${track.length - 1} पर बेक़ाबू`), out, `${name}: ${said.line}`);
        if (!n) continue;
        const text = tellOne(key, track);
        assert.doesNotMatch(text, /NaN|undefined|Infinity|-\d/, msg);
        assert.equal(/बेक़ाबू/.test(text), out, msg);
        const [from, to] = read(text, new RegExp(`Loss ${N} से ${N}`), msg);
        assert.deepEqual([from, to], [lossText(12), lossText(end.loss)], msg);
        if (out) { assert.ok(text.includes(`${track.length - 1} कदम`), msg); continue; }
        assert.equal(Number(text.match(/घाटी को (\d+) बार/)?.[1] ?? 0), crossed(track), msg);
        const far = Math.max(...track.map((v) => v.p[0]));
        assert.equal(/आगे निकल/.test(text), far > 0.05, msg);
        if (far > 0.05) wrote(read(text, new RegExp(`सही जगह से ${N} आगे निकल`), msg)[0], far, msg);
        wrote(read(text, new RegExp(`अब लंबाई में ${N} दूर`), msg)[0], Math.abs(end.p[0]), msg);
        assert.equal(/चित्र से बाहर/.test(text), end.p[0] < VIEW.x[0] || end.p[0] > VIEW.x[1] || Math.abs(end.p[1]) > VIEW.y[1], msg);

        // The next step written out: every number of every line is read back and is the one that its words name.
        const sum = tellSum(key, end, rate), next = m.next[key](end, rate), g = m.grad(end.p), t = end.t + 1;
        assert.doesNotMatch(sum, /NaN|undefined|Infinity|-\d/, sum);
        const mean = key === 'adam' && g.map((v, i) => (B1 * end.m[i] + (1 - B1) * v) / (1 - B1 ** t)), size = key === 'adam' && g.map((v, i) => Math.sqrt((B2 * end.v[i] + (1 - B2) * v * v) / (1 - B2 ** t)));
        const speed = key === 'momentum' && g.map((v, i) => BETA * end.v[i] + v), axes = ['x', 'y'];
        const lines = [['Gradient: x में #, y में #', ...g]];
        if (key === 'momentum') axes.forEach((axis, i) => lines.push([`रफ़्तार, ${axis} में: # × # + # = #`, BETA, end.v[i], g[i], speed[i]]));
        if (key === 'adam') lines.push(['चलता औसत: x में #, y में #', ...mean], ['आम आकार: x में #, y में #', ...size]);
        axes.forEach((axis, i) => (key === 'adam' ? lines.push([`नया ${axis} = # − # × # ÷ # = #`, end.p[i], rate, mean[i], size[i], end.p[i] - (rate * mean[i]) / (size[i] + EPS)])
          : lines.push([`नया ${axis} = # − # × # = #`, end.p[i], rate, (key === 'momentum' ? speed : g)[i], end.p[i] - rate * (key === 'momentum' ? speed : g)[i]])));
        const written = sum.split('\n');
        assert.deepEqual(written.map((l) => l.replace(new RegExp(`\\(${N}\\)|${N}`, 'g'), '#')), lines.map(([words]) => words), sum);
        written.forEach((l, k) => [...l.matchAll(new RegExp(N, 'g'))].forEach(([words], j) => {
          const v = lines[k][j + 1];
          near(back(words), v, Math.abs(v) < 0.01 ? 0.05 * Math.abs(v) + 1e-12 : 0.00051, `${sum}\nline ${k + 1}, number ${j + 1}`);
        }));
        axes.forEach((axis, i) => near(lines.at(i - 2).at(-1), next.p[i], 1e-9, 'and the sum leads to where the next step ends'));
      }
      if (!n) { assert.match(said.title, /एक ही जगह/); continue; }
      const least = Math.min(...alive.map(([, t]) => t.at(-1).loss)), first = alive.filter(([, t]) => lossText(t.at(-1).loss) === lossText(least)).map(([k]) => NAMES[k]);
      assert.ok(said.title.startsWith(`${n} कदम बाद सबसे कम loss: ${first.join(' और ')}`), `${name}: ${said.title}`);
      assert.doesNotMatch(said.title + said.line, /बेहतर|सबसे अच्छा/, 'no one is called better');
      assert.equal(/जीतने वाला बदल/.test(said.line), n === STEPS, name);
    }

    // What the learner is to see.
    const end = (rate, key) => m.race(rate, STEPS)[key].at(-1), ahead = (rate) => Object.keys(NAMES).reduce((a, k) => (end(rate, k).loss < end(rate, a).loss ? k : a));
    assert.equal(new Set(RATES.map(ahead)).size, 3, 'each of the three is ahead at some rate');
    const own = Object.keys(NAMES).map((k) => RATES.reduce((a, r) => (end(r, k).loss < end(a, k).loss ? r : a)));
    assert.equal(new Set(own).size, 3, `the best rate of each differs: ${own}`);
    // Adam's first steps are as long in one direction as in the other, SGD's follow the slope.
    const [a0, a1] = m.race(RATE.value, 1).adam, [s0, s1] = m.race(RATE.value, 1).sgd;
    near(a1.p.map((v, i) => Math.abs(v - a0.p[i])), [RATE.value, RATE.value], 1e-6, 'Adam');
    for (const rate of RATES) m.race(rate, STEPS).adam.forEach((s, i, all) => s.p.forEach((v, k) => assert.ok(!i || Math.abs(v - all[i - 1].p[k]) <= rate * (1 + 1e-6), 'and its later steps are not longer')));
    near(m.race(0.2, 1).momentum[1].p, m.race(0.2, 1).sgd[1].p, 1e-12, 'the first step of momentum is that of SGD');
    near(Math.abs((s1.p[1] - s0.p[1]) / (s1.p[0] - s0.p[0])), 10, 1e-6, 'SGD: ten times as far down the steep side');
    // Why momentum helps, and what it costs. Along the valley its speed builds up; across it old speed and new gradient often
    // point against each other. Up to 0.09 it swings more than SGD; at 0.10 and 0.11 its swings die down, and those of SGD do not.
    const swings = (track) => track.slice(1).reduce((a, s, i) => a + Math.abs(s.p[1] - track[i].p[1]), 0);
    const opening = m.race(RATE.value, STEPS).momentum, against = (axis) => opening.slice(1, -1).filter((s) => s.v[axis] * m.grad(s.p)[axis] < 0).length;
    assert.ok(opening.slice(1, 6).every((s, i) => s.v[0] < 0 && Math.abs(s.v[0]) > Math.abs(opening[i].v[0])), 'the speed along the valley grows');
    assert.ok(against(1) >= 15, `across the valley speed and gradient are opposed at ${against(1)} of ${STEPS - 1} steps`);
    for (const rate of RATES.filter((v) => v <= 0.09)) assert.ok(swings(m.race(rate, STEPS).momentum) > swings(m.race(rate, STEPS).sgd), `rate ${rate}: momentum swings more`);
    assert.equal(ahead(0.01), 'momentum');
    const widest = (track, from, to) => Math.max(...track.slice(from, to).map((s) => Math.abs(s.p[1])));
    for (const rate of [0.1, 0.11]) {
      const calmer = [0, 8, 16, 24, 32].map((i) => widest(m.race(rate, STEPS).momentum, i, i + 9));
      assert.ok(calmer.every((v, i) => !i || v < calmer[i - 1]) && calmer[4] < 0.3, `rate ${rate}: the swings of momentum die down: ${calmer}`);
    }
    near(widest(m.race(0.1, STEPS).sgd, 30, 41), 1, 1e-6, 'SGD at 0.10 jumps as far as ever');

    // “इसे आज़माइए” 1: at 0.09 SGD jumps across at every step; at 0.01 never, and most of the length is left.
    assert.equal(crossed(m.race(0.09, STEPS).sgd), STEPS);
    assert.equal(crossed(m.race(0.01, STEPS).sgd), 0);
    assert.ok(end(0.01, 'sgd').p[0] < 0.6 * START[0]);
    // 2: at 0.10 SGD does not get lower than its first jump, at 0.11 it runs away alone, at 0.20 momentum too.
    assert.ok(end(0.1, 'sgd').loss > 9.9 && end(0.1, 'sgd').loss < 10.1);
    assert.match(tellOne('sgd', m.race(0.1, STEPS).sgd), /न नीचे उतरता है, न ऊपर चढ़ता है/);
    const away = (rate) => Object.keys(NAMES).filter((k) => end(rate, k).loss > LIMIT);
    assert.deepEqual([0.1, 0.11, 0.18, 0.2].map(away), [[], ['sgd'], ['sgd'], ['sgd', 'momentum']]);
    // 3: three rates, three winners.
    assert.deepEqual([0.02, 0.05, 0.12].map(ahead), ['momentum', 'sgd', 'adam']);
    assert.equal(START.length, 2);
  },

  'lab-conv'(m, f, file) {
    const { KERNELS, N, MAP, num, weight, kindOf, tellPlace, tellSum, tellScale } = file;
    for (const c of f.cases) {
      const img = [...c.img], kernel = c.kernel.map((row) => [...row]);
      near(m.conv2d(img, c.w, c.h, kernel), c.out, 1e-9, c.name);
      assert.deepEqual([img, kernel], [c.img, c.kernel], 'nothing it was given has changed');
    }
    assert.deepEqual([N, MAP], [16, 14]);
    assert.deepEqual([-765, 28.3333, 0, 1e-13, -0.01, 127.5, 1 / 9, 1275].map(num), ['−765', '28.3', '0', '0', '≈0', '127.5', '0.1', '1,275']);
    assert.deepEqual([1 / 9, -1, 0, 5].map(weight), ['1/9', '−1', '0', '5']);

    const put = (fn) => Array.from({ length: N * N }, (_, i) => fn(Math.floor(i / N), i % N));
    const conv = (img, key) => m.conv2d(img, N, N, KERNELS[key].kernel), at = (map, r, c) => map[r * MAP + c];
    // A pattern gives the same answer wherever it stands.
    const dot = (r0, c0) => put((r, c) => (r >= r0 && r < r0 + 3 && c >= c0 && c < c0 + 2 ? 200 : 0));
    for (const key of Object.keys(KERNELS)) for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) assert.equal(at(conv(dot(2, 3), key), r, c), at(conv(dot(7, 8), key), r + 5, c + 5), key);

    // Every sentence over many places: chance, flat, and those that weigh the same on both sides.
    const r = rng(19), pick = () => [0, 0, 255, 255, 128, Math.floor(r() * 256)][Math.floor(r() * 6)];
    const patches = [Array(9).fill(0), Array(9).fill(255), Array(9).fill(90), [255, 0, 255, 255, 0, 255, 255, 0, 255], [9, 9, 9, 0, 0, 0, 9, 9, 9], [0, 50, 0, 50, 50, 50, 0, 50, 0]];
    for (let i = 0; i < 400; i++) patches.push(Array.from({ length: 9 }, pick));
    const own = [[2, 0, 0], [0, -3, 0], [0, 0, 1]], empty = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    const kernels = [...Object.entries(KERNELS).map(([key, k]) => [key, k.kernel]), ['own', own], ['own', empty]];
    const seen = {};
    for (const [key, kernel] of kernels) {
      assert.equal(kindOf(kernel), key);
      for (const p of patches) {
        const v = m.conv2d(p, 3, 3, kernel)[0], text = tellPlace(kernel, p), msg = `${key} ${p}: ${text}`;
        assert.doesNotMatch(text, /NaN|undefined|-\d/, msg);
        (seen[key] ??= new Set()).add(text.replace(/[\d.,]+/g, '#'));
        // The sum as it is written: nine products, and their total.
        const sum = tellSum(kernel, p), [terms, total] = sum.split(' = ');
        assert.equal(total, num(v), sum);
        assert.deepEqual(terms.split(' + ').map((t) => t.replace(/[()]/g, '')), p.map((x, i) => num(x * kernel[Math.floor(i / 3)][i % 3])), sum);
        if (p.every((x) => x === p[0])) { assert.match(text, p[0] ? /एक जैसे/ : /काले/, msg); if (p[0] && key !== 'own') assert.ok(text.includes(num(v)), msg); continue; }
        const sign = Math.sign(Math.round(v * 1e6) / 1e6);
        if (key === 'vertical' || key === 'horizontal') {
          const side = (one) => p.reduce((a, x, i) => a + ((key === 'vertical' ? i % 3 : Math.floor(i / 3)) === one ? x : 0), 0);
          // The side and its sum, the brighter side and the direction: each word with its own number.
          const words = key === 'vertical' ? { first: 'दाएँ column', then: 'बाएँ column', sides: ['दायाँ', 'बायाँ'], bright: 'उजला' } : { first: 'निचली पंक्ति', then: 'ऊपरी पंक्ति', sides: ['निचली', 'ऊपरी'], bright: 'उजली' };
          assert.ok(text.startsWith(`${words.first} के pixels का जोड़ ${num(side(2))} है, ${words.then} का ${num(side(0))}। `), msg);
          assert.equal(sign, Math.sign(side(2) - side(0)), msg);
          if (sign) assert.ok(text.endsWith(`। ${sign > 0 ? words.sides[0] : words.sides[1]} ज़्यादा ${words.bright} है, इसलिए योग 0 से ${sign > 0 ? 'ऊपर' : 'नीचे'} है।`), msg);
          else assert.match(text, /। दोनों बराबर हैं, इसलिए योग 0 है। बीच वाल/, msg);
        } else if (key === 'blur') assert.equal(read(text, /औसत है: ([\d.,]+)/, msg)[0], num(v), msg);
        else if (key === 'same') assert.equal(read(text, /वही है: ([\d.,]+)/, msg)[0], num(p[4]), msg);
        else if (key === 'sharpen') {
          const mean = (p[1] + p[3] + p[5] + p[7]) / 4;
          assert.equal(read(text, /औसत ([\d.,]+)/, msg)[0], num(mean), msg);
          assert.equal(/उजला है/.test(text), p[4] > mean, msg);
          assert.equal(/अँधेरा है/.test(text), p[4] < mean, msg);
          assert.ok(Math.abs(v - mean) >= Math.abs(p[4] - mean), msg);
        } else assert.match(text, sign > 0 ? /0 से ऊपर/ : sign < 0 ? /0 से नीचे/ : /ठीक 0/, msg);
      }
    }
    assert.ok(seen.vertical.size >= 5 && seen.sharpen.size >= 5, 'every kind of place was met');
    // What the two colours mean follows from the kernel and from the numbers that are really there.
    // Yellow stands for a sum above 0 (the smoke flow looks at the paint), so its words are those of the patch that gives one.
    const [night, day] = ['अँधेरा', 'उजाला'];
    for (const [key, first, then] of [['vertical', 'बाईं तरफ़', 'दाईं तरफ़'], ['horizontal', 'ऊपर', 'नीचे']]) {
      const lit = Array.from({ length: 9 }, (_, i) => ((key === 'vertical' ? i % 3 : Math.floor(i / 3)) === 2 ? 255 : 0)); // dark first, then light
      assert.ok(m.conv2d(lit, 3, 3, KERNELS[key].kernel)[0] > 0 && m.conv2d([...lit].reverse(), 3, 3, KERNELS[key].kernel)[0] < 0, key);
      assert.ok(tellScale(key, -765, 765).startsWith(`पीला यानी ${first} ${night} और ${then} ${day}। नीला यानी ${first} ${day} और ${then} ${night}। `), tellScale(key, -765, 765));
    }
    for (const key of ['blur', 'sharpen', 'same', 'own']) assert.ok(tellScale(key, -9, 9).startsWith('पीला यानी योग 0 से ऊपर। नीला यानी योग 0 से नीचे। '), key);
    assert.match(tellScale('blur', 0, 255), /नीला कहीं नहीं/);
    assert.match(tellScale('own', -255, 0), /पीला कहीं नहीं/);
    assert.match(tellScale('own', 0, 0), /हर जगह 0/);
    assert.doesNotMatch(tellScale('sharpen', -400, 900), /कहीं नहीं/);

    // “इसे आज़माइए” 1: on the left edge of a standing line the answer is above 0, on the right edge below.
    const stem = put((_, c) => (c >= 8 && c < 11 ? 255 : 0)), across = conv(stem, 'vertical').slice(5 * MAP, 6 * MAP);
    assert.deepEqual(across.map(Math.sign), [0, 0, 0, 0, 0, 0, 1, 1, -0, -1, -1, 0, 0, 0].map((v) => v || 0));
    // 2: on the right edge of the long standing line of प the kernel for lying lines gives exactly 0 all around the middle of its
    // height, where the other one is far below 0. On its left edge the bowl joins: not 0 there, and the item says so.
    for (const [font, rows] of Object.entries(PA)) {
      const pa = [...rows.replace(/\s/g, '').matchAll(/../g)].map(([v]) => parseInt(v, 16)), edge = pa.slice(13 * N, 14 * N).findLastIndex((v) => v > 0);
      assert.equal(pa.length, N * N);
      for (let r = 5; r <= 9; r++) for (const c of [edge - 1, edge]) {
        assert.equal(at(conv(pa, 'horizontal'), r, c), 0, `${font}: row ${r}, column ${c}`);
        assert.ok(at(conv(pa, 'vertical'), r, c) < -300, `${font}: row ${r}, column ${c}`);
        assert.match(tellPlace(KERNELS.horizontal.kernel, m.patch(pa, N, r, c)), /दोनों बराबर हैं, इसलिए योग 0 है/);
      }
      assert.ok(at(conv(pa, 'horizontal'), 7, edge - 3) > 100, `${font}: the left edge`);
    }
    // 3: on a long line at the top the kernel for standing lines answers at its two ends alone.
    const bar = put((r0, c) => (r0 >= 1 && r0 < 3 && c >= 1 && c < 15 ? 255 : 0)), row = conv(bar, 'vertical').slice(0, MAP);
    assert.deepEqual(row, [510, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -510]);
    assert.ok(conv(bar, 'horizontal').slice(MAP * 2, MAP * 2 + MAP).every((v) => v < 0), 'the other one answers all along it');
  },
  'lab-bigram'(m, f, { START, PLAIN, LONGEST, SMOOTHEST, NAMES, tellRow, tellSum, tellNll, tellWord, tellDraw, tellTen }) {
    const small = m.table(f.names);
    assert.deepEqual([small.chars, small.counts], [f.chars, f.counts]);
    near(m.probs(small.counts), f.probs);
    near(m.nll(f.names, small.chars, m.probs(small.counts)), f.nll);
    near(m.probs(small.counts, 1), f.smooth1.probs);
    near(m.nll(f.names, small.chars, m.probs(small.counts, 1)), f.smooth1.nll);
    assert.equal(m.nll(['nana', 'uu'], small.chars, m.probs(small.counts)), Infinity, 'a pair that never came');
    assert.deepEqual(m.probs([[0, 0], [1, 3]]), [[0, 0], [0.25, 0.75]], 'a row without a count is no NaN');

    // The built-in names.
    const { chars, counts } = m.table(NAMES), at = (c) => chars.indexOf(c), names = new Set(NAMES);
    assert.equal(counts.flat().reduce((a, b) => a + b), NAMES.join('').length + NAMES.length);
    const levels = Array.from({ length: SMOOTHEST + 1 }, (_, s) => m.probs(counts, s));
    const nlls = levels.map((p) => m.nll(NAMES, chars, p));
    nlls.forEach((v, s) => { if (s) assert.ok(v > nlls[s - 1], `smoothing ${s} makes the real names more surprising`); });
    for (const p of levels) for (const row of p) near(row.reduce((a, b) => a + b), 1);

    // Every row in words: what is said to come most often does, and every number is a real count.
    const next = (c) => (c === 'अंत' || c === 'नाम का अंत' ? 0 : at(c));
    chars.forEach((c, row) => {
      const { title, line } = tellRow(chars, counts, row), msg = `${title} | ${line}`, own = counts[row];
      const all = own.reduce((a, b) => a + b), top = Math.max(...own), first = own.flatMap((n, i) => (n === top ? [i] : []));
      const [of, times] = read(title, /(\d+) में से (\d+)/, msg);
      assert.deepEqual([Number(of), Number(times)], [all, top], msg);
      const said = row ? read(title, /^\S के बाद (?:सबसे ज़्यादा |हर बार )?(.*?)(?: बराबर आते हैं| आता है| आया):/, msg)[0] : read(title, /सबसे ज़्यादा (.*) से शुरू/, msg)[0];
      assert.deepEqual(said.split(/, | और /).map(next).sort((a, b) => a - b), first, msg);
      const listed = [...line.matchAll(/(अंत|[a-z]) (\d+)(?=[,।])/g)].map(([, a, n]) => [next(a), Number(n)]);
      assert.deepEqual(listed.sort((a, b) => a[0] - b[0]), own.flatMap((n, i) => (n ? [[i, n]] : [])), msg);
      const missing = own.filter((n, i) => !n && i).length;
      assert.equal(Number((line.match(/बाकी (\d+) अक्षर/) || [0, 0])[1]), missing, msg);
      if (row) assert.equal(/कोई नाम ख़त्म नहीं/.test(line), !own[0], msg);
      // The sum under the picture, with and without smoothing.
      for (const s of [0, 1, SMOOTHEST]) {
        const text = tellSum(chars, counts, row, s);
        const [pct] = read(text, /= ([\d.]+)%$/, text);
        wrote(pct, 100 * m.probs(counts, s)[row][first[0]], text);
        assert.equal(text.includes(`+ ${s}`), s > 0, text);
      }
    });

    // Drawing. Without smoothing no name ever holds a pair that the real names do not have.
    const pairs = (name, cut) => { const t = [...`.${name}${cut ? '' : '.'}`].map(at); return t.slice(1).map((y, i) => counts[t[i]][y]); };
    const run = (s, n) => Array.from({ length: n }, (_, i) => m.name(levels[s], chars, rng(i)));
    let cuts = 0;
    for (const { name, cut } of run(0, 500)) {
      assert.ok(pairs(name, cut).every((n) => n > 0), name);
      assert.ok(name.length >= 1 && name.length <= LONGEST, name);
      if (cut) { cuts++; assert.equal(name.length, LONGEST); }
    }
    assert.ok(cuts > 0 && cuts < 100, `${cuts} of 500 were cut`);
    // “सिर्फ़ पिछला अक्षर”: what was before the last letter changes nothing.
    for (const u of [0.1, 0.4, 0.7, 0.95]) assert.equal(m.next(levels[0], chars, 'ama', () => u), m.next(levels[0], chars, 'kavita', () => u));
    // Experiment 3: with the most smoothing much of what is drawn never came, and the names look less real.
    const strange = (s) => { const all = run(s, 300).flatMap(({ name, cut }) => pairs(name, cut)); return all.filter((n) => !n).length / all.length; };
    assert.ok(strange(1) > 0.05 && strange(SMOOTHEST) > 2 * strange(1), `${strange(1)}, ${strange(SMOOTHEST)}`);

    // One letter drawn, in words.
    const show = (last, s = 0) => tellDraw(last, chars, levels[s], names);
    assert.match(show({ from: 0, to: at('s'), name: 's', end: '' }), /^पहला अक्षर s निकला.*16\.5%.*अब s की row/);
    assert.match(show({ from: at('a'), to: 0, name: 'asha', end: 'end' }), /नाम पूरा हुआ: Asha। यह असली list में भी है/);
    assert.match(show({ from: at('a'), to: 0, name: 'sasha', end: 'end' }), /Sasha। यह असली list में नहीं है/);
    assert.match(show({ from: 0, to: 0, name: '', end: 'end' }, 1), /नाम खाली रहा.*smoothing/);
    assert.match(show({ from: at('a'), to: at('n'), name: 'kamananani'.slice(0, LONGEST), end: 'cut' }), new RegExp(`${LONGEST} अक्षर`));

    // Ten names, in words: counted, not claimed.
    const seen = new Set();
    for (let s = 0; s <= SMOOTHEST; s++) for (let k = 0; k < 40; k++) {
      const ten = Array.from({ length: 10 }, (_, i) => m.name(levels[s], chars, rng(1000 * k + i)));
      const text = tellTen(ten, chars, counts, names, s), msg = `smoothing ${s}: ${ten.map((t) => t.name)} | ${text}`;
      const known = ten.filter((t) => !t.cut && names.has(t.name)).length, all = ten.flatMap((t) => pairs(t.name, t.cut)), odd = all.filter((n) => !n).length;
      if (known) assert.equal(Number(read(text, /^10 में से (\d+)/, msg)[0]), known, msg);
      else assert.match(text, /^इन 10 में से एक भी/, msg);
      if (odd) assert.deepEqual(read(text, /(\d+) जोड़ियों में से (\d+)/, msg).map(Number), [all.length, odd], msg);
      else assert.match(text, s ? /इस बार हर जोड़ी/ : /हर जोड़ी असली नामों से है/, msg);
      seen.add(`${known > 0} ${odd > 0} ${s > 0}`);
    }
    assert.ok(seen.size >= 4, [...seen].join('; '));

    // The average NLL, in words, at every place of the slider.
    nlls.forEach((v, s) => {
      const text = tellNll(chars, counts, s, nlls);
      assert.doesNotMatch(text, /NaN|Infinity|undefined/);
      if (!s) {
        wrote(read(text, /औसत NLL ([\d.]+)/, text)[0], v, text);
        wrote(read(text, /मौका देता, तो ([\d.]+)/, text)[0], Math.log(chars.length), text);
        assert.equal(Number(read(text, /में से (\d+) जोड़ियाँ/, text)[0]), counts.flat().filter((n) => !n).length);
      } else {
        const [from, to] = read(text, /([\d.]+) से बढ़कर ([\d.]+)/, text);
        wrote(from, nlls[0], text);
        wrote(to, v, text);
      }
    });
    assert.ok(nlls.at(-1) < Math.log(chars.length), 'still better than knowing nothing');

    // A typed word.
    const word = (w, s = 0) => tellWord(w, chars, counts, s, nlls[s]);
    assert.equal(word(''), 'ऊपर कोई नाम लिखिए।');
    for (const w of ['xena', 'राम', 'a1', 'q']) assert.match(word(w), /सूची में नहीं है/, w);
    for (const s of [0, 1, SMOOTHEST]) for (const w of [...NAMES, 'priya', 'aa', 'bcd', 'zz', START.word, 'kavitaramesh']) {
      const text = word(w, s), v = m.nll([w], chars, levels[s]);
      assert.doesNotMatch(text, /NaN|Infinity|undefined|∞/, text);
      if (v === Infinity) {
        const t = [...`.${w}.`], never = new Set(t.slice(1).flatMap((y, i) => (counts[at(t[i])][at(y)] ? [] : [`${t[i]}${y}`])));
        assert.equal(s, 0);
        assert.match(text, /number नहीं/, text);
        assert.equal([...text.matchAll(/(?:शुरू में \S|\S के बाद (?:\S|नाम का अंत))(?=,| और| असली)/g)].length, never.size, text);
      } else {
        wrote(read(text, /का NLL ([\d.]+)/, text)[0], v, text);
        const side = Math.abs(v - nlls[s]) < 0.05 ? /लगभग उतना ही/ : v < nlls[s] ? /से कम।/ : /से ज़्यादा।/;
        assert.match(text, side, text);
      }
    }
    // Experiment 2: the word at the start is impossible without smoothing, and gets a number with it.
    assert.equal(m.nll([START.word], chars, levels[0]), Infinity);
    assert.ok(m.nll([START.word], chars, levels[1]) < Infinity && !names.has(START.word));
    assert.match(word(START.word), /p के बाद r/);
    // The page says that a small NLL makes no name good, with two words. True wherever the smoothing slider stands.
    assert.ok(names.has(PLAIN.name) && !names.has(PLAIN.nonsense));
    levels.forEach((p, s) => assert.ok(m.nll([PLAIN.nonsense], chars, p) < nlls[s] && nlls[s] < m.nll([PLAIN.name], chars, p), `smoothing ${s}`));
  },

  'lab-attention'(m, f, { STORY, OWN, REACH, tellWho, tellWhy, tellMask, tellHeard, weightText, sums }) {
    near(m.scores(f.Q, f.K), f.scores);
    near(m.weights(f.scores), f.weights);
    near(m.output(f.weights, f.V), f.out);
    near(m.weights(f.scores, true), f.causal.weights);
    near(m.output(f.causal.weights, f.V), f.causal.out);
    near(m.scores([[1, 2, 3, 4]], [[1, 1, 1, 1]]), [[5]], 1e-9, 'd is the length of a key, here 4');
    near(m.weights([[2000, 0], [-3000, -3000]]), [[1, 0], [0.5, 0.5]], 1e-9, 'large scores make no NaN');

    // The story that the numbers tell when the page opens.
    const at = (w) => STORY.words.indexOf(w), copy = (s) => structuredClone(s);
    assert.ok(STORY.words.length >= 3 && STORY.words.length <= 5);
    const look = (s, causal = false) => m.weights(m.scores(s.Q, s.K), causal);
    const best = (row) => { const top = Math.max(...row); return row.flatMap((v, i) => (top - v < 1e-9 ? [i] : [])); };
    const open = look(STORY);
    assert.deepEqual([best(open[at('उसने')]), best(open[at('पी')]), best(open[at('लाया')])], [[at('रवि')], [at('चाय')], [at('रवि'), at('चाय')]]);
    assert.ok(open[at('उसने')][at('रवि')] > 0.5 && open[at('पी')][at('चाय')] > 0.5, 'and clearly so');

    // Experiment 1: the two numbers of the query change places, and the word listens to the other one.
    const turned = copy(STORY);
    turned.Q[at('उसने')].reverse();
    assert.deepEqual(turned.Q[at('उसने')], [0, 2]);
    assert.deepEqual(best(look(turned)[at('उसने')]), [at('चाय')]);
    const mix = (s) => m.output(look(s), s.V)[at('उसने')];
    assert.ok(mix(STORY)[0] > mix(STORY)[1] && mix(turned)[0] < mix(turned)[1], 'the output follows');
    // Experiment 2: two words with the same key cannot be told apart.
    const twins = copy(STORY);
    twins.K[at('लाया')] = [...STORY.K[at('रवि')]];
    assert.deepEqual(twins.K[at('लाया')], [2, 0]);
    assert.deepEqual(best(look(twins)[at('उसने')]), [at('रवि'), at('लाया')]);
    // Experiment 3: the first word behind the mask, whatever its query.
    for (let x = -REACH; x <= REACH; x++) for (let y = -REACH; y <= REACH; y++) {
      const s = copy(STORY);
      s.Q[0] = [x, y];
      near(look(s, true)[0], [1, 0, 0, 0, 0], 0, 'only itself');
    }

    // The sentences, over many numbers: who, why, what the mask did, and who listens to this word.
    const rand = rng(11), any = () => Math.round((2 * rand() - 1) * REACH);
    const states = [STORY, turned, twins, OWN];
    for (let i = 0; i < 400; i++) { const s = copy(i % 2 ? STORY : OWN); for (const M of [s.Q, s.K]) for (const v of M) { v[0] = any(); v[1] = any(); } states.push(s); }
    const flat = copy(STORY);
    flat.Q = flat.Q.map(() => [0, 0]);
    states.push(flat);
    const quoted = (text) => [...text.matchAll(/“([^”]+)”/g)].map((g) => g[1]);
    const seen = new Set();
    for (const s of states) for (const causal of [false, true]) {
      const w = look(s, causal), full = look(s), n = s.words.length;
      s.words.forEach((me, i) => {
        const free = causal ? i + 1 : n, first = best(w[i].slice(0, free));
        const who = tellWho(s, causal, i), why = tellWhy(s, causal, i), msg = `${JSON.stringify(s)} ${causal} ${me}: ${who} | ${why}`;
        assert.doesNotMatch(who + why, /NaN|undefined|Infinity|null/, msg);
        const named = quoted(who).slice(1);
        if (free === 1) { seen.add('alone'); assert.match(who, /सिर्फ़ खुद/, msg); }
        else if (first.length === free) { seen.add('even'); assert.match(who, /सारे weights बराबर/, msg); assert.match(why, /औसत/, msg); }
        else {
          seen.add(first.length > 1 ? 'shared' : 'one');
          assert.deepEqual([...named, ...(/खुद पर|खुद और|और खुद|खुद, /.test(who) ? [me] : [])].sort(), first.map((j) => s.words[j]).sort(), msg);
          const [score] = read(why, /score (−?[\d.]+)/, msg);
          wrote(score, s.Q[i][0] * s.K[first[0]][0] + s.Q[i][1] * s.K[first[0]][1], msg);
        }
        if (free > 1) assert.ok(who.endsWith(` ${weightText(w[i][first[0]])}`), msg);
        if (free < n && free > 1 && first.length < free) assert.match(why, /दिख रहे शब्दों में/, msg);

        const mask = tellMask(s, i), cut = s.words.slice(i + 1), info = `${msg} | ${mask}`;
        if (causal) {
          if (!cut.length) assert.match(mask, /बाद कोई शब्द नहीं/, info);
          else if (!i) assert.match(mask, /weight 1/, info);
          else {
            assert.deepEqual(quoted(mask).slice(0, cut.length), cut, info);
            const [gone, from] = read(mask, /हिस्सा ([<>]?[\d.]+) .*बँट गया.*पर weight ([<>]?[\d.]+)/, info);
            const [to] = /ही रहा/.test(mask) ? [from] : read(mask, / से ([<>]?[\d.]+) हुआ/, info);
            const top = first[0];
            assert.deepEqual([gone, from, to], [weightText(full[i].slice(i + 1).reduce((a, b) => a + b)), weightText(full[i][top]), weightText(w[i][top])], info);
            assert.ok(w[i][top] > full[i][top] || weightText(w[i][top]) === weightText(full[i][top]), info);
          }
        }
        const fans = s.words.filter((_, j) => { const f1 = causal ? j + 1 : n, b = best(w[j].slice(0, f1)); return (f1 === 1 || b.length < f1) && b.includes(i) && j !== i; });
        const heard = tellHeard(s, causal, i);
        if (fans.length) assert.deepEqual(quoted(heard).slice(1), fans, heard); else assert.match(heard, /किसी और शब्द का सबसे बड़ा weight नहीं/, heard);

        // The sum on paper ends where the table does.
        const paper = sums(s, causal, i), out = m.output(w, s.V)[i];
        assert.doesNotMatch(paper, /NaN|undefined|Infinity|null|--|[+×] −/, paper);
        const ends = [...paper.matchAll(/number: .* = (−?[\d.]+)$/gm)].map((g) => g[1]);
        assert.equal(ends.length, 2, paper);
        ends.forEach((v, k) => wrote(v, out[k], paper));
        assert.equal((paper.match(/^.+: कटा/gm) || []).length, n - free, paper);
      });
    }
    assert.deepEqual([...seen].sort(), ['alone', 'even', 'one', 'shared']);
    // Never a rounded 0 or 1 for something that is only near it.
    assert.deepEqual([1e-9, 0.0004, 0.0006, 0.5, 0.9994, 0.9999].map((p) => weightText(p)), ['<0.001', '<0.001', '0.001', '0.500', '0.999', '>0.999']);
  },

  'lab-diffusion'(m, f, { T, LINEAR, COSINE, START, SEED, at, state, part, tell, tellSchedules, tellPixel, tellBack }) {
    const lin = m.abarLinear(f.T, f.linear.beta_first, f.linear.beta_last), cos = m.abarCosine(f.T, f.cosine.s, f.cosine.beta_max);
    assert.deepEqual([lin.length, cos.length], [f.T, f.T]);
    f.t.forEach((t, i) => { // 1e-6 relative; the fixture has 8 digits
      near(lin[t - 1], f.linear.abar[i], 1e-6 * f.linear.abar[i], `linear, t ${t}`);
      near(cos[t - 1], f.cosine.abar[i], 1e-6 * f.cosine.abar[i], `cosine, t ${t}`);
    });
    near(m.noisy(f.noisy.x0, f.noisy.eps, f.noisy.abar), f.noisy.x);
    assert.deepEqual([LINEAR, COSINE], [lin, cos], 'the page uses the schedules of the fixture');
    assert.deepEqual([at(LINEAR, 0), at(LINEAR, 1), at(COSINE, T)], [1, lin[0], cos[T - 1]]);
    for (const abar of [lin, cos]) abar.forEach((v, i) => { if (i) assert.ok(v < abar[i - 1] && v > 0, `falls at every step, ${i}`); });

    // The noise: around 0, with a spread of 1, so that the numbers keep their spread at every step.
    const rand = rng(SEED), eps = m.gauss(1024, rand), slip = m.gauss(1024, rand);
    const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
    for (const e of [eps, slip]) { assert.ok(Math.abs(mean(e)) < 0.1, `${mean(e)}`); assert.ok(Math.abs(mean(e.map((v) => v * v)) - 1) < 0.15); }

    // Knowing the noise exactly gives the letter back, even from the last step; a mistake grows by factor().
    const x0 = eps.map((_, i) => (i % 3 ? -1 : 1)), back = (t, miss) => x0.map((x, i) => m.clean(m.noisy(x, eps[i], at(lin, t)), eps[i] + miss * slip[i], at(lin, t)));
    const off = (t, miss) => mean(back(t, miss).map((x, i) => Math.abs(x - x0[i])));
    for (const t of [0, 1, 300, 1000]) assert.ok(off(t, 0) < 1e-9, `step ${t}`);
    for (const t of [100, 500, 1000]) near(off(t, 0.2) / mean(slip.map((v) => Math.abs(v * 0.2))), m.factor(at(lin, t)), 1e-6);

    // Two decimals, never a 0 or a 1 for something that is only near it.
    assert.deepEqual([1, 0.9999, 0.6301, 0.0049, 0.00001, 0].map(part), ['1', '>0.99', '0.63', '<0.01', '<0.01', '0']);

    // Both sentences at every step.
    const words = { letter: 'अक्षर ज़्यादा, noise कम', noise: 'noise ज़्यादा, अक्षर कम', gone: 'अक्षर लगभग मिट चुका है' };
    const seen = new Set();
    for (let t = 0; t <= T; t++) {
      const { title, line } = tell(t), msg = `${title} | ${line}`, [a, b] = [at(lin, t), at(cos, t)], [sa, sb] = [state(a), state(b)];
      seen.add(`${sa} ${sb}`);
      assert.doesNotMatch(msg, /NaN|undefined|null|Infinity/, msg);
      assert.ok(title.startsWith(`Step ${t}:`), msg);
      if (!t) { assert.match(title, /साफ़ अक्षर/); continue; }
      for (const [s, v] of [[sa, a], [sb, b]]) assert.equal(s, Math.sqrt(v) < 0.1 ? 'gone' : v > 1 - v ? 'letter' : 'noise', msg);
      if (sa === sb) assert.ok(title.endsWith(`दोनों में ${words[sa]}`), msg);
      else assert.ok(title.endsWith(`linear में ${words[sa]}; cosine में ${words[sb]}`), msg);
      if (/ज़्यादा हिस्सा मिटा दिया/.test(line)) assert.ok(part(Math.sqrt(a)) !== part(Math.sqrt(b)) && a < b, msg);
      if (/लगभग एक जैसे/.test(line)) assert.ok(t < T / 10 && Math.abs(Math.sqrt(a) - Math.sqrt(b)) < 0.02, msg);
      else assert.ok(line.includes(`linear में ${part(Math.sqrt(a))} है और cosine में ${part(Math.sqrt(b))}`), msg);
      assert.equal(/शुद्ध noise/.test(line), sa === 'gone' && sb === 'gone', msg);
      if (/बेकार/.test(line)) {
        const [step, rest] = read(line, /step (\d+) से आगे .* आख़िरी (\d+) steps/, msg).map(Number);
        assert.equal(rest, lin.filter((v) => Math.sqrt(v) < 0.1).length, msg);
        assert.ok(step + rest === T + 1 && t >= step, msg);
      }
    }
    assert.deepEqual([...seen], ['clean clean', 'letter letter', 'noise letter', 'noise noise', 'gone noise', 'gone gone']);

    // Experiment 1: linear loses the letter long before cosine does, by both marks.
    const [h1, h2, g1, g2] = read(tellSchedules(), /step (\d+) पर ही .*में step (\d+) पर। .*step (\d+) पर 0\.1.*step (\d+) पर/, tellSchedules()).map(Number);
    for (const [abar, n, v] of [[lin, h1, 0.5], [cos, h2, 0.5], [lin, g1, 0.01], [cos, g2, 0.01]]) assert.ok(at(abar, n) < v && at(abar, n - 1) >= v, tellSchedules());
    assert.ok(h2 > h1 + 200 && g2 > g1 + 200, tellSchedules());

    // The sum for one pixel: rounded numbers, but the result of the full ones.
    for (const t of [0, 1, 300, 700, 1000]) for (const [x, e] of [[1, -0.53], [1, 1.2], [-1, 0.001], [1, -0.004]]) {
      const text = tellPixel(x, e, t);
      assert.doesNotMatch(text, /NaN|undefined|−0(?![.\d])|[×+] −/, text);
      const [first, second] = read(text, /Linear: .* = (−?[\d.]+)\nCosine: .* = (−?[\d.]+)$/, text);
      wrote(first, m.noisy(x, e, at(lin, t)), text);
      wrote(second, m.noisy(x, e, at(cos, t)), text);
    }

    // The way back in words, for every step and mistake.
    const kinds = new Set();
    for (let t = 0; t <= T; t += 20) for (let k = 0; k <= 10; k++) {
      const miss = k / 20, moved = off(t, miss), { title, line, kind } = tellBack(t, miss, moved), msg = `${t}, ${miss}, ${moved}: ${title} | ${line}`;
      assert.doesNotMatch(msg.slice(msg.indexOf(':')), /NaN|undefined|null|Infinity/, msg);
      assert.equal(/पूरा लौट आया/.test(title), !!t && !miss, msg);
      if (!t || !miss) continue;
      kinds.add(kind);
      const [size, step, times] = read(line, /में (\d+)% .*Step (\d+) पर .*उसे ([\d.,]+) गुना/, msg);
      assert.deepEqual([Number(size), Number(step)], [5 * k, t], msg);
      wrote(times, m.factor(at(lin, t)), msg);
      if (!/0\.01 से भी कम/.test(line)) wrote(read(line, /औसतन ([\d.]+) हट/, msg)[0], moved, msg);
    }
    assert.equal(kinds.size, 4, [...kinds].join());
    // Experiment 2: the same 10% is harmless at step 100 and ruins the letter at step 800.
    assert.deepEqual([100, 800].map((t) => tellBack(t, 0.1, off(t, 0.1)).kind), ['near', 'lost']);
    assert.ok(off(800, 0.1) > 30 * off(100, 0.1));
    // Experiment 3: other noise changes the pictures, not what is left of the letter; the same seed gives the same noise.
    assert.deepEqual(m.gauss(1024, rng(SEED)), eps);
    assert.notDeepEqual(m.gauss(1024, rng(SEED + 1)), eps);
    assert.ok(state(at(lin, START.t)) === 'noise' && state(at(cos, START.t)) === 'letter', 'the page opens where the two differ');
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

test('lab-first-model: new names are announced when they were asked for, never during training', async () => {
  const { mount } = await import(new URL('lab-first-model.js', LABS));
  const lab = mountPlain(mount);
  const heard = () => lab.text('नए नाम:');
  assert.equal(heard(), undefined, 'nothing at the start');
  lab['lfm-names'].click();
  const first = heard();
  assert.equal(first.split(',').length, 8);
  lab['lfm-names'].click();
  assert.notEqual(heard(), first);
  lab['lfm-train'].click();
  assert.equal(heard(), undefined, 'the old names are gone');
  lab['lfm-names'].click();
  assert.equal(heard(), undefined, 'the names change all the time now');
  lab.finish();
  assert.equal(heard(), undefined);
  lab['lfm-names'].click();
  assert.equal(heard().split(',').length, 8);
});

test('draw.js: where a line crosses a square', async () => {
  const { crossing } = await import(new URL('draw.js', LABS));
  const sorted = (ends) => ends.sort((a, b) => a[0] - b[0]);
  near(sorted(crossing([1, 1], -5, 0, 10)), [[0, 5], [5, 0]]);
  near(sorted(crossing([1, 1], -10, 0, 10)), [[0, 10], [10, 0]], 1e-6, 'corner to corner');
  near(crossing([1, 0], -4, 0, 10), [[4, 0], [4, 10]], 1e-6, 'upright');
  assert.equal(crossing([1, 1], 1, 0, 10), null, 'outside');
  assert.equal(crossing([0, 0], 1, 0, 10), null, 'no weights, no line');
});

test('every lab file has a check here', () => {
  assert.deepEqual(built.filter((id) => !CHECKS[id]), []);
});
