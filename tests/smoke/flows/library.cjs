// Resources, glossary, the list of labs, and the frame around a lab (js/views/library.js, js/labs/kit.js).
const fs = require('fs');
const path = require('path');

const data = (file) => JSON.parse(fs.readFileSync(path.join(__dirname, '../../../site/data', file), 'utf8'));
const list = data('resources.json');
const index = data('index.json');
const LAB = 'lab-first-model';
const LAB_FILE = `**/js/labs/${LAB}.js`;
const GOOD_LAB = 'export const model = {}; export function mount() { window.__mounted = 1; return () => { window.__stopped = 1; }; }';

/** Serve index.json with the lab marked as built or not, whatever the real index says. */
const markLab = (page, ready) => page.route('**/data/index.json', (route) => route.fulfill({ json: { ...index, labs: index.labs.map((l) => (l.id === LAB ? { ...l, ready } : l)) } }));
const js = (body) => ({ status: 200, contentType: 'text/javascript', body });
const visible = (page, sel) => page.locator(`${sel}:visible`);
const hindiDate = (day) => new Intl.DateTimeFormat('hi-IN-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(day));

/** Contrast of the example text in an empty search box against the box, in the light and the dark theme. */
async function placeholderContrast(page, sel) {
  const out = {};
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    out[colorScheme] = await page.locator(sel).evaluate((el) => {
      const rgb = (css) => css.match(/[\d.]+/g).map(Number);
      const lum = (c) => c.slice(0, 3).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
      const hint = getComputedStyle(el, '::placeholder');
      const back = rgb(getComputedStyle(el).backgroundColor);
      if (back.length === 4 || rgb(hint.color).length === 4 || hint.opacity !== '1') return 0; // see-through: not measured here
      const [a, b] = [lum(rgb(hint.color)), lum(back)].sort((x, y) => y - x);
      return Math.round(((a + 0.05) / (b + 0.05)) * 100) / 100;
    });
  }
  await page.emulateMedia({ colorScheme: null });
  return out;
}
const readable = (c) => c.light >= 4.5 && c.dark >= 4.5;

const flat = (x) => x.replace(/\s+/g, ' ').trim();
const norm = (x) => flat(String(x || '').toLowerCase().normalize('NFKC'));
/** A word that stands in one searched field only, and the entries that have it there: a search for it has to find these. */
function onlyIn(all, fields, key) {
  for (const x of all) {
    for (const word of norm(x[key]).split(' ')) {
      if (word.length < 5 || !/^[\p{L}\p{M}]+$/u.test(word)) continue;
      if (!all.some((y) => fields.some((f) => f !== key && norm(y[f]).includes(word)))) return { word, hits: all.filter((y) => norm(y[key]).includes(word)) };
    }
  }
  throw new Error(`no word stands only in "${key}"`);
}
/** Wait until a smooth scroll has come to rest. */
const settle = (page) => page.evaluate(() => new Promise((done) => {
  let last = -1;
  let still = 0;
  const look = () => { still = scrollY === last ? still + 1 : 0; last = scrollY; if (still > 20) done(last); else requestAnimationFrame(look); };
  look();
}));
const boxOf = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right) }; });

