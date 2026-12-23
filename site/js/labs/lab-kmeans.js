// lab-kmeans: fifty customers of a small shop are put into k groups, one half step at a time: every customer goes to the
// nearest centre, then every centre goes to the middle of its customers. A bad start really ends worse.

/** [visits a month, average bill in ₹100]. Made up for learning, four loose groups. */
export const CUSTOMERS = [
  [7, 6], [4, 3.5], [6, 2.5], [4, 4.5], [6, 4], [5, 3.5], [5, 4.5], [2, 5], [2, 6.5], [5, 4], [6, 5], [2, 3.5], [8, 6], [7, 4.5], [4, 1], [3, 3.5],
  [19, 7.5], [17, 4.5], [13, 6.5], [18, 5.5], [17, 6], [13, 6], [18, 3], [16, 6], [19, 5], [16, 4.5], [19, 6], [15, 4.5], [15, 7.5], [15, 4],
  [4, 16], [6, 16], [4, 14.5], [2, 13], [3, 15.5], [4, 13], [3, 13], [4, 12], [5, 15], [4, 13.5],
  [12, 18], [14, 17], [12, 14.5], [15, 19], [17, 13], [12, 16.5], [16, 12], [14, 14.5], [13, 17], [15, 13.5],
];
/** For every k: a start that ends at the smallest inertia that many random starts found, and one that gets stuck far above it. */
export const GOOD = {
  2: [[19, 4], [2, 18]],
  3: [[2, 17], [18, 13], [3, 2]],
  4: [[19, 11], [13, 2], [10, 18], [2, 7]],
  5: [[15, 18], [4, 4], [5, 18], [15, 3], [10, 12]],
  6: [[10, 18], [12, 3], [15, 9], [18, 15], [3, 16], [6, 8]],
};
export const BAD = {
  2: [[5, 3], [6, 10]],
  3: [[2, 13], [19, 11], [12, 10]],
  4: [[15, 4], [12, 13], [12, 16], [18, 17]],
  5: [[2, 8], [8, 5], [4, 3], [18, 10], [5, 7]],
  6: [[11, 5], [4, 4], [16, 3], [16, 6], [17, 9], [16, 13]],
};
const TOP = 20;            // both axes: 0 to 20 visits, ₹0 to ₹2,000
const KS = [2, 3, 4, 5, 6];
const MOVE_MS = 450;       // a centre on its way
const PAUSE_MS = 550;      // between two half steps when all of them run

const far2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;

export const model = {
  /** The nearest centroid of every point; a tie goes to the lower index. */
  assign: (points, centroids) => points.map((p) => centroids.reduce((best, c, i) => (far2(p, c) < far2(p, centroids[best]) ? i : best), 0)),
  /** The mean of the points of every cluster; an empty cluster keeps its centroid. */
  update: (points, labels, centroids) => centroids.map((c, k) => {
    const own = points.filter((_, i) => labels[i] === k);
    return own.length ? [0, 1].map((a) => own.reduce((sum, p) => sum + p[a], 0) / own.length) : c;
  }),
  /** The squared distance of every point to its centroid, added up. */
  inertia: (points, labels, centroids) => points.reduce((sum, p, i) => sum + far2(p, centroids[labels[i]]), 0),

  /** A run before its first step. `phase` is start, then assigned and updated in turn, then done. */
  begin: (centroids) => ({ phase: 'start', centroids, labels: null, inertia: null, before: null, changed: 0, rounds: 0 }),
  /** The run after one more half step. `before` is the inertia ahead of it. It is done when no point changes its cluster. */
  half(points, s) {
    if (s.phase === 'assigned') {
      const centroids = model.update(points, s.labels, s.centroids);
      return { ...s, phase: 'updated', centroids, before: s.inertia, inertia: model.inertia(points, s.labels, centroids), rounds: s.rounds + 1 };
    }
    const labels = model.assign(points, s.centroids);
    const changed = labels.filter((l, i) => !s.labels || l !== s.labels[i]).length;
    return { ...s, phase: changed ? 'assigned' : 'done', labels, changed, before: s.inertia, inertia: model.inertia(points, labels, s.centroids) };
  },
  finish(points, start) {
    let s = model.begin(start);
    while (s.phase !== 'done') s = model.half(points, s);
    return s;
  },
};

