// lab-optimizers: SGD, momentum and Adam walk down one long narrow valley from the same place, with the same learning
// rate. The whole race follows from the rate and the number of steps, so the picture answers while the slider moves.

export const START = [-2, 1];
export const STEPS = 40;      // one race
export const LIMIT = 1000;    // a loss above this has run away; the start has 12
export const RATE = { min: 0.01, max: 0.25, step: 0.01, value: 0.09 };
export const [BETA, B1, B2, EPS] = [0.9, 0.9, 0.999, 1e-8];
export const NAMES = { sgd: 'SGD', momentum: 'Momentum', adam: 'Adam' };
export const VIEW = { x: [-2.3, 1.6], y: [-1.45, 1.45] }; // the part of the valley in the picture
const FIRST = 8, FIRST_MS = 260, LATER_MS = 90; // a run shows its first steps slowly and then hurries

export const model = {
  /** The valley: 20 times as steep across (y) as along (x). Its lowest place is (0, 0). */
  loss: ([x, y]) => 0.5 * (x * x + 20 * y * y),
  grad: ([x, y]) => [x, 20 * y],

  /** One step of each. `g` is the gradient at the present place; every one returns something new and changes nothing. */
  sgd: (p, g, lr) => p.map((v, i) => v - lr * g[i]),
  /** `state` is { p, v }: v = beta·v + g, then p = p − lr·v. */
  momentum(state, g, lr, beta) {
    const v = state.v.map((old, i) => beta * old + g[i]);
    return { p: state.p.map((old, i) => old - lr * v[i]), v };
  },
  /** `state` is { p, m, v, t }: running means of g and of g², both corrected for having started at 0. */
  adam(state, g, lr, b1, b2, eps) {
    const t = state.t + 1;
    const m = state.m.map((old, i) => b1 * old + (1 - b1) * g[i]);
    const v = state.v.map((old, i) => b2 * old + (1 - b2) * g[i] ** 2);
    return { p: state.p.map((old, i) => old - (lr * (m[i] / (1 - b1 ** t))) / (Math.sqrt(v[i] / (1 - b2 ** t)) + eps)), m, v, t };
  },

  begin: (p) => ({ p, m: [0, 0], v: [0, 0], t: 0, loss: model.loss(p) }),
  /** The state of a walker after one more step. */
  next: Object.fromEntries(Object.entries({
    sgd: (s, g, lr) => ({ p: model.sgd(s.p, g, lr) }),
    momentum: (s, g, lr) => model.momentum(s, g, lr, BETA),
    adam: (s, g, lr) => model.adam(s, g, lr, B1, B2, EPS),
  }).map(([key, step]) => [key, (s, lr) => { const to = step(s, model.grad(s.p), lr); return { ...to, loss: model.loss(to.p) }; }])),
  /** The way of all three: a list of states each, n + 1 long, or shorter where one ran away. */
  race: (lr, n) => Object.fromEntries(Object.keys(NAMES).map((key) => {
    const track = [model.begin(START)];
    while (track.length <= n && track.at(-1).loss <= LIMIT) track.push(model.next[key](track.at(-1), lr));
    return [key, track];
  })),
};

const minus = (text) => text.replace('-', '−');
/** Two decimals, two digits for what is below 1, or Indian digit groups for what has run away. */
export function lossText(v) {
  if (v >= 100) return Math.round(v).toLocaleString('en-IN');
  return v >= 1 ? v.toFixed(2) : v.toFixed(Math.min(20, 1 - Math.floor(Math.log10(v))));
}
/** At most 3 decimals, or two digits for what is smaller than 0.01. */
function num(v) {
  if (v && Math.abs(v) < 0.01) return minus(v.toFixed(Math.min(12, 1 - Math.floor(Math.log10(Math.abs(v))))).replace(/\.?0+$/, ''));
  return minus((Math.round(v * 1000) / 1000 || 0).toLocaleString('en-IN', { maximumFractionDigits: 3 }));
}
const inside = (v) => (v < 0 ? `(${num(v)})` : num(v));
const broken = (track) => track.at(-1).loss > LIMIT;
const crossings = (track) => track.filter((s, i) => i && s.p[1] * track[i - 1].p[1] < 0).length;

