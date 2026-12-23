// The diary: writing, the error log with its card, the weekly review, editing, deleting, filters and drafts (B6.6),
// and the two boxes that kept a saved text (defect V1).
const first = (page) => page.locator('#main .entries li').first();
const press = (scope, name) => scope.getByRole('button', { name, exact: true }).click();
const month = (page) => page.evaluate(() => import('./js/core.js').then(({ dayKey }) => dayKey().slice(0, 7)));
const alive = (doc) => Object.values((doc && doc.entries) || {}).filter((e) => !e.del);
const focused = (page) => page.evaluate(() => document.activeElement.id);
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

const write = {
  name: 'journal',
  async run(page, t) {
    await t.go('#journal');
    const journal = 'journal-' + (await month(page));
    t.ok(await page.locator('#main .empty').isVisible(), 'an empty diary says so');
    t.eq(await page.locator('#jn-fk').count(), 0, 'there is nothing to filter yet');

    // A note.
    await page.click('#jn-save');
    t.eq(await t.store(journal), null, 'an empty box is not saved');
    t.eq(await focused(page), 'jn-text', 'and the learner is taken back to the box');
    await page.fill('#jn-text', 'आज पहला model चलाया।\n<b>epoch</b> समझ आया।');
    await page.click('#jn-save');
    t.eq(await first(page).locator('.txt').textContent(), 'आज पहला model चलाया।\n<b>epoch</b> समझ आया।', 'the note is first in the list, as plain text');
    t.eq(await page.inputValue('#jn-text'), '', 'the box is empty after saving');
    await page.click('#jn-save');
    t.eq(alive(await t.store(journal)).length, 1, 'a second click does not save it again');

    // An error-log entry, for a module.
    await press(page, 'Error log');
    t.eq(await page.getByRole('button', { name: 'Error log', exact: true }).getAttribute('aria-pressed'), 'true', 'the switch marks the kind');
    await page.getByLabel('क्या ग़लत हुआ या मैंने क्या ग़लत माना था').fill('मैंने माना कि ज़्यादा epoch हमेशा बेहतर हैं।');
    await page.getByLabel('सही क्या है और ग़लती क्यों हुई').fill('बहुत ज़्यादा epoch पर model रटने लगता है।');
    await page.getByLabel('अगली बार क्या करूँगा').fill('Validation loss भी देखूँगा।');
    await page.selectOption('#jn-mod', 'p1m1');
    await page.click('#jn-save');
    t.eq(await first(page).locator('dt').count(), 3, 'the entry shows three labelled parts');
    t.eq(await first(page).locator('dd').allTextContents(), ['मैंने माना कि ज़्यादा epoch हमेशा बेहतर हैं।', 'बहुत ज़्यादा epoch पर model रटने लगता है।', 'Validation loss भी देखूँगा।'], 'with the text of each part');
    t.eq(await first(page).locator('a[href="#m-p1m1"]').count(), 1, 'and a link to its module');
    const saved = alive(await t.store(journal)).find((e) => e.kind === 'error');
    t.eq([saved.text, saved.cause, saved.fix, saved.mod], ['मैंने माना कि ज़्यादा epoch हमेशा बेहतर हैं।', 'बहुत ज़्यादा epoch पर model रटने लगता है।', 'Validation loss भी देखूँगा।', 'p1m1'], 'stored as text, cause and fix');

    // Its card.
    await press(first(page), 'इसे card बनाइए');
    t.eq(await page.getByLabel('सामने').inputValue(), saved.text, 'the front is filled from the entry');
    t.eq(await page.getByLabel('पीछे').inputValue(), saved.cause, 'the back is filled from the entry');
    await page.getByLabel('सामने').fill('ज़्यादा epoch से क्या बिगड़ सकता है?');
    await press(page, 'Card सहेजिए');
    const cards = Object.values((await t.store('own-cards-' + (await month(page)))).cards);
    t.eq(cards.map((c) => [c.front, c.back, c.mod]), [['ज़्यादा epoch से क्या बिगड़ सकता है?', saved.cause, 'p1m1']], 'one card is stored');
    t.eq(await page.getByLabel('सामने').count(), 0, 'the card form is closed');

    // Delete the note.
    const note = page.locator('#main .entries li', { hasText: 'आज पहला model' });
    await press(note, 'हटाइए');
    t.eq(await page.getByRole('dialog').count(), 1, 'an in-page confirm appears');
    await page.click('#cd-no');
    t.eq(await note.count(), 1, 'a no keeps the entry');
    await press(note, 'हटाइए');
    await page.click('#cd-ok');
    await note.waitFor({ state: 'detached' });
    t.eq(await page.locator('#main .entries li').count(), 1, 'the entry is gone and the other one stays');
    t.eq(Object.values((await t.store(journal)).entries).filter((e) => e.del === 1).length, 1, 'its stored record has del: 1');

    // The cap: 4,000 characters for one entry.
    await press(page, 'रोज़ की डायरी');
    await page.fill('#jn-text', 'क'.repeat(4001));
    await page.click('#jn-save');
    t.eq(alive(await t.store(journal)).find((e) => e.kind === 'note').text.length, 4000, '4,001 characters are cut to 4,000');
    await press(page, 'Error log');
    await page.fill('#jn-text', 'क'.repeat(3995));
    await page.locator('#jn-cause').pressSequentially('1234567');
    t.eq(await page.inputValue('#jn-cause'), '12345', 'the three boxes share the cap');

    // Defect V1.
    await t.go('#today');
    await page.fill('#td-diary', 'Today वाले page से लिखा।');
    await press(page, 'डायरी में सहेजिए');
    t.eq(await page.inputValue('#td-diary'), '', 'the box on Today is empty after saving');
    await press(page, 'डायरी में सहेजिए');
    await t.go('#journal');
    t.eq(await page.locator('.entries .txt', { hasText: 'Today वाले page से लिखा।' }).count(), 1, 'the diary lists the text once');
    await t.go('#m-p1m1-rebuild');
    await page.fill('#rb-note', 'DataLoaders पर अटके');
    await press(page, 'अटक गए');
    t.eq(await page.inputValue('#rb-note'), '', 'the rebuild note is empty after saving');
    t.eq(Object.values((await t.store('prog-p1m1')).rebuild).map((r) => r.note), ['DataLoaders पर अटके'], 'and is stored once');
  },
};

