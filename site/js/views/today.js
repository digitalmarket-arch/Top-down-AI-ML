// Today: one session planned from what is due and what comes next.
import { h, clear, bus, dayKey, dayNum, addDays, fmtDate, fmtWeekday, fmtMin, fmtWd, fmtMonth, toast } from '../core.js';
import { STAGES, STEP_TYPE, settings, nextSteps, stepsDoneOn, cardCounts, dueWork, mod, setStep, streak, week, overall, forecast, phaseOf, currentModule, weeklyMinutes, saveEntry, journalEntries, progress, rebuildMinutes, REBUILD_GAPS } from '../course.js';
import { QUIZ_REPEAT, WEEKLY_REVIEW } from '../plan.js';
import { uiGet, uiSet } from '../store.js';
import { keepFocus, redrawer } from '../ui/redraw.js';

const DIARY = 5;        // minutes for the three lines of the diary
const SHORT_CARDS = 10; // minutes of cards on a short day; with the diary that is the promised quarter of an hour
const WORTH = 10;       // minutes left after the repeats that are enough to begin a longer step
const OPTIONAL = 'चाहें तो';

const sum = (steps) => steps.reduce((n, s) => n + s.minutes, 0);
/** Minutes for `n` cards: four a minute, at least 3 and at most 15. */
const cardMinutes = (n) => (n ? Math.min(15, Math.max(3, Math.ceil(n / 4))) : 0);
/** Is the weekly review open on `day`? It is offered on Saturday and Sunday, once in a week from Monday to Sunday. */
function reviewOpen(day) {
  const wd = (dayNum(day) + 3) % 7; // Monday is 0
  const monday = addDays(day, -wd);
  return wd >= 5 && !journalEntries().some((e) => e.kind === 'weekly' && e.day >= monday && e.day <= day);
}