/** Title and line for the race as it stands. Who is ahead is said for this rate and this step only. */
export function tellRace(race, rate, n) {
  if (!n) return { title: 'तीनों एक ही जगह से चलेंगे', line: 'बिंदुओं वाली रेखा दिखाती है कि पहला कदम किसे कहाँ ले जाएगा। SGD और Momentum का पहला कदम एक ही है, क्योंकि शुरू में कोई रफ़्तार नहीं होती। Slider हिलाकर देखिए कि learning rate से उसकी लंबाई कैसे बदलती है।' };
  const on = Object.entries(race).filter(([, track]) => !broken(track)), out = Object.entries(race).filter(([, track]) => broken(track));
  const least = lossText(Math.min(...on.map(([, track]) => track.at(-1).loss)));
  const first = on.filter(([, track]) => lossText(track.at(-1).loss) === least).map(([key]) => NAMES[key]);
  const said = out.map(([key, track]) => `${NAMES[key]} कदम ${track.length - 1} पर बेक़ाबू हो गया, इसलिए उसे रोक दिया।`);
  said.push(n === STEPS ? `यह नतीजा इसी घाटी और learning rate ${rate.toFixed(2)} का है। Slider हिलाइए: जीतने वाला बदल जाता है।` : `Learning rate ${rate.toFixed(2)}, ${STEPS} में से ${n} कदम हुए।`);
  return { title: `${n} कदम बाद सबसे कम loss: ${first.join(' और ')}`, line: said.join(' ') };
}

/** How one walker went so far. */
export function tellOne(key, track) {
  const n = track.length - 1, end = track.at(-1), [x, y] = end.p;
  if (!n) return 'अभी चला नहीं है।';
  const loss = `Loss ${lossText(track[0].loss)} से ${lossText(end.loss)}।`;
  if (broken(track)) return `${loss} ${n} कदम में बेक़ाबू: कदम इतने लंबे हैं कि वह घाटी के आर-पार कूदते हुए और ऊपर चढ़ता जाता है।`;
  const jumps = crossings(track), far = Math.max(...track.map((s) => s.p[0])), before = track[n - 1].p[1];
  const stuck = n > 1 && y * before < 0 && Math.abs(Math.abs(y / before) - 1) < 1e-6;
  return [loss,
    jumps ? `घाटी को ${jumps} बार आर-पार लाँघा।` : 'घाटी को एक बार भी आर-पार नहीं लाँघा।',
    stuck && 'चौड़ाई में वह न नीचे उतरता है, न ऊपर चढ़ता है: हर कदम उसे सामने की ढलान पर उतनी ही ऊँचाई पर पहुँचाता है।',
    far > 0.05 && `लंबाई में सही जगह से ${far.toFixed(2)} आगे निकल गया था।`,
    `अब लंबाई में ${Math.abs(x).toFixed(2)} दूर है।`,
    (x < VIEW.x[0] || x > VIEW.x[1] || Math.abs(y) > VIEW.y[1]) && 'इस समय वह चित्र से बाहर है।',
  ].filter(Boolean).join(' ');
}

