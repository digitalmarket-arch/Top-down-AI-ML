// lab-nn-playground: a network with one hidden layer learns, step by step, to tell two groups of points apart. The
// learner picks the points, the number of hidden units, the activation and the learning rate.
import { mark, legend, shade, crossing } from './draw.js';

const POINTS = 100;
const SCALE = 3;      // the inputs run from about -3 to 3
const EDGE = 3.4;     // half the width of the square that is drawn
const GRID = 44;      // the output is worked out at 45 × 45 places
const STEPS = 1500;   // enough for every set of points here, with settings that suit it
const RUN_MS = 14000; // how long the training is spread out, so that the change can be watched
const MAX_UNITS = 8;
const GOOD_RATE = 1;  // the learning rate that suits every set of points here
const FRAME_MS = 6;   // training time in one frame at most, so that a slow phone stays smooth

/** Each activation with its slope, written in terms of its output h. */
const ACTIVATIONS = {
  tanh: { f: Math.tanh, slope: (h) => 1 - h * h },
  relu: { f: (z) => Math.max(0, z), slope: (h) => (h > 0 ? 1 : 0) },
  linear: { f: (z) => z, slope: () => 1 },
};
const sigmoid = (z) => 1 / (1 + Math.exp(-z));

/** What each hidden unit gives for the point x, and the sum z that goes into the last sigmoid. */
function pass(net, x) {
  const { f } = ACTIVATIONS[net.activation];
  const h = net.W1.map((w, j) => f(w[0] * x[0] + w[1] * x[1] + net.b1[j]));
  return { h, z: h.reduce((sum, v, j) => sum + v * net.W2[j], net.b2) };
}

export const model = {
  /** W1[j][i] is the weight from input i to hidden unit j. */
  init: (units, activation, rand) => {
    const any = () => 2 * rand() - 1;
    const list = (make) => Array.from({ length: units }, make);
    return { W1: list(() => [any(), any()]), b1: list(() => any() / 2), W2: list(any), b2: 0, activation };
  },
  forward(net, X) {
    const all = X.map((x) => pass(net, x));
    return { hidden: all.map((a) => a.h), p: all.map((a) => sigmoid(a.z)) };
  },
  /** The mean of −(y log p + (1 − y) log(1 − p)), and how it changes with each weight. */
  lossGrads(net, X, y) {
    const { slope } = ACTIVATIONS[net.activation];
    const grads = { W1: net.W1.map(() => [0, 0]), b1: net.b1.map(() => 0), W2: net.W2.map(() => 0), b2: 0 };
    let loss = 0;
    X.forEach((x, i) => {
      const { h, z } = pass(net, x);
      loss += Math.max(z, 0) - z * y[i] + Math.log1p(Math.exp(-Math.abs(z))); // the same sum, safe for a large z
      const dz = (sigmoid(z) - y[i]) / X.length;
      grads.b2 += dz;
      h.forEach((v, j) => {
        const dj = dz * net.W2[j] * slope(v);
        grads.W2[j] += dz * v;
        grads.b1[j] += dj;
        grads.W1[j][0] += dj * x[0];
        grads.W1[j][1] += dj * x[1];
      });
    });
    return { loss: loss / X.length, grads };
  },
  sgdStep(net, grads, lr) {
    const down = (v, g) => (Array.isArray(v) ? v.map((a, i) => down(a, g[i])) : v - lr * g);
    return { ...net, W1: down(net.W1, grads.W1), b1: down(net.b1, grads.b1), W2: down(net.W2, grads.W2), b2: down(net.b2, grads.b2) };
  },
  /** How many of the outputs p fall on the right side of 0.5. */
  right: (p, y) => p.filter((v, i) => (v >= 0.5) === (y[i] === 1)).length,

  /** 100 points of one kind, half of them in each group. */
  points(kind, rand) {
    const place = {
      circle: (one) => { const a = 2 * Math.PI * rand(), r = one ? 0.42 * Math.sqrt(rand()) : 0.68 + 0.3 * rand(); return [r * Math.cos(a), r * Math.sin(a)]; },
      xor: (one) => { const side = rand() < 0.5 ? 1 : -1; return [side * (0.1 + 0.85 * rand()), (one ? side : -side) * (0.1 + 0.85 * rand())]; },
      spiral: (one, i) => {
        const t = 0.12 + (0.88 * i) / (POINTS / 2 - 1), a = 2.6 * Math.PI * t + (one ? Math.PI : 0);
        return [0.95 * t * Math.cos(a) + 0.03 * (2 * rand() - 1), 0.95 * t * Math.sin(a) + 0.03 * (2 * rand() - 1)];
      },
    }[kind];
    const y = Array.from({ length: POINTS }, (_, i) => i % 2);
    return { X: y.map((one, i) => place(one, i >> 1).map((v) => SCALE * v)), y };
  },
};

