// Lab kit: every interactive lab is one file in this folder that exports `mount(root, ctx)`.
// `root` is an empty <div class="lab">; `ctx` gives the helpers below. `mount` may return a stop function.
//
// Rules for a lab: no outside libraries or network; works from 320px wide; every control reachable by
// keyboard; colours only from ctx.colors() so light and dark both work; text in Hinglish; no animation
// that starts by itself when ctx.reduced is true.
import { h, clear, reduceMotion } from '../core.js';
import { tidy } from '../ui/seg.js';

const TOKENS = ['paper', 'surface', 'ink', 'ink-2', 'line', 'neel', 'mor', 'genda', 'kumkum', 'neel-soft', 'mor-soft', 'genda-soft', 'kumkum-soft', 'code-bg'];

function makeCtx(root, opts) {
  const stops = [];
  const ctx = {
    h,
    clear,
    hero: !!opts.hero,
    reduced: reduceMotion(),
    /** Current theme colours, e.g. c.ink, c.neel, c['ink-2']. Call again after a theme change. */
    colors() {
      const cs = getComputedStyle(document.documentElement);
      const out = {};
      for (const t of TOKENS) out[t] = cs.getPropertyValue('--' + t).trim();
      out.ink2 = out['ink-2'];
      out.mono = cs.getPropertyValue('--font-mono').trim();
      out.body = cs.getPropertyValue('--font-body').trim();
      return out;
    },
    /** Run `fn` whenever the theme changes. */
    onTheme(fn) {
      const mo = new MutationObserver(fn);
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', fn);
      stops.push(() => { mo.disconnect(); mq.removeEventListener('change', fn); });
    },
    /**
     * A canvas that fills the lab's width and stays sharp on high-density screens.
     * `draw(g, W, H)` is called with CSS-pixel sizes whenever the size or theme changes and when you call redraw().
     * Returns { el, canvas, redraw, size: () => [W, H], toLocal(event) => [x, y] }.
     */
    canvas({ aspect = 0.56, minH = 180, maxH = 460, label = '', draw }) {
      const canvas = h('canvas', { role: 'img', 'aria-label': label });
      const el = h('div', { class: 'lab-canvas' }, canvas);
      let W = 0, H = 0;
      const g = canvas.getContext('2d');
      const redraw = () => { if (!W) return; g.setTransform(1, 0, 0, 1, 0, 0); const d = window.devicePixelRatio || 1; g.scale(d, d); g.clearRect(0, 0, W, H); draw(g, W, H); };
      const fit = () => {
        const w = Math.floor(el.clientWidth);
        if (!w) return;
        const hh = Math.round(Math.min(maxH, Math.max(minH, w * aspect)));
        if (w === W && hh === H) return;
        W = w; H = hh;
        const d = window.devicePixelRatio || 1;
        canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
        canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
        redraw();
      };
      const ro = new ResizeObserver(fit);
      ro.observe(el);
      stops.push(() => ro.disconnect());
      ctx.onTheme(redraw);
      requestAnimationFrame(fit);
      return { el, canvas, redraw, size: () => [W, H], toLocal: (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; } };
    },
    /**
     * A round handle, 44 pixels wide, over one place of a canvas: dragged with a mouse or a finger, moved with the arrow
     * keys. The canvas around it gets free for scrolling the page. The canvas itself shows what can be held there.
     * `onstart()` when it is taken hold of, by finger, mouse or key, `onmove(x, y)` with canvas pixels, `onkey(dx, dy)` with one step, up is dy = 1.
     * Returns { el, place(x, y, onTop), say(text, now) }: `text` is its value for a screen reader, `now` one number of
     * it between `min` and `max`.
     */
    handle(chart, { id, label, min, max, onstart, onmove, onkey }) {
      const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
      let at = [0, 0], grip = null; // grip: from the finger to the middle of the handle, so that nothing jumps
      const el = h('div', { class: 'lab-handle', id, tabindex: '0', role: 'slider', 'aria-label': label, 'aria-valuemin': min, 'aria-valuemax': max,
        onpointerdown: (e) => { if (e.button) return; const [x, y] = chart.toLocal(e); grip = [at[0] - x, at[1] - y]; el.setPointerCapture(e.pointerId); if (onstart) onstart(); },
        onpointermove: (e) => { if (!grip) return; const [x, y] = chart.toLocal(e); onmove(x + grip[0], y + grip[1]); },
        onpointerup: () => { grip = null; },
        onpointercancel: () => { grip = null; },
        onkeydown: (e) => { const by = KEYS[e.key]; if (!by || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); if (onstart) onstart(); onkey(...by); } });
      chart.canvas.style.touchAction = 'auto';
      chart.el.append(el);
      return {
        el,
        place(x, y, onTop = false) { at = [x, y]; el.style.left = `${x}px`; el.style.top = `${y}px`; el.style.zIndex = onTop ? 2 : 1; },
        say(text, now) { el.setAttribute('aria-valuetext', text); el.setAttribute('aria-valuenow', now); },
      };
    },
    /** A labelled slider. Returns { el, input, get value(), set(v) }. */
    slider({ id, label, min, max, step = 1, value, fmt = (v) => String(v), oninput }) {
      const out = h('output', { for: id, text: fmt(value) });
      const input = h('input', { type: 'range', id, min, max, step, value, oninput: () => { const v = +input.value; out.textContent = fmt(v); if (oninput) oninput(v); } });
      const el = h('label', { class: 'lab-slider', for: id }, h('span', null, label, ' ', out), input);
      return { el, input, get value() { return +input.value; }, set(v) { input.value = v; out.textContent = fmt(+input.value); } };
    },
    button(label, onclick, { primary = false, id } = {}) {
      return h('button', { class: 'btn small' + (primary ? ' primary' : ''), type: 'button', id, text: label, onclick });
    },
    /** A row of choices; one is pressed. Returns { el, get value(), set(v) }. */
    choice({ id, label, options, value, onchange }) {
      let cur = value;
      const group = h('div', { class: 'seg', role: 'group', 'aria-label': label });
      const paint = () => { for (const b of group.children) b.setAttribute('aria-pressed', String(b.dataset.v === String(cur))); };
      for (const [v, text] of options) group.append(h('button', { type: 'button', id: `${id}-${v}`, 'data-v': String(v), text, onclick: () => { cur = v; paint(); if (onchange) onchange(v); } }));
      paint();
      return { el: h('div', { class: 'lab-choice' }, h('span', { text: label }), tidy(group)), get value() { return cur; }, set(v) { cur = v; paint(); } };
    },
    /** A labelled number that you update. Returns { el, set(text) }. */
    readout(label, value = '') {
      const b = h('b', { class: 'num', text: value });
      return { el: h('div', { class: 'lab-readout' }, h('span', { text: label }), b), set(t) { b.textContent = t; } };
    },
    /**
     * A line for screen readers only. `say(text)` reads it out once nothing new has come for half a second, so a drag is
     * one message and not a hundred. For what changes with a slider; a button's answer can be a visible role="status".
     * say('') empties the line at once and drops what was waiting: for a change that makes its text untrue.
     */
    live() {
      let wait = 0;
      const el = h('p', { class: 'sr', role: 'status' });
      stops.push(() => clearTimeout(wait));
      return { el, say(text) { clearTimeout(wait); if (text) wait = setTimeout(() => { el.textContent = text; }, 500); else el.textContent = ''; } };
    },
    controls(...kids) { return h('div', { class: 'lab-controls' }, kids); },
    readouts(...kids) { return h('div', { class: 'lab-readouts' }, kids); },
    /** The "what to try" list shown under a lab. */
    tryThis(items) { return h('div', { class: 'lab-try' }, h('b', { text: 'इसे आज़माइए' }), h('ul', null, items.map((t) => h('li', { text: t })))); },
    caption(text) { return h('p', { class: 'lab-caption', text }); },
    /**
     * An animation loop that pauses while the lab is off screen or the tab is hidden.
     * `fn(dtMs)` is called each frame. Returns { start, stop, running }.
     */
    loop(fn) {
      let raf = 0, last = 0, on = false, visible = true;
      const tick = (t) => { raf = 0; if (!on) return; const dt = last ? Math.min(64, t - last) : 16; last = t; if (visible && !document.hidden) fn(dt); raf = requestAnimationFrame(tick); };
      const io = new IntersectionObserver((es) => { visible = es[0].isIntersecting; });
      io.observe(root);
      const api = { start() { if (on) return; on = true; last = 0; raf = requestAnimationFrame(tick); }, stop() { on = false; if (raf) cancelAnimationFrame(raf); raf = 0; }, get running() { return on; } };
      stops.push(() => { api.stop(); io.disconnect(); });
      return api;
    },
    /** A seeded random generator so a demo looks the same every time: const r = ctx.rng(7); r() is in [0, 1). */
    rng(seed = 1) {
      let a = seed >>> 0;
      return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    },
    /**
     * A line that only a screen reader gets, for a result that changes with every pixel of a drag: `say(text)` reads out
     * the last text once the changes have paused. Returns { el, say }.
     */
    announcer() {
      const el = h('p', { class: 'sr', role: 'status' });
      let wait = 0;
      stops.push(() => clearTimeout(wait));
      return { el, say(text) { clearTimeout(wait); wait = setTimeout(() => { el.textContent = text; }, 600); } };
    },
    onStop(fn) { stops.push(fn); },
  };
  ctx._stops = stops;
  return ctx;
}

