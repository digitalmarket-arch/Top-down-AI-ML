// One module: about, steps (the five stages), concepts, maths, quiz, cards, rebuild and checkpoint, tutor.
import { h, clear, bus, icon, fmtMin, fmtHours, fmtDate, dueLabel, dayKey, toast, uid } from '../core.js';
import { course, STAGES, KIND, STEP_TYPE, REBUILD_GAPS, mod, phaseOf, loadModule, loadResources, progress, remaining, forecast, stageProgress, stepDone, setStep, order,
  cardsOn, setCardsOn, cardState, dueDay, ownCards, saveOwnCard, deleteOwnCard, rebuilds, addRebuild, rebuildDue, checkpoint, setCheckpoint } from '../course.js';
import { uiGet, uiSet } from '../store.js';
import { md, inline } from '../md.js';
import { labOpener } from '../labs/kit.js';
import { confirmDialog } from '../ui/dialog.js';
import { commentLine } from '../ui/comment.js';
import { TWICE, keepFocus, onePress, redrawer } from '../ui/redraw.js';
import { CARD_CAP, cardSide, cut } from './journal.js';
import { renderQuiz } from './quiz.js';
import { renderTutor } from './tutor.js';

const NOTE_CAP = 1000; // characters of a rebuild note

export const LANG = { hinglish: 'Hinglish', hindi: 'Hindi', english: 'English', 'hindi-dub': 'English, Hindi audio के साथ', multi: 'कई भाषाएँ' };

export function resRow(resId, part, label = 'Resource') {
  const r = course.resMap.get(resId);
  if (!r) return h('div', { class: 'resrow' }, h('b', { text: label + ':' }), resId);
  const link = r.url ? h('a', { class: 'ext', href: r.url, target: '_blank', rel: 'noopener' }, r.title, icon('ext', 14)) : h('a', { href: '#resources', text: r.title });
  return h('div', { class: 'resrow' }, h('b', { text: label + ':' }), link, h('span', { class: 'chip', text: LANG[r.lang] || r.lang }), r.cost && r.cost !== 'free' ? h('span', { class: 'chip warn', text: r.cost === 'paid' ? 'Paid' : 'कुछ हिस्सा paid' }) : null,
    part ? h('span', { style: { 'flex-basis': '100%' } }, h('b', { text: 'कौन-सा हिस्सा: ' }), inline(part)) : null);
}
/** Put a step in view, its title first: a long step starts under the bars at the top, a short one stands in the middle. */
const bringUp = (li) => li.scrollIntoView({ block: li.offsetHeight < window.innerHeight - 200 ? 'center' : 'start', behavior: 'instant' });
const openerOf = (id) => { const l = course.index.labs.find((x) => x.id === id); return labOpener(id, l ? l.title : id, !!l && l.ready); };

/** When the learner would reach a module at this pace, and when it would be finished. */
function whenReached(id) {
  const { mods } = forecast();
  const today = dayKey();
  const from = order().slice(0, order().indexOf(id)).map((x) => mods[x].day).reduce((a, d) => (d > a ? d : a), today);
  return from === today ? 'आप यहाँ तक पहुँच चुके हैं। यह लिखा जाते ही आप इसे शुरू कर सकेंगे।'
    : `आपकी अभी की रफ़्तार से आप यहाँ लगभग ${fmtDate(from)} को पहुँचेंगे और इसे लगभग ${fmtDate(mods[id].day)} तक पूरा करेंगे।`;
}

