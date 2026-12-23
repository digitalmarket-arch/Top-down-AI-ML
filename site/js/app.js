// Boot, shell (navigation) and hash router.
import { h, clear, icon, bus, $, $$, debounce, toast, session, dayKey } from './core.js';
import { loadLocal, uiAll, uiRestore, storage } from './store.js';
import { course, loadIndex, loadResources, mod, termEntries, settings, setSettings, cardCounts, dueWork } from './course.js';
import { setLookups } from './md.js';
import { status, problem, retry, initSync } from './sync.js';
import { openModal } from './ui/dialog.js';
import { home, openOnboarding } from './views/home.js';
import { today } from './views/today.js';
import { roadmap } from './views/roadmap.js';
import { moduleView } from './views/module.js';
import { review } from './views/review.js';
import { resources, glossary, labs, labView } from './views/library.js';
import { article } from './views/pages.js';
import { journal } from './views/journal.js';
import { prefs } from './views/prefs.js';
import { search } from './views/search.js';

const VIEWS = {
  home, today, roadmap, review, labs, resources, glossary, journal, prefs, search,
  method: (el, r) => article(el, r, 'method'),
  tools: (el, r) => article(el, r, 'tools'),
  module: moduleView,
  lab: labView,
};
const NAV = [
  ['today', 'आज', 'today'], ['roadmap', 'Roadmap', 'roadmap'], ['review', 'Revision', 'review'], ['labs', 'Labs', 'labs'],
  ['resources', 'Resources', 'resources'], ['glossary', 'शब्दकोश', 'glossary'], null,
  ['method', 'तरीका', 'method'], ['tools', 'Tools और खर्च', 'tools'], ['journal', 'डायरी', 'journal'], ['prefs', 'Settings', 'prefs'],
];
const BOTTOM = ['today', 'roadmap', 'review', 'labs'];
const FONTS = 'https://fonts.googleapis.com/css2?family=Anek+Devanagari:wdth,wght@75..125,100..800&family=JetBrains+Mono:wght@400;600&display=swap';
const SYNC_TEXT = { local: 'सिर्फ़ इस browser में सहेजा जा रहा है', saving: 'सहेजा जा रहा है', synced: 'सहेजा गया', error: 'Sync रुका है', nowhere: 'सहेजा नहीं जा रहा' };

let main = null;
let current = { key: '', hash: '', at: undefined, done: false, cleanup: null }; // the open page; `done` when it is drawn
let opened = false; // true once a first page has been drawn
let turn = 0;      // the number of the last render: one that finds a newer number has been overtaken
let drawnDay = ''; // the study day that the page on screen was drawn for

// ---- theme ----
const root = document.documentElement;
let hostTheme = root.getAttribute('data-theme'); // what the host asked for last; it can change while the page is open
const hostWatch = new MutationObserver(applyTheme);
hostWatch.observe(root, { attributes: true, attributeFilter: ['data-theme'] });

/** Show the chosen theme; on "auto" the one of the host, and without a host the one of the device. */
export function applyTheme(changes = hostWatch.takeRecords()) {
  if (changes.length) hostTheme = root.getAttribute('data-theme');
  const { theme } = settings();
  const want = theme === 'auto' ? hostTheme : theme;
  if (want) root.setAttribute('data-theme', want); else root.removeAttribute('data-theme');
  hostWatch.takeRecords(); // the page's own change is not the host's
  for (const b of $$('[data-theme-btn]')) paintThemeButton(b);
}
const isDark = () => getComputedStyle(root).colorScheme.includes('dark');
/** The picture shows the theme in force, the name says what a press does. */
function paintThemeButton(b) {
  const dark = isDark();
  b.setAttribute('aria-label', dark ? 'उजला theme लगाइए' : 'गहरा theme लगाइए');
  clear(b).append(icon(dark ? 'moon' : 'sun', 22));
}
function themeButton() {
  const b = h('button', { class: 'iconbtn', type: 'button', 'data-theme-btn': '', onclick: () => setSettings({ theme: isDark() ? 'light' : 'dark' }) });
  paintThemeButton(b);
  return b;
}

