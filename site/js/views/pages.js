// The article pages (#method, #tools): text blocks from data/pages/<name>.json, in the shape of spec B3.
import { h, clear, fmtMonth } from '../core.js';
import { loadPage, loadResources } from '../course.js';
import { md, inline } from '../md.js';

/** Mini-markdown links to resources only. An article may also link to a page of the site: [Settings](#prefs). */
function pageLinks(root) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walk.nextNode()) texts.push(walk.currentNode);
  for (const node of texts) {
    const parts = node.data.split(/\[([^\]]+)\]\((#[a-z]+)\)/); // text, label, route, text, label, route, ... text
    if (parts.length === 1) continue;
    const out = [parts[0]];
    for (let i = 1; i < parts.length; i += 3) out.push(h('a', { href: parts[i + 1], text: parts[i] }), parts[i + 2]);
    node.replaceWith(...out);
  }
  return root;
}

const cell = (tag, attrs, text) => pageLinks(inline(text, h(tag, attrs)));

/**
 * On a phone a table of three columns or more is laid out as one block per row (app.css), and each cell shows its
 * column's name from data-label. That layout takes the table's meaning away from screen readers; the roles keep it.
 */
function table({ head, rows, caption }) {
  return h('table', { class: head.length > 2 ? 'atable stack' : 'atable', role: 'table' },
    h('caption', { text: caption }),
    h('thead', { role: 'rowgroup' }, h('tr', { role: 'row' }, head.map((t) => h('th', { scope: 'col', role: 'columnheader', text: t })))),
    h('tbody', { role: 'rowgroup' }, rows.map((row) => h('tr', { role: 'row' }, row.map((t, i) => (i
      ? cell('td', { role: 'cell', 'data-label': head[i] }, t)
      : cell('th', { scope: 'row', role: 'rowheader' }, t)))))));
}

function block(b) {
  if (b.type === 'md') return pageLinks(md(b.text));
  if (b.type === 'note') return h('div', { class: `note ${b.kind}` }, pageLinks(md(b.text)));
  return table(b);
}

/** Every heading opens a section that holds the blocks up to the next heading. */
function body(blocks) {
  const root = h('div', { class: 'article' });
  let into = root;
  for (const b of blocks) {
    if (b.type === 'h') { into = h('section', { class: 'sec' }, h('h2', { text: b.text })); root.append(into); } else into.append(block(b));
  }
  return root;
}

export async function article(el, route, name) {
  const at = location.hash;
  const draw = async () => {
    let page;
    try {
      // The resources give the links their addresses; without them a link leads to the Resources page.
      [page] = await Promise.all([loadPage(name), loadResources().catch(() => null)]);
    } catch (e) {
      if (location.hash === at) failed(e);
      return;
    }
    if (location.hash !== at) return;
    clear(el).append(h('div', { class: 'page narrow' },
      h('div', { class: 'head' }, h('h1', { text: page.title }), h('p', { class: 'lede', text: page.lede }),
        h('ul', { class: 'meta' }, h('li', { text: `पिछला update: ${fmtMonth(page.updated + '-01')}` }))),
      body(page.blocks)));
  };
  const retry = async () => {
    await draw();
    if (location.hash === at) (el.querySelector('.note.bad ~ p button') || el).focus(); // the pressed button is gone
  };
  const failed = (e) => {
    clear(el).append(h('div', { class: 'page narrow' },
      h('div', { class: 'head' }, h('h1', { text: 'यह page नहीं खुल सका' })),
      h('div', { class: 'note bad' }, h('p', { text: 'इस page की file load नहीं हुई। Internet जाँचकर दोबारा कोशिश कीजिए।' }), h('p', { class: 'small muted', text: String((e && e.message) || e) })),
      h('p', { style: { 'margin-top': '18px' } }, h('button', { class: 'btn', type: 'button', text: 'दोबारा कोशिश कीजिए', onclick: retry }))));
  };
  await draw();
}