function pendingView(el, meta) {
  const terms = course.index.glossary.filter((g) => g.m === meta.id);
  const res = (course.resources || []).filter((r) => r.mods && r.mods.includes(meta.id));
  const ph = phaseOf(meta.id);
  clear(el).append(h('div', { class: 'page' },
    h('div', { class: 'head' },
      h('p', { class: 'crumb' }, h('a', { href: '#roadmap', text: `Phase ${ph.n}: ${ph.title}` }), h('span', { class: 'mono', text: meta.id })),
      h('h1', { text: meta.title }),
      h('ul', { class: 'meta' }, h('li', null, h('b', { text: fmtHours(meta.hours) })), h('li', { text: KIND[meta.kind] }))),
    h('div', { class: 'pending-mod' },
      h('p', null, h('b', { text: 'यह module अभी लिखा नहीं गया है।' }), ` इसके कदम, quiz और cards Phase ${ph.n} के साथ लिखे जाएँगे। तब तक नीचे देखिए कि इसमें क्या बनेगा और क्या सीखेंगे।`),
      h('p', { text: whenReached(meta.id) }),
      h('h3', { class: 'sub', text: 'Project' }), h('p', { text: meta.project }),
      h('h3', { class: 'sub', text: 'इसमें ये concepts आएँगे' }),
      h('ul', { class: 'termlist' }, terms.map((t) => h('li', { class: 'chip', text: t.t }))),
      res.length ? h('h3', { class: 'sub', text: 'मुख्य resources' }) : null,
      res.length ? h('ul', { class: 'md' }, res.slice(0, 8).map((r) => h('li', null, r.url ? h('a', { href: r.url, target: '_blank', rel: 'noopener', text: r.title }) : r.title, h('span', { class: 'muted', text: `  ${r.by}` })))) : null)));
}

