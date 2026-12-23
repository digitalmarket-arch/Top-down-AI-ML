// The library: resources, glossary, the list of labs, and the page of one lab.
import { h, clear, bus, icon, norm, toast, copyText, fmtMin, fmtDate } from '../core.js';
import { course, mod, loadResources, currentModule } from '../course.js';
import { uiGet, uiSet } from '../store.js';
import { inline } from '../md.js';
import { mountLab } from '../labs/kit.js';
import { LANG } from './module.js';

// In the order of docs/resources.md.
const CATS = {
  hinglish: 'Hinglish और Hindi के मुख्य स्रोत', python: 'Python और data के औज़ार', core: 'Machine learning और deep learning की रीढ़', maths: 'गणित',
  data: 'Datasets', llm: 'Language models और LLM applications', vision: 'Vision और image generation', research: 'Research की गहराई',
  tools: 'Tools, compute और AI tutors', science: 'सीखने का विज्ञान', community: 'Community और जवाबदेही',
};
const COST = { free: 'Free', freemium: 'कुछ हिस्सा paid', paid: 'Paid' };
const TIER = { S: 'S: course की रीढ़', A: 'A: मज़बूत सहारा', B: 'B: वैकल्पिक' };

const head = (title, lede, ...more) => h('div', { class: 'head' }, h('h1', { text: title }), h('p', { class: 'lede', text: lede }), more);
const finds = (text, query) => norm(query).split(' ').every((word) => text.includes(word));
/** Modules by name; the code after it is for those who know it. */
const modList = (ids, cls) => h('ul', { class: cls }, ids.map((id) => h('li', null, h('a', { href: `#m-${id}`, text: mod(id).title }), ' ', h('span', { class: 'mono muted', text: id }))));

// ---------- resources ----------
const PAD = 35; // above and below an entry, see .res in app.css

/** The words to search for, with a Copy button. When the browser refuses to copy, they are selected for the learner. */
function searchPhrase(lead, text) {
  const words = h('span', { class: 'phrase', text });
  const btn = h('button', { class: 'btn small quiet', type: 'button', 'aria-label': `Copy: ${text}`, text: 'Copy', onclick: async () => {
    const done = await copyText(text);
    btn.focus({ preventScroll: true }); // copyText's second way borrows the focus
    if (!done) getSelection().selectAllChildren(words);
    toast(done ? 'Copy हो गया' : 'Copy नहीं हो सका। शब्द चुन दिए हैं; उन्हें हाथ से copy कीजिए।', done ? 2600 : 6000);
  } });
  return h('div', { class: 'row small muted' }, h('span', null, lead, ' ', words), btn);
}

const linkState = (r) => (r.checked ? `Link का पता जाँचा गया: ${fmtDate(r.checked)}` : r.seen ? 'Search में दिखा था; link का पता अभी जाँचा नहीं गया' : 'Link अभी जाँचा नहीं गया');
const labelled = (label, text, cls) => (text ? h('p', { class: cls }, h('b', { text: label + ': ' }), text) : null);

function resource(r) {
  return h('article', { class: 'res', 'data-id': r.id },
    h('div', null,
      h('h3', { text: r.title }),
      h('div', { class: 'by', text: r.by }),
      h('div', { class: 'tags' },
        h('span', { class: 'tier', 'data-t': r.tier }, h('span', { class: 'sr', text: 'दर्जा ' }), r.tier),
        h('span', { class: 'chip', text: LANG[r.lang] || r.lang }),
        h('span', { class: 'chip' + (r.cost === 'free' ? '' : ' warn'), text: COST[r.cost] || r.cost }),
        r.hours ? h('span', { class: 'chip', text: `लगभग ${fmtMin(r.hours * 60)}` }) : null),
      r.draft ? h('p', { class: 'cav', text: 'इसका विवरण अभी English में है।' }) : null,
      h('p', { text: r.what }),
      // Closed at first, so that the list can be scanned on a phone.
      h('details', null, h('summary', null, 'और पढ़िए', h('span', { class: 'sr', text: `: ${r.title}` })),
        labelled('कैसे इस्तेमाल करें', r.use),
        labelled('ध्यान रखें', r.caveat, 'cav'),
        r.cost === 'free' ? null : labelled('खर्च', r.costNote, 'cav'),
        h('p', { class: 'cav' }, h('b', { text: 'Modules: ' }), r.mods.length ? null : 'किसी module में ज़रूरी नहीं; वैकल्पिक है'),
        r.mods.length ? modList(r.mods, 'modlist') : null)),
    r.url ? h('div', { class: 'act' }, h('a', { class: 'btn small', href: r.url, target: '_blank', rel: 'noopener', 'aria-label': `खोलिए: ${r.title} (नए tab में)` }, 'खोलिए', icon('ext', 15))) : null,
    h('div', { class: 'src' },
      h('div', { class: 'small muted', text: linkState(r) }),
      searchPhrase(r.url ? 'न खुले तो यह खोजिए:' : 'इसका पक्का link अभी नहीं है। यह खोजिए:', r.search)));
}