const library = {
  name: 'library',
  async run(page, t) {
    const labCalls = [];
    page.on('request', (r) => { if (/js\/labs\/lab-/.test(r.url())) labCalls.push(r.url()); });
    await markLab(page, false);

    // ---- resources ----
    await t.go('#resources');
    t.eq(await visible(page, '.res').count(), list.length, 'every resource is listed');
    t.ok((await page.locator('#rs-n').innerText()).includes(String(list.length)), 'the count names the total');
    t.eq(list.filter((r) => 'urlConcern' in r || 'note' in r).map((r) => r.id), [], 'no note for authors is in resources.json');
    t.eq(list.filter((r) => !r.url && /\blink\b/i.test([r.what, r.use, r.caveat].join(' '))).map((r) => r.id), [], 'an entry without a link does not speak of its link');

    let hint = await placeholderContrast(page, '#rs-q');
    t.ok(readable(hint), `the example text in the search box has a contrast of 4.5 in both themes, measured ${JSON.stringify(hint)}`);

    // innerText needs the layout; app.css leaves it out for what is far from the screen.
    await page.addStyleTag({ content: '.res { content-visibility: visible !important; }' });
    // Closed, an entry says what it is, and its link; the rest is one press away.
    const closed = new Map(await page.$$eval('.res', (els) => els.map((el) => [el.dataset.id, el.innerText.replace(/\s+/g, ' ')])));
    t.eq(list.filter((r) => ![r.title, r.by, r.what, r.search].every((x) => closed.get(r.id).includes(flat(x)))).map((r) => r.id), [], 'a closed entry shows its title, author, description and search phrase');
    t.eq(list.filter((r) => [r.use, r.caveat].some((x) => x && closed.get(r.id).includes(flat(x))) || closed.get(r.id).includes('Modules:')).map((r) => r.id), [], 'a closed entry keeps how to use it, the caveat and the modules folded away');
    await page.setViewportSize({ width: 390, height: 844 });
    const heights = (await page.$$eval('.res', (els) => els.map((el) => el.offsetHeight))).sort((a, b) => a - b);
    const median = heights[heights.length >> 1];
    t.ok(median <= 844 * 0.6, `on a phone the usual entry takes at most 60% of the screen, median height ${median}`);
    await t.shot('library-resources-phone');
    await page.setViewportSize({ width: 1280, height: 800 });
    const one = page.locator('.res').first();
    await one.locator('summary').focus();
    await page.keyboard.press('Enter');
    t.ok(await one.getByText('कैसे इस्तेमाल करें').isVisible(), 'the keyboard opens the rest of an entry');
    t.eq(await page.locator('.res details[open]').count(), 1, 'and only of that entry');
    await page.$$eval('.res details', (els) => { for (const el of els) el.open = true; });

    const shown = await page.$$eval('.res', (els) => els.map((el) => ({ id: el.dataset.id, text: el.innerText.replace(/\s+/g, ' '), links: [...el.querySelectorAll('a[target="_blank"]')].map((a) => a.getAttribute('href')), copies: [...el.querySelectorAll('button')].filter((b) => b.textContent === 'Copy').length, mods: [...el.querySelectorAll('.modlist li')].map((li) => [li.querySelector('a').getAttribute('href'), li.innerText.replace(/\s+/g, ' ').trim()]) })));
    const byId = new Map(shown.map((s) => [s.id, s]));
    const wrong = { link: [], search: [], state: [], text: [], mods: [] };
    for (const r of list) {
      const s = byId.get(r.id) || { text: '', links: [], copies: 0, mods: [] };
      if (s.links.join() !== r.url) wrong.link.push(r.id);
      const lead = r.url ? 'न खुले तो यह खोजिए:' : 'इसका पक्का link अभी नहीं है। यह खोजिए:';
      if (!r.search || s.copies !== 1 || !s.text.includes(`${lead} ${r.search}`.replace(/\s+/g, ' '))) wrong.search.push(r.id);
      const state = r.checked ? `Link का पता जाँचा गया: ${hindiDate(r.checked)}` : r.seen ? 'Search में दिखा था; link का पता अभी जाँचा नहीं गया' : 'Link अभी जाँचा नहीं गया';
      if (!s.text.includes(state)) wrong.state.push(r.id);
      if (![r.title, r.by, r.what, r.use, r.caveat, r.cost === 'free' ? '' : r.costNote].every((x) => s.text.includes(flat(x)))) wrong.text.push(r.id);
      // The name of a module, not its bare code: "p2m1" tells a beginner nothing.
      if (JSON.stringify(s.mods) !== JSON.stringify(r.mods.map((id) => ['#m-' + id, flat(`${index.modules[id].title} ${id}`)]))) wrong.mods.push(r.id);
    }
    t.eq(wrong, { link: [], search: [], state: [], text: [], mods: [] }, 'each opened entry shows all its texts, its modules by name, its link or none, its search phrase with Copy, and what is known about the link');
    t.ok(list.some((r) => !r.url) && list.some((r) => r.checked) && list.some((r) => r.seen && !r.checked) && list.some((r) => !r.seen && !r.checked), 'the file has an example of each case');
    await t.shot('library-resources');

    // Copy: the phrase itself, and a phrase that is ready to be copied by hand when the browser refuses.
    const first = list.find((r) => r.url && r.cat === 'hinglish');
    const copy = page.locator(`.res[data-id="${first.id}"] button`, { hasText: 'Copy' });
    await page.evaluate(() => { navigator.clipboard.writeText = async (x) => { window.__copied = x; }; });
    await copy.click();
    t.eq(await page.evaluate(() => window.__copied), first.search, 'Copy copies the search phrase');
    await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('refused')); document.execCommand = () => false; });
    await copy.click();
    await page.locator('.toast', { hasText: 'नहीं' }).waitFor();
    t.eq(await page.evaluate(() => String(getSelection()).trim()), first.search, 'after a refusal the phrase is selected');
    t.ok(await copy.evaluate((b) => b === document.activeElement), 'the Copy button keeps the focus');

    // Filters.
    const hinglish = list.filter((r) => r.lang === 'hinglish').map((r) => r.id).sort();
    const ids = async () => (await visible(page, '.res').evaluateAll((els) => els.map((el) => el.dataset.id))).sort();
    await page.selectOption('#rs-lang', 'hinglish');
    t.eq(await ids(), hinglish, 'the language filter shows exactly the Hinglish entries');
    t.ok((await page.locator('#rs-n').innerText()).includes(String(hinglish.length)), 'the count follows the filter');
    await t.store('meta'); // waits until ui is saved
    await page.reload();
    await page.waitForSelector('.res');
    t.eq(await page.inputValue('#rs-lang'), 'hinglish', 'after a reload the filter is still set');
    t.eq(await ids(), hinglish, 'after a reload the filter still works');
    await page.click('#rs-clear');
    t.eq(await visible(page, '.res').count(), list.length, 'one button removes all filters');
    t.eq(await page.inputValue('#rs-lang'), '', 'and empties the controls');

    await page.fill('#rs-q', first.title.split(' ')[0]);
    t.ok((await ids()).includes(first.id), 'the first word of a title finds its entry');
    await page.fill('#rs-q', 'xyzzy-nothing');
    t.eq(await visible(page, '.res').count(), 0, 'a word that occurs nowhere finds nothing');
    t.ok(await page.getByText('कोई resource नहीं मिला').isVisible(), 'and the page says so');
    await page.fill('#rs-q', '');
    await page.check('#rs-now');
    const now = index.order.find((id) => index.modules[id].ready); // nothing is ticked in this browser
    t.eq(await ids(), list.filter((r) => r.mods.includes(now)).map((r) => r.id).sort(), 'only the resources of the current module');
    t.ok((await page.innerText('label[for=rs-now]')).includes(index.modules[now].title), 'the box names the module by its title');
    await page.uncheck('#rs-now');
    for (const [sel, key, value] of [['#rs-cat', 'cat', 'maths'], ['#rs-cost', 'cost', 'paid'], ['#rs-tier', 'tier', 'S']]) {
      await page.selectOption(sel, value);
      t.eq(await ids(), list.filter((r) => r[key] === value).map((r) => r.id).sort(), `the filter ${sel}`);
      await page.selectOption(sel, '');
    }

    // Each searched field on its own: a word that stands in no other field.
    for (const key of ['title', 'by', 'what', 'use']) {
      const { word, hits } = onlyIn(list, ['title', 'by', 'what', 'use'], key);
      await page.fill('#rs-q', word);
      t.eq(await ids(), hits.map((r) => r.id).sort(), `"${word}", which stands only in the field "${key}"`);
    }
    await page.fill('#rs-q', '');

    // ---- glossary ----
    await t.go('#glossary');
    t.eq(await visible(page, '.gloss li').count(), index.glossary.length, 'every term is listed');
    hint = await placeholderContrast(page, '#gl-q');
    t.ok(readable(hint), `the example text in the glossary's search box, measured ${JSON.stringify(hint)}`);
    await page.fill('#gl-q', 'gradient');
    const hits = await visible(page, '.gloss li').allInnerTexts();
    t.ok(hits.length > 0 && hits.every((x) => /gradient/i.test(x)), 'the text filter leaves only entries with the word');
    for (const key of ['t', 'h', 'o']) {
      const { word, hits: found } = onlyIn(index.glossary, ['t', 'h', 'o'], key);
      await page.fill('#gl-q', word);
      t.eq((await visible(page, '.gloss li > b').allInnerTexts()).sort(), found.map((g) => flat(g.t)).sort(), `"${word}", which stands only in the field "${key}" of the glossary`);
    }
    await page.fill('#gl-q', '');
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.locator('.alpha button', { hasText: 'M' }).click();
    await page.waitForFunction(() => { const y = [...document.querySelectorAll('.gloss-letter')].find((x) => x.textContent === 'M').getBoundingClientRect().top; return y >= 0 && y < 200; });
    t.eq(await page.evaluate(() => location.hash), '#glossary', 'a letter scrolls and leaves the address alone');
    const written = index.glossary.find((g) => g.c);
    const open = index.glossary.find((g) => !g.c);
    const item = (g) => page.locator('.gloss li', { has: page.locator('b', { hasText: new RegExp(`^${g.t}$`) }) }).filter({ hasText: index.modules[g.m].title }).first();
    t.eq(await item(written).locator('.where a').getAttribute('href'), `#m-${written.m}-concepts-${written.c}`, 'a written term links to its own concept');
    t.ok((await item(open).innerText()).includes('अभी लिखा नहीं गया'), 'a term of an unwritten module says so');
    await t.shot('library-glossary');

    // ---- labs ----
    await t.go('#labs');
    t.eq(await page.locator('.labgrid > li').count(), 17, 'all 17 labs are listed');
    const ready = index.labs.filter((l) => l.ready && l.id !== LAB).map((l) => '#' + l.id);
    t.eq(await page.$$eval('.labgrid a[href^="#lab-"]', (as) => as.map((a) => a.getAttribute('href'))), ready, 'only the labs that are built are links');
    t.eq(await page.locator('.labgrid > li', { hasText: 'अभी बना नहीं' }).count(), 17 - ready.length, 'the others say that they are not built');
    t.eq(await page.$$eval('.labgrid > li', (els) => els.map((el) => [...el.querySelectorAll('.modlist li')].map((li) => li.innerText.replace(/\s+/g, ' ').trim()))),
      index.labs.map((l) => l.mods.map((id) => flat(`${index.modules[id].title} ${id}`))), 'each lab names its modules');
    await t.shot('library-labs');

    // A lab that is not built is never asked for, on its own page and in the opener of a step.
    await t.go('#' + LAB);
    t.eq(await page.locator('.lab').innerText(), 'यह lab अभी तैयार नहीं है।', 'the page of a lab that is not built');
    await page.evaluate((id) => import('./js/labs/kit.js').then((k) => document.querySelector('#main .page').append(k.labOpener(id, 'नमूना', false))), LAB);
    await page.locator('.lab-open button').click();
    t.eq(await page.locator('.lab-open .lab').innerText(), 'यह lab अभी तैयार नहीं है।', 'the opener of a lab that is not built');
    t.eq(labCalls, [], 'no lab file was asked for');

    // ---- V2: the resource row and the inline text have their style outside a step too ----
    await t.go('#m-p1m1-concepts');
    t.eq(await page.locator('.concept .resrow').first().evaluate((el) => getComputedStyle(el).display), 'flex', 'a resource row in the concepts tab');
    t.eq(await page.evaluate(() => { const d = document.createElement('div'); d.className = 'md inl'; d.innerHTML = '<p>x</p>'; document.getElementById('main').append(d); return getComputedStyle(d.firstChild).display; }), 'inline', 'the first paragraph of .inl stays on the line of its label');
  },
};