function parse(hash) {
  const s = (hash || '').replace(/^#/, '');
  let m;
  if (!s) return { view: settings().onboarded ? 'today' : 'home' };
  if ((m = /^m-(p[0-7]m\d{1,2}|s[1-3])(?:-([a-z]+)(?:-(c\d+))?)?$/.exec(s)) && mod(m[1])) return { view: 'module', id: m[1], tab: m[2] || '', at: m[3] || '' };
  if (/^lab-[a-z0-9-]+$/.test(s) && course.index.labs.some((l) => l.id === s)) return { view: 'lab', id: s };
  if (Object.hasOwn(VIEWS, s) && s !== 'module' && s !== 'lab') return { view: s };
  return { view: 'home' };
}

function navLink([key, label, ic], withIcon = true) {
  return h('a', { href: '#' + key, 'data-nav': key }, withIcon ? icon(ic, 20) : null, h('span', { class: 'lbl', text: label }), key === 'review' ? h('span', { class: 'count', 'data-count': 'review', hidden: true }) : null);
}
function wordmark() {
  return h('a', { class: 'wordmark', href: '#home', 'aria-label': 'AI साधना: शुरुआत का page' }, 'AI ', h('span', { text: 'साधना' }));
}

function buildShell(app) {
  const rail = h('aside', { class: 'rail' },
    wordmark(),
    h('nav', { class: 'nav', 'aria-label': 'मुख्य' }, NAV.map((n) => (n ? navLink(n) : h('hr')))),
    h('div', { class: 'rail-foot' },
      h('div', { class: 'row' }, h('a', { class: 'btn quiet small', href: '#search' }, icon('search', 17), 'खोजिए'), themeButton()),
      h('div', { class: 'sync', id: 'sync', 'data-s': 'local' }, h('i'), h('span', { text: SYNC_TEXT.local })),
      h('p', { class: 'sr', role: 'status' })));
  const top = h('header', { class: 'topbar' }, wordmark(),
    h('a', { class: 'iconbtn', href: '#search', 'aria-label': 'खोजिए' }, icon('search', 22)),
    themeButton());
  main = h('main', { class: 'main', id: 'main', tabindex: '-1' });
  const bottom = h('nav', { class: 'tabs-bottom', 'aria-label': 'मुख्य' },
    BOTTOM.map((k) => { const n = NAV.find((x) => x && x[0] === k); return h('a', { href: '#' + k, 'data-nav': k }, icon(n[2], 22), h('span', { text: n[1] }), k === 'review' ? h('span', { class: 'count', 'data-count': 'review', hidden: true }) : null); }),
    h('button', { type: 'button', 'data-nav': 'more', 'aria-haspopup': 'dialog', onclick: openMore }, icon('more', 22), h('span', { text: 'और' })));
  clear(app).append(h('div', { class: 'shell' }, rail, h('div', null, top, main)), bottom);
}

function openMore() {
  const sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'और pages', onclick: (e) => { if (e.target.closest('a')) close(); } },
    h('nav', { class: 'nav' }, NAV.filter((n) => n && !BOTTOM.includes(n[0])).map((n) => navLink(n)), navLink(['search', 'खोजिए', 'search']), navLink(['home', 'Course के बारे में', 'home'])));
  const close = openModal(sheet);
}

// ---- where the work is kept ----
/** Blocked or full storage and no account behind it: then nothing is kept anywhere (as `lost` in views/prefs.js). */
const nowhere = () => !storage.ok && !['saving', 'synced'].includes(status());

