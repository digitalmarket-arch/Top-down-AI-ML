// Settings: pace, new cards, theme, where the work is kept, backup and import, erase everything, about the course.
// The page is built once. Whatever changes later (another tab, sync, an import) is written into the elements that are
// already there, so that neither the keyboard focus nor a half-typed text is lost.
import { h, clear, bus, $$, debounce, session, toast, copyText, dayKey, fmtDate, fmtMonth, fmtHours } from '../core.js';
import { course, settings, setSettings, mod } from '../course.js';
import { exportAll, importAll, wipeAll, stable, storage } from '../store.js';
import { cap } from '../caps.js';
import { status, problem, retry } from '../sync.js';
import { confirmDialog } from '../ui/dialog.js';
import { commentLine } from '../ui/comment.js';
import { applyTheme } from '../app.js';
import { seg, paceLines, MIN_OPTS, DAY_OPTS, WEEKEND_OPTS } from './home.js';

const THEME_OPTS = [['auto', 'अपने आप'], ['light', 'उजला'], ['dark', 'गहरा']];
const MAX_NEW_CARDS = 20;

const SYNC_NOW = { local: 'सिर्फ़ इस browser में सहेजा जा रहा है', saving: 'सहेजा जा रहा है', synced: 'सहेजा गया', error: 'Sync रुका है' };
const ON_ACCOUNT = 'आपका काम आपके Claude account से जुड़ा है। उसी account से phone या laptop पर यह page खोलेंगे तो यही प्रगति मिलेगी।';
const SYNC_MEANS = { local: 'यह प्रगति किसी दूसरे phone या laptop पर नहीं दिखेगी, और browser का data साफ़ करने पर चली जाएगी। बीच-बीच में backup लेते रहिए।', saving: ON_ACCOUNT, synced: ON_ACCOUNT, error: '' };

const NOT_A_BACKUP = 'यह AI साधना का backup नहीं लगता।';
let noFiles = false; // the app around the page has said that it cannot save files: not offered again in this visit
/**
 * The backup file on its way. The question of the host can stay open while the learner leaves Settings and comes back,
 * so this belongs to the visit and not to one drawing of the page. `outcome`: how it ended, until a page has shown it;
 * `draw`: draws the state in the Settings page that is open now.
 */
const saving = { on: false, outcome: '', draw: null };

/** A document in the learner's words, for "<name> इतना बड़ा हो गया है": so every name is masculine singular. */
function docName(id) {
  const [, kind, rest] = /^(journal|own-cards|act|prog|srs)-(.+)$/.exec(id || '') || [];
  if (kind === 'journal') return `डायरी का ${fmtMonth(rest + '-01')} वाला हिस्सा`;
  if (kind === 'own-cards') return `आपके बनाए cards का ${fmtMonth(rest + '-01')} वाला हिस्सा`;
  if (kind === 'act') return `रोज़ के काम का ${rest} वाला हिसाब`;
  if (kind && mod(rest)) return `Module "${mod(rest).title}" का data`;
  return 'आपके data का एक हिस्सा';
}
function problemText(p) {
  if (!p) return '';
  if (p.kind === 'too-big') return `${docName(p.doc)} इतना बड़ा हो गया है कि account में नहीं सहेजा जा सकता। वह इस browser में है; backup ले लीजिए।`;
  if (p.kind === 'full') return 'Account का database भर गया है। नया काम सिर्फ़ इस browser में है; backup ले लीजिए।';
  if (p.kind === 'stopped') return 'Sync रुक गया है। आपका काम इस browser में सहेजा जा रहा है; backup ले लीजिए और page दोबारा खोलकर देखिए।';
  return 'Account से अभी जुड़ नहीं पा रहे। आपका काम इस browser में सुरक्षित है; जुड़ते ही account में चला जाएगा।';
}