/**
 * Load a lab and mount it inside `el`, which must be on the page. Resolves to a function that stops and removes it.
 * `opts.ready` is the `ready` of the lab's entry in the index: without it nothing is requested, since a missing
 * file would be a failed request. `opts.hero`: the large form on the start page.
 */
export async function mountLab(id, el, opts = {}) {
  if (!/^lab-[a-z0-9-]+$/.test(id)) throw new Error('bad lab id');
  const root = h('div', { class: 'lab' + (opts.hero ? ' lab-hero' : ''), 'data-lab': id });
  el.append(root);
  if (!opts.ready) {
    root.append(h('p', { class: 'muted', style: { margin: '0' }, text: 'यह lab अभी तैयार नहीं है।' }));
    return () => root.remove();
  }

  let stopLab = null;
  let tries = 0;
  // One line through every try, so that a screen reader reads out each change of it.
  const line = h('p', { class: 'muted', role: 'status', tabindex: '-1', style: { margin: '0' } });
  root.append(line);
  const load = async () => {
    line.textContent = 'Lab खुल रही है…';
    let modu;
    // A browser remembers a module that failed, by its full address; a new #part makes a retry a real one.
    try { modu = await import(`./${id}.js${tries ? '#' + tries : ''}`); } catch (e) {
      tries++;
      console.warn(`${id} did not load:`, e);
      failed();
      return;
    }
    if (!root.isConnected) return; // the learner has left while the file was on its way
    const waiting = document.activeElement === line; // after a retry: the focus goes on into the lab
    clear(root);
    stopLab = start(modu, root, opts);
    if (waiting) { const to = root.querySelector('h3') || root; to.tabIndex = -1; to.focus({ preventScroll: true }); }
  };
  const failed = () => {
    const retry = h('button', { class: 'btn small', type: 'button', text: 'दोबारा कोशिश कीजिए', onclick: () => {
      line.focus({ preventScroll: true }); // the button is about to go
      box.remove();
      load();
    } });
    const box = h('div', null, retry);
    line.textContent = 'यह lab खुल नहीं पाया।';
    root.append(box);
    if (document.activeElement === line) retry.focus({ preventScroll: true });
  };
  await load();
  return () => { if (stopLab) stopLab(); root.remove(); };
}

