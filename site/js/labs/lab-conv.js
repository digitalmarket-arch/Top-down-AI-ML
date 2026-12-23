// lab-conv: a 3 by 3 window slides over a letter. At every place nine pixels are multiplied by the nine numbers of the
// kernel and added up; that one sum is one cell of the feature map. No padding and no flip, as in deep learning.
import { readLetter, grey } from './lab-pixels.js';

export const N = 16;        // the letter, as lab-pixels reads it
export const MAP = N - 2;   // places for a window of 3 in one row
const PLACES = MAP * MAP, LETTERS = ['प', 'क', 'म', 'ट'], NINTH = 1 / 9;

export const KERNELS = {
  vertical: { name: 'खड़ी रेखा ढूँढने वाला', short: 'खड़ी रेखा', kernel: [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]] },
  horizontal: { name: 'आड़ी रेखा ढूँढने वाला', short: 'आड़ी रेखा', kernel: [[-1, -1, -1], [0, 0, 0], [1, 1, 1]] },
  blur: { name: 'धुंधला करने वाला', short: 'धुंधला', kernel: [[NINTH, NINTH, NINTH], [NINTH, NINTH, NINTH], [NINTH, NINTH, NINTH]] },
  sharpen: { name: 'किनारे तेज़ करने वाला', short: 'किनारे तेज़', kernel: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]] },
  same: { name: 'जैसा है वैसा', short: 'जैसा है वैसा', kernel: [[0, 0, 0], [0, 1, 0], [0, 0, 0]] },
};

export const model = {
  /** The picture `img` (w × h numbers, row by row) under a 3 × 3 kernel: (w − 2) × (h − 2) sums. */
  conv2d(img, w, h, kernel) {
    const out = [];
    for (let r = 0; r + 2 < h; r++) for (let c = 0; c + 2 < w; c++) {
      let sum = 0;
      for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) sum += img[(r + y) * w + c + x] * kernel[y][x];
      out.push(sum);
    }
    return out;
  },
  /** The nine pixels under the window whose top left corner is row r, column c. */
  patch: (img, w, r, c) => Array.from({ length: 9 }, (_, i) => img[(r + Math.floor(i / 3)) * w + c + (i % 3)]),
};

const TINY = 1e-6; // thirds and ninths leave crumbs
/** At most one decimal. What is not 0 is never written as a plain 0. */
export function num(v) {
  if (Math.abs(v) < TINY) return '0';
  const r = Math.round(v * 10) / 10;
  return r ? r.toLocaleString('en-IN').replace('-', '−') : '≈0';
}
/** A number of the kernel. */
export const weight = (v) => (Math.abs(v - NINTH) < TINY ? '1/9' : num(v));
const inside = (v) => (v < 0 ? `(${num(v)})` : num(v));
const products = (kernel, patch) => patch.map((p, i) => p * kernel[Math.floor(i / 3)][i % 3]);
const total = (list) => list.reduce((a, b) => a + b, 0);
const rounded = (v) => Math.abs(v * 10 - Math.round(v * 10)) > TINY;

/** The key of the preset with these nine numbers, or 'own'. */
export const kindOf = (kernel) => Object.keys(KERNELS).find((key) => KERNELS[key].kernel.flat().every((v, i) => v === kernel.flat()[i])) ?? 'own';

/** The nine products and their sum. */
export const tellSum = (kernel, patch) => { const list = products(kernel, patch); return `${list.map(inside).join(' + ')} = ${num(total(list))}`; };