const BELOW = { margin: '12px 0 0' }; // for what comes and goes: when it is not there it leaves no gap
/** A place for messages that a screen reader reads out: it stays on the page, only its text comes and goes. */
const speaker = (id) => h('div', { id, 'aria-live': 'polite', style: { 'scroll-margin': '80px 0 calc(84px + env(safe-area-inset-bottom))' } }); // clear of the two bars of a phone
function say(where, text, kind = 'info') {
  if (where.textContent !== text) clear(where).append(...(text ? [h('p', { class: 'note ' + kind, style: BELOW, text })] : []));
}
/** The answer to something the learner has just done: brought into view, since on a phone it can be far below the button. */
function answer(where, text, kind) {
  say(where, text, kind);
  where.scrollIntoView({ block: 'nearest' });
}
const inAccount = () => ['saving', 'synced'].includes(status());
/** Blocked or full storage and no account behind it: then nothing that changes is kept anywhere. */
const lost = () => !storage.ok && !inAccount();
const section = (title, ...kids) => h('section', { class: 'sec' }, h('h2', { text: title }), h('div', { class: 'form' }, kids));
const para = (text) => h('p', { style: { margin: 0 }, text });
const hint = (text) => h('p', { class: 'small muted', style: { margin: 0 }, text });
/** Every setting has its own time stamp, and a newer one wins on every device: write only what really changed. */
const set = (key, value) => { if (settings()[key] !== value) setSettings({ [key]: value }); };

// ---------------------------------------------------------------- pace, cards, theme
function settingsPart() {
  const pick = (key) => (value) => set(key, value);
  const now = settings();
  const segs = [
    ['minutes', seg('pf-min', 'रोज़ कितना समय', MIN_OPTS, now.minutes, pick('minutes'))],
    ['days', seg('pf-days', 'हफ़्ते में कितने दिन', DAY_OPTS, now.days, pick('days'))],
    ['weekend', seg('pf-wk', 'Weekend पर अलग से लंबा session', WEEKEND_OPTS, now.weekend, pick('weekend'))],
    ['theme', seg('pf-theme', 'Site का रंग', THEME_OPTS, now.theme, pick('theme'))], // prefs() puts it on, as it does for a theme that comes from elsewhere
  ];
  const [minutes, days, weekend, theme] = segs.map(([, el]) => el);
  // While a date is being typed the box holds half a date or a year like 0002: only a whole one in this range counts.
  const start = h('input', { type: 'date', id: 'pf-start', min: '2020-01-01', max: '2099-12-31',
    oninput: () => { if (start.value && start.validity.valid) set('start', start.value); },
    onblur: () => { start.value = settings().start || dayKey(); } });
  const cards = h('select', { id: 'pf-cards', style: { 'max-width': '240px' }, onchange: () => set('newCards', Number(cards.value)) },
    Array.from({ length: MAX_NEW_CARDS + 1 }, (_, n) => h('option', { value: String(n), text: n ? `${n} ${n === 1 ? 'card' : 'cards'}` : 'नए cards नहीं' })));

  const lines = h('ul', { class: 'pace-out' });
  const perWeek = hint('');
  const drawPace = () => {
    const p = paceLines(settings());
    clear(lines).append(...p.rows.map((r) => h('li', null, h('span', { text: r.label }),
      h('div', { class: 'pace-when' }, h('b', { text: r.text }), r.weeks ? h('small', { text: r.by }) : null))));
    perWeek.textContent = `इस रफ़्तार से modules के काम का समय: हफ़्ते में लगभग ${fmtHours(Math.round((p.perWeek / 60) * 10) / 10)}। रोज़ के 15 मिनट (cards और डायरी) और हफ़्ते का 30 मिनट का review इससे अलग हैं।`;
  };
  const draw = () => {
    const s = settings();
    for (const [key, el] of segs) for (const b of $$('button', el)) b.setAttribute('aria-pressed', String(b.id.endsWith('-' + s[key])));
    if (document.activeElement !== start) start.value = s.start || dayKey();
    cards.value = String(s.newCards);
    drawPace();
  };
  draw();

  return {
    draw,
    drawPace,
    els: [
      h('section', { class: 'sec' }, h('h2', { text: 'आपकी रफ़्तार' }),
        h('div', { class: 'pace' },
          h('div', { class: 'form' }, minutes, days, weekend,
            h('label', { class: 'field', for: 'pf-start' }, h('span', { text: 'किस दिन से शुरू' }), start)),
          h('div', { class: 'form' }, h('h3', { text: 'बचे हुए काम में कितना समय लगेगा' }), lines, perWeek))),
      section('Revision के cards',
        h('label', { class: 'field', for: 'pf-cards' }, h('span', { text: 'एक दिन में ज़्यादा से ज़्यादा कितने नए cards' }), cards),
        hint('हर नया card आगे कई बार लौटता है। 6 से शुरू करना ठीक रहता है; रोज़ का Revision 10 मिनट से लंबा होने लगे तो इसे घटा दीजिए।')),
      section('Theme', theme, hint('"अपने आप" में site वही रंग रखती है जो आपके phone या laptop का है।')),
    ],
  };
}

