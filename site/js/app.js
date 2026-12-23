// Boot, shell (navigation) and hash router.
import { h, clear, icon, bus, $, $$, debounce, toast, session } from './core.js';
import { loadLocal, uiAll, uiRestore, storage } from './store.js';
import { course, loadIndex, loadResources, mod, termEntries, settings, setSettings, cardCounts, dueWork } from './course.js';
import { setLookups } from './md.js';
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
const SYNC_TEXT = { local: 'सिर्फ़ इस browser में सहेजा जा रहा है', saving: 'सहेजा जा रहा है', synced: 'सहेजा गया', error: 'Sync रुका है' };

let main = null;
let current = { key: '', cleanup: null };
const hostTheme = document.documentElement.getAttribute('data-theme');

export function applyTheme() {
  const t = settings().theme;
  const root = document.documentElement;
  if (t === 'light' || t === 'dark') root.setAttribute('data-theme', t);
  else if (hostTheme) root.setAttribute('data-theme', hostTheme);
  else root.removeAttribute('data-theme');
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
      h('a', { class: 'btn quiet small', href: '#search' }, icon('search', 17), 'खोजिए'),
      h('div', { class: 'sync', id: 'sync', 'data-s': 'local' }, h('i'), h('span', { text: SYNC_TEXT.local }))));
  const top = h('header', { class: 'topbar' }, wordmark(),
    h('a', { class: 'iconbtn', href: '#search', 'aria-label': 'खोजिए' }, icon('search', 22)),
    h('button', { class: 'iconbtn', type: 'button', 'aria-label': 'Light या dark theme', onclick: toggleTheme }, icon('sun', 22)));
  main = h('main', { class: 'main', id: 'main', tabindex: '-1' });
  const bottom = h('nav', { class: 'tabs-bottom', 'aria-label': 'मुख्य' },
    BOTTOM.map((k) => { const n = NAV.find((x) => x && x[0] === k); return h('a', { href: '#' + k, 'data-nav': k }, icon(n[2], 22), h('span', { text: n[1] }), k === 'review' ? h('span', { class: 'count', 'data-count': 'review', hidden: true }) : null); }),
    h('button', { type: 'button', 'data-nav': 'more', onclick: openMore }, icon('more', 22), h('span', { text: 'और' })));
  clear(app).append(h('div', { class: 'shell' }, rail, h('div', null, top, main)), bottom);
}

function toggleTheme() {
  const dark = getComputedStyle(document.documentElement).colorScheme.includes('dark');
  setSettings({ theme: dark ? 'light' : 'dark' });
  applyTheme();
}

function openMore() {
  const close = () => { scrim.remove(); document.removeEventListener('keydown', esc); };
  const esc = (e) => { if (e.key === 'Escape') close(); };
  const sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-label': 'और pages' },
    h('nav', { class: 'nav' }, NAV.filter((n) => n && !BOTTOM.includes(n[0])).map((n) => navLink(n)), navLink(['search', 'खोजिए', 'search']), navLink(['home', 'Course के बारे में', 'home'])));
  const scrim = h('div', { class: 'scrim', onclick: (e) => { if (e.target === scrim || e.target.closest('a')) close(); } }, sheet);
  document.body.append(scrim);
  document.addEventListener('keydown', esc);
}

/** The rail says where the work is kept. When sync has stopped, the text is a button that tries again. */
function drawSync({ status, retry }) {
  const s = status();
  const el = $('#sync');
  if (el.dataset.s === s) return;
  el.dataset.s = s;
  el.lastChild.replaceWith(s === 'error'
    ? h('button', { class: 'btn quiet small', type: 'button', title: 'दोबारा कोशिश कीजिए', text: SYNC_TEXT[s], onclick: retry })
    : h('span', { text: SYNC_TEXT[s] }));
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

async function render(restoreY) {
  const route = parse(location.hash);
  const key = route.view + ':' + (route.id || '');
  const sameView = key === current.key;
  if (current.cleanup) { try { current.cleanup(); } catch (e) { console.error(e); } }
  current = { key, cleanup: null };
  markNav(route);
  if (!sameView) clear(main);
  try {
    const cleanup = await VIEWS[route.view](main, route, sameView);
    if (current.key === key) current.cleanup = typeof cleanup === 'function' ? cleanup : null;
    else if (typeof cleanup === 'function') cleanup();
  } catch (e) {
    console.error(e);
    clear(main).append(h('div', { class: 'page narrow' }, h('div', { class: 'head' }, h('h1', { text: 'यह page नहीं खुल सका' })),
      h('div', { class: 'note bad' }, h('p', { text: 'Course की file load नहीं हुई। Internet जाँचकर दोबारा कोशिश कीजिए।' }), h('p', { class: 'small muted', text: String(e && e.message ? e.message : e) })),
      h('p', null, h('button', { class: 'btn', type: 'button', text: 'दोबारा कोशिश कीजिए', onclick: () => render() }))));
  }
  const to = (top) => window.scrollTo({ top, left: 0, behavior: 'instant' });
  if (typeof restoreY === 'number') to(restoreY);
  else if (route.at) { /* a named concept: the view has scrolled to it */ }
  else if (!sameView) to(0);
  else { const strip = main.querySelector('.mtabs'); if (strip && strip.getBoundingClientRect().top < 0) strip.scrollIntoView({ block: 'start', behavior: 'instant' }); }
}
export const rerender = () => render(window.scrollY);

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
  if (!storage.ok) toast('यह browser progress सहेजने नहीं दे रहा; इस बार का काम page बंद होते ही चला जाएगा।', 6000);
  loadResources().catch(() => {});
  if (saved && saved.hash && saved.hash !== location.hash) location.hash = saved.hash;
  window.addEventListener('hashchange', () => render());
  bus.on('data', refreshCounts);
  bus.on('onboard', openOnboarding);
  refreshCounts();
  await render(saved && typeof saved.y === 'number' ? saved.y : undefined);
  import('./sync.js').then((m) => { bus.on('sync', () => drawSync(m)); return m.initSync(); }).catch(() => {});
}

const hot = window.claude && window.claude.hot;
try { if (hot && hot.snapshot) hot.snapshot(() => ({ ui: uiAll(), hash: location.hash, y: window.scrollY, session })); } catch { /* optional */ }
if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
