// Diary: the daily note, the error log and the weekly review, and the list of everything written so far.
import { h, clear, bus, $, fmtDate, fmtWeekday, fmtMonth, toast, uid } from '../core.js';
import { course, mod, order, journalEntries, saveEntry, deleteEntry, saveOwnCard } from '../course.js';
import { uiGet, uiSet } from '../store.js';
import { confirmDialog } from '../ui/dialog.js';
import { redrawer } from '../ui/redraw.js';
import { tidy } from '../ui/seg.js';

const ENTRY_CAP = 4000; // characters in one entry, all its boxes together
export const CARD_CAP = 600; // characters on one side of a card

// Every kind is stored in the same fields. A field: [stored as, label in the form, short label in the list].
const KINDS = {
  note: { name: 'रोज़ की डायरी', hint: 'तीन छोटी lines काफ़ी हैं।', fields: [
    ['text', 'आज क्या किया, क्या समझ आया, कहाँ अटके?', '']] },
  error: { name: 'Error log', hint: 'हर ग़लती या ग़लतफ़हमी की तीन बातें। जो ग़लती बार-बार हो, सहेजने के बाद उसका card बना लीजिए।', fields: [
    ['text', 'क्या ग़लत हुआ या मैंने क्या ग़लत माना था', 'ग़लती'],
    ['cause', 'सही क्या है और ग़लती क्यों हुई', 'सही बात'],
    ['fix', 'अगली बार क्या करूँगा', 'अगली बार']] },
  weekly: { name: 'हफ़्ते का review', hint: 'हफ़्ते में एक बार। पहले बिना कुछ देखे याद कीजिए कि इस हफ़्ते क्या-क्या किया, फिर लिखिए।', fields: [
    ['text', 'इस हफ़्ते क्या बना', 'क्या बना'],
    ['cause', 'कहाँ अटका', 'कहाँ अटका'],
    ['fix', 'अगले हफ़्ते का एक लक्ष्य', 'अगला लक्ष्य']] },
};
const kindOf = (e) => KINDS[e.kind] || KINDS.note;
/** The first `n` characters, without half of a character pair at the end. */
export const cut = (s, n) => s.slice(0, n).replace(/[\uD800-\uDBFF]$/, '');

/**
 * The boxes of one kind, filled from `vals` and writing back into it. Together they hold one entry's cap; an entry
 * that is already longer (written elsewhere) keeps its text. `missing()` is true, and says so, when all are empty.
 */
function entryBoxes(kind, vals, prefix, onChange) {
  const areas = kind.fields.map(([key]) => h('textarea', { id: `${prefix}-${key}`, value: vals[key] || '', oninput: (e) => { fit(e.target); vals[key] = e.target.value; onChange(); } }));
  const total = () => areas.reduce((n, a) => n + a.value.length, 0);
  const cap = Math.max(ENTRY_CAP, total());
  const count = h('p', { class: 'small muted num', style: { margin: 0 } });
  const fit = (typed) => {
    const over = total() - cap;
    if (typed && over > 0) typed.value = cut(typed.value, typed.value.length - over);
    const sum = total();
    for (const a of areas) a.maxLength = cap - sum + a.value.length;
    count.hidden = sum < cap * 0.9;
    count.textContent = `${sum.toLocaleString('en-IN')}/${cap.toLocaleString('en-IN')} characters। एक entry में इससे ज़्यादा नहीं आता।`;
  };
  fit();
  const missing = () => {
    if (areas.some((a) => a.value.trim())) return false;
    toast('पहले कुछ लिखिए।');
    areas[0].focus();
    return true;
  };
  const read = () => Object.fromEntries(kind.fields.map(([key], i) => [key, areas[i].value.trim()]));
  return { missing, read, els: [kind.fields.map(([, label], i) => h('label', { class: 'field', for: areas[i].id }, h('span', { text: label }), areas[i])), count] };
}

const SIDES = { front: ['सामने', 'सवाल (एक ही बात पूछिए)'], back: ['पीछे', 'जवाब (छोटा)'] };
/**
 * One side of an own card: { area, els }. Near the cap it shows the count. `full` is the text the side was filled
 * from; while the box holds only the first part of it, the count also says that the rest was cut off.
 */