/** Every place where the output is worked out for the picture, row by row from the top left corner. */
const PLACES = Array.from({ length: (GRID + 1) ** 2 }, (_, i) => [((i % (GRID + 1)) / GRID) * 2 * EDGE - EDGE, EDGE - (Math.floor(i / (GRID + 1)) / GRID) * 2 * EDGE]);

/** Puts the line where p is 0.5 on the current path: in every small cell, a stroke between the edges that it crosses. */
function boundary(g, ps, X, Y) {
  // A sum that goes evenly through 0 gives a straighter line than p, which jumps where the network is sure.
  const z = ps.map((p) => Math.max(-30, Math.min(30, Math.log(p / (1 - p)))));
  const side = GRID + 1;
  for (let r = 0; r < GRID; r++) for (let k = 0; k < GRID; k++) {
    const i = r * side + k, ends = [];
    for (const [a, b] of [[i, i + 1], [i + 1, i + side + 1], [i + side + 1, i + side], [i + side, i]]) {
      if (z[a] >= 0 === z[b] >= 0) continue;
      const t = z[a] / (z[a] - z[b]);
      ends.push([0, 1].map((d) => PLACES[a][d] + t * (PLACES[b][d] - PLACES[a][d])));
    }
    ends.forEach((e, n) => (n % 2 ? g.lineTo(X(e[0]), Y(e[1])) : g.moveTo(X(e[0]), Y(e[1]))));
  }
}

const KINDS = {
  circle: ['गोले', 'पीले गोल points बीच में हैं, नीले चौकोर उनके चारों ओर।'],
  xor: ['XOR', 'पीले गोल points आमने-सामने के दो कोनों में हैं, नीले चौकोर बाक़ी दो कोनों में।'],
  spiral: ['Spiral', 'दोनों तरह के points एक-दूसरे में लिपटे हुए हैं। इन तीनों में यह सबसे कठिन है।'],
};

/**
 * Why training ended short of all the points, in the order in which it is worth checking. The network itself is only
 * blamed at the rate that suits it: at any other rate the loss curve cannot tell a bad rate from too few units.
 */
export function whyNot({ activation, rate, units }, losses) {
  if (activation === 'linear') return 'Activation के बिना हर hidden unit सिर्फ़ गुणा और जोड़ करता है। ऐसे units कितने भी हों, सब मिलकर एक सीधी रेखा ही बना पाते हैं।';
  if (rate > GOOD_RATE) {
    return `Learning rate ${rate} पर हर कदम बहुत लंबा हो सकता है: weights सही जगह को लाँघकर आगे निकल जाते हैं। `
      + (activation === 'relu' ? 'ReLU वाले units हर point पर 0 देना भी शुरू कर सकते हैं, और तब वे कुछ नहीं सीखते। ' : '')
      + `Learning rate ${GOOD_RATE} चुनकर फिर train कीजिए।`;
  }
  if (rate < GOOD_RATE) return `Learning rate ${rate} छोटा है: हर कदम पर weights बहुत थोड़े बदलते हैं, इसलिए ${STEPS} कदम कम पड़ सकते हैं। Learning rate ${GOOD_RATE} चुनकर फिर train कीजिए।`;
  return (losses.at(-200) - losses.at(-1) > 0.005 ? 'Loss अब भी थोड़ा गिर रहा था, पर कदम पूरे हो गए। ' : 'Loss अब लगभग नहीं गिर रहा, यानी training यहाँ अटक गई। ')
    + 'हर hidden unit सिर्फ़ एक रेखा जोड़ता है। '
    + (units < MAX_UNITS ? 'Hidden units बढ़ाकर देखिए, या नए weights से शुरू कीजिए।' : 'नए weights से शुरू करके देखिए: दूसरी शुरुआत का नतीजा अलग हो सकता है।');
}