// ---------------------------------------------------------------- sync status
function syncPart() {
  const words = h('span', { id: 'pf-sync-now', tabindex: '-1' });
  const box = h('div', { class: 'sync', id: 'pf-sync' }, h('i'), words);
  const line = speaker('pf-sync-problem');
  const means = h('p', { class: 'small muted', style: BELOW });
  const again = h('button', { class: 'btn small', style: BELOW, type: 'button', id: 'pf-retry', text: 'दोबारा कोशिश कीजिए', onclick: () => {
    if (retry()) toast('दोबारा कोशिश हो रही है।'); else toast('अभी यहाँ से नई कोशिश नहीं हो सकती। थोड़ी देर बाद page दोबारा खोलकर देखिए।', 5000);
  } });
  const draw = () => {
    const s = status();
    const none = lost();
    box.dataset.s = none ? 'error' : s;
    words.textContent = none ? 'अभी कहीं भी सहेजा नहीं जा रहा' : SYNC_NOW[s];
    means.textContent = none ? 'यह browser data सहेजने नहीं दे रहा, इसलिए page बंद होते ही इस बार का काम चला जाएगा। बंद करने से पहले backup ले लीजिए।' : SYNC_MEANS[s];
    means.hidden = !means.textContent;
    const p = s === 'error' ? problem() : null;
    say(line, problemText(none ? null : p), 'bad');
    const focused = document.activeElement === again;
    again.hidden = !(p && p.retry); // a big or a refused document alone: the line above says what helps
    if (focused && again.hidden) words.focus({ preventScroll: true });
  };
  draw();
  return { draw, els: [section('आपका काम कहाँ सहेजा जा रहा है', h('div', null, box, line, means, again))] };
}

