// Revision: today's cards one at a time, then the rebuilds and quizzes that come back this week.
import { h, clear, bus, debounce, dayKey, dayNum, numDay, addDays, fmtDate, fmtIvl, relDay, dueLabel } from '../core.js';
import { settings, order, mod, loadModule, progress, activity, cardsOn, cardState, ownCards, cardCounts, buildQueue, rateCard, dueDay, dueWork } from '../course.js';
import { uiGet } from '../store.js';
import { preview } from '../srs.js';
import { inline } from '../md.js';
import { keepFocus } from '../ui/redraw.js';

const RATE = [[1, 'फिर से'], [2, 'मुश्किल'], [3, 'ठीक'], [4, 'आसान']];
const SHORT_DAY = 10; // cards in one session on a short day, as Today promises
const AHEAD = 7;      // days of coming rebuilds and quizzes that are listed
const TWICE = 400;    // ms: a second press this soon belongs to a double click

const onDay = (key) => `${relDay(key)}, ${fmtDate(key)} को`;
const readyOn = () => order().filter((id) => mod(id).ready && cardsOn(id));

/** The stored state of a queue item now, or undefined when the card was deleted or switched off meanwhile. */
function stateNow(item) {
  if (item.own) return ownCards().find((c) => c.id === item.own);
  return cardsOn(item.mid) ? cardState(item.mid, item.kid) : undefined;
}
/** Still to be asked today? Another tab or device may have rated it since the queue was built. */
function waiting(item) {
  const st = stateNow(item);
  return st !== undefined && (!st || !st.s || st.due <= dayNum(dayKey()));
}

/** The next day after today on which there will be cards, or ''. */
function nextCardDay(today = dayKey()) {
  const c = cardCounts(today);
  if (c.fresh > c.freshToday && settings().newCards > 0) return addDays(today, 1);
  const seen = [...readyOn().flatMap((id) => (mod(id).cardIds || []).map((k) => cardState(id, k))), ...ownCards()].filter((st) => st && st.s);
  return seen.map(dueDay).filter((d) => d > today).sort()[0] || '';
}
/** Where to switch cards on: the furthest written module that the learner has begun, else the first written one. */
function moduleForCards() {
  const ready = order().filter((id) => mod(id).ready);
  return ready.filter((id) => progress(id).done).pop() || ready[0];
}