/** The next step of one walker with its numbers. */
export function tellSum(key, state, rate) {
  const g = model.grad(state.p), to = model.next[key](state, rate), lines = [`Gradient: x में ${num(g[0])}, y में ${num(g[1])}`];
  const both = (f) => ['x', 'y'].forEach((axis, i) => lines.push(f(axis, i)));
  if (key === 'momentum') both((axis, i) => `रफ़्तार, ${axis} में: ${BETA} × ${inside(state.v[i])} + ${inside(g[i])} = ${num(to.v[i])}`);
  const mean = key === 'adam' && to.m.map((v) => v / (1 - B1 ** to.t)), size = key === 'adam' && to.v.map((v) => Math.sqrt(v / (1 - B2 ** to.t)));
  if (key === 'adam') {
    lines.push(`चलता औसत: x में ${num(mean[0])}, y में ${num(mean[1])}`, `आम आकार: x में ${num(size[0])}, y में ${num(size[1])}`);
  }
  const by = (i) => (key === 'adam' ? `${inside(mean[i])} ÷ ${num(size[i])}` : inside(key === 'momentum' ? to.v[i] : g[i]));
  both((axis, i) => `नया ${axis} = ${num(state.p[i])} − ${rate} × ${by(i)} = ${num(to.p[i])}`);
  return lines.join('\n');
}

/** What each of the three does, before any numbers. */
const ABOUT = {
  sgd: 'सीधा gradient के उल्टी तरफ़ कदम। ढलान जितनी तेज़, कदम उतना लंबा।',
  momentum: 'पिछले कदमों की रफ़्तार भी साथ रखता है, जैसे ढलान पर लुढ़कती गेंद। हर कदम पर पुरानी रफ़्तार का 0.9 हिस्सा बचता है और नया gradient उसमें जुड़ता है।',
  adam: 'हर दिशा के gradient को उसी दिशा के हाल के gradients के आम आकार से भाग देता है। इसलिए ढलान तेज़ हो या हल्की, पहला कदम दोनों दिशाओं में learning rate जितना ही होता है। इस घाटी में बाद के कदम भी उससे लंबे नहीं होते।',
};
const SUM_NOTE = {
  sgd: '',
  momentum: 'रफ़्तार शुरू में 0 है।',
  adam: 'चलता औसत हाल के gradients का है, और आम आकार उनके वर्गों के चलते औसत का वर्गमूल। दोनों शुरू में 0 से चलते हैं, और यहाँ उस शुरुआत का असर हटाकर लिखे हैं। भाग देते समय नीचे 0.00000001 भी जुड़ता है, ताकि 0 से भाग न हो।',
};

// Three marks that differ in shape, colour and line.
const LOOK = {
  sgd: { colour: 'neel', path: 'M-6,-6H6V6H-6Z', dash: [], width: 2 },
  momentum: { colour: 'genda', path: 'M0,-8L7.5,6H-7.5Z', dash: [], width: 2, edge: 3.4 },
  adam: { colour: 'mor', path: 'M-6.5,0a6.5,6.5 0 1,0 13,0a6.5,6.5 0 1,0 -13,0Z', dash: [6, 4], width: 2.5 },
};
const KEYS = Object.keys(NAMES), DRAWN = ['momentum', 'adam', 'sgd']; // the widest way lies lowest

