// Start page: what the course is, the five-step loop, the path, and an honest timeline.
import { h, clear, dayKey, fmtSpan, fmtMonth, fmtDate, fmtHours, bus } from '../core.js';
import { course, STAGES, settings, setSettings, forecast, remaining, mod } from '../course.js';
import { uiGet, uiSet } from '../store.js';
import { mountLab } from '../labs/kit.js';
import { openModal } from '../ui/dialog.js';
import { tidy } from '../ui/seg.js';

export function seg(id, label, options, value, onPick) {
  const wrap = h('div', { class: 'field' }, h('span', { id: id + '-l', text: label }));
  const group = h('div', { class: 'seg', role: 'group', 'aria-labelledby': id + '-l' });
  for (const [v, text] of options) {
    group.append(h('button', { type: 'button', id: `${id}-${v}`, 'aria-pressed': String(v === value), text, onclick: () => { for (const b of group.children) b.setAttribute('aria-pressed', String(b.id === `${id}-${v}`)); onPick(v); } }));
  }
  wrap.append(tidy(group));
  return wrap;
}

export const MIN_OPTS = [[30, '30 मिनट'], [45, '45 मिनट'], [60, '1 घंटा'], [90, '1.5 घंटे'], [120, '2 घंटे']];
export const DAY_OPTS = [[5, '5 दिन'], [6, '6 दिन'], [7, '7 दिन']];
export const WEEKEND_OPTS = [[0, 'नहीं'], [2, '2 घंटे'], [4, '4 घंटे'], [6, '6 घंटे']];

/** Lines of the timeline for a pace: the work still left to each milestone. `text` is what a line shows. */
export function paceLines(s) {
  const fc = forecast(s);
  const ph = (id) => course.index.phases.find((p) => p.id === id);
  const row = (label, n) => {
    const upto = course.index.phases.filter((p) => p.n <= n);
    const ids = upto.flatMap((p) => p.mods);
    const last = upto.map((p) => fc.phases[p.id]).reduce((x, y) => (y.day > x.day ? y : x));
    const done = ids.every((id) => !remaining(id));
    return { label, hours: ids.reduce((sum, id) => sum + mod(id).hours, 0), weeks: last.weeks, by: fmtMonth(last.day), text: done ? 'पूरा हो चुका' : fmtSpan(last.weeks) };
  };
  return {
    perWeek: fc.perWeek,
    rows: [
      row(`पहला अपना classifier (Phase ${ph('p1').n} तक)`, 1),
      row(`Neural network अंदर से (Phase ${ph('p3').n} तक)`, 3),
      row(`अपना GPT, खाली notebook से (Phase ${ph('p4').n} तक)`, 4),
      row(`Agency के लिए AI (Phase ${ph('p5').n} तक)`, 5),
      row('पूरा course, research की गहराई तक', Infinity),
    ],
  };
}

/** What was chosen in the calculator of the start page: a first guess. Once settings are saved they alone count. */
const guess = () => (settings().onboarded ? {} : uiGet('pace', {}));

function paceBlock() {
  const s = { ...settings(), ...guess() };
  const out = h('ul', { class: 'pace-out' });
  const note = h('p', { class: 'small muted' });
  const draw = () => {
    const p = paceLines(s);
    clear(out);
    for (const r of p.rows) out.append(h('li', null, h('span', { text: r.label }), h('b', { text: r.text })));
    note.textContent = `इस रफ़्तार से modules के काम का समय: हफ़्ते में लगभग ${fmtHours(Math.round((p.perWeek / 60) * 10) / 10)}। रोज़ के 15 मिनट (cards और डायरी) और हफ़्ते में एक बार के 30 मिनट (review) इससे अलग हैं। हर पड़ाव में projects दोबारा बनाने और एक हफ़्ते बाद वाले quiz का समय भी जुड़ा है।`;
  };
  const pick = (k) => (v) => { s[k] = v; uiSet('pace', { minutes: s.minutes, days: s.days, weekend: s.weekend }); draw(); };
  draw();
  return h('div', { class: 'pace' },
    h('div', { class: 'form' },
      seg('pace-min', 'रोज़ कितना समय', MIN_OPTS, s.minutes, pick('minutes')),
      seg('pace-days', 'हफ़्ते में कितने दिन', DAY_OPTS, s.days, pick('days')),
      seg('pace-wk', 'Weekend पर अलग से लंबा समय', WEEKEND_OPTS, s.weekend, pick('weekend')),
      note),
    out);
}

