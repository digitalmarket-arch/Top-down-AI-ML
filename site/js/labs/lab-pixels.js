// lab-pixels: a Devanagari letter as a 16 by 16 grid of numbers, from 0 (black) to 255 (white). The learner changes
// pixels, watches the mean, and cuts the picture into 0 and 1 with a threshold.
//
// The greys of the picture are its data, so they are the same in the light and the dark theme.

const N = 16;
const LETTERS = ['क', 'प', 'ष', '५'];
const NEAR = 5; // rows and columns shown as numbers around the chosen pixel where the cells are too small for them

export const model = {
  stats: (gray) => ({ mean: gray.reduce((a, b) => a + b, 0) / gray.length, min: Math.min(...gray), max: Math.max(...gray) }),
  threshold: (gray, t) => gray.map((v) => (v >= t ? 1 : 0)),

  /** A square picture of `size` by `size` numbers made `n` by `n`: each new pixel is the average of what it covers. */
  shrink(gray, size, n) {
    const step = size / n;
    return Array.from({ length: n * n }, (_, i) => {
      const top = Math.floor(i / n) * step, left = (i % n) * step;
      let sum = 0;
      for (let y = top; y < top + step; y++) for (let x = left; x < left + step; x++) sum += gray[y * size + x];
      return Math.round(sum / (step * step));
    });
  },
};

/** The letter drawn large in the page font, white on black with a margin of one pixel, and read back as n × n numbers. */
export function readLetter(letter, family, n = N) {
  const size = N * 16;
  const g = Object.assign(document.createElement('canvas'), { width: size, height: size }).getContext('2d', { willReadFrequently: true });
  const box = (px) => {
    g.font = `600 ${px}px ${family}`;
    const m = g.measureText(letter);
    return { left: m.actualBoundingBoxLeft, up: m.actualBoundingBoxAscent, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent };
  };
  const first = box(100);
  const b = box((100 * size * (N - 2)) / N / Math.max(first.w, first.h));
  g.fillText(letter, (size - b.w) / 2 + b.left, (size - b.h) / 2 + b.up);
  const { data } = g.getImageData(0, 0, size, size);
  return model.shrink(Array.from({ length: size * size }, (_, i) => data[i * 4 + 3]), size, n);
}

export const grey = (v) => `rgb(${v}, ${v}, ${v})`;
const inkOn = (v) => (v < 118 ? '#fff' : '#000'); // at least 4.5 to 1 on every grey