export function mount(root, ctx) {
  const { h } = ctx;
  let data, net, grads, losses, elapsed, sinceDraw, frames, broken;
  let start = 1; // the dice for the first weights; “नए weights” takes the next one

  // ---- the network ----
  const stepsDone = () => losses.length - 1;
  function measure() {
    const r = model.lossGrads(net, data.X, data.y);
    grads = r.grads;
    return r.loss;
  }
  function step() {
    const last = net;
    net = model.sgdStep(net, grads, rate.value);
    const loss = measure();
    if (loss < 1000) losses.push(loss);
    else { net = last; broken = true; } // the steps are far too long and the numbers run away (or are no numbers any more)
  }
  function reset() {
    loop.stop();
    data = model.points(kind.value, ctx.rng(1));
    net = model.init(units.value, activation.value, ctx.rng(start));
    elapsed = sinceDraw = frames = 0;
    broken = false;
    losses = [measure()];
    paint();
  }

  const loop = ctx.loop((dt) => {
    elapsed += dt;
    sinceDraw += dt;
    frames++;
    // Slow at first, when most of the change happens, then quicker.
    const goal = Math.min(STEPS, Math.ceil(STEPS * (elapsed / RUN_MS) ** 2));
    const until = performance.now() + FRAME_MS;
    while (stepsDone() < goal && !broken && performance.now() < until) step();
    if (stepsDone() < goal) elapsed = RUN_MS * Math.sqrt(stepsDone() / STEPS); // too slow here: take longer, do not catch up
    if (broken || stepsDone() === STEPS) { loop.stop(); paint(); return; }
    // Drawing is the slow part, so two frames out of three go without it and the page still scrolls smoothly. With
    // reduced motion the picture changes about once a second instead of all the time.
    if (ctx.reduced ? sinceDraw >= 1200 : frames % 3 === 0) { sinceDraw = 0; paintNumbers(); }
  });

  // ---- controls and readouts ----
  const kind = ctx.choice({ id: 'lnn-data', label: 'Points', options: Object.entries(KINDS).map(([k, [name]]) => [k, name]), value: 'circle', onchange: reset });
  const activation = ctx.choice({ id: 'lnn-act', label: 'Activation', options: [['tanh', 'tanh'], ['relu', 'ReLU'], ['linear', 'कोई नहीं']], value: 'tanh', onchange: reset });
  const rate = ctx.choice({ id: 'lnn-lr', label: 'Learning rate', options: [0.01, 0.1, 1, 10].map((v) => [v, String(v)]), value: 1, onchange: reset });
  const units = ctx.slider({ id: 'lnn-units', label: 'Hidden units:', min: 1, max: MAX_UNITS, value: 4, oninput: reset });
  const go = ctx.button('', () => {
    if (loop.running) loop.stop();
    else if (stepsDone() === STEPS || broken) { reset(); return; }
    else loop.start();
    paint();
  }, { primary: true, id: 'lnn-train' });
  const fresh = ctx.button('नए weights से शुरू कीजिए', () => { start++; reset(); }, { id: 'lnn-new' });
  const title = h('h3');
  const status = ctx.caption('');
  status.setAttribute('role', 'status');
  const about = ctx.caption('');
  const loss = ctx.readout('Loss');
  const right = ctx.readout('सही पहचाने');
  const steps = ctx.readout('Training के कदम');

  // ---- the two pictures ----
  const map = ctx.canvas({ aspect: 1, minH: 230, maxH: 460, draw: drawMap });
  const chart = ctx.canvas({ aspect: 0.5, minH: 160, maxH: 220, draw: drawLoss });
  for (const c of [map, chart]) c.canvas.style.touchAction = 'auto'; // nothing to drag: a finger scrolls the page

  function drawMap(g, w, hh) {
    const c = ctx.colors();
    const size = Math.min(w, hh) - 2, left = (w - size) / 2;
    const box = { x0: left, x1: left + size, y0: size + 1, y1: 1 };
    const X = (v) => box.x0 + ((v + EDGE) / (2 * EDGE)) * size;
    const Y = (v) => box.y0 - ((v + EDGE) / (2 * EDGE)) * size;
    const { p } = model.forward(net, PLACES);
    shade(g, c, box, p, GRID);
    g.save();
    g.beginPath(); g.rect(box.x0, box.y1, size, size); g.clip();
    g.strokeStyle = c.ink;
    g.lineCap = 'round';
    g.lineWidth = 1.25;
    g.setLineDash([5, 5]);
    net.W1.forEach((weights, j) => {
      const ends = crossing(weights, net.b1[j], -EDGE, EDGE);
      if (!ends) return;
      g.beginPath(); g.moveTo(X(ends[0][0]), Y(ends[0][1])); g.lineTo(X(ends[1][0]), Y(ends[1][1])); g.stroke();
    });
    g.setLineDash([]);
    g.lineWidth = 3;
    g.beginPath(); boundary(g, p, X, Y); g.stroke();
    g.restore();
    data.X.forEach(([x1, x2], i) => mark(g, c, data.y[i], X(x1), Y(x2)));
    g.strokeStyle = c.line; g.lineWidth = 1;
    g.strokeRect(box.x0, box.y1, size, size);
  }

  function drawLoss(g, w, hh) {
    const c = ctx.colors();
    const x0 = 30, x1 = w - 14, y0 = hh - 26, y1 = 24, top = 1.5;
    const X = (n) => x0 + (n / STEPS) * (x1 - x0);
    const Y = (v) => y0 - (Math.min(v, top) / top) * (y0 - y1);
    g.font = `500 13px ${c.body}`;
    g.fillStyle = c.ink2; g.strokeStyle = c.line; g.lineWidth = 1;
    g.textAlign = 'right';
    for (const v of [0, 0.5, 1, 1.5]) {
      const yy = Math.round(Y(v)) + 0.5;
      g.beginPath(); g.moveTo(x0, yy); g.lineTo(x1, yy); g.stroke();
      g.fillText(v.toFixed(1), x0 - 7, yy + 4);
    }
    g.textAlign = 'center';
    for (const n of [0, 500, 1000]) g.fillText(String(n), X(n), hh - 7);
    g.textAlign = 'right';
    g.fillText(`${STEPS} कदम`, x1 + 10, hh - 7);
    g.textAlign = 'left';
    g.fillText('Loss', 0, 12);
    g.beginPath();
    losses.forEach((v, n) => g.lineTo(X(n), Y(v)));
    g.strokeStyle = c.neel; g.lineWidth = 2; g.lineJoin = 'round'; g.stroke();
    g.beginPath(); g.arc(X(stepsDone()), Y(losses.at(-1)), 5, 0, 7);
    g.fillStyle = c.neel; g.fill(); g.strokeStyle = c.surface; g.stroke();
  }

  const count = () => model.right(model.forward(net, data.X).p, data.y);
  function paintNumbers() {
    loss.set(losses.at(-1).toFixed(2));
    right.set(`${count()}/${POINTS}`);
    steps.set(`${stepsDone()}/${STEPS}`);
    map.redraw();
    chart.redraw();
  }
  function paint() {
    const n = stepsDone(), ok = count();
    const state = loop.running ? 'running' : broken ? 'broken' : n === 0 ? 'raw' : n < STEPS ? 'paused' : ok === POINTS ? 'done' : 'short';
    title.textContent = { raw: 'Network ने अभी कुछ नहीं सीखा', running: 'Network सीख रहा है', paused: 'Network ने थोड़ा सीखा है', done: 'Network ने सारे points सही पहचाने', short: `${POINTS} में से ${ok} points सही`, broken: 'Training टूट गई' }[state];
    go.textContent = { raw: 'Train कीजिए', running: 'रोकिए', paused: 'आगे train कीजिए' }[state] || 'शुरू से दोबारा';
    status.textContent = {
      raw: () => 'अभी सारे weights यूँ ही चुने हुए numbers हैं, इसलिए पीछे का रंग points से मेल नहीं खाता। “Train कीजिए” दबाइए।',
      running: () => 'हर कदम पर network देखता है कि सारे points पर loss कितना है, फिर हर weight को थोड़ा उस तरफ़ खिसकाता है जिधर loss घटे। इसी को gradient descent कहते हैं।',
      paused: () => `अभी ${n} कदम हुए हैं और ${POINTS} में से ${ok} points सही हैं।`,
      done: () => 'देखिए, मोटी रेखा मुड़ी हुई है, जबकि हर hidden unit की अपनी रेखा सीधी है। Network ने कई सीधी रेखाएँ मिलाकर यह आकार बनाया।',
      short: () => whyNot({ activation: activation.value, rate: rate.value, units: units.value }, losses),
      broken: () => `${n} कदम बाद weights इतने बड़े हो गए कि हिसाब टूट गया। Learning rate घटाकर फिर train कीजिए।`,
    }[state]();
    about.textContent = KINDS[kind.value][1];
    map.canvas.setAttribute('aria-label', `${POINTS} points और network की decision boundary। ${KINDS[kind.value][1]} ${n} कदम बाद ${ok} points सही तरफ़ हैं।`);
    chart.canvas.setAttribute('aria-label', `Loss का graph: शुरू में ${losses[0].toFixed(2)}, ${n} कदम बाद ${losses[n].toFixed(2)}`);
    paintNumbers();
  }

  root.append(title,
    ctx.caption('यह एक छोटा neural network है: दो inputs, बीच में कुछ hidden units, और आख़िर में एक neuron, जो 0 और 1 के बीच का जवाब देता है। Inputs हैं point की दाएँ-बाएँ और ऊपर-नीचे की जगह। Network को उसी से बताना है कि point गोल (1) है या चौकोर (0)।'),
    ctx.controls(kind.el, activation.el, rate.el, units.el),
    about,
    h('div', { class: 'lab-two' },
      h('div', { class: 'lab-chart lab-plane' }, map.el),
      h('div', { class: 'lab-side' },
        ctx.controls(go, fresh),
        status,
        h('div', { class: 'lab-readouts lab-four' }, loss.el, right.el, steps.el),
        chart.el,
        legend([['ripe', 'जवाब 1 होना चाहिए'], ['raw', 'जवाब 0 होना चाहिए'], ['thick', 'Network की decision boundary'], ['thin', 'एक hidden unit की रेखा']]))),
    ctx.caption('ध्यान दीजिए: पीछे का रंग network का जवाब है। गहरा पीला यानी 1 पर भरोसा, गहरा नीला यानी 0 पर, और फीका यानी पक्का नहीं।'),
    ctx.caption('Hidden unit बीच का एक neuron है। Activation वह नियम है जिससे उसका जोड़ गुज़रता है: tanh उसे −1 और 1 के बीच ले आता है, ReLU 0 से छोटे numbers को 0 कर देता है। Learning rate तय करता है कि हर कदम पर weights कितने बदलें।'),
    ctx.tryThis([
      '“गोले” पर learning rate 0.01, फिर 1, फिर 10 से train कीजिए। Loss की रेखा तीनों बार कैसी दिखती है?',
      'Hidden units 8 रखिए और activation “कोई नहीं” चुनकर “गोले” पर train कीजिए। Decision boundary का आकार कैसा रहता है? फिर tanh से मिलाइए।',
      'पहले अंदाज़ा लगाकर लिखिए: “गोले” के सारे points सही करने के लिए कम से कम कितने hidden units चाहिए? इशारा: हर unit एक सीधी रेखा देता है, और पीले points को चारों तरफ़ से घेरना है। अब tanh और learning rate 1 पर, 1 unit से शुरू करके जाँचिए।',
    ]));
  reset();
}