const whole = (v) => Math.round(v).toLocaleString('en-IN');
const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} और ${items.at(-1)}`);
const NEAR = 1.05; // up to this much above the best inertia known for its k, a run is not called stuck

/** What a run says about itself; `best` is the smallest inertia known for this k. */
export function tell(s, best) {
  const k = s.centroids.length, first = s.phase === 'assigned' && s.before === null;
  if (s.phase === 'start') return { title: `${CUSTOMERS.length} ग्राहक, ${k} केंद्र, अभी कोई group नहीं`, line: 'Number वाले गोले केंद्र हैं। पहला कदम: हर ग्राहक को उस केंद्र के group में डालिए जो उसके सबसे पास है।' };
  const empty = s.centroids.flatMap((_, i) => (s.labels.includes(i) ? [] : [i + 1]));
  const alone = !empty.length ? '' : ` केंद्र ${list(empty)} को एक भी ग्राहक नहीं मिला, इसलिए ${empty.length > 1 ? 'वे अपनी जगह रहते हैं' : 'वह अपनी जगह रहता है'}।`;
  const now = whole(s.inertia), was = whole(s.before ?? 0);
  if (s.phase === 'assigned') {
    return first
      ? { title: 'हर ग्राहक को एक group मिला', line: `पतली रेखा ग्राहक को उसके केंद्र से जोड़ती है। दूसरा कदम: हर केंद्र को अपने ग्राहकों के बीच में लाइए।${alone}` }
      : { title: `${s.changed} ${s.changed > 1 ? 'ग्राहकों' : 'ग्राहक'} ने group बदला`, line: `केंद्र हिले थे, इसलिए अब ${s.changed > 1 ? 'इनके' : 'इसके'} लिए कोई दूसरा केंद्र ज़्यादा पास है। अब केंद्रों को फिर बीच में लाइए।${alone}` };
  }
  if (s.phase === 'updated') {
    return { title: 'केंद्र अपने-अपने group के बीच में हैं', line: `${now === was ? `Inertia ${now} ही रहा, क्योंकि केंद्र लगभग वहीं थे।` : `Inertia ${was} से घटकर ${now} हुआ।`} अब फिर देखिए: क्या किसी ग्राहक के लिए कोई दूसरा केंद्र ज़्यादा पास है?${alone}` };
  }
  const end = 'किसी ग्राहक का group नहीं बदला, इसलिए K-means यहीं रुकता है।';
  if (s.inertia > NEAR * best) {
    return { title: 'K-means रुक गया, पर अच्छे बँटवारे पर नहीं', line: `${end} Inertia ${now} है, जबकि इसी k पर दूसरी शुरुआत से ${whole(best)} तक पहुँचा जा सकता है। हर कदम सिर्फ़ आस-पास का सुधार देखता है, इसलिए नतीजा शुरुआत पर टिका है। असली काम में K-means को कई शुरुआतों से चलाते हैं और सबसे छोटे inertia वाला नतीजा रखते हैं।${alone}` };
  }
  return { title: `बँटवारा पूरा: ${k} groups`, line: `${end} Inertia ${now} है। ${Math.round(s.inertia) <= Math.round(best) ? 'इस k पर हमें इससे छोटा inertia नहीं मिला।' : `इस k पर सबसे छोटा जो हमें मिला, वह ${whole(best)} है, यानी यह उसके पास है।`}${alone}` };
}

/** What the inertias of the ks tried so far say. `tried` holds the smallest one that the learner reached for each k. */
export function tellElbow(tried, best) {
  const ks = KS.filter((k) => k in tried);
  if (!ks.length) return 'अभी कोई k आख़िर तक नहीं चला। हर k का आख़िरी inertia इस graph में जुड़ता जाएगा।';
  const stuck = ks.filter((k) => tried[k] > NEAR * best[k]);
  if (stuck.length) return `k = ${stuck.join(', ')} पर यहाँ का number ख़राब शुरुआत से आया है। “अच्छी” शुरुआत से फिर चलाइए, तब अलग-अलग k की तुलना ठीक होगी।`;
  if (ks.length < KS.length) return `अब तक k = ${ks.join(', ')} चला है। बाकी k भी “अच्छी” शुरुआत से चलाइए, तब पूरी तस्वीर दिखेगी।`;
  const bend = (k) => (tried[k - 1] - tried[k]) / (tried[k] - tried[k + 1]);
  const elbow = KS.slice(1, -1).reduce((a, k) => (bend(k) > bend(a) ? k : a));
  return `k बढ़ाने पर inertia हर बार घटा, इसलिए सबसे छोटा inertia देखकर k नहीं चुनते। k = ${elbow} के बाद वह बहुत कम घटता है। Graph के इस मोड़ को elbow (कोहनी) कहते हैं, और अक्सर वहीं का k चुना जाता है। अगर k ग्राहकों की गिनती जितना कर दें, तो inertia 0 हो जाएगा, पर तब हर ग्राहक अपना अलग group होगा, और उससे कोई काम नहीं निकलेगा।`;
}

// Six marks that differ in shape, not only in colour.
const SHAPES = [
  ['neel', 'M-5.5,0a5.5,5.5 0 1,0 11,0a5.5,5.5 0 1,0 -11,0Z'],
  ['genda', 'M0,-7L6.5,5H-6.5Z'],
  ['mor', 'M-5,-5H5V5H-5Z'],
  ['kumkum', 'M-2.3,-6.5H2.3V-2.3H6.5V2.3H2.3V6.5H-2.3V2.3H-6.5V-2.3H-2.3Z'],
  ['surface', 'M0,-7L6,0L0,7L-6,0Z'],
  ['ink', 'M0,-7.5L1.9,-2.5L7.1,-2.3L3,1L4.4,6.1L0,3.2L-4.4,6.1L-3,1L-7.1,-2.3L-1.9,-2.5Z'],
];

export function mount(root, ctx) {
  const { h, clear } = ctx;
  const best = Object.fromEntries(KS.map((k) => [k, model.finish(CUSTOMERS, GOOD[k]).inertia]));
  const ends = [];                  // [k, inertia] of every finished run
  let from = GOOD[3];               // where this run began
  let run = model.begin(from);
  let trail = [from];               // the centres after every update
  let shown = from, going = null;   // the centres as drawn; { from, at } while they move
  let auto = false, wait = 0;

  const title = h('h3');
  const line = ctx.caption('');
  const heard = ctx.live();
  const k = ctx.slider({ id: 'lkm-k', label: 'k, यानी कितने groups:', min: 2, max: 6, value: 3, oninput: (n) => (start.value === 'bad' ? begin(BAD[n], 'bad') : begin(GOOD[n], 'good')) });
  const start = ctx.choice({ id: 'lkm-start', label: 'केंद्रों की शुरुआत', options: [['good', 'अच्छी'], ['bad', 'ख़राब']], value: 'good', onchange: (v) => begin((v === 'bad' ? BAD : GOOD)[k.value], v) });
  const step = ctx.button('', () => { if (!auto && run.phase !== 'done') { settle(); half(); paint(true); } }, { primary: true, id: 'lkm-step' });
  const rest = ctx.button('', () => {
    if (auto) { auto = false; paint(true); return; }
    if (run.phase === 'done') { begin(from); return; }
    settle();
    if (ctx.reduced) while (run.phase !== 'done') half();
    else { auto = true; wait = 0; loop.start(); }
    paint(true);
  }, { id: 'lkm-run' });
  const inertia = ctx.readout('Inertia');
  const rounds = ctx.readout('पूरे चक्कर');
  const sizes = ctx.readout('हर group में ग्राहक');
  const rows = h('tbody');
  const about = ctx.caption('');

  const map = ctx.canvas({ aspect: 1, minH: 230, maxH: 460, draw: drawMap });
  const chart = ctx.canvas({ aspect: 0.5, minH: 170, maxH: 220, draw: drawElbow });
  chart.canvas.style.touchAction = 'auto'; // nothing to drag: a finger scrolls the page
  const handles = SHAPES.map((_, i) => ctx.handle(map, {
    id: `lkm-centre-${i + 1}`, label: `केंद्र ${i + 1}`, min: 0, max: TOP,
    onmove(px, py) { const { box, unit } = plot(...map.size()); put(i, [(px - box.x0) / unit, (box.y0 - py) / unit]); },
    onkey: (dx, dy) => put(i, [run.centroids[i][0] + dx, run.centroids[i][1] + dy]),
  }));

  // ---- the run ----
  function begin(centres, kind) {
    auto = false;
    going = null;
    from = shown = centres;
    run = model.begin(centres);
    trail = [centres];
    if (kind) start.set(kind);
    paint(true);
  }
  /** A centre moved by hand is a new start, with the other centres where they stand now. */
  function put(i, to) {
    const at = to.map((v) => Math.max(0, Math.min(TOP, Math.round(v * 2) / 2)));
    if (String(at) === String(run.centroids[i])) return;
    begin(run.centroids.map((c, j) => (j === i ? at : c)), 'own');
  }
  function half() {
    const old = run.centroids;
    run = model.half(CUSTOMERS, run);
    if (run.phase === 'updated') {
      trail.push(run.centroids);
      if (ctx.reduced) shown = run.centroids;
      else { going = { from: old, at: 0 }; loop.start(); }
    }
    if (run.phase === 'done') { auto = false; ends.push([k.value, run.inertia]); }
  }
  /** Puts the centres where they were going. */
  function settle() { going = null; shown = run.centroids; }

  const loop = ctx.loop((dt) => {
    if (going) {
      going.at = Math.min(1, going.at + dt / MOVE_MS);
      const t = 1 - (1 - going.at) ** 3;
      shown = run.centroids.map((c, i) => c.map((v, a) => going.from[i][a] + t * (v - going.from[i][a])));
      if (going.at === 1) { settle(); wait = PAUSE_MS; }
      map.redraw();
    } else if (auto) {
      wait -= dt;
      if (wait > 0) return;
      half();
      wait = PAUSE_MS;
      paint(!auto);
    }
    if (!going && !auto) loop.stop();
  });

  // ---- the picture ----
  function plot(w, hh) {
    const size = Math.min(w, hh) - 66, x0 = 50 + (w - size - 66) / 2;
    return { box: { x0, x1: x0 + size, y0: 24 + size, y1: 24 }, unit: size / TOP };
  }
  function mark(g, c, group, x, y, scale = 1) {
    const [colour, path] = SHAPES[group];
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    const shape = new Path2D(path);
    g.fillStyle = c[colour];
    g.strokeStyle = c.ink;
    g.lineWidth = colour === 'surface' ? 2 : 1;
    g.lineJoin = 'round';
    g.fill(shape);
    g.stroke(shape);
    g.restore();
  }
  function drawMap(g, w, hh) {
    const c = ctx.colors();
    const { box, unit } = plot(w, hh);
    const X = (v) => box.x0 + v * unit, Y = (v) => box.y0 - v * unit;
    g.font = `500 13px ${c.body}`;
    g.fillStyle = c.ink2; g.strokeStyle = c.line; g.lineWidth = 1;
    for (const v of [0, 5, 10, 15, 20]) {
      const x = Math.round(X(v)) + 0.5, y = Math.round(Y(v)) + 0.5;
      g.beginPath(); g.moveTo(x, box.y0); g.lineTo(x, box.y1); g.moveTo(box.x0, y); g.lineTo(box.x1, y); g.stroke();
      g.textAlign = 'center';
      g.fillText(String(v), X(v), box.y0 + 17);
      g.textAlign = 'right';
      g.fillText(`₹${whole(v * 100)}`, box.x0 - 6, Y(v) + 4);
    }
    g.textAlign = 'right';
    g.fillText('महीने में कितनी बार आए →', box.x1 + 8, hh - 6);
    g.textAlign = 'left';
    g.fillText('↑ औसत bill', 0, 13);

    const size = Math.max(0.8, Math.min(1, unit / 14));
    if (run.labels) {
      g.strokeStyle = c.ink2; g.globalAlpha = 0.45;
      CUSTOMERS.forEach(([x, y], i) => { const [cx, cy] = shown[run.labels[i]]; g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(cx), Y(cy)); g.stroke(); });
      g.globalAlpha = 1;
    }
    // The way of every centre from where it began.
    g.strokeStyle = c.ink; g.lineWidth = 2; g.setLineDash([2, 4]);
    from.forEach((_, i) => {
      const way = going ? [...trail.slice(0, -1), shown] : trail;
      g.beginPath();
      for (const centres of way) g.lineTo(X(centres[i][0]), Y(centres[i][1]));
      g.stroke();
    });
    g.setLineDash([]);
    CUSTOMERS.forEach(([x, y], i) => {
      if (run.labels) { mark(g, c, run.labels[i], X(x), Y(y), size); return; }
      g.beginPath(); g.arc(X(x), Y(y), 4.5 * size, 0, 7);
      g.fillStyle = c.surface; g.fill(); g.strokeStyle = c.ink2; g.lineWidth = 1.5; g.stroke();
    });
    g.textAlign = 'center';
    shown.forEach(([x, y], i) => {
      g.beginPath(); g.arc(X(x), Y(y), 12, 0, 7);
      g.fillStyle = c.ink; g.fill();
      g.strokeStyle = c.surface; g.lineWidth = 2; g.stroke();
      g.fillStyle = c.surface; g.font = `750 15px ${c.body}`;
      g.fillText(String(i + 1), X(x), Y(y) + 5.5);
    });
    handles.forEach((one, i) => { if (i < shown.length) one.place(X(shown[i][0]), Y(shown[i][1])); });
  }

  /** The smallest inertia reached for each k. */
  const lowest = () => { const out = {}; for (const [n, v] of ends) out[n] = Math.min(v, out[n] ?? Infinity); return out; };
  function drawElbow(g, w, hh) {
    const c = ctx.colors(), low = lowest(), top = 2200;
    const x0 = 44, x1 = w - 12, y0 = hh - 28, y1 = 26;
    const X = (n) => x0 + ((n - 1.5) / 5) * (x1 - x0), Y = (v) => y0 - (Math.min(v, top) / top) * (y0 - y1);
    g.font = `500 13px ${c.body}`;
    g.fillStyle = c['neel-soft']; // the k on the slider
    g.fillRect(X(k.value) - 15, y1, 30, y0 - y1);
    g.fillStyle = c.ink2; g.strokeStyle = c.line; g.lineWidth = 1;
    for (const v of [0, 1000, 2000]) {
      const y = Math.round(Y(v)) + 0.5;
      g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
      g.textAlign = 'right';
      g.fillText(whole(v), x0 - 7, y + 4);
    }
    g.textAlign = 'center';
    for (const n of KS) g.fillText(`k = ${n}`, X(n), hh - 8);
    g.textAlign = 'left';
    g.fillText('आख़िरी inertia', 0, 13);
    const done = KS.filter((n) => n in low);
    g.beginPath();
    for (const n of done) g.lineTo(X(n), Y(low[n]));
    g.strokeStyle = c.neel; g.lineWidth = 2; g.lineJoin = 'round'; g.stroke();
    g.textAlign = 'center';
    for (const [n, v] of ends) if (v > low[n] + 1e-6) { g.beginPath(); g.arc(X(n), Y(v), 4.5, 0, 7); g.fillStyle = c.surface; g.fill(); g.strokeStyle = c.ink2; g.lineWidth = 1.5; g.stroke(); }
    for (const n of done) {
      g.beginPath(); g.arc(X(n), Y(low[n]), 5, 0, 7);
      g.fillStyle = c.neel; g.fill(); g.strokeStyle = c.surface; g.lineWidth = 1.5; g.stroke();
      g.font = `700 13px ${c.body}`; g.lineWidth = 4; g.strokeText(whole(low[n]), X(n), Y(low[n]) - 10);
      g.fillStyle = c.ink; g.fillText(whole(low[n]), X(n), Y(low[n]) - 10);
    }
  }

  /** The mark of a group for the table. */
  function sign(i) {
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
    for (const [name, v] of [['viewBox', '-8.5 -8.5 17 17'], ['width', 19], ['height', 19], ['aria-hidden', 'true']]) svg.setAttribute(name, v);
    p.setAttribute('d', SHAPES[i][1]);
    p.setAttribute('style', `fill: var(--${SHAPES[i][0]}); stroke: var(--ink); stroke-width: ${SHAPES[i][0] === 'surface' ? 2 : 1}`);
    svg.append(p);
    return svg;
  }

  function paint(speak = false) {
    const n = run.centroids.length, said = tell(run, best[n]), done = run.phase === 'done';
    title.textContent = said.title;
    line.textContent = said.line;
    if (speak) heard.say(`${said.title}। ${said.line}`);
    step.textContent = run.phase === 'assigned' ? '2. केंद्रों को बीच में लाइए' : '1. हर ग्राहक को पास का केंद्र दीजिए';
    step.setAttribute('aria-disabled', String(auto || done));
    rest.textContent = auto ? 'रोकिए' : done ? 'शुरू से दोबारा' : 'आख़िर तक चलाइए';
    inertia.set(run.labels ? whole(run.inertia) : '–');
    rounds.set(String(run.rounds));
    const counts = run.centroids.map((_, i) => (run.labels ? run.labels.filter((l) => l === i).length : '–'));
    sizes.set(counts.join(' · '));
    const visits = ([x]) => String(Number(x.toFixed(1))), bill = ([, y]) => `₹${whole(Math.round(y * 10) * 10)}`;
    clear(rows).append(...run.centroids.map((c, i) => h('tr', null, h('th', { scope: 'row' }, h('span', null, sign(i), h('i', { text: String(i + 1) }))), h('td', { text: String(counts[i]) }), h('td', { text: visits(c) }), h('td', { text: bill(c) }))));
    handles.forEach((one, i) => {
      one.el.hidden = i >= n;
      if (i < n) one.say(`महीने में ${visits(run.centroids[i])} बार, औसत bill ${bill(run.centroids[i])}`, run.centroids[i][0]);
    });
    const low = lowest();
    about.textContent = tellElbow(low, best);
    map.canvas.setAttribute('aria-label', `${CUSTOMERS.length} ग्राहक और ${n} केंद्र, महीने में visit और औसत bill के हिसाब से। ${said.title}। केंद्रों की जगह नीचे की table में है।`);
    chart.canvas.setAttribute('aria-label', `हर k का सबसे छोटा आख़िरी inertia। ${KS.filter((v) => v in low).map((v) => `k ${v}: ${whole(low[v])}`).join(', ') || 'अभी कोई नहीं'}।`);
    map.redraw();
    chart.redraw();
  }

  root.append(title, heard.el,
    ctx.caption('एक छोटी दुकान के 50 ग्राहक (आँकड़े सीखने के लिए बनाए हुए)। हर निशान एक ग्राहक है: वह महीने में कितनी बार आता है, और उसका औसत bill कितना है। किसी ने नहीं बताया कि कौन किस तरह का ग्राहक है। K-means सिर्फ़ यह देखता है कि कौन किसके पास है, और ग्राहकों को k groups में बाँटता है। ऐसे group को cluster कहते हैं और इस काम को clustering। हर group के बीच का point उसका केंद्र है, जिसे centroid कहते हैं।'),
    ctx.controls(k.el, start.el),
    h('div', { class: 'lab-two' },
      h('div', { class: 'lab-chart lab-plane' }, map.el),
      h('div', { class: 'lab-side' },
        ctx.controls(step, rest),
        line,
        ctx.readouts(inertia.el, rounds.el, sizes.el),
        ctx.caption('Inertia यानी हर ग्राहक से उसके केंद्र की दूरी का वर्ग, सबका जोड़। छोटा हो, तो ग्राहक अपने केंद्र के पास हैं।'),
        ctx.caption('शुरुआत खुद भी चुन सकते हैं: किसी केंद्र को पकड़कर खिसकाइए, या उसे Tab से चुनकर arrow keys दबाइए। बिंदुओं वाली रेखा दिखाती है कि केंद्र कहाँ से चलकर यहाँ आया।'))),
    h('h3', { class: 'lab-part', text: 'किस k पर inertia कितना रहा' }),
    chart.el,
    about,
    ctx.caption('भरा हुआ गोला उस k का सबसे छोटा inertia है जो आपने अब तक पाया। खाली गोला उसी k पर किसी दूसरी शुरुआत का बड़ा inertia है।'),
    ctx.caption('k चुनते समय सिर्फ़ यह graph काफ़ी नहीं है। यह भी पूछिए: क्या दुकान हर group के लिए सच में कुछ अलग कर सकती है?'),
    h('h3', { class: 'lab-part', text: 'Group का नाम आप देते हैं' }),
    h('div', { class: 'lab-wide' }, h('table', { class: 'lab-groups' }, h('thead', null, h('tr', null, ['Group', 'ग्राहक', 'केंद्र: visit', 'केंद्र: bill'].map((t) => h('th', { scope: 'col', text: t })))), rows)),
    ctx.caption('K-means सिर्फ़ number देता है: group 1, group 2। “कम आते हैं, पर बड़ा bill बनाते हैं” जैसा नाम आप table देखकर देते हैं। Client को यह ज़रूर बताइए, क्योंकि अक्सर माना जाता है कि नाम algorithm ने निकाले।'),
    ctx.caption('एक सावधानी: यहाँ दूरी में 1 visit और ₹100 बराबर गिने जाते हैं। Bill को ₹ में लिखते, तो 1 visit ₹1 के बराबर हो जाती और groups लगभग सिर्फ़ bill से बनते। इसलिए असली data में पहले सारे columns को एक जैसे पैमाने पर लाते हैं। इसे feature scaling कहते हैं।'),
    ctx.tryThis([
      'k = 3 पर पहला button बार-बार दबाइए, जब तक K-means रुक न जाए। किस कदम पर ग्राहक group बदलते हैं, और किस पर केंद्र हिलते हैं?',
      'k = 4 पर “अच्छी” शुरुआत से आख़िर तक चलाइए और inertia लिख लीजिए। फिर “ख़राब” शुरुआत से। दूसरी बार कौन-से ग्राहक एक ही group में फँस गए, जो पहली बार अलग थे?',
      'पहले अंदाज़ा लगाकर लिखिए: k को 2 से 6 तक ले जाएँ और हर बार “अच्छी” शुरुआत से आख़िर तक चलाएँ, तो सबसे छोटा inertia किस k पर आएगा? और क्या आप वही k चुनेंगे? अब चलाकर graph देखिए।',
    ]));
  paint();
}