export function review(el) {
  const head = h('div', { class: 'head' }, h('div', { class: 'fill' }), h('h1', { text: 'Revision' }),
    h('p', { class: 'lede', text: 'पहले मन में जवाब दीजिए, फिर card पलटिए। याद करने की यही कोशिश सीख को टिकाती है।' }));
  const queues = h('div', { class: 'queues' });
  const trouble = h('div'); // module files that did not load
  const flash = h('div', { class: 'flash' });
  const dues = h('ul', { class: 'duelist' });
  const oldest = h('p', { class: 'muted', hidden: true, text: 'जो सबसे ज़्यादा दिन से बाक़ी है, वह सबसे ऊपर है। वहीं से शुरू कीजिए।' });

  // mode: 'load' the queue is being built · 'front' and 'back' a card is asked · 'again' a second look, without a
  // rating · 'busy' a rating is being saved · 'end' the summary · 'empty' nothing to ask
  let mode = 'load';
  let queue = [], again = [], card = null;
  let total = 0, done = 0, missed = 0;
  let drawn = ''; // what the open card or the summary was drawn from: a change that is not about it draws nothing
  let run = 0; // number of the latest start(): an older one that is still loading must not draw

  // ---------- head counts and repeats ----------
  // All that wait are counted, but Today asks for one of each kind a day.
  const repeats = (n) => (!n ? 'आज कोई नहीं' : n === 1 ? 'बाक़ी है' : 'बाक़ी हैं; एक दिन में एक काफ़ी है');
  const drawCounts = () => {
    const today = dayKey();
    const c = cardCounts(today);
    const w = dueWork(today);
    const cards = [c.due ? `${c.due} दोहराने ${c.due === 1 ? 'का' : 'के'}` : '', c.freshToday ? `${c.freshToday} ${c.freshToday === 1 ? 'नया' : 'नए'}` : ''].filter(Boolean).join(', ');
    const box = (title, n, note) => h('div', null, h('h3', { text: title }), h('div', { class: 'big', text: String(n) }), h('p', { text: note }));
    clear(queues).append(
      box('आज के cards', c.now, cards || (c.total ? 'आज कोई बाक़ी नहीं' : 'अभी कोई जुड़ा नहीं')),
      box('Rebuild', w.rebuildsNow.length, repeats(w.rebuildsNow.length)),
      box('Quiz', w.quizzesNow.length, repeats(w.quizzesNow.length)));
    const did = activity(today).cards;
    head.style.setProperty('--p', String(did ? did / (did + c.now) : 0));
  };
  const drawDues = () => {
    const today = dayKey();
    const w = dueWork(today);
    const rows = [...w.rebuilds.map((r) => ({ ...r, what: `Rebuild ${r.round}/4`, tab: 'rebuild', open: 'Rebuild खोलिए' })),
      ...w.quizzes.map((q) => ({ ...q, what: 'एक हफ़्ते बाद का quiz', tab: 'quiz', open: 'Quiz खोलिए' }))]
      .filter((x) => x.due <= addDays(today, AHEAD)).sort((a, b) => a.due.localeCompare(b.due));
    oldest.hidden = w.rebuildsNow.length + w.quizzesNow.length < 2;
    clear(dues).append(...(rows.length ? rows.map((x) => h('li', null,
      h('div', null, h('b', { text: mod(x.mid).title }), h('div', { class: 'small muted', text: `${x.what}: ${dueLabel(x.due, today)}` })),
      h('a', { class: 'btn small', href: `#m-${x.mid}-${x.tab}`, text: x.open })))
      : [h('li', { class: 'muted', text: `अगले ${AHEAD} दिन में कोई rebuild या quiz नहीं है।` })]));
  };

  // ---------- the card session ----------
  // The next control is drawn where the pressed one was. Without this the second click of a double click on "जवाब
  // दिखाइए" would rate the card "फिर से", unread and for good. Phones may report every tap as a first click, so the
  // time counts as well. A click made with the keyboard has detail 0.
  let pressed = -Infinity;
  flash.addEventListener('click', (e) => {
    if (!e.detail || !e.target.closest('a, button')) return;
    const again = e.detail > 1 || e.timeStamp - pressed < TWICE;
    pressed = e.timeStamp;
    if (again) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  /** Draw the session area. After an action of the learner, `focus` goes to that part and the card is kept in view. */
  const show = (kids, focus) => {
    clear(flash).append(...kids.filter(Boolean));
    if (!focus) return;
    flash.querySelector(focus).focus({ preventScroll: true });
    flash.scrollIntoView({ block: 'nearest' });
  };
  const button = (id, text, onclick, cls = 'btn primary') => h('button', { class: cls, type: 'button', id, text, onclick });

  const drawCard = (moved) => {
    const look = mode === 'again';
    const open = look || mode === 'back';
    const st = stateNow(card);
    const isNew = !st || !st.s;
    const today = dayNum(dayKey());
    const next = mode === 'back' ? preview(st, isNew ? 0 : Math.max(0, today - st.last)) : null;
    // Course text has code and maths in it; what the learner typed is shown as typed.
    const side = (cls, id, text) => (card.own ? h('div', { class: cls, id, tabindex: '-1', style: { 'white-space': 'pre-line' }, text }) : inline(text, h('div', { class: cls, id, tabindex: '-1' })));
    drawn = JSON.stringify(st);
    // After a rating the focus is on this button: a screen reader then says the new question with it.
    const showBtn = button('rv-show', 'जवाब दिखाइए', reveal);
    showBtn.setAttribute('aria-describedby', 'rv-q');
    show([
      h('div', { class: 'prog' }, h('span', { text: look ? `एक बार और: ${missed - again.length} / ${missed}` : `Card ${total - queue.length} / ${total}` }), h('span', { text: look ? '' : isNew ? 'नया card' : 'दोहराव' })),
      h('div', { class: 'card' }, h('div', { class: 'from', text: card.from }), side('front', 'rv-q', card.front), open ? side('back', 'rv-a', card.back) : null),
      next ? h('div', { class: 'rate', role: 'group', 'aria-label': 'कितना याद था' }, RATE.map(([g, name]) => h('button', { type: 'button', id: 'rv-g' + g, 'data-g': g, onclick: () => rate(g) }, name, h('small', { text: fmtIvl(next[g].ivl) }))))
        : h('div', { class: 'row act' }, look ? button('rv-seen', 'देख लिया', seen) : showBtn),
      next ? h('p', { class: 'small muted hint', text: 'जितना याद था, ईमानदारी से वही चुनिए। Button पर लिखा समय बताता है कि यह card कब लौटेगा।' })
        : look ? null : h('p', { class: 'small muted hint keys', text: 'Keyboard से: Space जवाब दिखाता है, 1 से 4 तक के अंक rating देते हैं।' }),
    ], moved ? (open ? '.back' : '#rv-show') : '');
  };
  // Each acts only in its own mode: a card can still be on the page while the next queue is loading.
  function reveal() { if (mode === 'front') { mode = 'back'; drawCard(true); } }
  function seen() { if (mode === 'again') nextCard(true); }
  function rate(g) {
    if (mode !== 'back') return;
    mode = 'busy'; // rateCard announces its change before it returns: not a change to answer here
    rateCard({ ...card, st: stateNow(card) }, g);
    done++;
    if (g === 1) { missed++; again.push(card); }
    nextCard(true);
  }
  function nextCard(moved) {
    while (queue.length) {
      card = queue.shift();
      if (waiting(card)) { mode = 'front'; drawCard(moved); return; }
    }
    while (again.length) {
      card = again.shift();
      if (stateNow(card) !== undefined) { mode = 'again'; drawCard(moved); return; } // else deleted or switched off meanwhile
    }
    card = null;
    if (done) { mode = 'end'; drawEnd(moved); } else start(moved);
  }

  const endNumbers = () => {
    const left = cardCounts().now;
    return { left, day: left ? '' : nextCardDay() }; // a later day would tell the learner to stay away from the cards that are left
  };
  const drawEnd = (moved) => {
    const { left, day } = endNumbers();
    drawn = JSON.stringify({ left, day });
    show([h('div', { class: 'card', id: 'rv-end', tabindex: '-1' },
      h('h2', { text: left ? 'अभी के cards पूरे हुए' : 'आज के cards पूरे हुए' }),
      h('p', { text: `आपने ${done} ${done === 1 ? 'card देखा' : 'cards देखे'}। ${missed ? `${missed} पर "फिर से" चुना।` : 'किसी पर "फिर से" नहीं चुना।'}` }),
      left ? h('p', { text: left === 1 ? '1 card अभी बाक़ी है। आज न हो पाए तो कल यहीं मिलेगा।' : `${left} cards अभी बाक़ी हैं। आज न हो पाएँ तो कल यहीं मिलेंगे।` }) : null,
      day ? h('p', { text: `अगले cards ${onDay(day)} आएँगे।` }) : null,
      h('div', { class: 'row' }, h('a', { class: 'btn primary', id: 'rv-back', href: '#today', text: 'आज के काम पर लौटिए' }),
        left ? button('rv-more', left === 1 ? 'बचा हुआ 1 card भी कीजिए' : `बचे हुए ${left} cards भी कीजिए`, () => start(true), 'btn') : null))],
    moved ? '#rv-end' : '');
  };

  const emptyText = () => {
    const today = dayKey();
    const c = cardCounts(today);
    const w = dueWork(today);
    if (!c.total) {
      const id = moduleForCards();
      return [h('p', null, h('b', { text: 'Revision में अभी कोई card नहीं है।' }), ' Cards छोटे सवाल-जवाब हैं, जो ठीक उस दिन लौटते हैं जब आप उन्हें भूलने के क़रीब होते हैं।'),
        h('p', { text: 'जो module आप पढ़-समझ चुके हैं, उसका page खोलिए। वहाँ Cards वाले tab में "इन cards को Revision में जोड़िए" दबाइए। फिर रोज़ कुछ नए cards यहाँ आएँगे।' }),
        id ? h('p', null, h('a', { class: 'btn primary', href: `#m-${id}-cards`, text: 'Cards वाला tab खोलिए' })) : null,
        id ? h('p', { class: 'small muted', text: `Module: ${mod(id).title}` }) : null];
    }
    const cardDay = nextCardDay(today);
    const off = c.fresh && !settings().newCards ? h('p', { class: 'small muted' }, 'नए cards अभी नहीं आ रहे, क्योंकि Settings में रोज़ के नए cards 0 हैं। ', h('a', { href: '#prefs', text: 'Settings खोलिए' })) : null;
    if (w.rebuildsNow.length || w.quizzesNow.length) return [h('p', null, h('b', { text: 'आज कोई card बाक़ी नहीं है।' }), ' जो rebuild या quiz आज लौटा है, वह नीचे है।'), cardDay ? h('p', { text: `अगले cards ${onDay(cardDay)} आएँगे।` }) : null, off];
    const coming = [[cardDay, 'cards'], [w.rebuilds[0] && w.rebuilds[0].due, 'rebuild'], [w.quizzes[0] && w.quizzes[0].due, 'quiz']].filter(([d]) => d);
    const day = coming.map(([d]) => d).sort()[0];
    return [h('p', null, h('b', { text: 'आज के लिए कुछ बाक़ी नहीं है।' })),
      day ? h('p', { text: `अगली बारी ${onDay(day)}: ${coming.filter(([d]) => d === day).map(([, what]) => what).join(' और ')}।` }) : null, off];
  };

  async function start(moved = false) {
    const mine = ++run;
    mode = 'load';
    if (!flash.childElementCount) show([h('p', { class: 'empty', text: 'Cards खुल रहे हैं।' })]);
    // buildQueue leaves out a module whose file does not load; the learner must be told, not shown an empty day.
    const ids = readyOn();
    const loaded = await Promise.allSettled(ids.map(loadModule));
    const lost = ids.filter((_, i) => loaded[i].status === 'rejected');
    const items = await buildQueue();
    if (mine !== run) return;
    queue = uiGet('minday:' + dayKey(), 0) ? items.slice(0, SHORT_DAY) : items;
    again = [];
    total = queue.length; done = 0; missed = 0;
    drawCounts();
    clear(trouble);
    if (lost.length) {
      trouble.append(h('div', { class: 'note bad' }, h('p', { text: `इन modules के cards load नहीं हुए: ${lost.map((id) => mod(id).title).join('; ')}। Internet जाँचकर दोबारा कोशिश कीजिए।` }),
        button('rv-retry', 'दोबारा कोशिश कीजिए', () => start(true), 'btn small')));
    }
    if (queue.length) { nextCard(moved); return; }
    mode = 'empty';
    show(lost.length ? [] : [h('div', { class: 'empty', tabindex: '-1' }, emptyText())], moved && !lost.length ? '.empty' : '');
    if (moved && lost.length) trouble.querySelector('#rv-retry').focus();
  }

  // ---------- what happens elsewhere ----------
  const restart = debounce(() => { if (mode === 'load' || mode === 'empty') start(); }, 60); // sync brings many documents at once
  const onData = (id) => {
    drawCounts();
    if (id === '*' || id.startsWith('prog-')) drawDues();
    if (id === '*') { start(); return; } // a backup was read in, or everything was erased
    if (!/^(srs-|own-cards-|meta$|prog-)/.test(id)) return;
    if (mode === 'load' || mode === 'empty') restart();
    else if (mode === 'end') {
      if (drawn === JSON.stringify(endNumbers())) return;
      const held = flash.contains(document.activeElement);
      keepFocus(flash, drawEnd);
      if (held && !flash.contains(document.activeElement)) flash.querySelector('#rv-end').focus({ preventScroll: true });
    } else if (mode === 'again' ? stateNow(card) === undefined : (mode === 'front' || mode === 'back') && !waiting(card)) nextCard(flash.contains(document.activeElement));
    else if ((mode === 'front' || mode === 'back') && drawn !== JSON.stringify(stateNow(card))) keepFocus(flash, drawCard); // the intervals follow the newer state
  };
  // The page can stay open for days, on a phone above all. A session that is under way goes on.
  let drawnOn = dayKey();
  const newDay = () => {
    if (drawnOn === dayKey()) return;
    drawnOn = dayKey();
    drawCounts();
    drawDues();
    const held = flash.contains(document.activeElement);
    if (mode === 'back') drawCard(held); // the intervals on the buttons count from today
    else if (mode !== 'front' && mode !== 'again') start(held);
  };
  const onKey = (e) => {
    if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.scrim')) return;
    if (e.target.closest('input, textarea, select')) return;
    if ((mode === 'front' || mode === 'again') && (e.key === ' ' || e.key === 'Enter')) {
      if (e.target.closest('a, button')) return; // it presses that control
      e.preventDefault();
      if (mode === 'front') reveal(); else seen();
    } else if (mode === 'back' && /^[1-4]$/.test(e.key)) { e.preventDefault(); rate(+e.key); }
  };

  drawCounts();
  drawDues();
  clear(el).append(h('div', { class: 'page' }, head, queues, trouble, flash,
    h('section', { class: 'sec' }, h('h2', { text: 'लौटने वाले rebuild और quiz' }), oldest, dues)));
  start();
  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', newDay);
  window.addEventListener('focus', newDay);
  const clock = setInterval(newDay, 60000); // a screen that only went dark sends neither event when it wakes
  const off = bus.on('data', onData);
  return () => {
    off();
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', newDay);
    window.removeEventListener('focus', newDay);
    clearInterval(clock);
    run++;
    mode = 'left';
  };
}