/**
 * The heights of the entries (without padding) as the learner left them, for one width of the list. app.css lays out
 * only the entries near the screen and guesses the others; with these heights the list is as long as before, so an old
 * scroll position shows the same entry.
 */
const left = { width: 0, heights: new Map() };

export async function resources(el) {
  const at = location.hash;
  const list = await loadResources();
  if (location.hash !== at) return null;

  const none = { q: '', cat: '', lang: '', cost: '', tier: '', now: false };
  const f = { ...none, ...uiGet('resf', {}) };
  const groups = Object.entries(CATS).map(([cat, title]) => {
    const rows = list.filter((r) => r.cat === cat)
      .sort((a, b) => 'SAB'.indexOf(a.tier) - 'SAB'.indexOf(b.tier)) // sort keeps the file's order within a tier
      .map((r) => ({ r, el: resource(r), text: norm([r.title, r.by, r.what, r.use].join(' ')) }));
    return { rows, el: h('section', { class: 'sec' }, h('h2', { text: title }), rows.map((x) => x.el)) };
  });

  const q = h('input', { type: 'search', id: 'rs-q', autocomplete: 'off', placeholder: 'जैसे: pandas, Karpathy', oninput: () => { f.q = q.value; changed(); } });
  const pick = (key, label, all, options) => h('label', { class: 'field', for: `rs-${key}` }, h('span', { text: label }),
    h('select', { id: `rs-${key}`, onchange: (e) => { f[key] = e.target.value; changed(); } },
      h('option', { value: '', text: all }), Object.entries(options).map(([v, text]) => h('option', { value: v, text }))));
  const now = h('input', { type: 'checkbox', class: 'check', id: 'rs-now', onchange: () => { f.now = now.checked; changed(); } });
  const nowText = h('span');
  // Folded away on a phone, so that the list starts on the first screen; on a wide screen app.css hides the summary.
  const more = h('details', { class: 'more' }, h('summary', { text: 'और छाँटिए' }),
    h('div', { class: 'picks' },
      pick('cat', 'विषय', 'सभी', CATS), pick('lang', 'भाषा', 'सभी', LANG), pick('cost', 'खर्च', 'सभी', COST), pick('tier', 'दर्जा', 'सभी', TIER),
      h('label', { class: 'row small', for: 'rs-now' }, now, nowText)));
  more.open = matchMedia('(min-width: 701px)').matches || ['cat', 'lang', 'cost', 'tier', 'now'].some((k) => f[k]);
  const filters = h('div', { class: 'filters' },
    h('label', { class: 'field wide', for: 'rs-q' }, h('span', { text: 'नाम, लेखक या विषय' }), q),
    more,
    h('details', { class: 'tiernote small' }, h('summary', { text: 'दर्जे और जाँच का मतलब' }),
      h('p', { text: 'दर्जा S: course की रीढ़। A: मज़बूत सहारा। B: वैकल्पिक या ख़ास ज़रूरत के लिए। "Link का पता जाँचा गया" का मतलब है कि उस दिन web search में यही पता इसी नाम के साथ दिखा था; हर page खोलकर नहीं देखा गया।' })));
  const count = h('span', { id: 'rs-n', role: 'status' });
  const reset = h('button', { class: 'btn small quiet', id: 'rs-clear', type: 'button', text: 'सारे filters हटाइए', onclick: () => { Object.assign(f, none); fill(); changed(); q.focus(); } });
  const empty = h('p', { class: 'empty', text: 'इन filters से कोई resource नहीं मिला। कोई एक filter हटाकर देखिए।' });

  const fill = () => {
    q.value = f.q;
    now.checked = f.now;
    for (const key of ['cat', 'lang', 'cost', 'tier']) filters.querySelector(`#rs-${key}`).value = f[key];
  };
  const apply = () => {
    const cur = currentModule();
    const some = Object.values(f).some(Boolean);
    let n = 0;
    for (const g of groups) {
      let inGroup = 0;
      for (const x of g.rows) {
        const show = ['cat', 'lang', 'cost', 'tier'].every((k) => !f[k] || x.r[k] === f[k]) && (!f.now || x.r.mods.includes(cur)) && finds(x.text, f.q);
        x.el.hidden = !show;
        if (show) inGroup++;
      }
      g.el.hidden = !inGroup;
      n += inGroup;
    }
    nowText.textContent = `सिर्फ़ मेरे अभी के module के: ${mod(cur).title} (${cur})`;
    count.textContent = some ? `${list.length} में से ${n} resources` : `कुल ${n} resources`;
    reset.hidden = !some;
    empty.hidden = n > 0;
  };
  const changed = () => { uiSet('resf', Object.values(f).some(Boolean) ? { ...f } : ''); apply(); };
  fill();
  apply();
  clear(el).append(h('div', { class: 'page' },
    head('Resources', 'इस course के लिए चुने हुए videos, किताबें, tools और datasets। पूरी सूची देखना ज़रूरी नहीं; जब कोई module इनमें से कुछ माँगे, तब उसे खोलिए।'),
    filters,
    h('div', { class: 'row small' }, count, reset),
    empty, groups.map((g) => g.el)));
  const rows = groups.flatMap((g) => g.rows);
  if (left.width === el.clientWidth) for (const { r, el: row } of rows) if (left.heights.has(r.id)) row.style.setProperty('contain-intrinsic-height', `auto ${left.heights.get(r.id)}px`);
  const off = bus.on('data', (id) => { if (id === '*' || id.startsWith('prog-')) apply(); }); // the current module may have changed
  return () => {
    off();
    left.width = el.clientWidth;
    left.heights = new Map(rows.filter((x) => x.el.offsetHeight).map((x) => [x.r.id, x.el.offsetHeight - PAD]));
  };
}