export function mount(root, ctx) {
  const { h, clear } = ctx;
  const { body } = ctx.colors();
  const pictures = new Map(); // letter → its numbers; changes stay when the learner looks at another letter
  let letter = LETTERS[0];
  let gray, at;

  /** Open a letter, with a grey pixel on its edge chosen: there the learner sees at once that greys are numbers too. */
  function open(next, anew = false) {
    letter = next;
    if (anew || !pictures.has(letter)) pictures.set(letter, { gray: readLetter(letter, body), changed: false });
    gray = pictures.get(letter).gray;
    if (!anew) at = gray.reduce((best, v, i) => (Math.abs(v - 128) < Math.abs(gray[best] - 128) ? i : best), 0);
  }

  // ---- the grid ----
  const cells = Array.from({ length: N * N }, () => h('div', { role: 'gridcell', tabindex: '-1' }));
  const grid = h('div', { class: 'lab-pix', role: 'grid', 'aria-label': 'तस्वीर के pixels। तीर वाली keys से चलिए, Space से pixel काला या सफ़ेद कीजिए।', onclick: onClick, onkeydown: onKey },
    Array.from({ length: N }, (_, r) => h('div', { role: 'row' }, cells.slice(r * N, r * N + N))));
  const near = h('table', { class: 'lab-near' });

  function choose(i) {
    at = i;
    paint();
    cells[at].focus();
  }
  function change(v) {
    gray[at] = v;
    pictures.get(letter).changed = true;
    paint();
  }
  const flip = () => change(gray[at] < 128 ? 255 : 0);
  function onClick(e) {
    const i = cells.indexOf(e.target);
    if (i < 0) return;
    if (i === at) flip(); else choose(i);
  }
  function onKey(e) {
    const r = Math.floor(at / N), c = at % N;
    const to = { ArrowUp: [r - 1, c], ArrowDown: [r + 1, c], ArrowLeft: [r, c - 1], ArrowRight: [r, c + 1], Home: [r, 0], End: [r, N - 1] }[e.key];
    if (e.ctrlKey || e.metaKey || e.altKey || !(to || e.key === ' ' || e.key === 'Enter')) return;
    e.preventDefault(); // the page must not scroll
    if (!to) flip();
    else if (to.every((v) => v >= 0 && v < N)) choose(to[0] * N + to[1]);
  }

  // ---- controls and readouts ----
  const pick = ctx.choice({ id: 'lpx-letter', label: 'अक्षर', options: LETTERS.map((l, i) => [i, l]), value: 0, onchange: (i) => { open(LETTERS[i]); paint(); } });
  const value = ctx.slider({ id: 'lpx-value', label: 'चुने हुए pixel का number:', min: 0, max: 255, value: 0, oninput: change });
  const cut = ctx.slider({ id: 'lpx-cut', label: 'Threshold:', min: 0, max: 255, value: 128, oninput: () => paintCut() });
  const back = ctx.button('अक्षर पहले जैसा कीजिए', () => { if (pictures.get(letter).changed) { open(letter, true); paint(); } }, { id: 'lpx-reset' });
  const title = h('h3');
  const chosen = ctx.readout('');
  const mean = ctx.readout('औसत (mean)');
  const low = ctx.readout('सबसे कम');
  const high = ctx.readout('सबसे ज़्यादा');
  const ones = ctx.readout('सफ़ेद pixels');
  const all = h('pre', { class: 'lab-out', tabindex: '0', 'aria-label': 'सारे 256 numbers' });

  let bits = [];
  const after = ctx.canvas({ aspect: 1, minH: 160, maxH: 300, label: '', draw(g, w) {
    const s = w / N, c = ctx.colors();
    g.fillStyle = c.line;
    g.fillRect(0, 0, w, w);
    g.font = `500 ${Math.round(s * 0.62)}px ${c.mono}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    bits.forEach((on, i) => {
      const x = (i % N) * s, y = Math.floor(i / N) * s;
      g.fillStyle = on ? '#fff' : '#000';
      g.fillRect(x, y, s - 1, s - 1);
      g.fillStyle = on ? '#000' : '#8c8c8c';
      g.fillText(String(on), x + s / 2, y + s / 2 + 1);
    });
  } });
  after.canvas.style.touchAction = 'auto'; // nothing to drag here: a finger scrolls the page

  function paintNear() {
    const from = (v) => Math.max(0, Math.min(N - NEAR, v - (NEAR >> 1)));
    const rows = Array.from({ length: NEAR }, (_, i) => from(Math.floor(at / N)) + i);
    const cols = Array.from({ length: NEAR }, (_, i) => from(at % N) + i);
    clear(near).append(
      h('caption', { text: 'चुने हुए pixel के आसपास के numbers' }),
      h('tr', null, h('td'), cols.map((c) => h('th', { scope: 'col', text: String(c) }))),
      ...rows.map((r) => h('tr', null, h('th', { scope: 'row', text: String(r) }), cols.map((c) => {
        const v = gray[r * N + c];
        return h('td', { class: r * N + c === at ? 'on' : null, style: { background: grey(v), color: inkOn(v) }, text: String(v) });
      }))));
  }
  function paintCut() {
    const t = cut.value;
    bits = model.threshold(gray, t);
    const n = bits.reduce((a, b) => a + b, 0);
    ones.set(`${n}/${N * N}`);
    after.canvas.setAttribute('aria-label', `Threshold ${t} के बाद की तस्वीर: ${n} pixels सफ़ेद, ${N * N - n} काले`);
    after.redraw();
  }
  function paint() {
    const r = Math.floor(at / N), c = at % N;
    title.textContent = `“${letter}” = ${N} × ${N} = ${N * N} numbers`;
    cells.forEach((cell, i) => {
      const v = gray[i], on = i === at;
      cell.textContent = String(v);
      cell.style.background = grey(v);
      cell.style.color = inkOn(v);
      cell.tabIndex = on ? 0 : -1;
      cell.setAttribute('aria-selected', String(on));
      cell.setAttribute('aria-label', `पंक्ति ${Math.floor(i / N)}, column ${i % N}: ${v}`);
    });
    value.set(gray[at]);
    chosen.el.firstChild.textContent = `gray[${r}, ${c}]`;
    chosen.set(String(gray[at]));
    const s = model.stats(gray);
    mean.set(s.mean.toFixed(1));
    low.set(String(s.min));
    high.set(String(s.max));
    back.setAttribute('aria-disabled', String(!pictures.get(letter).changed));
    const lines = Array.from({ length: N }, (_, y) => gray.slice(y * N, y * N + N).map((v) => String(v).padStart(3)).join(' '));
    all.textContent = `[[${lines.join(']\n [')}]]`;
    paintNear();
    paintCut();
  }

  open(letter);
  root.append(title,
    ctx.caption('हर खाना एक pixel है और हर pixel एक number: 0 काला, 255 सफ़ेद, बीच के numbers धूसर। Computer के लिए तस्वीर बस यही numbers हैं।'),
    pick.el,
    ctx.caption('किसी pixel को छूकर चुनिए और slider से उसका number बदलिए। उसी pixel को दोबारा छूने पर वह सीधे काला या सफ़ेद हो जाता है। Keyboard पर: तीर वाली keys और Space।'),
    h('div', { class: 'lab-two' },
      h('div', { class: 'lab-pixbox' }, grid, near),
      h('div', { class: 'lab-side' },
        ctx.controls(value.el),
        h('div', { class: 'lab-readouts lab-four' }, chosen.el, mean.el, low.el, high.el),
        ctx.caption('gray[3, 5] यानी पंक्ति 3, column 5। गिनती 0 से शुरू होती है, जैसे Python में। औसत बताता है कि पूरी तस्वीर कितनी उजली है।'),
        ctx.controls(back))),
    h('details', null, h('summary', { text: 'सारे 256 numbers देखिए, जैसे Python उन्हें छापता है' }), all),
    h('h3', { class: 'lab-part', text: 'Threshold: हर pixel से हाँ या नहीं का सवाल' }),
    h('div', { class: 'lab-two' },
      h('div', { class: 'lab-after' }, after.el),
      h('div', { class: 'lab-side' },
        ctx.caption('Threshold एक सीमा है। जो number उसके बराबर या उससे बड़ा है वह 1 (सफ़ेद) बनता है, बाक़ी सब 0 (काला)।'),
        ctx.controls(cut.el),
        ctx.readouts(ones.el),
        ctx.caption('ध्यान दीजिए: threshold बढ़ाने पर अक्षर की रेखाएँ पतली होती हैं, घटाने पर मोटी, क्योंकि किनारों के धूसर pixels 1 से 0 या 0 से 1 हो जाते हैं।'))),
    ctx.tryThis([
      '“ष” को ध्यान से देखिए, फिर “प” चुनिए और कुछ pixels सफ़ेद करके उसे “ष” बनाइए। कितने numbers बदलने पड़े?',
      '“क” चुनिए और threshold को 20 से 255 तक धीरे-धीरे बढ़ाइए। अक्षर की कौन-सी रेखा सबसे पहले टूटती है, और किस number पर?',
      'पहले अंदाज़ा लगाकर लिखिए: कोने के एक काले pixel को 0 से 255 कर दें, तो पूरी तस्वीर का औसत कितना बढ़ेगा? इशारा: वह 255 पूरे 256 pixels में बँटेगा। अब करके देखिए।',
    ]));
  paint();
  // The page font can arrive after the lab. Letters that nobody has changed are then read again.
  document.fonts?.load(`600 100px ${body}`, LETTERS.join('')).then((fonts) => {
    if (!fonts.length || !root.isConnected) return;
    for (const [l, p] of pictures) if (!p.changed) pictures.delete(l);
    if (!pictures.has(letter)) { open(letter); paint(); }
  }).catch(() => { /* the font did not come: the letters stay in the font that is here */ });
}
