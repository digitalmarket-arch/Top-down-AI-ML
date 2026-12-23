// lab-overfit: a curve is fitted to a few noisy points. The more it may bend (its degree), the better it fits the points
// it was made from. Points kept away from it show from where on it only learns those points by heart.
//
// The built-in points: cups of tea sold at one stall against the hour of the day, busy in the morning and the evening.
// Inside the model the hour runs from -1 (6 in the morning) to 1 (10 at night), which keeps high powers small.
import { mark, legend } from './draw.js';

const DEGREES = 11;    // with 12 points, degree 11 can go through all of them
const NOISE = 5;       // cups; how far one day differs from the usual
export const FIRST_SET = 8; // the seed of the first points: here overfitting is easy to see

const hourOf = (x) => 14 + 8 * x;
const usual = (x) => 58 - 150 * (x * x - 0.42) ** 2 - 4 * x;
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);

export const model = {
  /**
   * The polynomial with the smallest squared error, as coefficients in increasing power. It needs more different xs
   * than `degree`. The powers of x are first made perpendicular to each other (Gram-Schmidt), which stays exact enough
   * where the usual normal equations do not.
   */
  polyfit(xs, ys, degree) {
    const cols = Array.from({ length: degree + 1 }, (_, k) => xs.map((x) => x ** k));
    const rest = ys.slice();
    const R = cols.map(() => []);
    const co = [];
    const takeAway = (q, from) => { const r = dot(q, from); for (let i = 0; i < from.length; i++) from[i] -= r * q[i]; return r; };
    cols.forEach((col, k) => {
      R[k][k] = Math.sqrt(dot(col, col));
      const q = col.map((v) => v / R[k][k]);
      for (let j = k + 1; j <= degree; j++) R[k][j] = takeAway(q, cols[j]);
      co[k] = takeAway(q, rest);
    });
    for (let k = degree; k >= 0; k--) {
      for (let j = k + 1; j <= degree; j++) co[k] -= R[k][j] * co[j];
      co[k] /= R[k][k];
    }
    return co;
  },
  polyval: (coeffs, x) => coeffs.reduceRight((sum, a) => sum * x + a, 0),
  mse: (xs, ys, coeffs) => xs.reduce((sum, x, i) => sum + (model.polyval(coeffs, x) - ys[i]) ** 2, 0) / xs.length,

  /** One set of points: `held` is the validation set, `few` 12 training points, `many` the same 12 and 28 more. */
  sales(rand) {
    const draw = (n) => {
      const xs = Array.from({ length: n }, (_, i) => {
        const t = (i + 0.2 + 0.6 * rand()) / n;          // spread over the day, not clumped
        return t - (1 + Math.cos(Math.PI * t)) / 2;      // a little closer at both ends, where a curve swings most
      });
      return { xs, ys: xs.map((x) => Math.max(0, Math.round(usual(x) + NOISE * Math.sqrt(3) * (rand() + rand() + rand() + rand() - 2)))) };
    };
    const held = draw(12), few = draw(12), more = draw(28);
    return { held, few, many: { xs: [...few.xs, ...more.xs], ys: [...few.ys, ...more.ys] } };
  },

  /** For degree 1, 2, …: the curve fitted to `train`, and its typical miss (the root of the mse) on both sets. */
  errors: (train, held, upTo) => Array.from({ length: upTo }, (_, i) => {
    const coeffs = model.polyfit(train.xs, train.ys, i + 1);
    return { degree: i + 1, coeffs, train: Math.sqrt(model.mse(train.xs, train.ys, coeffs)), held: Math.sqrt(model.mse(held.xs, held.ys, coeffs)) };
  }),

  /**
   * What the errors of one degree say, next to those of the degree with the smallest validation error. A validation
   * error near the best is not enough to praise a curve: with few points it can be small by luck.
   */
  state(now, best) {
    if (now.degree < 4) return 'stiff'; // two busy times need a curve with three turns, so at least degree 4
    const byHeart = now.train < now.held / 3; // far closer to its own points than to the others
    if (now.held <= 1.3 * best.held) return byHeart ? 'lucky' : 'good';
    return !byHeart && now.degree < best.degree ? 'close' : 'wild';
  },
};