export function cardSide(side, id, value, onInput, full = '') {
  const [label, hint] = SIDES[side];
  const start = cut(full, CARD_CAP);
  const count = h('p', { class: 'small muted num', id: id + '-n', style: { margin: 0 } });
  const area = h('textarea', { id, rows: '2', maxlength: String(CARD_CAP), 'aria-describedby': count.id, placeholder: hint, value, oninput: () => { say(); onInput(area.value); } });
  const say = () => {
    const n = area.value.length;
    const lost = full.length > CARD_CAP && area.value === start;
    count.hidden = n < CARD_CAP * 0.9 && !lost;
    count.textContent = count.hidden ? '' : `${n}/${CARD_CAP} characters।${lost ? ' Entry इससे लंबी थी, इसलिए आगे का हिस्सा यहाँ कट गया। इसे छोटा करके लिखिए।' : ' Card के एक हिस्से में इससे ज़्यादा नहीं आता।'}`;
  };
  say();
  return { area, els: [h('label', { class: 'field', for: id }, h('span', { text: label }), area), count] };
}

function modulePicker(id, vals, onChange) {
  return h('label', { class: 'field', for: id }, h('span', { text: 'Module (ज़रूरी नहीं)' }),
    h('select', { id, value: vals.mod || '', onchange: (e) => { vals.mod = e.target.value; onChange(); } },
      h('option', { value: '', text: 'किसी module से जुड़ी नहीं' }),
      course.index.phases.map((p) => h('optgroup', { label: `Phase ${p.n}: ${p.title}` }, p.mods.map((m) => h('option', { value: m, text: mod(m).title }))))));
}