// ---------- glossary ----------
export function glossary(el) {
  const entry = (g) => {
    const m = mod(g.m);
    return h('li', null, h('b', { text: g.t }), g.h ? h('span', { class: 'hi', text: g.h }) : null,
      g.o ? inline(g.o, h('p')) : null,
      m.ready ? h('p', { class: 'where' }, h('a', { href: `#m-${g.m}-concepts${g.c ? '-' + g.c : ''}`, text: m.title }))
        : h('p', { class: 'where', text: `${m.title} (${g.m}), अभी लिखा नहीं गया` }));
  };
  const letters = new Map();
  for (const g of [...course.index.glossary].sort((a, b) => a.t.localeCompare(b.t, 'en', { sensitivity: 'base' }))) {
    const letter = g.t[0].toUpperCase();
    if (!letters.has(letter)) letters.set(letter, []);
    letters.get(letter).push({ el: entry(g), text: norm([g.t, g.h, g.o].join(' ')) });
  }
  const groups = [...letters].map(([letter, rows]) => {
    const title = h('h2', { class: 'gloss-letter', tabindex: '-1', text: letter });
    // Not a link: every hash is a route.
    const btn = h('button', { type: 'button', text: letter, onclick: () => { title.scrollIntoView({ block: 'start' }); title.focus({ preventScroll: true }); } });
    return { rows, btn, el: h('section', null, title, h('ul', { class: 'gloss' }, rows.map((x) => x.el))) };
  });

  // A half hidden letter that the keyboard reaches comes to the middle of the row; under a press nothing moves.
  const onfocusin = ({ currentTarget: row, target: b }) => { if (b.matches(':focus-visible')) row.scrollLeft = b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2; };
  const total = course.index.glossary.length;
  const q = h('input', { type: 'search', id: 'gl-q', autocomplete: 'off', placeholder: 'जैसे: gradient', oninput: () => apply() });
  const count = h('p', { class: 'small', id: 'gl-n', role: 'status' });
  const empty = h('p', { class: 'empty', text: 'यह शब्द यहाँ नहीं मिला। शब्द का एक हिस्सा लिखकर देखिए।' });
  const apply = () => {
    let n = 0;
    for (const g of groups) {
      let inGroup = 0;
      for (const x of g.rows) { const show = finds(x.text, q.value); x.el.hidden = !show; if (show) inGroup++; }
      g.el.hidden = !inGroup;
      g.btn.disabled = !inGroup;
      n += inGroup;
    }
    count.textContent = n < total ? `${total} में से ${n} शब्द` : `कुल ${total} शब्द`;
    empty.hidden = n > 0;
  };
  apply();
  clear(el).append(h('div', { class: 'page' },
    head('शब्दकोश', 'Course के सारे तकनीकी शब्द एक जगह। जिस module में शब्द सिखाया जाता है, उसका नाम साथ में है; मतलब उस module के लिखे जाने पर जुड़ता है।'),
    h('div', { class: 'filters' }, h('label', { class: 'field grow', for: 'gl-q', style: { 'max-width': '520px' } }, h('span', { text: 'शब्द या उसका मतलब' }), q)),
    h('nav', { class: 'alpha', 'aria-label': 'अक्षर से शब्द तक जाइए', onfocusin }, groups.map((g) => g.btn)),
    count, empty, groups.map((g) => g.el)));
  return () => {};
}

