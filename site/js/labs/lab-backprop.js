// lab-backprop: two small graphs of boxes. The values go forward one box at a time, then the gradients come back one
// arrow at a time, each as upstream × local. Any input can be changed, and pushed by 0.01 to see whether its gradient
// told the truth.

export const STEP = 0.01; // the small push of the check

/**
 * `inputs` are free numbers, `nodes` are worked out from others, in this order; `out` is the last one. `start` and
 * `range` belong to the inputs. The numbers of the second graph are those of Karpathy's micrograd lesson: its b makes
 * 1 − o² come out as 0.5.
 */
export const GRAPHS = {
  chain: {
    inputs: ['a', 'b', 'c', 'f'],
    nodes: [{ id: 'e', op: 'mul', from: ['a', 'b'] }, { id: 'd', op: 'add', from: ['e', 'c'] }, { id: 'L', op: 'mul', from: ['d', 'f'] }],
    out: 'L',
    start: { a: 2, b: -3, c: 10, f: -2 },
    range: () => [-10, 10],
  },
  neuron: {
    inputs: ['x1', 'w1', 'x2', 'w2', 'b'],
    nodes: [{ id: 'n', op: 'neuron', from: ['x1', 'w1', 'x2', 'w2', 'b'] }, { id: 'o', op: 'tanh', from: ['n'] }],
    out: 'o',
    start: { x1: 2, x2: 0, w1: -3, w2: 1, b: 6.881373587019543 },
    range: (id) => (id === 'b' ? [-10, 10] : [-5, 5]),
  },
};

/** What each operation gives for the values `v` of its inputs, and its formula with their names or numbers in it. */
const OPS = {
  mul: { value: (v) => v[0] * v[1], formula: (t) => `${t[0]} × ${t[1]}` },
  add: { value: (v) => v[0] + v[1], formula: (t) => `${t[0]} + ${t[1]}` },
  neuron: { value: (v) => v[0] * v[1] + v[2] * v[3] + v[4], formula: (t) => `${t[0]} × ${t[1]} + ${t[2]} × ${t[3]} + ${t[4]}` },
  tanh: { value: (v) => Math.tanh(v[0]), formula: (t) => `tanh(${t[0]})` },
};
/** The number that input `k` of a node is multiplied with there, or null. */
const partner = (node, k) => (node.op === 'mul' ? node.from[1 - k] : node.op === 'neuron' && k < 4 ? node.from[k ^ 1] : null);
/** How fast a node changes with its input `k`. */
function local(node, k, values) {
  if (node.op === 'tanh') return 1 / Math.cosh(values[node.from[0]]) ** 2; // 1 − o², but never a plain 0 far out
  const other = partner(node, k);
  return other ? values[other] : 1;
}

export const model = {
  GRAPHS,
  /** The value of every box. */
  forward(graph, inputs) {
    const values = { ...inputs };
    for (const node of graph.nodes) values[node.id] = OPS[node.op].value(node.from.map((id) => values[id]));
    return values;
  },
  /** The gradient of every box: how fast the last box changes with it. A box that is used twice adds up both ways. */
  backward(graph, values) {
    const grads = Object.fromEntries(Object.keys(values).map((id) => [id, 0]));
    grads[graph.out] = 1;
    for (const node of [...graph.nodes].reverse()) node.from.forEach((id, k) => { grads[id] += grads[node.id] * local(node, k, values); });
    return grads;
  },
};

const minus = (text) => text.replace('-', '−');
/** At most 3 decimals. What is only near 0 or 1 says so. */
export function num(v) {
  const r = Math.round(v * 1000) / 1000 || 0; // || 0: no "-0"
  return ((r === 0 && v !== 0) || (Math.abs(r) === 1 && Math.abs(r - v) > 1e-9) ? '≈' : '') + minus(r.toLocaleString('en-IN', { maximumFractionDigits: 3 }));
}
/** A small change with its sign, at most 5 decimals. `none`: there is really no change, not only a tiny one. */
const change = (v, none) => { const r = Math.round(v * 1e5) / 1e5 || 0; return r ? `${r > 0 ? '+' : '−'}${Math.abs(r).toLocaleString('en-IN', { maximumFractionDigits: 5 })}` : none ? '0' : '≈0'; };
const inside = (v) => (v < 0 ? `(${num(v)})` : num(v));
const nodeOf = (graph, id) => graph.nodes.find((n) => n.id === id);
/** The value of a box as text. tanh is never quite 1, though far out a computer rounds it to that. */
const valueText = (graph, id, v) => (nodeOf(graph, id)?.op === 'tanh' ? num(v).replace(/^(?=−?1$)/, '≈') : num(v));
const name = (graph, id) => { const node = nodeOf(graph, id); return node ? `${id} = ${OPS[node.op].formula(node.from)}` : id; };