export function openOnboarding() {
  const cur = settings();
  const s = { minutes: cur.minutes, days: cur.days, weekend: cur.weekend, start: cur.start || dayKey(), ...guess() };
  const save = () => {
    // Only what this dialog asks: every setting handed over is stamped as changed now, and wins on every device.
    setSettings({ minutes: s.minutes, days: s.days, weekend: s.weekend, start: s.start, onboarded: 1 });
    close();
    if (location.hash !== '#today') { location.hash = '#today'; return; }
    bus.emit('data', 'meta');
    const stays = document.getElementById('td-short'); // the button that opened the dialog is gone from Today now
    if (stays) stays.focus({ preventScroll: true });
  };
  const date = h('input', { type: 'date', id: 'ob-start', value: s.start, oninput: (e) => { s.start = e.target.value || dayKey(); } });
  const dialog = h('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ob-h' },
    h('h2', { id: 'ob-h', text: 'अपनी रफ़्तार चुनिए' }),
    h('p', { class: 'muted', text: 'इसी से रोज़ का काम और पूरे course की तारीख़ें बनती हैं। यह बाद में Settings से कभी भी बदल सकते हैं।' }),
    h('div', { class: 'form' },
      seg('ob-min', 'रोज़ कितना समय', MIN_OPTS, s.minutes, (v) => { s.minutes = v; }),
      seg('ob-days', 'हफ़्ते में कितने दिन', DAY_OPTS, s.days, (v) => { s.days = v; }),
      seg('ob-wk', 'Weekend पर अलग से लंबा समय', WEEKEND_OPTS, s.weekend, (v) => { s.weekend = v; }),
      h('label', { class: 'field' }, h('span', { text: 'किस दिन से शुरू' }), date),
      h('div', { class: 'row' },
        h('button', { class: 'btn primary', type: 'button', text: 'आज का काम देखिए', onclick: save }),
        h('button', { class: 'btn quiet', type: 'button', text: 'अभी नहीं', onclick: () => close() }))));
  const close = openModal(dialog);
}