/** Why the sum at this place is what it is. */
export function tellPlace(kernel, patch) {
  const v = total(products(kernel, patch)), all = total(kernel.flat()), kind = kindOf(kernel), mid = patch[4];
  const sign = Math.abs(v) < TINY ? 0 : Math.sign(v);
  if (patch.every((p) => p === 0)) return 'यहाँ नौ pixels काले (0) हैं, इसलिए kernel कुछ भी हो, योग 0 है।';
  if (patch.every((p) => p === mid)) return `यहाँ नौ pixels एक जैसे हैं, और kernel के नौ numbers का जोड़ ${num(all)} है। इसलिए योग ${num(mid)} × ${inside(all)} = ${num(v)}।`;
  const line = (one, across) => total(patch.filter((_, i) => (across ? Math.floor(i / 3) : i % 3) === one));
  if (kind === 'vertical') {
    return `दाएँ column के pixels का जोड़ ${num(line(2))} है, बाएँ column का ${num(line(0))}। ${sign ? `${sign > 0 ? 'दायाँ' : 'बायाँ'} ज़्यादा उजला है, इसलिए योग 0 से ${sign > 0 ? 'ऊपर' : 'नीचे'} है।` : 'दोनों बराबर हैं, इसलिए योग 0 है। बीच वाला column 0 से गुणा होता है, इसलिए गिना नहीं जाता।'}`;
  }
  if (kind === 'horizontal') {
    return `निचली पंक्ति के pixels का जोड़ ${num(line(2, true))} है, ऊपरी पंक्ति का ${num(line(0, true))}। ${sign ? `${sign > 0 ? 'निचली' : 'ऊपरी'} ज़्यादा उजली है, इसलिए योग 0 से ${sign > 0 ? 'ऊपर' : 'नीचे'} है।` : 'दोनों बराबर हैं, इसलिए योग 0 है। बीच वाली पंक्ति 0 से गुणा होती है, इसलिए गिनी नहीं जाती।'}`;
  }
  if (kind === 'blur') return `योग नौ pixels का औसत है: ${num(v)}। हर pixel अपने पड़ोसियों में घुल जाता है, इसलिए किनारे नरम हो जाते हैं।`;
  if (kind === 'same') return `बीच वाला pixel 1 से गुणा होता है, बाकी सब 0 से। इसलिए जवाब बीच का number वही है: ${num(mid)}।`;
  if (kind === 'sharpen') {
    const mean = (patch[1] + patch[3] + patch[5] + patch[7]) / 4;
    return `बीच वाला pixel ${num(mid)} है, और उसके ऊपर, नीचे, बाएँ, दाएँ वाले चार pixels का औसत ${num(mean)}। ${mid === mean ? `दोनों बराबर हैं, इसलिए जवाब वही रहा: ${num(v)}।` : `बीच वाला ज़्यादा ${mid > mean ? 'उजला है, इसलिए जवाब उससे भी ऊपर' : 'अँधेरा है, इसलिए जवाब उससे भी नीचे'} गया: ${num(v)}।`}`;
  }
  return `यह आपका बनाया kernel है। यहाँ योग ${sign ? `0 से ${sign > 0 ? 'ऊपर' : 'नीचे'}` : 'ठीक 0'} है।`;
}

/** What the two colours of the feature map say, for this kernel and the smallest and largest sum in the map. */
export function tellScale(kind, low, high) {
  if (low > -TINY && high < TINY) return 'Feature map में हर जगह 0 है, इसलिए कोई रंग नहीं।';
  const sides = {
    vertical: ['बाईं तरफ़ अँधेरा और दाईं तरफ़ उजाला', 'बाईं तरफ़ उजाला और दाईं तरफ़ अँधेरा'],
    horizontal: ['ऊपर अँधेरा और नीचे उजाला', 'ऊपर उजाला और नीचे अँधेरा'],
  }[kind];
  const none = high < TINY ? ' इस तस्वीर में पीला कहीं नहीं है।' : low > -TINY ? ' इस तस्वीर में नीला कहीं नहीं है।' : '';
  return `${sides ? `पीला यानी ${sides[0]}। नीला यानी ${sides[1]}।` : 'पीला यानी योग 0 से ऊपर। नीला यानी योग 0 से नीचे।'} रंग जितना गाढ़ा, योग 0 से उतना दूर।${none}`;
}

const SLOW_MS = 130, FAST_MS = 26; // the first row of a slide is slow enough to follow