const at = (iso) => Date.parse(iso + 'T12:00:00');
const entry = (day, more) => ({ u: at(day), t: at(day), day, kind: 'note', text: '', mod: '', cause: '', fix: '', del: 0, ...more });
const older = {
  name: 'journal-older',
  viewport: { width: 390, height: 844 },
  state: {
    'aisadhana:v1:doc:journal-2026-10': { u: 1, entries: {
      a: entry('2026-10-04', { kind: 'weekly', text: 'पहला classifier बना।', cause: 'Path समझने में।', fix: 'Confusion matrix खुद पढ़ना।' }),
      b: entry('2026-10-03', { text: 'Colab खोला।', mod: 'p0m1' }),
      c: entry('2026-10-02', { text: 'हटाया हुआ', del: 1 }),
    } },
    'aisadhana:v1:doc:journal-2026-11': { u: 1, entries: {
      d: entry('2026-11-05', { kind: 'error', text: 'Accuracy ही सब कुछ नहीं।', mod: 'p1m1' }),
      e: entry('2026-11-04', { text: 'https://example.com/' + 'lambaa'.repeat(30) }),
    } },
    'aisadhana:v1:ui': { jform: 'weekly' },
  },
  async run(page, t) {
    const shown = () => page.locator('#main .entries li').evaluateAll((els) => els.map((li) => li.dataset.id));

    // Opened from elsewhere with a kind.
    await t.go('#journal');
    t.ok(await page.getByLabel('इस हफ़्ते क्या बना').isVisible(), 'jform opens the weekly review');
    t.eq(await shown(), ['d', 'e', 'a', 'b'], 'newest first, across months, without deleted ones');
    t.eq(await page.locator('#main .entries').count(), 2, 'one list for each month');
    t.eq(await page.locator('#main h3.sub').allTextContents(), ['नवंबर 2026', 'अक्टूबर 2026'], 'under the name of the month');
    t.eq(await page.locator('li[data-id="d"] dt').count(), 1, 'a part left empty is not shown');
    t.eq(await page.locator('li[data-id="a"] dt').count(), 3, 'a weekly review shows its three parts');
    t.ok(await noSideScroll(page), 'a long address does not push the page sideways');
    await t.shot('journal-older');

    // Filters.
    await page.selectOption('#jn-fk', 'note');
    t.eq(await shown(), ['e', 'b'], 'filter by kind');
    await page.selectOption('#jn-fm', 'p0m1');
    t.eq(await shown(), ['b'], 'filter by kind and module');
    await page.selectOption('#jn-fk', 'weekly');
    t.eq(await shown(), [], 'a choice without entries');
    await press(page, 'सब दिखाइए');
    t.eq(await shown(), ['d', 'e', 'a', 'b'], 'the button clears both filters');
    await page.selectOption('#jn-fk', 'error');
    await page.fill('#jn-text', 'RAG के notes बनाए।');
    await page.click('#jn-save');
    t.eq((await shown()).length, 5, 'a new entry is never hidden by a filter');

    // Edit: an entry stays in the document of its month and keeps its day.
    const b = page.locator('li[data-id="b"]');
    await press(b, 'बदलिए');
    t.eq(await b.locator('textarea').inputValue(), 'Colab खोला।', 'the edit form is filled');
    t.ok(await b.locator('textarea').evaluate((el) => el === document.activeElement), 'and has the focus');
    await b.locator('textarea').fill('Colab खोला और पहला cell चलाया।');

    // Unsaved text outlives a reload, and a change that arrives meanwhile.
    await page.fill('#jn-text', 'आधा लिखा');
    await page.evaluate(() => import('./js/course.js').then((c) => { c.saveEntry({ text: 'दूसरे tab से' }); }));
    t.eq(await page.inputValue('#jn-text'), 'आधा लिखा', 'a change from elsewhere leaves the form alone');
    t.eq((await shown()).length, 6, 'and shows in the list');
    await page.waitForTimeout(400);
    await page.reload();
    await page.locator('#jn-text').waitFor();
    t.ok(await page.getByLabel('इस हफ़्ते क्या बना').isVisible(), 'the draft comes back with its kind');
    t.eq(await page.inputValue('#jn-text'), 'आधा लिखा', 'and its text');
    t.eq(await b.locator('textarea').inputValue(), 'Colab खोला और पहला cell चलाया।', 'so does an unsaved edit');
    await press(b, 'बदलाव सहेजिए');
    t.eq(await b.locator('.txt').textContent(), 'Colab खोला और पहला cell चलाया।', 'the edit is saved');
    t.ok(await b.getByRole('button', { name: 'बदलिए' }).evaluate((el) => el === document.activeElement), 'the focus is back on its button');
    const oct = (await t.store('journal-2026-10')).entries;
    t.eq([Object.keys(oct).sort(), oct.b.day, oct.b.t, oct.b.mod], [['a', 'b', 'c'], '2026-10-03', at('2026-10-03'), 'p0m1'], 'in its own month, with its day and module');
    await press(b, 'बदलिए');
    await b.locator('textarea').fill('यह नहीं रहेगा');
    await press(b, 'रहने दीजिए');
    t.eq(await b.locator('.txt').textContent(), 'Colab खोला और पहला cell चलाया।', 'a cancelled edit changes nothing');

    // jform is used once.
    await page.fill('#jn-text', '');
    await t.go('#roadmap');
    await t.go('#journal');
    t.ok(await page.getByRole('button', { name: 'रोज़ की डायरी', exact: true }).evaluate((el) => el.getAttribute('aria-pressed') === 'true'), 'the next visit starts with the daily note');
  },
};

