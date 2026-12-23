// Search over the course index and the resources. The text of the modules themselves is not searched.
import { h, clear, norm, debounce } from '../core.js';
import { course, loadResources } from '../course.js';
import { uiGet, uiSet } from '../store.js';

const MAX = 20;
// Hindi is often typed without the small dots (औजार for औज़ार, पांच for पाँच), and phone keyboards add invisible joiners.
const fold = (s) => norm(s).replace(/[\u093c\u200c\u200d]/g, '').replace(/\u0901/g, '\u0902');

/** Everything that can be found: { title, sub, href } as shown, `text` = its other searched fields, `ui` = what to
 *  remember on a click so that the page behind `href` opens at the hit. */
function entries({ index, resources }) {
  const mods = index.order.map((id) => index.modules[id]);
  const where = (m) => `${m.title} (${m.id})`;
  return {
    modules: mods.map((m) => ({
      id: m.id, title: m.title, href: `#m-${m.id}`, text: [m.id, m.tagline, m.project],
      sub: m.ready ? `${m.id}: ${m.tagline} ${m.project}` : `${m.id}, अभी लिखा नहीं गया: ${m.project}`,
    })),
    steps: mods.filter((m) => m.steps).flatMap((m) => m.steps.map(([sid, , , , title]) => (
      { title, sub: where(m), href: `#m-${m.id}-steps`, text: [], ui: { ['open:' + m.id]: sid } }))),
    glossary: index.glossary.map((g) => {
      const m = index.modules[g.m];
      return m.ready ? { title: g.t, sub: `${g.h}। ${where(m)}`, href: `#m-${g.m}-concepts-${g.c}`, text: [g.h] }
        : { title: g.t, sub: `${where(m)}, अभी लिखा नहीं गया`, href: `#m-${g.m}`, text: [g.h] };
    }),
    // To the resources page and not straight to the other site: the entry there says how to use it and what to watch out for.
    resources: (resources || []).map((r) => ({ title: r.title, sub: `${r.by}: ${r.what}`, href: '#resources', text: [r.by, r.what], ui: { resf: { q: r.title } } })),
    labs: index.labs.map((l) => ({ title: l.title, sub: l.ready ? l.what : `अभी बना नहीं: ${l.what}`, href: `#${l.id}`, text: [l.what] })),
  };
}

/** Pure. Every word of the query must occur somewhere in an entry. */
export function find(query, data) {
  const q = fold(query);
  if (!q) return [];
  const words = q.split(' ');
  const rank = (id, title) => (id === q ? 0 : title.startsWith(q) ? 1 : title.includes(q) ? 2 : 3);
  return Object.entries(entries(data)).map(([key, list]) => {
    const found = [];
    for (const { text, id, ...hit } of list) {
      const title = fold(hit.title);
      const all = [title, ...text.map(fold)].join('\n');
      if (words.every((w) => all.includes(w))) found.push({ hit, rank: rank(id, title) });
    }
    found.sort((a, b) => a.rank - b.rank); // keeps the course order within a rank
    return { key, total: found.length, hits: found.slice(0, MAX).map((x) => x.hit) };
  }).filter((g) => g.total);
}

const NAMES = { modules: 'Modules', steps: 'Modules के कदम', glossary: 'शब्दकोश', resources: 'Resources', labs: 'Labs' };

const more = (n) => `${n === 1 ? '1 नतीजा और है' : `${n} नतीजे और हैं`}। एक शब्द और जोड़िए, तो सूची छोटी हो जाएगी।`;

const group = ({ key, total, hits }) => h('section', { class: 'sec' },
  h('h2', null, NAMES[key], ' ', h('span', { class: 'muted', text: total })),
  h('ul', { class: 'hits' }, hits.map(({ title, sub, href, ui }) => h('li', null,
    h('a', { href, text: title, onclick: () => { for (const [k, v] of Object.entries(ui || {})) uiSet(k, v); } }),
    h('p', { text: sub })))),
  total > hits.length ? h('p', { class: 'small muted rest', text: more(total - hits.length) }) : null);

export function search(el) {
  let state = 'loading'; // of the resources, which arrive after the index: loading, ready or failed
  const box = h('input', { type: 'search', id: 'sr-q', autocomplete: 'off', placeholder: 'जैसे: token, Karpathy, p1m1', value: uiGet('q', ''), oninput: () => { uiSet('q', box.value); drawSoon(); } });
  const count = h('p', { class: 'small muted', id: 'sr-n', role: 'status' });
  const out = h('div', { id: 'sr-out' });

  const draw = () => {
    clear(out);
    if (!norm(box.value)) {
      count.textContent = '';
      out.append(h('p', { class: 'empty', text: 'यहाँ modules के नाम और project, लिखे जा चुके modules के कदम, शब्दकोश के शब्द, resources और labs खोजे जाते हैं। शब्द का एक हिस्सा भी काफ़ी है।' }));
      return;
    }
    const found = find(box.value, course);
    const total = found.reduce((n, g) => n + g.total, 0);
    const waiting = state === 'loading' ? 'Resources की सूची अभी load हो रही है।' : '';
    count.textContent = !total && !waiting ? 'कुछ नहीं मिला।' : [total === 1 ? 'कुल 1 नतीजा' : total ? `कुल ${total} नतीजे` : '', waiting].filter(Boolean).join('। ');
    if (state === 'failed') out.append(h('div', { class: 'note bad' }, h('p', { text: 'Resources की सूची load नहीं हुई, इसलिए नतीजों में resources नहीं हैं। Internet जाँचकर दोबारा कोशिश कीजिए।' }),
      h('button', { class: 'btn small', type: 'button', text: 'दोबारा कोशिश कीजिए', onclick: () => { box.focus(); load(); } })));
    if (!total && !waiting) out.append(h('p', { class: 'empty', text: 'शब्द का एक हिस्सा लिखकर देखिए। तकनीकी शब्द English में लिखे हैं, जैसे gradient।' }));
    out.append(...found.map(group));
  };
  const drawSoon = debounce(draw, 150);
  const load = () => {
    state = 'loading';
    draw();
    loadResources().then(() => { state = 'ready'; }, () => { state = 'failed'; }).then(draw);
  };

  clear(el).append(h('div', { class: 'page narrow' },
    h('div', { class: 'head' }, h('h1', { text: 'खोजिए' })),
    h('label', { class: 'field', for: 'sr-q' }, h('span', { text: 'क्या खोजना है' }), box),
    count, out));
  if (course.resources) state = 'ready';
  if (state === 'ready') draw(); else load();
  // Whoever opens this page wants to type. The words from last time are selected, so that new ones replace them.
  box.focus({ preventScroll: true });
  box.select();
  return () => {}; // nothing to stop: a late drawing only touches nodes that are no longer in the page
}
