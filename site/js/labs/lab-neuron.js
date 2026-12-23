// lab-neuron: one neuron decides whether a mango is ripe, from two numbers. The learner sets its two weights and its
// bias and sees the decision line move over 16 mangoes.
import { mark, legend, shade, crossing } from './draw.js';

const TOP = 10;   // both inputs run from 0 to 10
const GRID = 40;  // the shading is worked out at 41 × 41 places
/** [yellow, soft, ripe]. Neither number alone sorts them: some are yellow but hard, some green but soft. */
export const MANGOES = [
  [7.1, 8.2, 1], [8.3, 6.4, 1], [9.1, 7.9, 1], [6.1, 6.8, 1], [8.8, 4.1, 1], [4.8, 8.6, 1], [9.4, 6.1, 1], [6.9, 5.3, 1],
  [2.1, 2.2, 0], [3.2, 4.1, 0], [1.1, 5.2, 0], [4.2, 1.4, 0], [5.4, 3.1, 0], [2.4, 6.9, 0], [7.6, 1.6, 0], [2.9, 0.9, 0],
];

export const model = {
  sigmoid: (z) => 1 / (1 + Math.exp(-z)),
  /** The output of a neuron with weights `w` and bias `b` for the inputs `x`. */
  out: (w, b, x) => model.sigmoid(w.reduce((sum, v, i) => sum + v * x[i], b)),
  /**
   * The sum before the sigmoid as the page writes it, with 2 decimals. Weights and inputs have one decimal each, so this
   * is the exact sum; adding up the plain numbers can miss 0 by a hair, and y would then be less than 0.5 on the boundary.
   */
  z: (w, b, x) => Math.round(w.reduce((sum, v, i) => sum + v * x[i], b) * 100) / 100 || 0, // || 0: no "-0"
  /** y with 2 decimals, or 3 when 0.50 would be written for a y that is less. */
  yText: (y) => (y < 0.5 && y.toFixed(2) === '0.50' ? y.toFixed(3) : y.toFixed(2)),
};

const minus = (text) => text.replace('-', '−');
const ripe = (y) => (y >= 0.5 ? 'पका' : 'कच्चा');

