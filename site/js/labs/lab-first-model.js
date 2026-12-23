// lab-first-model: a tiny model learns, in the browser, to write Indian first names one letter at a time.
//
// The model is one table W: a row for every letter, a column for every letter that may come next. Softmax turns
// a row into chances. Training nudges the table so that the pairs seen in real names become more likely.
// '.' marks both the start and the end of a name.

/** What the model reads. In mixed order, so that the first 10 are as varied as all 200. */
export const NAMES = `
kavita imran mohan salima ravi sonia manav harita karim anita
vijay amina rohan sunita kabir maya joseph asha nikhil farida
sameer malati arun simran kamal lata rahim pooja vinod zara
suresh meera hamid tara nitin savita danish reena tarun maria
rajesh kamala salim divya mahesh nadira manish usha ramesh amrit
aman geeta javed sarita anil naima rohit jaya umesh latika
varun rani saleem nisha gopal hema jamal vimala ajay sana
dilip ritu kiran nazima mukesh aditi harish sabina deepak padma
karan aruna rashid veena sanjay mamta farhan leela akash roma
sachin navina arif manisha hari sharda manan samira kunal neha
lokesh yamini majid kiranjit rajan seema bilal anjali naveen maira
ashok sulata aziz rekha satish monika rahul malika dinesh amala
tanay saroja nadim lalita jatin kajal samir rupali hitesh sara
bharat vanita sahil namita vikas halima ganesh sarala tejas ranjana
pawan nalini yusuf anamika madan rina umar kalyani girish naina
balaji sulekha amar tanuja naresh ruhi vimal hina mukul arati
samar kumari navin shalini rakesh zarina tanish renuka alok manali
sohan revati iman kavya parag sushila manoj lavina kishan amita
ishan suman rehan mala jivan sadia pavan anika gurmeet vineeta
adil karuna dev sharmila irfan roshan nirmala akram sujata wasim
`.trim().split(/\s+/);

const LONGEST = 10;  // letters; an untrained model hardly ever ends a name by itself
const SHORTEST = 3;  // no name in the list is shorter, so a shorter draw is thrown away
const STEPS = 300;   // after this the loss hardly moves
const RATE = 12;
const RUN_MS = 9000; // how long the training is spread out, so that the change can be watched
// Letters picked by chance can spell a swear word (Hindi or English). Such a draw is thrown away.
export const RUDE = /rand|chut|chod|lund|laud|lavd|gand|gaand|bhos|haram|kutt|kuti|suar|hijd|tatti|fuck|shit|sex|porn|rape|slut|cunt|dick|nigg/;

/** One row of W as chances that add up to 1. */
function softmax(row) {
  const top = Math.max(...row);
  const e = row.map((v) => Math.exp(v - top));
  const sum = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / sum);
}

export const model = {
  vocab: (names) => ['.', ...[...new Set(names.join(''))].sort()],

  /** Every [letter, next letter] of every name, as places in `chars`. */
  pairs(names, chars) {
    const at = new Map(chars.map((c, i) => [c, i]));
    return names.flatMap((name) => {
      const s = [...`.${name}.`].map((c) => at.get(c));
      return s.slice(1).map((y, i) => [s[i], y]);
    });
  },

  /** One step of gradient descent on all pairs. `loss` is the mean of -log(chance given to the real next letter), before the step. */
  step(W, pairs, lr) {
    const count = W.map((row) => row.map(() => 0));
    for (const [x, y] of pairs) count[x][y]++;
    let loss = 0;
    const next = W.map((row, x) => {
      const seen = count[x].reduce((a, b) => a + b, 0);
      if (!seen) return row.slice();
      const p = softmax(row);
      return row.map((v, y) => {
        if (count[x][y]) loss -= count[x][y] * Math.log(p[y]);
        return v - (lr * (seen * p[y] - count[x][y])) / pairs.length;
      });
    });
    return { W: next, loss: loss / pairs.length };
  },

  /** Write one name: pick each next letter by the chances in W. `cut` means that it was still going at the longest length. */
  sample(W, chars, rand) {
    let x = 0, name = '';
    while (name.length < LONGEST) {
      const p = softmax(W[x]);
      let u = rand(), y = 0;
      while (y < p.length - 1 && u >= p[y]) u -= p[y++];
      if (y === 0) return { name, cut: false };
      name += chars[y];
      x = y;
    }
    return { name, cut: true };
  },
};

