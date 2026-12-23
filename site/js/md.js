// Mini-markdown used by all course text: paragraphs, **bold**, `code`, fenced code, lists,
// $maths$ and $$display maths$$ (KaTeX), [[glossary term]], [text](res:resource-id), and module ids such as p3m7.
// Everything is built as DOM nodes; no HTML from the text is ever inserted.
import { h, icon, copyText, toast, norm } from './core.js';

const look = { term: () => null, res: () => null, mod: () => null };
export function setLookups(l) { Object.assign(look, l); }

let katexLoading = null;
const mathQueue = [];
function ensureKatex() {
  if (window.katex) return Promise.resolve();
  if (!katexLoading) {
    katexLoading = new Promise((resolve, reject) => {
      document.head.append(h('link', { rel: 'stylesheet', href: 'vendor/katex/katex.min.css' }));
      const s = h('script', { src: 'vendor/katex/katex.min.js' });
      s.onload = resolve;
      s.onerror = reject;
      document.head.append(s);
    });
  }
  return katexLoading;
}
function drawMath(el) {
  try { window.katex.render(el.dataset.tex, el, { displayMode: el.dataset.display === '1', throwOnError: false }); } catch { el.textContent = el.dataset.tex; }
}
function mathNode(tex, display) {
  const el = h('span', { class: display ? 'math-d' : 'math-i', 'data-tex': tex, 'data-display': display ? '1' : '0', text: tex });
  if (window.katex) drawMath(el);
  else {
    mathQueue.push(el);
    ensureKatex().then(() => { while (mathQueue.length) drawMath(mathQueue.shift()); }).catch(() => {});
  }
  return el;
}

const PY = /(#.*$)|("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|\b(def|return|if|elif|else|for|while|in|not|and|or|import|from|as|class|with|try|except|finally|raise|lambda|pass|break|continue|None|True|False|is|yield|assert|del)\b|\b(\d+(?:\.\d+)?(?:e[+-]?\d+)?)\b|(_{3,})/gm;
function highlight(code, lang) {
  const frag = document.createDocumentFragment();
  const py = !lang || /^(py|python|python3)$/i.test(lang);
  const rx = py ? new RegExp(PY.source, 'gm') : /(_{3,})/g;
  let last = 0;
  for (let m = rx.exec(code); m; m = rx.exec(code)) {
    if (m.index > last) frag.append(code.slice(last, m.index));
    const cls = py ? (m[1] ? 'tok-c' : m[2] ? 'tok-s' : m[3] ? 'tok-k' : m[4] ? 'tok-n' : 'tok-blank') : 'tok-blank';
    frag.append(h('span', { class: cls, text: m[0] }));
    last = m.index + m[0].length;
    if (!m[0].length) rx.lastIndex++;
  }
  if (last < code.length) frag.append(code.slice(last));
  return frag;
}
export function codeBlock(code, lang) {
  const copy = h('button', { class: 'copy', type: 'button', text: 'Copy', onclick: async () => { toast((await copyText(code)) ? 'Code copy हो गया' : 'Copy नहीं हो सका; हाथ से select कीजिए'); } });
  return h('div', { class: 'codewrap' }, h('pre', { tabindex: '0' }, h('code', null, highlight(code, lang))), copy);
}

let pop = null; // the open popover, and the term it belongs to
let popTerm = null;
function closePop() {
  if (!pop) return;
  pop.remove();
  popTerm.setAttribute('aria-expanded', 'false');
  pop = popTerm = null;
  document.removeEventListener('pointerdown', outside, true);
  document.removeEventListener('focusin', outside, true);
  document.removeEventListener('keydown', onKey, true);
  window.removeEventListener('hashchange', closePop);
}
function outside(e) { if (pop && !pop.contains(e.target) && !popTerm.contains(e.target)) closePop(); }
function onKey(e) { if (e.key === 'Escape') { const term = popTerm; closePop(); term.focus({ preventScroll: true }); } }
function openTerm(btn, key) {
  const again = popTerm === btn;
  closePop();
  if (again) return;
  const entries = look.term(key) || [];
  const e = entries.find((x) => x.o) || entries[0];
  pop = h('div', { class: 'pop', role: 'dialog', 'aria-label': 'शब्द का मतलब' });
  if (!e) pop.append(h('b', { text: key }), h('p', { text: 'यह शब्द शब्दकोश में अभी नहीं है।' }));
  else {
    const mod = look.mod(e.m);
    pop.append(h('b', null, e.t, e.h ? h('span', { class: 'hi', text: `  ${e.h}` }) : null));
    pop.append(h('p', { text: e.o || `यह शब्द आगे "${mod ? mod.title : e.m}" में विस्तार से आएगा।` }));
    pop.append(h('a', { href: e.o ? `#m-${e.m}-concepts-${e.c}` : `#m-${e.m}`, text: e.o ? 'पूरी व्याख्या पढ़िए' : 'वह module देखिए', onclick: closePop }));
  }
  // Right after its term, so that Tab goes from the one to the other.
  btn.after(pop);
  popTerm = btn;
  btn.setAttribute('aria-expanded', 'true');
  // Where it should stand in the window, and from there the way to it from the box it is placed in.
  const r = btn.getBoundingClientRect();
  pop.style.left = pop.style.top = '0';
  const at = pop.getBoundingClientRect();
  const left = Math.max(12, Math.min(r.left, document.documentElement.clientWidth - at.width - 12));
  const above = r.bottom + at.height + 16 > window.innerHeight && r.top - at.height - 8 > 0;
  pop.style.left = `${left - at.left}px`;
  pop.style.top = `${(above ? r.top - at.height - 8 : r.bottom + 8) - at.top}px`;
  document.addEventListener('pointerdown', outside, true);
  document.addEventListener('focusin', outside, true);
  document.addEventListener('keydown', onKey, true);
  window.addEventListener('hashchange', closePop);
}

/** Put the sign of an outside link at its end, tied to the last word, so that it never stands alone on a line. */
function addSign(link) {
  let end = link.lastChild;
  while (end && ['STRONG', 'CODE'].includes(end.tagName)) end = end.lastChild;
  if (!(end instanceof Text)) { link.append(icon('ext', 14)); return; } // a formula
  const at = end.data.trimEnd().lastIndexOf(' ') + 1;
  const word = h('span', { class: 'signed' }, end.data.slice(at), icon('ext', 14));
  end.data = end.data.slice(0, at);
  end.after(word);
}

const INLINE = /(`[^`\n]+`)|(\$\$[\s\S]+?\$\$)|(\$(?!\s)[^$\n]+?\$)|(\[\[[^\]|\n]+(?:\|[^\]\n]+)?\]\])|(\[[^\]\n]+\]\(res:[a-z0-9-]+\))|(\*\*(?=\S)[\s\S]+?\*\*)|\b(p[0-7]m\d{1,2}|sprint s[1-3])\b/g;
export function inline(text, into = document.createDocumentFragment()) {
  const rx = new RegExp(INLINE.source, 'g');
  let last = 0;
  for (let m = rx.exec(text); m; m = rx.exec(text)) {
    if (m.index > last) into.append(text.slice(last, m.index));
    last = m.index + m[0].length;
    const tok = m[0];
    if (m[1]) into.append(h('code', null, highlight(tok.slice(1, -1), 'x')));
    else if (m[2]) into.append(mathNode(tok.slice(2, -2).trim(), true));
    else if (m[3]) into.append(mathNode(tok.slice(1, -1), false));
    else if (m[4]) {
      const [key, shown] = tok.slice(2, -2).split('|');
      into.append(h('button', { class: 'term', type: 'button', 'aria-expanded': 'false', text: (shown || key).trim(), onclick: (e) => openTerm(e.currentTarget, key.trim()) }));
    } else if (m[5]) {
      const mm = /^\[([^\]]+)\]\(res:([a-z0-9-]+)\)$/.exec(tok);
      const r = look.res(mm[2]);
      const a = h('a', { class: 'reslink', href: r && r.url ? r.url : `#resources`, 'data-res': mm[2], title: r ? `${r.title} (${r.by})` : null });
      if (r && r.url) { a.target = '_blank'; a.rel = 'noopener'; }
      inline(mm[1], a);
      if (r && r.url) addSign(a);
      into.append(a);
    } else if (m[6]) into.append(inline(tok.slice(2, -2), h('strong')));
    else if (m[7]) {
      const id = tok.replace('sprint ', '');
      const mod = look.mod(id);
      into.append(mod ? h('a', { class: 'modlink', href: `#m-${id}`, title: mod.title, text: tok }) : tok);
    }
  }
  if (last < text.length) into.append(text.slice(last));
  return into;
}

