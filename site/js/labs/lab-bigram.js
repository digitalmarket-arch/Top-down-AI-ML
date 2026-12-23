// lab-bigram: which letter follows which, counted from the names of lab-first-model. A row of the table gives the chances
// for the next letter, so new names can be drawn from it one letter at a time. Smoothing gives pairs that never came a
// small chance; the average NLL says what that costs.
import { NAMES, RUDE } from './lab-first-model.js';
import { legend } from './draw.js';

export { NAMES };
export const LONGEST = 10;   // letters; a longer name is cut, as in lab-first-model
export const SMOOTHEST = 10; // the end of the smoothing slider
export const START = { row: 0, smooth: 0, word: 'priya' }; // no name in the list has “pr”
export const PLAIN = { name: 'rahul', nonsense: 'shananan' }; // with every smoothing the nonsense has the smaller NLL
const TEN = 10;

export const model = {
  /** '.' stands for the start and the end of a name. counts[x][y]: how often y comes right after x. */
  table(names) {
    const chars = ['.', ...[...new Set(names.join(''))].sort()];
    const at = new Map(chars.map((c, i) => [c, i]));
    const counts = chars.map(() => chars.map(() => 0));
    for (const name of names) [...`${name}.`].reduce((x, c) => { const y = at.get(c); counts[x][y]++; return y; }, 0);
    return { chars, counts };
  },
  /** Every row as chances that add up to 1, after `smooth` is added to every count. A row without any count stays 0. */
  probs(counts, smooth = 0) {
    return counts.map((row) => {
      const sum = row.reduce((a, n) => a + n + smooth, 0);
      return row.map((n) => (sum ? (n + smooth) / sum : 0));
    });
  },
  /** The average of -ln(chance) over every letter of the names and their ends. Infinity when one of them has no chance. */
  nll(names, chars, probs) {
    const all = names.flatMap((name) => model.steps(name, chars, probs));
    return all.reduce((a, s) => a - Math.log(s.p), 0) / all.length;
  },
  /** The pairs of one name with their chances: { from, to, p }, as places in `chars`. */
  steps(name, chars, probs) {
    const s = [...`.${name}.`].map((c) => chars.indexOf(c));
    return s.slice(1).map((to, i) => ({ from: s[i], to, p: probs[s[i]]?.[to] ?? 0 }));
  },
  /** Draws what comes after `name`, from the row of its last letter alone. A letter that would complete a swear word is drawn again. */
  next(probs, chars, name, rand) {
    const row = probs[chars.indexOf(name.at(-1) ?? '.')];
    for (let tries = 0; tries < 100; tries++) {
      let u = rand(), y = 0;
      row.forEach((p, i) => { if (p > 0 && u >= 0) { y = i; u -= p; } });
      if (!y || !RUDE.test(name + chars[y])) return y;
    }
    return 0;
  },
  /** A whole name. `cut`: it had not ended when it reached the longest length. */
  name(probs, chars, rand) {
    let name = '';
    while (name.length < LONGEST) {
      const y = model.next(probs, chars, name, rand);
      if (!y) return { name, cut: false };
      name += chars[y];
    }
    return { name, cut: true };
  },
};