export function mount(root, ctx) {
  const { h } = ctx;
  let n = 0, whose = 'sgd', race, waited = 0;

  const title = h('h3');
  const line = ctx.caption('');
  const heard = ctx.live();
  const losses = Object.fromEntries(KEYS.map((key) => [key, ctx.readout(NAMES[key])]));
  const rate = ctx.slider({ id: 'lop-rate', label: 'Learning rate, तीनों का एक ही:', min: RATE.min, max: RATE.max, step: RATE.step, value: RATE.value, fmt: (v) => v.toFixed(2), oninput: () => { paint(); say(); } });
  const one = ctx.button('एक कदम', () => { if (loop.running || n >= STEPS) return; n++; paint(); say(); }, { id: 'lop-step' });
  const run = ctx.button('', () => {
    if (loop.running) { loop.stop(); paint(); say(); return; }
    if (n >= STEPS) n = 0;
    waited = 0;
    if (ctx.reduced) { n = STEPS; say(); } else loop.start();
    paint();
  }, { primary: true, id: 'lop-run' });
  const back = ctx.button('शुरू जैसा कीजिए', () => { loop.stop(); n = 0; whose = 'sgd'; pick.set(whose); rate.set(RATE.value); paint(); say(); run.focus({ preventScroll: true }); }, { id: 'lop-back' });
  const pick = ctx.choice({ id: 'lop-whose', label: 'किसका हिसाब देखें', options: Object.entries(NAMES), value: whose, onchange: (key) => { whose = key; paint(); } });
  const along = ctx.readout('लंबाई (x) में कदम');
  const across = ctx.readout('चौड़ाई (y) में कदम');
  const about = ctx.caption('');
  const sum = h('p', { class: 'lab-out' });
  const note = ctx.caption('');
  const ways = Object.fromEntries(KEYS.map((key) => [key, h('span')]));

  const loop = ctx.loop((dt) => {
    waited += dt;
    const every = n < FIRST ? FIRST_MS : LATER_MS;
    if (waited < every) return;
    waited -= every;
    n++;
    if (n >= STEPS) { loop.stop(); say(); }
    paint();
  });

  const map = ctx.canvas({ aspect: 0.8, minH: 200, maxH: 400, draw: drawMap });
  const chart = ctx.canvas({ aspect: 0.56, minH: 190, maxH: 250, draw: drawLoss });
  for (const v of [map, chart]) v.canvas.style.touchAction = 'auto'; // nothing to drag: a finger scrolls the page

  // ---- the pictures ----
  function mark(g, c, key, x, y) {
    const shape = new Path2D(LOOK[key].path);
    g.save();
    g.translate(x, y);
    g.lineJoin = 'round';
    g.fillStyle = c[LOOK[key].colour]; g.strokeStyle = key === 'momentum' ? c.ink : c.surface; g.lineWidth = 1.5;
    g.fill(shape); g.stroke(shape);
    g.restore();
  }
  function trace(g, c, key, points) {
    const { colour, dash, width, edge } = LOOK[key];
    g.beginPath();
    for (const p of points) g.lineTo(...p);
    g.lineJoin = 'round';
    if (edge) { g.strokeStyle = c.ink; g.lineWidth = edge; g.stroke(); }
    g.strokeStyle = c[colour]; g.lineWidth = width; g.setLineDash(dash); g.stroke(); g.setLineDash([]);
  }
  function drawMap(g, w, hh) {
    const c = ctx.colors(), foot = 22, head = 20;
    const unit = Math.min(w / (VIEW.x[1] - VIEW.x[0]), (hh - foot - head) / (VIEW.y[1] - VIEW.y[0])); // the same in both directions, so that the valley keeps its shape
    const wide = unit * (VIEW.x[1] - VIEW.x[0]), tall = unit * (VIEW.y[1] - VIEW.y[0]), x0 = (w - wide) / 2, y0 = head;
    const X = (v) => x0 + (v - VIEW.x[0]) * unit, Y = (v) => y0 + (VIEW.y[1] - v) * unit;
    g.save();
    g.beginPath(); g.rect(x0, y0, wide, tall); g.clip();
    for (let r = 6.6; r > 0; r -= 0.6) { // each line joins places of equal loss; the deeper, the darker
      g.beginPath(); g.ellipse(X(0), Y(0), r * unit, (r * unit) / Math.sqrt(20), 0, 0, 7);
      g.fillStyle = c.neel; g.globalAlpha = 0.035; g.fill();
      g.strokeStyle = c.ink2; g.globalAlpha = 0.45; g.lineWidth = 1; g.stroke();
    }
    g.globalAlpha = 1;
    g.strokeStyle = c.ink; g.lineWidth = 2;
    g.beginPath(); g.moveTo(X(0) - 7, Y(0)); g.lineTo(X(0) + 7, Y(0)); g.moveTo(X(0), Y(0) - 7); g.lineTo(X(0), Y(0) + 7); g.stroke();
    for (const key of DRAWN) {
      const track = race[key], points = track.map(({ p }) => [X(p[0]), Y(p[1])]);
      if (n) trace(g, c, key, points);
      g.fillStyle = c.ink;
      for (const p of points.slice(0, -1)) { g.beginPath(); g.arc(...p, 1.6, 0, 7); g.fill(); }
      if (loop.running || broken(track) || (n && key !== whose)) continue;
      const to = model.next[key](track.at(-1), rate.value).p; // where the next step goes
      g.beginPath(); g.moveTo(...points.at(-1)); g.lineTo(X(to[0]), Y(to[1]));
      g.strokeStyle = c.ink; g.lineWidth = 1.5; g.setLineDash([2, 4]); g.stroke(); g.setLineDash([]);
      if (!n) { g.globalAlpha = 0.6; mark(g, c, key, X(to[0]), Y(to[1])); g.globalAlpha = 1; }
    }
    if (n) for (const key of DRAWN) mark(g, c, key, ...race[key].at(-1).p.map((v, i) => [X, Y][i](v)));
    else { g.beginPath(); g.arc(X(START[0]), Y(START[1]), 6, 0, 7); g.fillStyle = c.ink; g.fill(); }
    g.restore();
    g.strokeStyle = c.line; g.lineWidth = 1; g.strokeRect(x0, y0, wide, tall);
    g.font = `500 13px ${c.body}`; g.fillStyle = c.ink2;
    g.textAlign = 'left'; g.fillText('↕ चौड़ाई (y)', x0, 13);
    g.textAlign = 'right'; g.fillText('लंबाई (x) ↔', x0 + wide, y0 + tall + 17);
  }
  function drawLoss(g, w, hh) {
    const c = ctx.colors(), box = { x0: 52, x1: w - 14, y0: hh - 40, y1: 26 }, [top, low] = [3, -5]; // powers of 10
    const X = (v) => box.x0 + (v / STEPS) * (box.x1 - box.x0), Y = (v) => box.y0 - ((Math.log10(v) - low) / (top - low)) * (box.y0 - box.y1);
    g.font = `500 13px ${c.body}`; g.fillStyle = c.ink2; g.strokeStyle = c.line; g.lineWidth = 1;
    g.textAlign = 'right';
    for (const v of [100, 1, 0.01, 0.0001]) {
      const y = Math.round(Y(v)) + 0.5;
      g.beginPath(); g.moveTo(box.x0, y); g.lineTo(box.x1, y); g.stroke();
      g.fillText(String(v), box.x0 - 7, y + 4);
    }
    g.textAlign = 'center';
    for (const v of [0, STEPS / 2, STEPS]) g.fillText(String(v), X(v), box.y0 + 16);
    g.fillText('कदम', (X(0) + X(STEPS / 2)) / 2, box.y0 + 32);
    g.textAlign = 'left'; g.fillText('Loss', 0, 13);
    const ends = [];
    g.save();
    g.beginPath(); g.rect(box.x0 - 9, box.y1 - 9, box.x1 - box.x0 + 18, box.y0 - box.y1 + 9); g.clip();
    for (const key of DRAWN) {
      const points = race[key].map((s, i) => [X(i), Y(Math.min(2 * LIMIT, Math.max(1e-9, s.loss)))]);
      if (n) trace(g, c, key, points);
      ends.push([key, points.at(-1)]);
    }
    g.restore();
    for (const [key, [x, y]] of ends) mark(g, c, key, x, Math.max(box.y1, Math.min(box.y0, y)));
  }

  /** The mark of a walker on a piece of its line, for the texts. */
  function sign(key) {
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), { colour, path, dash, width, edge } = LOOK[key];
    for (const [name, v] of [['viewBox', '-18 -9 36 18'], ['width', 36], ['height', 18], ['aria-hidden', 'true']]) svg.setAttribute(name, v);
    const add = (d, style) => { const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); p.setAttribute('style', style); svg.append(p); };
    if (edge) add('M-18,0H18', `stroke: var(--ink); stroke-width: ${edge}`);
    add('M-18,0H18', `stroke: var(--${colour}); stroke-width: ${width}; stroke-dasharray: ${dash.join(' ') || 'none'}`);
    add(path, `fill: var(--${colour}); stroke: var(--${key === 'momentum' ? 'ink' : 'surface'}); stroke-width: 1.5`);
    return svg;
  }

  // ---- what the page says ----
  function say() {
    race = model.race(rate.value, n);
    const said = tellRace(race, rate.value, n);
    heard.say(`${said.title}। ${KEYS.map((key) => `${NAMES[key]}: loss ${lossText(race[key].at(-1).loss)}`).join(', ')}। ${said.line}`);
  }
  function paint() {
    race = model.race(rate.value, n);
    const said = tellRace(race, rate.value, n), running = loop.running;
    title.textContent = said.title;
    line.textContent = said.line;
    for (const key of KEYS) {
      losses[key].set(broken(race[key]) ? 'बेक़ाबू' : lossText(race[key].at(-1).loss));
      ways[key].textContent = tellOne(key, race[key]);
    }
    one.setAttribute('aria-disabled', String(running || n >= STEPS));
    run.textContent = running ? 'रोकिए' : n >= STEPS ? 'फिर से दौड़ाइए' : 'दौड़ाइए';
    back.hidden = !n && !running && whose === 'sgd' && rate.value === RATE.value;

    const track = race[whose], state = track.at(-1), stopped = broken(track);
    const to = stopped ? null : model.next[whose](state, rate.value).p;
    const step = (i) => { if (!to) return '–'; const d = to[i] - state.p[i]; return d > 0 ? `+${num(d)}` : num(d); };
    along.set(step(0));
    across.set(step(1));
    about.textContent = `${NAMES[whose]}: ${ABOUT[whose]}`;
    sum.textContent = stopped ? `${NAMES[whose]} बेक़ाबू होकर रुक चुका है, इसलिए अगला कदम नहीं है।` : tellSum(whose, state, rate.value);
    note.textContent = SUM_NOTE[whose];
    note.hidden = !note.textContent || stopped;

    const brief = KEYS.map((key) => `${NAMES[key]}: ${broken(race[key]) ? 'बेक़ाबू' : `loss ${lossText(race[key].at(-1).loss)}`}`).join(', ');
    map.canvas.setAttribute('aria-label', `ऊपर से देखी हुई लंबी, सँकरी घाटी और उसमें तीन रास्ते, ${n} कदम बाद। ${brief}।`);
    chart.canvas.setAttribute('aria-label', `कदमों के साथ तीनों का loss, ${n} कदम तक। ${brief}।`);
    map.redraw();
    chart.redraw();
  }

  root.append(title, heard.el,
    ctx.caption('Optimizer वह नियम है जो gradient देखकर weights बदलता है। यहाँ सिर्फ़ दो weights हैं, x और y, और loss एक घाटी है जिसे आप ऊपर से देख रहे हैं। तीन optimizers एक ही जगह से चलते हैं और + तक पहुँचना चाहते हैं, जहाँ loss सबसे कम है।'),
    h('div', { class: 'lab-two' },
      h('div', { class: 'lab-chart lab-watch' }, map.el,
        ctx.caption('अभी का loss (जितना कम, उतना अच्छा)'),
        ctx.readouts(KEYS.map((key) => losses[key].el))),
      h('div', { class: 'lab-side' },
        h('div', { class: 'lab-stack' }, rate.el),
        ctx.controls(run, one, back),
        line,
        h('ul', { class: 'lab-legend' }, KEYS.map((key) => h('li', null, sign(key), NAMES[key]))),
        ctx.caption('हर पतली घेरे वाली रेखा पर loss बराबर है, जैसे trekking map की रेखा पर ऊँचाई। चौड़ाई में रेखाएँ पास-पास हैं, यानी ढलान तेज़ है। लंबाई में दूर-दूर हैं, यानी ढलान हल्की है। रास्ते पर हर छोटा बिंदु एक कदम है। बिंदुओं वाली रेखा अगला कदम है।'))),
    h('h3', { class: 'lab-part', text: 'कदमों के साथ loss' }),
    h('div', { class: 'lab-two' },
      h('div', { class: 'lab-chart' }, chart.el,
        ctx.caption('यह axis आम axis जैसा नहीं है: हर लकीर पर loss ऊपर वाली लकीर का सौवाँ हिस्सा है (log scale)। इससे छोटे loss के फ़र्क भी दिखते हैं।')),
      h('div', { class: 'lab-side' },
        h('ul', { class: 'lab-ways' }, KEYS.map((key) => h('li', null, sign(key), h('div', null, h('b', { text: NAMES[key] }), ways[key])))))),
    h('h3', { class: 'lab-part', text: 'Momentum ज़्यादा झूलता है, तो फ़ायदा क्या है?' }),
    ctx.caption('Momentum पिछले कदमों की रफ़्तार साथ रखता है, जैसे ढलान पर लुढ़कती गेंद। लंबाई में gradient कई कदम तक एक ही तरफ़ रहता है, इसलिए रफ़्तार जुड़कर बढ़ती जाती है। चौड़ाई में gradient बार-बार दिशा बदलता है, इसलिए पुरानी रफ़्तार और नया gradient कुछ हद तक एक-दूसरे को काट देते हैं।'),
    ctx.caption('इसकी क़ीमत भी है: बची हुई रफ़्तार उसे सही जगह से आगे ले जाती है। यहाँ learning rate 0.09 तक वह चौड़ाई में SGD से ज़्यादा झूलता है। फ़ायदा दो जगह दिखता है। 0.01 पर 40 कदम बाद उसका loss तीनों में सबसे कम रहता है। 0.10 पर SGD उतना ही कूदता रहता है और 0.11 पर बेक़ाबू हो जाता है, जबकि Momentum का झूलना दोनों पर धीरे-धीरे घटता जाता है।'),
    h('h3', { class: 'lab-part', text: 'अगले कदम का हिसाब' }),
    pick.el,
    about,
    ctx.readouts(along.el, across.el),
    sum,
    note,
    ctx.caption('Numbers गोल करके लिखे हैं, इसलिए हाथ से जोड़ने पर आख़िरी अंक ज़रा अलग आ सकता है।'),
    ctx.caption('एक सावधानी: यहाँ कौन आगे रहेगा, यह learning rate पर टिका है, और हर optimizer का सही learning rate अलग है। एक घाटी देखकर यह नहीं कह सकते कि कोई optimizer हर जगह बेहतर है। असली training में तीनों को अपने-अपने learning rate पर परखते हैं। वहाँ gradient भी हर बार थोड़े-से data (mini-batch) से निकलता है, इसलिए रास्ता इतना साफ़ नहीं होता।'),
    ctx.tryThis([
      'Learning rate 0.09 पर “दौड़ाइए” दबाइए और SGD का रास्ता देखिए: वह कहाँ-कहाँ कूदता है? अब slider को 0.01 पर लाइए। वही 40 कदम हैं। SGD अब कूदता है या नहीं, और + तक पहुँचता है या नहीं?',
      'दौड़ पूरी करके learning rate पहले 0.10 कीजिए, फिर 0.11। SGD के साथ क्या हुआ, और बाकी दो के साथ? 0.20 तक जाइए और देखिए कि कौन बचता है। फिर 0.01 पर लौटिए: क्या वही आगे है?',
      'पहले अंदाज़ा लगाकर लिखिए: learning rate 0.02, 0.05 और 0.12 पर 40 कदम बाद सबसे कम loss किसका होगा? क्या तीनों बार एक ही का? अब हर बार दौड़ पूरी करके मिलाइए।',
    ]));
  paint();
}
