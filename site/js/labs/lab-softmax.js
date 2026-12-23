// lab-softmax: seven candidates for the next word of a sentence. Part 1 turns their scores into probabilities. Part 2
// shapes those probabilities with temperature, top-k and top-p, and draws a hundred words from them.
import { legend } from './draw.js';

/** [word, score at the start]. The scores are made up for learning. */
export const WORDS = [['पानी', 4], ['लस्सी', 3], ['शरबत', 2.5], ['जूस', 2], ['छाछ', 1.5], ['चाय', 0], ['पत्थर', -2]];
const ALL = WORDS.length;
const DRAWS = 100;

export const model = {
  /**
   * Scores (logits) to probabilities. The largest score is taken off first, so that a large one does not overflow.
   * T = 0 is never divided by: it gives what the result comes to near 0, the highest score takes all, equal ones share.
   */
  softmax(logits, T = 1) {
    const top = Math.max(...logits);
    const e = logits.map((z) => (T > 0 ? Math.exp((z - top) / T) : Number(z === top)));
    const sum = e.reduce((a, b) => a + b);
    return e.map((v) => v / sum);
  },
  /** Places from the most to the least likely; equal ones stay in their order. */
  order: (probs) => probs.map((_, i) => i).sort((i, j) => probs[j] - probs[i]),
  /** Keeps the places in `kept`, takes the others away, and makes the total 1 again. */
  only(probs, kept) {
    const sum = kept.reduce((a, i) => a + probs[i], 0);
    return probs.map((v, i) => (kept.includes(i) ? v / sum : 0));
  },
  topK: (probs, k) => model.only(probs, model.order(probs).slice(0, k)),
  /** Keeps the most likely, in order, until their total reaches p. With p = 1 nothing that can come is taken away. */
  topP(probs, p) {
    const kept = [];
    let total = 0;
    for (const i of model.order(probs)) {
      if (!probs[i] || (p < 1 && kept.length && total >= p - 1e-9)) break; // 0.7 + 0.2 is a hair below 0.9
      kept.push(i);
      total += probs[i];
    }
    return { kept, probs: model.only(probs, kept) };
  },
  /** The place that a random number `u` in [0, 1) falls on. */
  pick(probs, u) {
    let at = 0;
    for (let i = 0; i < probs.length; i++) {
      if (!probs[i]) continue;
      at = i;
      if ((u -= probs[i]) < 0) break;
    }
    return at;
  },
  /** How often each place comes in `n` draws. */
  draw(probs, n, rand) {
    const counts = probs.map(() => 0);
    for (let i = 0; i < n; i++) counts[model.pick(probs, rand())]++;
    return counts;
  },
  /** The whole way: temperature, then top-k, then top-p. `byK` and `byP` are the places that each of them took away. */
  next(scores, { T, k, p }) {
    const learned = model.softmax(scores), heated = model.softmax(scores, T);
    const some = model.topK(heated, k), { probs } = model.topP(some, p);
    const gone = (from, to) => from.flatMap((v, i) => (v > 0 && !to[i] ? [i] : []));
    return { learned, heated, probs, byK: gone(heated, some), byP: gone(some, probs) };
  },
};

/** A probability in percent. "0%" is only written for what cannot come, "100%" only for what must. */
export function pct(p) {
  if (p <= 0) return '0%';
  if (p >= 1) return '100%';
  if (p < 0.0005) return '<0.1%';
  return p >= 0.9995 ? '>99.9%' : `${(p * 100).toFixed(1)}%`;
}
const minus = (text) => text.replace('-', '−');
const score = (z) => minus(z.toFixed(1));
/** “a”, “b” और “c” */
const list = (places) => { const w = places.map((i) => `“${WORDS[i][0]}”`); return w.length < 2 ? w.join('') : `${w.slice(0, -1).join(', ')} और ${w.at(-1)}`; };
const leaders = (values) => { const top = Math.max(...values); return values.flatMap((v, i) => (v === top ? [i] : [])); };

/** What the first part says: the heading, and one line about the chosen word. */
export function tellScores(scores, chosen) {
  const probs = model.softmax(scores), first = leaders(scores), share = pct(probs[first[0]]);
  const own = pct(probs[chosen]);
  // The rest is worked out from the number on the page, so that both add up to 100 there.
  const rest = own[0] === '<' ? '99.9% से ज़्यादा' : own[0] === '>' ? '0.1% से कम' : `${(100 - parseFloat(own)).toFixed(1)}%`;
  return {
    title: first.length === ALL ? `सातों शब्द बराबर: हर एक ${share}` : `सबसे आगे ${list(first)}: ${first.length > 1 ? 'हर एक ' : ''}${share}`,
    line: `${list([chosen])} का score ${score(scores[chosen])} है और probability ${own}। बाकी 6 शब्दों के लिए ${rest} बचता है।`,
  };
}