let stopped = ''; // what has been said aloud about a stop: '', 'error' or 'nowhere'
/** The rail says where the work is kept. When something is wrong, the text is what helps: a new try, or the way to Settings. */
function drawSync() {
  const el = $('#sync');
  const s = nowhere() ? 'nowhere' : status();
  const p = problem();
  const explain = s === 'nowhere' || (s === 'error' && !(p && p.retry));
  const key = s + (explain ? '?' : '');
  const was = el.dataset.key || 'local';
  if (key === was) return;
  el.dataset.key = key;
  el.dataset.s = s === 'nowhere' ? 'error' : s;
  const attrs = { class: 'btn quiet small', text: SYNC_TEXT[s] };
  const words = explain ? h('a', { ...attrs, href: '#prefs', title: 'Settings में वजह देखिए' })
    : s === 'error' ? h('button', { ...attrs, type: 'button', title: 'दोबारा कोशिश कीजिए', onclick: retry })
      : h('span', { text: SYNC_TEXT[s] });
  const focused = el.lastChild === document.activeElement;
  el.lastChild.replaceWith(words);
  if (focused) { if (words.tagName === 'SPAN') words.tabIndex = -1; words.focus({ preventScroll: true }); }
  // Said aloud only when the keeping stops and when it is back: not at every tick that is being saved, and not while a
  // new try is under way, for it can fail again. A browser that never kept anything is left to the toast (warnStorage).
  const said = $('.rail [role="status"]');
  if (s === 'error' || (s === 'nowhere' && was !== 'local')) { if (stopped !== s) said.textContent = SYNC_TEXT[s]; stopped = s; }
  else if (stopped && (s === 'synced' || s === 'local')) { said.textContent = s === 'synced' ? 'Sync फिर चल रहा है' : SYNC_TEXT.local; stopped = ''; }
}

let warned = ''; // the worst that the learner has been told: '', 'account' or 'nowhere'
function warnStorage() {
  if (storage.ok) { warned = ''; return; }
  const now = nowhere() ? 'nowhere' : 'account';
  if (warned === now || warned === 'nowhere') return;
  warned = now;
  toast(now === 'nowhere' ? 'यह browser progress सहेजने नहीं दे रहा; इस बार का काम page बंद होते ही चला जाएगा।' : 'यह browser progress सहेजने नहीं दे रहा; आपका काम सिर्फ़ आपके Claude account में सहेजा जा रहा है।', 6000);
}

