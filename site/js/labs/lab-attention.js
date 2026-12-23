// lab-attention: one attention head on five words of a sentence, with a query, a key and a value of two numbers each. For
// the chosen word every step can be followed as on paper: score, √d, softmax, output. The causal mask hides what comes
// later. The learner can also type the numbers of three tokens, to check a sum done by hand.
import { model as softmaxLab } from './lab-softmax.js';
import { parseNumber } from '../quizlogic.js';

/** Set by hand. In queries, keys and values the first number stands for a person, the second for a thing. */
export const STORY = {
  words: ['रवि', 'चाय', 'लाया', 'उसने', 'पी'],
  Q: [[0, 1], [1, 0], [1, 1], [2, 0], [0, 2]],
  K: [[2, 0], [0, 2], [0, 0], [1, 0], [0, 0]],
  V: [[3, 0], [0, 3], [1, 1], [1, 0], [0, 1]],
};
/** Three tokens whose numbers the learner types. */
export const OWN = {
  words: ['शब्द 1', 'शब्द 2', 'शब्द 3'],
  Q: [[1, 0], [0, 1], [1, 1]],
  K: [[1, 0], [1, 1], [0, 1]],
  V: [[1, 2], [3, 4], [5, 6]],
};
export const REACH = 3; // the sliders of the story
const LIMIT = 9;        // the largest number that can be typed
const FIRST = STORY.words.indexOf('उसने');

const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);

/** Q, K and V hold one row per token. */
export const model = {
  /** The dot product of every query with every key, already divided by the root of d, the length of a key. */
  scores: (Q, K) => Q.map((q) => K.map((k) => dot(q, k) / Math.sqrt(k.length))),
  /** Softmax along every row. `causal`: a token sees itself and what is before it, the rest gets the weight 0. */
  weights: (scores, causal = false) => scores.map((row, i) => softmaxLab.softmax(row.map((s, j) => (causal && j > i ? -Infinity : s)))),
  /** For every token the values of all tokens, mixed by its weights. */
  output: (weights, V) => weights.map((row) => V[0].map((_, k) => row.reduce((sum, w, j) => sum + w * V[j][k], 0))),
};

