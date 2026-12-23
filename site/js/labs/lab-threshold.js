// lab-threshold: 60 old leads of a furniture shop, each with the score that a model gave it and with what became of it.
// The learner moves the threshold above which the team calls, and sees who is called, what that is worth, and that the
// best threshold follows from the price of a call and the worth of a customer.
import { mark, legend } from './draw.js';

const BOUGHT = [0.93, 0.88, 0.81, 0.74, 0.66, 0.55, 0.43, 0.31, 0.16];
const DID_NOT = [
  0.85, 0.77, 0.71, 0.68, 0.62, 0.6, 0.57, 0.53, 0.5, 0.49, 0.47, 0.45, 0.41, 0.4, 0.38, 0.37, 0.36, 0.35, 0.34, 0.33, 0.3, 0.29, 0.28, 0.27, 0.26, 0.25,
  0.25, 0.24, 0.23, 0.22, 0.21, 0.2, 0.19, 0.18, 0.18, 0.17, 0.15, 0.14, 0.13, 0.12, 0.12, 0.11, 0.1, 0.09, 0.08, 0.08, 0.07, 0.06, 0.05, 0.04, 0.03,
];
export const SCORES = [...BOUGHT, ...DID_NOT];
export const LABELS = SCORES.map((_, i) => (i < BOUGHT.length ? 1 : 0));
export const START = { t: 0.5, cost: 150, gain: 2000 };
export const COST = [10, 600];     // ₹ for one call
export const GAIN = [500, 10000];  // ₹ earned from one customer
const MARK = 12;                   // the room of one mark on the picture, in pixels
const GRIP = 22;                   // how far from the line a finger still takes hold of it
const SIDEWAYS = 4;                // from here on a hold moves the line, in pixels

const rupees = (v) => `₹${Math.abs(v).toLocaleString('en-IN')}`;
const signed = (v) => (v < 0 ? '−' : '') + rupees(v);
const percent = (v) => `${Math.round(v * 100)}%`;
const calls = (n) => (n === 1 ? '1 call' : `${n} calls`);
const called = (cm) => cm.tp + cm.fp;
const range = ({ from, to }) => (from === to ? to.toFixed(2) : `${from.toFixed(2)} से ${to.toFixed(2)}`);

