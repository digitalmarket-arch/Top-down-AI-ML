// Today: the day's work, planned from what is due and what comes next.
import { h, clear, bus, dayKey, dayNum, addDays, fmtDate, fmtWeekday, fmtMin, fmtWd, fmtMonth, toast } from '../core.js';
import { STAGES, STEP_TYPE, settings, nextSteps, stepsDoneOn, repeatsDoneOn, cardCounts, dueWork, activity, mod, setStep, streak, week, overall, forecast, phaseOf, currentModule, weeklyMinutes, saveEntry, journalEntries, progress, rebuildMinutes, REBUILD_GAPS } from '../course.js';
import { QUIZ_REPEAT, WEEKLY_REVIEW } from '../plan.js';
import { uiGet, uiSet } from '../store.js';
import { keepFocus, onePress, redrawer } from '../ui/redraw.js';
import { SHORT_DAY } from './review.js';

const DIARY = 5;        // minutes for the three lines of the diary
const SHORT_CARDS = 10; // minutes for the cards of a short day (SHORT_DAY); with the diary that is the promised quarter of an hour
const WORTH = 10;       // minutes left that are enough to begin something longer
const MAX_STEPS = 4;    // open steps on the page at one time
const OPTIONAL = 'चाहें तो';
const LATER = 'कल भी चलेगा';

const sum = (steps) => steps.reduce((n, s) => n + s.minutes, 0);
/** Minutes for `n` cards: four a minute, at least 3 and at most 15. */
const cardMinutes = (n) => (n ? Math.min(15, Math.max(3, Math.ceil(n / 4))) : 0);
/**
 * The weekly review on `day`: 'open', 'done' (written today) or ''. It is offered on Saturday and Sunday, once in a week
 * from Monday to Sunday, when an earlier day of that week has something to look back on.
 */
function weeklyReview(day) {
  const wd = (dayNum(day) + 3) % 7; // Monday is 0
  if (wd < 5) return '';
  const monday = addDays(day, -wd);
  const entries = journalEntries().filter((e) => e.day >= monday && e.day <= day);
  const written = entries.filter((e) => e.kind === 'weekly');
  if (written.length) return written.some((e) => e.day === day) ? 'done' : '';
  for (let d = monday; d < day; d = addDays(d, 1)) {
    const a = activity(d);
    if (a.min || a.cards || entries.some((e) => e.day === d)) return 'open';
  }
  return '';
}

/**
 * A full day in the learner's minutes `s.minutes`, filled in a fixed order: cards (`cards` minutes) and diary, the weekly
 * review, one rebuild and one delayed quiz (the longer waiting one first), new steps. What is done today keeps its share,
 * so doing the work never adds more of it. A rebuild or a step that is longer than what is left is begun when WORTH
 * minutes remain; other repeats that do not fit wait for the next day. A step that is done does not push a repeat out.
 *   review    { state, time }
 *   done      the repeats of today: [{ kind, mid, time, ok }]      steps ticked today: stepsDoneOn()
 *   now       repeats to do: [{ kind, mid, round, full, time }]    later   those that wait
 *   steps     [{ …step, time }]; the time is less than its minutes when it is only begun
 *   offer     the next step when no time is left for one, or null
 */
