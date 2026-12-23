// lab-diffusion: a letter of 32 × 32 pixels disappears in noise, step by step, by two schedules side by side. Every step is
// worked out straight from the clean letter. The way back is only a sum with the noise known: there is no network here,
// and the page says so.
//
// The greys of the pictures are their data, so they are the same in the light and the dark theme.
import { legend } from './draw.js';
import { readLetter } from './lab-pixels.js';

export const T = 1000;
export const START = { t: 300, miss: 0 };
const JUMP = 10; // one press of an arrow key: a single step changes nothing that can be seen
export const SEED = 7;
const N = 32;
const LETTER = 'क';
const FAINT = 0.1; // below this part of the letter the page calls it nearly gone

export const model = {
  /** ᾱ for t = 1 to T, at the places 0 to T − 1: beta grows evenly from `first` to `last`, ᾱ is the product of all 1 − beta. */
  abarLinear: (steps, first, last) => model.product(steps, (t) => first + ((last - first) * (t - 1)) / (steps - 1)),
  /** ᾱ that follows a squared cosine; `s` keeps the first steps from being too small, `betaMax` the last from being too large. */
  abarCosine(steps, s, betaMax) {
    const f = (t) => Math.cos(((t / steps + s) / (1 + s)) * (Math.PI / 2)) ** 2;
    return model.product(steps, (t) => Math.min(betaMax, Math.max(0, 1 - f(t) / f(t - 1))));
  },
  product(steps, beta) {
    let left = 1;
    return Array.from({ length: steps }, (_, i) => (left *= 1 - beta(i + 1)));
  },
  /** One pixel after the noise `eps` was mixed in: straight from the clean x0, whatever the step. */
  noisy: (x0, eps, abar) => Math.sqrt(abar) * x0 + Math.sqrt(1 - abar) * eps,
  /** The same rule solved for x0. */
  clean: (x, eps, abar) => (x - Math.sqrt(1 - abar) * eps) / Math.sqrt(abar),
  /** How many times larger a mistake in the noise comes out in the letter. */
  factor: (abar) => Math.sqrt((1 - abar) / abar),
  /** `n` numbers around 0 with a spread of 1 (a normal distribution). */
  gauss: (n, rand) => Array.from({ length: n }, () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand())),
};

export const LINEAR = model.abarLinear(T, 1e-4, 0.02);
export const COSINE = model.abarCosine(T, 0.008, 0.999);
/** ᾱ at step t; at step 0 nothing has happened yet. */
export const at = (abar, t) => (t ? abar[t - 1] : 1);
const firstBelow = (abar, v) => abar.findIndex((a) => a < v) + 1;

const minus = (text) => String(text).replace('-', '−');
/** Two decimals; never a 0 or a 1 for a part that is only near it. */
export function part(v) {
  if (v <= 0) return '0';
  if (v >= 1) return '1';
  return v < 0.005 ? '<0.01' : v >= 0.995 ? '>0.99' : v.toFixed(2);
}

/** How a picture stands: 'clean', 'letter' (more letter than noise), 'noise' (the other way round) or 'gone'. */
export const state = (abar) => (abar === 1 ? 'clean' : Math.sqrt(abar) < FAINT ? 'gone' : abar > 0.5 ? 'letter' : 'noise');
const WORDS = { letter: 'अक्षर ज़्यादा, noise कम', noise: 'noise ज़्यादा, अक्षर कम', gone: 'अक्षर लगभग मिट चुका है' };

/** What both pictures show at step t. */
export function tell(t) {
  const [a, b] = [at(LINEAR, t), at(COSINE, t)], [sa, sb] = [state(a), state(b)];
  if (!t) return { title: 'Step 0: साफ़ अक्षर, कोई noise नहीं', line: 'अभी √ᾱ = 1 है, यानी पूरा अक्षर बचा है। Slider को दाईं तरफ़ ले जाइए।' };
  const title = `Step ${t}: ${sa === sb ? `दोनों में ${WORDS[sa]}` : `linear में ${WORDS[sa]}; cosine में ${WORDS[sb]}`}`;
  const [pa, pb] = [Math.sqrt(a), Math.sqrt(b)].map(part);
  const parts = `अक्षर का हिस्सा √ᾱ linear में ${pa} है और cosine में ${pb}`;
  if (sa === 'gone' && sb === 'gone') return { title, line: `${parts}। दोनों चित्र अब लगभग शुद्ध noise हैं। नया चित्र बनाने वाला model ऐसे ही noise से शुरू करता है।` };
  if (sa === 'gone') return { title, line: `${parts}। Linear में step ${firstBelow(LINEAR, FAINT ** 2)} से आगे अक्षर का दसवाँ हिस्सा भी नहीं बचता, यानी आख़िरी ${T - firstBelow(LINEAR, FAINT ** 2) + 1} steps लगभग बेकार जाते हैं। Cosine इन steps में भी अक्षर मिटा रहा है।` };
  if (pa === pb) return { title, line: `अक्षर का हिस्सा √ᾱ दोनों में ${pa} है। शुरू के steps में दोनों schedules लगभग एक जैसे हैं।` };
  return { title, line: `${parts}। यानी इसी step तक linear ने अक्षर का ज़्यादा हिस्सा मिटा दिया है।` };
}