export const model = {
  /** A lead is called when its score is `t` or more. tp and fp: called, and became a customer or not; fn and tn: left out. */
  confusion(scores, labels, t) {
    const cm = { tp: 0, fp: 0, fn: 0, tn: 0 };
    scores.forEach((s, i) => { cm[s >= t ? (labels[i] ? 'tp' : 'fp') : (labels[i] ? 'fn' : 'tn')]++; });
    return cm;
  },
  /** Each from 0 to 1, or null where it would be 0/0. */
  metrics({ tp, fp, fn, tn }) {
    const share = (part, all) => (all ? part / all : null);
    return { precision: share(tp, tp + fp), recall: share(tp, tp + fn), accuracy: share(tp + tn, tp + fp + fn + tn) };
  },
  profit: (cm, gain, cost) => cm.tp * gain - called(cm) * cost,

  /** The thresholds with the highest profit, `from` to `to`. Of two that earn the same, the one with fewer calls. */
  best(scores, labels, gain, cost) {
    const steps = [...new Set(scores)].sort((a, b) => b - a); // every other threshold calls the same leads as one of these
    const after = (s) => Math.round(s * 100 + 1) / 100;
    let top = { from: after(steps[0]), to: 1, profit: 0, cm: model.confusion(scores, labels, 1) };
    steps.forEach((s, i) => {
      const cm = model.confusion(scores, labels, s), profit = model.profit(cm, gain, cost);
      if (profit > top.profit) top = { from: i + 1 < steps.length ? after(steps[i + 1]) : 0, to: s, profit, cm };
    });
    return top;
  },

  /** What the page says about threshold `t`: a title, what happens there next to the best one, and a word on accuracy. */
  tell(scores, labels, t, gain, cost) {
    const cm = model.confusion(scores, labels, t), profit = model.profit(cm, gain, cost), top = model.best(scores, labels, gain, cost);
    const all = scores.length, n = called(cm), yes = cm.tp + cm.fn, no = all - yes;
    const money = profit > 0 ? `नफ़ा ${rupees(profit)}` : profit < 0 ? `नुक़सान ${rupees(profit)}` : 'न नफ़ा, न नुक़सान';

    const here = !n ? `Threshold सबसे ऊँचे score (${Math.max(...scores).toFixed(2)}) से ऊपर है, इसलिए किसी को call नहीं किया। न ख़र्च हुआ, न कमाई, और सारे ${yes} customer छूट गए।`
      : (n === all ? `Threshold इतना नीचे है कि सारे ${all} leads को call किया` : `${n} lead${n > 1 ? 's' : ''} को call किया`)
        + `: ${cm.tp} customer ${cm.tp > 1 ? 'बने' : 'बना'}, ${cm.fp ? `${calls(cm.fp)} बेकार ${cm.fp > 1 ? 'गईं' : 'गई'}` : 'एक भी call बेकार नहीं गई'}। `
        + (cm.fn ? `${cm.fn} customer छूट ${cm.fn > 1 ? 'गए' : 'गया'}।` : 'कोई customer नहीं छूटा।');
    const more = called(top.cm) - n, won = top.cm.tp - cm.tp, way = more > 0 ? 'ज़्यादा' : 'कम';
    const there = !top.profit ? 'इन दामों पर किसी भी threshold पर नफ़ा नहीं बनता। सबसे अच्छा नतीजा ₹0 है, यानी call न करना।'
      : profit === top.profit ? 'इन दामों पर इससे ज़्यादा नफ़ा किसी और threshold पर नहीं।'
        : `सबसे ज़्यादा नफ़ा ${rupees(top.profit)} है, threshold ${range(top)} पर: वहाँ ${calls(Math.abs(more))} ${way} ${Math.abs(more) > 1 ? 'हैं' : 'है'} और customer ${won ? `${Math.abs(won)} ${way}` : 'उतने ही'}।`;

    const right = cm.tp + cm.tn;
    const accuracy = `किसी को call न करें, तब भी accuracy ${percent(no / all)} रहती है, क्योंकि ${all} में से ${no} leads वैसे भी customer नहीं बने। `
      + (!n ? 'अभी यही हो रहा है: accuracy अच्छी दिखती है, पर customer एक भी नहीं मिला।'
        : `अभी accuracy ${percent(right / all)} है, ${right < no ? 'यानी उससे कम' : right > no ? 'यानी उससे ज़्यादा' : 'यानी उतनी ही'}, ${right <= no && profit > 0 ? 'फिर भी' : 'और'} ${profit ? money : 'नफ़ा ₹0'} है।`);
    return { title: `${money}: ${n ? `${calls(n)}, ${cm.tp} customer` : 'एक भी call नहीं'}`, text: `${here} ${there}`, accuracy };
  },
};

/** The row of each mark when marks at `xs` may not come closer than `gap` in one row: as low as there is room. */
export function stack(xs, gap) {
  const rows = [], level = [];
  for (const i of xs.map((_, k) => k).sort((a, b) => xs[a] - xs[b])) {
    let r = rows.findIndex((last) => xs[i] - last >= gap);
    if (r < 0) r = rows.length;
    rows[r] = xs[i];
    level[i] = r;
  }
  return level;
}