export function journal(el) {
  // Unsent text: { note: {…}, error: {…}, weekly: {…}, open: { <entry id>: {…} } }. Each kind has its own draft, so
  // changing the kind loses nothing; `open` holds the entries whose edit or card form is open. Each part has its own
  // ui key and is written only when it changes here: another tab may hold a text that this one has never seen.
  const draft = Object.fromEntries([...Object.keys(KINDS), 'open'].map((part) => [part, { ...uiGet('draft:jn:' + part, {}) }]));
  const known = new Set(journalEntries().map((e) => e.id));
  for (const id of Object.keys(draft.open)) if (!known.has(id)) delete draft.open[id]; // deleted on another device meanwhile
  const typed = (name) => KINDS[name].fields.some(([key]) => draft[name][key]);
  const keep = (name) => uiSet('draft:jn:' + name, typed(name) ? draft[name] : '');
  const keepOpen = () => uiSet('draft:jn:open', Object.keys(draft.open).length ? draft.open : '');

  // The kind: the one asked for from elsewhere, else the one of the last visit, else one with unsent text. It is kept
  // at once, since a reload must not lose it. Leaving the page with nothing written in it ends it.
  let kindNow = 'note';
  const setKind = (name) => { kindNow = name; uiSet('jkind', name === 'note' ? '' : name); };
  const asked = uiGet('jform');
  uiSet('jform', ''); // for this visit only
  if (KINDS[asked]) setKind(asked);
  else kindNow = KINDS[uiGet('jkind')] ? uiGet('jkind') : Object.keys(KINDS).find(typed) || 'note';
  const filter = { kind: '', mod: '' };
  const form = h('div', { class: 'form' });
  const list = h('section', { class: 'sec' });

  const drawForm = () => {
    const name = kindNow;
    const kind = KINDS[name];
    const vals = draft[name];
    const kept = () => keep(name);
    const boxes = entryBoxes(kind, vals, 'jn', kept);
    const save = () => {
      if (boxes.missing()) return;
      const made = { kind: name, mod: vals.mod || '', ...boxes.read() };
      // The draft goes first: saving redraws, and what is still in it would come back into the box (V1).
      draft[name] = {};
      kept();
      filter.kind = filter.mod = ''; // the new entry must be seen
      saveEntry(made);
      drawForm();
      drawList();
      $('#jn-save').focus({ preventScroll: true });
      toast('डायरी में सहेज लिया।');
    };
    clear(form).append(
      h('div', null, tidy(h('div', { class: 'seg', role: 'group', 'aria-label': 'क्या लिखना है' }, Object.entries(KINDS).map(([key, k]) => h('button', { type: 'button', id: 'jn-k-' + key, 'aria-pressed': String(key === name), text: k.name, onclick: () => {
        setKind(key);
        drawForm();
        $('#jn-k-' + key).focus();
      } }))))),
      h('p', { class: 'muted', style: { margin: 0 }, text: kind.hint }),
      ...boxes.els.flat(),
      modulePicker('jn-mod', vals, kept),
      h('div', null, h('button', { class: 'btn primary', type: 'button', id: 'jn-save', text: 'डायरी में सहेजिए', onclick: save })));
  };

  // ---------- one entry: as text, with its edit form, or with its card form ----------
  const close = (e) => { delete draft.open[e.id]; keepOpen(); };
  const focusOn = (id) => { const x = document.getElementById(id); if (x) x.focus({ preventScroll: true }); };

  const editForm = (e) => {
    const vals = draft.open[e.id];
    const boxes = entryBoxes(kindOf(e), vals, 'je-' + e.id, keepOpen);
    const leave = () => { drawList(); focusOn('jb-edit-' + e.id); };
    return h('div', { class: 'form' }, boxes.els, modulePicker(`je-${e.id}-mod`, vals, keepOpen),
      h('div', { class: 'row' },
        h('button', { class: 'btn small primary', type: 'button', id: `je-${e.id}-save`, text: 'बदलाव सहेजिए', onclick: () => {
          if (boxes.missing()) return;
          close(e);
          saveEntry({ ...e, mod: vals.mod || '', ...boxes.read() });
          leave();
          toast('बदलाव सहेज लिया।');
        } }),
        h('button', { class: 'btn small quiet', type: 'button', id: `je-${e.id}-cancel`, text: 'रहने दीजिए', onclick: () => { close(e); leave(); } })));
  };

  const sides = (e) => ({ front: e.text, back: e.cause || e.fix });
  const cardForm = (e) => {
    const vals = draft.open[e.id];
    const side = (key, full) => cardSide(key, `jc-${e.id}-${key}`, vals[key], (v) => { vals[key] = v; keepOpen(); }, full).els;
    const leave = () => { close(e); drawList(); focusOn('jb-card-' + e.id); };
    return h('div', { class: 'form' },
      h('p', { class: 'small muted', style: { margin: 0 }, text: 'सामने वाली बात को सवाल में बदलिए और जवाब छोटा रखिए। एक card में एक ही बात।' }),
      side('front', sides(e).front), side('back', sides(e).back),
      h('div', { class: 'row' },
        h('button', { class: 'btn small primary', type: 'button', id: `jc-${e.id}-save`, text: 'Card सहेजिए', onclick: () => {
          const [front, back] = [vals.front, vals.back].map((s) => cut(s, CARD_CAP).trim());
          if (!front || !back) { toast('सवाल और जवाब दोनों लिखिए।'); return; }
          saveOwnCard(uid(), front, back, e.mod);
          leave();
          toast('Card बन गया; यह Revision में आएगा।');
        } }),
        h('button', { class: 'btn small quiet', type: 'button', id: `jc-${e.id}-cancel`, text: 'रहने दीजिए', onclick: leave })));
  };

  const remove = async (e) => {
    const yes = await confirmDialog({ title: 'यह entry हटाएँ?', body: `${fmtDate(e.day)} की यह entry डायरी से हट जाएगी और वापस नहीं आएगी।`, okLabel: 'हटा दीजिए', danger: true });
    if (!yes) return;
    deleteEntry(e);
    drawList();
    focusOn('jn-list');
    toast('Entry हटा दी।');
  };

  const entryItem = (e) => {
    const kind = kindOf(e);
    const open = draft.open[e.id];
    const show = (as, vals, box) => { draft.open[e.id] = { as, ...vals }; drawList(); focusOn(box); };
    const button = (name, text, onclick) => h('button', { class: 'btn small quiet', type: 'button', id: `jb-${name}-${e.id}`, 'aria-describedby': 'jw-' + e.id, text, onclick });
    const parts = kind.fields.filter(([key]) => e[key]);
    return h('li', { 'data-id': e.id },
      h('div', { class: 'when', id: 'jw-' + e.id }, h('span', { text: `${fmtWeekday(e.day)}, ${fmtDate(e.day)}` }), h('span', { class: 'chip', text: kind.name }), mod(e.mod) ? h('a', { href: '#m-' + e.mod, text: mod(e.mod).title }) : null),
      open && open.as === 'edit' ? editForm(e) : [
        kind.fields.length === 1 ? h('p', { class: 'txt', text: e.text }) : h('dl', { class: 'err' }, parts.map(([key, , short]) => [h('dt', { text: short }), h('dd', { text: e[key] })])),
        open ? cardForm(e) : h('div', { class: 'row' },
          e.kind === 'error' ? button('card', 'इसे card बनाइए', () => show('card', { front: cut(sides(e).front, CARD_CAP), back: cut(sides(e).back, CARD_CAP) }, `jc-${e.id}-front`)) : null,
          button('edit', 'बदलिए', () => show('edit', { text: e.text, cause: e.cause, fix: e.fix, mod: e.mod }, `je-${e.id}-text`)),
          button('del', 'हटाइए', () => remove(e)))]);
  };

  // ---------- the list ----------
  const filters = (all) => {
    const used = new Set(all.map((e) => e.mod));
    const pick = (id, label, key, options) => h('label', { class: 'field', for: id }, h('span', { text: label }),
      h('select', { id, value: filter[key], onchange: (e) => { filter[key] = e.target.value; drawList(); focusOn(id); } }, h('option', { value: '', text: 'सब' }), options.map(([value, text]) => h('option', { value, text }))));
    return h('div', { class: 'filters' },
      pick('jn-fk', 'क्या दिखाएँ', 'kind', Object.entries(KINDS).map(([key, k]) => [key, k.name])),
      used.size > 1 || !used.has('') ? pick('jn-fm', 'Module', 'mod', order().filter((id) => used.has(id)).map((id) => [id, mod(id).title])) : null);
  };
  const drawList = () => {
    const all = journalEntries();
    if (!all.some((e) => e.mod === filter.mod)) filter.mod = ''; // the last entry of that module is gone
    const shown = all.filter((e) => (!filter.kind || e.kind === filter.kind) && (!filter.mod || e.mod === filter.mod));
    const months = new Map();
    for (const e of shown) { const m = e.day.slice(0, 7); (months.get(m) || months.set(m, []).get(m)).push(e); }
    clear(list).append(
      h('h2', { id: 'jn-list', tabindex: '-1', text: 'अब तक का लिखा हुआ' }),
      all.length ? filters(all) : h('p', { class: 'empty', text: 'अभी डायरी ख़ाली है। ऊपर लिखकर सहेजिए; आपका लिखा यहाँ महीने के हिसाब से दिखेगा।' }),
      ...[...months].flatMap(([m, entries]) => [h('h3', { class: 'sub', text: fmtMonth(m + '-01') }), h('ul', { class: 'entries' }, entries.map(entryItem))]));
    if (all.length && !shown.length) {
      list.append(h('div', { class: 'empty' }, h('p', { text: 'इस चुनाव में कुछ नहीं मिला।' }),
        h('button', { class: 'btn small', type: 'button', text: 'सब दिखाइए', onclick: () => { filter.kind = filter.mod = ''; drawList(); focusOn('jn-fk'); } })));
    }
  };

  drawForm();
  drawList();
  clear(el).append(h('div', { class: 'page narrow' },
    h('div', { class: 'head' }, h('div', { class: 'fill' }), h('h1', { text: 'डायरी' }),
      h('p', { class: 'lede', text: 'रोज़ की तीन lines, ग़लतियों का हिसाब और हफ़्ते का review। अपने शब्दों में लिखी बात ज़्यादा देर याद रहती है।' })),
    form, list));
  // A change from another tab or device. The form is never touched, nor the list while something in it is being typed.
  const redraw = redrawer(list, drawList);
  const off = bus.on('data', (id) => { if (id === '*' || id.startsWith('journal-')) redraw.ask(); });
  return () => { off(); redraw.stop(); if (!typed(kindNow)) setKind('note'); };
}