/** Run a loaded lab in `root`. Returns the function that stops it. */
function start(modu, root, opts) {
  const ctx = makeCtx(root, opts);
  let stop = null;
  try { stop = modu.mount(root, ctx); } catch (e) { console.error(e); clear(root).append(h('p', { class: 'note bad', text: 'यह lab चल नहीं सका। Page दोबारा खोलकर देखिए।' })); }
  return () => { for (const f of ctx._stops) { try { f(); } catch { /* ignore */ } } if (typeof stop === 'function') { try { stop(); } catch { /* ignore */ } } };
}

/** A button that opens a lab in place, used inside steps and concepts. `ready` as in mountLab. */
export function labOpener(id, title, ready) {
  const slot = h('div', { class: 'lab-slot' });
  let stop = null;
  const btn = h('button', { class: 'btn small', type: 'button', text: `Lab खोलिए: ${title}`, onclick: async () => {
    if (stop) { stop(); stop = null; btn.textContent = `Lab खोलिए: ${title}`; return; }
    btn.disabled = true;
    stop = await mountLab(id, slot, { ready });
    btn.disabled = false;
    btn.textContent = 'Lab बंद कीजिए';
    if (document.activeElement === document.body) btn.focus({ preventScroll: true }); // a disabled button drops the focus
  } });
  const el = h('div', { class: 'lab-open' }, btn, h('a', { class: 'small', href: '#' + id, text: 'पूरे page पर खोलिए' }), slot);
  el.stop = () => { if (stop) stop(); };
  return el;
}
