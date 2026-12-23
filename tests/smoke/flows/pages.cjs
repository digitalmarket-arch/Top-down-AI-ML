// The two article pages, #method and #tools (spec B6.5).
const RULES = [
  'पहले 10 से 15 मिनट खुद कोशिश।',
  'AI से इशारा, समझ या जाँच माँगिए; पूरा हल नहीं।',
  'हर line खुद type कीजिए, paste नहीं।',
  'Code चलाने से पहले लिखिए कि क्या निकलेगा।',
  'Checkpoint, rebuild और एक हफ़्ते बाद वाला quiz AI के बिना।',
];
const FILE = '**/data/pages/method.json';
const title = (page) => page.$eval('#main h1', (el) => el.textContent.trim());
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** What holds on both pages. */
async function common(page, t, name) {
  t.eq(await page.locator('#main .page.narrow > .article').count(), 1, `${name}: the agreed markup`);
  t.ok(/दिसंबर 2026/.test(await page.locator('#main .head').innerText()), `${name}: the head says when the page was updated`);
  const text = await page.locator('.article').innerText();
  t.ok(!/\]\(|\[\[|\*\*/.test(text), `${name}: no markup is left in the text`);
  const links = await page.$$eval('.article a', (all) => all.map((a) => ({ href: a.getAttribute('href'), res: a.dataset.res || '' })));
  t.eq(links.filter((l) => l.res && !l.href.startsWith('https://')), [], `${name}: every resource opens at its own address`);
  t.ok(links.some((l) => l.href.startsWith('#')), `${name}: it links to other pages of the site`);
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    t.ok((await sideways(page)) <= 0, `${name}: no sideways scroll at ${width} px`);
  }
}

async function pictures(page, t, name) {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    for (const theme of ['light', 'dark']) {
      await page.evaluate((v) => document.documentElement.setAttribute('data-theme', v), theme);
      await t.shot(`pages-${name}-${width}-${theme}`);
    }
  }
}

module.exports = {
  name: 'pages',
  allow: [/data\/pages\//],
  async run(page, t) {
    // The file does not arrive: what happened and a way to try again, not an empty page.
    await page.route(FILE, (route) => route.fulfill({ status: 404, body: 'not found' }));
    await t.go('#method');
    t.ok(await title(page), 'a failed load still has a title');
    const retry = page.locator('#main .note.bad ~ p button');
    t.eq(await page.locator('#main .note.bad').count(), 1, 'a failed load shows the error note');
    await pictures(page, t, 'failed');
    await retry.click();
    await page.waitForFunction(() => document.activeElement && document.activeElement.closest('#main button'));
    t.eq(await page.locator('#main .note.bad').count(), 1, 'a second failure shows one note, and the focus is on its button');
    await page.unroute(FILE);
    await retry.click();
    await page.waitForSelector('.article');
    t.eq(await page.locator('#main .note.bad').count(), 0, 'the retry draws the page');
    t.eq(await page.evaluate(() => document.activeElement.id), 'main', 'and keeps the focus inside it');

    t.eq(await title(page), 'सीखने का तरीका', '#method: its title');
    t.ok((await page.locator('.article h2').count()) >= 5, '#method: at least five section headings');
    const lists = await page.$$eval('.article ol', (all) => all.map((ol) => [...ol.children].map((li) => li.textContent)));
    t.eq(lists.filter((l) => l[0] === RULES[0]), [RULES], '#method: the five rules of the AI tutor, word for word');
    await common(page, t, '#method');
    await pictures(page, t, 'method');
    await page.locator('.article a[href="#prefs"]').first().click();
    await page.waitForFunction(() => location.hash === '#prefs');

    // Slow file, impatient learner: the late page does not replace the one that is open now.
    let release;
    const held = new Promise((done) => { release = done; });
    await page.route('**/data/pages/tools.json', async (route) => { await held; await route.continue(); });
    await page.evaluate(() => { location.hash = '#tools'; });
    await page.waitForFunction(() => !document.getElementById('main').childElementCount);
    await t.go('#home');
    const before = await title(page);
    const arrived = page.waitForResponse('**/data/pages/tools.json');
    release();
    await (await arrived).finished();
    await page.evaluate(() => new Promise((done) => { setTimeout(done, 100); }));
    t.eq(await title(page), before, 'a page that arrives late does not replace the open one');

    await t.go('#tools');
    t.eq(await title(page), 'Tools और खर्च', '#tools: its title');
    const tables = await page.$$eval('.article table', (all) => all.map((tb) => ({
      caption: tb.caption ? tb.caption.textContent : '',
      head: tb.querySelectorAll('thead th[scope="col"]').length,
      rows: [...tb.tBodies[0].rows].map((r) => r.cells.length),
      labels: [...tb.tBodies[0].rows].every((r) => r.cells[0].matches('th[scope="row"]')),
    })));
    t.ok(tables.length >= 2, '#tools: the tools and the order of paid purchases are tables');
    for (const tb of tables) {
      t.ok(tb.caption && tb.head >= 2 && tb.labels, `#tools: "${tb.caption}" has a caption and header cells`);
      t.ok(tb.rows.every((n) => n === tb.head), `#tools: every row of "${tb.caption}" is as wide as its head`);
    }
    // A price without a date misleads whoever reads it a year later.
    const undated = await page.$$eval('.article .sec', (all) => all.map((s) => s.textContent).filter((s) => /₹\s?[1-9]|USD\s?\d/.test(s) && !/20\d\d तक/.test(s)));
    t.eq(undated, [], '#tools: every section with a price says until when it holds');
    await common(page, t, '#tools');
    // On a phone a three-column table becomes one block per row; each cell then carries its column's name.
    await page.setViewportSize({ width: 390, height: 844 });
    const cell = await page.locator('.article table').first().locator('tbody td').first().evaluate((td) => ({ label: getComputedStyle(td, '::before').content, wide: td.getBoundingClientRect().width / document.querySelector('.article').clientWidth }));
    t.eq(cell.label, '"Tool"', '#tools on a phone: a cell names its column');
    t.ok(cell.wide > 0.9, '#tools on a phone: a cell has the full width');
    t.eq(await page.getByRole('table', { name: 'Free tools' }).getByRole('columnheader').count(), 3, '#tools on a phone: a screen reader still finds a table with its headers');
    await pictures(page, t, 'tools');
  },
};