export function mount(root, ctx) {
  const { h } = ctx;
  const at = ctx.slider({ id: 'lth-t', label: 'Threshold:', min: 0, max: 1, step: 0.01, value: START.t, fmt: (v) => v.toFixed(2), oninput: () => paint() });
  const cost = ctx.slider({ id: 'lth-cost', label: 'एक call का ख़र्च:', min: COST[0], max: COST[1], step: 10, value: START.cost, fmt: rupees, oninput: () => paint() });
  const gain = ctx.slider({ id: 'lth-gain', label: 'एक customer से कमाई:', min: GAIN[0], max: GAIN[1], step: 100, value: START.gain, fmt: rupees, oninput: () => paint() });
  for (const s of [cost, gain]) s.input.setAttribute('aria-valuetext', rupees(s.value));

  const title = h('h3');
  const text = ctx.caption('');
  const aside = ctx.caption('');
  const heard = ctx.announcer();
  const sum = h('div', { class: 'lab-out' });
  const [precision, recall, accuracy] = ['Precision', 'Recall', 'Accuracy'].map((name) => ({ ...ctx.readout(name), why: h('span') }));

  // ---- the confusion matrix: plain names first ----
  const cell = (key, good, what, name) => {
    const n = h('b');
    return { key, n, el: h('td', { class: good ? 'good' : 'bad' }, n, h('span', { text: what }), h('small', { text: name })) };
  };
  const cells = [
    cell('tp', true, 'Call किया और customer बना', 'TP, true positive'),
    cell('fp', false, 'Call किया, पर बना नहीं', 'FP, false positive'),
    cell('fn', false, 'छोड़ दिया, पर बन सकता था', 'FN, false negative'),
    cell('tn', true, 'छोड़ दिया, ठीक किया', 'TN, true negative'),
  ];
  const table = h('table', { class: 'lab-cm' }, h('caption', { text: 'Confusion matrix: 60 leads चार ख़ानों में। Positive यानी call किया, true यानी फ़ैसला सही रहा।' }),
    h('tr', null, cells[0].el, cells[1].el), h('tr', null, cells[2].el, cells[3].el));

  // ---- the two pictures, one above the other on the same scale ----
  const dots = ctx.canvas({ aspect: 0.4, minH: 190, maxH: 210, draw: drawDots });
  const curve = ctx.canvas({ aspect: 0.5, minH: 190, maxH: 230, draw: drawCurve });
  const span = (w) => ({ x0: 38, x1: w - 14 });
  const place = (w) => { const { x0, x1 } = span(w); return (t) => x0 + t * (x1 - x0); };

  // The line can be taken hold of in both pictures, and a click elsewhere brings it there. A finger that moves up or down
  // still scrolls the page.
  for (const chart of [dots, curve]) {
    const { canvas } = chart;
    const here = (e) => { const { x0, x1 } = span(chart.size()[0]); return (chart.toLocal(e)[0] - x0) / (x1 - x0); };
    const near = (e) => Math.abs(chart.toLocal(e)[0] - place(chart.size()[0])(at.value)) <= GRIP;
    const move = (t) => { at.set(Math.max(0, Math.min(1, t))); paint(); };
    let held = null, dragged = false;
    canvas.style.touchAction = 'pan-y';
    canvas.style.cursor = 'pointer';
    canvas.addEventListener('pointerdown', (e) => {
      dragged = false;
      if (e.button === 0 && near(e)) { held = { off: here(e) - at.value, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!held) { canvas.style.cursor = near(e) ? 'ew-resize' : 'pointer'; return; }
      const dx = Math.abs(e.clientX - held.x);
      if (dx > SIDEWAYS && dx > Math.abs(e.clientY - held.y)) dragged = true; // else it may still become a scroll or a click
      if (dragged) move(here(e) - held.off);
    });
    for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, () => { held = null; });
    canvas.addEventListener('click', (e) => { if (!dragged) move(here(e)); dragged = false; });
  }

  function scale(g, w, hh, c) {
    const X = place(w);
    g.font = `500 13px ${c.body}`;
    g.fillStyle = c.ink2; g.textAlign = 'center';
    for (const v of [0, 0.25, 0.5, 0.75, 1]) g.fillText(String(v), X(v), hh - 7);
    return X;
  }

  function drawDots(g, w, hh) {
    const c = ctx.colors(), X = scale(g, w, hh, c), { x0, x1 } = span(w);
    const top = 24, base = hh - 24, line = X(at.value);
    g.fillStyle = c['neel-soft'];
    g.fillRect(line, top, X(1) + 10 - line, base - top); // everything called: a lead sits half a step right of its score, so it is never on the line
    g.strokeStyle = c.line; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x0, base + 0.5); g.lineTo(X(1) + 10, base + 0.5); g.stroke();

    const groups = [1, 0].map((one) => { const xs = SCORES.filter((_, i) => LABELS[i] === one).map((s) => X(s + 0.005)); return { one, xs, rows: stack(xs, MARK) }; });
    const room = (n) => (Math.max(...groups[n].rows) + 1) * MARK;
    const middle = Math.round(top + (base - top) * (room(0) + 8) / (room(0) + room(1) + 16)) + 0.5;
    g.beginPath(); g.moveTo(x0, middle); g.lineTo(X(1) + 10, middle); g.stroke();
    for (const { one, xs, rows } of groups) xs.forEach((x, i) => {
      g.globalAlpha = x > line ? 1 : 0.5; // left out: pale
      mark(g, c, one, x, middle + (one ? -1 : 1) * (10 + rows[i] * MARK));
    });
    g.globalAlpha = 1;

    g.strokeStyle = c.ink; g.lineWidth = 3;
    g.beginPath(); g.moveTo(line, 12); g.lineTo(line, base); g.stroke();
    g.beginPath(); g.arc(line, 11, 9, 0, 7); g.fillStyle = c.ink; g.fill();
    g.fillStyle = c.surface;
    for (const d of [-1, 1]) { g.beginPath(); g.moveTo(line + 6 * d, 11); g.lineTo(line + 2 * d, 7.5); g.lineTo(line + 2 * d, 14.5); g.fill(); }
    // Each side says what happens to it, where there is room.
    g.font = `700 13px ${c.body}`; g.fillStyle = c.ink;
    for (const [words, side] of [['Call किया →', 1], ['← छोड़ दिया', -1]]) {
      const size = g.measureText(words).width + 15;
      if (side > 0 ? line + size > w : line - size < 0) continue;
      g.textAlign = side > 0 ? 'left' : 'right';
      g.fillText(words, line + 15 * side, 16);
    }
  }

  function drawCurve(g, w, hh) {
    const c = ctx.colors(), X = scale(g, w, hh, c), { x0, x1 } = span(w), y1 = 24, y0 = hh - 26;
    const profits = Array.from({ length: 101 }, (_, i) => profitAt(i / 100));
    const [lo, hi] = [Math.min(0, ...profits), Math.max(0, ...profits)];
    // Three or four grid lines, a round number of ₹ apart.
    const rough = Math.max(hi - lo, 100) / 4, ten = 10 ** Math.floor(Math.log10(rough));
    const every = ten * [1, 2, 5, 10].find((k) => k * ten >= rough);
    const from = Math.floor(lo / every) * every, to = Math.ceil(hi / every) * every;
    const Y = (v) => y0 - ((v - from) / (to - from)) * (y0 - y1);
    g.textAlign = 'right';
    for (let v = from; v <= to; v += every) {
      const y = Math.round(Y(v)) + 0.5;
      g.strokeStyle = v ? c.line : c.ink2; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
      g.fillText(String(v / 1000).replace('-', '−'), x0 - 7, y + 4);
    }
    g.textAlign = 'left';
    g.fillText('नफ़ा (₹ हज़ार)', 0, 12);

    // The profit only changes where the line passes a lead, so the curve goes in steps.
    g.beginPath();
    profits.forEach((v, i) => { g.lineTo(X(Math.max(0, (i - 0.5) / 100)), Y(v)); g.lineTo(X(Math.min(1, (i + 0.5) / 100)), Y(v)); });
    g.strokeStyle = c.neel; g.lineWidth = 2.5; g.lineJoin = 'round'; g.stroke();
    const top = model.best(SCORES, LABELS, gain.value, cost.value), x = X((top.from + top.to) / 2), y = Y(top.profit);
    g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x - 6, y - 16); g.lineTo(x + 6, y - 16);
    g.fillStyle = c.mor; g.fill();
    g.strokeStyle = c.ink; g.lineWidth = 1.5; g.setLineDash([5, 4]);
    g.beginPath(); g.moveTo(X(at.value), y1); g.lineTo(X(at.value), y0); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.arc(X(at.value), Y(profitAt(at.value)), 7, 0, 7);
    g.fillStyle = c.genda; g.fill(); g.strokeStyle = c.ink; g.lineWidth = 2; g.stroke();
  }
  const profitAt = (t) => model.profit(model.confusion(SCORES, LABELS, t), gain.value, cost.value);

  function paint() {
    const t = at.value, cm = model.confusion(SCORES, LABELS, t), m = model.metrics(cm), n = called(cm);
    const said = model.tell(SCORES, LABELS, t, gain.value, cost.value);
    if (title.textContent) heard.say(`${said.title}। ${said.text}`); // not when the page opens
    title.textContent = said.title;
    text.textContent = said.text;
    aside.textContent = said.accuracy;
    for (const s of [cost, gain]) s.input.setAttribute('aria-valuetext', rupees(s.value));
    for (const { key, n: number } of cells) number.textContent = String(cm[key]);
    precision.set(m.precision === null ? '0 ÷ 0' : percent(m.precision));
    precision.why.textContent = m.precision === null ? 'किसी को call नहीं किया, इसलिए precision निकल ही नहीं सकती।' : `${cm.tp} ÷ ${n}: जिन्हें call किया, उनमें से कितने customer बने।`;
    recall.set(percent(m.recall));
    recall.why.textContent = `${cm.tp} ÷ ${cm.tp + cm.fn}: जो customer बने, उनमें से कितनों तक call पहुँची।`;
    accuracy.set(percent(m.accuracy));
    accuracy.why.textContent = `(${cm.tp} + ${cm.tn}) ÷ ${SCORES.length}: सारे leads में से कितनों पर फ़ैसला सही रहा।`;
    sum.textContent = `नफ़ा = customer × कमाई − calls × ख़र्च\n${cm.tp} × ${rupees(gain.value)} − ${n} × ${rupees(cost.value)} =\u00a0${signed(profitAt(t))}`;

    dots.canvas.setAttribute('aria-label', `${SCORES.length} leads अपने score पर, 0 से 1 तक: ऊपर ${BOUGHT.length} जो customer बने, नीचे ${DID_NOT.length} जो नहीं बने। Threshold ${t.toFixed(2)} के दाईं तरफ़ ${n} leads हैं।`);
    const top = model.best(SCORES, LABELS, gain.value, cost.value);
    curve.canvas.setAttribute('aria-label', `हर threshold पर नफ़ा। Threshold ${t.toFixed(2)} पर ${signed(profitAt(t))}। सबसे ज़्यादा ${rupees(top.profit)}, threshold ${range(top)} पर।`);
    dots.redraw();
    curve.redraw();
  }

  root.append(title, heard.el,
    ctx.caption('एक furniture showroom के 60 पुराने leads (सीखने के लिए बनाए हुए): 9 customer बने, 51 नहीं। Model ने हर lead को 0 से 1 तक score दिया: जितना बड़ा score, customer बनने की उतनी उम्मीद। Threshold वह सीमा है जहाँ से team call करती है: score उसके बराबर या ऊपर हो, तो call।'),
    ctx.controls(at.el, cost.el, gain.el),
    h('div', { class: 'lab-split' }, h('div', null,
      h('div', { class: 'lab-chart' },
        h('b', { text: 'हर lead अपने score पर' }),
        legend([['ripe', 'Customer बना'], ['raw', 'नहीं बना']]),
        dots.el),
      h('div', { class: 'lab-side' },
        text, sum, table,
        h('ul', { class: 'lab-sums' }, [precision, recall, accuracy].map((r) => h('li', null, r.el, r.why)))),
      h('div', { class: 'lab-chart' },
        h('b', { text: 'हर threshold पर नफ़ा' }), curve.el,
        ctx.caption('पीला गोला अभी का threshold है, हरा तीर सबसे ज़्यादा नफ़े की जगह। दोनों चित्रों में खड़ी रेखा को पकड़कर भी खिसका सकते हैं।')))),
    h('h3', { class: 'lab-part', text: 'Accuracy यहाँ धोखा क्यों देती है' }),
    aside,
    ctx.caption('ध्यान दीजिए: accuracy हर ग़लत फ़ैसले को बराबर गिनती है, ₹ में वे बराबर नहीं होते। बेकार call में सिर्फ़ उस call का ख़र्च जाता है। Customer छूटे तो उसकी पूरी कमाई जाती है, बस एक call का ख़र्च बचता है।'),
    ctx.tryThis([
      'Threshold को 0 से 1 तक धीरे-धीरे खिसकाइए और table देखिए। छूटे customer कम करने पर बेकार calls का क्या होता है? नफ़ा सबसे ज़्यादा कहाँ है?',
      'Threshold 1 पर accuracy और नफ़ा लिखिए, फिर 0.31 पर। Client को report में इनमें से कौन-सा number पहले दिखाएँगे, और क्यों?',
      'पहले अंदाज़ा लगाकर लिखिए: call का ख़र्च ₹150 से बढ़कर ₹500 हो जाए, तो सबसे ज़्यादा नफ़े वाला threshold बाईं तरफ़ जाएगा या दाईं तरफ़? और customer से कमाई ₹2,000 से घटकर ₹500 रह जाए तो? अब call का ख़र्च बदलकर मिलाइए, फिर उसे ₹150 पर लौटाकर कमाई बदलिए।',
    ]));
  paint();
}
