// lab-vectors: two arrows from the same point, what a customer likes and what a dish tastes like. The dot product, the
// cosine and the angle follow while either arrow is turned or stretched.
import { legend } from './draw.js';

export const EDGE = 8; // both numbers of an arrow run from -8 to 8, in whole numbers, so that every sum can be done by hand
export const START = { a: [4, 1], b: [2, 4] };
/** The first experiment. All these arrows are 5 long, so that only the direction changes from dish to dish. */
export const TURN = { customer: [4, 3], dishes: [[5, 0], [4, 3], [0, 5], [-3, 4], [-4, -3]] };

/** Vectors of any length. */
export const model = {
  dot: (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0),
  norm: (a) => Math.sqrt(model.dot(a, a)),
  /** From -1 to 1. A zero vector has no direction; its cosine is taken as 0, as scikit-learn does. */
  cosine(a, b) {
    const size = model.norm(a) * model.norm(b);
    return size ? Math.max(-1, Math.min(1, model.dot(a, b) / size)) : 0; // rounding can leave it a hair beyond 1
  },
  /** From 0 to 180, or null when one of them is a zero vector: then there is no angle. */
  angleDeg: (a, b) => (model.norm(a) && model.norm(b) ? (Math.acos(model.cosine(a, b)) * 180) / Math.PI : null),
};

const minus = (v) => String(v).replace('-', '−');
/** Two decimals, or more where two would write 1 or 0 for something that is only near it. */
export function cosText(c) {
  if (Math.abs(c) < 1e-12) return '0';
  if (Math.abs(c) > 1 - 1e-12) return c > 0 ? '1' : '−1';
  for (const d of [2, 3, 4]) {
    const text = c.toFixed(d);
    if (Math.abs(text) > 0 && Math.abs(text) < 1) return minus(text);
  }
  return c > 0 ? '0.9999' : '−0.9999';
}
const angleText = (a, b) => { const deg = model.angleDeg(a, b); return deg === null ? '–' : `${Number(deg.toFixed(1))}°`; };

const SLIGHT = 0.2; // a cosine nearer to 0 than this: hardly any relation

/** How the two arrows stand to each other, in words. a is the customer, b the dish. */
export function tell(a, b) {
  const d = model.dot(a, b), cross = a[0] * b[1] - a[1] * b[0], cos = model.cosine(a, b);
  if (!model.norm(a) || !model.norm(b)) return { kind: 'zero', title: model.norm(a) || model.norm(b) ? 'एक तीर की लंबाई 0 है' : 'दोनों तीरों की लंबाई 0 है', line: 'बिना लंबाई के तीर की कोई दिशा नहीं होती, इसलिए कोण बनता ही नहीं, और cosine के लिए 0 से भाग देना पड़ता। यह lab ऐसे में cosine को 0 मानता है।' };
  if (d === 0) {
    const [x, y] = [a[0] * b[0] || 0, a[1] * b[1] || 0];
    return { kind: 'right', title: 'दोनों तीर समकोण पर हैं: dot product 0', line: `${x ? `मीठे का गुणा ${minus(x)} है और तीखे का ${minus(y)}, इसलिए जोड़ 0 बनता है।` : 'मीठा और तीखा, दोनों का गुणा 0 है, इसलिए जोड़ भी 0 है।'} यानी इन दो numbers के हिसाब से dish न ग्राहक की पसंद की तरफ़ है, न उससे उल्टी।` };
  }
  if (cross === 0) {
    return d > 0
      ? { kind: 'same', title: 'दोनों तीर एक ही दिशा में हैं', line: 'Cosine 1 है, इससे बड़ा वह हो नहीं सकता। इतनी लंबाई के तीरों का dot product भी इससे बड़ा नहीं हो सकता। वह तभी बढ़ेगा, जब कोई तीर और लंबा हो।' }
      : { kind: 'opposite', title: 'दोनों तीर उल्टी दिशाओं में हैं', line: 'Cosine −1 है, इससे छोटा वह हो नहीं सकता। Dish का स्वाद ग्राहक की पसंद का ठीक उल्टा है।' };
  }
  const deg = angleText(a, b);
  return d > 0
    ? { kind: 'near', title: `तीरों के बीच ${deg} का कोण है`, line: `कोण 90° से कम है, इसलिए dot product 0 से बड़ा है। Dish का स्वाद ग्राहक की पसंद की तरफ़ है${cos >= 0.9 ? ', और उसके काफ़ी पास' : cos < SLIGHT ? ', पर बहुत थोड़ा: तीर लगभग समकोण पर हैं' : ', पर ठीक उसी दिशा में नहीं'}।` }
    : { kind: 'far', title: `तीरों के बीच ${deg} का कोण है`, line: `कोण 90° से ज़्यादा है, इसलिए dot product 0 से छोटा है। Dish का स्वाद ग्राहक की पसंद से उल्टी तरफ़ जाता है${cos > -SLIGHT ? ', पर बहुत थोड़ा: तीर लगभग समकोण पर हैं' : ''}।` };
}

