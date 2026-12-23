// The two article pages, #method and #tools (spec B6.5).
const RULES = [
  'पहले 10 से 15 मिनट खुद कोशिश।',
  'AI से इशारा, समझ या जाँच माँगिए; पूरा हल नहीं।',
  'हर line खुद type कीजिए, paste नहीं।',
  'Code चलाने से पहले लिखिए कि क्या निकलेगा।',
  'Checkpoint, rebuild और एक हफ़्ते बाद वाला quiz AI के बिना।',
];
// Words a reader without coding does not know, and the words that explain them where they are first used.
const GLOSS = {
  '#method': [['notebook', 'code लिखते और चलाते हैं'], ['revision cards', 'छोटे सवाल-जवाब'], ['rebuild', 'मुख्य काम फिर से बनाना'],
    ['training', 'data से सिखाना'], ['GitHub', 'code रखने की website'], ['Kaggle', 'प्रतियोगिताएँ होती हैं'], ['sprint s1', 'छोटा module']],
  '#tools': [['notebook', 'code लिखते और चलाते हैं'], ['GPU', 'chip'], ['training', 'data से सिखाना'], ['mini-GPT', 'छोटा रूप']],
};
const FILE = '**/data/pages/method.json';
const title = (page) => page.$eval('#main h1', (el) => el.textContent.trim());
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** What holds on both pages. */
async function common(page, t, name) {
  t.eq(await page.locator('#main .page.narrow > .article').count(), 1, `${name}: the agreed markup`);
  t.ok(/दिसंबर 2026/.test(await page.locator('#main .head').innerText()), `${name}: the head says when the page was updated`);
  const text = await page.locator('.article').innerText();
  t.ok(!/\]\(|\[\[|\*\*/.test(text), `${name}: no markup is left in the text`);
  const flat = text.replace(/\s+/g, ' ');
  const unexplained = GLOSS[name].filter(([word, meaning]) => {
    const at = flat.indexOf(word);
    return at < 0 || !flat.slice(at, at + 160).includes(meaning);
  });
  t.eq(unexplained, [], `${name}: a new word is explained where it is first used`);
  // "p4m8" alone means nothing to a reader: the word module (or sprint) stands with the id.
  const bare = await page.$$eval('.article .modlink', (all) => all.filter((a) => !/^sprint /.test(a.textContent) && !/module $/i.test((a.previousSibling || {}).data || '')).map((a) => a.textContent));
  t.eq(bare, [], `${name}: a module id is introduced as a module`);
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

const pages = {
  name: 'pages',
  allow: [/data\/pages\//],
  async run(page, t) {
    // The file does not arrive: what happened and a way to try again, not an empty page.
    await page.route(FILE, (route) => route.fulfill({ status: 404, body: 'not found' }));
    await t.go('#method');
    t.eq(await title(page), 'यह page खुल नहीं पाया।', 'a failed load has the title of every page that does not open (see the flow shell-error)');
    const retry = page.locator('#main .note.bad ~ p button');
    t.ok((await page.locator('#main .note.bad').innerText()).startsWith('Internet चल रहा है या नहीं, देख लीजिए और दोबारा कोशिश कीजिए।'), 'and the same words in its note');
    await pictures(page, t, 'failed');
    // While the second answer is awaited the button says so, and cannot be pressed again.
    let answer;
    const waiting = new Promise((done) => { answer = done; });
    await page.unroute(FILE);
    await page.route(FILE, async (route) => { await waiting; await route.fulfill({ status: 404, body: 'not found' }); });
    await retry.evaluate((b) => { b.dataset.old = '1'; });
    await retry.click();
    t.eq(await retry.evaluate((b) => [b.disabled, b.textContent]), [true, 'खोल रहे हैं…'], 'the pressed button is off and says that the page is being opened');
    answer();
    await page.waitForFunction(() => document.activeElement && document.activeElement.closest('#main button:not([disabled])'));
    t.eq(await page.locator('#main .note.bad').count(), 1, 'a second failure shows one note, and the focus is on its button');
    t.eq(await retry.evaluate((b) => [b.dataset.old || '', b.disabled, b.textContent]), ['', false, 'दोबारा कोशिश कीजिए'], 'and that button is a new one, ready to be pressed');
    await page.unroute(FILE);
    await retry.click();
    await page.waitForSelector('.article');
    t.eq(await page.locator('#main .note.bad').count(), 0, 'the retry draws the page');
    t.eq(await page.evaluate(() => document.activeElement.id), 'main', 'and keeps the focus inside it');

    t.eq(await title(page), 'सीखने का तरीका', '#method: its title');
    t.ok((await page.locator('.article h2').count()) >= 5, '#method: at least five section headings');
    const lists = await page.$$eval('.article ol', (all) => all.map((ol) => [...ol.children].map((li) => li.textContent)));
    t.eq(lists.filter((l) => l[0] === RULES[0]), [RULES], '#method: the five rules of the AI tutor, word for word');
    const own = await page.locator('.article .note.info').innerText();
    // What to do tomorrow morning: the order of a day comes right after the five steps, and leads to the page आज.
    const day = page.locator('.article .sec').nth(1);
    t.eq(await day.locator('ol > li > strong').allInnerTexts(), ['Revision।', 'नया काम।', 'डायरी।'], '#method: the second section gives the order of a normal day');
    t.eq(await day.locator('a[href="#today"]').count(), 1, '#method: and sends the reader to the page आज');
    t.eq(await page.locator('.article .sec').last().locator('a[href="#today"]').count(), 1, '#method: the page ends with the next step');
    t.eq(['एक-तिहाई', '30 मिनट'].filter((x) => !String(own).includes(x)), [], '#method: the closing note names every number that comes from no study');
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

    // The same when the file fails after the learner has left: no error note on the page that is open now.
    await page.unroute('**/data/pages/tools.json');
    let fail;
    const failing = new Promise((done) => { fail = done; });
    await page.reload(); // the page's own copy of the file is gone
    await page.waitForSelector('#main h1');
    await page.route('**/data/pages/tools.json', async (route) => { await failing; await route.fulfill({ status: 404, body: 'not found' }); });
    const asked = page.waitForRequest('**/data/pages/tools.json');
    await page.evaluate(() => { location.hash = '#tools'; });
    await asked;
    await t.go('#home');
    const open = await page.locator('#main').innerHTML();
    const failed = page.waitForResponse('**/data/pages/tools.json');
    fail();
    await (await failed).finished();
    await page.evaluate(() => new Promise((done) => { setTimeout(done, 100); }));
    t.ok((await page.locator('#main').innerHTML()) === open, 'a page that fails late changes nothing on the open one');
    await page.unroute('**/data/pages/tools.json');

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
    // What is needed now stands before the list of tools; what to check before paying does not send a beginner to a checkout.
    const first = await page.locator('.article .sec').first().evaluate((s) => {
      const link = s.querySelector('a[href="#m-p0m2"]');
      return !!link && !!(link.compareDocumentPosition(s.querySelector('table')) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    t.ok(first, '#tools: before the first table it says which module sets the tools up');
    const last = page.locator('.article .sec').last();
    t.ok(/^पैसे देने से पहले/.test(await last.locator('h2').innerText()), '#tools: the last section is about the moment before paying');
    t.ok(!/Kaggle|Hugging Face/.test(await last.innerText()), '#tools: and holds no check of a free tool');
    t.ok(/settings में दिखेगी/.test(await page.locator('.article tr', { hasText: 'Kaggle Notebooks' }).innerText()), '#tools: the free hours of Kaggle are checked where Kaggle stands');
    t.eq(await page.locator('.article .note a[data-res="hf-hub"]').count(), 1, '#tools: the free limits of Hugging Face are checked where it is named');
    // A price without a date misleads whoever reads it a year later.
    const undated = await page.$$eval('.article p, .article li, .article table', (all) => all.map((x) => x.textContent)
      .filter((x) => /₹\s?[1-9]|USD\s?\d/.test(x) && !/(जनवरी|फ़रवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|अक्टूबर|नवंबर|दिसंबर) 20\d\d तक/.test(x)));
    t.eq(undated, [], '#tools: every table and every paragraph with a price says until which month it holds');
    const words = (await page.locator('.article').innerText()).replace(/\s+/g, ' ');
    t.ok(!/एक ही काफ़ी है/.test(words) && /दोनों किताबें English में हैं/.test(words) && /ZeroGPU/.test(words), '#tools: it says which plan to take, the language of the books, and what is free on Hugging Face');
    t.eq(await page.locator('.article tr', { hasText: 'Colab के units की' }).locator('a').getAttribute('data-res'), 'colab-paid', '#tools: the price of the units is looked up on the page that sells them');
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

// The resources file is large and only the links need it: the text does not wait for it.
const early = {
  name: 'pages-links-late',
  allow: [/data\/resources\.json/],
  async run(page, t) {
    let release;
    const held = new Promise((done) => { release = done; });
    await page.route('**/data/resources.json', async (route) => { await held; await route.continue(); });
    await page.setViewportSize({ width: 390, height: 844 });
    await t.go('#tools');
    t.ok((await page.locator('.article table').count()) > 1, 'the text is there before the resources are');
    const link = page.locator('.article a.reslink').first();
    t.eq(await link.getAttribute('href'), '#resources', 'until then a link leads to the Resources page');
    const last = page.locator('.article a[data-res]').last();
    await last.focus();
    const places = () => page.$$eval('.article a, .article p, .article h2, .article td', (all) => all.map((x) => { const r = x.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }));
    // The focus has started a smooth scroll: wait until it rests.
    await page.evaluate(() => new Promise((done) => { let y = -1; let still = 0; const look = () => { still = scrollY === y ? still + 1 : 0; y = scrollY; if (still > 20) done(); else requestAnimationFrame(look); }; look(); }));
    const before = await places();
    release();
    await page.waitForFunction(() => document.querySelector('.article a.reslink').target === '_blank');
    t.eq(await places(), before, 'nothing on the page moves when the links get their addresses');
    t.ok(await last.evaluate((a) => a === document.activeElement), 'and the focused link keeps the focus');
    const links = await page.$$eval('.article a.reslink', (all) => all.map((a) => [a.href.startsWith('https://'), a.target, a.rel, !!a.title, getComputedStyle(a.querySelector('svg')).visibility].join()));
    t.eq([...new Set(links)], ['true,_blank,noopener,true,visible'], 'every link is now as it is when the resources are there first');

    // The resources never arrive: the page reads well and its links lead to the Resources page.
    await page.unroute('**/data/resources.json');
    await page.route('**/data/resources.json', (route) => route.fulfill({ status: 404, body: 'not found' }));
    await page.reload();
    await page.waitForSelector('.article');
    t.eq(await link.getAttribute('href'), '#resources', 'without the resources a link leads to the Resources page');
  },
};

module.exports = [pages, early];