export async function moduleView(el, route) {
  const id = route.id;
  const meta = mod(id);
  const at = location.hash;
  if (!meta.ready) { await loadResources().catch(() => null); if (location.hash === at) pendingView(el, meta); return null; }
  const [m] = await Promise.all([loadModule(id), loadResources().catch(() => null)]);
  if (location.hash !== at) return null;

  const ph = phaseOf(id);
  const pr0 = progress(id);
  const TABS = [['about', 'सार'], ['steps', 'कदम', () => `${progress(id).done}/${progress(id).total}`], ['concepts', 'Concepts', () => m.concepts.length],
    ...(m.math.length ? [['math', 'गणित', () => m.math.length]] : []), ['quiz', 'Quiz', () => m.quiz.length], ['cards', 'Cards', () => m.cards.length], ['rebuild', 'खुद बनाओ'], ['tutor', 'गुरु से पूछो']];
  let tab = route.tab && TABS.some((t) => t[0] === route.tab) ? route.tab : uiGet('tab:' + id, pr0.done ? 'steps' : 'about');
  if (!TABS.some((t) => t[0] === tab)) tab = 'about';
  uiSet('tab:' + id, tab);
  // A tab name the module does not have: the address is corrected (V29). It changes the hash, so the router draws again.
  if (route.tab && route.tab !== tab) { location.replace(`#m-${id}-${tab}`); return null; }

  const head = h('div', { class: 'head', style: { '--p': String(pr0.p) } }, h('div', { class: 'fill' }),
    h('p', { class: 'crumb' }, h('a', { href: '#roadmap', text: `Phase ${ph.n}: ${ph.title}` }), h('span', { class: 'mono', text: id })),
    h('h1', { text: m.title }),
    h('p', { class: 'lede', text: m.tagline }),
    h('ul', { class: 'meta' }, h('li', null, h('b', { text: fmtHours(m.hours) })), h('li', { text: KIND[m.kind] }), h('li', { 'data-r': 'count' })));
  // On a phone the row is wider than the screen, and a browser leaves a half visible tab where it is.
  const tabs = h('nav', { class: 'mtabs', 'aria-label': 'Module के हिस्से', onfocusin: (e) => e.target.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }, TABS.map(([k, label, count]) => h('a', { id: 'mt-' + k, href: `#m-${id}-${k}`, 'aria-current': String(k === tab) }, label, count ? h('span', { class: 'c', 'data-c': k, text: String(count()) }) : null)));
  const body = h('div', { class: 'mbody' });
  onePress(body, '.step .check, .step .finish'); // after these the list moves, and another step stands under the pointer
  const page = h('div', { class: 'page' }, head, tabs, body, commentLine());
  const stops = [];

  const refreshHead = () => {
    const pr = progress(id);
    head.style.setProperty('--p', String(pr.p));
    head.querySelector('[data-r="count"]').textContent = pr.status === 'done' ? 'सारे steps पूरे' : `${pr.done}/${pr.total} steps, ${fmtMin(Math.round(remaining(id)))} बाक़ी`;
    const c = tabs.querySelector('[data-c="steps"]');
    if (c) c.textContent = `${pr.done}/${pr.total}`;
  };
  refreshHead();

  // ---------- about ----------
  const all = m.stages.flatMap((x) => x.steps);
  /** Let the steps tab open the first step that is not done, not the one opened last. With none stored it starts at its top. */
  const toNext = () => {
    const next = all.find((s) => !stepDone(id, s.id));
    uiSet('open:' + id, next && next !== all[0] ? next.id : '');
  };
  const about = () => {
    const i = order().indexOf(id);
    const next = order()[i + 1];
    const pre = (m.prereq || []).filter((p) => mod(p));
    body.append(
      h('div', { class: 'overview' },
        h('div', null,
          h('h3', { text: 'यह module क्यों, और अभी क्यों' }), md(m.why),
          h('h3', { style: { 'margin-top': '18px' }, text: 'इसके बाद आप ये कर सकेंगे' }), h('ul', { class: 'outcomes' }, m.outcomes.map((o) => inline(o, h('li')))),
          pre.length ? h('p', { class: 'small muted', style: { 'margin-top': '14px' } }, 'इससे पहले: ', pre.map((p, k) => [k ? ', ' : '', h('a', { href: '#m-' + p, text: mod(p).title })])) : null),
        h('div', { class: 'proj' },
          h('h3', { text: 'Project' }), h('p', { style: { 'font-weight': '700', 'font-size': '20px', margin: '0 0 4px' }, text: m.project.name }), md(m.project.brief),
          h('dl', null,
            h('dt', { text: 'आख़िर में हाथ में' }), inline(m.project.deliverable, h('dd')),
            h('dt', { text: 'Data' }), inline(m.project.dataset, h('dd')),
            h('dt', { text: 'Computer' }), inline(m.project.compute, h('dd')),
            h('dt', { text: 'आगे बढ़ना हो तो' }), inline(m.project.stretch, h('dd'))))),
      h('div', { class: 'row', style: { margin: '22px 0 0' } }, h('a', { class: 'btn primary', href: `#m-${id}-steps`, text: pr0.done ? 'कदमों पर वापस चलिए' : 'पहला कदम खोलिए', onclick: toNext })),
      h('section', { class: 'sec' }, h('h2', { text: 'आम ग़लतियाँ और उनका हल' }),
        h('ul', { class: 'pit' }, m.pitfalls.map((p) => h('li', null, inline(p.trap, h('b')), inline(p.fix, h('span')))))),
      m.refresh ? h('div', { class: 'note', style: { 'margin-top': '26px', 'max-width': '70ch' } }, h('b', { text: 'जो जल्दी बदलता है: ' }), inline(m.refresh)) : null,
      next ? h('p', { class: 'small muted', style: { 'margin-top': '30px' } }, 'इसके बाद: ', h('a', { href: '#m-' + next, text: mod(next).title })) : null);
  };

  // ---------- steps ----------
  const steps = () => {
    const openId = uiGet('open:' + id, '');
    const toOpen = all.some((s) => s.id === openId) ? openId : (all.find((s) => !stepDone(id, s.id)) || {}).id;
    const last = all[all.length - 1];
    const counters = [];
    m.stages.forEach((st, si) => {
      const info = STAGES[si];
      const count = h('p');
      counters.push(() => { const sp = stageProgress(id, si); count.textContent = `${sp.done}/${sp.total} हो गए, कुल ${fmtMin(sp.min)}`; });
      const list = h('ol', { class: 'steps' });
      for (const s of st.steps) {
        const li = h('li', { class: 'step', id: `st-${s.id}`, 'data-done': stepDone(id, s.id) ? '1' : '0', 'data-open': '0' });
        const bodyEl = h('div', { class: 'step-b', hidden: true });
        let filled = false;
        const fill = () => {
          if (filled) return;
          filled = true;
          if (s.res) bodyEl.append(resRow(s.res, s.part));
          const detail = md(s.detail);
          const when = [...detail.children].reverse().find((p) => /^हो गया जब/.test(p.textContent));
          if (when) when.classList.add('when');
          bodyEl.append(detail);
          if (s.lab) { const lo = openerOf(s.lab); stops.push(lo.stop); bodyEl.append(lo); }
          if (s.tip) bodyEl.append(h('div', { class: 'note tip' }, h('b', { text: 'Tip: ' }), inline(s.tip)));
          const goes = s.type === 'quiz' ? ['quiz', 'Quiz खोलिए'] : s.type === 'review' && si === 4 ? ['cards', 'Cards खोलिए'] : null;
          bodyEl.append(h('div', { class: 'row step-end' },
            goes ? h('a', { class: 'btn small', href: `#m-${id}-${goes[0]}`, text: goes[1] }) : null,
            h('button', { class: 'btn small finish', type: 'button', text: s === last ? 'हो गया' : 'हो गया, अगला step', onclick: finish })));
        };
        const toggle = (force) => {
          const open = force === undefined ? li.dataset.open !== '1' : force;
          li.dataset.open = open ? '1' : '0';
          bodyEl.hidden = !open;
          btn.setAttribute('aria-expanded', String(open));
          if (open) { fill(); uiSet('open:' + id, s.id); }
        };
        /** Tick the step, close it and open the next one that is not done; returns that one's row. */
        const complete = () => {
          setStep(id, s.id, true);
          const nxt = all.slice(all.indexOf(s) + 1).find((x) => !stepDone(id, x.id));
          toggle(false);
          const nli = nxt && body.querySelector(`#st-${nxt.id}`);
          if (nli && nli.dataset.open !== '1') nli.querySelector('.step-t').click();
          else if (!nxt && progress(id).status === 'done') toast('यह module पूरा हुआ।');
          return nli;
        };
        // From the end of a long step: the next title is far from here, so the view and the focus go there.
        const finish = () => {
          const row = complete() || li;
          row.querySelector('.step-t').focus({ preventScroll: true });
          bringUp(row);
        };
        const cb = h('input', { type: 'checkbox', class: 'check', id: `cb-${id}-${s.id}`, checked: stepDone(id, s.id), 'aria-label': `${s.title}: हो गया`, onchange: (e) => { if (e.target.checked) complete(); else setStep(id, s.id, false); } });
        const btn = h('button', { class: 'step-t', type: 'button', 'aria-expanded': 'false', 'aria-controls': `sb-${s.id}`, onclick: () => toggle() },
          h('b', { text: s.title }),
          h('span', { class: 'm' }, h('span', { class: 'sid', text: s.id }), h('span', { class: 'num', text: fmtMin(s.minutes) }), h('span', { text: STEP_TYPE[s.type] || s.type }), s.aiFree ? h('span', { class: 'aifree', text: 'बिना AI के' }) : null, s.lab ? h('span', { text: 'Lab' }) : null));
        bodyEl.id = `sb-${s.id}`;
        li.append(h('div', { class: 'step-h' }, cb, btn, h('button', { class: 'step-x', type: 'button', 'aria-label': 'खोलिए या बंद कीजिए', tabindex: '-1', onclick: () => toggle() }, icon('down', 20))), bodyEl);
        list.append(li);
        if (s.id === toOpen) toggle(true);
      }
      body.append(h('section', { class: 'stage' }, h('header', null, h('span', { class: 'k', text: String(si + 1) }), h('h2', { text: info.name }), count), h('p', { class: 'what', text: info.what }), list));
    });
    const refresh = () => { counters.forEach((f) => f()); for (const st of m.stages) for (const s of st.steps) { const li = body.querySelector(`#st-${s.id}`); if (li) { const d = stepDone(id, s.id); li.dataset.done = d ? '1' : '0'; const c = li.querySelector('.check'); if (c.checked !== d) c.checked = d; } } };
    refresh();
    if (toOpen && uiGet('open:' + id, '') === toOpen && openId) requestAnimationFrame(() => { const li = body.querySelector(`#st-${toOpen}`); if (li) bringUp(li); });
    return refresh;
  };

  // ---------- concepts ----------
  const concepts = () => {
    body.append(h('p', { class: 'muted', style: { 'max-width': '68ch' }, text: 'ये इस module के मुख्य विचार हैं। जब कोई कदम इनमें से किसी को पढ़ने को कहे, तब पढ़िए; तब हर बात ऐसी चीज़ से जुड़ेगी जो आपने खुद चलाकर देखी है।' }));
    for (const c of m.concepts) {
      const sec = h('article', { class: 'concept', id: `c-${c.id}` },
        h('h3', null, c.term, h('small', { text: c.hi })),
        inline(c.oneLine, h('p', { class: 'one' })),
        md(c.explain));
      if (c.lab) { const lo = openerOf(c.lab); stops.push(lo.stop); sec.append(lo); }
      sec.append(h('div', { class: 'twocol' },
        h('div', null, h('h4', { text: 'मिसाल' }), inline(c.analogy, h('span'))),
        h('div', { class: 'mis' }, h('h4', { text: 'आम ग़लतफ़हमी' }), inline(c.misconception, h('span')))));
      if (c.deep && c.deep.length) sec.append(h('ul', { class: 'deep' }, c.deep.map((d) => h('li', null, resRow(d.res, d.part, 'और गहराई में')))));
      body.append(sec);
    }
  };

  // ---------- maths ----------
  const math = () => {
    body.append(h('p', { class: 'muted', style: { 'max-width': '68ch' }, text: 'सिर्फ़ उतना गणित जितना इस module को चाहिए, वहीं जहाँ वह काम आता है। हर हिस्से का एक काम कागज़ पर हाथ से कीजिए, फिर हल से मिलाइए।' }));
    for (const x of m.math) {
      const ans = h('div', { class: 'note info', hidden: true }, md(x.answer));
      body.append(h('article', { class: 'concept' },
        h('h3', { text: x.topic }),
        h('p', { class: 'one' }, h('span', { class: 'muted', text: 'यहाँ क्यों चाहिए: ' }), inline(x.need)),
        md(x.explain),
        x.res ? resRow(x.res, x.part) : null,
        h('div', { class: 'note', style: { 'margin-top': '14px', 'max-width': '70ch' } }, h('b', { text: 'हाथ से कीजिए: ' }), md(x.handTask, 'md inl')),
        h('p', { style: { margin: '12px 0' } }, h('button', { class: 'btn small', type: 'button', 'aria-expanded': 'false', text: 'अपना हल लिख लिया, अब हल दिखाइए', onclick: (e) => { ans.hidden = !ans.hidden; e.currentTarget.setAttribute('aria-expanded', String(!ans.hidden)); e.currentTarget.textContent = ans.hidden ? 'हल दिखाइए' : 'हल छिपाइए'; } })),
        ans));
    }
  };

  // ---------- cards ----------
  const cards = () => {
    const on = cardsOn(id);
    const mine = ownCards().filter((c) => c.mod === id);
    const tdy = dayKey();
    const front = cardSide('front', 'oc-front', uiGet('draft:ocf:' + id, ''), (v) => uiSet('draft:ocf:' + id, v));
    const back = cardSide('back', 'oc-back', uiGet('draft:ocb:' + id, ''), (v) => uiSet('draft:ocb:' + id, v));
    const make = () => {
      const [f, b] = [front, back].map((x) => cut(x.area.value.trim(), CARD_CAP));
      if (!f || !b) { toast('सवाल और जवाब दोनों लिखिए।'); (f ? back : front).area.focus(); return; }
      uiSet('draft:ocf:' + id, ''); uiSet('draft:ocb:' + id, '');
      front.area.value = back.area.value = '';
      saveOwnCard(uid(), f, b, id);
      toast('Card बन गया; यह Revision में आएगा।');
    };
    const remove = async (c) => {
      const yes = await confirmDialog({ title: 'यह card हटाएँ?', body: 'यह card Revision से भी हट जाएगा और वापस नहीं आएगा।', okLabel: 'हटा दीजिए', danger: true });
      if (!yes) return;
      deleteOwnCard(c.id);
      const title = body.querySelector('#oc-h');
      if (title) title.focus({ preventScroll: true });
      toast('Card हटा दिया।');
    };
    body.append(
      h('div', { class: 'row', style: { 'margin-bottom': '8px' } },
        h('button', { class: 'btn' + (on ? '' : ' primary'), type: 'button', id: 'mc-on', 'aria-pressed': String(on), text: on ? 'ये cards Revision में हैं (हटाने के लिए दबाइए)' : 'इन cards को Revision में जोड़िए', onclick: () => { setCardsOn(id, !on); toast(on ? 'इस module के cards Revision से हटा दिए।' : 'Cards जुड़ गए। रोज़ कुछ नए cards Revision में आएँगे।'); } }),
        on ? h('a', { href: '#review', text: 'Revision खोलिए' }) : null),
      h('p', { class: 'small muted', style: { 'max-width': '68ch' }, text: 'Cards तभी जोड़िए जब आप यह module पढ़-समझ चुके हों: card याद दिलाने के लिए है, सिखाने के लिए नहीं। जोड़ने के बाद ये अपने-आप सही दिन पर लौटते रहेंगे।' }),
      h('ul', { class: 'cardlist' }, m.cards.map((k) => {
        const st = cardState(id, k.id);
        const day = st && st.s ? dueDay(st) : '';
        return h('li', null, inline(k.front, h('span')), inline(k.back, h('span', { class: 'b' })), h('span', { class: 'small muted num', text: day ? `${day < tdy ? '' : 'अगली बार: '}${dueLabel(day, tdy)}` : on ? 'नया' : '' }));
      })),
      h('section', { class: 'sec' }, h('h2', { id: 'oc-h', tabindex: '-1', text: 'अपने cards' }),
        h('p', { class: 'muted', style: { 'max-width': '68ch' }, text: 'सबसे अच्छे cards वे होते हैं जो आप खुद बनाते हैं: जिस बात ने चौंकाया, या जहाँ ग़लती हुई। एक card में एक ही बात।' }),
        mine.length ? h('ul', { class: 'cardlist' }, mine.map((c) => h('li', null, h('span', { text: c.front }), h('span', { class: 'b', text: c.back }), h('button', { class: 'btn small quiet', type: 'button', id: 'oc-del-' + c.id, text: 'हटाइए', onclick: () => remove(c) })))) : null,
        h('div', { class: 'form', style: { 'margin-top': '14px' } },
          front.els, back.els,
          h('div', null, h('button', { class: 'btn', type: 'button', id: 'oc-save', text: 'Card बनाइए', onclick: make })))));
  };

  // ---------- rebuild + checkpoint ----------
  let pressed = -Infinity; // time of the last press on one of the two rebuild buttons, also one that was ignored
  let comparing = false; // "काम के बाद मिलाइए" is open: a redraw must not close it while the learner compares
  const rebuild = () => {
    const log = rebuilds(id);
    const due = rebuildDue(id);
    const cp = checkpoint(id);
    const tdy = dayKey();
    const note = h('input', { type: 'text', id: 'rb-note', maxlength: String(NOTE_CAP), placeholder: 'कहाँ अटके, क्या देखना पड़ा (एक line)', value: uiGet('draft:rb:' + id, ''), oninput: (e) => uiSet('draft:rb:' + id, e.target.value) });
    const add = (e, ok) => {
      const again = e.detail > 1 || e.timeStamp - pressed < TWICE;
      pressed = e.timeStamp;
      if (again) return;
      const text = cut(note.value.trim(), NOTE_CAP);
      note.value = '';
      uiSet('draft:rb:' + id, '');
      addRebuild(id, ok, text);
      toast(!ok ? 'दर्ज हुआ। जहाँ अटके वही अगली बार का निशाना है।' : rebuildDue(id) ? 'Rebuild दर्ज हुआ। अगला अपने दिन पर Revision में आएगा।' : 'Rebuild दर्ज हुआ।');
    };
    body.append(
      h('div', { class: 'overview' },
        h('div', null,
          h('h3', { text: 'शून्य से दोबारा बनाइए' }), md(m.rebuild.task),
          h('h3', { style: { 'margin-top': '14px' }, text: 'शर्तें' }), h('ul', { class: 'outcomes' }, m.rebuild.criteria.map((c) => inline(c, h('li')))),
          h('p', { class: 'small muted', text: `समय: ${fmtMin(m.rebuild.minutes)}। AI की मदद नहीं।` })),
        h('div', { class: 'proj' },
          h('h3', { text: 'दोहराने का क्रम' }),
          h('p', { class: 'small', text: `पहली बार के बाद यही rebuild ${REBUILD_GAPS.join(', ')} दिन के फ़ासले पर चार बार और। हर बार कम देखना पड़े, यही लक्ष्य है।` }),
          h('p', null, due ? h('b', { text: `अगला rebuild (${due.round}/4): ${dueLabel(due.due, tdy)}, ${fmtDate(due.due)}` }) : new Set(log.filter((r) => r.ok).map((r) => r.day)).size >= 4 ? h('b', { text: 'चारों repeats हो चुके हैं।' }) : h('span', { class: 'muted', text: 'क्रम तब शुरू होगा जब आप "खुद बनाओ" वाले steps पूरे कर लेंगे।' })),
          h('div', { class: 'form' }, h('label', { class: 'field', for: 'rb-note' }, h('span', { text: 'आज का rebuild' }), note),
            h('div', { class: 'row' }, h('button', { class: 'btn small primary', type: 'button', id: 'rb-ok', text: 'पूरा बन गया', onclick: (e) => add(e, true) }), h('button', { class: 'btn small', type: 'button', id: 'rb-no', text: 'अटक गए', onclick: (e) => add(e, false) }))),
          log.length ? h('ul', { class: 'attempts' }, log.slice().reverse().map((r) => h('li', { text: `${fmtDate(r.day)}: ${r.ok ? 'पूरा बना' : 'अटके'}${r.note ? ` (${r.note})` : ''}` }))) : null)),
      h('section', { class: 'sec' }, h('h2', { text: `Checkpoint: ${m.checkpoint.title}` }),
        h('ol', { class: 'md' }, m.checkpoint.tasks.map((t) => inline(t, h('li')))),
        h('details', { class: 'pass', open: comparing, ontoggle: (e) => { comparing = e.target.open; } }, h('summary', { id: 'cp-how', text: 'काम के बाद मिलाइए: पास कब माना जाए' }), inline(m.checkpoint.pass, h('p', { class: 'note' }))),
        h('div', { class: 'row', style: { 'margin-top': '14px' } },
          h('button', { class: 'btn' + (cp && cp.pass ? '' : ' primary'), type: 'button', id: 'cp-pass', text: cp && cp.pass ? `पास, ${fmtDate(cp.day)} को (बदलने के लिए दबाइए)` : 'मैंने यह checkpoint पास किया', onclick: () => setCheckpoint(id, !(cp && cp.pass)) }),
          h('span', { class: 'small muted', text: 'ईमानदारी से: यह सिर्फ़ आपके अपने लिए है।' }))));
  };

  let refreshSteps = null;
  const drawTab = () => {
    clear(body);
    while (stops.length) { try { stops.pop()(); } catch { /* ignore */ } }
    refreshSteps = null;
    if (tab === 'about') about();
    else if (tab === 'steps') refreshSteps = steps();
    else if (tab === 'concepts') concepts();
    else if (tab === 'math') math();
    else if (tab === 'quiz') stops.push(renderQuiz(body, m) || (() => {}));
    else if (tab === 'cards') cards();
    else if (tab === 'rebuild') rebuild();
    else if (tab === 'tutor') stops.push(renderTutor(body, m) || (() => {}));
  };
  drawTab();
  keepFocus(el, () => clear(el).append(page));
  // On a narrow screen the strip scrolls sideways: the current tab stands in its middle, so that both neighbours show.
  const on = tabs.querySelector('[aria-current="true"]').getBoundingClientRect(), strip = tabs.getBoundingClientRect();
  tabs.scrollLeft += on.left + on.width / 2 - strip.left - strip.width / 2;
  const named = tab === 'concepts' && route.at && body.querySelector(`#c-${route.at}`);
  if (named) {
    const title = named.querySelector('h3');
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
    named.scrollIntoView({ behavior: 'instant', block: 'start' });
  }

  const redraw = redrawer(body, drawTab);
  const off = bus.on('data', (docId) => {
    if (docId !== '*' && docId !== 'prog-' + id && docId !== 'srs-' + id && !docId.startsWith('own-cards-')) return;
    refreshHead();
    if (tab === 'steps' && refreshSteps) refreshSteps();
    else if (tab === 'cards' || tab === 'rebuild') redraw.ask();
  });
  return () => { off(); redraw.stop(); while (stops.length) { try { stops.pop()(); } catch { /* ignore */ } } };
}
