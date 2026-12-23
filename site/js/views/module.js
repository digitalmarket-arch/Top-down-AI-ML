// One module: about, steps (the five stages), concepts, maths, quiz, cards, rebuild and checkpoint, tutor.
import { h, clear, bus, icon, fmtMin, fmtHours, fmtDate, relDay, dayKey, toast, uid } from '../core.js';
import { course, STAGES, KIND, STEP_TYPE, REBUILD_GAPS, mod, phaseOf, loadModule, loadResources, progress, stageProgress, stepDone, setStep, order,
  cardsOn, setCardsOn, cardState, dueDay, ownCards, saveOwnCard, deleteOwnCard, rebuilds, addRebuild, rebuildDue, checkpoint, setCheckpoint } from '../course.js';
import { uiGet, uiSet } from '../store.js';
import { md, inline } from '../md.js';
import { labOpener } from '../labs/kit.js';
import { renderQuiz } from './quiz.js';
import { renderTutor } from './tutor.js';

export const LANG = { hinglish: 'Hinglish', hindi: 'Hindi', english: 'English', 'hindi-dub': 'English, Hindi audio के साथ', multi: 'कई भाषाएँ' };

export function resRow(resId, part, label = 'Resource') {
  const r = course.resMap.get(resId);
  if (!r) return h('div', { class: 'resrow' }, h('b', { text: label + ':' }), resId);
  const link = r.url ? h('a', { class: 'ext', href: r.url, target: '_blank', rel: 'noopener' }, r.title, icon('ext', 14)) : h('a', { href: '#resources', text: r.title });
  return h('div', { class: 'resrow' }, h('b', { text: label + ':' }), link, h('span', { class: 'chip', text: LANG[r.lang] || r.lang }), r.cost && r.cost !== 'free' ? h('span', { class: 'chip warn', text: r.cost === 'paid' ? 'Paid' : 'कुछ हिस्सा paid' }) : null,
    part ? h('span', { style: { 'flex-basis': '100%' } }, h('b', { text: 'कौन-सा हिस्सा: ' }), inline(part)) : null);
}
const openerOf = (id) => { const l = course.index.labs.find((x) => x.id === id); return labOpener(id, l ? l.title : id, !!l && l.ready); };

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
      h('p', null, h('b', { text: 'इस module का पूरा content अभी जुड़ रहा है।' }), ' नीचे इसका project और विषय दिए हैं; कदम, quiz और cards जल्द यहाँ होंगे।'),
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

  const head = h('div', { class: 'head', style: { '--p': String(pr0.p) } }, h('div', { class: 'fill' }),
    h('p', { class: 'crumb' }, h('a', { href: '#roadmap', text: `Phase ${ph.n}: ${ph.title}` }), h('span', { class: 'mono', text: id })),
    h('h1', { text: m.title }),
    h('p', { class: 'lede', text: m.tagline }),
    h('ul', { class: 'meta' }, h('li', null, h('b', { text: fmtHours(m.hours) })), h('li', { text: KIND[m.kind] }), h('li', { 'data-r': 'count' })));
  const tabs = h('nav', { class: 'mtabs', 'aria-label': 'Module के हिस्से' }, TABS.map(([k, label, count]) => h('a', { href: `#m-${id}-${k}`, 'aria-current': String(k === tab) }, label, count ? h('span', { class: 'c', 'data-c': k, text: String(count()) }) : null)));
  const body = h('div', { class: 'mbody' });
  const page = h('div', { class: 'page' }, head, tabs, body);
  const stops = [];

  const refreshHead = () => {
    const pr = progress(id);
    head.style.setProperty('--p', String(pr.p));
    head.querySelector('[data-r="count"]').textContent = pr.status === 'done' ? 'सारे steps पूरे' : `${pr.done}/${pr.total} steps, ${fmtMin(pr.minTotal - pr.minDone)} बाक़ी`;
    const c = tabs.querySelector('[data-c="steps"]');
    if (c) c.textContent = `${pr.done}/${pr.total}`;
  };
  refreshHead();

  // ---------- about ----------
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
      h('div', { class: 'row', style: { margin: '22px 0 0' } }, h('a', { class: 'btn primary', href: `#m-${id}-steps`, text: pr0.done ? 'कदमों पर वापस चलिए' : 'पहला कदम खोलिए' })),
      h('section', { class: 'sec' }, h('h2', { text: 'आम ग़लतियाँ और उनका हल' }),
        h('ul', { class: 'pit' }, m.pitfalls.map((p) => h('li', null, inline(p.trap, h('b')), inline(p.fix, h('span')))))),
      m.refresh ? h('div', { class: 'note', style: { 'margin-top': '26px', 'max-width': '70ch' } }, h('b', { text: 'जो जल्दी बदलता है: ' }), inline(m.refresh)) : null,
      next ? h('p', { class: 'small muted', style: { 'margin-top': '30px' } }, 'इसके बाद: ', h('a', { href: '#m-' + next, text: mod(next).title })) : null);
  };

  // ---------- steps ----------
  const steps = () => {
    const openId = uiGet('open:' + id, '');
    let firstUndone = '';
    for (const st of m.stages) for (const s of st.steps) if (!firstUndone && !stepDone(id, s.id)) firstUndone = s.id;
    const toOpen = openId && m.stages.some((st) => st.steps.some((s) => s.id === openId)) ? openId : firstUndone;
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
          bodyEl.append(md(s.detail));
          if (s.lab) { const lo = openerOf(s.lab); stops.push(lo.stop); bodyEl.append(lo); }
          if (s.tip) bodyEl.append(h('div', { class: 'note tip' }, h('b', { text: 'Tip: ' }), inline(s.tip)));
        };
        const toggle = (force) => {
          const open = force === undefined ? li.dataset.open !== '1' : force;
          li.dataset.open = open ? '1' : '0';
          bodyEl.hidden = !open;
          btn.setAttribute('aria-expanded', String(open));
          if (open) { fill(); uiSet('open:' + id, s.id); }
        };
        const cb = h('input', { type: 'checkbox', class: 'check', id: `cb-${id}-${s.id}`, checked: stepDone(id, s.id), 'aria-label': `${s.title}: हो गया`, onchange: (e) => {
          setStep(id, s.id, e.target.checked);
          if (e.target.checked) {
            const all = m.stages.flatMap((x) => x.steps);
            const nxt = all.slice(all.indexOf(s) + 1).find((x) => !stepDone(id, x.id));
            toggle(false);
            if (nxt) { const nli = body.querySelector(`#st-${nxt.id}`); if (nli && nli.dataset.open !== '1') nli.querySelector('.step-t').click(); }
            else if (progress(id).status === 'done') toast('यह module पूरा हुआ।');
          }
        } });
        const btn = h('button', { class: 'step-t', type: 'button', 'aria-expanded': 'false', 'aria-controls': `sb-${s.id}`, onclick: () => toggle() },
          h('b', { text: s.title }),
          h('span', { class: 'm' }, h('span', { class: 'num', text: fmtMin(s.minutes) }), h('span', { text: STEP_TYPE[s.type] || s.type }), s.aiFree ? h('span', { class: 'aifree', text: 'बिना AI के' }) : null, s.lab ? h('span', { text: 'Lab' }) : null));
        bodyEl.id = `sb-${s.id}`;
        li.append(h('div', { class: 'step-h' }, cb, btn, h('button', { class: 'step-x', type: 'button', 'aria-label': 'खोलिए या बंद कीजिए', tabindex: '-1', onclick: () => toggle() }, icon('down', 20))), bodyEl);
        list.append(li);
        if (s.id === toOpen) toggle(true);
      }
      body.append(h('section', { class: 'stage' }, h('header', null, h('span', { class: 'k', text: String(si + 1) }), h('h2', { text: info.name }), count), h('p', { class: 'what', text: info.what }), list));
    });
    const refresh = () => { counters.forEach((f) => f()); for (const st of m.stages) for (const s of st.steps) { const li = body.querySelector(`#st-${s.id}`); if (li) { const d = stepDone(id, s.id); li.dataset.done = d ? '1' : '0'; const c = li.querySelector('.check'); if (c.checked !== d) c.checked = d; } } };
    refresh();
    if (toOpen && uiGet('open:' + id, '') === toOpen && openId) requestAnimationFrame(() => { const li = body.querySelector(`#st-${toOpen}`); if (li) li.scrollIntoView({ behavior: 'instant', block: 'start' }); }); // a step can be longer than the screen: start at its title
    return refresh;
  };

  // ---------- concepts ----------
  const concepts = () => {
    body.append(h('p', { class: 'muted', style: { 'max-width': '68ch' }, text: 'ये इस module के मुख्य विचार हैं। इन्हें steps करने के बाद पढ़िए; तब हर बात किसी ऐसी चीज़ से जुड़ेगी जो आपने खुद चलाकर देखी है।' }));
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
        h('p', { style: { margin: '12px 0' } }, h('button', { class: 'btn small', type: 'button', text: 'अपना हल लिख लिया, अब हल दिखाइए', onclick: (e) => { ans.hidden = !ans.hidden; e.currentTarget.textContent = ans.hidden ? 'हल दिखाइए' : 'हल छिपाइए'; } })),
        ans));
    }
  };

  // ---------- cards ----------
  const cards = () => {
    const on = cardsOn(id);
    const mine = ownCards().filter((c) => c.mod === id);
    const tdy = dayKey();
    const front = h('textarea', { id: 'oc-front', rows: '2', placeholder: 'सवाल (एक ही बात पूछिए)', value: uiGet('draft:ocf:' + id, ''), oninput: (e) => uiSet('draft:ocf:' + id, e.target.value) });
    const back = h('textarea', { id: 'oc-back', rows: '2', placeholder: 'जवाब (छोटा)', value: uiGet('draft:ocb:' + id, ''), oninput: (e) => uiSet('draft:ocb:' + id, e.target.value) });
    body.append(
      h('div', { class: 'row', style: { 'margin-bottom': '8px' } },
        h('button', { class: 'btn' + (on ? '' : ' primary'), type: 'button', 'aria-pressed': String(on), text: on ? 'ये cards Revision में हैं (हटाने के लिए दबाइए)' : 'इन cards को Revision में जोड़िए', onclick: () => { setCardsOn(id, !on); toast(on ? 'इस module के cards Revision से हटा दिए।' : 'Cards जुड़ गए। रोज़ कुछ नए cards Revision में आएँगे।'); } }),
        on ? h('a', { href: '#review', text: 'Revision खोलिए' }) : null),
      h('p', { class: 'small muted', style: { 'max-width': '68ch' }, text: 'Cards तभी जोड़िए जब आप यह module पढ़-समझ चुके हों: card याद दिलाने के लिए है, सिखाने के लिए नहीं। जोड़ने के बाद ये अपने-आप सही दिन पर लौटते रहेंगे।' }),
      h('ul', { class: 'cardlist' }, m.cards.map((k) => {
        const st = cardState(id, k.id);
        return h('li', null, inline(k.front, h('span')), inline(k.back, h('span', { class: 'b' })), h('span', { class: 'small muted num', text: st && st.s ? `अगली बार: ${relDay(dueDay(st), tdy)}` : on ? 'नया' : '' }));
      })),
      h('section', { class: 'sec' }, h('h2', { text: 'अपने cards' }),
        h('p', { class: 'muted', style: { 'max-width': '68ch' }, text: 'सबसे अच्छे cards वे होते हैं जो आप खुद बनाते हैं: जिस बात ने चौंकाया, या जहाँ ग़लती हुई। एक card में एक ही बात।' }),
        mine.length ? h('ul', { class: 'cardlist' }, mine.map((c) => h('li', null, h('span', { text: c.front }), h('span', { class: 'b', text: c.back }), h('button', { class: 'btn small quiet', type: 'button', text: 'हटाइए', onclick: () => deleteOwnCard(c.id) })))) : null,
        h('div', { class: 'form', style: { 'margin-top': '14px' } },
          h('label', { class: 'field', for: 'oc-front' }, h('span', { text: 'सामने' }), front),
          h('label', { class: 'field', for: 'oc-back' }, h('span', { text: 'पीछे' }), back),
          h('div', null, h('button', { class: 'btn', type: 'button', text: 'Card बनाइए', onclick: () => {
            const f = front.value.trim(), b = back.value.trim();
            if (!f || !b) { toast('सवाल और जवाब दोनों लिखिए।'); return; }
            uiSet('draft:ocf:' + id, ''); uiSet('draft:ocb:' + id, '');
            saveOwnCard(uid(), f, b, id);
            toast('Card बन गया; यह Revision में आएगा।');
          } })))));
  };

  // ---------- rebuild + checkpoint ----------
  const rebuild = () => {
    const log = rebuilds(id);
    const due = rebuildDue(id);
    const cp = checkpoint(id);
    const tdy = dayKey();
    const note = h('input', { type: 'text', id: 'rb-note', placeholder: 'कहाँ अटके, क्या देखना पड़ा (एक line)', value: uiGet('draft:rb:' + id, ''), oninput: (e) => uiSet('draft:rb:' + id, e.target.value) });
    const add = (ok) => { const text = note.value.trim(); note.value = ''; uiSet('draft:rb:' + id, ''); addRebuild(id, ok, text); toast(!ok ? 'दर्ज हुआ। जहाँ अटके वही अगली बार का निशाना है।' : rebuildDue(id) ? 'Rebuild दर्ज हुआ। अगला अपने दिन पर Revision में आएगा।' : 'Rebuild दर्ज हुआ।'); };
    body.append(
      h('div', { class: 'overview' },
        h('div', null,
          h('h3', { text: 'खाली notebook से' }), md(m.rebuild.task),
          h('h3', { style: { 'margin-top': '14px' }, text: 'शर्तें' }), h('ul', { class: 'outcomes' }, m.rebuild.criteria.map((c) => inline(c, h('li')))),
          h('p', { class: 'small muted', text: `समय: ${fmtMin(m.rebuild.minutes)}। AI की मदद नहीं।` })),
        h('div', { class: 'proj' },
          h('h3', { text: 'दोहराने का क्रम' }),
          h('p', { class: 'small', text: `पहली बार के बाद यही rebuild ${REBUILD_GAPS.join(', ')} दिन के फ़ासले पर चार बार और। हर बार कम देखना पड़े, यही लक्ष्य है।` }),
          h('p', null, due ? h('b', { text: `अगला rebuild (${due.round}/4): ${relDay(due.due, tdy)}, ${fmtDate(due.due)}` }) : log.filter((r) => r.ok).length >= 4 ? h('b', { text: 'चारों repeats हो चुके हैं।' }) : h('span', { class: 'muted', text: 'क्रम तब शुरू होगा जब आप "खुद बनाओ" वाले steps पूरे कर लेंगे।' })),
          h('div', { class: 'form' }, h('label', { class: 'field', for: 'rb-note' }, h('span', { text: 'आज का rebuild' }), note),
            h('div', { class: 'row' }, h('button', { class: 'btn small primary', type: 'button', text: 'पूरा बन गया', onclick: () => add(true) }), h('button', { class: 'btn small', type: 'button', text: 'अटक गए', onclick: () => add(false) }))),
          log.length ? h('ul', { class: 'attempts' }, log.slice().reverse().map((r) => h('li', { text: `${fmtDate(r.day)}: ${r.ok ? 'पूरा बना' : 'अटके'}${r.note ? ` (${r.note})` : ''}` }))) : null)),
      h('section', { class: 'sec' }, h('h2', { text: `Checkpoint: ${m.checkpoint.title}` }),
        h('ol', { class: 'md' }, m.checkpoint.tasks.map((t) => inline(t, h('li')))),
        h('div', { class: 'note', style: { 'max-width': '70ch' } }, h('b', { text: 'पास कब: ' }), inline(m.checkpoint.pass)),
        h('div', { class: 'row', style: { 'margin-top': '14px' } },
          h('button', { class: 'btn' + (cp && cp.pass ? '' : ' primary'), type: 'button', text: cp && cp.pass ? `पास, ${fmtDate(cp.day)} को (बदलने के लिए दबाइए)` : 'मैंने यह checkpoint पास किया', onclick: () => setCheckpoint(id, !(cp && cp.pass)) }),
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
  clear(el).append(page);
  const named = tab === 'concepts' && route.at && body.querySelector(`#c-${route.at}`);
  if (named) {
    const title = named.querySelector('h3');
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
    named.scrollIntoView({ behavior: 'instant', block: 'start' });
  }

  const off = bus.on('data', (docId) => {
    if (docId !== '*' && docId !== 'prog-' + id && docId !== 'srs-' + id && !docId.startsWith('own-cards-')) return;
    refreshHead();
    if (tab === 'steps' && refreshSteps) refreshSteps();
    else if (tab === 'cards' || tab === 'rebuild') { const a = document.activeElement; if (a && body.contains(a) && /TEXTAREA|INPUT/.test(a.tagName) && a.type !== 'checkbox') return; drawTab(); }
  });
  return () => { off(); while (stops.length) { try { stops.pop()(); } catch { /* ignore */ } } };
}