const total = (row) => row.reduce((a, b) => a + b, 0);
const leaders = (row) => { const top = Math.max(...row); return row.flatMap((n, i) => (n === top ? [i] : [])); };
const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} और ${items.at(-1)}`);
const big = (name) => name.charAt(0).toUpperCase() + name.slice(1);
/** In percent. "0%" is only written for what cannot come, "100%" only for what must. */
const pct = (p) => (p <= 0 ? '0%' : p >= 1 ? '100%' : p < 0.0005 ? '<0.1%' : p >= 0.9995 ? '>99.9%' : `${(p * 100).toFixed(1)}%`);
const signed = (v) => String(v).replace('-', '−');

/** One row of the table in words: what comes most often, and every count in it. */
export function tellRow(chars, counts, row) {
  const own = counts[row], all = total(own), first = leaders(own), top = own[first[0]], me = chars[row];
  const names = list(first.map((i) => (i ? chars[i] : 'नाम का अंत')));
  const order = own.map((_, i) => i).filter((i) => own[i]).sort((i, j) => own[j] - own[i]);
  const missing = own.filter((n, i) => !n && i).length;
  const counted = order.map((i) => `${i ? chars[i] : 'अंत'} ${own[i]}`).join(', ');
  if (!row) {
    return {
      title: `नाम सबसे ज़्यादा ${names} से शुरू होते हैं: ${all} में से ${top} बार`,
      line: `पहला अक्षर, गिनती के साथ: ${counted}।${missing ? ` बाकी ${missing} अक्षर किसी नाम की शुरुआत में नहीं आए।` : ''}`,
    };
  }
  return {
    title: first.length > 1 ? `${me} के बाद ${names} बराबर आते हैं: हर एक ${all} में से ${top} बार`
      : top === all ? `${me} के बाद हर बार ${names} आया: ${all} में से ${top} बार` : `${me} के बाद सबसे ज़्यादा ${names} आता है: ${all} में से ${top} बार`,
    line: `${me} के बाद, गिनती के साथ: ${counted}।${missing ? ` बाकी ${missing} अक्षर ${me} के बाद कभी नहीं आए।` : ''}${own[0] ? '' : ` ${me} पर कोई नाम ख़त्म नहीं होता।`}`,
  };
}

/** How the highest bar of a row came out of the counts, as a sum that can be done by hand. */
export function tellSum(chars, counts, row, smooth) {
  const own = counts[row], best = leaders(own)[0], all = total(own), p = model.probs(counts, smooth)[row][best];
  const sum = smooth ? `(${own[best]} + ${smooth}) ÷ (${all} + ${chars.length} × ${smooth})` : `${own[best]} ÷ ${all}`;
  return `${row ? `${chars[row]} के बाद` : 'शुरू में'} ${best ? chars[best] : 'अंत'}: ${sum} = ${(p * 100).toFixed(1)}%`;
}

/** What drawing one letter did. `last`: { from, to, name, end } with end '' (goes on), 'end' or 'cut'. */
export function tellDraw({ from, to, name, end }, chars, probs, known) {
  const chance = `मौका ${pct(probs[from][to])} था`;
  const here = known.has(name) ? 'यह असली list में भी है।' : 'यह असली list में नहीं है।';
  if (!to) {
    return name ? `${chars[from]} के बाद नाम का अंत निकला (${chance})। नाम पूरा हुआ: ${big(name)}। ${here}`
      : `पहली ही बार में अंत निकला (${chance}), इसलिए नाम खाली रहा। असली नामों में ऐसा कभी नहीं हुआ, यह smoothing से मुमकिन बना।`;
  }
  const drawn = from ? `${chars[from]} के बाद ${chars[to]} निकला (${chance})।` : `पहला अक्षर ${chars[to]} निकला (${chance})।`;
  return end === 'cut' ? `${drawn} ${LONGEST} अक्षर हो गए और अंत नहीं आया, इसलिए नाम यहीं काट दिया।` : `${drawn} अगला अक्षर अब ${chars[to]} की row से निकलेगा।`;
}

/** What ten drawn names say: how many are real ones, and how many of their pairs never came in the real names. */
export function tellTen(ten, chars, counts, known, smooth) {
  const real = ten.filter((t) => !t.cut && known.has(t.name)).length;
  const pairs = ten.flatMap((t) => { const s = model.steps(t.name, chars, counts); return t.cut ? s.slice(0, -1) : s; });
  const odd = pairs.filter((s) => !s.p).length; // the “chance” here is the count itself
  const said = real ? `${ten.length} में से ${real} ${real > 1 ? 'नाम असली list में भी हैं' : 'नाम असली list में भी है'}।` : `इन ${ten.length} में से एक भी नाम असली list में नहीं है।`;
  if (odd) return `${said} इनकी ${pairs.length} जोड़ियों में से ${odd} ऐसी ${odd > 1 ? 'हैं जो असली नामों में कभी नहीं आईं' : 'है जो असली नामों में कभी नहीं आई'}। यह smoothing का असर है।`;
  return `${said} ${smooth ? 'Smoothing के बाद भी इस बार हर जोड़ी असली नामों से है।' : 'हर जोड़ी असली नामों से है, इसलिए नाम आधे सही लगते हैं।'}`;
}

/** The average NLL of the real names in words; `nlls` holds it for every place of the slider. */
export function tellNll(chars, counts, smooth, nlls) {
  const all = chars.length ** 2;
  if (smooth) return `हर गिनती में ${smooth} जोड़ा गया, इसलिए अब कोई जोड़ी नामुमकिन नहीं है। इसकी कीमत: असली जोड़ियों का हिस्सा घटा, और असली नामों का औसत NLL ${nlls[0].toFixed(2)} से बढ़कर ${nlls[smooth].toFixed(2)} हुआ।`;
  return `असली नामों का औसत NLL ${nlls[0].toFixed(2)} है। अगर model कुछ न जानता और हर अक्षर को बराबर मौका देता, तो ${Math.log(chars.length).toFixed(2)} होता। पर ${all} में से ${total(counts.map((r) => r.filter((n) => !n).length))} जोड़ियाँ कभी नहीं आईं। उनकी probability 0 है, इसलिए वे कभी निकल ही नहीं सकतीं।`;
}

/** What the model thinks of a typed word; `usual` is the average NLL of the real names with the same smoothing. */
export function tellWord(word, chars, counts, smooth, usual) {
  if (!word) return 'ऊपर कोई नाम लिखिए।';
  const strange = [...new Set(word)].filter((c) => c === '.' || !chars.includes(c));
  if (strange.length) return `“${strange.join('”, “')}” model की सूची में नहीं है, इसलिए table में उसकी row भी नहीं है। Model सिर्फ़ ये अक्षर जानता है: ${chars.slice(1).join(' ')}`;
  const probs = model.probs(counts, smooth), steps = model.steps(word, chars, probs);
  const name = (s) => (s.from ? `${chars[s.from]} के बाद ${s.to ? chars[s.to] : 'नाम का अंत'}` : `शुरू में ${chars[s.to]}`);
  const never = [...new Set(steps.filter((s) => !s.p).map(name))];
  if (never.length) return `“${word}”: ${list(never)} असली नामों में कभी नहीं ${never.length > 1 ? 'आए' : 'आया'}। Probability 0 है, यानी model के लिए यह नाम नामुमकिन है, और उसके चौंकने की कोई हद नहीं। इसलिए यहाँ कोई number नहीं है।`;
  const v = model.nll([word], chars, probs), worst = steps.reduce((a, s) => (s.p < a.p ? s : a));
  const own = v.toFixed(2), mean = usual.toFixed(2);
  const beside = Math.abs(v - usual) < 0.05 ? `लगभग उतना ही, जितना असली नामों का औसत: ${mean}` : `असली नामों के औसत ${mean} से ${v < usual ? 'कम' : 'ज़्यादा'}`;
  return `“${word}” का NLL ${own} है, ${beside}। Model सबसे ज़्यादा यहाँ चौंका: ${name(worst)} (${pct(worst.p)})।`;
}

export function mount(root, ctx) {
  const { h, clear } = ctx;
  const { chars, counts } = model.table(NAMES);
  const known = new Set(NAMES);
  const levels = Array.from({ length: SMOOTHEST + 1 }, (_, s) => model.probs(counts, s));
  const nlls = levels.map((p) => model.nll(NAMES, chars, p));
  const most = Math.max(...counts.flat());
  let row, smooth = START.smooth, word = START.word;
  let last, rand;        // the letter drawn last, as tellDraw() takes it
  let round = 4;         // which throw of the dice the ten names come from

  // ---- the table, one row of it, and a name drawn from it ----
  const pick = h('select', { id: 'lbi-row', onchange: () => { choose(+pick.value); } }, chars.map((c, i) => h('option', { value: String(i), text: i ? c : '. (नाम की शुरुआत)' })));
  const said = h('b');
  const sum = ctx.caption('');
  const line = ctx.caption('');
  const heard = ctx.live();
  const writing = h('p', { class: 'lab-name' });
  const drawn = ctx.caption('');
  drawn.setAttribute('role', 'status');
  const draw1 = ctx.button('', () => {
    const name = last && !last.end ? last.name : '';
    const from = name ? chars.indexOf(name.at(-1)) : 0, to = model.next(levels[smooth], chars, name, rand);
    const longer = to ? name + chars[to] : name;
    last = { from, to, name: longer, end: !to ? 'end' : longer.length === LONGEST ? 'cut' : '' };
    if (to) row = to;
    heard.say(''); // the visible line speaks
    paint();
  }, { primary: true, id: 'lbi-next' });
  const back = ctx.button('शुरू जैसा कीजिए', () => { open(); paint(); heard.say(''); draw1.focus(); }, { id: 'lbi-again' });
  back.classList.add('lab-back');

  const chart = ctx.canvas({ aspect: 1, minH: 360, maxH: 470, draw });
  chart.canvas.style.touchAction = 'auto'; // nothing to drag: a finger scrolls the page
  chart.canvas.addEventListener('click', (e) => {
    const p = plot(...chart.size()), i = Math.floor((chart.toLocal(e)[1] - p.top) / p.rh);
    if (i >= 0 && i < chars.length) choose(i);
  });

  function open() { row = START.row; last = null; rand = ctx.rng(5); }
  function choose(i) {
    row = i;
    paint();
    heard.say(`${said.textContent}। ${line.textContent}`);
  }

  function plot(w, hh) {
    const left = 17, top = 32, cw = (w - left - 1) / chars.length, rh = Math.min(cw, (hh - top - 94) / chars.length);
    const end = top + rh * chars.length;
    return { left, top, cw, rh, end, bars: end + 25, floor: hh - 17 };
  }
  function draw(g, w, hh) {
    const c = ctx.colors(), n = chars.length;
    const { left, top, cw, rh, end, bars, floor } = plot(w, hh);
    const X = (i) => left + i * cw, Y = (i) => top + i * rh;
    const wide = Math.min(13, cw + 2.5), low = Math.min(13, rh + 1.5);
    const letter = (i, x, y, size, strong) => {
      g.font = `${strong ? 800 : 500} ${size}px ${c.mono}`; g.textAlign = 'center';
      g.fillStyle = strong ? c.ink : c.ink2;
      g.fillText(chars[i], x, y);
    };
    g.font = `500 13px ${c.body}`; g.fillStyle = c.ink2; g.textAlign = 'right';
    g.fillText('इसके बाद आने वाला अक्षर →', w, 13);
    g.textAlign = 'left';
    g.fillText('↓ अक्षर', 0, 13);
    chars.forEach((_, i) => { letter(i, X(i) + cw / 2, top - 6, wide); letter(i, left / 2 - 1, Y(i) + rh / 2 + low * 0.3, low, i === row); });

    // The table: the more often, the stronger the colour, which is darker in the light theme and lighter in the dark one.
    // Roots, so that a pair which came once can be told from one that never came.
    counts.forEach((own, x) => own.forEach((v, y) => {
      if (!v) return;
      g.globalAlpha = 0.16 + 0.84 * Math.sqrt((v - 1) / (most - 1));
      g.fillStyle = c.neel;
      g.fillRect(X(y), Y(x), cw - 1, rh - 1);
    }));
    g.globalAlpha = 1;
    g.strokeStyle = c.line; g.lineWidth = 1; g.strokeRect(X(0) - 1, Y(0) - 1, n * cw + 1, n * rh + 1);
    g.strokeStyle = c.ink; g.lineWidth = 2; g.strokeRect(X(0) - 2, Y(row) - 1.5, n * cw + 2, rh + 2);

    // The chosen row as bars, each under its own column. The highest one says how high it is.
    const own = levels[smooth][row], top1 = Math.max(...own), first = own.indexOf(top1);
    g.strokeStyle = c.line; g.lineWidth = 1; g.beginPath(); g.moveTo(X(0), floor + 0.5); g.lineTo(X(n), floor + 0.5); g.stroke();
    own.forEach((p, i) => {
      const tall = (p / top1) * (floor - bars);
      g.fillStyle = c.neel; g.fillRect(X(i), floor - tall, cw - 1, tall);
      letter(i, X(i) + cw / 2, hh - 4, wide, i === first);
    });
    g.font = `700 13px ${c.body}`; g.fillStyle = c.ink; g.textAlign = first > n - 4 ? 'right' : first < 3 ? 'left' : 'center';
    g.fillText(pct(top1), first > n - 4 ? X(n) : first < 3 ? X(first) : X(first) + cw / 2, bars - 6);

    if (last) {
      g.beginPath(); g.arc(X(last.to) + (cw - 1) / 2, Y(last.from) + (rh - 1) / 2, Math.min(6, Math.max(4.5, rh / 2 - 1)), 0, 7);
      g.fillStyle = c.genda; g.fill(); g.strokeStyle = c.ink; g.lineWidth = 1.5; g.stroke();
    }
  }

  // ---- smoothing, ten names, a typed name ----
  const slider = ctx.slider({ id: 'lbi-smooth', label: 'Smoothing, हर गिनती में जोड़िए:', min: 0, max: SMOOTHEST, value: smooth,
    oninput: (v) => { smooth = v; last = null; paint(); heard2.say(cost.textContent); } });
  const heard2 = ctx.live();
  const mean = ctx.readout('असली नामों का औसत NLL');
  const own = ctx.readout('');
  const never = ctx.readout('नामुमकिन जोड़ियाँ');
  const cost = ctx.caption('');
  const verdict = ctx.caption('');
  const names = h('ul', { class: 'lab-names lab-ten', 'aria-label': 'Table से निकले दस नाम' });
  const about = ctx.caption('');
  const again = ctx.button('नए दस नाम बनाइए', () => { round++; paint(); heard2.say(`नए नाम: ${ten().map(show).join(', ')}। ${about.textContent}`); }, { id: 'lbi-ten' });
  const back2 = ctx.button('शुरू जैसा कीजिए', () => {
    smooth = START.smooth; word = START.word;
    slider.set(smooth); typed.value = word;
    last = null;
    paint();
    slider.input.focus();
    heard2.say(cost.textContent);
  }, { id: 'lbi-again2' });
  /** Every name keeps its own dice, so that the slider alone changes it. */
  const ten = () => Array.from({ length: TEN }, (_, i) => model.name(levels[smooth], chars, ctx.rng(1000 * round + i)));
  const show = (t) => (t.name ? big(t.name) + (t.cut ? '…' : '') : '(खाली)');
  const typed = h('input', { type: 'text', id: 'lbi-word', value: word, maxlength: '20', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false',
    oninput: () => { word = typed.value.trim().toLowerCase(); paint(); heard2.say(verdict.textContent); } });
  const parts = h('tbody');
  const partsBox = h('table', { class: 'lab-pairs' }, h('thead', null, h('tr', null, ['जोड़ी', 'गिनती', 'Probability', '−ln'].map((t) => h('th', { scope: 'col', text: t })))), parts);

  function paint() {
    const { title, line: all } = tellRow(chars, counts, row);
    pick.value = String(row);
    said.textContent = title;
    line.textContent = all;
    sum.textContent = `${tellSum(chars, counts, row, smooth)}${smooth ? `। Smoothing ${smooth} चालू है, और bars में गिनी हुई है।` : ''}`;
    writing.textContent = !last ? '_' : !last.name ? '(खाली)' : big(last.name) + (last.end ? (last.end === 'cut' ? '…' : '') : '_');
    drawn.textContent = last ? tellDraw(last, chars, levels[smooth], known) : 'अभी कोई अक्षर नहीं निकला। Button दबाइए: पहला अक्षर “.” वाली row से निकलेगा।';
    draw1.textContent = !last || last.end ? 'पहला अक्षर निकालिए' : 'अगला अक्षर निकालिए';
    back.hidden = row === START.row && !last;
    chart.canvas.setAttribute('aria-label', `${chars.length} × ${chars.length} की table: कौन-सा अक्षर किसके बाद कितनी बार आया। चुनी हुई row: ${title}। पूरी गिनती नीचे लिखी है।`);
    chart.redraw();

    const v = tellWord(word, chars, counts, smooth, nlls[smooth]), readable = word && [...word].every((c) => c !== '.' && chars.includes(c));
    const mark = readable ? model.nll([word], chars, levels[smooth]) : Infinity;
    mean.set(nlls[smooth].toFixed(2));
    own.el.firstChild.textContent = readable ? `“${word}” का NLL` : 'आपके नाम का NLL';
    own.set(!readable ? '–' : mark < Infinity ? mark.toFixed(2) : 'हद नहीं');
    never.set(smooth ? '0' : String(counts.flat().filter((n) => !n).length));
    cost.textContent = tellNll(chars, counts, smooth, nlls);
    verdict.textContent = v;
    back2.hidden = smooth === START.smooth && word === START.word;
    const made = ten();
    clear(names).append(...made.map((t) => h('li', null, show(t), !t.cut && known.has(t.name) ? [' ', h('small', { text: 'list में है' })] : null)));
    about.textContent = tellTen(made, chars, counts, known, smooth);
    partsBox.hidden = !readable;
    if (readable) {
      clear(parts).append(...model.steps(word, chars, levels[smooth]).map(({ from, to, p }) => h('tr', null,
        h('th', { scope: 'row', text: `${from ? chars[from] : 'शुरू'} → ${to ? chars[to] : 'अंत'}` }),
        h('td', { text: String(counts[from][to]) }), h('td', { text: pct(p) }), h('td', { text: p ? signed((-Math.log(p) || 0).toFixed(2)) : 'हद नहीं' }))));
    }
  }

  root.append(h('h3', { text: '200 नामों में किस अक्षर के बाद क्या आता है' }), heard.el,
    ctx.caption('Bigram यानी दो अक्षरों की जोड़ी, एक के ठीक बाद दूसरा। यह table 200 असली नामों की ऐसी जोड़ियाँ गिनती है: row मौजूदा अक्षर की, column अगले अक्षर का, और cell में नीला रंग जितना तेज़, जोड़ी उतनी ज़्यादा बार आई। “.” नाम की शुरुआत और अंत, दोनों का निशान है। नया नाम भी इसी से बनता है: row से एक अक्षर निकालिए, फिर उस अक्षर की row पर जाइए, जब तक “.” न निकल आए।'),
    h('div', { class: 'lab-two' },
      h('div', { class: 'lab-chart lab-plane' }, legend([['heat', 'तेज़ रंग: ज़्यादा बार'], ['row', 'चुनी हुई row'], ['odds', 'उसकी probability'], ['drawn', 'अभी निकला']]), chart.el, said),
      h('div', { class: 'lab-side' },
        h('div', { class: 'lab-draw' }, writing, draw1),
        drawn,
        h('label', { class: 'lab-pick', for: 'lbi-row' }, h('span', { text: 'किसी अक्षर की row देखिए (table में row छूकर भी):' }), pick),
        back,
        line,
        sum,
        ctx.caption('ख़ाली cell वाली जोड़ी इन नामों में कभी नहीं आई। नीचे के bars में सबसे ऊँचे पर उसकी probability लिखी है, बाकी bars उसी के हिसाब से छोटे हैं।'))),

    h('h3', { class: 'lab-part', text: 'दस नाम, और smoothing' }), heard2.el,
    ctx.caption('NLL (negative log-likelihood) बताता है कि असली नाम पढ़ते समय model हर अगले अक्षर पर औसतन कितना चौंका। यह औसत जितना छोटा, model उतना बेहतर। Smoothing यानी हर जोड़ी की गिनती में थोड़ा जोड़ देना, ताकि जो जोड़ी कभी नहीं दिखी, उसे भी छोटा-सा मौका मिले।'),
    ctx.controls(slider.el, back2),
    h('div', { class: 'lab-trio' }, mean.el, own.el, never.el),
    cost,
    names,
    about,
    ctx.controls(again),
    ctx.caption(`Model को सिर्फ़ पिछला एक अक्षर याद रहता है। उसे नहीं पता कि उससे पहले क्या था, या नाम कितना लंबा हो चुका है। इसलिए एक अक्षर के नाम भी निकलते हैं और बहुत लंबे भी। ${LONGEST} अक्षरों पर नाम “…” लगाकर काट दिया जाता है।`),

    h('h3', { class: 'lab-part', text: 'कोई नाम परखिए' }),
    h('label', { class: 'lab-pick', for: 'lbi-word' }, h('span', { text: 'अंग्रेज़ी अक्षरों में एक नाम, जैसे अपना:' }), typed),
    verdict,
    ctx.caption(`यह number नाम की अच्छाई नहीं नापता। यह सिर्फ़ बताता है कि नाम की जोड़ियाँ इन 200 नामों में कितनी आम हैं। “${PLAIN.nonsense}” कोई नाम नहीं है, फिर भी उसका NLL असली नाम “${PLAIN.name}” से छोटा है। दोनों लिखकर देखिए।`),
    h('div', { class: 'lab-wide' }, partsBox),
    ctx.caption('−ln हर जोड़ी पर चौंकने का number है: probability 100% हो, तो 0, और probability जितनी छोटी, number उतना बड़ा। इन सबका औसत ही उस नाम का NLL है। ln यहाँ वही log है जो log loss में था।'),
    h('p', { class: 'lab-caption' }, h('a', { href: '#lab-first-model', text: '“नाम बनाने वाला model”' }),
      ` lab में (module p0m1) ऐसी ही table training से बनी थी, और 300 कदमों में loss 1.97 तक आया था। यहाँ कोई training नहीं, सिर्फ़ गिनती है, और इन्हीं 200 नामों पर औसत NLL ${nlls[0].toFixed(2)} है। वह loss और यह NLL एक ही चीज़ नापते हैं, और training चलती रहे, तो loss इसी number की तरफ़ जाता है।`),
    ctx.tryThis([
      '“पहला अक्षर निकालिए” दबाइए, फिर दबाते रहिए, जब तक नाम पूरा न हो। हर बार देखिए कि अगला अक्षर किस row से निकलता है। दो-तीन नाम ऐसे बनाइए: कौन-सा हिस्सा असली नाम जैसा लगता है, और कौन-सा नहीं?',
      `“${START.word}” भारत का आम नाम है। Smoothing 0 पर उसका NLL देखिए, फिर smoothing 1 कीजिए। “${START.word}” को क्या मिला, और असली नामों के औसत NLL ने क्या कीमत दी?`,
      `पहले अंदाज़ा लगाकर लिखिए: smoothing ${SMOOTHEST} कर दें, तो दस नाम ज़्यादा असली लगेंगे या कम? और औसत NLL किस तरफ़ जाएगा? अब slider को ${SMOOTHEST} तक ले जाकर मिलाइए।`,
    ]));
  open();
  paint();
}