/** Where the two schedules pass the same marks. */
export function tellSchedules() {
  const [half, faint] = [0.5, FAINT ** 2].map((v) => [LINEAR, COSINE].map((abar) => firstBelow(abar, v)));
  return `Linear में noise का हिस्सा step ${half[0]} पर ही अक्षर के हिस्से से ज़्यादा हो जाता है, cosine में step ${half[1]} पर। अक्षर का हिस्सा √ᾱ linear में step ${faint[0]} पर ${FAINT} से नीचे चला जाता है, cosine में step ${faint[1]} पर।`;
}

/** The sum for one pixel. */
export function tellPixel(x0, eps, t) {
  const n = (v) => minus(Number(v.toFixed(2)) || 0), inside = (v) => (Number(v.toFixed(2)) < 0 ? `(${n(v)})` : n(v));
  const sum = (abar) => `${Math.sqrt(abar).toFixed(2)} × ${inside(x0)} + ${Math.sqrt(1 - abar).toFixed(2)} × ${inside(eps)} = ${n(model.noisy(x0, eps, abar))}`;
  return `घेरे वाला pixel: x₀ = ${n(x0)}, ε = ${n(eps)}\nLinear: ${sum(at(LINEAR, t))}\nCosine: ${sum(at(COSINE, t))}`;
}

/** What came back. `miss`: the size of the mistake in the guess, against the noise. `moved`: how far a pixel is off, on average. */
export function tellBack(t, miss, moved) {
  const abar = at(LINEAR, t);
  if (!t) return { title: 'Step 0: हटाने को कोई noise है ही नहीं', line: '“Step t” वाला slider आगे बढ़ाइए, फिर देखिए कि noise कैसे हटता है।' };
  if (!miss) return { title: 'Noise ठीक-ठीक पता है: अक्षर पूरा लौट आया', line: `यह कोई जादू नहीं, सिर्फ़ उल्टा हिसाब है: noise घटाया और √ᾱ से भाग दिया।${state(abar) === 'gone' ? ' अक्षर चित्र में दिखता नहीं था, पर numbers में बचा था।' : ''}` };
  const factor = model.factor(abar), much = factor >= 10 ? Math.round(factor).toLocaleString('en-IN') : factor.toFixed(2);
  const kind = moved < 0.1 ? 'near' : moved < 0.6 ? 'grainy' : moved < 1.2 ? 'poor' : 'lost';
  return {
    kind,
    title: { near: 'अक्षर लगभग वैसा ही लौटा', grainy: 'अक्षर लौटा, पर दानेदार', poor: 'अक्षर बहुत ख़राब लौटा', lost: 'अक्षर वापस नहीं आया' }[kind],
    line: `अंदाज़े में ${Math.round(miss * 100)}% की ग़लती है। Step ${t} पर उल्टा हिसाब उसे ${much} गुना कर देता है, इसलिए हर pixel औसतन ${moved < 0.005 ? '0.01 से भी कम' : moved.toFixed(2)} हट गया। (पूरे काले से पूरे सफ़ेद तक की दूरी 2 है।)`,
  };
}

const PAD = 0.5; // the frame around a picture