function planDay(day, s, cards, doneSteps) {
  let left = s.minutes - DIARY - cards; // 10 or more: the shortest day has 30 minutes, the cards take 15 at most
  const review = { state: weeklyReview(day), time: WEEKLY_REVIEW };
  if (review.state && !s.weekend) left -= review.time = Math.min(WEEKLY_REVIEW, left); // extra weekend hours have room for it

  const back = repeatsDoneOn(day), due = dueWork(day);
  const done = [...back.rebuilds.map((r) => ({ kind: 'rebuild', time: rebuildMinutes(r.mid), ...r })), ...back.quizzes.map((mid) => ({ kind: 'quiz', mid, time: QUIZ_REPEAT }))];
  left -= done.reduce((n, r) => n + r.time, 0);
  const [rebuild] = back.rebuilds.length ? [] : due.rebuildsNow, [quiz] = back.quizzes.length ? [] : due.quizzesNow;
  const waiting = [rebuild && { kind: 'rebuild', full: rebuildMinutes(rebuild.mid), ...rebuild }, quiz && { kind: 'quiz', full: QUIZ_REPEAT, ...quiz }]
    .filter(Boolean).sort((a, b) => a.due.localeCompare(b.due));
  const now = [], later = [];
  for (const r of waiting) {
    const time = r.full <= left ? r.full : r.kind === 'rebuild' && left >= WORTH ? left : 0;
    if (time) now.push({ ...r, time }); else later.push(r);
    left -= time;
  }

  left -= sum(doneSteps);
  const next = nextSteps(Infinity, MAX_STEPS);
  const steps = [];
  for (const st of next) {
    const time = Math.min(st.minutes, left);
    if (time < st.minutes && time < WORTH) break;
    steps.push({ ...st, time });
    left -= time;
  }
  return { review, done, now, later, steps, offer: steps.length ? null : next[0] || null };
}