// ---------------------------------------------------------------- backup, import, erase
function backupPart() {
  let downloads; // undefined until the host has answered, null when it has none
  cap('downloads', Infinity).then((c) => { downloads = c; });

  const said = speaker('pf-export-said');
  const slot = h('div');
  let pressed = false; // the save was started on this drawing of the page: only then is its focus to be looked after
  const showText = () => {
    const area = h('textarea', { id: 'pf-text-out', readonly: true, rows: '6', class: 'mono', value: JSON.stringify(exportAll()) });
    const copy = h('button', { class: 'btn small', type: 'button', id: 'pf-copy', text: 'Copy', onclick: async () => {
      const ok = await copyText(area.value);
      if (ok) copy.focus({ preventScroll: true }); else area.select(); // the second way of copyText borrows the focus
      toast(ok ? 'Backup का text copy हो गया।' : 'Copy नहीं हो सका। Text चुन दिया है; उसे हाथ से copy कीजिए।', ok ? 2600 : 6000);
    } });
    clear(slot).append(h('div', { class: 'form', style: BELOW },
      h('label', { class: 'field', for: 'pf-text-out' }, h('span', { text: 'Backup का text' }), area),
      hint('इसे पूरा copy करके अपने notes में या किसी file में रख लीजिए। वापस लाने के लिए यही text नीचे paste करना होगा।'),
      h('div', { class: 'row' }, copy)));
    return copy;
  };

  const save = async () => {
    pressed = true;
    say(said, '');
    clear(slot);
    Object.assign(saving, { on: true, outcome: '' });
    draw();
    let outcome = 'saved';
    try {
      // Normally the host has answered long ago, and save() runs inside the click, as the host wants it.
      const files = downloads === undefined ? await cap('downloads', 2000) : downloads;
      if (files) await files.save({ filename: `ai-sadhana-backup-${dayKey()}.json`, data: JSON.stringify(exportAll()) });
      else outcome = 'no file';
    } catch (e) { outcome = (e && e.code) || 'no file'; }
    if (outcome === 'host_unavailable') noFiles = true;
    Object.assign(saving, { on: false, outcome });
    if (saving.draw) saving.draw();
  };
  const draw = () => {
    button.disabled = saving.on; // one question can be open at a time
    button.hidden = noFiles;
    show.hidden = !noFiles;
    const { outcome } = saving;
    if (!outcome) return;
    saving.outcome = '';
    let to = button;
    if (outcome === 'saved') say(said, 'Backup की file save के लिए दे दी गई है। देख लीजिए कि वह आपके Downloads में है।');
    else if (outcome === 'rate_limited') say(said, 'थोड़ी देर बाद फिर कोशिश कीजिए।');
    else if (outcome !== 'declined') {
      const copy = showText();
      say(said, noFiles ? 'इस app में file save नहीं हो सकती। Text copy कर लीजिए, या यही page laptop के browser में खोलकर backup लीजिए।' : 'यहाँ file नहीं बन सकी। Backup का text नीचे है; उसे copy कर लीजिए।');
      if (noFiles) to = copy;
    }
    if (pressed && [document.body, button].includes(document.activeElement)) to.focus({ preventScroll: true }); // the disabled button drops the focus
  };
  const button = h('button', { class: 'btn primary', type: 'button', id: 'pf-export', text: 'Backup लीजिए', onclick: save });
  const show = h('button', { class: 'btn', type: 'button', id: 'pf-show', text: 'Backup का text दिखाइए', onclick: showText });

  const result = speaker('pf-import-said');
  const box = h('textarea', { id: 'pf-text-in', rows: '4', class: 'mono', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off' });
  /** True when the text was read, merged and stored. */
  const take = async (text) => {
    say(result, '');
    let data;
    try { data = JSON.parse(text.trim()); } catch { answer(result, 'यह text पूरा नहीं है या backup का नहीं है। Backup का पूरा text दोबारा copy करके paste कीजिए, या उसकी file चुनिए।', 'bad'); return false; }
    if (!data || data.app !== 'ai-sadhana') { answer(result, NOT_A_BACKUP, 'bad'); return false; }
    const at = Date.parse(data.at);
    const yes = await confirmDialog({
      title: 'यह backup वापस लाएँ?',
      body: `${at ? `यह backup ${fmtDate(dayKey(at))} का है। ` : ''}Backup की प्रगति आपके अभी के काम में जुड़ जाएगी। जो चीज़ दोनों में अलग है, उसका वही रूप रहेगा जो बाद में बदला गया।`,
      okLabel: 'वापस लाइए',
    });
    if (!yes) return false;
    const before = stable(exportAll().docs);
    let n;
    try { n = importAll(data); } catch { answer(result, NOT_A_BACKUP, 'bad'); return false; }
    if (!storage.wrote && !inAccount()) {
      answer(result, 'Backup पढ़ लिया गया है, पर यह browser उसे सहेज नहीं पाया। वह सिर्फ़ इस खुले page में है और page बंद होते ही चला जाएगा। अपना backup सँभालकर रखिए।', 'bad');
      return false;
    }
    answer(result, stable(exportAll().docs) === before ? 'इस backup में कुछ नया नहीं था।' : `Backup वापस आ गया। आपके data ${n === 1 ? 'का 1 हिस्सा पढ़ा गया' : `के ${n} हिस्से पढ़े गए`}।`);
    return true;
  };
  const file = h('input', { type: 'file', id: 'pf-file', class: 'sr', accept: '.json,application/json', tabindex: '-1', 'aria-label': 'Backup की file', onchange: async () => {
    const picked = file.files[0];
    if (!picked) return;
    let text;
    try { text = await picked.text(); } catch { answer(result, 'यह file पढ़ी नहीं जा सकी। उसे दोबारा चुनिए।', 'bad'); return; } finally { file.value = ''; } // so that the same file can be chosen again
    await take(text);
  } });
  const paste = async () => {
    if (!box.value.trim()) { say(result, ''); toast('पहले backup का text paste कीजिए।'); box.focus(); return; }
    if (await take(box.value)) box.value = '';
  };

  const erased = speaker('pf-reset-said');
  const reset = async () => {
    say(erased, '');
    const yes = await confirmDialog({
      title: 'सब कुछ मिटा दें?',
      body: 'आपके steps, quiz के नतीजे, cards, डायरी और settings मिट जाएँगे। Account से sync चालू है तो आपके बाक़ी devices से भी। इसके बाद सिर्फ़ पहले से लिया हुआ backup ही इन्हें वापस ला सकता है।',
      okLabel: 'सब मिटा दीजिए',
      danger: true,
      word: 'मिटाओ',
    });
    if (!yes) return;
    for (const key of Object.keys(session)) delete session[key]; // an open quiz and the tutor talk: kept in the page, not in the store
    wipeAll();
    say(result, ''); // what an import brought is gone as well
    if (!storage.wrote && !inAccount()) {
      answer(erased, 'इस खुले page से सब हट गया है, पर यह browser इस बदलाव को सहेज नहीं पाया। पहले की सहेजी हुई प्रगति page दोबारा खोलने पर लौट सकती है।', 'bad');
      return;
    }
    toast('सब मिटा दिया गया। अब आप नई शुरुआत कर सकते हैं।', 5000);
  };

  return { draw, els: [
    section('Backup लीजिए',
      para('Backup आपकी सारी प्रगति की एक file है: steps, quiz, cards, डायरी और settings। महीने में एक बार, और Claude account बदलने से पहले ज़रूर लीजिए।'),
      h('div', null, h('div', { class: 'row' }, button, show), said, slot)),
    section('Backup वापस लाइए',
      para('Backup की file चुनिए, या उसका text नीचे paste कीजिए। वह आपके अभी के काम में जुड़ जाएगा; उससे पहले आपसे एक बार पूछा जाएगा।'),
      h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', id: 'pf-pick', text: 'Backup की file चुनिए', onclick: () => file.click() }), file),
      h('label', { class: 'field', for: 'pf-text-in' }, h('span', { text: 'या backup का text' }), box),
      h('div', null, h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', id: 'pf-import', text: 'Text से वापस लाइए', onclick: paste })), result)),
    section('सब मिटाइए',
      para('सारी प्रगति हटाकर course को पहले दिन से शुरू करने के लिए। पहले ऊपर से backup ले लीजिए।'),
      h('div', null, h('div', { class: 'row' }, h('button', { class: 'btn danger', type: 'button', id: 'pf-reset', text: 'सब मिटाइए', onclick: reset })), erased)),
  ] };
}

function about() {
  const { built, totals } = course.index;
  return section('इस course के बारे में',
    para(`पूरे course में ${totals.modules} modules हैं, लगभग ${fmtHours(totals.hours)} का काम। ${totals.ready < totals.modules ? `अभी इनमें से ${totals.ready} पूरे लिखे जा चुके हैं; बाक़ी जुड़ रहे हैं।` : 'सब पूरे लिखे जा चुके हैं।'} पिछला update: ${fmtDate(built)}।`),
    para('Course का text AI से लिखवाया गया है और फिर जाँचा गया है। इसके बाद भी कहीं ग़लती रह सकती है। ग़लती दिखे तो Claude की chat में module का नाम और ग़लती लिखकर बताइए।'),
    commentLine(),
    h('div', null, h('claude-share'))); // drawn by the host, where sharing is offered; nothing anywhere else
}

export function prefs(el) {
  const own = settingsPart();
  const sync = syncPart();
  const backup = backupPart();
  const lede = h('p', { class: 'lede' });
  const drawSync = () => {
    sync.draw();
    lede.textContent = `रफ़्तार, theme और आपकी प्रगति की सुरक्षा। हर बदलाव तुरंत लागू हो जाता है${lost() ? ', पर अभी सहेजा नहीं जा रहा; वजह नीचे "आपका काम कहाँ सहेजा जा रहा है" में लिखी है' : ''}।`;
  };
  drawSync();
  clear(el).append(h('div', { class: 'page' },
    h('div', { class: 'head' }, h('div', { class: 'fill' }), h('h1', { text: 'Settings' }),
      lede),
    own.els, sync.els, backup.els, about()));
  saving.draw = backup.draw;
  backup.draw();

  const progress = debounce(own.drawPace, 200); // the first sync of a device brings its documents one by one
  const off = [
    bus.on('data', (id) => { if (id === '*') drawSync(); if (id === '*' || id === 'meta') { own.draw(); applyTheme(); } else if (id.startsWith('prog-')) progress(); }),
    bus.on('sync', drawSync),
    bus.on('storage-failed', drawSync),
  ];
  return () => { off.forEach((stop) => stop()); saving.draw = null; };
}