/** Every box with an operation once forward, then the last box (its gradient is 1), then every arrow once backward. */
export const steps = (graph) => [
  ...graph.nodes.map(({ id }) => ({ pass: 'forward', id })),
  { pass: 'seed', id: graph.out },
  ...[...graph.nodes].reverse().flatMap((node) => node.from.map((id) => ({ pass: 'back', id, from: node.id }))),
];
/** The boxes whose value, and whose gradient, is known after `at` steps. */
export function reached(graph, at) {
  const done = steps(graph).slice(0, at);
  return { values: new Set([...graph.inputs, ...done.filter((s) => s.pass === 'forward').map((s) => s.id)]), grads: new Set(done.filter((s) => s.pass !== 'forward').map((s) => s.id)) };
}
export const isStart = (graph, inputs, at) => at === 0 && graph.inputs.every((id) => inputs[id] === graph.start[id]);

/** What a gradient `g` of box `id` means, in the words of the lessons. */
export function meaning(id, g, out) {
  const head = `${id} थोड़ा बढ़े, तो ${out}`;
  if (g === 0) return `${head} नहीं बदलेगा।`;
  if (Math.abs(g) < 0.0005) return `${head} लगभग नहीं बदलेगा।`;
  const way = g > 0 ? 'बढ़ेगा' : 'घटेगा';
  return `${head} ${way}: ${id} में ${STEP} की बढ़त पर ${out} लगभग ${(STEP * Math.abs(g)).toLocaleString('en-IN', { maximumFractionDigits: 5 })} ${way}।`;
}

/**
 * The step that was just taken: a title; `sum`, the operation with its numbers (forward); `parts`, upstream, local and
 * the gradient that goes on (backward); and a line.
 */
export function tellStep(graph, inputs, at) {
  const all = steps(graph), step = all[at - 1], F = graph.nodes.length, out = graph.out;
  if (!step) return { title: 'Inputs तैयार हैं, बाकी डिब्बे ख़ाली हैं', sum: '', parts: null, line: `पहला कदम ${graph.nodes[0].id} का value निकालेगा।` };
  const values = model.forward(graph, inputs);
  const show = (id) => valueText(graph, id, values[id]);
  if (step.pass === 'forward') {
    const node = nodeOf(graph, step.id);
    return {
      title: `Forward pass, कदम\u00a0${at}/${F}: ${step.id} निकला`,
      sum: `${name(graph, step.id)}\n= ${OPS[node.op].formula(node.from.map((id, i) => (i || node.op === 'tanh' ? (node.op === 'tanh' ? num : inside)(values[id]) : num(values[id]))))} = ${show(step.id)}`,
      parts: null,
      line: step.id !== out ? 'Values inputs से आख़िर की तरफ़ जाते हैं।'
        : `${node.op === 'tanh' ? 'tanh हर number को −1 और 1 के बीच ले आता है। ' : ''}${out} निकल आया, forward pass पूरा। अब सवाल यह है: हर number थोड़ा बढ़े, तो ${out} कितना बदलेगा? Backward pass यही निकालता है।`,
    };
  }
  const grads = model.backward(graph, values), title = `Backward pass, कदम\u00a0${at - F}/${all.length - F}: ${step.id} `;
  if (step.pass === 'seed') return { title: `${title}से शुरुआत`, sum: `${out} का gradient = 1`, parts: null, line: `${out} जितना बढ़े, ${out} उतना ही बढ़ता है। इसलिए आख़िरी डिब्बे का gradient हमेशा 1 होता है।` };
  const node = nodeOf(graph, step.from), k = node.from.indexOf(step.id), other = partner(node, k);
  return {
    title: `${title}का gradient`,
    sum: '',
    parts: [
      { text: num(grads[node.id]), why: `Upstream: ${node.id} का gradient` },
      { text: num(local(node, k, values)), why: `Local: ${node.op === 'tanh' ? 'tanh में 1 − o²' : other ? `साथी ${other} का value` : 'जोड़ में हमेशा 1'}` },
      { text: num(grads[step.id]), why: `${step.id} का gradient` },
    ],
    line: meaning(step.id, grads[step.id], out),
  };
}

