// lab-line-fit: a straight line through 12 months of a small client, leads against ad money. The learner sets its slope
// and intercept by hand and sees the loss; then gradient descent moves the same two numbers, step by step.
import { mark, legend } from './draw.js';

/** [ad money in thousands of ₹, leads], one per month. The story and the first line are those of module p1m6. */
export const MONTHS = [[1, 11], [1.5, 9], [2, 14], [2.5, 12], [3, 18], [3.5, 16], [4, 17], [4.5, 22], [5, 20], [5.5, 25], [6, 24], [7, 29]];
export const FROM = [1, 10];
/** Too small, good and too large, for these very points: above 0.054 every step lands further away. */
export const RATES = [0.0003, 0.03, 0.06];
export const RUN = 100;      // steps of one long run
export const LIMIT = 10000;  // a loss above this has run away; no line that the sliders can show reaches it
export const SLIDERS = [[-2, 8], [0, 20]]; // slope, intercept
const NEAR = 0.05;           // this close to the smallest loss, another tenth on a slider makes no difference
const NAME_H = 12;           // the height of a name in the picture of the losses, in pixels
const [X_TOP, Y_TOP] = [8, 35];
const FIRST = 10, FIRST_MS = 140, LATER_MS = 22; // a run shows its first steps one by one and then hurries

const mean = (pts, f) => pts.reduce((sum, p) => sum + f(p), 0) / pts.length;
/** Two decimals, or Indian digit groups for what has run away; with a real minus sign, and never "−0.00". */
const num = (v, nd = 2) => (Math.abs(v) >= 1000 ? Math.round(v).toLocaleString('en-IN') : v.toFixed(nd)).replace(/^-(?=0\.?0*$)/, '').replace('-', '−');
/** Two different numbers with as many decimals as it takes to tell them apart, two at least. */
function apart(a, b) {
  let nd = 2;
  while (nd < 9 && num(a, nd) === num(b, nd)) nd++;
  return [num(a, nd), num(b, nd)];
}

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
  /** The line with the smallest mse of all, and `limit`: at a higher learning rate the steps grow, from wherever they start. */
  best(pts) {
    const mx = mean(pts, (p) => p[0]), my = mean(pts, (p) => p[1]);
    const m = mean(pts, ([x, y]) => (x - mx) * (y - my)) / mean(pts, ([x]) => (x - mx) ** 2);
    const c = my - m * mx;
    // Of the two directions in which the mse is a plain parabola, the steeper one, and how fast the gradient grows along it.
    const xx = 2 * mean(pts, ([x]) => x * x), steep = (xx + 2) / 2 + Math.hypot((xx - 2) / 2, 2 * mx);
    return { m, c, loss: model.mse(pts, m, c), limit: 2 / steep };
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
    const settles = rate < best.limit; // else the run will go away again, however good the line is just now
    const place = gap < NEAR ? 'रेखा सबसे अच्छी जगह के पास है' : now < 2 * best.loss ? 'रेखा points के क़रीब है' : 'रेखा points से दूर है';
    const least = `इन points पर किसी सीधी रेखा का loss ${num(best.loss)} से कम नहीं हो सकता`;
    if (!n) {
      return { kind: 'hand', title: place, text: `Loss ${num(now)} है, यानी रेखा आम तौर पर लगभग ${num(Math.sqrt(now), 1)} leads से चूकती है (${num(now)} का वर्गमूल)। `
        + (gap < NEAR ? `${least}, क्योंकि points खुद एक सीध में नहीं हैं।` : 'Sliders से रेखा को points के पास लाइए, या “एक कदम” दबाइए।') };
    }
    if (now > LIMIT) {
      return { kind: 'broken', title: 'Loss बेक़ाबू हो गया', text: `${n} कदम में loss ${num(losses[0])} से ${num(now)} पर पहुँच गया, इसलिए training यहीं रोक दी। Learning rate ${rate} पर हर कदम इतना लंबा है कि m और c सही जगह को लाँघकर दूसरी तरफ़ और दूर जा गिरते हैं। रेखा अब points से बहुत दूर है और उसका लगभग पूरा हिस्सा चित्र के बाहर है। छोटा learning rate चुनिए, या रेखा को शुरुआत पर लौटाइए।` };
    }
    if (!settles && now > prev) {
      const [was, is] = apart(prev, now);
      return { kind: 'worse', title: 'इस कदम पर loss बढ़ गया', text: `पिछले कदम पर loss ${was} था, अब ${is} है। कदम इतना लंबा था कि m और c सही जगह को लाँघकर दूसरी तरफ़ और दूर जा गिरे।` };
    }
    if (settles && num(now) === num(best.loss)) return { kind: 'floor', title: 'Loss सबसे नीचे पहुँच गया', text: `${n} कदम बाद loss ${num(now)} है। ${least}। वह 0 नहीं हुआ, क्योंकि points खुद एक सीध में नहीं हैं।` };
    const part = (prev - now) / (prev - best.loss); // of the way that was left, what the last step covered
    const slow = !settles || part >= 0.03 ? '' : rate === RATES[0]
      ? ` Learning rate बहुत छोटा है: पिछले कदम ने बचे हुए रास्ते का सिर्फ़ ${part < 0.01 ? '1% से भी कम' : `लगभग ${Math.round(part * 100)}%`} तय किया।`
      : ` ${n > 1 ? 'अब कदम छोटे हो गए हैं' : 'यह कदम छोटा था'}। m ${num(m)} है और c ${num(c)}; सबसे कम loss m = ${num(best.m)} और c = ${num(best.c)} पर है।`;
    const [first, is] = apart(losses[0], now);
    return { kind: 'falls', title: place, text: `${n} कदम में loss ${first} से घटकर ${is} हुआ। ${least}।${slow}` };
  },
};