/** What is cut off in the closed selects: values wider than their box, unless they end with an ellipsis at a width that shows what they are. */
const cutValues = (page) => page.$$eval('.filters select', (all) => all.flatMap((sel) => {
  const css = getComputedStyle(sel);
  const pen = document.createElement('canvas').getContext('2d');
  pen.font = css.font;
  const room = sel.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight) - 20; // 20: the arrow
  return [...sel.options].filter((o) => pen.measureText(o.text).width > room && !(css.textOverflow === 'ellipsis' && room >= 240)).map((o) => `${sel.id}: ${o.text} (${Math.round(pen.measureText(o.text).width)} px in ${Math.round(room)})`);
}));

// The long list on a phone: what is on the first screen, and that a list which is only laid out in part still behaves.
const phone = {
  name: 'library-phone',
  viewport: { width: 390, height: 844 },
  async run(page, t) {
    const bar = page.locator('.tabs-bottom');
    const above = async (loc, label) => { const [a, b] = [await boxOf(loc), await boxOf(bar)]; t.ok(a.bottom <= b.top, `${label}: ends at ${a.bottom} px, the bottom bar starts at ${b.top} px`); };
    await t.go('#resources');
    await above(page.locator('.res h3').first(), 'with no filter the title of the first entry is on the first screen');
    t.ok(!(await page.locator('#rs-cat').isVisible()), 'the selects are folded away');
    t.eq(await page.locator('#rs-n').evaluate((el) => { const next = el.parentElement.nextElementSibling; return next.className === 'empty' && next.nextElementSibling.matches('.sec'); }), true, 'nothing stands between the count and the results');
    await t.shot('library-phone-first');

    // Only what is near the screen is laid out, so that clearing a filter does not freeze a slow phone.
    const laidOut = () => page.$$eval('.res', (els) => els.filter((el) => el.checkVisibility() && el.firstElementChild.checkVisibility({ contentVisibilityAuto: true })).length);
    await page.fill('#rs-q', 'xyzzy-nothing');
    await above(page.getByText('कोई resource नहीं मिला'), 'the message that nothing was found');
    await page.fill('#rs-q', '');
    await page.waitForTimeout(100);
    const n = await laidOut();
    t.ok(n > 0 && n < 30, `after clearing the filter only the entries near the screen are laid out, saw ${n} of ${list.length}`);
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      const size = await page.$$eval('.res', (els) => {
        const css = getComputedStyle(els[100]);
        const guess = parseFloat(css.containIntrinsicHeight.replace('auto', '')) + parseFloat(css.paddingTop) + parseFloat(css.paddingBottom);
        for (const el of els) el.style.contentVisibility = 'visible';
        const real = els.reduce((sum, el) => sum + el.offsetHeight, 0) / els.length;
        for (const el of els) el.style.contentVisibility = '';
        return { guess, real: Math.round(real) };
      });
      t.ok(Math.abs(size.guess / size.real - 1) < 0.15, `at ${width} px the guessed height of an entry is near the real one: ${JSON.stringify(size)}`);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    // Paint containment cuts off what stands outside the entry: a focus ring reaches 5 px beyond its control.
    const rings = await page.locator('.res').nth(1).evaluate((el) => {
      const rest = el.querySelector('details');
      rest.open = true;
      const box = el.getBoundingClientRect();
      const cut = [...el.querySelectorAll('a, button, summary')].filter((x) => { const r = x.getBoundingClientRect(); return (r.left - box.left < 5 || box.right - r.right < 5 || r.top - box.top < 5 || box.bottom - r.bottom < 5); }).map((x) => x.textContent);
      rest.open = false;
      return cut;
    });
    t.eq(rings, [], 'every focus ring has room inside its entry');

    await page.locator('.res').nth(150).evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await settle(page);
    const clear = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0); // the top bar
    t.ok(Math.abs((await boxOf(page.locator('.res').nth(150))).top - clear) <= 2, 'jumping to an entry far below arrives at it');
    await page.locator('.res').nth(200).locator('summary').focus();
    await settle(page);
    const at = await boxOf(page.locator('.res').nth(200).locator('summary'));
    const [top, low] = [await boxOf(page.locator('.topbar')), await boxOf(bar)];
    t.ok(at.top >= top.bottom && at.bottom <= low.top, `focus moves an entry far below between the two bars (${at.top} to ${at.bottom} px)`);

    // The folded filters: open while one of them is set.
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await page.locator('.more > summary').click();
    t.eq(await cutValues(page), [], 'at 390 px every value of a filter can be read');
    await t.shot('library-phone-filters');
    await page.selectOption('#rs-cat', 'maths');
    await page.selectOption('#rs-lang', 'hindi-dub');
    await page.selectOption('#rs-cost', 'paid');
    for (const [width, height] of [[390, 844], [360, 800], [320, 640]]) {
      await page.setViewportSize({ width, height });
      await above(page.locator('#rs-n'), `at ${width} px a filter shows its effect at once: "${await page.innerText('#rs-n')}"`);
      const [note, more] = [await boxOf(page.locator('.tiernote > summary')), await boxOf(page.locator('.more > summary'))];
      t.ok(note.top === more.top && note.left > more.right, `at ${width} px the note on tiers stands on the line of the folded filters`);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await t.store('meta'); // waits until ui is saved
    await page.reload();
    await page.waitForSelector('.empty:visible');
    t.ok(await page.locator('#rs-cat').isVisible(), 'after a reload with a filter set the filters are open');
    t.eq(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'no sideways scroll');
    await t.shot('library-phone-nothing');
    await page.setViewportSize({ width: 1280, height: 844 });
    await page.reload();
    await page.waitForSelector('.empty:visible');
    t.eq(await cutValues(page), [], 'at 1280 px every value of a filter can be read');
    await page.click('#rs-clear');
    await page.reload();
    await page.waitForSelector('.res');
    t.ok(await page.locator('#rs-cat').isVisible() && !(await page.locator('.more > summary').isVisible()), 'on a wide screen the filters are always open');
    t.ok(await page.getByText('हर page खोलकर नहीं देखा गया').isHidden(), 'the note on tiers and link checks is folded');
    await page.locator('.tiernote > summary').click();
    t.ok(await page.getByText('हर page खोलकर नहीं देखा गया').isVisible(), 'and opens');
  },
};