const minus = (v) => String(v).replace('-', '−');
/** Up to `nd` decimals, without zeros at the end and without a "−0". */
const num = (v, nd = 3) => minus(Number(v.toFixed(nd)) || 0);
const inside = (v) => (v < 0 ? `(${num(v)})` : num(v));
const pair = (v, nd) => `(${v.map((x) => num(x, nd)).join(',\u00a0')})`; // a pair stays on one line
const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} और ${items.at(-1)}`);
const quote = (w) => `“${w}”`;
/** Three decimals; never a 0 or a 1 for a weight that is only near it. */
export const weightText = (p) => (p < 0.0005 ? '<0.001' : p >= 0.9995 ? '>0.999' : p.toFixed(3));

const look = (s, causal) => model.weights(model.scores(s.Q, s.K), causal);
const seen = (s, causal, i) => (causal ? i + 1 : s.words.length); // so many words, from the first on, can word i see
/** The words that word i listens to most; equal ones together. */
function leaders(s, causal, i) {
  const row = look(s, causal)[i], top = Math.max(...row);
  return s.words.flatMap((_, j) => (j < seen(s, causal, i) && top - row[j] < 1e-9 ? [j] : []));
}

/** Which word gets the largest weight from word i. */
export function tellWho(s, causal, i) {
  const me = quote(s.words[i]), n = seen(s, causal, i), first = leaders(s, causal, i);
  if (n === 1) return `${me} सिर्फ़ खुद को देख सकता है: weight 1`;
  const w = weightText(look(s, causal)[i][first[0]]);
  if (first.length === n) return `${me} के ${n < s.words.length ? 'बचे हुए ' : ''}सारे weights बराबर हैं: हर एक ${w}`;
  return `${me} का सबसे बड़ा weight ${list(first.map((j) => (j === i ? 'खुद' : quote(s.words[j]))))} पर है: ${first.length > 1 ? 'हर एक ' : ''}${w}`;
}

/** Why it is that word, and what it means for the output. */
export function tellWhy(s, causal, i) {
  const n = seen(s, causal, i), first = leaders(s, causal, i), [q, j] = [pair(s.Q[i]), first[0]];
  if (n === 1) return `अकेला बचा weight हमेशा 1 होता है, इसलिए output इसका अपना value ${pair(s.V[i])} ही है।`;
  if (first.length === n) return `${s.Q[i].some(Boolean) ? `Query ${q} का score हर key के साथ बराबर है` : 'Query (0, 0) है, यानी यह शब्द कुछ ख़ास नहीं ढूँढ रहा'}, इसलिए कोई एक शब्द नहीं चुना गया। Output इन सारे values का सीधा औसत है।`;
  const most = `${n < s.words.length ? 'दिख रहे शब्दों में ' : ''}सबसे बड़ा`, score = num(dot(s.Q[i], s.K[j]));
  if (first.length > 1) return `Query ${q} का इन सब keys के साथ बराबर score ${score} है, ${most}। इसलिए output में इनके values का हिस्सा बराबर है।`;
  const own = j === i;
  return `Query ${q} और ${own ? 'अपनी ही' : `${quote(s.words[j])} की`} key ${pair(s.K[j])} का score ${score} है, ${most}। इसलिए output में सबसे बड़ा हिस्सा ${own ? 'अपने' : `${quote(s.words[j])} के`} value ${pair(s.V[j])} का है।`;
}

/** What the causal mask did to the weights of word i. */
export function tellMask(s, i) {
  const me = quote(s.words[i]), later = s.words.slice(i + 1).map(quote);
  if (!later.length) return `${me} के बाद कोई शब्द नहीं है, इसलिए यहाँ कुछ नहीं कटा।`;
  if (!i) return `${me} से पहले कोई शब्द नहीं है और बाद वाले कट गए, इसलिए वह सिर्फ़ खुद को देखता है। Query और key कुछ भी हों, weight 1 ही रहेगा।`;
  const before = look(s, false)[i], j = leaders(s, true, i)[0];
  const gone = weightText(before.slice(i + 1).reduce((a, b) => a + b)), from = weightText(before[j]), to = weightText(look(s, true)[i][j]);
  const many = later.length > 1, whom = j === i ? 'खुद' : quote(s.words[j]);
  return `बाद में आने वाले ${list(later)} ${many ? 'के weights काट दिए गए' : 'का weight काट दिया गया'}। ${many ? 'उनका' : 'उसका'} हिस्सा ${gone} बचे हुए शब्दों में बँट गया: ${whom} पर weight ${from === to ? `${from} ही रहा, क्योंकि वह हिस्सा बहुत छोटा था` : `${from} से ${to} हुआ`}।`;
}

/** Which other words listen most to word i. A word that listens to all alike, or only sees itself, is not counted. */
export function tellHeard(s, causal, i) {
  const fans = s.words.filter((_, j) => { const first = leaders(s, causal, j); return j !== i && first.includes(i) && first.length < seen(s, causal, j); });
  return fans.length ? `${quote(s.words[i])} पर सबसे बड़ा weight ${fans.length > 1 ? 'इनका' : 'इसका'} है: ${list(fans.map(quote))}।` : `${quote(s.words[i])} पर किसी और शब्द का सबसे बड़ा weight नहीं है।`;
}

/** Four digits, as a learner would copy them: 16.92, 0.1353, 1.59 × 10^15. */
function power(v) {
  if (v >= 1e5 || v < 1e-3) { const [m, e] = v.toExponential(2).split('e'); return `${m} × 10^${minus(Number(e))}`; }
  return v.toPrecision(v >= 1000 ? 5 : 4);
}
/** The whole sum for word i, in the order in which it is done on paper. */
export function sums(s, causal, i) {
  const n = seen(s, causal, i), q = s.Q[i], root = Math.sqrt(q.length).toFixed(3);
  const line = (j, text) => `${s.words[j]}: ${text}`;
  const all = s.words.map((_, j) => j), row = model.scores([q], s.K)[0], w = look(s, causal)[i], out = model.output([w], s.V)[0];
  const e = row.map(Math.exp), total = e.slice(0, n).reduce((a, b) => a + b);
  return [
    `1. Score = query · key (${quote(s.words[i])} की query ${pair(q)})`,
    ...all.map((j) => line(j, `${num(q[0])} × ${inside(s.K[j][0])} + ${inside(q[1])} × ${inside(s.K[j][1])} = ${num(dot(q, s.K[j]))}`)),
    '', `2. √d से भाग (d = 2, √2 = ${root})`,
    ...all.map((j) => line(j, `${num(dot(q, s.K[j]))} ÷ ${root} = ${num(row[j])}`)),
    '', '3. Softmax = e की घात, फिर जोड़ से भाग',
    ...all.map((j) => line(j, j < n ? `${power(e[j])} ÷ ${power(total)} = ${w[j].toFixed(3)}` : 'कटा, weight 0')),
    '', '4. Output = weight × value, सबका जोड़',
    ...['पहला', 'दूसरा'].map((name, k) => `${name} number: ${all.slice(0, n).map((j) => `${w[j].toFixed(3)} × ${inside(s.V[j][k])}`).join(' + ')} = ${num(out[k])}`),
  ].join('\n');
}

const clone = (s) => structuredClone(s);

export function mount(root, ctx) {
  const { h, clear } = ctx;
  const heads = { story: clone(STORY), own: clone(OWN) };
  const chosen = { story: FIRST, own: 0 };
  let which = 'story', causal = false;
  const wrong = new Set(); // the boxes that hold no number now

  const mode = ctx.choice({ id: 'lat-mode', label: 'किसके numbers', options: [['story', 'वाक्य वाले'], ['own', 'अपने लिखिए']], value: which, onchange: (v) => { which = v; paint(true); } });
  const picks = Object.fromEntries(Object.entries(heads).map(([k, s]) => [k, ctx.choice({ id: `lat-${k}`, label: 'शब्द चुनिए', options: s.words.map((w, i) => [i, w]), value: chosen[k], onchange: (i) => { chosen[k] = i; paint(true); } })]));
  const mask = ctx.choice({ id: 'lat-mask', label: 'सिर्फ़ पीछे देखने दीजिए (causal mask)', options: [['off', 'बंद'], ['on', 'चालू']], value: 'off', onchange: (v) => { causal = v === 'on'; paint(true); } });

  const who = h('b', { class: 'lab-who' });
  const why = ctx.caption('');
  const cut = ctx.caption('');
  const fans = ctx.caption('');
  const heard = ctx.live();
  const total = ctx.readout('Weights का जोड़');
  const mixed = ctx.readout('Output');

  // ---- the numbers of the story: a table to read, and sliders for the chosen word ----
  const numbers = h('tbody');
  const slide = (M, k, label) => ctx.slider({ id: `lat-${M}${k}`.toLowerCase(), label, min: -REACH, max: REACH, value: STORY[M][FIRST][k], fmt: minus,
    oninput: (v) => { heads.story[M][chosen.story][k] = v; paint(true); } });
  const sliders = [['Q', 0, 'Query, व्यक्ति:'], ['Q', 1, 'Query, चीज़:'], ['K', 0, 'Key, व्यक्ति:'], ['K', 1, 'Key, चीज़:']].map(([M, k, label]) => ({ M, k, ...slide(M, k, label) }));

  // ---- the learner's own numbers ----
  const problem = ctx.caption('');
  problem.setAttribute('role', 'status');
  const NAMES = { Q: 'Query', K: 'Key', V: 'Value' };
  const boxes = [];
  const grid = (M) => h('table', { class: 'lab-nums' }, h('caption', { text: NAMES[M] }), h('tbody', null, OWN.words.map((word, i) => h('tr', null,
    h('th', { scope: 'row', 'aria-label': word, text: String(i + 1) }),
    [0, 1].map((k) => {
      const box = h('input', { type: 'text', id: `lat-${M}-${i + 1}-${k + 1}`.toLowerCase(), autocomplete: 'off', maxlength: '6', 'aria-label': `${word}, ${NAMES[M]}, ${k ? 'दूसरा' : 'पहला'} number`, oninput: () => {
        const v = parseNumber(box.value), good = v !== null && Math.abs(v) <= LIMIT;
        if (good) { heads.own[M][i][k] = v; wrong.delete(box); } else wrong.add(box);
        box.setAttribute('aria-invalid', String(!good));
        paint(true);
      } });
      boxes.push({ box, M, i, k });
      return h('td', null, box);
    })))));
  const fill = () => { for (const { box, M, i, k } of boxes) { box.value = num(heads.own[M][i][k], 6); box.setAttribute('aria-invalid', 'false'); } wrong.clear(); };

  // Only what is on the screen goes back: the numbers typed on the other side can be a long sum from paper.
  const back = ctx.button('शुरू जैसा कीजिए', () => {
    const story = which === 'story';
    heads[which] = clone(story ? STORY : OWN);
    chosen[which] = story ? FIRST : 0;
    causal = false;
    mask.set('off');
    picks[which].set(chosen[which]);
    if (!story) fill();
    paint(true);
    picks[which].el.querySelector('[aria-pressed="true"]').focus(); // the button goes away
  }, { id: 'lat-again' });
  back.classList.add('lab-back');

  // ---- what comes out ----
  const rows = h('tbody');
  const all = h('div', { class: 'lab-wide' });
  const paper = h('p', { class: 'lab-out' });
  const th = (scope, text) => h('th', { scope, text });

  function paint(speak = false) {
    const s = heads[which], i = chosen[which], w = look(s, causal), n = seen(s, causal, i), out = model.output(w, s.V)[i];
    const story = which === 'story', start = story ? STORY : OWN;
    const gaps = !story && wrong.size > 0; // a box without a number says nothing about the story
    for (const el of root.querySelectorAll('[data-only]')) el.hidden = el.dataset.only !== which;
    for (const k of Object.keys(picks)) picks[k].el.hidden = k !== which;
    for (const one of sliders) one.set(heads.story[one.M][chosen.story][one.k]);

    who.textContent = tellWho(s, causal, i);
    why.textContent = tellWhy(s, causal, i);
    cut.textContent = causal ? tellMask(s, i) : 'अभी हर शब्द पूरा वाक्य देख रहा है, अपने बाद के शब्द भी।';
    fans.textContent = tellHeard(s, causal, i);
    problem.textContent = wrong.size ? `लाल किनारे वाले खाने में एक number चाहिए, −${LIMIT} से ${LIMIT} तक (${[...wrong].map((box) => box.getAttribute('aria-label')).join('; ')})। तब तक हिसाब वहाँ के पिछले number से चल रहा है।` : '';
    problem.hidden = !wrong.size;
    total.set('1');
    mixed.set(pair(out, 2));
    back.hidden = !gaps && !causal && i === (story ? FIRST : 0) && JSON.stringify(s) === JSON.stringify(start);

    clear(numbers).append(...heads.story.words.map((word, j) => h('tr', { class: j === i ? 'on' : null }, th('row', word), ['Q', 'K', 'V'].map((M) => h('td', { text: pair(heads.story[M][j]) })))));
    const scores = s.K.map((k) => dot(s.Q[i], k)), scaled = model.scores(s.Q, s.K)[i];
    clear(rows).append(...s.words.map((word, j) => {
      const bar = h('div', { class: 'lab-bar' }, h('i')), off = j >= n;
      bar.style.setProperty('--p', off ? 0 : w[i][j]);
      return h('tr', { class: off ? 'off' : null }, th('row', word), h('td', { text: num(scores[j], 2) }), h('td', { text: num(scaled[j], 2) }), h('td', { class: 'bar' }, bar), h('td', { text: off ? 'कटा' : n === 1 ? '1' : weightText(w[i][j]) }));
    }));
    clear(all).append(h('table', { class: 'lab-heat' },
      h('thead', null, h('tr', null, h('td'), s.words.map((word) => th('col', word)))),
      h('tbody', null, s.words.map((word, a) => h('tr', { class: a === i ? 'on' : null }, th('row', word), s.words.map((_, b) => {
        if (causal && b > a) return h('td', { class: 'cut' }, h('span', { 'aria-hidden': 'true', text: '×' }), h('span', { class: 'sr', text: 'कटा' }));
        const v = w[a][b], cell = h('td', { text: causal && !a ? '1' : v < 0.005 ? '<.01' : v >= 0.995 ? '>.99' : v.toFixed(2) });
        cell.style.setProperty('--w', `${Math.round(45 * v)}%`);
        return cell;
      }))))));
    paper.textContent = sums(s, causal, i);
    if (speak && !gaps) heard.say(`${who.textContent}। Output ${pair(out, 2)}।`);
  }

  const head = (names) => h('thead', null, h('tr', null, names.map((t) => th('col', t))));
  const only = (k, ...kids) => { const el = h('div', { class: 'lab-stack' }, kids); el.dataset.only = k; return el; };
  root.append(h('h3', { text: 'कौन-सा शब्द किसे सुनता है' }), heard.el,
    ctx.caption('Attention में हर शब्द बाकी शब्दों से जानकारी लेता है, और खुद तय करता है कि किससे कितनी। इसके लिए हर शब्द के पास तीन vectors होते हैं:'),
    h('ul', { class: 'lab-caption' },
      h('li', { text: 'Query: यह शब्द क्या ढूँढ रहा है।' }),
      h('li', { text: 'Key: यह शब्द किस नाम से मिलता है।' }),
      h('li', { text: 'Value: मिलने पर यह क्या देता है।' })),
    mode.el,
    only('story',
      ctx.caption('वाक्य है: “रवि चाय लाया, उसने पी।” हर vector में दो numbers हैं। यहाँ पहले number का मतलब हमने “व्यक्ति” रखा है और दूसरे का “चीज़”। जैसे “उसने” शुरू में query (2, 0) से किसी व्यक्ति को ढूँढता है। ये numbers हमने हाथ से चुने हैं। असली model इन्हें training से खोजता है, और वहाँ किसी number का ऐसा सीधा मतलब नहीं होता।'),
      h('table', { class: 'lab-qkv' }, head(['शब्द', 'Query', 'Key', 'Value']), numbers)),
    only('own',
      ctx.caption('काग़ज़ पर किया हुआ हिसाब यहाँ जाँचिए। हर row एक शब्द है, और हर शब्द के दो numbers हैं।'),
      h('div', { class: 'lab-three' }, ['Q', 'K', 'V'].map(grid)),
      problem),
    h('div', { class: 'lab-two' },
      h('div', { class: 'lab-chart' }, picks.story.el, picks.own.el, who,
        h('table', { class: 'lab-odds lab-att' }, head(['शब्द', 'Score', '÷ √2', 'Weight', '']), rows)),
      h('div', { class: 'lab-side' },
        only('story', h('div', { class: 'lab-controls lab-four lab-att-set' }, sliders.map((x) => x.el))),
        mask.el,
        back,
        ctx.readouts(total.el, mixed.el),
        why, cut, fans)),
    ctx.caption('Score दो vectors का dot product है: query और key एक ही तरफ़ हों, तो बड़ा। फिर उसे √d से भाग देते हैं। d यानी एक key में कितने numbers हैं, यहाँ 2। भाग न दें, तो लंबे vectors में scores बहुत बड़े हो जाते हैं और लगभग सारा weight एक ही शब्द को चला जाता है। Softmax यानी scores को ऐसे हिस्सों में बदलना जिनका जोड़ 1 हो। Output उन्हीं हिस्सों से values का मिश्रण है।'),
    h('div', { class: 'lab-two lab-part' },
      h('div', { class: 'lab-chart' }, h('h3', { class: 'lab-title', text: 'काग़ज़ वाला हिसाब' }), paper,
        ctx.caption('हर number यहाँ गोल करके लिखा है, पर हिसाब पूरे number से हुआ है। इसलिए हाथ से करने पर आख़िरी अंक थोड़ा अलग आ सकता है।')),
      h('div', { class: 'lab-side' }, h('h3', { class: 'lab-title', text: 'सारे weights एक साथ' }), all,
        ctx.caption('हर row एक शब्द है जो देख रहा है, हर column वह शब्द जिसे देखा जा रहा है। तेज़ नीला रंग यानी बड़ा weight। हर row का जोड़ 1 है (गोल करने से 0.99 या 1.01 भी दिख सकता है)। घेरे वाली row आपका चुना हुआ शब्द है, और × यानी mask ने काट दिया।'),
        ctx.caption('GPT अगला शब्द लिखना सीखता है। अगर training के समय वह आगे के शब्द देख ले, तो जवाब पहले से सामने होगा और वह कुछ नहीं सीखेगा। इसलिए GPT में causal mask हमेशा चालू रहता है।'))),
    ctx.tryThis([
      '“वाक्य वाले” numbers पर “उसने” चुनिए, फिर “पी”। हर एक का सबसे बड़ा weight किस पर है? अब फिर “उसने” चुनिए और उसकी query में व्यक्ति 0 और चीज़ 2 कीजिए। अब वह किसे सुनता है, और output में क्या बदला?',
      '“वाक्य वाले” numbers पर रहकर “शुरू जैसा कीजिए” दबाइए। “लाया” चुनकर उसकी key में व्यक्ति 2 और चीज़ 0 कीजिए, ठीक “रवि” की key जैसा। अब “उसने” चुनिए: क्या वह “रवि” और “लाया” में फ़र्क़ कर पाता है? Attention सिर्फ़ ये numbers देखता है, शब्द की जगह नहीं। इसलिए GPT में हर शब्द की position अलग से जोड़ी जाती है।',
      'पहले अंदाज़ा लगाकर लिखिए: causal mask चालू हो और वाक्य का पहला शब्द “रवि” चुना हो, तो उसके weights क्या होंगे? और उसकी query बदलने से वे कैसे बदलेंगे? अब चलाकर मिलाइए।',
    ]));
  fill();
  paint();
}