// ---------- labs ----------
export function labs(el) {
  const all = course.index.labs;
  const ready = all.filter((l) => l.ready).length;
  const card = (l) => {
    const text = [h('b', { text: l.title }), h('p', { text: l.what })];
    return h('li', null, l.ready ? h('a', { class: 'labcard', href: `#${l.id}` }, text) : h('div', { class: 'labcard' }, text),
      l.ready ? null : h('span', { class: 'chip', text: 'अभी बना नहीं' }),
      l.mods.length ? [h('p', { class: 'where', text: 'इन modules में काम आता है:' }), modList(l.mods, 'modlist')] : null);
  };
  clear(el).append(h('div', { class: 'page' },
    head('Labs', 'Browser में ही चलने वाले छोटे प्रयोग। कोई चीज़ खिसकाइए, एक कदम चलाइए, और देखिए कि model के अंदर क्या बदलता है।',
      h('ul', { class: 'meta' }, h('li', { text: ready ? `${all.length} में से ${ready} labs तैयार हैं` : `सूची में ${all.length} labs हैं; अभी कोई तैयार नहीं है, ये एक-एक करके जुड़ेंगे` }))),
    h('ul', { class: 'labgrid' }, all.map(card))));
  return () => {};
}

export function labView(el, route) {
  const lab = course.index.labs.find((l) => l.id === route.id);
  const slot = h('div');
  clear(el).append(h('div', { class: 'page' },
    h('div', { class: 'head' }, h('p', { class: 'crumb' }, h('a', { href: '#labs', text: 'सारे labs' })), h('h1', { text: lab.title }), h('p', { class: 'lede', text: lab.what })),
    slot,
    lab.mods.length ? h('section', { class: 'sec' }, h('h2', { text: 'यह lab इन modules में काम आता है' }),
      modList(lab.mods, 'md')) : null));
  // A lab whose file arrives after the view was left is never started (see mountLab), so there is nothing to stop then.
  let stop = null;
  mountLab(lab.id, slot, { ready: lab.ready }).then((s) => { stop = s; });
  return () => { if (stop) stop(); };
}