/** The first round number that is not below v: 1, 2 or 5 with zeros. */
function roundUp(v) {
  const ten = 10 ** Math.floor(Math.log10(v));
  return ten * [1, 2, 5, 10].find((k) => k * ten >= v);
}

/**
 * Where the name of each curve goes in the picture. `curves` are { line: [[x, y], …], w: width of the name }, `box` the
 * picture and `floor` one more line to keep clear of. The end of the own curve comes first, then places further back; a
 * name covers no line and stands clearly nearer to its own curve than to any other. Where curves run so close together
 * that no such place is left, it takes the best there is. Returns { x, y } of the top left corner, one per curve.
 */
export function namePlaces(curves, box, floor) {
  const H = NAME_H, OFF = 5;
  // Points close enough together that no name slips between two of them.
  const dense = (line) => line.flatMap(([x, y], i) => {
    const [px, py] = line[i - 1] || [x, y], n = Math.max(1, Math.ceil(Math.hypot(x - px, y - py) / 3));
    return Array.from({ length: n }, (_, k) => [px + ((x - px) * (k + 1)) / n, py + ((y - py) * (k + 1)) / n]);
  });
  const lines = curves.map((c) => dense(c.line));
  const away = (r, pts) => Math.min(...pts.map(([x, y]) => Math.hypot(Math.max(r.x - x, 0, x - r.x - r.w), Math.max(r.y - y, 0, y - r.y - H))));
  const taken = [];
  curves.forEach(({ w }, i) => {
    const own = lines[i], [ex, ey] = own.at(-1);
    const spots = [[ex + 10, Math.max(box.y1 + 2, Math.min(ey - H / 2, floor - H - 5))]];
    for (const part of [1, 0.85, 0.7, 0.55, 0.4, 0.25, 0.12]) {
      const at = own[Math.round(part * (own.length - 1))][0], x = Math.max(box.x0 + 8, Math.min(box.x1 - w, at - w / 2));
      const under = own.filter((p) => p[0] >= x - 2 && p[0] <= x + w + 2).map((p) => p[1]);
      if (under.length) spots.push([x, Math.min(...under) - OFF - H], [x, Math.max(...under) + OFF]);
    }
    let best = null;
    for (const [x, y] of spots) {
      const r = { x, y, w };
      if (x < box.x0 || x + w > box.x1 + 1 || y < box.y1 || y + H > box.y0) continue;
      if (taken.some((t) => x < t.x + t.w + 6 && t.x < x + w + 6 && y < t.y + H + 2 && t.y < y + H + 2)) continue;
      const mine = away(r, own), others = Math.min(...lines.map((l, k) => (k === i ? Infinity : away(r, l))));
      const good = mine >= 4 && others >= 2 * mine && y + H < floor - 2;
      const score = good ? Infinity : Math.min(mine, others - mine);
      if (!best || score > best.score) best = { ...r, score };
      if (good) break;
    }
    taken.push(best || { x: Math.min(ex + 10, box.x1 - w), y: box.y1, w });
  });
  return taken.map(({ x, y }) => ({ x, y }));
}