const show = (s) => s.name[0].toUpperCase() + s.name.slice(1) + (s.cut ? '…' : '');

export function mount(root, ctx) {
  const { h, clear } = ctx;
  const chars = model.vocab(NAMES);
  const slots = ctx.hero ? 6 : 8;
  const milestones = ctx.hero ? [0, STEPS] : [0, 10, 50, STEPS];

  let count = NAMES.length; // how many names the model reads
  let pairs, W, ahead, losses, elapsed, kept;
  let before = null;        // the finished run before this one, drawn in grey
  let seed = 2050;          // the first throw of the dice; every “new names” takes the next one
  let sinceNames = 0;

  // ---- the model ----
  const stepsDone = () => losses.length - 1;
  /** Measure the loss of the table W; the same sum gives the table after the next step. */
  function measure() {
    const r = model.step(W, pairs, RATE);
    losses.push(r.loss);
    ahead = r.W;
  }
  /** Start again from an empty table, with `n` names. A finished run is kept first, with the count it read. */
  function reset(n = count) {
    if (losses && stepsDone() === STEPS) before = { losses, count };
    count = n;
    pairs = model.pairs(NAMES.slice(0, count), chars);
    W = chars.map(() => chars.map(() => 0));
    losses = [];
    kept = new Map();
    elapsed = 0;
    measure();
    keep();
  }
  /** Each slot throws its own fixed dice, so during training a name changes only because the model changed. */
  function write(slot) {
    const rand = ctx.rng(seed * 1000 + slot);
    for (;;) {
      const s = model.sample(W, chars, rand);
      if (s.name.length >= SHORTEST && !RUDE.test(s.name)) return s;
    }
  }
  const writeAll = (n) => Array.from({ length: n }, (_, i) => write(i));
  const keep = () => { if (milestones.includes(stepsDone())) kept.set(stepsDone(), { loss: losses.at(-1), names: writeAll(2) }); };

  const loop = ctx.loop((dt) => {
    elapsed += dt;
    // Slow at first, when the loss falls fastest, then quicker.
    const goal = Math.min(STEPS, Math.ceil(STEPS * (elapsed / RUN_MS) ** 2));
    while (stepsDone() < goal) { W = ahead; measure(); keep(); }
    if (goal === STEPS) { loop.stop(); paint(); return; }
    // With reduced motion the page changes about once a second instead of all the time.
    sinceNames += dt;
    if (sinceNames >= (ctx.reduced ? 1200 : 450)) { sinceNames = 0; paintNames(); paintTable(); if (ctx.reduced) paintNumbers(); }
    if (!ctx.reduced) paintNumbers();
  });

  // ---- what the learner sees ----
  const title = h('h3');
  const caption = ctx.caption('');
  caption.setAttribute('role', 'status');
  const names = h('ul', { class: 'lab-names', 'aria-label': 'Model के बनाए नाम' });
  const go = ctx.button('', () => {
    if (loop.running) loop.stop();
    else if (stepsDone() === STEPS) reset();
    else loop.start();
    said.textContent = '';
    paint();
  }, { primary: true, id: 'lfm-train' });
  const again = ctx.button('नए नाम बनाइए', () => {
    seed++;
    if (stepsDone() === 0) keep();
    paint();
    if (!loop.running) said.textContent = `नए नाम: ${writeAll(slots).map(show).join(', ')}`; // during training they change all the time
  }, { id: 'lfm-names' });
  const said = h('span', { class: 'sr', role: 'status' }); // the new names, for a screen reader
  const loss = ctx.readout('Loss');
  const steps = ctx.readout('Training के कदम');
  const amount = ctx.readout('अक्षरों की जोड़ियाँ');
  const tbody = h('tbody');
  const ghost = h('p', { class: 'lab-caption', hidden: true });

  let hover = null; // the step under the pointer
  const chart = ctx.canvas({ aspect: 0.4, minH: 170, maxH: 250, label: 'Loss का graph', draw });
  chart.canvas.style.touchAction = 'pan-y'; // a finger on the chart must still scroll the page
  chart.canvas.addEventListener('pointermove', (e) => {
    const { x0, x1 } = plot(...chart.size());
    hover = Math.max(0, Math.min(stepsDone(), Math.round(((chart.toLocal(e)[0] - x0) / (x1 - x0)) * STEPS)));
    chart.redraw();
  });
  chart.canvas.addEventListener('pointerleave', () => { hover = null; chart.redraw(); });

  const plot = (w, hh) => ({ x0: 26, x1: w - 14, y0: hh - 26, y1: 22 });
  function draw(g, w, hh) {
    const c = ctx.colors();
    const { x0, x1, y0, y1 } = plot(w, hh);
    const X = (n) => x0 + (n / STEPS) * (x1 - x0);
    const Y = (v) => y0 - (v / 3.5) * (y0 - y1);
    const line = (ls, colour, width) => {
      g.beginPath();
      ls.forEach((v, n) => (n ? g.lineTo(X(n), Y(v)) : g.moveTo(X(0), Y(v))));
      g.strokeStyle = colour; g.lineWidth = width; g.lineJoin = 'round'; g.stroke();
    };
    g.font = `500 13px ${c.body}`;
    g.fillStyle = c.ink2;
    g.lineWidth = 1;
    g.strokeStyle = c.line;
    g.textAlign = 'right';
    for (const v of [0, 1, 2, 3]) {
      const y = Math.round(Y(v)) + 0.5;
      g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
      g.fillText(String(v), x0 - 8, y + 4);
    }
    g.textAlign = 'center';
    for (const n of [0, 100, 200]) g.fillText(String(n), X(n), hh - 7);
    g.textAlign = 'right';
    g.fillText(`${STEPS} कदम`, x1 + 10, hh - 7);
    g.textAlign = 'left';
    g.fillText('Loss', 0, 12);

    if (before) line(before.losses, c.ink2, 1.5);
    line(losses, c.neel, 2.5);
    const n = Math.min(hover ?? STEPS, stepsDone()); // a reset can leave the pointer on a step that is gone
    if (hover !== null) { g.beginPath(); g.moveTo(X(n), y1); g.lineTo(X(n), y0); g.strokeStyle = c.ink2; g.lineWidth = 1; g.stroke(); }
    g.beginPath(); g.arc(X(n), Y(losses[n]), 5, 0, 7);
    g.fillStyle = c.neel; g.fill(); g.strokeStyle = c.surface; g.lineWidth = 2; g.stroke();
    const text = hover === null ? losses[n].toFixed(2) : `कदम ${n}: loss ${losses[n].toFixed(2)}`;
    g.font = `700 14px ${c.body}`;
    const wide = g.measureText(text).width;
    g.fillStyle = c.ink;
    // Beside the dot while there is room to its right (the line falls away below it there), else above the line.
    if (X(n) + 12 + wide < x1) { g.textAlign = 'left'; g.fillText(text, X(n) + 12, Y(losses[n]) - 6); }
    else { g.textAlign = 'right'; g.fillText(text, x1, Y(losses[n]) - 12); }
  }

  function paintNames() {
    const read = new Set(NAMES.slice(0, count));
    const made = writeAll(slots);
    names.dataset.stage = stepsDone() ? 'trained' : 'raw';
    clear(names).append(...made.map((s) => h('li', null, show(s), !s.cut && read.has(s.name) ? [' ', h('small', { text: 'list में है' })] : null)));
    return made.filter((s) => s.cut || !read.has(s.name)).length;
  }
  function paintNumbers() {
    loss.set(losses.at(-1).toFixed(2));
    steps.set(`${stepsDone()}/${STEPS}`);
    chart.redraw();
  }
  function paintTable() {
    clear(tbody).append(...milestones.map((n) => {
      const row = kept.get(n);
      return h('tr', null, h('th', { scope: 'row', text: String(n) }), h('td', { text: row ? row.loss.toFixed(2) : '–' }), h('td', { class: 'names', text: row ? row.names.map(show).join(', ') : '–' }));
    }));
  }
  function paint() {
    const n = stepsDone();
    const state = loop.running ? 'running' : n === 0 ? 'raw' : n < STEPS ? 'paused' : 'done';
    const fresh = paintNames();
    paintNumbers();
    paintTable();
    amount.set(pairs.length.toLocaleString('en-IN'));
    title.textContent = { raw: 'Model ने अभी कुछ नहीं सीखा', running: 'Model सीख रहा है', paused: 'Model ने थोड़ा सीखा है', done: 'Model ने नाम बनाना सीख लिया' }[state];
    go.textContent = { raw: 'Train कीजिए', running: 'रोकिए', paused: 'आगे train कीजिए', done: 'शुरू से दोबारा' }[state];
    caption.textContent = {
      raw: () => `यह छोटा model एक-एक अक्षर चुनकर नाम बनाता है। अभी वह अक्षर यूँ ही चुनता है, इसलिए नाम बेमतलब हैं। अब इसे ${count} असली नाम पढ़ाइए: “Train कीजिए” दबाइए।`,
      running: () => 'Model देख रहा है कि असली नामों में किस अक्षर के बाद कौन-सा अक्षर आता है। Loss उसकी ग़लती का number है। देखिए, loss गिर रहा है और नाम बदल रहे हैं।',
      paused: () => `अभी ${n} कदम हुए हैं। “नए नाम बनाइए” दबाकर देखिए कि इतना सीखा हुआ model कैसे नाम बनाता है।`,
      done: () => `${fresh === slots ? `ये ${slots} नाम` : `इन ${slots} में से ${fresh} नाम`} उस list में नहीं हैं जो model ने पढ़ी थी। ये उसने खुद बनाए हैं। `
        + (count <= 40 ? `पर ${count} नामों में अगले अक्षर के विकल्प गिने-चुने हैं, इसलिए loss ${losses[n].toFixed(2)} तक गिरा और नाम भी उन्हीं टुकड़ों से बने। यानी कम loss हर बार बेहतर model की निशानी नहीं है।`
          : 'कुछ नाम अब भी अटपटे हैं, क्योंकि यह model अगला अक्षर चुनते समय सिर्फ़ एक पिछला अक्षर देखता है।'),
    }[state]();
    chart.canvas.setAttribute('aria-label', `Loss का graph: शुरू में ${losses[0].toFixed(2)}, ${n} कदम बाद ${losses[n].toFixed(2)}`);
    ghost.hidden = !before;
    if (before) ghost.textContent = `पतली धूसर रेखा: पिछली training, ${before.count} नामों पर। उसका loss ${before.losses.at(-1).toFixed(2)} तक आया था।`;
  }

  reset();
  root.append(title, caption, names,
    ctx.caption(`${LONGEST} अक्षरों पर नाम “…” लगाकर काट दिया जाता है, और ${SHORTEST} से कम अक्षर वाले नाम छोड़ दिए जाते हैं।`),
    ctx.controls(go, again, said), ctx.readouts(...[loss, steps, ...(ctx.hero ? [] : [amount])].map((r) => r.el)), chart.el, ghost,
    ctx.caption('Loss जितना कम, अगले अक्षर का अंदाज़ा उतना सही। एक कदम यानी सारे नाम एक बार पढ़कर model को थोड़ा सुधारना।' + (ctx.hero ? '' : ' एक जोड़ी यानी एक अक्षर और उसके ठीक बाद वाला अक्षर, जैसे r और a।')),
    h('table', { class: 'lab-steps' },
      h('thead', null, h('tr', null, ['कदम', 'Loss', 'Model के नाम'].map((t) => h('th', { scope: 'col', text: t })))), tbody));
  if (ctx.hero) {
    root.append(h('a', { class: 'small', href: '#lab-first-model', text: 'पूरी lab खोलिए' }));
  } else {
    const list = h('p', { class: 'lab-caption' });
    const listTitle = h('summary');
    const fillList = () => { listTitle.textContent = `Model ने जो ${count} नाम पढ़े, उन्हें देखिए`; list.textContent = NAMES.slice(0, count).map((name) => show({ name })).join(', '); };
    const howMany = ctx.slider({ id: 'lfm-count', label: 'Model कितने नाम पढ़े:', min: 10, max: NAMES.length, step: 10, value: count, oninput: (v) => { loop.stop(); reset(v); fillList(); said.textContent = ''; paint(); } });
    fillList();
    root.append(ctx.controls(howMany.el), h('details', null, listTitle, list), ctx.tryThis([
      'Train करने से पहले “नए नाम बनाइए” तीन-चार बार दबाइए। क्या एक भी नाम पढ़ने लायक बनता है?',
      'Training के बीच में “रोकिए” दबाइए और नए नाम बनाइए। फिर आगे train कीजिए। आधे सीखे और पूरे सीखे model के नामों में क्या फ़र्क़ है?',
      'पहले अंदाज़ा लगाकर लिखिए: अगर model 200 की जगह सिर्फ़ 10 नाम पढ़े, तो आख़िर का loss कम होगा या ज़्यादा? और उसके नाम कैसे होंगे? अब slider को 10 पर लाकर train कीजिए और मिलाइए।',
    ]));
  }
  paint();
}