// The letters stay reachable while one reads the list, and do not cover the letter one has jumped to.
const letters = {
  name: 'library-letters',
  async run(page, t) {
    const alpha = page.locator('.alpha');
    const title = (letter) => page.locator('.gloss-letter', { hasText: new RegExp(`^${letter}$`) });
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await t.go('#home');
      await t.go('#glossary');
      if (width === 390) {
        const row = await alpha.evaluate((el) => ({ high: el.offsetHeight, scrolls: el.scrollWidth > el.clientWidth }));
        t.ok(row.high <= 60 && row.scrolls, `on a phone the letters are one row that scrolls sideways: ${JSON.stringify(row)}`);
      }
      for (const letter of ['M', 'T', 'B']) { // the second and third press need the bar where the first jump has left it
        await alpha.getByRole('button', { name: letter, exact: true }).click();
        await settle(page);
        const [bar, head] = [await boxOf(alpha), await boxOf(title(letter))];
        const top = width === 390 ? (await boxOf(page.locator('.topbar'))).bottom : 0;
        t.ok(Math.abs(bar.top - top) <= 1, `${width} px, ${letter}: the letters stand at the top, at ${bar.top} px`);
        t.ok(head.top >= bar.bottom && head.top <= bar.bottom + 40, `${width} px, ${letter}: the letter stands clear below them (${head.top} px, the bar ends at ${bar.bottom} px)`);
        if (letter === 'T') await t.shot(`library-letters-${width}`);
      }
      // Going back by keyboard: a focused link is not under the bar.
      await title('M').evaluate((el) => { el.scrollIntoView({ behavior: 'instant' }); el.focus({ preventScroll: true }); });
      await page.keyboard.press('Shift+Tab');
      await settle(page);
      const [bar, link] = [await boxOf(alpha), await page.evaluate(() => ({ top: document.activeElement.getBoundingClientRect().top, where: !!document.activeElement.closest('.where') }))];
      t.ok(link.where && link.top >= bar.bottom, `${width} px: a link reached with Shift and Tab is not covered (${Math.round(link.top)} px, the bar ends at ${bar.bottom} px)`);
      t.eq(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${width} px: no sideways scroll`);
    }
  },
};

/**
 * A real Back, with nothing here that scrolls: the router has to give the place back, and the list has to show the same
 * entry there. Several times, since a place that is given back at the wrong moment is lost only now and then.
 */
const back = (name, viewport) => ({
  name,
  viewport,
  async run(page, t) {
    const seen = () => page.evaluate(() => { const el = [...document.querySelectorAll('.res')].find((x) => x.getBoundingClientRect().bottom > 100); return { y: Math.round(scrollY), id: el.dataset.id, top: Math.round(el.getBoundingClientRect().top) }; });
    await t.go('#resources');
    await page.evaluate(() => scrollTo({ top: 20000, behavior: 'instant' }));
    await settle(page);
    const left = await seen();
    t.ok(left.y > 19000, `the list is scrolled far down (${left.y} px)`);
    const lost = [];
    for (let i = 0; i < 5; i++) {
      await page.waitForTimeout(300); // a reader stands still for a moment before pressing
      await t.go('#m-p0m1');
      t.ok(await page.evaluate(() => scrollY) <= 4, 'a page that is opened by a link starts at its top');
      await page.goBack();
      await page.waitForSelector('.res');
      await settle(page);
      const now = await seen();
      if (now.id !== left.id || Math.abs(now.y - left.y) > 4 || Math.abs(now.top - left.top) > 4) lost.push(now);
    }
    t.eq(lost, [], `every Back leads to the old place and the same entry, ${JSON.stringify(left)}`);
  },
});

// V6: the learner is gone before the lab's file arrives.
const late = {
  name: 'library-lab-late',
  async run(page, t) {
    let asked = 0;
    await markLab(page, true);
    await page.route(LAB_FILE, async (route) => { asked++; await new Promise((done) => { setTimeout(done, 400); }); await route.fulfill(js(GOOD_LAB)); });
    await t.go('#labs');
    t.eq(await page.locator(`.labgrid a[href="#${LAB}"]`).count(), 1, 'a lab that is built is a link');
    await t.go('#' + LAB);
    await t.go('#today');
    await page.waitForTimeout(1000);
    t.eq(asked, 1, 'the lab file was asked for');
    t.eq(await page.evaluate(() => typeof window.__mounted), 'undefined', 'a lab that arrives late is not mounted');
    t.eq(await page.locator('.lab').count(), 0, 'and nothing of it is on the page');

    // The usual case: it is mounted, and stopped when the view is left.
    await t.go('#' + LAB);
    await page.waitForFunction(() => window.__mounted === 1);
    t.ok(!(await page.evaluate(() => window.__stopped)), 'the lab runs while its page is open');
    await t.go('#today');
    t.eq(await page.evaluate(() => window.__stopped), 1, 'the lab is stopped when its page is left');
  },
};

// V34: the file of a lab that is built is broken, or does not arrive.
const broken = {
  name: 'library-lab-broken',
  allow: [/lab-first-model\.js/],
  async run(page, t) {
    const warnings = [];
    page.on('console', (m) => { if (m.type() === 'warning') warnings.push(m.text()); });
    let answer = (route) => route.fulfill(js('throw new Error("broken lab");'));
    await markLab(page, true);
    await page.route(LAB_FILE, (route) => answer(route));
    await t.go('#' + LAB);
    const lab = page.locator('.lab');
    const retry = lab.getByRole('button', { name: 'दोबारा कोशिश कीजिए' });
    await retry.waitFor();
    t.ok((await lab.innerText()).includes('यह lab खुल नहीं पाया।'), 'the slot says that the lab did not open');
    t.ok(warnings.some((w) => w.includes(LAB) && w.includes('broken lab')), 'the console names the lab and the error');
    await t.shot('library-lab-broken');

    answer = (route) => route.abort();
    await retry.click();
    await page.waitForFunction(() => document.querySelector('.lab button:not([disabled])'));
    t.eq(await lab.count(), 1, 'a second failure leaves one message');

    answer = (route) => route.fulfill(js(GOOD_LAB));
    await retry.click();
    await page.waitForFunction(() => window.__mounted === 1);
    t.eq(await lab.innerText(), '', 'the message is gone once the lab opens');
    await t.go('#labs');
    t.eq(await page.evaluate(() => window.__stopped), 1, 'a lab that opened on a retry is stopped too');
  },
};

module.exports = [library, phone, back('library-back', { width: 390, height: 844 }), back('library-back-wide', { width: 1280, height: 844 }), letters, late, broken];