export function mount(root, ctx) {
  const { h } = ctx, { body } = ctx.colors();
  const pictures = new Map();
  let letter, kernel, at, cell, moved, out, shown = PLACES, paused = -1, waited = 0;

  const img = () => { if (!pictures.has(letter)) pictures.set(letter, readLetter(letter, body)); return pictures.get(letter); };
  const patch = () => model.patch(img(), N, Math.floor(at / MAP), at % MAP);
  /** The place with the largest sum; of several, the one nearest to the middle row. */
  function strongest() {
    const list = model.conv2d(img(), N, N, kernel), off = (i) => Math.abs(Math.floor(i / MAP) - MAP / 2);
    return list.reduce((best, v, i) => (v > list[best] || (v === list[best] && off(i) < off(best)) ? i : best), 0);
  }
  function begin() {
    [letter, kernel, cell, moved, paused] = [LETTERS[0], KERNELS.vertical.kernel.map((row) => [...row]), 5, false, -1];
    at = strongest();
  }
  begin();

  // ---- controls ----
  const title = h('h3');
  const heard = ctx.live();
  const pickLetter = ctx.choice({ id: 'lcv-letter', label: 'अक्षर', options: LETTERS.map((l) => [l, l]), value: letter, onchange: (l) => { rest(); letter = l; paint(true); } });
  const preset = ctx.choice({ id: 'lcv-kernel', label: 'Kernel', options: Object.entries(KERNELS).map(([key, k]) => [key, k.short]), value: 'vertical', onchange: (key) => { rest(); kernel = KERNELS[key].kernel.map((row) => [...row]); paint(true); } });
  const value = ctx.slider({ id: 'lcv-value', label: '', min: -5, max: 5, step: 1, value: 0, oninput: (v) => { rest(); kernel[Math.floor(cell / 3)][cell % 3] = v; paint(true); } });
  const [valueName, valueNow] = [value.el.querySelector('span').firstChild, value.el.querySelector('output')];
  const slide = ctx.button('', () => {
    if (ctx.reduced) { go((at + 1) % PLACES); return; }
    if (loop.running) { rest(); paused = at; paint(true); return; }
    at = paused === at && at < PLACES - 1 ? at : 0;
    [moved, waited] = [true, 0];
    loop.start();
    paint();
  }, { primary: true, id: 'lcv-slide' });
  const back = ctx.button('शुरू जैसा कीजिए', () => { rest(); begin(); pickLetter.set(letter); paint(true); slide.focus({ preventScroll: true }); }, { id: 'lcv-back' });

  const here = ctx.readout('यहाँ का योग');
  const low = ctx.readout('सबसे कम');
  const high = ctx.readout('सबसे ज़्यादा');
  const scale = [h('span'), h('span')];
  const scaleSays = ctx.caption('');
  const cells = Array.from({ length: 9 }, (_, i) => h('button', { type: 'button', id: `lcv-cell-${i}`, onclick: () => { cell = i; paint(); } }, h('span'), h('b'), h('span')));
  const table = h('table', { class: 'lab-kern' },
    h('caption', { text: 'Pixel × kernel, इसी जगह पर' }),
    [0, 1, 2].map((r) => h('tr', null, cells.slice(r * 3, r * 3 + 3).map((b) => h('td', null, b)))));
  const sum = h('p', { class: 'lab-out' });
  const place = ctx.caption('');

  // ---- the window over the letter ----
  function rest() { loop.stop(); shown = PLACES; paused = -1; }
  function go(next) { rest(); at = next; moved = true; paint(true); }
  const near = (v) => Math.max(0, Math.min(MAP - 1, v));
  const loop = ctx.loop((dt) => {
    for (waited += dt; loop.running && waited >= (at < MAP ? SLOW_MS : FAST_MS);) {
      waited -= at < MAP ? SLOW_MS : FAST_MS;
      if (at === PLACES - 1) { rest(); say(); } else at++;
    }
    paint();
  });
  const chart = ctx.canvas({ aspect: 0.55, minH: 140, maxH: 420, draw });
  const grip = ctx.handle(chart, { id: 'lcv-window', label: 'Window की जगह', min: 1, max: PLACES,
    onmove: (x, y) => { const [r, c] = [near(Math.round((y - geo.y) / geo.s - 1.5)), near(Math.round((x - geo.x) / geo.s - 1.5))]; if (r * MAP + c !== at || loop.running) go(r * MAP + c); },
    onkey: (dx, dy) => go(near(Math.floor(at / MAP) - dy) * MAP + near((at % MAP) + dx)) });
  // A tap on the letter or on the feature map puts the window there.
  chart.canvas.addEventListener('click', (e) => {
    const [x, y] = chart.toLocal(e), c = Math.floor((x - (x < geo.map ? geo.x : geo.map)) / geo.s) - 1, r = Math.floor((y - geo.y) / geo.s) - 1;
    if (r >= -1 && r <= MAP && c >= -1 && c <= MAP) go(near(r) * MAP + near(c));
  });

  // ---- the picture: the letter, and the feature map with the outline of what the edge has cost ----
  let geo = { x: 0, y: 0, s: 1, map: 0 };
  function draw(g, w, hh) {
    const c = ctx.colors(), gap = Math.max(12, w * 0.04), s = Math.min((w - gap - 2) / (2 * N), (hh - 28) / N);
    const x = (w - 2 * N * s - gap) / 2, y = 26, map = x + N * s + gap, r0 = Math.floor(at / MAP), c0 = at % MAP, most = Math.max(...out.map(Math.abs));
    geo = { x, y, s, map };
    const fill = (px, py) => { const [l, t] = [Math.round(px), Math.round(py)]; g.fillRect(l, t, Math.round(px + s) - l, Math.round(py + s) - t); }; // whole pixels, so that no seams show
    img().forEach((v, i) => { g.fillStyle = grey(v); fill(x + (i % N) * s, y + Math.floor(i / N) * s); });
    const box = (px, py, n) => { // the present place: red in a halo, to be seen on every ground
      g.strokeStyle = c.surface; g.lineWidth = 5; g.strokeRect(px, py, n * s, n * s);
      g.strokeStyle = c.kumkum; g.lineWidth = 2.5; g.strokeRect(px, py, n * s, n * s);
    };
    g.fillStyle = c.surface; g.fillRect(map + s, y + s, MAP * s, MAP * s);
    out.slice(0, shown < PLACES ? shown : PLACES).forEach((v, i) => {
      if (Math.abs(v) < TINY) return;
      g.globalAlpha = 0.12 + 0.88 * Math.abs(v / most);
      g.fillStyle = v > 0 ? c.genda : c.neel;
      fill(map + (1 + (i % MAP)) * s, y + (1 + Math.floor(i / MAP)) * s);
    });
    g.globalAlpha = 1;
    g.strokeStyle = c['ink-2']; g.lineWidth = 1;
    g.strokeRect(map + s, y + s, MAP * s, MAP * s);
    g.setLineDash([3, 3]); g.strokeRect(map + 0.5, y + 0.5, N * s - 1, N * s - 1); g.setLineDash([]);
    box(x + c0 * s, y + r0 * s, 3);
    box(map + (1 + c0) * s, y + (1 + r0) * s, 1);
    g.font = `600 13.5px ${c.body}`; g.fillStyle = c.ink2; g.textAlign = 'left';
    g.fillText(`तस्वीर ${N} × ${N}`, x, 15, N * s);
    g.fillText(`Feature map ${MAP} × ${MAP}`, map, 15, N * s);
    grip.place(x + (c0 + 1.5) * s, y + (r0 + 1.5) * s);
  }

  // ---- what the page says ----
  const where = () => `पंक्ति ${Math.floor(at / MAP) + 1}, column ${(at % MAP) + 1}`;
  function say() { heard.say(`${where()}। योग ${num(out[at])}। ${tellPlace(kernel, patch())}`); }
  /** `aloud`: the learner did something that is worth reading out; not every place of a slide is. */
  function paint(aloud) {
    out = model.conv2d(img(), N, N, kernel);
    if (loop.running) shown = at + 1;
    const pixels = patch(), kind = kindOf(kernel), v = out[at], list = products(kernel, pixels);
    const [least, largest] = [Math.min(...out), Math.max(...out)], most = Math.max(-least, largest);
    title.textContent = `Kernel: ${KERNELS[kind]?.name ?? 'आपका बनाया हुआ'}`;
    preset.set(kind);
    here.set(num(v));
    low.set(num(least));
    high.set(num(largest));
    scale[0].textContent = num(-most);
    scale[1].textContent = num(most);
    scaleSays.textContent = tellScale(kind, least, largest);
    cells.forEach((b, i) => {
      const w = kernel[Math.floor(i / 3)][i % 3], [p, k, result] = b.children;
      p.textContent = `${pixels[i]} `;
      k.textContent = `× ${weight(w)}`;
      result.textContent = `= ${num(list[i])}`;
      b.setAttribute('aria-pressed', String(i === cell));
      b.setAttribute('aria-label', `Kernel की पंक्ति ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}। Pixel ${pixels[i]} × ${weight(w)} = ${num(list[i])}`);
    });
    const chosen = kernel[Math.floor(cell / 3)][cell % 3];
    value.set(chosen);
    valueName.textContent = `Kernel में पंक्ति ${Math.floor(cell / 3) + 1}, column ${(cell % 3) + 1} का number:`;
    valueNow.textContent = weight(chosen);
    value.input.setAttribute('aria-valuetext', weight(chosen));
    const same = out.filter((o) => Math.abs(o - v) < TINY).length;
    sum.textContent = `योग: ${tellSum(kernel, pixels)}`;
    place.textContent = `${tellPlace(kernel, pixels)}${same > 1 && Math.abs(v) > TINY ? ` Feature map में यही योग ${same} जगह है।` : ''}${list.some(rounded) ? ' Numbers एक दशमलव तक गोल करके लिखे हैं।' : ''}`;
    slide.textContent = ctx.reduced ? 'अगली जगह' : loop.running ? 'रोकिए' : 'Window सरकाइए';
    back.hidden = !moved && letter === LETTERS[0] && kind === 'vertical' && cell === 5;
    grip.say(`${where()}, योग ${num(v)}`, at + 1);
    chart.canvas.setAttribute('aria-label', `बाईं ओर अक्षर ${letter}, ${N} × ${N} pixels। दाईं ओर उसका feature map, ${MAP} × ${MAP} योग, ${num(least)} से ${num(largest)} तक। Window ${where()} पर है।`);
    chart.redraw();
    if (aloud) say();
  }

  root.append(title, heard.el,
    ctx.caption('3 × 3 की एक छोटी window तस्वीर पर सरकती है। हर जगह उसके नीचे के नौ pixels (0 काला, 255 सफ़ेद) kernel के नौ numbers से गुणा होकर जुड़ते हैं। वह एक योग feature map का एक खाना है। इसे convolution कहते हैं।'),
    pickLetter.el,
    preset.el,
    ctx.controls(slide, back),
    h('div', { class: 'lab-two' },
      h('div', { class: 'lab-chart lab-watch' }, chart.el,
        ctx.readouts(here.el, low.el, high.el),
        h('div', { class: 'lab-scale' }, scale[0], h('i'), h('span', { text: '0' }), h('i'), scale[1])),
      h('div', { class: 'lab-side' },
        table,
        h('div', { class: 'lab-stack' }, value.el),
        sum,
        place)),
    scaleSays,
    ctx.caption('लाल चौखटा window की जगह है, और feature map में वही खाना जो इस जगह से बना। Window को खींचिए, तीर वाली keys से चलाइए, या तस्वीर पर कहीं छूइए। Kernel का कोई number बदलना हो, तो नौ में से उसका खाना छूकर चुनिए।'),
    h('h3', { class: 'lab-part', text: 'पूरी तस्वीर के लिए बस नौ numbers' }),
    ctx.caption(`Window ${PLACES} जगह बैठती है, और हर जगह वही नौ numbers लगते हैं। इसलिए kernel जिस नमूने को पहचानता है, वह तस्वीर में कहीं भी हो, जवाब वही आता है। इसे parameter sharing कहते हैं। हर जगह के अलग नौ numbers होते, तो ${PLACES} × 9 = ${(PLACES * 9).toLocaleString('en-IN')} numbers लगते।`),
    ctx.caption('CNN (Convolutional Neural Network) में ये नौ numbers कोई हाथ से नहीं लिखता: training उन्हें ढूँढती है।'),
    h('h3', { class: 'lab-part', text: 'Feature map छोटा क्यों है?' }),
    ctx.caption(`Window को पूरा तस्वीर के अंदर रहना है। ${N} की चौड़ाई में 3 की window ${N} − 3 + 1 = ${MAP} जगह बैठती है। इसलिए दो पंक्तियाँ और दो columns कम हो जाते हैं। टूटी रेखा तस्वीर का पूरा आकार दिखाती है। असली networks में अक्सर तस्वीर के चारों ओर 0 जोड़ देते हैं, ताकि आकार न घटे। इसे padding कहते हैं।`),
    ctx.tryThis([
      '“प” और “खड़ी रेखा” चुनिए। Window को अक्षर की लंबी खड़ी रेखा के बाएँ किनारे पर रखिए, फिर दाएँ किनारे पर। योग का निशान और रंग कैसे बदलते हैं, और क्यों?',
      'Window को उसी खड़ी रेखा के दाएँ किनारे पर, बीच की ऊँचाई पर रहने दीजिए और “आड़ी रेखा” चुनिए। योग कितना हुआ? नौ गुणा देखकर बताइए कि यह kernel खड़ी रेखा को क्यों नहीं देख पाता। बाएँ किनारे पर प का मुड़ा हुआ हिस्सा भी window में आ जाता है, इसलिए इसे दाएँ किनारे पर ही देखिए।',
      'पहले अंदाज़ा लगाकर लिखिए: “ट” के ऊपर एक लंबी आड़ी रेखा है। “खड़ी रेखा” kernel उस रेखा पर क्या देगा: पूरी रेखा पर रंग, सिर्फ़ उसके सिरों पर, या कहीं नहीं? अब दोनों चुनकर मिलाइए।',
    ]));
  paint();
  // The page font can arrive after the lab; the letters are then read again.
  document.fonts?.load(`600 100px ${body}`, LETTERS.join('')).then((fonts) => {
    if (!fonts.length || !root.isConnected) return;
    pictures.clear();
    if (!moved) at = strongest();
    paint();
  }).catch(() => { /* the font did not come: the letters stay in the font that is here */ });
}