export function mount(root, ctx) {
  const { h } = ctx;
  let at = 5; // the mango whose sum is written out

  const weight = (id, label, value) => ctx.slider({ id, label, min: -2, max: 2, step: 0.1, value, fmt: (v) => minus(v.toFixed(1)), oninput: () => paint() });
  const w1 = weight('lnu-w1', 'w1, पीलेपन का weight:', 0.5);
  const w2 = weight('lnu-w2', 'w2, नरमी का weight:', 0);
  const bias = ctx.slider({ id: 'lnu-b', label: 'b, bias:', min: -15, max: 5, step: 0.5, value: -3, fmt: (v) => minus(v.toFixed(1)), oninput: () => paint() });
  const next = ctx.button('अगला आम', () => { at = (at + 1) % MANGOES.length; paint(); }, { id: 'lnu-next' });

  const title = h('h3');
  const status = h('p', { class: 'sr', role: 'status' }); // the count once more, read out when it changes
  const right = ctx.readout('सही पहचाने');
  const output = ctx.readout('चुने हुए आम का y');
  const sum = h('p', { class: 'lab-out' });
  const note = ctx.caption('');

  const chart = ctx.canvas({ aspect: 1, minH: 230, maxH: 460, draw });
  chart.canvas.style.touchAction = 'auto'; // nothing to drag: a finger scrolls the page
  chart.canvas.style.cursor = 'pointer';
  chart.canvas.addEventListener('click', (e) => {
    const [px, py] = chart.toLocal(e), { X, Y } = plot(...chart.size());
    const far = ([x1, x2]) => Math.hypot(X(x1) - px, Y(x2) - py);
    at = MANGOES.reduce((best, m, i) => (far(m) < far(MANGOES[best]) ? i : best), 0);
    paint();
  });

  const weights = () => [w1.value, w2.value];
  const y = (m) => model.sigmoid(model.z(weights(), bias.value, m));
  const wrong = (m) => (y(m) >= 0.5) !== (m[2] === 1);

  function plot(w, hh) {
    const box = { x0: 24, x1: w - 8, y0: hh - 44, y1: 26 };
    return { box, X: (v) => box.x0 + (v / TOP) * (box.x1 - box.x0), Y: (v) => box.y0 - (v / TOP) * (box.y0 - box.y1) };
  }
  function draw(g, w, hh) {
    const c = ctx.colors();
    const { box, X, Y } = plot(w, hh);
    const ps = [];
    for (let r = 0; r <= GRID; r++) for (let k = 0; k <= GRID; k++) ps.push(y([(k / GRID) * TOP, (1 - r / GRID) * TOP]));
    shade(g, c, box, ps, GRID);
    g.strokeStyle = c.line; g.lineWidth = 1;
    g.strokeRect(box.x0, box.y1, box.x1 - box.x0, box.y0 - box.y1);

    g.font = `500 13px ${c.body}`;
    g.fillStyle = c.ink2;
    for (const v of [0, 5, 10]) {
      g.textAlign = v === TOP ? 'right' : 'center';
      g.fillText(String(v), X(v), box.y0 + 17);
      g.textAlign = 'right';
      g.fillText(String(v), box.x0 - 7, Y(v) + 5);
    }
    g.textAlign = 'center';
    g.fillText('पीलापन →', X(5), hh - 6);
    g.textAlign = 'left';
    g.fillText('↑ नरमी', 0, 13);

    // The lines where the output is 0.1, 0.5 and 0.9: there z is −2.2, 0 and 2.2.
    const lines = [0.1, 0.9, 0.5].map((p) => [p, crossing(weights(), bias.value - Math.log(p / (1 - p)), 0, TOP)]).filter(([, ends]) => ends);
    for (const [p, [from, to]] of lines) {
      g.beginPath(); g.moveTo(X(from[0]), Y(from[1])); g.lineTo(X(to[0]), Y(to[1]));
      g.strokeStyle = c.ink; g.lineWidth = p === 0.5 ? 3 : 1.5;
      g.setLineDash(p === 0.5 ? [] : [6, 4]); g.stroke(); g.setLineDash([]);
    }

    for (const m of MANGOES) {
      const x = X(m[0]), yy = Y(m[1]);
      if (wrong(m)) { // a cross behind the mark, so that the mark still says what the mango is
        g.beginPath();
        for (const s of [-1, 1]) { g.moveTo(x - 11 * s, yy - 11); g.lineTo(x + 11 * s, yy + 11); }
        for (const [colour, width] of [[c.surface, 6], [c.kumkum, 3]]) { g.strokeStyle = colour; g.lineWidth = width; g.stroke(); }
      }
      mark(g, c, m[2], x, yy);
    }
    g.beginPath(); g.arc(X(MANGOES[at][0]), Y(MANGOES[at][1]), 16, 0, 7);
    g.strokeStyle = c.ink; g.lineWidth = 2; g.stroke();

    g.font = `700 13px ${c.body}`;
    g.lineJoin = 'round';
    g.strokeStyle = c.surface;
    g.lineWidth = 5;
    g.fillStyle = c.ink;
    const write = (text, x, yy) => { g.strokeText(text, x, yy); g.fillText(text, x, yy); };
    // Each side says its answer, in the corner where the neuron is surest of it.
    const corners = [[0, 0], [0, TOP], [TOP, 0], [TOP, TOP]].sort((p, q) => y(p) - y(q));
    for (const [corner, is] of [[corners[0], false], [corners[3], true]]) {
      if ((y(corner) >= 0.5) !== is) continue;
      g.textAlign = corner[0] ? 'right' : 'left';
      write(is ? 'पका' : 'कच्चा', X(corner[0]) + (corner[0] ? -8 : 8), Y(corner[1]) + (corner[1] ? 18 : -9));
    }
    // Each line says its output at its upper end, inside the square.
    g.textAlign = 'center';
    for (const [p, ends] of lines) {
      const [x1, x2] = ends[0][1] > ends[1][1] ? ends[0] : ends[1];
      const x = Math.max(box.x0 + 16, Math.min(box.x1 - 16, X(x1))), yy = Math.max(box.y1 + 16, Math.min(box.y0 - 8, Y(x2) + 5));
      write(p.toFixed(1), x, yy);
    }
  }

  function paint() {
    const [a, b2] = weights(), b = bias.value, m = MANGOES[at];
    const n = MANGOES.filter((v) => !wrong(v)).length;
    title.textContent = n === MANGOES.length ? `सारे ${n} आम सही पहचाने गए` : `${MANGOES.length} में से ${n} आम सही पहचाने गए`;
    if (status.textContent !== title.textContent) status.textContent = title.textContent;
    right.set(`${n}/${MANGOES.length}`);
    const out = y(m), z = model.z([a, b2], b, m);
    output.set(model.yText(out));
    sum.textContent = minus(`z = ${a.toFixed(1)}`) + ` × ${m[0]} ${b2 < 0 ? '−' : '+'} ${Math.abs(b2).toFixed(1)} × ${m[1]} ${b < 0 ? '−' : '+'} ${Math.abs(b).toFixed(1)} = ${minus(z.toFixed(2))}\n`
      + `y = sigmoid(${minus(z.toFixed(2))}) = ${model.yText(out)}\nजवाब: ${ripe(out)}। असल में: ${m[2] ? 'पका' : 'कच्चा'}।`;
    const line = crossing([a, b2], b, 0, TOP);
    note.textContent = line ? 'मोटी रेखा पर y ठीक 0.5 है। यही decision boundary है: उसके एक तरफ़ जवाब “पका”, दूसरी तरफ़ “कच्चा”। टूटी रेखाओं पर y 0.1 और 0.9 है। ध्यान दीजिए: रेखा से दूर जाने पर y 0 या 1 के पास पहुँचता है, यानी neuron का भरोसा बढ़ता है।'
      : a || b2 ? `मोटी रेखा चित्र से बाहर चली गई है। इसलिए neuron यहाँ हर आम को “${ripe(y([5, 5]))}” कहता है।`
        : `दोनों weights 0 हैं, इसलिए neuron आम को देखता ही नहीं। जवाब सिर्फ़ bias से बनता है: हर आम “${ripe(y([5, 5]))}”।`;
    chart.canvas.setAttribute('aria-label', `16 आम, पीलापन और नरमी के हिसाब से, और neuron की decision boundary। ${n} आम सही तरफ़ हैं। चुना हुआ आम: पीलापन ${m[0]}, नरमी ${m[1]}।`);
    chart.redraw();
  }

  root.append(title, status,
    ctx.caption('यह एक neuron है। उसका सवाल: आम पका है या कच्चा? उसे हर आम के दो numbers मिलते हैं, 0 से 10 के बीच: पीलापन और नरमी। वह हर number को उसके weight से गुणा करता है, दोनों को जोड़ता है और उसमें bias जोड़ता है। इससे z बनता है। फिर sigmoid नाम का नियम z को 0 और 1 के बीच के number y में बदलता है। y 0.5 या उससे ज़्यादा हो, तो जवाब है “पका”।'),
    legend([['ripe', 'पका आम'], ['raw', 'कच्चा आम'], ['wrong', 'ग़लत पहचाना']]),
    h('div', { class: 'lab-two' },
      h('div', { class: 'lab-chart lab-plane' }, chart.el),
      h('div', { class: 'lab-side' },
        h('div', { class: 'lab-stack' }, w1.el, w2.el, bias.el),
        ctx.readouts(right.el, output.el),
        sum,
        ctx.controls(next),
        ctx.caption('घेरे वाला आम चुना हुआ है। किसी और आम का हिसाब देखने के लिए उसे छूइए, या “अगला आम” दबाइए।'))),
    note,
    ctx.tryThis([
      'Sliders चलाकर सारे 16 आम सही कराइए। फिर w2 को 0 कीजिए, यानी neuron नरमी को अनदेखा करे। क्या अब w1 और b से सारे 16 सही हो सकते हैं?',
      'w1 = 1, w2 = 1 और b = −8 रखिए। पहले सिर्फ़ w1 बदलिए, फिर उसे 1 पर लौटाकर सिर्फ़ b बदलिए। किससे रेखा घूमती है, और किससे बिना घूमे खिसकती है?',
      'पहले अंदाज़ा लगाकर लिखिए: w1 = 0.6, w2 = 0.2, b = −4 को दोगुना कर दें, यानी 1.2, 0.4 और −8, तो मोटी रेखा हिलेगी या नहीं? और टूटी रेखाओं का क्या होगा? अब दोनों बार sliders लगाकर मिलाइए।',
    ]));
  paint();
}