/** What came of making arrow `which` ('a' or 'b') `times` as long; a and b are the arrows before that. */
export function tellScale(a, b, which, times) {
  const old = which === 'a' ? a : b, other = which === 'a' ? b : a;
  const whose = which === 'a' ? 'ग्राहक' : 'Dish', done = times === 2 ? 'दोगुना' : 'आधा';
  if (!model.norm(old)) return `${whose} के तीर की लंबाई 0 है, और 0 का ${done} भी 0 है।`;
  const d = model.dot(a, b);
  const said = [`${whose} का तीर ${done} हुआ।`, d ? `Dot product ${minus(d)} से ${minus(d * times)} हुआ, यानी वह भी ${done}।` : 'Dot product 0 ही रहा।'];
  if (model.norm(other)) said.push(`Cosine ${cosText(model.cosine(a, b))} ही रहा, क्योंकि दिशा नहीं बदली।`);
  return said.join(' ');
}

const NAMES = { a: 'ग्राहक', b: 'Dish' };

export function mount(root, ctx) {
  const { h } = ctx;
  const arrows = { a: [...START.a], b: [...START.b] };
  const doubled = { a: false, b: false }; // was it made twice as long by the button, and not touched since?
  let which = 'b';
  let note = '';

  const title = h('h3');
  const line = ctx.caption('');
  const scaled = ctx.caption('');
  scaled.setAttribute('role', 'status');
  const heard = ctx.live();
  const dot = ctx.readout('Dot product');
  const cosine = ctx.readout('Cosine');
  const angle = ctx.readout('कोण');
  const sum = h('p', { class: 'lab-out' });

  const pick = ctx.choice({ id: 'lve-which', label: 'कौन-सा तीर बदलें', options: [['a', 'ग्राहक की पसंद'], ['b', 'Dish का स्वाद']], value: which, onchange: choose });
  const part = (i, id, label) => ctx.slider({ id, label, min: -EDGE, max: EDGE, value: arrows[which][i], fmt: minus, oninput: (v) => { const to = [...arrows[which]]; to[i] = v; set(which, to); } });
  const sweet = part(0, 'lve-x', 'मीठा:');
  const hot = part(1, 'lve-y', 'तीखा:');
  const twice = ctx.button('', () => {
    const [x, y] = arrows[which], times = doubled[which] ? 0.5 : 2;
    if (times === 2 && Math.max(Math.abs(x), Math.abs(y)) * 2 > EDGE) note = 'यह तीर दोगुना होकर चित्र से बाहर चला जाएगा। पहले उसे छोटा कीजिए: दोनों numbers −4 और 4 के बीच हों।';
    else {
      note = tellScale(arrows.a, arrows.b, which, times);
      arrows[which] = [x * times, y * times];
      doubled[which] = times === 2 && !!(x || y);
      heard.say(''); // its numbers are from before; the visible line speaks
    }
    paint();
  }, { primary: true, id: 'lve-twice' });

  const chart = ctx.canvas({ aspect: 1, minH: 230, maxH: 460, draw });
  const handles = Object.fromEntries(['a', 'b'].map((k) => [k, ctx.handle(chart, {
    id: `lve-tip-${k}`, label: `${NAMES[k]} के तीर की नोक`, min: -EDGE, max: EDGE,
    onstart: () => { if (which !== k) { pick.set(k); choose(k); } },
    onmove(px, py) { const { zero, unit } = plot(...chart.size()); set(k, [(px - zero[0]) / unit, (zero[1] - py) / unit]); },
    onkey: (dx, dy) => set(k, [arrows[k][0] + dx, arrows[k][1] + dy]),
  })]));

  function choose(k) { which = k; note = ''; paint(); }
  function set(k, to) {
    const next = to.map((v) => Math.max(-EDGE, Math.min(EDGE, Math.round(v))) || 0); // || 0: no "-0"
    if (String(next) === String(arrows[k])) return;
    arrows[k] = next;
    doubled[k] = false;
    note = '';
    paint();
    heard.say(`${NAMES[k]}: मीठा ${minus(next[0])}, तीखा ${minus(next[1])}। Dot product ${minus(model.dot(arrows.a, arrows.b))}, cosine ${cosText(model.cosine(arrows.a, arrows.b))}। ${title.textContent}।`);
  }

  function plot(w, hh) {
    return { unit: (Math.min(w, hh) - 44) / (2 * EDGE), zero: [w / 2, hh / 2] }; // the names of the axes stand above and below
  }

  function draw(g, w, hh) {
    const c = ctx.colors();
    const { unit, zero: [ox, oy] } = plot(w, hh);
    const X = (v) => ox + v * unit, Y = (v) => oy - v * unit;
    for (let v = -EDGE; v <= EDGE; v += 2) {
      g.strokeStyle = v ? c.line : c.ink2; g.lineWidth = v ? 1 : 1.5;
      g.beginPath(); g.moveTo(X(v), Y(-EDGE)); g.lineTo(X(v), Y(EDGE)); g.moveTo(X(-EDGE), Y(v)); g.lineTo(X(EDGE), Y(v)); g.stroke();
    }
    g.lineJoin = 'round';
    const write = (text, x, y, align = 'center', colour = c.ink2, font = `500 13px ${c.body}`) => {
      g.font = font; g.textAlign = align;
      g.strokeStyle = c.surface; g.lineWidth = 5; g.strokeText(text, x, y);
      g.fillStyle = colour; g.fillText(text, x, y);
    };
    for (const v of [-8, -4, 4, 8]) {
      write(minus(v), X(v), Y(0) + 16, v === 8 ? 'right' : v === -8 ? 'left' : 'center');
      write(minus(v), X(0) - 6, Y(v) + (v === 8 ? 12 : v === -8 ? -2 : 5), 'right');
    }
    write('मीठा →', X(EDGE), Y(-EDGE) + 17, 'right');
    write('↑ तीखा', X(0), Y(EDGE) - 7);

    // The angle: a small arc from one arrow to the other, or the corner of a square for 90°.
    const { a, b } = arrows, way = (v) => Math.atan2(v[1], v[0]);
    const kind = tell(a, b).kind;
    g.strokeStyle = c.ink; g.lineWidth = 1.5;
    if (kind === 'right') {
      const at = (v, r) => { const n = model.norm(v); return [(v[0] / n) * r, (v[1] / n) * r]; };
      const [p, q] = [at(a, 16), at(b, 16)];
      g.beginPath(); g.moveTo(ox + p[0], oy - p[1]); g.lineTo(ox + p[0] + q[0], oy - p[1] - q[1]); g.lineTo(ox + q[0], oy - q[1]); g.stroke();
    } else if (kind !== 'zero' && kind !== 'same') {
      const turn = ((way(b) - way(a) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI; // the short way round
      g.beginPath(); g.arc(ox, oy, 24, -way(a), -way(a) - turn, turn > 0); g.stroke();
    }

    // The customer's arrow is broad and blue, the dish's narrow and marigold with a dark edge: one shows on the other.
    for (const k of ['a', 'b']) {
      const v = arrows[k], x = X(v[0]), y = Y(v[1]), t = way(v), long = model.norm(v) * unit;
      const strokes = k === 'a' ? [[c.neel, 7]] : [[c.ink, 5], [c.genda, 2.5]];
      if (long) {
        const tip = 15, back = (r, side) => [x - r * Math.cos(t) + side * Math.sin(t), y + r * Math.sin(t) + side * Math.cos(t)];
        for (const [colour, width] of strokes) {
          g.strokeStyle = colour; g.lineWidth = width;
          g.beginPath(); g.moveTo(ox, oy); g.lineTo(...back(Math.min(tip, long) - 2, 0)); g.stroke();
        }
        g.beginPath(); g.moveTo(x, y); g.lineTo(...back(tip, 8)); g.lineTo(...back(tip, -8)); g.closePath();
        g.fillStyle = k === 'a' ? c.neel : c.genda; g.fill();
        if (k === 'b') { g.strokeStyle = c.ink; g.lineWidth = 1.5; g.stroke(); }
      } else { g.beginPath(); g.arc(ox, oy, 5, 0, 7); g.fillStyle = k === 'a' ? c.neel : c.genda; g.fill(); }
      // A ring says that the tip can be held; the chosen arrow has the stronger one.
      g.beginPath(); g.arc(x, y, k === which ? 17 : 14, 0, 7);
      g.strokeStyle = k === which ? c.ink : c.ink2; g.lineWidth = k === which ? 2 : 1; g.setLineDash(k === which ? [] : [3, 3]); g.stroke(); g.setLineDash([]);
      handles[k].place(x, y, k === which);
    }
    // Each name stands beyond its tip, or turned round it where that place is covered.
    const tips = ['a', 'b'].map((k) => [X(arrows[k][0]), Y(arrows[k][1])]);
    const names = [];
    ['a', 'b'].forEach((k, i) => {
      const half = k === 'a' ? 24 : 16;
      const spots = [0, 50, -50, 90, -90, 130, -130].map((deg) => {
        const t = way(arrows[k]) + (deg * Math.PI) / 180;
        return { half, x: Math.max(half, Math.min(w - half, tips[i][0] + (half + 20) * Math.cos(t))), y: Math.max(Y(EDGE) + 8, Math.min(Y(-EDGE) - 6, tips[i][1] - 28 * Math.sin(t))) };
      });
      const free = ({ x, y }) => tips.every(([tx, ty]) => Math.abs(x - tx) > half + 12 || Math.abs(y - ty) > 23)
        && names.every((n) => Math.abs(x - n.x) > half + n.half + 4 || Math.abs(y - n.y) > 18);
      const spot = spots.find(free) || spots[0];
      names.push(spot);
      write(NAMES[k], spot.x, spot.y + 5, 'center', c.ink, `700 14px ${c.body}`);
    });
  }

  const place = (v) => `(${v.map(minus).join(',\u00a0')})`; // a pair stays on one line
  const inside = (v) => (v < 0 ? `(${minus(v)})` : String(v));
  function paint() {
    const { a, b } = arrows, d = model.dot(a, b), said = tell(a, b);
    title.textContent = said.title;
    line.textContent = said.line;
    scaled.textContent = note;
    scaled.hidden = !note;
    const [x, y] = arrows[which];
    sweet.set(x);
    hot.set(y);
    twice.textContent = `${which === 'a' ? 'ग्राहक' : 'Dish'} का तीर ${doubled[which] ? 'वापस आधा' : 'दोगुना'} कीजिए`;
    dot.set(minus(d));
    cosine.set(cosText(model.cosine(a, b)));
    angle.set(angleText(a, b));
    const products = a.map((v, i) => v * b[i] || 0);
    const long = (v) => Number(model.norm(v).toFixed(2));
    const length = (name, v) => `${name}: लंबाई √(${inside(v[0])}² + ${inside(v[1])}²) = ${long(v)}`;
    sum.textContent = [
      `मीठा: ${minus(a[0])} × ${inside(b[0])} = ${minus(products[0])}`,
      `तीखा: ${minus(a[1])} × ${inside(b[1])} = ${minus(products[1])}`,
      `Dot product = ${minus(products[0])} + ${inside(products[1])} = ${minus(d)}`,
      length('ग्राहक', a), length('Dish', b),
      said.kind === 'zero' ? 'Cosine: 0 लंबाई से भाग नहीं हो सकता' : `Cosine = ${minus(d)} ÷ (${long(a)} × ${long(b)}) = ${cosText(model.cosine(a, b))}`,
    ].join('\n');
    for (const k of ['a', 'b']) handles[k].say(`मीठा ${minus(arrows[k][0])}, तीखा ${minus(arrows[k][1])}`, arrows[k][0]);
    chart.canvas.setAttribute('aria-label', `दो तीर एक ही जगह से। ग्राहक की पसंद: मीठा ${minus(a[0])}, तीखा ${minus(a[1])}। Dish का स्वाद: मीठा ${minus(b[0])}, तीखा ${minus(b[1])}। ${said.title}।`);
    chart.redraw();
  }

  root.append(title, heard.el,
    ctx.caption('Vector यानी numbers की एक सूची, जिसमें क्रम तय है। यहाँ हर vector में दो numbers हैं: कितना मीठा और कितना तीखा, −8 से 8 तक। ग्राहक के लिए plus मतलब पसंद, minus मतलब नापसंद। Dish के लिए plus मतलब औसत dish से ज़्यादा, minus मतलब उससे कम। गुलाब जामुन कुछ ऐसा होगा: मीठा 7, तीखा −5। दो numbers हों, तो vector को तीर की तरह बना सकते हैं।'),
    h('div', { class: 'lab-two' },
      h('div', { class: 'lab-chart lab-plane lab-watch' }, ctx.readouts(dot.el, cosine.el, angle.el), chart.el, legend([['blue', 'ग्राहक की पसंद'], ['gold', 'Dish का स्वाद']])),
      h('div', { class: 'lab-side' },
        ctx.caption('तीर की नोक पकड़कर घुमाइए या खींचिए, या तीर चुनकर sliders से बदलिए।'),
        pick.el,
        h('div', { class: 'lab-stack' }, sweet.el, hot.el),
        ctx.controls(twice),
        scaled,
        line)),
    sum,
    ctx.caption('Dot product ऐसे बनता है: पहले से पहला, दूसरे से दूसरा number गुणा कीजिए, फिर सब जोड़ दीजिए। Cosine वही dot product है, दोनों लंबाइयों से भाग देकर। इसलिए उसमें सिर्फ़ दिशा बचती है: 1 यानी एक ही दिशा, 0 यानी समकोण, −1 यानी उल्टी दिशा।'),
    ctx.caption('कई search tools हर लेख और हर सवाल को embedding में बदलते हैं, यानी ऐसे vector में जिसकी दिशा उसका मतलब बताती है, और मिलान अक्सर cosine से होता है, ताकि तीर की लंबाई नतीजा न बदले। वहाँ हर vector में दो नहीं, सैकड़ों numbers होते हैं, पर हिसाब यही रहता है।'),
    ctx.tryThis([
      `ग्राहक को ${place(TURN.customer)} पर रखिए (पहला number मीठा, दूसरा तीखा)। Dish को बारी-बारी से ${TURN.dishes.map(place).join(', ')} पर ले जाइए। ये सब तीर बराबर लंबे हैं, सिर्फ़ दिशा बदलती है। Dot product कहाँ सबसे बड़ा है, कहाँ 0, और कहाँ minus में सबसे नीचे? हर बार कोण भी देखिए।`,
      'ग्राहक को मीठा 4, तीखा 1 पर रखिए। Dish पहले मीठा 3, तीखा 1 कीजिए, फिर मीठा 8, तीखा 8। Dot product किस dish को आगे रखता है, और cosine किसे? ग्राहक की पसंद जैसी कौन-सी है?',
      'पहले अंदाज़ा लगाकर लिखिए: अगर दोनों तीर दोगुने कर दें, तो dot product कितने गुना होगा? और cosine का क्या होगा? अब दोनों तीर बारी-बारी से चुनकर button दबाइए और मिलाइए।',
    ]));
  paint();
}