/** Input `id` pushed by 0.01: what the last box really did, and, once its gradient is `known`, what that had promised. */
export function tellProbe(graph, inputs, id, known) {
  const { out } = graph, values = model.forward(graph, inputs), g = model.backward(graph, values)[id];
  const then = model.forward(graph, { ...inputs, [id]: inputs[id] + STEP })[out];
  const real = then - values[out], promise = STEP * g;
  const [did, said] = [change(real, g === 0), change(promise, g === 0)];
  const same = g === 0 || graph.nodes.every((n) => n.op !== 'tanh'); // products and sums do not bend
  return {
    real, promise,
    sum: `${id} को ${STEP} बढ़ाया\n${out} सच में बदला: ${did}` + (known ? `\nGradient ने कहा था: ${STEP} × ${inside(g)} = ${said}` : ''),
    line: !known ? `${id} का gradient अभी नहीं निकला है। कदम आगे बढ़ाइए, फिर यहाँ उसका अंदाज़ा भी दिखेगा।`
      : same ? 'दोनों ठीक बराबर हैं, यानी gradient सही निकला है।'
        : did === said ? 'इतने दशमलव तक दोनों एक जैसे हैं, यानी gradient सही निकला है।'
          : 'दोनों लगभग बराबर हैं, यानी gradient सही निकला है। ज़रा-सा फ़र्क इसलिए है कि tanh की रेखा मुड़ी हुई है, और gradient सिर्फ़ इसी जगह की ढलान बताता है।',
  };
}

/** What tanh is. It stands beside the second graph from the start: whoever goes to the end at once has to meet it too. */
export const TANH = 'tanh किसी भी number को −1 और 1 के बीच ले आता है। 0 से जितना दूर जाएँ, उसकी रेखा उतनी सपाट होती जाती है, यानी n बदलने पर o उतना ही कम बदलता है।';
/** What the tanh of the second graph lets through on the way back. */
export function tellSlope(values) {
  const through = 1 / Math.cosh(values.n) ** 2;
  return through < 0.01
    ? `n = ${num(values.n)}, यानी 0 से दूर। वहाँ tanh की रेखा लगभग सपाट है: 1 − o² ${through < 0.0005 ? 'लगभग 0' : `सिर्फ़ ${num(through)}`} है। पीछे जाने वाला हर gradient इसी से गुणा होता है, इसलिए inputs तक लगभग कुछ नहीं पहुँचता। इसे vanishing gradient कहते हैं।`
    : `n = ${num(values.n)} पर 1 − o² = ${num(through)} है। पीछे जाने वाला हर gradient इसी से गुणा होता है।`;
}

// Where each box stands: [column, columns it spans, row], once from top to bottom for a phone and once from left to
// right in half rows, where every box is two of them high.
const PLACES = {
  chain: { a: [[1, 1, 1], [1, 1]], b: [[2, 1, 1], [1, 3]], e: [[1, 1, 2], [2, 2]], c: [[2, 1, 2], [2, 4]], d: [[1, 1, 3], [3, 3]], f: [[2, 1, 3], [3, 5]], L: [[1, 1, 4], [4, 4]] },
  neuron: { x1: [[1, 1, 1], [1, 1]], w1: [[2, 1, 1], [1, 3]], x2: [[3, 1, 1], [1, 5]], w2: [[4, 1, 1], [1, 7]], b: [[4, 1, 2], [1, 9]], n: [[1, 3, 2], [2, 5]], o: [[1, 3, 3], [3, 5]] },
};
const SVG = 'http://www.w3.org/2000/svg';