export function home(el) {
  const ix = course.index;
  const t = ix.totals;
  const started = settings().onboarded;
  const lab = ix.labs.find((l) => l.id === 'lab-first-model');
  const labSlot = lab && lab.ready ? h('div', { class: 'hero-lab' }) : null;
  const labsReady = ix.labs.filter((l) => l.ready).length;
  const facts = h('ul', { class: 'facts' },
    h('li', null, h('b', { class: 'num', text: String(t.modules) }), h('span', { text: `modules, ${ix.phases.length} phases में` })),
    h('li', null, h('b', { class: 'num', text: String(t.coreHours) }), h('span', { text: 'घंटे में अपना GPT (Phase 0 से 4)' })),
    h('li', null, h('b', { class: 'num', text: String(t.hours) }), h('span', { text: 'घंटे का पूरा रास्ता' })),
    h('li', null, h('b', { class: 'num', text: String(ix.labs.length) }), h('span', { text: 'labs, जिनमें model को छूकर देख सकते हैं' })));
  const page = h('div', { class: 'page' },
    h('section', { class: labSlot ? 'hero' : 'hero solo' },
      h('div', { class: 'hero-text' },
        h('h1', null, h('span', { text: 'पहले बनाइए,' }), ' ', h('span', { text: 'फिर समझिए।' })),
        h('p', { class: 'lede' }, 'AI साधना एक top-down course है। हर module में आप पहले एक ', h('b', { text: 'चलता हुआ model' }), ' बनाते हैं, फिर उसे खोलकर समझते हैं, और आख़िर में ख़ाली पन्ने या ख़ाली notebook से खुद दोबारा बनाते हैं। शून्य से शुरू, अपने GPT तक, और उसके आगे।'),
        h('div', { class: 'row' },
          started ? h('a', { class: 'btn primary', href: '#today', text: 'आज का काम खोलिए' }) : h('button', { class: 'btn primary', type: 'button', text: 'आज से शुरू कीजिए', onclick: openOnboarding }),
          h('a', { class: 'btn', href: '#roadmap', text: 'पूरा Roadmap देखिए' }))),
      labSlot,
      facts),

    h('section', { class: 'sec' },
      h('h2', { text: 'हर module के पाँच कदम' }),
      h('ol', { class: 'loop' }, STAGES.map((s) => h('li', null, h('b', { text: s.name }), h('span', { text: s.what })))),
      h('p', { class: 'small muted', style: { 'margin-top': '14px', 'max-width': '68ch' }, text: 'यही क्रम पूरे course में चलता है। Video कुल समय के एक-तिहाई से ज़्यादा नहीं; बाक़ी समय आप खुद type करते, बदलते और बनाते हैं।' })),

    h('section', { class: 'sec' },
      h('h2', { text: 'रास्ता: आठ phases, हर एक का सबूत' }),
      h('ul', { class: 'pace-out' }, ix.phases.map((p) => h('li', null,
        h('span', null, h('b', { text: `${p.n}. ${p.title}` }), h('span', { class: 'muted', text: `  ${p.sub}` }), h('br'), h('span', { class: 'small muted', text: `सबूत: ${p.proof}` })),
        h('b', { text: fmtHours(p.hours) })))),
      h('p', { style: { 'margin-top': '14px' } }, h('a', { href: '#roadmap', text: 'हर module खोलकर देखिए' }))),

    h('section', { class: 'sec' },
      h('h2', { text: 'कितना समय लगेगा, सीधी बात' }),
      h('p', { class: 'md', text: 'यह course छोटा नहीं है, और इसे छोटा बताना बेईमानी होगी। नीचे अपनी रफ़्तार बदलकर देखिए कि कौन-सा पड़ाव कब आएगा।' }),
      paceBlock()),

    h('section', { class: 'sec' },
      h('h2', { text: 'याद कैसे रहेगा' }),
      h('ul', { class: 'md' },
        h('li', { text: 'हर दिन के पहले 10 मिनट Revision: cards ठीक उस दिन लौटते हैं जब आप उन्हें भूलने वाले होते हैं।' }),
        h('li', { text: 'हर project ख़ाली पन्ने या ख़ाली notebook से दोबारा: 2 दिन, 1 हफ़्ते, 1 महीने और 3 महीने बाद।' }),
        h('li', { text: 'हर module का quiz एक हफ़्ते बाद फिर आता है, बिना notes और बिना AI के।' }),
        h('li', { text: 'AI tutor सिर्फ़ इशारा देता है, हल नहीं; हर line आप खुद type करते हैं।' })),
      h('p', null, h('a', { href: '#method', text: 'इस तरीके के पीछे का शोध पढ़िए' }))),

    h('p', { class: 'small muted', style: { 'margin-top': '48px' }, text: (t.ready < t.modules || labsReady < ix.labs.length ? `अभी ${t.modules} में से ${t.ready} modules और ${ix.labs.length} में से ${labsReady} labs इस site पर हैं; बाक़ी phase-दर-phase जुड़ रहे हैं। ` : '') + `पिछला update: ${fmtDate(ix.built)}` }));
  clear(el).append(page);
  let stop = null;
  if (labSlot) mountLab('lab-first-model', labSlot, { hero: true, ready: lab.ready }).then((s) => { stop = s; }).catch(() => {});
  return () => { if (stop) stop(); };
}