export function mount(root, ctx) {
  const { h } = ctx;
  const best = model.best(MONTHS);
  let from = FROM;             // where the hand put the line last; every run starts there
  let m, c, losses;
  let runs = new Map();        // learning rate → the losses of its last run from this start, to compare
  let left = 0, waited = 0;    // steps still to go in a long run, and the time since the last one

  const steps = () => losses.length - 1;
  const others = () => [...runs].filter(([, l]) => l !== losses);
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
  /** A new start. What has run away beyond a slider comes back to its end, so the start is always a line that the sliders show. */
  const byHand = (now) => { from = now.map((v, i) => Math.max(SLIDERS[i][0], Math.min(SLIDERS[i][1], v))); runs = new Map(); restart(); paint(true); };
  const atFirst = () => !steps() && from.every((v, i) => v === FROM[i]);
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
  // After steps: to where they began. Without steps: to the line of the first visit.
  const back = ctx.button('', () => { if (steps()) { restart(); paint(true); } else if (!atFirst()) byHand(FROM); }, { id: 'llf-back' });

  const title = h('h3');
  const text = ctx.caption('');
  const heard = ctx.announcer();
  const equation = h('b');
  const loss = ctx.readout('Loss');
  const count = ctx.readout('कदम');
  const next = h('div', { class: 'lab-out' });

  // ---- the two pictures ----
  const chart = ctx.canvas({ aspect: 0.72, minH: 230, maxH: 360, draw: drawLine });
  const curve = ctx.canvas({ aspect: 0.5, minH: 200, maxH: 230, draw: drawLoss });
  for (const v of [chart, curve]) v.canvas.style.touchAction = 'auto'; // nothing to drag: a finger scrolls the page

  /** Grid lines with their numbers; `x` and `y` are { top, ticks, name }. Returns where a value on each axis goes. */
  function axes(g, w, hh, x, y) {
    const col = ctx.colors();
    const box = { x0: 42, x1: w - 12, y0: hh - 44, y1: 24 };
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
  function write(g, col, words, x, y, align, colour = col.ink) {
    g.font = `700 13px ${col.body}`;
    g.textAlign = align; g.lineJoin = 'round';
    g.strokeStyle = col.surface; g.lineWidth = 5; g.strokeText(words, x, y);
    g.fillStyle = colour; g.fillText(words, x, y);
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
    const all = others();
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
    // Every run carries its learning rate, in the colour of its line; the present one only when it stands still.
    const named = [...all, ...(steps() && !loop.running ? [[rate.value, losses]] : [])].map(([r, l]) => {
      const out = l.findIndex((v) => v > top), words = out > 0 ? `${r} ↑` : String(r);
      const line = l.slice(0, out > 0 ? out : undefined).map((v, n) => [X(n), Y(v)]);
      if (out > 0) { const a = l[out - 1]; line.push([X(out - 1 + (top - a) / (l[out] - a)), box.y1]); } // where it leaves the picture
      g.font = `700 13px ${col.body}`;
      return { words, line, w: g.measureText(words).width, colour: l === losses ? col.neel : col.ink2 };
    });
    namePlaces(named, box, Y(best.loss)).forEach(({ x, y }, i) => write(g, col, named[i].words, x, y + NAME_H - 1, 'left', named[i].colour));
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
    back.textContent = steps() ? 'शुरुआत पर लौटाइए' : 'पहली रेखा पर लौटाइए';
    for (const [b, off] of [[one, broken()], [many, broken()], [back, atFirst()]]) b.setAttribute('aria-disabled', String(off));

    const g = model.grad(MONTHS, m, c), to = model.gdStep(MONTHS, m, c, rate.value);
    next.textContent = broken() ? 'यहाँ से अगला कदम और भी दूर ले जाता, इसलिए training रोक दी गई है।'
      : [['m', m, g[0], to[0]], ['c', c, g[1], to[1]]].map(([name, v, dv, then]) => `${name} का gradient: ${num(dv)}\n${model.push(name, dv)}\nनया ${name} = ${num(v, 3)} − ${rate.value} × ${dv < 0 ? `(${num(dv)})` : num(dv)} =\u00a0${num(then, 3)}`).join('\n\n');

    chart.canvas.setAttribute('aria-label', `12 महीनों के points, ad पर ख़र्च के सामने leads, और रेखा ${equation.textContent}। Loss ${num(losses.at(-1))}।`);
    curve.canvas.setAttribute('aria-label', `Loss का graph: शुरू में ${num(losses[0])}, learning rate ${rate.value} पर ${steps()} कदम बाद ${num(losses.at(-1))}। ${others().map(([r, l]) => `पिछली दौड़, learning rate ${r}: ${l.length - 1} कदम बाद ${num(l.at(-1))}। `).join('')}सबसे कम ${num(best.loss)} हो सकता है।`);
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
        ctx.caption(`मोटी रेखा अभी वाली दौड़ है, पतली रेखाएँ पिछली दौड़ें। हर दौड़ वहीं से शुरू होती है जहाँ sliders से रेखा आख़िरी बार रखी गई थी। Slider हिलाते ही शुरुआत नई हो जाती है और पिछली दौड़ें मिट जाती हैं। बिंदियों वाली रेखा सबसे कम loss है, ${num(best.loss)}। Learning rate बदलने पर रेखा शुरुआत पर लौटती है, ताकि मुक़ाबला बराबर का रहे।`))),
    ctx.caption('ध्यान दीजिए, learning rate 0.03 पर: m जल्दी सीखता है, कुछ ही कदमों में वह उस समय के c के हिसाब से ठीक बैठ जाता है। c बहुत धीरे खिसकता है। वजह: m हर महीने के ख़र्च से गुणा होता है, इसलिए उसे ज़रा हिलाने से loss बहुत बदलता है, c को उतना ही हिलाने से कम। Learning rate दोनों का एक ही है और उसे m के हिसाब से छोटा रखना पड़ता है।'),
    ctx.tryThis([
      'पहले सिर्फ़ sliders से loss जितना गिरा सकें गिराइए और उसे लिख लीजिए। फिर “पहली रेखा पर लौटाइए” दबाइए और वहाँ से “100 कदम”, दो-तीन बार। किसका loss कम रहा?',
      'एक ही शुरुआत से तीनों learning rates पर “100 कदम” चलाइए और loss की रेखाएँ मिलाइए। 0.06 तो 0.03 का सिर्फ़ दोगुना है। उस पर पहले पाँच कदम एक-एक करके लीजिए: रेखा हर बार किस तरफ़ जाती है?',
      'पहले अंदाज़ा लगाकर लिखिए: अगर शुरुआत ही लगभग सही हो, तो learning rate 0.06 पर रेखा वहीं टिकी रहेगी या फिर भी भाग जाएगी? अब sliders से loss को 3.5 से नीचे लाइए, 0.06 चुनिए और “100 कदम” दबाकर देखिए।',
    ]));
  restart();
  paint();
}