export function mount(root, ctx) {
  const { h, clear } = ctx;
  let set = FIRST_SET;
  let points, train, rows, best;

  const title = h('h3');
  const status = ctx.caption('');
  status.setAttribute('role', 'status');
  const degree = ctx.slider({ id: 'lof-degree', label: 'Degree:', min: 1, max: DEGREES, value: 1, oninput: () => paint() });
  const amount = ctx.choice({ id: 'lof-count', label: 'Training points', options: [[12, '12'], [40, '40']], value: 12, onchange: () => fit() });
  const fresh = ctx.button('नए आँकड़े लीजिए', () => { set++; points = model.sales(ctx.rng(set)); fit(); }, { id: 'lof-new' });
  const onTrain = ctx.readout('Training error');
  const onHeld = ctx.readout('Validation error');
  const tbody = h('tbody');

  const curve = ctx.canvas({ aspect: 0.68, minH: 230, maxH: 330, draw: drawCurve });
  const errors = ctx.canvas({ aspect: 0.68, minH: 230, maxH: 330, draw: drawErrors });
  for (const chart of [curve, errors]) chart.canvas.style.touchAction = 'auto'; // nothing to drag: a finger scrolls the page
  // A tap on the second chart picks the degree below the finger.
  errors.canvas.style.cursor = 'pointer';
  errors.canvas.addEventListener('click', (e) => {
    const { x0, x1 } = plot(...errors.size());
    degree.set(Math.round(0.5 + ((errors.toLocal(e)[0] - x0) / (x1 - x0)) * DEGREES)); // the slider keeps it inside 1 to 11
    paint();
  });

  const plot = (w, hh) => ({ x0: 34, x1: w - 18, y0: hh - 28, y1: 24 });
  /** Grid lines with their numbers, and the names below. Returns where a value on each axis goes. */
  function axes(g, w, hh, { top, ticks, unit, from, to, names }) {
    const c = ctx.colors();
    const { x0, x1, y0, y1 } = plot(w, hh);
    const X = (v) => x0 + ((v - from) / (to - from)) * (x1 - x0);
    const Y = (v) => y0 - (v / top) * (y0 - y1);
    g.font = `500 13px ${c.body}`;
    g.lineWidth = 1;
    g.strokeStyle = c.line;
    g.fillStyle = c.ink2;
    g.textAlign = 'right';
    for (const v of ticks) {
      const y = Math.round(Y(v)) + 0.5;
      g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
      g.fillText(String(v), x0 - 8, y + 4);
    }
    g.textAlign = 'center';
    for (const [v, text] of names) g.fillText(text, X(v), hh - 8);
    g.textAlign = 'left';
    g.fillText(unit, 0, 12);
    return { c, X, Y, x0, x1, y0, y1 };
  }

  function drawCurve(g, w, hh) {
    const { c, X, Y, x0, x1, y0, y1 } = axes(g, w, hh, { top: 80, ticks: [0, 20, 40, 60, 80], unit: 'Cup', from: -1.04, to: 1.04,
      names: [[-1, '6 am'], [-0.5, '10 am'], [0, '2 pm'], [0.5, '6 pm'], [1, '10 pm']] });
    const { coeffs } = rows[degree.value - 1];
    g.save();
    g.beginPath(); g.rect(x0, y1, x1 - x0, y0 - y1); g.clip(); // a wild curve leaves the chart
    g.beginPath();
    for (let i = 0; i <= 300; i++) { const x = -1 + i / 150; g.lineTo(X(x), Math.max(-1000, Math.min(2000, Y(model.polyval(coeffs, x))))); }
    g.strokeStyle = c.ink; g.lineWidth = 2.5; g.lineJoin = 'round'; g.stroke();
    g.restore();
    train.xs.forEach((x, i) => mark(g, c, 0, X(x), Y(train.ys[i])));
    points.held.xs.forEach((x, i) => mark(g, c, 1, X(x), Y(points.held.ys[i])));
  }

  function drawErrors(g, w, hh) {
    const top = 20;
    const { c, X, Y, y0, y1 } = axes(g, w, hh, { top, ticks: [0, 5, 10, 15, 20], unit: 'Error (cup)', from: 0.5, to: DEGREES + 0.5,
      names: rows.map((r) => [r.degree, String(r.degree)]) });
    const d = degree.value;
    g.fillStyle = c['neel-soft']; // the degree on the slider
    g.fillRect(X(d) - 11, y1, 22, y0 - y1);
    for (const [key, group, dash] of [['train', 0, []], ['held', 1, [6, 4]]]) {
      g.beginPath();
      for (const r of rows) g.lineTo(X(r.degree), Y(Math.min(top, r[key])));
      g.strokeStyle = group ? c.ink : c.neel; g.lineWidth = 2; g.setLineDash(dash); g.stroke(); g.setLineDash([]);
      for (const r of rows) {
        mark(g, c, group, X(r.degree), Y(Math.min(top, r[key])));
        if (r[key] <= top) continue;
        g.fillStyle = c.ink; g.textAlign = 'right'; g.font = `700 13px ${c.body}`;
        g.fillText(`↑ ${Math.round(r[key])}`, X(r.degree) + 10, y1 - 9);
      }
    }
  }

  const cups = (v) => v.toFixed(1);
  function fit() {
    train = amount.value === 12 ? points.few : points.many;
    rows = model.errors(train, points.held, DEGREES);
    best = rows.reduce((a, r) => (r.held < a.held ? r : a));
    clear(tbody).append(...rows.map((r) => h('tr', null, h('th', { scope: 'row', text: String(r.degree) }), h('td', { text: cups(r.train) }), h('td', { text: cups(r.held) }))));
    paint();
  }
  function paint() {
    const now = rows[degree.value - 1];
    const state = model.state(now, best);
    const rote = 'रेखा points रट रही है: overfitting';
    title.textContent = { stiff: 'रेखा कम मुड़ती है: underfitting', good: 'रेखा ने pattern पकड़ लिया', close: 'रेखा pattern के क़रीब है', lucky: rote, wild: rote }[state];
    status.textContent = {
      stiff: `दोनों errors बड़े हैं: training पर ${cups(now.train)} cup, validation पर ${cups(now.held)} cup। रेखा इतनी नहीं मुड़ पाती कि सुबह और शाम, दोनों की भीड़ दिखा सके। Degree बढ़ाइए।`,
      good: `Validation error ${cups(now.held)} cup है, ${now === best ? 'इन सब degrees में सबसे कम' : `सबसे कम वाले (degree ${best.degree}) के आसपास`}। रेखा ने जो सीखा, वह उन points पर भी काम आता है जो उसने नहीं देखे।`,
      close: `Validation error ${cups(now.held)} cup है। सबसे कम वह degree ${best.degree} पर है: ${cups(best.held)} cup। Validation points सिर्फ़ 12 हैं, इसलिए इतना फ़र्क़ संयोग से भी आ सकता है।`,
      lucky: `Training error सिर्फ़ ${cups(now.train)} cup है, पर validation error ${cups(now.held)} cup। रेखा ने training points रट लिए हैं, उनका noise भी, यानी वह उतार-चढ़ाव जो pattern का हिस्सा नहीं है। इस बार validation error ज़्यादा नहीं बढ़ा, पर यह संयोग है। नए आँकड़े लेकर देखिए।`,
      wild: `Training error ${cups(now.train)} cup रह गया, पर validation error ${cups(now.held)} cup है। Degree ${best.degree} पर वह ${cups(best.held)} था। ${now.train < 0.05 ? 'रेखा हर training point से होकर गुज़रती है, पर' : 'रेखा training points के पास आ रही है, पर'} नए points पर चूकती है।`,
    }[state];
    onTrain.set(`${cups(now.train)} cup`);
    onHeld.set(`${cups(now.held)} cup`);
    curve.canvas.setAttribute('aria-label', `दिन के समय के सामने बिके cup, ${train.xs.length} training और 12 validation points, और degree ${now.degree} की रेखा`);
    errors.canvas.setAttribute('aria-label', `Degree 1 से ${DEGREES} तक दोनों errors। Degree ${now.degree} पर training ${cups(now.train)}, validation ${cups(now.held)}। सारे numbers नीचे की table में हैं।`);
    curve.redraw();
    errors.redraw();
  }

  points = model.sales(ctx.rng(set));
  root.append(title,
    ctx.caption('Chai की एक दुकान के आँकड़े (सीखने के लिए बनाए हुए): हर निशान बताता है कि किसी दिन, किसी समय कितने cup बिके। यहाँ model एक रेखा है, जो समय देखकर बिक्री का अंदाज़ा लगाती है। रेखा सिर्फ़ training points से बनती है। Validation points उसे नहीं दिखाए जाते, उनसे सिर्फ़ जाँच होती है।'),
    ctx.controls(degree.el, amount.el, fresh),
    ctx.caption('Degree बताता है कि रेखा कितना मुड़ सकती है: degree 1 पर सीधी, degree 2 पर ज़्यादा से ज़्यादा एक मोड़, degree 4 पर तीन। Error वाले graph को छूकर भी degree चुन सकते हैं।'),
    legend([['square', 'Training'], ['dot', 'Validation']]),
    h('div', { class: 'lab-two' },
      h('div', { class: 'lab-chart' }, h('b', { text: 'बिक्री और model की रेखा' }), curve.el),
      h('div', { class: 'lab-chart' }, h('b', { text: 'हर degree पर error' }), errors.el)),
    ctx.readouts(onTrain.el, onHeld.el),
    status,
    ctx.caption('Error ऐसे निकलता है: हर point पर अंदाज़े और असली बिक्री का फ़र्क़, उसका वर्ग, फिर सबका औसत। इसे mean squared error (MSE) कहते हैं। यहाँ उसका वर्गमूल दिखाया है, ताकि जवाब cup में रहे।'),
    h('details', null, h('summary', { text: 'हर degree के errors table में देखिए' }),
      h('div', { class: 'lab-wide' }, h('table', null, h('thead', null, h('tr', null, ['Degree', 'Training', 'Validation'].map((t) => h('th', { scope: 'col', text: t })))), tbody))),
    ctx.tryThis([
      'Degree को 1 से 11 तक एक-एक करके बढ़ाइए। Training error किस तरफ़ जाता है? Validation error किस degree के बाद फिर बढ़ने लगता है?',
      '“नए आँकड़े लीजिए” चार-पाँच बार दबाइए, पहले degree 4 पर, फिर degree 11 पर। कौन-सी रेखा हर बार लगभग वैसी ही रहती है, और कौन-सी हर बार बदल जाती है?',
      'पहले अंदाज़ा लगाकर लिखिए: degree 11 ही रहे, पर training points 12 की जगह 40 हों, तो validation error घटेगा या बढ़ेगा? और training error? अब बदलकर मिलाइए।',
    ]));
  fit();
}