export function mount(root, ctx) {
  const { h } = ctx;
  const x0 = readLetter(LETTER, ctx.colors().body, N).map((v) => v / 127.5 - 1);
  // The pixel for the sum: a white one, as near to the middle as there is.
  const spot = x0.reduce((best, v, i) => (v === 1 && far(i) < far(best) ? i : best), x0.indexOf(Math.max(...x0)));
  function far(i) { return Math.hypot(Math.floor(i / N) - N / 2, (i % N) - N / 2); }
  let { t, miss } = START, seed = SEED, eps, slip;
  function throwDice() { const rand = ctx.rng(seed); eps = model.gauss(N * N, rand); slip = model.gauss(N * N, rand); }
  throwDice();

  // ---- pictures ----
  const small = Object.assign(document.createElement('canvas'), { width: N, height: N });
  /** A square picture; `values()` gives its numbers, −1 black, 1 white, what lies beyond is cut there. */
  function picture(name, values, ring = false) {
    const c = ctx.canvas({ aspect: 1, minH: 60, maxH: 260, draw(g, w, hh) {
      const s = small.getContext('2d'), img = s.createImageData(N, N), side = Math.min(w, hh);
      values().forEach((v, i) => { const grey = Math.round((Math.max(-1, Math.min(1, v)) + 1) * 127.5); img.data.set([grey, grey, grey, 255], i * 4); });
      s.putImageData(img, 0, 0);
      g.imageSmoothingEnabled = false;
      g.drawImage(small, 0, 0, side, side);
      const col = ctx.colors();
      g.strokeStyle = col.line; g.lineWidth = 1; g.strokeRect(PAD, PAD, side - 2 * PAD, side - 2 * PAD);
      if (!ring) return;
      const cell = side / N, x = (spot % N) * cell, y = Math.floor(spot / N) * cell, r = 3;
      for (const [colour, width] of [['#151A3A', 5], [col.genda, 2.5]]) { g.strokeStyle = colour; g.lineWidth = width; g.strokeRect(x - r, y - r, cell + 2 * r, cell + 2 * r); }
    } });
    c.canvas.style.touchAction = 'auto'; // nothing to drag: a finger scrolls the page
    return { ...c, name };
  }
  const mixed = (abar) => x0.map((v, i) => model.noisy(v, eps[i], at(abar, t)));
  const guess = () => eps.map((e, i) => e + miss * slip[i]);
  const returned = () => { const g = guess(), abar = at(LINEAR, t); return mixed(LINEAR).map((x, i) => model.clean(x, g[i], abar)); };
  const linear = picture('Linear schedule', () => mixed(LINEAR), true);
  const cosine = picture('Cosine schedule', () => mixed(COSINE), true);
  const from = picture('Noise वाला चित्र', () => mixed(LINEAR));
  const noise = picture('Noise का अंदाज़ा', guess);
  const back = picture('हिसाब से लौटा', returned);

  // ---- part 1 ----
  const title = h('b');
  const line = ctx.caption('');
  const sum = h('p', { class: 'lab-out' });
  const heard = ctx.live();
  const numbers = [linear, cosine].map(() => [ctx.readout('√ᾱ, अक्षर'), ctx.readout('√(1 − ᾱ), noise')]);
  const move = (v) => { t = v; paint(); heard.say(`${title.textContent}। ${line.textContent}`); };
  const slider = ctx.slider({ id: 'ldi-t', label: 'Step t:', min: 0, max: T, step: JUMP, value: t, oninput: move });
  const other = ctx.button('दूसरा noise डालिए', () => { seed++; throwDice(); paint(); heard.say('नया noise डाला गया। Step और दोनों हिस्से वही हैं।'); }, { id: 'ldi-noise' });
  const again = ctx.button('शुरू जैसा कीजिए', () => {
    ({ t, miss } = START);
    seed = SEED;
    throwDice();
    error.set(miss);
    paint();
    slider.input.focus(); // the button goes away
    heard.say(title.textContent);
  }, { id: 'ldi-again' });

  const chart = ctx.canvas({ aspect: 0.5, minH: 170, maxH: 230, draw });
  chart.canvas.style.touchAction = 'auto';
  function draw(g, w, hh) {
    const c = ctx.colors(), left = 30, right = w - 12, floor = hh - 25, top = 24;
    const X = (n) => left + (n / T) * (right - left), Y = (v) => floor - v * (floor - top);
    g.font = `500 13px ${c.body}`; g.fillStyle = c.ink2; g.strokeStyle = c.line; g.lineWidth = 1;
    for (const v of [0, 0.5, 1]) {
      const y = Math.round(Y(v)) + 0.5;
      g.beginPath(); g.moveTo(left, y); g.lineTo(right, y); g.stroke();
      g.textAlign = 'right'; g.fillText(String(v), left - 7, y + 4);
    }
    g.textAlign = 'center';
    for (const n of [0, 250, 500, 750]) g.fillText(String(n), X(n), hh - 7);
    g.textAlign = 'right'; g.fillText(String(T), right + 8, hh - 7); g.fillText('step t →', right + 8, 13);
    g.textAlign = 'left'; g.fillText('ᾱ', 0, 13);
    g.strokeStyle = c.ink2; g.setLineDash([3, 3]);
    g.beginPath(); g.moveTo(X(t), top); g.lineTo(X(t), floor); g.stroke();
    g.setLineDash([]);
    for (const [abar, colour, dash] of [[LINEAR, c.neel, []], [COSINE, c.mor, [8, 4]]]) {
      g.beginPath();
      for (let n = 0; n <= T; n += 5) g.lineTo(X(n), Y(at(abar, n)));
      g.strokeStyle = colour; g.lineWidth = 2.5; g.lineJoin = 'round'; g.setLineDash(dash); g.stroke(); g.setLineDash([]);
      g.beginPath(); g.arc(X(t), Y(at(abar, t)), 5.5, 0, 7);
      g.fillStyle = colour; g.fill(); g.strokeStyle = c.surface; g.lineWidth = 2; g.stroke();
    }
  }

  // ---- part 2 ----
  const title2 = h('b');
  const line2 = ctx.caption('');
  const heard2 = ctx.live();
  const tell2 = () => heard2.say(`${title2.textContent}। ${line2.textContent}`);
  const slider2 = ctx.slider({ id: 'ldi-t2', label: 'Step t:', min: 0, max: T, step: JUMP, value: t, oninput: (v) => { t = v; paint(); tell2(); } });
  const error = ctx.slider({ id: 'ldi-miss', label: 'अंदाज़े में ग़लती:', min: 0, max: 0.5, step: 0.05, value: miss, fmt: (v) => `${Math.round(v * 100)}%`, oninput: (v) => { miss = v; paint(); tell2(); } });

  function paint() {
    const said = tell(t);
    title.textContent = said.title;
    line.textContent = said.line;
    slider.set(t);
    slider2.set(t);
    [LINEAR, COSINE].forEach((abar, i) => { numbers[i][0].set(part(Math.sqrt(at(abar, t)))); numbers[i][1].set(part(Math.sqrt(1 - at(abar, t)))); });
    sum.textContent = tellPixel(x0[spot], eps[spot], t);
    again.hidden = t === START.t && miss === START.miss && seed === SEED;

    const moved = returned().reduce((a, v, i) => a + Math.abs(v - x0[i]), 0) / x0.length;
    const way = tellBack(t, miss, moved);
    title2.textContent = way.title;
    line2.textContent = way.line;

    const words = (abar) => ({ ...WORDS, clean: 'साफ़ अक्षर', gone: 'लगभग शुद्ध noise' }[state(at(abar, t))]);
    linear.canvas.setAttribute('aria-label', `“${LETTER}” का चित्र, linear schedule, step ${t}: ${words(LINEAR)}`);
    cosine.canvas.setAttribute('aria-label', `“${LETTER}” का चित्र, cosine schedule, step ${t}: ${words(COSINE)}`);
    from.canvas.setAttribute('aria-label', `Noise वाला चित्र, linear schedule, step ${t}`);
    noise.canvas.setAttribute('aria-label', `Noise का अंदाज़ा, ${Math.round(miss * 100)}% ग़लती के साथ`);
    back.canvas.setAttribute('aria-label', `हिसाब से लौटा चित्र: ${way.title}`);
    chart.canvas.setAttribute('aria-label', `ᾱ का graph, step 0 से ${T} तक। Step ${t} पर linear ${part(at(LINEAR, t))}, cosine ${part(at(COSINE, t))}।`);
    for (const p of [linear, cosine, from, noise, back, chart]) p.redraw();
  }

  const figure = (p, ...more) => h('div', { class: 'lab-pic' }, h('b', { text: p.name }), p.el, more);
  root.append(h('h3', { text: 'अक्षर noise में कैसे गुम होता है' }), heard.el,
    ctx.caption('Diffusion model चित्र बनाना ऐसे सीखता है: पहले असली चित्रों में थोड़ा-थोड़ा noise मिलाया जाता है, जब तक चित्र मिट न जाए, फिर model उसे हटाना सीखता है। Noise यानी हर pixel पर एक random number, जो ज़्यादातर 0 के आस-पास रहता है। यहाँ 32 × 32 pixels का एक अक्षर है और 1000 steps। Schedule यानी पहले से तय सूची कि किस step पर कितना noise मिलेगा। एक ही अक्षर और एक ही noise पर दो schedules देखिए।'),
    h('div', { class: 'lab-two' },
      h('div', { class: 'lab-chart' },
        h('div', { class: 'lab-pics' }, figure(linear, ctx.readouts(numbers[0].map((r) => r.el))), figure(cosine, ctx.readouts(numbers[1].map((r) => r.el)))),
        slider.el, title),
      h('div', { class: 'lab-side' }, chart.el,
        legend([['linear', 'Linear'], ['cosine', 'Cosine'], ['thin', 'मौजूदा step'], ['spot', 'नीचे के हिसाब वाला pixel']]),
        line,
        ctx.controls(other, again))),
    ctx.caption('चित्र में −1 काला है, 0 बीच का धूसर और 1 सफ़ेद। इससे बाहर के numbers भी काले या सफ़ेद ही दिखते हैं।'),
    ctx.caption('ᾱ (alpha bar) schedule से निकला number है: 1 से शुरू होकर 0 के पास पहुँचता है। नए चित्र में √ᾱ जितना अक्षर रहता है और √(1 − ᾱ) जितना noise। इन दोनों का जोड़ 1 नहीं होता, इनके वर्गों का जोड़ 1 होता है। इससे numbers का फैलाव हर step पर लगभग एक जैसा रहता है।'),
    ctx.caption(tellSchedules()),
    h('h3', { class: 'lab-part', text: 'किसी भी step पर एक छलाँग में' }),
    sum,
    ctx.caption('नियम यही है: xₜ = √ᾱ × x₀ + √(1 − ᾱ) × ε। x₀ साफ़ pixel है, ε (epsilon) उस pixel का noise, और xₜ step t का pixel। इसमें बीच के steps कहीं नहीं आते। छोटे-छोटे कई noise जोड़ने पर भी वैसा ही एक बड़ा noise बनता है, इसलिए step 700 का चित्र सीधे बन जाता है। Training में इससे बहुत समय बचता है। (ऊपर के numbers गोल किए हुए हैं।)'),
    ctx.caption('Slider पीछे लाने पर अक्षर इसलिए लौट आता है कि lab के पास साफ़ अक्षर रखा है, और हर step का चित्र सीधे उसी से नया बनता है। यह network का वापसी का रास्ता नहीं है: network को वापसी में कोई साफ़ अक्षर नहीं मिलता।'),

    h('h3', { class: 'lab-part', text: 'वापसी का रास्ता' }), heard2.el,
    ctx.caption('इस lab में कोई train किया हुआ network नहीं है। यहाँ सिर्फ़ यह दिखता है कि network को क्या पहचानना है: noise वाला चित्र देखकर उसमें मिला noise। जिसे noise ठीक-ठीक पता हो, वह उसे घटाकर साफ़ अक्षर निकाल सकता है। नीचे linear schedule वाला चित्र है। अंदाज़े में ग़लती हम जान-बूझकर मिलाते हैं, ताकि उसका असर दिखे।'),
    h('div', { class: 'lab-pics lab-pics3' }, [from, noise, back].map((p) => figure(p))),
    title2,
    ctx.controls(slider2.el, error.el),
    line2,
    ctx.caption('असली network को noise पता नहीं होता। वह अंदाज़ा लगाता है, और अंदाज़े में कुछ ग़लती रहती ही है। इसलिए वह एक ही बार में साफ़ चित्र पर नहीं पहुँचता: थोड़ा noise हटाता है, नए चित्र पर फिर अंदाज़ा लगाता है, और ऐसा बहुत सारे छोटे कदमों में करता है। Training में उसका loss अंदाज़े और असली noise के फ़र्क़ का वर्ग है, सारे pixels का औसत।'),
    ctx.caption(`ऊपर “${LETTER}” इसलिए लौटता है कि noise उसी में मिलाया गया था। नया चित्र बनाते समय कोई असली चित्र छिपा नहीं होता। Model सिर्फ़ random noise से शुरू करता है और हर कदम पर वह हिस्सा हटाता है जो उसे noise लगता है। आख़िर में जो बनता है, वह नया चित्र है, उन चित्रों जैसा जिनसे उसने सीखा था।`),
    ctx.tryThis([
      'Slider को 0 पर ले जाइए, फिर धीरे-धीरे 1000 तक। किस step पर आप अक्षर पहचान नहीं पाते: linear वाले चित्र में, और cosine वाले में? दोनों steps लिखिए और ᾱ का graph देखिए।',
      '“वापसी का रास्ता” में step 100 और ग़लती 10% रखिए। लौटा हुआ अक्षर कैसा है? अब ग़लती उतनी ही रहने दीजिए और step 800 कीजिए। क्या वही 10% अब भी छोटी ग़लती है?',
      'पहले अंदाज़ा लगाकर लिखिए: step 0 से एक-एक करके 700 तक जाएँ, या 1000 से सीधे 700 पर आ जाएँ, तो क्या चित्र अलग होगा? और “दूसरा noise डालिए” दबाने पर क्या बदलेगा: चित्र, √ᾱ या graph? अब करके मिलाइए।',
    ]));
  paint();
}
