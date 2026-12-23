// lab-line-fit: a straight line through 12 months of a small client, leads against ad money. The learner sets its slope
// and intercept by hand and sees the loss; then gradient descent moves the same two numbers, step by step.
import { mark, legend } from './draw.js';

/** [ad money in thousands of ₹, leads], one per month. The story and the first line are those of module p1m6. */
export const MONTHS = [[1, 11], [1.5, 9], [2, 14], [2.5, 12], [3, 18], [3.5, 16], [4, 17], [4.5, 22], [5, 20], [5.5, 25], [6, 24], [7, 29]];
export const FROM = [1, 10];
/** Too small, good and too large, for these very points: above 0.054 every step lands further away. */
export const RATES = [0.0003, 0.03, 0.06];
export const RUN = 100;      // steps of one long run
export const LIMIT = 10000;  // a loss above this has run away; no line of the sliders reaches it
export const SLIDERS = [[-2, 8], [0, 20]]; // slope, intercept
const NEAR = 0.05;           // this close to the smallest loss, another tenth on a slider makes no difference
const [X_TOP, Y_TOP] = [8, 35];
const FIRST = 10, FIRST_MS = 140, LATER_MS = 22; // a run shows its first steps one by one and then hurries

const mean = (pts, f) => pts.reduce((sum, p) => sum + f(p), 0) / pts.length;
/** Two decimals, or Indian digit groups for what has run away; with a real minus sign, and never "−0.00". */
const num = (v, nd = 2) => (Math.abs(v) >= 1000 ? Math.round(v).toLocaleString('en-IN') : v.toFixed(nd)).replace(/^-(?=0\.?0*$)/, '').replace('-', '−');

export const model = {
  /** Mean squared error of the line y = m·x + c. */
  mse: (pts, m, c) => mean(pts, ([x, y]) => (y - (m * x + c)) ** 2),
  /** How fast the mse changes with m and with c. */
  grad: (pts, m, c) => [mean(pts, ([x, y]) => -2 * x * (y - (m * x + c))), mean(pts, ([x, y]) => -2 * (y - (m * x + c)))],
  /** The new m and c after one step of gradient descent. */
  gdStep(pts, m, c, lr) {
    const [dm, dc] = model.grad(pts, m, c);
    return [m - lr * dm, c - lr * dc];
  },
  /** The line with the smallest mse of all. */
  best(pts) {
    const mx = mean(pts, (p) => p[0]), my = mean(pts, (p) => p[1]);
    const m = mean(pts, ([x, y]) => (x - mx) * (y - my)) / mean(pts, ([x]) => (x - mx) ** 2);
    const c = my - m * mx;
    return { m, c, loss: model.mse(pts, m, c) };
  },

  /** What one gradient (of 'm' or 'c') means for the line. */
  push(which, g) {
    if (Math.abs(g) < 0.005) return `लगभग 0 है, इसलिए ${which} लगभग वहीं रहेगा।`;
    const up = g < 0;
    return `${up ? 'Minus' : 'Plus'} है, इसलिए ${which} ${up ? 'बढ़ेगा' : 'घटेगा'}: ${which === 'm' ? 'रेखा का दायाँ सिरा' : 'पूरी रेखा'} ${up ? 'ऊपर' : 'नीचे'} ${which === 'm' ? 'जाएगा' : 'जाएगी'}।`;
  },

  /**
   * Title and text for the line as it stands. `losses` holds the loss at the start of the run and after each step;
   * without a step the line was set by hand.
   */
  tell({ m, c, losses, rate }, best) {
    const n = losses.length - 1, now = losses[n], prev = losses[n - 1], gap = now - best.loss;
    const place = gap < NEAR ? 'रेखा सबसे अच्छी जगह के पास है' : now < 2 * best.loss ? 'रेखा points के क़रीब है' : 'रेखा points से दूर है';
    const least = `इन points पर किसी सीधी रेखा का loss ${num(best.loss)} से कम नहीं हो सकता`;
    if (!n) {
      return { kind: 'hand', title: place, text: `Loss ${num(now)} है, यानी रेखा आम तौर पर लगभग ${num(Math.sqrt(now), 1)} leads से चूकती है (${num(now)} का वर्गमूल)। `
        + (gap < NEAR ? `${least}, क्योंकि points खुद एक सीध में नहीं हैं।` : 'Sliders से रेखा को points के पास लाइए, या “एक कदम” दबाइए।') };
    }
    if (now > LIMIT) {
      return { kind: 'broken', title: 'Loss बेक़ाबू हो गया', text: `${n} कदम में loss ${num(losses[0])} से ${num(now)} पर पहुँच गया, इसलिए training यहीं रोक दी। Learning rate ${rate} पर हर कदम इतना लंबा है कि m और c सही जगह को लाँघकर दूसरी तरफ़ और दूर जा गिरते हैं। रेखा अब points से बहुत दूर, लगभग पूरी चित्र के बाहर है। छोटा learning rate चुनिए, या रेखा को शुरुआत पर लौटाइए।` };
    }
    if (num(now) === num(best.loss)) return { kind: 'floor', title: 'Loss सबसे नीचे पहुँच गया', text: `${n} कदम बाद loss ${num(now)} है। ${least}। वह 0 नहीं हुआ, क्योंकि points खुद एक सीध में नहीं हैं।` };
    if (now > prev) return { kind: 'worse', title: 'इस कदम पर loss बढ़ गया', text: `पिछले कदम पर loss ${num(prev)} था, अब ${num(now)} है। कदम इतना लंबा था कि m और c सही जगह को लाँघकर दूसरी तरफ़ और दूर जा गिरे।` };
    const part = (prev - now) / (prev - best.loss); // of the way that was left, what the last step covered
    const slow = part >= 0.03 ? '' : rate === RATES[0]
      ? ` Learning rate बहुत छोटा है: पिछले कदम ने बचे हुए रास्ते का सिर्फ़ ${part < 0.01 ? '1% से भी कम' : `लगभग ${Math.round(part * 100)}%`} तय किया।`
      : ` अब कदम छोटे हो गए हैं। m ${num(m)} है और c ${num(c)}; सबसे कम loss m = ${num(best.m)} और c = ${num(best.c)} पर है।`;
    return { kind: 'falls', title: place, text: `${n} कदम में loss ${num(losses[0])} से घटकर ${num(now)} हुआ। ${least}।${slow}` };
  },
};