export function mount(root, ctx) {
  const { h, clear } = ctx;
  const open = (key) => ({ key, graph: GRAPHS[key], inputs: { ...GRAPHS[key].start }, at: 0, pick: GRAPHS[key].inputs[0], pushed: false });
  const states = { chain: open('chain'), neuron: open('neuron') }; // each graph keeps its own numbers and steps
  let s = states.chain;
  let boxes = {};

  const title = h('h3');
  const heard = ctx.live();
  const sum = h('div', { class: 'lab-pass' });
  const line = ctx.caption('');
  const which = ctx.choice({ id: 'lbp-graph', label: 'कौन-सा graph', options: [['chain', 'गुणा और जोड़'], ['neuron', 'एक neuron']], value: 'chain', onchange: (key) => { s = states[key]; build(); paint(true); } });
  const next = ctx.button('अगला कदम', () => go(s.at + 1), { primary: true, id: 'lbp-next' });
  const end = ctx.button('', () => go(ended() ? 0 : steps(s.graph).length), { id: 'lbp-end' });
  const back = ctx.button('शुरू जैसा कीजिए', () => { s = states[s.key] = open(s.key); paint(true); next.focus({ preventScroll: true }); }, { id: 'lbp-back' });
  const value = ctx.slider({ id: 'lbp-value', label: 'value:', min: -10, max: 10, step: 0.5, value: 2, oninput: (v) => { s.inputs[s.pick] = v; s.pushed = false; paint(); sayNumbers(); } });
  const push = ctx.button('', () => { if (forwardDone()) { s.pushed = true; paint(); const p = probe(); heard.say(`${p.sum}। ${p.line}`); } }, { id: 'lbp-push' });
  const chosen = ctx.readout('');
  const slope = ctx.readout('');
  const last = ctx.readout('');
  const checked = h('p', { class: 'lab-out' });
  const about = ctx.caption('');
  const flat = ctx.caption('');
  const board = h('div', { class: 'lab-graph', role: 'group' });
  const wires = document.createElementNS(SVG, 'svg');
  wires.setAttribute('aria-hidden', 'true');
  const rows = h('tbody');

  const ended = () => s.at === steps(s.graph).length;
  const forwardDone = () => s.at >= s.graph.nodes.length;
  const probe = () => tellProbe(s.graph, s.inputs, s.pick, reached(s.graph, s.at).grads.has(s.pick));
  function go(at) {
    if (at > steps(s.graph).length) return;
    s.at = at;
    if (!forwardDone()) s.pushed = false;
    paint(true);
  }
  function sayNumbers() {
    const values = model.forward(s.graph, s.inputs), known = reached(s.graph, s.at), { out } = s.graph;
    heard.say(`${s.pick} का value ${num(s.inputs[s.pick])}।${known.values.has(out) ? ` ${out} ${valueText(s.graph, out, values[out])}।` : ''}${known.grads.has(s.pick) ? ` ${s.pick} का gradient ${num(model.backward(s.graph, values)[s.pick])}।` : ''}`);
  }

  // ---- the graph ----
  function build() {
    const { graph, key } = s;
    boxes = Object.fromEntries(Object.entries(PLACES[key]).map(([id, [tall, wide]]) => {
      const free = graph.inputs.includes(id), parts = [h('b', { text: name(graph, id) }), h('span', { class: 'num' }), h('i', { class: 'num' })];
      const style = { '--tc': `${tall[0]} / span ${tall[1]}`, '--tr': tall[2], '--wc': wide[0], '--wr': `${wide[1]} / span 2` };
      const el = free ? h('button', { type: 'button', id: `lbp-box-${id}`, style, onclick: () => { s.pick = id; s.pushed = false; paint(); sayNumbers(); } }, parts) : h('div', { style }, parts);
      return [id, { el, value: parts[1], grad: parts[2], free }];
    }));
    board.dataset.graph = key;
    clear(board).append(wires, ...Object.values(boxes).map((b) => b.el));
  }
  /** The arrows, from where the boxes stand now. The one that was just walked is thick and points the way it was walked. */
  function wire() {
    const wide = getComputedStyle(board).getPropertyValue('--wide').trim() === '1';
    clear(wires);
    if (!board.offsetWidth) return;
    const box = (id) => { const { offsetLeft: x, offsetTop: y, offsetWidth: w, offsetHeight: hh } = boxes[id].el; return { x, y, w, h: hh, cx: x + w / 2, cy: y + hh / 2, r: x + w, b: y + hh }; };
    const between = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const step = steps(s.graph)[s.at - 1];
    for (const node of s.graph.nodes) node.from.forEach((id, k) => {
      const p = box(id), q = box(node.id);
      const [from, to] = wide ? [[p.r, p.cy], [q.x, q.y + (q.h * (k + 1)) / (node.from.length + 1)]]
        : p.y === q.y ? [[p.x, p.cy], [q.r, q.cy]]
          : [[p.cx, p.b], [between(p.cx, q.x + 14, q.r - 14), q.y]];
      const backward = step?.pass === 'back' && step.id === id && step.from === node.id;
      const on = backward || (step?.pass === 'forward' && step.id === node.id);
      const [tail, tip] = backward ? [to, from] : [from, to];
      const long = Math.hypot(tip[0] - tail[0], tip[1] - tail[1]), u = [(tip[0] - tail[0]) / long, (tip[1] - tail[1]) / long], size = on ? 9 : 6;
      const at = (along, side) => `${tip[0] - along * u[0] - side * u[1]},${tip[1] - along * u[1] + side * u[0]}`;
      const path = document.createElementNS(SVG, 'path');
      path.setAttribute('d', `M${tail}L${at(size, 0)}M${at(size + 1, size * 0.6)}L${at(1, 0)}L${at(size + 1, -size * 0.6)}Z`);
      if (on) path.setAttribute('class', 'on');
      wires.append(path);
    });
  }
  const seen = new ResizeObserver(wire);
  seen.observe(board);

  function paint(speak = false) {
    const { graph, inputs, at, pick } = s, { out } = graph;
    const values = model.forward(graph, inputs), grads = model.backward(graph, values), known = reached(graph, at);
    const said = tellStep(graph, inputs, at), step = steps(graph)[at - 1];
    title.textContent = said.title;
    line.textContent = said.line;
    clear(sum).append(...(said.parts
      ? said.parts.flatMap(({ text, why }, i) => [i ? h('em', { text: i === 1 ? '×' : '=' }) : '', h('span', null, h('b', { class: 'num', text }), h('small', { text: why }))])
      : [h('p', { text: said.sum || 'हर डिब्बे में ऊपर नाम है, नीचे value।' })]));
    if (speak) heard.say(`${said.title}। ${said.parts ? said.parts.map((p) => `${p.why}: ${p.text}`).join('। ') : said.sum}। ${said.line}`);

    for (const [id, b] of Object.entries(boxes)) {
      const v = known.values.has(id) ? valueText(graph, id, values[id]) : '?', g = known.grads.has(id) ? num(grads[id]) : '';
      b.value.textContent = v;
      b.grad.textContent = g;
      b.el.dataset.on = String(!!step && (step.id === id || step.from === id));
      if (b.free) {
        b.el.setAttribute('aria-pressed', String(id === pick));
        b.el.setAttribute('aria-label', `${id}: value ${v}${g ? `, gradient ${g}` : ''}`);
      }
    }
    board.setAttribute('aria-label', `Graph के डिब्बे: ${graph.nodes.map((n) => name(graph, n.id)).join(', ')}। Inputs पर दबाकर उन्हें चुनिए। सारे numbers नीचे की table में भी हैं।`);

    end.textContent = ended() ? 'पहले कदम से फिर' : 'आख़िर तक';
    next.setAttribute('aria-disabled', String(ended()));
    back.hidden = isStart(graph, inputs, at);
    const [lo, hi] = graph.range(pick);
    Object.assign(value.input, { min: lo, max: hi });
    value.set(inputs[pick]);
    value.el.querySelector('output').textContent = num(inputs[pick]); // the number itself, not the nearest half
    value.el.firstChild.firstChild.textContent = `${pick} का value:`;
    chosen.el.firstChild.textContent = pick;
    chosen.set(num(inputs[pick]));
    slope.el.firstChild.textContent = `${pick} का gradient`;
    slope.set(known.grads.has(pick) ? num(grads[pick]) : '–');
    last.el.firstChild.textContent = out;
    last.set(known.values.has(out) ? valueText(graph, out, values[out]) : '–');
    push.textContent = `${pick} को ${STEP} बढ़ाकर देखिए`;
    push.setAttribute('aria-disabled', String(!forwardDone()));
    const p = probe();
    checked.hidden = !s.pushed;
    checked.textContent = p.sum;
    about.textContent = !forwardDone() ? `${out} निकल आए, तब यहाँ देख सकेंगे कि ${pick} को ज़रा हिलाने पर ${out} सच में कितना हिलता है।`
      : s.pushed ? p.line : `इससे पता चलेगा कि ${out} सच में कितना बदलता है, और gradient ने कितना कहा था।`;
    flat.hidden = s.key !== 'neuron';
    flat.textContent = flat.hidden ? '' : known.grads.has('n') ? `${TANH} ${tellSlope(values)}` : TANH;

    clear(rows).append(...steps(graph).filter((v) => v.pass === 'back').map(({ id, from }, i) => {
      const on = known.grads.has(id), parts = on ? tellStep(graph, inputs, graph.nodes.length + 2 + i).parts : null;
      return h('tr', { class: step?.id === id && step.pass === 'back' ? 'on' : null }, h('th', { scope: 'row', text: `${from} → ${id}` }), [0, 1, 2].map((k) => h('td', { text: parts ? parts[k].text : '–' })));
    }));
    wire();
  }

  root.append(title, heard.el,
    ctx.caption('यह computational graph है: हर डिब्बा एक number है, और तीर बताते हैं कि कौन-सा number किससे बनता है। Forward pass values को आगे निकालता है। Backward pass आख़िर से लौटकर हर डिब्बे का gradient निकालता है: यह number थोड़ा बढ़े, तो आख़िरी number कितना बदलेगा। Training में वह आख़िरी number loss होता है, यानी model की ग़लती का नाप।'),
    which.el,
    h('div', { class: 'lab-bp' }, h('div', null,
      h('div', { class: 'lab-side', 'data-part': 'steps' }, ctx.controls(next, end), sum, line),
      h('div', { class: 'lab-graphbox' }, board,
        h('ul', { class: 'lab-legend' }, [['value', 'Value'], ['grad', 'Gradient'], ['walked', 'यह कदम']].map(([kind, text]) => h('li', null, h('i', { 'data-kind': kind }), text)))),
      h('div', { class: 'lab-side', 'data-part': 'try' },
        h('div', { class: 'lab-watch' }, ctx.readouts(chosen.el, slope.el, last.el)),
        h('div', { class: 'lab-stack' }, value.el),
        flat,
        ctx.controls(push, back),
        checked,
        about))),
    ctx.caption('मोटे किनारे वाला input चुना हुआ है। किसी और input को छूकर चुनिए, फिर slider से उसका value बदलिए।'),
    h('h3', { class: 'lab-part', text: 'Backward pass का पूरा हिसाब' }),
    h('table', { class: 'lab-back' }, h('thead', null, h('tr', null, ['तीर', 'Upstream', '× Local', '= Gradient'].map((t) => h('th', { scope: 'col', text: t })))), rows),
    ctx.caption('Upstream gradient वह है जो आख़िरी number की तरफ़ से यहाँ तक पहुँचा। Local gradient सिर्फ़ इस एक operation का है: गुणा में साथी number का value, जोड़ में 1। दोनों को गुणा करके आगे भेजना ही chain rule है। Network कितना भी बड़ा हो, हर जगह यही एक कदम दोहराया जाता है।'),
    ctx.caption('Numbers 3 दशमलव तक गोल करके लिखे हैं, इसलिए दूसरे graph में गुणा का आख़िरी अंक ज़रा अलग दिख सकता है। ≈0 यानी 0 के बहुत पास, पर ठीक 0 नहीं।'),
    ctx.tryThis([
      '“आख़िर तक” दबाइए, a चुनिए और “a को 0.01 बढ़ाकर देखिए” दबाइए। L सच में कितना बदला, और gradient ने कितना कहा था? फिर यही b, c और f के साथ कीजिए। इस जाँच को gradient checking कहते हैं।',
      '“एक neuron” चुनिए और “आख़िर तक” दबाइए। w1 का gradient लिख लीजिए। अब b चुनकर उसका value 10 कीजिए। x1 वही है, फिर w1 का gradient कहाँ गया?',
      'पहले अंदाज़ा लगाकर लिखिए: पहले graph में f को 0 कर दें, तो a, b, c और f में से किसका gradient 0 होगा, और किसका नहीं? अब f = 0 करके “आख़िर तक” जाइए और मिलाइए।',
    ]));
  build();
  paint();
  return () => seen.disconnect();
}