// Changes that arrive while the learner types, and what a card made from a long entry says.
const LONG = 'बहुत लंबी वजह। '.repeat(60); // 900 characters
const meanwhile = {
  name: 'journal-meanwhile',
  viewport: { width: 390, height: 844 },
  state: {
    'aisadhana:v1:doc:journal-2026-12': { u: 1, entries: { a: entry('2026-12-04', { text: 'पुरानी entry' }), b: entry('2026-12-03', { kind: 'error', text: 'छोटी ग़लती', cause: LONG }) } },
    'aisadhana:v1:ui': { jform: 'weekly' },
  },
  async run(page, t) {
    const elsewhere = (text) => page.evaluate((x) => import('./js/course.js').then((c) => { c.saveEntry({ text: x }); }), text);
    const seen = (text) => page.locator('#main .entries li', { hasText: text }).count();
    const weekly = page.getByRole('button', { name: 'हफ़्ते का review', exact: true });

    // The kind asked for from elsewhere survives a reload with nothing typed (X8).
    await t.go('#journal');
    await page.waitForTimeout(400);
    await page.reload();
    await page.locator('#jn-text').waitFor();
    t.eq(await weekly.getAttribute('aria-pressed'), 'true', 'after a reload the form still has the kind it was opened with');

    // A change that comes while a box of the list has the focus (X7).
    const a = page.locator('li[data-id="a"]');
    await press(a, 'बदलिए');
    await a.locator('textarea').fill('पुरानी entry, नया अंत');
    await elsewhere('दूसरे device से');
    t.eq(await seen('दूसरे device से'), 0, 'the list is not redrawn under the fingers');
    await page.locator('h1').click();
    await page.locator('#main .entries li', { hasText: 'दूसरे device से' }).waitFor();
    t.eq(await a.locator('textarea').inputValue(), 'पुरानी entry, नया अंत', 'it is drawn when the focus leaves the box, and the edit is still open');
    await a.locator('textarea').focus();
    await elsewhere('एक और');
    await press(a, 'बदलाव सहेजिए');
    t.eq([await a.locator('.txt').textContent(), await seen('एक और')], ['पुरानी entry, नया अंत', 1], 'a press on a button that ends the typing is not lost');

    // A change that comes while a button of an open form has the focus: the button is replaced, the focus stays on it.
    const focused = () => page.evaluate(() => document.activeElement.textContent);
    for (const [id, open, box] of [['a', 'बदलिए', 'select'], ['b', 'इसे card बनाइए', '#jc-b-back']]) {
      const li = page.locator(`li[data-id="${id}"]`);
      await press(li, open);
      await li.locator(id === 'a' ? 'textarea' : box).focus();
      await page.keyboard.press('Tab');
      if (id === 'a') await page.keyboard.press('Tab'); // past the choice of the module
      for (const name of [id === 'a' ? 'बदलाव सहेजिए' : 'Card सहेजिए', 'रहने दीजिए']) {
        t.eq(await focused(), name, `Tab leads to "${name}"`);
        await elsewhere(`${id}: ${name}`);
        await page.locator('#main .entries li', { hasText: `${id}: ${name}` }).waitFor();
        t.eq(await focused(), name, 'and a change from elsewhere leaves the focus there');
        if (name !== 'रहने दीजिए') await page.keyboard.press('Tab');
      }
      await page.keyboard.press('Enter');
    }

    // A card from a long entry (X9).
    const b = page.locator('li[data-id="b"]');
    await press(b, 'इसे card बनाइए');
    const form = b.locator('.form');
    t.eq((await page.getByLabel('पीछे').inputValue()).length, 600, 'the back holds the first 600 characters');
    t.ok((await form.innerText()).includes('600/600'), `the form shows the count: ${await form.innerText()}`);
    t.ok((await form.innerText()).includes('कट गया'), 'and says that the text was cut');
    t.eq(await form.getByText('/600').count(), 1, 'only for the side that is full');
    await t.shot('journal-card-cut');
    await page.getByLabel('पीछे').fill('छोटा जवाब');
    t.eq(await form.getByText('/600').isVisible(), false, 'once it is short the count is gone');
    await t.go('#roadmap');
    await t.go('#journal');
    t.eq(await weekly.getAttribute('aria-pressed'), 'false', 'the next visit starts with the daily note');
  },
};