export function today(el) {
  let drawnOn = '';
  const draw = () => {
    const s = settings();
    const day = drawnOn = dayKey();
    const short = !!uiGet('minday:' + day, 0);
    const cc = cardCounts(day);
    const due = dueWork(day);
    const act = week(day);
    const todayAct = act[act.length - 1];
    const target = short ? SHORT_CARDS + DIARY : s.minutes;
    const all = overall();
    const fc = forecast(s);
    const cur = currentModule();
    const curReady = mod(cur).ready;

    // The time for new steps is what the rest of the day leaves: cards, diary, the repeats that are due and those
    // already done today. Steps done today stay in the list and keep their share, so the day does not grow by working.
    const done = stepsDoneOn(day);
    const rebuildNow = short ? null : due.rebuildsNow[0];
    const quizNow = short ? null : due.quizzesNow[0];
    const weekly = !short && reviewOpen(day);
    const repeats = (rebuildNow ? rebuildMinutes(rebuildNow.mid) : 0) + (quizNow ? QUIZ_REPEAT : 0) + Math.max(0, todayAct.min - sum(done));
    const reviewTime = weekly && !s.weekend ? WEEKLY_REVIEW : 0; // extra weekend hours have room for it
    const left = s.minutes - DIARY - cardMinutes(todayAct.cards + cc.now) - repeats - reviewTime - sum(done);
    const steps = nextSteps(Math.max(1, left));
    // One step is always offered. When the repeats leave less time than it takes, it is begun today or only optional.
    const tooLong = steps.length > 0 && steps[0].minutes > left;
    const begin = !short && tooLong && !done.length && repeats + reviewTime > 0 && left >= WORTH;
    const optional = short || (tooLong && !begin && (done.length > 0 || repeats + reviewTime > 0));

    const items = [];
    const row = (time, ...kids) => items.push(h('li', null, h('div', { class: 't', text: time }), h('div', null, kids)));

    // 1. what comes back: cards, the weekly review, rebuild, quiz
    if (cc.now) {
      const parts = [cc.due ? `${cc.due} दोहराने ${cc.due === 1 ? 'का' : 'के'}` : '', cc.freshToday ? `${cc.freshToday} ${cc.freshToday === 1 ? 'नया' : 'नए'}` : ''].filter(Boolean).join(', ');
      const n = short ? Math.min(cc.now, 10) : cc.now;
      row(fmtMin(short ? SHORT_CARDS : cardMinutes(cc.now)),
        h('h3', { text: `Revision: ${n} ${n === 1 ? 'card' : 'cards'}` }),
        h('p', { text: cc.freshToday ? `${short ? '' : `${parts}। `}नया काम शुरू करने से पहले यह कीजिए; याददाश्त सबसे ज़्यादा यहीं बनती है।` : 'ये cards आज लौटे हैं क्योंकि आप इन्हें भूलने के क़रीब हैं। नया काम शुरू करने से पहले यह कीजिए।' }),
        h('a', { class: 'btn primary small', href: '#review', text: 'Revision शुरू कीजिए' }));
    } else {
      row('', h('h3', { text: cc.total ? 'Revision: आज कोई card बाक़ी नहीं' : 'Revision: अभी कोई card नहीं' }),
        h('p', { text: todayAct.cards ? 'आज के cards हो चुके हैं। अगले cards अपने दिन पर लौटेंगे।' : cc.total ? 'अगले cards अपने दिन पर लौटेंगे।' : 'Cards तब शुरू होंगे जब आप किसी module के cards Revision में जोड़ेंगे।' }));
      if (todayAct.cards) items[0].dataset.done = '1';
    }
    if (rebuildNow) {
      row(fmtMin(rebuildMinutes(rebuildNow.mid)), h('h3', { text: `दोबारा बनाइए: ${mod(rebuildNow.mid).title}` }),
        h('p', { text: `${REBUILD_GAPS[rebuildNow.round - 1]} दिन वाला rebuild (${rebuildNow.round}/4): शून्य से, बिना देखे और बिना AI के। आज इसे नए step की जगह कर सकते हैं।` }),
        h('a', { class: 'btn small', href: `#m-${rebuildNow.mid}-rebuild`, text: 'Rebuild खोलिए' }));
    }
    if (quizNow) {
      row(fmtMin(QUIZ_REPEAT), h('h3', { text: `एक हफ़्ते बाद का quiz: ${mod(quizNow.mid).title}` }),
        h('p', { text: 'वही quiz, बिना notes और बिना AI के। इससे पता चलता है कि क्या सच में टिका।' }),
        h('a', { class: 'btn small', href: `#m-${quizNow.mid}-quiz`, text: 'Quiz खोलिए' }));
    }
    if (weekly) {
      row(fmtMin(WEEKLY_REVIEW), h('h3', { text: 'हफ़्ते का review' }),
        h('p', { text: 'पहले बिना कुछ देखे याद कीजिए कि इस हफ़्ते क्या-क्या किया, फिर लिखिए: क्या बना, कहाँ अटके और अगले हफ़्ते का एक लक्ष्य। शनिवार या रविवार, एक बार काफ़ी है।' }),
        h('a', { class: 'btn small', href: '#journal', text: 'Review लिखिए', onclick: () => uiSet('jform', 'weekly') }));
    }

    // 2. the steps: those done today, then the next ones
    const tick = (st, isDone) => h('input', { type: 'checkbox', class: 'check', id: `td-${st.mid}-${st.sid}`, checked: isDone, 'aria-label': `${st.title}: हो गया`, onchange: (e) => { const on = e.target.checked; setStep(st.mid, st.sid, on); if (on) toast('Step पूरा हुआ।'); } });
    const tickLabel = (st, isDone) => h('label', { class: 'row small', for: `td-${st.mid}-${st.sid}` }, tick(st, isDone), 'हो गया');
    for (const st of done) {
      row(fmtMin(st.minutes), h('h3', { text: st.title }), h('div', { class: 'row' }, tickLabel(st, true)));
      items[items.length - 1].dataset.done = '1';
    }
    if (!steps.length) {
      if (curReady) {
        row('', h('h3', { text: 'पूरा course हो चुका है' }),
          h('p', { text: 'सारे modules के steps पूरे हैं। अब Revision और दोबारा बनाना जारी रखिए, ताकि सीखा हुआ टिका रहे।' }),
          h('a', { class: 'btn small', href: '#roadmap', text: 'Roadmap देखिए' }));
      } else {
        row('', h('h3', { text: `अगला module: ${mod(cur).title}` }),
          h('p', { text: `यह module अभी लिखा नहीं गया है। जो modules लिखे जा चुके हैं, उनके सारे steps आप पूरे कर चुके हैं। अगला module आने तक Revision कीजिए और पुराने projects दोबारा बनाइए, ताकि सीखा हुआ टिका रहे।` }),
          h('div', { class: 'row' }, cc.now ? null : h('a', { class: 'btn small', href: '#review', text: 'Revision खोलिए' }), h('a', { class: 'small', href: '#m-' + cur, text: 'इस module में क्या आएगा' })));
      }
    }
    if (optional && !short && steps.length) {
      row('', h('h3', { text: done.length ? 'आज का नया काम पूरा हुआ' : 'आज का समय दोहराने में जाएगा' }),
        h('p', { text: 'समय और मन हो, तभी अगला step शुरू कीजिए। न हो, तो सीधे डायरी लिखिए; यह step कल यहीं मिलेगा।' }));
    }
    const note = short ? '; आज सिर्फ़ शुरू करना भी ठीक है, बाक़ी कल वहीं से' : begin ? '; आज जितना हो पाए उतना काफ़ी है, बाक़ी कल वहीं से' : optional ? '' : null;
    steps.slice(0, note === null ? undefined : 1).forEach((st, i) => {
      row(optional ? OPTIONAL : fmtMin(begin ? left : st.minutes), h('h3', { text: st.title }),
        h('p', null, mod(st.mid).title, h('br'), h('span', { class: 'small', text: `${STAGES[st.stage].name} (${st.stage + 1}/5), ${STEP_TYPE[st.type] || st.type}${note === null ? '' : `। पूरा step ${fmtMin(st.minutes)} का है${note}।`}` })),
        h('div', { class: 'row' },
          h('a', { class: 'btn small' + (i || optional || cc.now ? '' : ' primary'), href: `#m-${st.mid}-steps`, text: 'यह step खोलिए', onclick: () => uiSet('open:' + st.mid, st.sid) }), tickLabel(st, false)));
    });

    // 3. diary
    const about = done[done.length - 1] || steps[0];
    const ta = h('textarea', { id: 'td-diary', maxlength: '4000', placeholder: 'आज क्या किया, क्या समझ आया, कहाँ अटके?', value: uiGet('draft:diary', ''), oninput: (e) => uiSet('draft:diary', e.target.value) });
    const save = () => {
      const text = ta.value.trim();
      if (!text) { toast('पहले कुछ लिखिए।'); ta.focus(); return; }
      ta.value = '';
      uiSet('draft:diary', '');
      saveEntry({ kind: 'note', text, mod: about ? about.mid : '' });
      toast('डायरी में सहेज लिया।');
    };
    row(fmtMin(DIARY), h('h3', { text: 'डायरी: आज की तीन lines' }),
      h('p', { text: 'अपने शब्दों में लिखना सीख को पक्का करता है, और अटकनों का हिसाब रखता है।' }),
      h('div', { class: 'form' }, h('label', { class: 'sr', for: 'td-diary', text: 'आज की डायरी' }), ta,
        h('div', { class: 'row' }, h('button', { class: 'btn small', type: 'button', id: 'td-save', text: 'डायरी में सहेजिए', onclick: save }),
          h('a', { class: 'small', href: '#journal', text: 'पूरी डायरी' }))));

    const curPhase = phaseOf(cur);
    const pr = progress(cur);
    const wkTotal = act.reduce((a, d) => a + d.min, 0);
    const maxMin = Math.max(target, ...act.map((d) => d.min));
    const side = h('aside', { class: 'side' },
      h('div', null, h('h3', { text: 'लगातार दिन' }), h('div', { class: 'big' }, String(streak(day)), h('small', { text: 'दिन' })),
        h('div', { class: 'week', 'aria-hidden': 'true' }, act.map((d) => h('i', { style: { '--v': String(Math.min(1, d.min / maxMin)) }, 'data-today': d.day === day ? '1' : '0', title: `${fmtMin(d.min)}` }))),
        h('div', { class: 'week' }, act.map((d) => h('span', { text: fmtWd(d.day) }))),
        h('p', { class: 'small muted', style: { margin: '6px 0 0' }, text: `पिछले 7 दिन: ${fmtMin(wkTotal)} modules का काम। आपका हफ़्ते का लक्ष्य ${fmtMin(weeklyMinutes(s))} है। इसमें नए steps के साथ दोबारा बनाना और हफ़्ते बाद का quiz भी गिना जाता है।` })),
      h('div', null, h('h3', { text: 'अपने GPT तक का रास्ता' }), h('div', { class: 'big' }, String(Math.round((all.coreDone / all.coreTotal) * 100)), h('small', { text: '% पूरा' })),
        h('div', { class: 'meter', style: { '--p': String(all.coreDone / all.coreTotal) } }, h('i')),
        h('p', { class: 'small muted', style: { margin: '8px 0 0' }, text: `इस रफ़्तार से Phase 4 लगभग ${fmtMonth(fc.phases.p4.day)} तक।` })),
      h('div', null, h('h3', { text: 'अभी आप यहाँ हैं' }),
        h('p', { style: { margin: '2px 0 6px' } }, h('a', { href: `#m-${cur}`, text: mod(cur).title })),
        h('p', { class: 'small muted', style: { margin: 0 }, text: `Phase ${curPhase.n}: ${curPhase.title}। ${curReady ? `इस module के ${pr.done}/${pr.total} steps हो चुके हैं।` : 'यह module अभी लिखा नहीं गया है।'}` })));

    const lede = short
      ? (cc.now ? 'छोटा दिन, 15 मिनट: पहले cards, फिर डायरी। नया step ज़रूरी नहीं।' : 'छोटा दिन: आज कोई card बाक़ी नहीं, इसलिए डायरी काफ़ी है। नया step ज़रूरी नहीं।')
      : `आपका रोज़ का समय ${fmtMin(s.minutes)} है: पहले Revision, फिर नया काम, आख़िर में डायरी।`;
    const page = h('div', { class: 'page' },
      h('div', { class: 'head', style: { '--p': String(Math.min(1, todayAct.min / Math.max(10, target - 15))) } }, h('div', { class: 'fill' }),
        h('h1', { text: 'आज का session' }),
        h('p', { class: 'lede', text: `${fmtWeekday(day)}, ${fmtDate(day)}। ${lede}` }),
        h('div', { class: 'row', style: { 'margin-top': '14px' } },
          h('button', { class: 'btn small' + (short ? ' primary' : ''), type: 'button', id: 'td-short', 'aria-pressed': String(short), text: short ? 'पूरा session दिखाइए' : 'आज सिर्फ़ 15 मिनट हैं', onclick: () => { uiSet('minday:' + day, short ? 0 : 1); keepFocus(el, draw); } }),
          s.onboarded ? null : h('button', { class: 'btn small', type: 'button', text: 'अपनी रफ़्तार चुनिए', onclick: () => bus.emit('onboard') }))),
      h('div', { class: 'today' }, h('ol', { class: 'plan' }, items), side));
    clear(el).append(page);
  };
  draw();
  const page = redrawer(el, draw);
  const off = bus.on('data', page.ask);
  // On a phone the page can stay open overnight: when the learner comes back it must show the new day.
  const wake = () => { if (drawnOn !== dayKey()) page.ask(); };
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('focus', wake);
  return () => {
    off();
    page.stop();
    document.removeEventListener('visibilitychange', wake);
    window.removeEventListener('focus', wake);
  };
}