const isUl = (l) => /^\s*[-*]\s+\S/.test(l);
const isOl = (l) => /^\s*\d+[.)]\s+\S/.test(l);
const isFence = (l) => /^\s*```/.test(l);

export function md(src, cls = 'md') {
  const root = h('div', { class: cls });
  if (!src) return root;
  const lines = String(src).replace(/\r/g, '').split('\n');
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    if (isFence(line)) {
      const lang = line.trim().slice(3).trim();
      const buf = [];
      i++;
      while (i < lines.length && !isFence(lines[i])) buf.push(lines[i++]);
      i++;
      root.append(codeBlock(buf.join('\n'), lang));
      continue;
    }
    if (isUl(line) || isOl(line)) {
      const ordered = isOl(line);
      const test = ordered ? isOl : isUl;
      const list = h(ordered ? 'ol' : 'ul');
      if (ordered) { const n = parseInt(line, 10); if (n > 1) list.start = n; }
      while (i < lines.length && (test(lines[i]) || (lines[i].trim() && /^\s{2,}\S/.test(lines[i]) && !isFence(lines[i])))) {
        if (test(lines[i])) list.append(inline(lines[i].replace(ordered ? /^\s*\d+[.)]\s+/ : /^\s*[-*]\s+/, ''), h('li')));
        else if (list.lastChild) { list.lastChild.append(' '); inline(lines[i].trim(), list.lastChild); }
        i++;
      }
      root.append(list);
      continue;
    }
    const buf = [];
    while (i < lines.length && lines[i].trim() && !isFence(lines[i]) && !isUl(lines[i]) && !isOl(lines[i])) buf.push(lines[i++].trim());
    root.append(inline(buf.join(' '), h('p')));
  }
  return root;
}

export const termKey = norm;