// Two tabs: what one of them never touched must not overwrite what is being written in the other.
const tabs = {
  name: 'journal-tabs',
  state: { 'aisadhana:v1:doc:journal-2026-12': { u: 1, entries: { a: entry('2026-12-24', { text: 'पुरानी entry' }) } } },
  async run(page, t) {
    await page.clock.setFixedTime(new Date(2026, 11, 26, 10, 0)); // a Saturday: Today offers the weekly review
    await t.go('#today');
    const other = await page.context().newPage(); // opened before anything is written
    await other.goto(page.url());
    await other.getByRole('link', { name: 'Review लिखिए' }).waitFor();

    await t.go('#journal');
    await page.fill('#jn-text', 'आज का आधा note');
    await press(page.locator('li[data-id="a"]'), 'बदलिए');
    await page.fill('#je-a-text', 'पुरानी entry, आधा बदलाव');
    await page.waitForTimeout(400);

    const back = async (what) => {
      await page.reload();
      await page.locator('#jn-text').waitFor();
      await press(page, 'रोज़ की डायरी');
      t.eq([await page.inputValue('#jn-text'), await page.inputValue('#je-a-text')], ['आज का आधा note', 'पुरानी entry, आधा बदलाव'], `the unsent text is still there after the other tab has ${what}`);
    };
    await other.getByRole('link', { name: 'Review लिखिए' }).click();
    await other.getByLabel('इस हफ़्ते क्या बना').waitFor();
    await other.waitForTimeout(400);
    await back('opened the weekly review');
    await other.evaluate(() => { location.hash = '#today'; });
    await other.locator('.plan').waitFor();
    await other.waitForTimeout(400);
    await back('left the diary');

    await other.evaluate(() => { location.hash = '#journal'; });
    await other.locator('#jn-text').waitFor();
    await press(other, 'हफ़्ते का review');
    await other.fill('#jn-text', 'हफ़्ते की बात');
    await other.click('#jn-save');
    await other.waitForTimeout(400);
    await back('written and saved a review');
  },
};

module.exports = [write, older, meanwhile, tabs];
