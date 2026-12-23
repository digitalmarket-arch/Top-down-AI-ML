// Today: one session planned from what is due and what comes next.
import { h, clear, bus, dayKey, fmtDate, fmtWeekday, fmtMin, fmtWd, fmtMonth, toast } from '../core.js';
import { course, STAGES, STEP_TYPE, settings, nextSteps, cardCounts, dueWork, mod, setStep, stepDone, streak, week, overall, forecast, phaseOf, currentModule, weeklyMinutes, saveEntry, progress, REBUILD_GAPS } from '../course.js';
import { uiGet, uiSet } from '../store.js';

export function today(el) {
  const draw = () => {
    const s = settings();
    const day = dayKey();
    const short = !!uiGet('minday:' + day, 0);
    const cc = cardCounts(day);
    const due = dueWork(day);
    const revMin = short ? 5 : Math.min(15, Math.max(cc.now ? 3 : 0, Math.ceil(cc.now / 4)));
    const budget = short ? 10 : Math.max(10, s.minutes - 15);
    const steps = nextSteps(budget, short ? 1 : 4);
    const act = week(day);
    const todayAct = act[act.length - 1];
    const target = short ? 15 : s.minutes;
    const all = overall();
    const fc = forecast(s);
    const cur = currentModule();

    const items = [];
    // 1. revision
    if (cc.now) {
      items.push(h('li', null, h('div', { class: 't', text: fmtMin(revMin) }), h('div', null,
        h('h3', { text: `Revision: ${short ? Math.min(cc.now, 10) : cc.now} cards` }),
        h('p', { text: cc.freshToday ? `${cc.due} दोहराने के, ${cc.freshToday} नए। नया काम शुरू करने से पहले यह कीजिए; याददाश्त सबसे ज़्यादा यहीं बनती है।` : 'ये cards आज लौटे हैं क्योंकि आप इन्हें भूलने के करीब हैं। नया काम शुरू करने से पहले यह कीजिए।' }),
        h('a', { class: 'btn primary small', href: '#review', text: 'Revision शुरू कीजिए' }))));
    } else {
      items.push(h('li', { 'data-done': '1' }, h('div', { class: 't', text: '0 मिनट' }), h('div', null,
        h('h3', { text: 'Revision: आज कोई card बाक़ी नहीं' }),
        h('p', { text: cc.total ? 'आज के cards हो चुके हैं। अगले cards अपने दिन पर लौटेंगे।' : 'Cards तब शुरू होंगे जब आप किसी module के cards Revision में जोड़ेंगे।' }))));
    }
    for (const r of due.rebuildsNow.slice(0, short ? 0 : 1)) {
      items.push(h('li', null, h('div', { class: 't', text: fmtMin(mod(r.mid).rebuildMin || 45) }), h('div', null,
        h('h3', { text: `दोबारा बनाइए: ${mod(r.mid).title}` }),
        h('p', { text: `${REBUILD_GAPS[r.round - 1]} दिन वाला rebuild (${r.round}/4): खाली notebook से, बिना AI के। आज इसे नए step की जगह कर सकते हैं।` }),
        h('a', { class: 'btn small', href: `#m-${r.mid}-rebuild`, text: 'Rebuild खोलिए' }))));
    }
    for (const q of due.quizzesNow.slice(0, short ? 0 : 1)) {
      items.push(h('li', null, h('div', { class: 't', text: '15 मिनट' }), h('div', null,
        h('h3', { text: `एक हफ़्ते बाद का quiz: ${mod(q.mid).title}` }),
        h('p', { text: 'वही quiz, बिना notes और बिना AI के। इससे पता चलता है कि क्या सच में टिका।' }),
        h('a', { class: 'btn small', href: `#m-${q.mid}-quiz`, text: 'Quiz खोलिए' }))));
    }
    // 2. next steps
    if (!steps.length) {
      items.push(h('li', null, h('div', { class: 't', text: '' }), h('div', null,
        h('h3', { text: 'आगे का step अभी उपलब्ध नहीं' }),
        h('p', { text: 'जो modules इस site पर आ चुके हैं, वे सब आप पूरे कर चुके हैं, या अगला module अभी जुड़ रहा है।' }),
        h('a', { class: 'btn small', href: '#roadmap', text: 'Roadmap देखिए' }))));
    }
    for (const st of steps) {
      const m = mod(st.mid);
      const done = stepDone(st.mid, st.sid);
      const cb = h('input', { type: 'checkbox', class: 'check', id: `td-${st.mid}-${st.sid}`, checked: done, 'aria-label': `${st.title}: हो गया`, onchange: (e) => { setStep(st.mid, st.sid, e.target.checked); if (e.target.checked) toast('Step पूरा। अगला step नीचे जुड़ गया।'); } });
      items.push(h('li', { 'data-done': done ? '1' : '0' }, h('div', { class: 't', text: short ? '10 मिनट' : fmtMin(st.minutes) }), h('div', null,
        h('h3', { text: st.title }),
        h('p', null, `${m.title}`, h('br'), h('span', { class: 'small', text: `${STAGES[st.stage].name} (${st.stage + 1}/5), ${STEP_TYPE[st.type] || st.type}${short ? `। पूरा step ${fmtMin(st.minutes)} का है; आज बस शुरू कीजिए, बाक़ी कल वहीं से।` : ''}` })),
        h('div', { class: 'row' },
          h('a', { class: 'btn primary small', href: `#m-${st.mid}-steps`, text: 'यह step खोलिए', onclick: () => uiSet('open:' + st.mid, st.sid) }),
          short ? null : h('label', { class: 'row small', for: cb.id }, cb, 'हो गया')))));
    }
    // 3. diary
    const ta = h('textarea', { id: 'td-diary', maxlength: '4000', placeholder: 'आज क्या किया, क्या समझ आया, कहाँ अटके?', value: uiGet('draft:diary', ''), oninput: (e) => uiSet('draft:diary', e.target.value) });
    items.push(h('li', null, h('div', { class: 't', text: '5 मिनट' }), h('div', null,
      h('h3', { text: 'डायरी: आज की तीन lines' }),
      h('p', { text: 'अपने शब्दों में लिखना सीख को पक्का करता है, और अटकनों का हिसाब रखता है।' }),
      h('div', { class: 'form' }, h('label', { class: 'sr', for: 'td-diary', text: 'आज की डायरी' }), ta,
        h('div', { class: 'row' }, h('button', { class: 'btn small', type: 'button', text: 'डायरी में सहेजिए', onclick: () => { const text = ta.value.trim(); if (!text) { toast('पहले कुछ लिखिए।'); return; } ta.value = ''; uiSet('draft:diary', ''); saveEntry({ kind: 'note', text, mod: steps[0] ? steps[0].mid : cur }); toast('डायरी में सहेज लिया।'); } }),
          h('a', { class: 'small', href: '#journal', text: 'पूरी डायरी' }))))));

    const curPhase = phaseOf(cur);
    const wkTotal = act.reduce((a, d) => a + d.min, 0);
    const maxMin = Math.max(target, ...act.map((d) => d.min));
    const side = h('aside', { class: 'side' },
      h('div', null, h('h3', { text: 'लगातार दिन' }), h('div', { class: 'big' }, String(streak(day)), h('small', { text: 'दिन' })),
        h('div', { class: 'week', 'aria-hidden': 'true' }, act.map((d) => h('i', { style: { '--v': String(Math.min(1, d.min / maxMin)) }, 'data-today': d.day === day ? '1' : '0', title: `${fmtMin(d.min)}` }))),
        h('div', { class: 'week' }, act.map((d) => h('span', { text: fmtWd(d.day) }))),
        h('p', { class: 'small muted', style: { margin: '6px 0 0' }, text: `पिछले 7 दिन: ${fmtMin(wkTotal)} नया काम। आपका हफ़्ते का लक्ष्य ${fmtMin(weeklyMinutes(s))} है।` })),
      h('div', null, h('h3', { text: 'अपने GPT तक का रास्ता' }), h('div', { class: 'big' }, String(Math.round((all.coreDone / all.coreTotal) * 100)), h('small', { text: '% पूरा' })),
        h('div', { class: 'meter', style: { '--p': String(all.coreDone / all.coreTotal) } }, h('i')),
        h('p', { class: 'small muted', style: { margin: '8px 0 0' }, text: `इस रफ़्तार से Phase 4 लगभग ${fmtMonth(fc.phases.p4.day)} तक।` })),
      h('div', null, h('h3', { text: 'अभी आप यहाँ हैं' }),
        h('p', { style: { margin: '2px 0 6px' } }, h('a', { href: `#m-${cur}`, text: mod(cur).title })),
        h('p', { class: 'small muted', style: { margin: 0 }, text: `Phase ${curPhase.n}: ${curPhase.title}। इस module के ${progress(cur).done}/${progress(cur).total} steps हो चुके हैं।` })));

    const page = h('div', { class: 'page' },
      h('div', { class: 'head', style: { '--p': String(Math.min(1, todayAct.min / Math.max(10, target - 15))) } }, h('div', { class: 'fill' }),
        h('h1', { text: 'आज का session' }),
        h('p', { class: 'lede', text: `${fmtWeekday(day)}, ${fmtDate(day)}। ${short ? 'छोटा दिन: 15 मिनट।' : `आपका रोज़ का समय ${fmtMin(s.minutes)} है: पहले Revision, फिर नया काम, आख़िर में डायरी।`}` }),
        h('div', { class: 'row', style: { 'margin-top': '14px' } },
          h('button', { class: 'btn small' + (short ? ' primary' : ''), type: 'button', 'aria-pressed': String(short), text: short ? 'पूरा session दिखाइए' : 'आज सिर्फ़ 15 मिनट हैं', onclick: () => { uiSet('minday:' + day, short ? 0 : 1); draw(); } }),
          s.onboarded ? null : h('button', { class: 'btn small', type: 'button', text: 'अपनी रफ़्तार चुनिए', onclick: () => bus.emit('onboard') }))),
      h('div', { class: 'today' }, h('ol', { class: 'plan' }, items), side));
    clear(el).append(page);
  };
  draw();
  const off = bus.on('data', (id) => { if (document.activeElement && document.activeElement.id === 'td-diary') return; draw(); });
  return off;
}