/** What the second part says about its settings; `r` is what model.next() gave for them. */
export function tellNext(r, { T, k, p }) {
  const first = leaders(r.learned), before = pct(r.learned[first[0]]), after = pct(r.heated[first[0]]);
  const whose = `${list(first)} की probability ${first.length > 1 && first.length < ALL ? '(हर एक की) ' : ''}`;
  const said = [];
  if (T === 1) said.push('Temperature 1 पर probabilities वही हैं जो ऊपर हैं, यानी जैसा model ने सीखा।');
  else if (first.length === ALL) said.push('सारे scores बराबर हैं, इसलिए temperature से कुछ नहीं बदलता।');
  else if (before === after) said.push(`Temperature ${T} पर भी ${whose}${after} ही है।`);
  else said.push(`Temperature ${T} ने शब्दों के बीच का फ़ासला ${T < 1 ? 'बढ़ाया' : 'घटाया'}: ${whose}${before} से ${T < 1 ? 'बढ़कर' : 'घटकर'} ${after} हुई।`);
  if (r.byK.length) said.push(`Top-k ने ${list(r.byK)} को हटाया, क्योंकि ${k === 1 ? 'सबसे आगे वाला सिर्फ़ 1 शब्द रखना है' : `सबसे आगे के सिर्फ़ ${k} शब्द रखने हैं`}।`);
  if (r.byP.length) said.push(`Top-p ने ${list(r.byP)} को हटाया, क्योंकि आगे वाले शब्दों का जोड़ ${Math.round(p * 100)}% तक पहुँच चुका था।`);
  const left = r.probs.flatMap((v, i) => (v > 0 ? [i] : []));
  if ([...r.byK, ...r.byP].some((i) => left.some((j) => r.heated[i] === r.heated[j]))) said.push('बराबर वालों में सूची में पहले आने वाला शब्द रहता है।');
  if (left.length === ALL) said.push('कोई शब्द नहीं हटा।');
  else if (left.length === 1) said.push(`अब सिर्फ़ ${list(left)} बचा है, इसलिए हर बार यही शब्द आएगा।`);
  else said.push(`बचे हुए ${left.length} शब्दों की probability इतनी बढ़ाई गई कि जोड़ फिर 100% हो जाए।`);
  return said.join(' ');
}

/** What the draws say. `earlier`: the counts of the same leading word in the draws before, with the same settings. */
export function tellDraws(counts, probs, earlier) {
  const top = model.order(probs)[0];
  if (probs[top] === 1) return `सौ बार में सौ बार ${list([top])}, क्योंकि कोई और शब्द बचा ही नहीं।`;
  const missed = counts.flatMap((n, i) => (!n && probs[i] > 0 ? [i] : []));
  const others = probs.filter((p) => p > 0).length - 1;
  return [
    `${DRAWS} बार में ${list([top])} की गिनती ${counts[top]} रही, जबकि probability ${pct(probs[top])} है।`,
    earlier.length ? `इन्हीं settings पर इससे पहले: ${earlier.join(', ')}।` : probs[top] < 0.99 ? 'फिर से दबाइए: गिनती हर बार थोड़ी अलग आ सकती है।' : '',
    missed.length ? `${missed.length === others && others > 1 ? `बाकी ${others} शब्दों` : list(missed)} की गिनती 0 रही, पर probability 0 नहीं है।` : '',
  ].filter(Boolean).join(' ');
}