export function today(el) {
  let drawnOn = '';
  const draw = () => {
    const s = settings();
    const day = drawnOn = dayKey();
    const short = !!uiGet('minday:' + day, 0);
    const cc = cardCounts(day);
    const act = week(day);
    const todayAct = act[act.length - 1];
    const target = short ? SHORT_CARDS + DIARY : s.minutes;
    const all = overall();
    const fc = forecast(s);
    const cur = currentModule();
    const curReady = mod(cur).ready;

    const done = stepsDoneOn(day);
    const enough = short && cc.now > 0 && todayAct.cards >= SHORT_DAY; // the cards of a short day are done, though more wait
    const plan = planDay(day, s, cardMinutes(todayAct.cards + cc.now), done);
    if (short) { plan.offer = nextSteps(1)[0] || null; plan.steps = []; }
    const next = plan.steps[0] || plan.offer; // null when every written module is finished

    const items = [];
    const row = (time, ...kids) => items.push(h('li', null, h('div', { class: 't', text: time }), h('div', null, kids)));

    // 1. what comes back: cards, the weekly review, a rebuild and a quiz
    if (enough) {
      const wait = cc.now === 1 ? '1 card अभी बाक़ी है; मन हो तभी आज कीजिए, न हो तो यह कल यहीं मिलेगा।' : `${cc.now} cards अभी बाक़ी हैं; मन हो तभी आज कीजिए, न हो तो ये कल यहीं मिलेंगे।`;
      row(fmtMin(SHORT_CARDS), h('h3', { text: `Revision: ${todayAct.cards} cards` }),
        h('p', { text: `आज के लिए Revision हो गया। ${wait}` }), h('a', { class: 'small', href: '#review', text: 'बाक़ी cards खोलिए' }));
      items[0].dataset.done = '1';
    } else if (cc.now) {
      const parts = [cc.due ? `${cc.due} दोहराने ${cc.due === 1 ? 'का' : 'के'}` : '', cc.freshToday ? `${cc.freshToday} ${cc.freshToday === 1 ? 'नया' : 'नए'}` : ''].filter(Boolean).join(', ');
      const n = short ? Math.min(cc.now, SHORT_DAY) : cc.now;
      row(fmtMin(short ? SHORT_CARDS : cardMinutes(cc.now)),
        h('h3', { text: `Revision: ${n} ${n === 1 ? 'card' : 'cards'}` }),
        h('p', { text: cc.freshToday ? `${short ? '' : `${parts}। `}नया काम शुरू करने से पहले यह कीजिए; याददाश्त सबसे ज़्यादा यहीं बनती है।` : 'ये cards आज लौटे हैं क्योंकि आप इन्हें भूलने के क़रीब हैं। नया काम शुरू करने से पहले यह कीजिए।' }),
        h('a', { class: 'btn primary small', href: '#review', text: 'Revision शुरू कीजिए' }));
    } else {
      row('', h('h3', { text: cc.total ? 'Revision: आज कोई card बाक़ी नहीं' : 'Revision: अभी कोई card नहीं' }),
        h('p', { text: todayAct.cards ? 'आज के cards हो चुके हैं। अगले cards अपने दिन पर लौटेंगे।' : cc.total ? 'अगले cards अपने दिन पर लौटेंगे।' : 'Cards तब शुरू होंगे जब आप किसी module के cards Revision में जोड़ेंगे।' }));
      if (todayAct.cards) items[0].dataset.done = '1';
    }
    if (plan.review.state === 'open' && !short) {
      const less = plan.review.time < WEEKLY_REVIEW ? ' आज समय कम है, इसलिए इसे छोटा रखिए।' : s.weekend ? ' इसका समय weekend के अलग वाले समय में से है, रोज़ के समय में से नहीं।' : '';
      row(fmtMin(plan.review.time), h('h3', { text: 'हफ़्ते का review' }),
        h('p', { text: `पहले बिना कुछ देखे याद कीजिए कि इस हफ़्ते क्या-क्या किया, फिर लिखिए: क्या बना, कहाँ अटके और अगले हफ़्ते का एक लक्ष्य। शनिवार या रविवार, एक बार काफ़ी है।${less}` }),
        h('a', { class: 'btn small', href: '#journal', text: 'Review लिखिए', onclick: () => uiSet('jform', 'weekly') }));
    }
    const repeatTitle = (r) => h('h3', { text: `${r.kind === 'quiz' ? 'एक हफ़्ते बाद का quiz' : 'दोबारा बनाइए'}: ${mod(r.mid).title}` });
    const repeatLink = (r) => h('a', { class: 'btn small', href: `#m-${r.mid}-${r.kind}`, text: r.kind === 'quiz' ? 'Quiz खोलिए' : 'Rebuild खोलिए' });
    for (const r of plan.done) {
      row(fmtMin(r.time), repeatTitle(r), h('p', { text: r.kind === 'quiz' ? 'आज हो गया।' : r.ok ? 'आज दर्ज हुआ: पूरा बना।' : 'आज दर्ज हुआ: अटके। आज के लिए इतना काफ़ी है; यह rebuild आगे के दिनों में फिर आएगा।' }));
      items[items.length - 1].dataset.done = '1';
    }
    for (const r of short ? [] : plan.now) {
      const text = r.kind === 'quiz' ? 'वही quiz, बिना notes और बिना AI के। इससे पता चलता है कि क्या सच में टिका।'
        : `${REBUILD_GAPS[r.round - 1]} दिन वाला rebuild (${r.round}/4): शून्य से, बिना देखे और बिना AI के।${r.time < r.full ? ` पूरा rebuild ${fmtMin(r.full)} का है; आज जितना हो पाए उतना काफ़ी है, बाक़ी कल वहीं से।` : ''}`;
      row(fmtMin(r.time), repeatTitle(r), h('p', { text }), repeatLink(r));
    }

    // 2. the steps: those done today, then the next ones
    const tick = (st, isDone) => h('input', { type: 'checkbox', class: 'check', id: `td-${st.mid}-${st.sid}`, checked: isDone, 'aria-label': `${st.title}: हो गया`, onchange: (e) => { const on = e.target.checked; setStep(st.mid, st.sid, on); if (on) toast('Step पूरा हुआ।'); } });
    const tickLabel = (st, isDone) => h('label', { class: 'row small', for: `td-${st.mid}-${st.sid}` }, tick(st, isDone), 'हो गया');
    for (const st of done) {
      row(fmtMin(st.minutes), h('h3', { text: st.title }), h('div', { class: 'row' }, tickLabel(st, true)));
      items[items.length - 1].dataset.done = '1';
    }
    if (!next) {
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
    if (plan.offer && !short) {
      row('', h('h3', { text: done.length ? 'आज का नया काम पूरा हुआ' : 'आज का समय दोहराने में जाएगा' }),
        h('p', { text: 'समय और मन हो, तभी अगला step शुरू कीजिए। न हो, तो सीधे डायरी लिखिए; यह step कल यहीं मिलेगा।' }));
    }
    for (const st of plan.offer ? [plan.offer] : plan.steps) {
      const full = `। पूरा step ${fmtMin(st.minutes)} का है`;
      const note = short ? `${full}; आज सिर्फ़ शुरू करना भी ठीक है, बाक़ी कल वहीं से।` : plan.offer ? `${full}।` : st.time < st.minutes ? `${full}; आज जितना हो पाए उतना काफ़ी है, बाक़ी कल वहीं से।` : '';
      row(plan.offer ? OPTIONAL : fmtMin(st.time), h('h3', { text: st.title }),
        h('p', null, mod(st.mid).title, h('br'), h('span', { class: 'small', text: `${STAGES[st.stage].name} (${st.stage + 1}/5), ${STEP_TYPE[st.type] || st.type}${note}` })),
        h('div', { class: 'row' },
          h('a', { class: 'btn small' + (st !== next || plan.offer || cc.now ? '' : ' primary'), href: `#m-${st.mid}-steps`, text: 'यह step खोलिए', onclick: () => uiSet('open:' + st.mid, st.sid) }), tickLabel(st, false)));
    }

    // 3. diary
    const about = done[done.length - 1] || next;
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

    // 4. repeats that are due but do not fit into today
    for (const r of short ? [] : plan.later) row(LATER, repeatTitle(r), h('p', { text: 'आज के समय में इसकी जगह नहीं है, इसलिए आज इसे छोड़ सकते हैं। यह आगे के दिनों में फिर यहाँ मिलेगा।' }), repeatLink(r));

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
      ? (enough ? 'छोटा दिन: आज के cards हो चुके हैं, अब डायरी काफ़ी है। नया step ज़रूरी नहीं।' : cc.now ? 'छोटा दिन, 15 मिनट: पहले cards, फिर डायरी। नया step ज़रूरी नहीं।' : 'छोटा दिन: आज कोई card बाक़ी नहीं, इसलिए डायरी काफ़ी है। नया step ज़रूरी नहीं।')
      : `आपका रोज़ का समय ${fmtMin(s.minutes)} है: पहले Revision, फिर नया काम, आख़िर में डायरी।`;
    const page = h('div', { class: 'page' },
      h('div', { class: 'head', style: { '--p': String(Math.min(1, todayAct.min / Math.max(10, target - 15))) } }, h('div', { class: 'fill' }),
        h('h1', { text: 'आज का काम' }),
        h('p', { class: 'lede', text: `${fmtWeekday(day)}, ${fmtDate(day)}। ${lede}` }),
        h('div', { class: 'row', style: { 'margin-top': '14px' } },
          h('button', { class: 'btn small' + (short ? ' primary' : ''), type: 'button', id: 'td-short', 'aria-pressed': String(short), text: short ? 'पूरा काम दिखाइए' : 'आज सिर्फ़ 15 मिनट हैं', onclick: () => { uiSet('minday:' + day, short ? 0 : 1); keepFocus(el, draw); } }),
          s.onboarded ? null : h('button', { class: 'btn small', type: 'button', id: 'td-pace', text: 'अपनी रफ़्तार चुनिए', onclick: () => bus.emit('onboard') }))),
      h('div', { class: 'today' }, h('ol', { class: 'plan', id: 'td-plan', tabindex: '-1', 'aria-label': 'आज का काम' }, items), side));
    clear(el).append(page);
  };
  draw();
  const page = redrawer(el, draw, '#td-plan'); // a control can go with its row
  const free = onePress(el); // after a tick the rows move, and another box stands under the pointer
  const off = bus.on('data', page.ask);
  // On a phone the page can stay open overnight: when the learner comes back it must show the new day.
  const wake = () => { if (drawnOn !== dayKey()) page.ask(); };
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('focus', wake);
  return () => {
    off();
    free();
    page.stop();
    document.removeEventListener('visibilitychange', wake);
    window.removeEventListener('focus', wake);
  };
}
