// Every written module, tab by tab, with all its steps open, on the narrowest phone and on a laptop: the text
// that the authors wrote must reach the page whole. A lesson that breaks the page breaks it here first.
const fs = require('fs');
const path = require('path');

const index = JSON.parse(fs.readFileSync(path.join(__dirname, '../../../site/data/index.json'), 'utf8'));
const known = Object.values(index.modules).map((m) => m.id);
const written = Object.values(index.modules).filter((m) => m.ready).map((m) => m.id);

// Runs in the page. Returns one line per fault.
function faults(ids) {
  const out = [];
  const main = document.getElementById('main');
  const wide = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  if (wide > 0) {
    const edge = document.documentElement.clientWidth + 1;
    const inScroller = (el) => { for (let e = el; e && e !== main; e = e.parentElement) if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(e).overflowX)) return true; return false; };
    const el = [...main.querySelectorAll('*')].find((e) => e.getBoundingClientRect().right > edge && !inScroller(e.parentElement));
    out.push(`the page is ${wide} px too wide${el ? `, first at <${el.tagName.toLowerCase()} class="${el.className}"> "${el.textContent.trim().slice(0, 60)}"` : ''}`);
  }
  for (const el of main.querySelectorAll('.katex-error')) out.push(`maths that KaTeX cannot read: ${el.textContent.slice(0, 80)}`);
  for (const el of main.querySelectorAll('.math-i, .math-d')) if (!el.querySelector('.katex')) out.push(`maths left as text: ${el.textContent.slice(0, 80)}`);
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.parentElement.closest('pre, code, .katex, textarea')) continue;
    const hit = /\*\*|```|\$\$|\]\(|\[\[|\]\]|\bres:|\bundefined\b|\bNaN\b|\[object /.exec(n.data);
    if (hit) out.push(`raw text "${hit[0]}" in "${n.data.trim().slice(Math.max(0, hit.index - 30), hit.index + 50)}"`);
  }
  for (const a of main.querySelectorAll('a[href^="#m-"]')) {
    const id = /^#m-(p[0-7]m\d{1,2}|s[1-3])(?:-|$)/.exec(a.getAttribute('href'));
    if (!id || !ids.includes(id[1])) out.push(`a link to no module: ${a.getAttribute('href')}`);
  }
  for (const a of main.querySelectorAll('a[target="_blank"]')) if (!/^https:\/\//.test(a.href)) out.push(`an outside link without https: ${a.getAttribute('href')}`);
  for (const pre of main.querySelectorAll('pre')) if (!pre.textContent.trim()) out.push('an empty code block');
  return [...new Set(out)];
}

module.exports = written.map((id) => ({
  name: `module-${id}`,
  async run(page, t) {
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await t.go(`#m-${id}`);
      const tabs = await page.$$eval('.mtabs a', (links) => links.map((a) => a.getAttribute('href')));
      t.ok(tabs.length >= 7, `${id}: the page has its tabs`);
      for (const tab of tabs) {
        await t.go(tab);
        if (tab.endsWith('-steps')) {
          await page.$$eval('.step-t[aria-expanded="false"]', (buttons) => buttons.forEach((b) => b.click()));
          t.eq(await page.$$eval('.step-b', (bodies) => bodies.filter((b) => b.hidden || !b.textContent.trim()).length), 0, `${id}: every step opens and holds its text`);
        }
        await page.waitForFunction(() => [...document.querySelectorAll('.math-i, .math-d')].every((el) => el.querySelector('.katex, .katex-error')), null, { timeout: 5000 }).catch(() => {});
        t.eq(await page.evaluate(faults, known), [], `${tab} at ${width} px`);
      }
    }
  },
}));