/** The first round number that is not below v: 1, 2 or 5 with zeros. */
function roundUp(v) {
  const ten = 10 ** Math.floor(Math.log10(v));
  return ten * [1, 2, 5, 10].find((k) => k * ten >= v);
}

export function mount(root, ctx) {
  const { h } = ctx;
  const best = model.best(MONTHS);
  let from = FROM;             // where the hand put the line last; every run starts there
  let m, c, losses;
  let runs = new Map();        // learning rate → the losses of its last run from this start, to compare
  let left = 0, waited = 0;    // steps still to go in a long run, and the time since the last one

  const steps = () => losses.length - 1;
  const broken = () => losses.at(-1) > LIMIT;
  function restart() {
    loop.stop();
    [m, c] = from;
    losses = [model.mse(MONTHS, m, c)];
  }
  function step() {
    if (!steps()) runs.set(rate.value, losses);
    [m, c] = model.gdStep(MONTHS, m, c, rate.value);
    losses.push(model.mse(MONTHS, m, c));
    left--;
  }
  const loop = ctx.loop((dt) => {
    waited += dt;
    const before = steps();
    while (left && !broken() && waited >= (steps() < FIRST ? FIRST_MS : LATER_MS)) { waited -= steps() < FIRST ? FIRST_MS : LATER_MS; step(); }
    if (!left || broken()) { loop.stop(); paint(true); } else if (steps() !== before) paint();
  });

  // ---- controls ----
  const byHand = (now) => { from = now; runs = new Map(); restart(); paint(true); };
  const slope = ctx.slider({ id: 'llf-m', label: 'Slope m, हर ₹1,000 पर कितनी और leads:', min: SLIDERS[0][0], max: SLIDERS[0][1], step: 0.1, value: FROM[0], oninput: (v) => byHand([v, c]) });
  const height = ctx.slider({ id: 'llf-c', label: 'Intercept c, ₹0 ख़र्च पर कितनी leads:', min: SLIDERS[1][0], max: SLIDERS[1][1], step: 0.1, value: FROM[1], oninput: (v) => byHand([m, v]) });
  /** The sliders move in tenths and end somewhere; what stands next to them is the number itself. */
  function show(slider, v) {
    slider.set(v);
    slider.el.querySelector('output').textContent = num(v);
    slider.input.setAttribute('aria-valuetext', num(v));
  }
  const rate = ctx.choice({ id: 'llf-rate', label: 'Learning rate', options: RATES.map((r) => [r, String(r)]), value: RATES[1], onchange: () => { restart(); paint(true); } });
  const one = ctx.button('एक कदम', () => { if (broken()) return; loop.stop(); left = 1; step(); paint(true); }, { primary: true, id: 'llf-step' });
  const many = ctx.button('', () => {
    if (broken()) return;
    if (loop.running) { loop.stop(); paint(true); return; }
    left = RUN; waited = FIRST_MS; // the first step at once
    if (ctx.reduced) { while (left && !broken()) step(); } else loop.start();
    paint(ctx.reduced);
  }, { id: 'llf-run' });
  const back = ctx.button('शुरुआत पर लौटाइए', () => { restart(); paint(true); }, { id: 'llf-back' });

  const title = h('h3');
  const text = ctx.caption('');
  const heard = ctx.announcer();
  const equation = h('b');
  const loss = ctx.readout('Loss');
  const count = ctx.readout('कदम');
  const next = h('div', { class: 'lab-out' });

  // ---- the two pictures ----
  const chart = ctx.canvas({ aspect: 0.72, minH: 230, maxH: 360, draw: drawLine });
  const curve = ctx.canvas({ aspect: 0.5, minH: 180, maxH: 230, draw: drawLoss });
  for (const v of [chart, curve]) v.canvas.style.touchAction = 'auto'; // nothing to drag: a finger scrolls the page

  /** Grid lines with their numbers; `x` and `y` are { top, ticks, name }. Returns where a value on each axis goes. */
  function axes(g, w, hh, x, y) {
    const col = ctx.colors();
    const box = { x0: 38, x1: w - 12, y0: hh - 44, y1: 24 };
    const X = (v) => box.x0 + (v / x.top) * (box.x1 - box.x0);
    const Y = (v) => box.y0 - (v / y.top) * (box.y0 - box.y1);
    g.font = `500 13px ${col.body}`;
    g.lineWidth = 1; g.strokeStyle = col.line; g.fillStyle = col.ink2;
    g.textAlign = 'right';
    for (const v of y.ticks) {
      const at = Math.round(Y(v)) + 0.5;
      g.beginPath(); g.moveTo(box.x0, at); g.lineTo(box.x1, at); g.stroke();
      g.fillText(String(v), box.x0 - 7, at + 4);
    }
    g.textAlign = 'center';
    for (const v of x.ticks) g.fillText(String(v), Math.min(X(v), w - 12), box.y0 + 17);
    g.fillText(x.name, (box.x0 + box.x1) / 2, hh - 6);
    g.textAlign = 'left';
    g.fillText(y.name, 0, 12);
    return { col, box, X, Y };
  }
  /** Text that stays readable on top of a line. */
  function write(g, col, words, x, y, align) {
    g.font = `700 13px ${col.body}`;
    g.textAlign = align; g.lineJoin = 'round';
    g.strokeStyle = col.surface; g.lineWidth = 5; g.strokeText(words, x, y);
    g.fillStyle = col.ink; g.fillText(words, x, y);
  }

  function drawLine(g, w, hh) {
    const { col, box, X, Y } = axes(g, w, hh, { top: X_TOP, ticks: [0, 2, 4, 6, 8], name: 'Ad पर ख़र्च (₹ हज़ार)' }, { top: Y_TOP, ticks: [0, 10, 20, 30], name: 'Leads' });
    const across = (a, b, width, dash = []) => { g.beginPath(); g.moveTo(X(0), Y(b)); g.lineTo(X(X_TOP), Y(a * X_TOP + b)); g.strokeStyle = col.ink; g.lineWidth = width; g.setLineDash(dash); g.stroke(); g.setLineDash([]); };
    g.save();
    g.beginPath(); g.rect(box.x0, box.y1, box.x1 - box.x0, box.y0 - box.y1); g.clip();
    g.strokeStyle = col.kumkum; g.lineWidth = 2;
    for (const [x, y] of MONTHS) { g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x), Y(m * x + c)); g.stroke(); }
    if (!loop.running && !broken()) across(...model.gdStep(MONTHS, m, c, rate.value), 1.5, [6, 5]);
    across(m, c, 3);
    g.restore();
    for (const [x, y] of MONTHS) mark(g, col, 0, X(x), Y(y));
    // Where the line leaves the picture before the last month, it says so.
    const end = m * MONTHS.at(-1)[0] + c;
    if (end > Y_TOP) write(g, col, '↑ रेखा यहाँ से बाहर', Math.max(box.x0 + 128, Math.min(box.x1, X((Y_TOP - c) / m) + 20)), box.y1 + 16, 'right');
    if (end < 0) write(g, col, '↓ रेखा यहाँ से बाहर', Math.max(box.x0 + 6, Math.min(box.x1 - 128, X(-c / m) + 6)), box.y0 - 8, 'left');
  }

  function drawLoss(g, w, hh) {
    const all = [...runs].filter(([, l]) => l !== losses);
    // Room above the start, so that a loss that grows can be seen growing, and a width that fits the longest run.
    const top = roundUp(losses[0] * 2), last = roundUp(Math.max(FIRST, steps(), ...all.map(([, l]) => l.length - 1)));
    const { col, box, X, Y } = axes(g, w, hh, { top: last, ticks: [0, last / 2, last], name: 'कदम' }, { top, ticks: [0, top / 2, top], name: 'Loss' });
    g.save();
    g.beginPath(); g.rect(box.x0, box.y1, box.x1 - box.x0, box.y0 - box.y1); g.clip();
    g.beginPath(); g.moveTo(box.x0, Y(best.loss)); g.lineTo(box.x1, Y(best.loss));
    g.strokeStyle = col.mor; g.lineWidth = 2; g.setLineDash([2, 4]); g.stroke(); g.setLineDash([]);
    for (const [r, l] of [...all, [rate.value, losses]]) {
      g.beginPath();
      l.some((v, n) => { g.lineTo(X(n), Y(Math.min(v, 4 * top))); return v > 4 * top; });
      g.strokeStyle = l === losses ? col.neel : col.ink2; g.lineWidth = l === losses ? 3 : 1.5; g.lineJoin = 'round'; g.stroke();
    }
    g.restore();
    const now = losses.at(-1);
    if (now <= top) { g.beginPath(); g.arc(X(steps()), Y(now), 5, 0, 7); g.fillStyle = col.neel; g.fill(); g.strokeStyle = col.surface; g.lineWidth = 1.5; g.stroke(); }
    if (!steps() && !all.length) { write(g, col, 'कदम लीजिए, रेखा यहाँ बनेगी', (box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, 'center'); return; }
    // Every run carries its learning rate, at its end or where it leaves the top; two that end close together share out the room.
    let above = Infinity;
    for (const [r, l] of [...all, ...(steps() ? [[rate.value, losses]] : [])].sort((a, b) => a[1].at(-1) - b[1].at(-1))) {
      const out = l.findIndex((v) => v > top);
      if (out > 0) { write(g, col, `${r} ↑`, Math.max(box.x0 + 8, X(out) + 8), box.y1 + 14, 'left'); continue; }
      const n = l.length - 1, y = Math.min(above - 16, Y(l[n]) - 9);
      above = y;
      write(g, col, String(r), Math.max(box.x0 + 10, Math.min(box.x1, X(n) + 8)), y, X(n) > (box.x0 + box.x1) / 2 ? 'right' : 'left');
    }
  }

  // ---- what the page says ----
  /** `settled`: the line stands still now, so the result is worth reading out. */
  function paint(settled = false) {
    const said = loop.running ? { title: 'Gradient descent चल रहा है', text: 'हर कदम पर दोनों gradients नए सिरे से निकलते हैं, और m और c उनसे उल्टी तरफ़ खिसकते हैं।' }
      : model.tell({ m, c, losses, rate: rate.value }, best);
    title.textContent = said.title;
    text.textContent = said.text;
    if (settled) heard.say(`${said.title}। ${said.text}`);
    show(slope, m);
    show(height, c);
    equation.textContent = `leads = ${num(m)} × ख़र्च ${c < 0 ? '−' : '+'} ${num(Math.abs(c))}`;
    loss.set(num(losses.at(-1)));
    count.set(String(steps()));
    many.textContent = loop.running ? 'रोकिए' : `${RUN} कदम`;
    for (const b of [one, many]) b.setAttribute('aria-disabled', String(broken()));

    const g = model.grad(MONTHS, m, c), to = model.gdStep(MONTHS, m, c, rate.value);
    next.textContent = broken() ? 'यहाँ से अगला कदम और भी दूर ले जाता, इसलिए training रोक दी गई है।'
      : [['m', m, g[0], to[0]], ['c', c, g[1], to[1]]].map(([name, v, dv, then]) => `${name} का gradient: ${num(dv)}\n${model.push(name, dv)}\nनया ${name} = ${num(v, 3)} − ${rate.value} × ${dv < 0 ? `(${num(dv)})` : num(dv)} =\u00a0${num(then, 3)}`).join('\n\n');

    chart.canvas.setAttribute('aria-label', `12 महीनों के points, ad पर ख़र्च के सामने leads, और रेखा ${equation.textContent}। Loss ${num(losses.at(-1))}।`);
    curve.canvas.setAttribute('aria-label', `Loss का graph: शुरू में ${num(losses[0])}, ${steps()} कदम बाद ${num(losses.at(-1))}। सबसे कम ${num(best.loss)} हो सकता है।`);
    chart.redraw();
    curve.redraw();
  }

  root.append(title, heard.el,
    ctx.caption('हर नीला निशान एक महीना है: एक छोटे client ने ad पर कितना ख़र्च किया और कितनी leads आईं (numbers सीखने के लिए बनाए हुए हैं)। Model एक सीधी रेखा है, जो ख़र्च देखकर leads का अंदाज़ा लगाती है। उसमें सीखने वाले सिर्फ़ दो numbers हैं: m और c।'),
    h('div', { class: 'lab-two' },
      h('div', { class: 'lab-chart' }, equation, chart.el, legend([['raw', 'एक महीना'], ['thick', 'Model की रेखा'], ['miss', 'चूक'], ['thin', 'अगले कदम के बाद']])),
      h('div', { class: 'lab-side' },
        h('div', { class: 'lab-stack' }, slope.el, height.el),
        ctx.readouts(loss.el, count.el),
        ctx.controls(one, many, back),
        rate.el,
        text)),
    ctx.caption('Loss बताता है कि रेखा कुल मिलाकर कितनी ग़लत है: हर point की चूक का वर्ग, फिर सबका औसत (mean squared error)। p1m6 में चूक का सीधा औसत लिया था; वर्ग लेने से बड़ी चूक का असर बहुत बढ़ जाता है।'),
    h('h3', { class: 'lab-part', text: 'एक कदम के अंदर' }),
    h('div', { class: 'lab-two' },
      h('div', { class: 'lab-side' },
        ctx.caption('Gradient यानी loss की ढलान: m या c को ज़रा बढ़ाने पर loss किस तरफ़ और कितनी तेज़ी से बदलेगा। हर कदम उससे उल्टी तरफ़ जाता है, और learning rate तय करता है कि कितना। यहाँ से अगला कदम (numbers गोल करके लिखे हैं):'),
        next),
      h('div', { class: 'lab-chart' }, h('b', { text: 'हर learning rate पर loss का रास्ता' }), curve.el,
        ctx.caption(`मोटी रेखा अभी वाली दौड़ है, पतली रेखाएँ उसी शुरुआत से चली पिछली दौड़ें। बिंदियों वाली रेखा सबसे कम loss है, ${num(best.loss)}। Learning rate बदलने पर रेखा शुरुआत पर लौटती है, ताकि मुक़ाबला बराबर का रहे।`))),
    ctx.caption('ध्यान दीजिए: m जल्दी सीखता है, कुछ ही कदमों में वह उस समय के c के हिसाब से ठीक बैठ जाता है। c बहुत धीरे खिसकता है। वजह: m हर महीने के ख़र्च से गुणा होता है, इसलिए उसे ज़रा हिलाने से loss बहुत बदलता है, c को उतना ही हिलाने से कम। Learning rate दोनों का एक ही है और उसे m के हिसाब से छोटा रखना पड़ता है।'),
    ctx.tryThis([
      'पहले सिर्फ़ sliders से loss जितना गिरा सकें गिराइए और उसे लिख लीजिए। फिर m को 1 और c को 10 पर लौटाकर “100 कदम” दबाइए, दो-तीन बार। किसका loss कम रहा?',
      'एक ही शुरुआत से तीनों learning rates पर “100 कदम” चलाइए और loss की रेखाएँ मिलाइए। 0.06 तो 0.03 का सिर्फ़ दोगुना है। उस पर पहले पाँच कदम एक-एक करके लीजिए: रेखा हर बार किस तरफ़ जाती है?',
      'पहले अंदाज़ा लगाकर लिखिए: अगर शुरुआत ही लगभग सही हो, तो learning rate 0.06 पर रेखा वहीं टिकी रहेगी या फिर भी भाग जाएगी? अब sliders से loss को 3.5 से नीचे लाइए, 0.06 चुनिए और “100 कदम” दबाकर देखिए।',
    ]));
  restart();
  paint();
}