export function mount(root, ctx) {
  const { h } = ctx;
  const scores = WORDS.map(([, z]) => z);
  let chosen = 1;
  let counts = null, earlier = [], seed = 0;

  // ---- part 1: scores to probabilities ----
  const title = h('h3');
  const line = ctx.caption('');
  const sum = h('p', { class: 'lab-out' });
  const heard = ctx.live();
  const own = ctx.readout('चुने शब्द की probability');
  const total = ctx.readout('सातों का जोड़');
  const slider = ctx.slider({ id: 'lsm-score', label: `“${WORDS[chosen][0]}” का score:`, min: -4, max: 8, step: 0.5, value: scores[chosen], fmt: score,
    oninput: (z) => { scores[chosen] = z; forget(); paint(); heard.say(line.textContent); heard2.say(''); } }); // the settings now give other numbers
  const name = slider.el.querySelector('span').firstChild;
  const again = ctx.button('Scores शुरू जैसे कीजिए', () => {
    WORDS.forEach(([, z], i) => { scores[i] = z; });
    slider.set(scores[chosen]);
    slider.input.focus(); // the button goes away
    forget(); paint(); heard.say(line.textContent); heard2.say('');
  }, { id: 'lsm-again' });

  const bar = () => h('div', { class: 'lab-bar' }, h('i'));
  const rows = WORDS.map(([word], i) => {
    const pick = h('button', { type: 'button', text: word, id: `lsm-word-${i}` });
    const z = h('td'), b = bar(), p = h('td');
    // The click of the button comes up to the row, so that the whole row can be pressed.
    const el = h('tr', { onclick: () => choose(i) }, h('th', { scope: 'row' }, pick), z, h('td', { class: 'bar' }, b), p);
    return { el, pick, z, b, p };
  });
  const head = (...names) => h('thead', null, h('tr', null, names.map((t) => h('th', { scope: 'col', text: t }))));

  function choose(i) {
    chosen = i;
    name.textContent = `“${WORDS[i][0]}” का score:`;
    slider.set(scores[i]);
    paint();
    heard.say(line.textContent);
  }

  // ---- part 2: temperature, top-k, top-p and the draws ----
  const settings = () => ({ T: heat.value, k: some.value, p: nucleus.value });
  const change = () => { forget(); paint(); heard2.say(told.textContent); };
  const heat = ctx.slider({ id: 'lsm-t', label: 'Temperature:', min: 0.1, max: 3, step: 0.1, value: 1, fmt: (v) => (v === 1 ? '1, जैसा model ने सीखा' : String(v)), oninput: change });
  const some = ctx.slider({ id: 'lsm-k', label: 'Top-k, कितने शब्द रहें:', min: 1, max: ALL, value: ALL, fmt: (v) => (v === ALL ? `${v}, यानी सब` : String(v)), oninput: change });
  const nucleus = ctx.slider({ id: 'lsm-p', label: 'Top-p, जोड़ कहाँ तक:', min: 0.1, max: 1, step: 0.05, value: 1, fmt: (v) => (v === 1 ? '1, यानी सब' : String(v)), oninput: change });
  const told = ctx.caption('');
  const heard2 = ctx.live();
  const drawn = ctx.caption('');
  drawn.setAttribute('role', 'status');
  const go = ctx.button(`${DRAWS} बार चुनिए`, () => {
    const { probs } = model.next(scores, settings());
    const top = model.order(probs)[0];
    if (counts) earlier = [...earlier, counts[top]].slice(-5);
    counts = model.draw(probs, DRAWS, ctx.rng(++seed));
    paint();
  }, { primary: true, id: 'lsm-draw' });
  const rows2 = WORDS.map(([word]) => {
    const b = h('div', { class: 'lab-bar' }, h('i'), h('s'), h('u')), p = h('td'), n = h('td');
    return { el: h('tr', null, h('th', { scope: 'row', text: word }), h('td', { class: 'bar' }, b), p, n), b, p, n };
  });

  /** The counts belong to the settings they were drawn with. */
  function forget() { counts = null; earlier = []; }

  /** Up to four digits, as a learner would copy them: 54.60, 0.1353, 20,867. */
  const short = (v) => (v >= 1000 ? Math.round(v).toLocaleString('en-IN') : v.toPrecision(4));

  function paint() {
    const probs = model.softmax(scores), said = tellScores(scores, chosen);
    title.textContent = said.title;
    line.textContent = said.line;
    again.hidden = scores.every((z, i) => z === WORDS[i][1]);
    own.set(pct(probs[chosen]));
    total.set(pct(Math.round(probs.reduce((a, b) => a + b) * 1e9) / 1e9));
    rows.forEach((r, i) => {
      r.pick.setAttribute('aria-pressed', String(i === chosen));
      r.el.classList.toggle('on', i === chosen);
      r.z.textContent = score(scores[i]);
      r.p.textContent = pct(probs[i]);
      r.b.style.setProperty('--p', probs[i]);
    });
    const e = Math.exp(scores[chosen]), all = scores.reduce((a, z) => a + Math.exp(z), 0), z = score(scores[chosen]);
    sum.textContent = `e की घात ${z} = ${short(e)}\nसातों शब्दों की ऐसी घातों का जोड़ = ${short(all)}\n${short(e)} ÷ ${short(all)} = ${Number(probs[chosen].toPrecision(3))}`;

    const r = model.next(scores, settings());
    told.textContent = tellNext(r, settings());
    rows2.forEach((row, i) => {
      const p = r.probs[i], n = counts && p ? counts[i] : null;
      row.el.classList.toggle('off', !p);
      row.p.textContent = p ? pct(p) : 'बाहर';
      row.n.textContent = n ?? '–';
      row.b.style.setProperty('--p', p);
      row.b.style.setProperty('--was', r.learned[i]);
      row.b.style.setProperty('--n', (n ?? 0) / DRAWS);
      row.b.lastChild.hidden = n === null;
    });
    drawn.textContent = counts ? tellDraws(counts, r.probs, earlier) : `“${DRAWS} बार चुनिए” दबाइए और हर शब्द की गिनती उसकी probability से मिलाइए।`;
  }

  root.append(title, heard.el,
    ctx.caption('Language model को यह वाक्य पूरा करना है: “गर्मी बहुत है, एक गिलास …”। वह हर शब्द को एक कच्चा number देता है, जिसे score या logit कहते हैं। Score कुछ भी हो सकता है, minus में भी। Softmax नाम का नियम सारे scores को probabilities में बदलता है: हर एक 0% और 100% के बीच, और सबका जोड़ हमेशा 100%, यानी 1। (Scores यहाँ सीखने के लिए हमने चुने हैं।)'),
    h('table', { class: 'lab-odds' }, head('शब्द', 'Score', 'Probability', ''), h('tbody', null, rows.map((r) => r.el)),
      h('tfoot', null, h('tr', null, h('th', { scope: 'row', colspan: '3', text: 'जोड़' }), h('td', { text: '100%' })))),
    ctx.caption('Table में किसी शब्द को छूकर चुनिए, फिर उसका score बदलिए। हर probability एक दशमलव तक गोल की गई है, इसलिए हाथ से जोड़ने पर 99.9% या 100.1% भी आ सकता है।'),
    ctx.controls(slider.el, again),
    line,
    ctx.readouts(own.el, total.el),
    sum,
    ctx.caption('यही softmax का पूरा हिसाब है। e एक तय number है, लगभग 2.718। “e की घात 3” का मतलब है e × e × e, और “e की घात −2” का मतलब है 1 ÷ (e × e)। आधी घात भी होती है, उसे calculator निकाल देता है। घात लेने से minus वाला score भी 0 से बड़ा number बन जाता है, और जोड़ से भाग देने पर सबका जोड़ 1 हो जाता है।'),

    h('h3', { class: 'lab-part', text: 'अगला शब्द चुनना: temperature, top-k और top-p' }), heard2.el,
    ctx.caption('Model हमेशा सबसे आगे वाला शब्द नहीं लेता। वह probability के हिसाब से एक शब्द निकालता है, जैसे डिब्बे से पर्ची: जिसकी probability ज़्यादा, उसकी पर्चियाँ ज़्यादा। इसे sampling कहते हैं। निकालने से पहले तीन settings इन probabilities को बदल सकती हैं।'),
    h('ul', { class: 'lab-caption' },
      h('li', { text: 'Temperature: softmax से पहले हर score को इस number से भाग दिया जाता है। छोटा number आगे वाले शब्द को और आगे करता है, बड़ा number सबको पास लाता है। 0 से भाग नहीं हो सकता, इसलिए slider 0.1 पर रुकता है।' }),
      h('li', { text: 'Top-k: सिर्फ़ k सबसे आगे वाले शब्द रहते हैं।' }),
      h('li', { text: 'Top-p: सबसे आगे से शुरू करके शब्द तब तक रखे जाते हैं, जब तक उनकी probabilities का जोड़ p तक न पहुँच जाए। बाकी हट जाते हैं।' })),
    ctx.controls(heat.el, some.el, nucleus.el),
    ctx.controls(go),
    legend([['odds', 'Probability'], ['was', 'Temperature 1 पर, बिना कुछ हटाए'], ['drawn', `${DRAWS} बार में गिनती`]]),
    h('table', { class: 'lab-odds' }, head('शब्द', 'Probability', '', 'गिनती'), h('tbody', null, rows2.map((r) => r.el))),
    told,
    drawn,
    ctx.tryThis([
      '“लस्सी” चुनकर उसका score 3 से 5 कीजिए। बाकी शब्दों के score तो वही रहे। उनकी probability का क्या हुआ, और जोड़ का?',
      'सारे scores फिर शुरू जैसे कीजिए, temperature 3 कीजिए और “100 बार चुनिए” दो-तीन बार दबाइए। “पत्थर” कितनी बार आया? अब top-p 0.8 करके फिर चुनिए। “पत्थर” के साथ और कौन-सा शब्द चला गया?',
      'पहले अंदाज़ा लगाकर लिखिए: temperature 0.1 पर, बिना कुछ हटाए, 100 में से कितनी बार “पानी” आएगा? और अगर “लस्सी” का score भी 4 हो, तब? अब दोनों बार चलाकर मिलाइए।',
    ]));
  paint();
}