function markNav(route) {
  const key = route.view === 'module' ? 'roadmap' : route.view === 'lab' ? 'labs' : route.view;
  for (const a of $$('[data-nav]')) {
    const on = a.dataset.nav === key || (a.dataset.nav === 'more' && !BOTTOM.includes(key) && a.closest('.tabs-bottom'));
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
}
const refreshCounts = debounce(() => {
  const c = cardCounts();
  const w = dueWork();
  const n = c.now + w.rebuildsNow.length + w.quizzesNow.length;
  for (const el of $$('[data-count="review"]')) { el.hidden = !n; el.textContent = n > 99 ? '99+' : String(n); }
}, 120);

// ---- the place on a page ----
// The browser gives the old scroll position back at a moment of its own, often before the page is drawn, and the
// router's scroll to the top then wins. So the place is kept here, with the entry of the history it belongs to.
let settled = false; // false while a page is being drawn: where it stands then is not the learner's choice
let placeTimer = 0;
/** Where the learner was on this entry of the history (see `place`), for `render`; undefined when the entry is new. */
const kept = () => (history.state && history.state.place) || undefined;
function keepPlace() {
  clearTimeout(placeTimer);
  if (!settled) return;
  const now = place();
  if (JSON.stringify(now) === JSON.stringify(kept())) return;
  try { history.replaceState({ ...history.state, place: now }, ''); } catch { /* a browser that limits these calls: the next one counts */ }
}
function watchPlace() {
  history.scrollRestoration = 'manual';
  window.addEventListener('scroll', () => { clearTimeout(placeTimer); placeTimer = setTimeout(keepPlace, 150); }, { passive: true });
  document.addEventListener('click', keepPlace, true); // before a link leads away
  window.addEventListener('popstate', () => clearTimeout(placeTimer)); // from here on it is another entry
}

/** How far down the bar of the narrow layout covers the page; 0 in the wide layout, which has none. */
const barEnd = () => $('.topbar').getBoundingClientRect().bottom;
const scrollNow = (top) => window.scrollTo({ top, left: 0, behavior: 'instant' });

/** Where the page stands: `y`, and the step or concept at the top of the screen, for what is above it can change its height. */
function place() {
  const end = barEnd();
  const el = $$('.step, .concept', main).find((x) => x.getBoundingClientRect().bottom > end);
  const top = el ? el.getBoundingClientRect().top : Infinity;
  return top < window.innerHeight ? { y: window.scrollY, id: el.id, top } : { y: window.scrollY };
}
let hold = new AbortController(); // what `holdAt` set up last; an abort lets the page go
/**
 * Bring the page to a `place` and hold it there: a view may scroll by itself in the next frame, and a lab arrives
 * after its page and makes it longer. The learner's own hand ends it, and so does the next render.
 */
function holdAt({ y, id, top }) {
  const mine = hold = new AbortController();
  const { signal } = mine;
  const back = () => {
    const el = id && document.getElementById(id);
    if (!el) { scrollNow(y); return; }
    const now = el.getBoundingClientRect();
    // A step that was open and is closed now may be too short to reach down from where it began.
    scrollNow(window.scrollY + now.top - (top + now.height > barEnd() ? top : barEnd()));
  };
  const size = new ResizeObserver(back);
  signal.addEventListener('abort', () => size.disconnect());
  for (const hand of ['wheel', 'touchstart', 'pointerdown', 'keydown']) window.addEventListener(hand, () => mine.abort(), { capture: true, passive: true, signal });
  setTimeout(() => mine.abort(), 10000);
  back();
  size.observe(main);
  // Without gliding until the view has had its frame: a glide that has begun moves the page a little even when it is stopped.
  root.style.scrollBehavior = 'auto';
  requestAnimationFrame(() => { if (!signal.aborted) back(); root.style.scrollBehavior = ''; });
}

/**
 * Draw the page of the address. `at`: draw the open page again and keep it at that place (see `place`).
 * The file of a view can arrive after the learner has moved on: such a late render leaves the page alone.
 */
async function render(at) {
  const mine = ++turn;
  hold.abort();
  settled = false;
  const route = parse(location.hash);
  const key = route.view + ':' + (route.id || '');
  const { hash } = location;
  // Asked for once more before it was drawn, as by a double click: it is still a new page, and its place is still wanted.
  if (!current.done && hash === current.hash) at = at || current.at;
  const sameView = key === current.key && current.done;
  if (current.cleanup) { try { current.cleanup(); } catch (e) { console.error(e); } }
  current = { key, hash, at, done: false, cleanup: null };
  drawnDay = dayKey();
  markNav(route);
  if (!sameView) clear(main);
  let cleanup = null;
  try {
    cleanup = await VIEWS[route.view](main, route, sameView);
  } catch (e) {
    console.error(e);
    if (mine === turn) errorPage(e);
  }
  if (mine !== turn) { if (typeof cleanup === 'function') cleanup(); return; }
  if (typeof cleanup === 'function') current.cleanup = cleanup;

  const title = $('h1', main);
  document.title = (title ? `${title.textContent.trim()} | ` : '') + 'AI साधना';
  // A view may have put the focus on something of its own. When the site opens, the focus stays where the browser has it.
  if (!sameView && opened && !main.contains(document.activeElement)) main.focus({ preventScroll: true });

  if (at) holdAt(at);
  else if (route.at && document.getElementById('c-' + route.at)) { /* a named concept: the view has scrolled to it */ }
  else if (!sameView) scrollNow(0);
  else { const strip = $('.mtabs', main); if (strip && strip.getBoundingClientRect().top < barEnd()) strip.scrollIntoView({ block: 'start', behavior: 'instant' }); }
  current.done = opened = settled = true;
}
export const rerender = () => render(place());

const reopen = () => { current.key = 'again'; render(); }; // as a new page: from its top, with the focus on it
/** What a page shows that cannot be drawn. `again` is what the button does. */
export function errorPage(e, again = reopen) {
  clear(main).append(h('div', { class: 'page narrow' }, h('div', { class: 'head' }, h('h1', { text: 'यह page खुल नहीं पाया।' })),
    h('div', { class: 'note bad' }, h('p', { text: 'Internet चल रहा है या नहीं, देख लीजिए और दोबारा कोशिश कीजिए। फिर भी न खुले तो Claude की chat में यह line लिखकर बताइए:' }), h('p', { class: 'mono', text: String((e && e.message) || e) })),
    h('p', { style: { 'margin-top': '18px' } }, h('button', { class: 'btn', type: 'button', text: 'दोबारा कोशिश कीजिए', onclick: again }))));
}

/**
 * A page that stays open past 3 a.m. shows yesterday: draw it again, but not under the hands of someone who is writing.
 * Revision looks after the day itself, and does not start a session again that is under way.
 */
const WRITING = 'textarea, select, input:not([type="checkbox"], [type="radio"], [type="range"])';
async function checkDay() {
  const at = document.activeElement || document.body;
  if (document.visibilityState !== 'visible' || dayKey() === drawnDay || at.matches(WRITING) || $('.scrim')) return;
  refreshCounts();
  if (current.key === 'review:') return;
  const held = main.contains(at) && at !== main;
  await rerender();
  if (held && !at.isConnected) ((at.id && document.getElementById(at.id)) || main).focus({ preventScroll: true });
}

async function start(saved) {
  loadLocal();
  if (saved && saved.ui) uiRestore(saved.ui);
  if (saved && saved.session) Object.assign(session, saved.session);
  applyTheme();
  const app = $('#app');
  try {
    await loadIndex();
  } catch (e) {
    $('#boot-msg').textContent = 'Course की सूची load नहीं हो सकी। Page दोबारा खोलकर देखिए।';
    console.error(e);
    return;
  }
  setLookups({ term: termEntries, res: (id) => course.resMap.get(id) || null, mod });
  buildShell(app);
  document.head.append(h('link', { rel: 'stylesheet', href: FONTS })); // now, not in index.html: the first drawing must not wait for another host
  drawSync();
  loadResources().catch(() => {});
  if (saved && saved.hash && saved.hash !== location.hash) location.hash = saved.hash;
  watchPlace();
  window.addEventListener('hashchange', () => render(kept())); // Back and Forward lead to the old place, a link to the top
  // A link to the open address changes no hash and does nothing. One that names a concept must lead to it once more, so
  // the page is drawn again; for the others that would only cut off an answer of गुरु or a Revision session.
  document.addEventListener('click', (e) => {
    const link = e.target.closest && e.target.closest('a[href^="#"]');
    if (link && link.getAttribute('href') === location.hash && parse(location.hash).at && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.shiftKey) render();
  });
  bus.on('data', (id) => {
    refreshCounts();
    if (id === '*' || id === 'meta') applyTheme(); // chosen here, in another tab or on another device
    if (id === '*') { drawSync(); warnStorage(); } // an erase can make room in a full browser
  });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme());
  bus.on('onboard', openOnboarding);
  refreshCounts();
  await render(saved && typeof saved.y === 'number' ? { y: saved.y } : kept());
  setInterval(checkDay, 60000);
  document.addEventListener('visibilitychange', checkDay);

  // The account may keep what this browser refuses to, so the warning waits a moment for the host's answer.
  const synced = Promise.resolve().then(initSync).catch((e) => console.warn('sync', e));
  bus.on('sync', drawSync);
  bus.on('storage-failed', drawSync);
  await Promise.race([synced, new Promise((done) => { setTimeout(done, 5000); })]);
  warnStorage();
  bus.on('sync', warnStorage);
  bus.on('storage-failed', warnStorage);
}

const hot = window.claude && window.claude.hot;
try { if (hot && hot.snapshot) hot.snapshot(() => ({ ui: uiAll(), hash: location.hash, y: window.scrollY, session })); } catch { /* optional */ }
if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
