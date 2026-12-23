// The module page: its address, the tab strip on a phone, steps, labs, own cards, rebuild and checkpoint
// (spec B6.9; defects V15, V27, V29, V32, V33 and what the learner must not see before doing the work).
const fs = require('fs');
const path = require('path');

const index = require('../../../site/data/index.json');
const DOC = 'aisadhana:v1:doc:';
const course = (id) => JSON.parse(fs.readFileSync(path.join(__dirname, `../../../site/data/modules/${id}.json`), 'utf8'));
const focused = (page) => page.evaluate(() => document.activeElement.id);
const press = (scope, name) => scope.getByRole('button', { name, exact: true }).click();
const plain = (text) => text.replace(/\*\*|`/g, '').replace(/\s+/g, ' ').trim();
const visible = async (page) => (await page.locator('#main').innerText()).replace(/\s+/g, ' ');

const address = {
  name: 'module',
  async run(page, t) {
    // An unknown tab name (V29).
    await t.go('#today');
    const before = await page.evaluate(() => history.length);
    await t.go('#m-p1m1-nonsense');
    await page.waitForFunction(() => location.hash !== '#m-p1m1-nonsense').catch(() => {});
    t.eq(await page.evaluate(() => location.hash), '#m-p1m1-about', 'the address ends with the name of the tab shown');
    t.eq(await page.locator('.mtabs a[aria-current="true"]').getAttribute('href'), '#m-p1m1-about', 'and that tab is the marked one');
    t.eq(await page.evaluate(() => history.length), before + 1, 'the correction adds no history entry');
    await page.goBack();
    t.eq(await page.evaluate(() => location.hash), '#today', 'one step back leads to the page before');

    // The tabs by keyboard.
    await t.go('#m-p1m1-about');
    await page.locator('.mtabs a', { hasText: 'कदम' }).focus();
    await page.keyboard.press('Enter');
    await page.locator('.steps').first().waitFor();
    t.eq(await page.evaluate(() => document.activeElement.getAttribute('href')), '#m-p1m1-steps', 'after a tab change the focus is on the same tab');

    // Steps: the number that other texts refer to, the focus after a tick, and finishing at the end of a long step.
    const st = (id) => page.locator('#st-' + id);
    t.eq(await page.locator('.step .m .sid').evaluateAll((all) => all.map((x) => x.textContent)), index.modules.p1m1.steps.map((s) => s[0]), 'every step shows the number by which the texts call it');
    await page.locator('#cb-p1m1-s1').focus();
    await page.keyboard.press('Space');
    t.eq(await focused(page), 'cb-p1m1-s1', 'after a tick the focus is on the same box (V27)');
    t.eq(await st('s2').getAttribute('data-open'), '1', 'and the next step is open');
    t.ok(/^हो गया जब:/.test(await st('s2').locator('.when').innerText()), 'the check "हो गया जब" stands out');
    await press(st('s2'), 'हो गया, अगला step');
    t.ok(await page.locator('#cb-p1m1-s2').isChecked(), 'the button at the end of a step ticks it');
    t.eq(await st('s3').getAttribute('data-open'), '1', 'and opens the next one');
    const box = await st('s3').boundingBox();
    t.ok(box.y >= 0 && box.y < 400, `which is on the screen (${box.y})`);
    t.ok(await st('s3').locator('.step-t').evaluate((el) => el === document.activeElement), 'with the focus on its title');
    await page.waitForTimeout(450); // a click right after another one counts as its second half
    await page.locator('#cb-p1m1-s2').click();
    t.eq(await page.locator('#cb-p1m1-s2').isChecked(), false, 'a tick can be taken back');

    // The hours of the head agree with each other.
    await t.go('#m-p1m2-steps');
    t.ok((await page.locator('.head .meta').innerText()).includes('14 घंटे बाक़ी'), `an untouched module has its own hours left: ${await page.locator('.head .meta').innerText()}`);

    // The quiz step leads to the quiz.
    const quiz = index.modules.p1m2.steps.find((s) => s[3] === 'quiz')[0];
    await st(quiz).locator('.step-t').click();
    await st(quiz).getByRole('link', { name: 'Quiz खोलिए' }).click();
    await page.locator('.quiz-intro').waitFor();
    t.ok(/#m-p1m2-quiz$/.test(page.url()), 'the quiz step has a way to the quiz');

    // What counts as right is seen after the work (X6).
    const m = course('p1m4');
    await t.go('#m-p1m4-rebuild');
    const pass = plain(m.checkpoint.pass).slice(0, 60);
    t.ok(!(await visible(page)).includes(pass), 'the text on passing is not in sight before the work');
    await page.locator('summary', { hasText: 'काम के बाद मिलाइए: पास कब माना जाए' }).click();
    t.ok((await visible(page)).includes(pass), 'a click shows it');
    await t.go('#m-p1m4-math');
    t.eq(await page.evaluate(() => getComputedStyle(document.querySelector('.concept')).borderTopWidth), '4px', 'the first part carries the thick bar (V10)');
    t.eq(await page.evaluate(() => ['.codewrap pre', '.md :not(pre) > code'].map((x) => getComputedStyle(document.querySelector(x)).fontVariantLigatures)), ['none', 'none'], 'code is drawn as it is typed, >= as two signs (X13)');
    const answer = page.locator('.concept').first().locator('.note.info');
    t.eq(await answer.isVisible(), false, 'nor is the answer of a hand task');
    const show = page.locator('.concept').first().locator('button[aria-expanded]');
    await show.focus();
    await page.keyboard.press('Enter');
    t.ok(await answer.isVisible(), 'a press shows it');
    t.eq(await show.getAttribute('aria-expanded'), 'true', 'and the button says so');
  },
};

const phone = {
  name: 'module-phone',
  viewport: { width: 400, height: 800 },
  async run(page, t) {
    // One row of tabs that scrolls sideways (V33).
    const strip = () => page.evaluate(() => {
      const nav = document.querySelector('.mtabs');
      const on = nav.querySelector('[aria-current="true"]').getBoundingClientRect();
      const box = nav.getBoundingClientRect();
      return { height: box.height, inside: on.left >= box.left - 1 && on.right <= Math.min(box.right, innerWidth) + 1, page: document.documentElement.scrollWidth - innerWidth };
    });
    for (const tab of ['about', 'steps', 'concepts', 'math', 'quiz', 'cards', 'rebuild', 'tutor']) {
      await t.go('#m-p1m4-' + tab);
      const s = await strip();
      t.ok(s.height < 60, `${tab}: the tabs are one row (${s.height}px)`);
      t.ok(s.inside, `${tab}: the current tab is in sight`);
      t.eq(s.page, 0, `${tab}: the page does not scroll sideways`);
    }
    await t.shot('module-phone');

    // On a touch screen the Copy button is always there: it must not lie on the code.
    const touch = await page.context().browser().newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });
    try {
      const phone = await touch.newPage();
      await phone.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, contentType: 'text/css', body: '' }));
      const site = new URL(page.url()).origin;
      for (const id of ['s1', 'p1m2', 'p1m3']) {
        await phone.goto(`${site}/#m-${id}-steps`);
        await phone.locator('.steps').first().waitFor();
        const seen = await phone.evaluate(() => {
          document.querySelectorAll('.step').forEach((s) => { s.dataset.open = '1'; });
          const out = { blocks: 0, shown: 0, covered: [] };
          for (const wrap of document.querySelectorAll('.codewrap')) {
            const copy = wrap.querySelector('.copy'), b = copy.getBoundingClientRect();
            if (!b.width) continue;
            out.blocks++;
            if (getComputedStyle(copy).opacity === '1') out.shown++;
            const range = document.createRange();
            range.selectNodeContents(wrap.querySelector('code'));
            if ([...range.getClientRects()].some((r) => r.width && r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top)) out.covered.push(wrap.querySelector('code').textContent.slice(0, 40));
          }
          return out;
        });
        t.ok(seen.blocks > 0 && seen.shown === seen.blocks, `${id}: every code block shows its Copy button (${seen.shown} of ${seen.blocks})`);
        t.eq(seen.covered, [], `${id}: no character of code lies under it`);
      }
    } finally { await touch.close(); }
  },
};

const labs = {
  name: 'module-lab',
  async run(page, t) {
    // The `ready` flag of the index reaches the opener, and closing stops the lab (X28).
    const frames = () => page.evaluate(() => new Promise((done) => { const n = window.__frames; setTimeout(() => done(window.__frames - n), 300); }));
    const work = async (where, scope) => {
      const button = scope.locator('.lab-open > button');
      await button.click();
      await scope.locator('.lab').locator('canvas, table, input').first().waitFor();
      t.eq(await scope.locator('.lab').count(), 1, `${where}: the lab mounts`);
      t.ok(!(await scope.innerText()).includes('अभी तैयार नहीं'), `${where}: a lab that is built is not called unfinished`);
      t.eq(await button.innerText(), 'Lab बंद कीजिए', `${where}: the button closes it`);
      const play = scope.locator('.lab button').first();
      await play.click();
      t.ok(await frames() > 0, `${where}: the lab is at work`);
      await button.click();
      t.eq(await scope.locator('.lab').count(), 0, `${where}: closing removes the lab`);
      t.eq(await frames(), 0, `${where}: and stops it`);
    };
    await page.addInitScript(() => {
      window.__frames = 0;
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (fn) => { window.__frames++; return raf(fn); };
    });
    await t.go('#m-p0m1-steps');
    await page.waitForTimeout(400);
    await work('step', page.locator('#st-s1'));
    await t.go('#m-p0m1-concepts');
    await work('concept', page.locator('#c-c1'));

    // Leaving the tab stops a lab that is still open.
    await page.locator('#c-c1 .lab-open > button').click();
    await page.locator('#c-c1 .lab canvas, #c-c1 .lab table, #c-c1 .lab input').first().waitFor();
    await page.locator('#c-c1 .lab button').first().click();
    await t.go('#m-p0m1-about');
    t.eq(await frames(), 0, 'leaving the tab stops an open lab');
  },
};

const work = {
  name: 'module-work',
  state: {
    // A card that was due three days ago, and a first rebuild done ten days ago.
    [DOC + 'srs-p0m1']: { u: 1, on: { u: 1, v: 1 }, cards: { [index.modules.p0m1.cardIds[0]]: { u: 1, s: 5, d: 5, last: 20802, due: 20807, ivl: 5, reps: 1, lapses: 0 } } },
    [DOC + 'prog-p0m1']: { u: 1, steps: Object.fromEntries(index.modules.p0m1.steps.filter((s) => s[1] === 3).map((s) => [s[0], { u: 1, d: 1, t: 1, day: '2026-12-13' }])) },
  },
  viewport: { width: 390, height: 844 },
  async run(page, t) {
    await page.clock.setFixedTime(new Date(2026, 11, 23, 10, 0));
    const toast = () => page.locator('#toasts .toast').last().innerText();

    // Cards: the focus stays on the button (V27).
    await t.go('#m-p1m1-cards');
    await page.locator('#mc-on').focus();
    await page.keyboard.press('Enter');
    t.eq([await focused(page), await page.locator('#mc-on').getAttribute('aria-pressed')], ['mc-on', 'true'], 'after the cards are switched on the focus is on the same button');

    // Own cards: 600 characters a side; a delete is asked for.
    await page.fill('#oc-front', 'क'.repeat(700));
    await page.fill('#oc-back', 'ख'.repeat(700));
    await page.locator('#oc-save').click();
    let mine = Object.values((await t.store('own-cards-2026-12')).cards);
    t.eq(mine.map((c) => [c.front.length, c.back.length]), [[600, 600]], 'each side of an own card is cut at 600');
    t.eq(await page.locator('#oc-front').getAttribute('maxlength'), '600', 'and the box takes no more');
    t.eq([await page.inputValue('#oc-front'), await focused(page)], ['', 'oc-save'], 'the boxes are empty and the focus is on the button');
    await press(page.locator('.cardlist li').last(), 'हटाइए');
    await page.click('#cd-no');
    t.eq(await page.locator('.cardlist').count(), 2, 'a no keeps the card');
    await press(page.locator('.cardlist li').last(), 'हटाइए');
    await page.click('#cd-ok');
    await page.waitForFunction(() => document.querySelectorAll('.cardlist').length === 1);
    t.eq(await focused(page), 'oc-h', 'after a delete the focus is on the heading of the list');
    mine = Object.values((await t.store('own-cards-2026-12')).cards);
    t.eq(mine.map((c) => c.del), [1], 'and the card is gone');

    // A rebuild before the schedule has started (V15, V1), with a note that is too long.
    await t.go('#m-p1m1-rebuild');
    await page.fill('#rb-note', 'न'.repeat(1200));
    await page.locator('#rb-ok').click();
    t.eq(await toast(), 'Rebuild दर्ज हुआ।', 'without a schedule the message promises no date');
    t.eq([await page.inputValue('#rb-note'), await focused(page)], ['', 'rb-ok'], 'the note is empty and the focus is on the button');
    t.eq(Object.values((await t.store('prog-p1m1')).rebuild).map((r) => r.note.length), [1000], 'the note is cut at 1,000');
    await page.waitForTimeout(450); // an honest second press; one that comes sooner belongs to a double click
    await page.locator('#rb-no').click();
    t.eq(await toast(), 'दर्ज हुआ। जहाँ अटके वही अगली बार का निशाना है।', 'after a failed rebuild it says what to aim at');

    // Eight days late (V32).
    await t.go('#m-p0m1-cards');
    const late = await page.locator('.cardlist li').first().innerText();
    t.ok(late.endsWith('3 दिन से बाक़ी') && !late.includes('अगली बार'), `an overdue card says since when: ${late}`);
    await t.go('#m-p0m1-rebuild');
    t.ok((await visible(page)).includes('8 दिन से बाक़ी'), 'an overdue rebuild says since when');
    await page.locator('#rb-ok').click();
    t.eq(await toast(), 'Rebuild दर्ज हुआ। अगला अपने दिन पर Revision में आएगा।', 'with a schedule the message names the next one');
    await page.locator('#cp-pass').focus();
    await page.keyboard.press('Enter');
    t.eq([await focused(page), (await t.store('prog-p0m1')).checkpoint.pass], ['cp-pass', 1], 'the checkpoint button keeps the focus');

    // A change from elsewhere while the note is being typed is drawn when the box is left.
    await page.locator('#rb-note').pressSequentially('अटके');
    await page.evaluate(() => import('./js/course.js').then((c) => c.addRebuild('p0m1', false, 'दूसरे tab से')));
    t.eq(await page.locator('.attempts').getByText('दूसरे tab से').count(), 0, 'the page is not redrawn under the fingers');
    await page.locator('#rb-note').blur();
    await page.locator('.attempts').getByText('दूसरे tab से').waitFor();
    t.eq(await page.inputValue('#rb-note'), 'अटके', 'and the unsent note is still there');
  },
};

// Two presses on a rebuild button: one record for a double click, one round of the schedule for a day.
const twice = {
  name: 'module-rebuild-twice',
  state: { [DOC + 'prog-p0m1']: work.state[DOC + 'prog-p0m1'] },
  async run(page, t) {
    await page.clock.install({ time: new Date(2026, 11, 23, 10, 0) }); // a clock that runs: a record is known by its millisecond
    await t.go('#m-p0m1-rebuild');
    const logged = () => page.locator('.attempts li').count();
    const next = () => page.locator('.proj b').innerText();
    t.ok((await next()).startsWith('अगला rebuild (1/4)'), `the first repeat is waiting: ${await next()}`);
    await page.locator('#rb-ok').dblclick();
    t.eq(await logged(), 1, 'a double click logs one rebuild');
    t.eq(await next(), 'अगला rebuild (2/4): 7 दिन बाद, 30 दिसंबर 2026', 'and moves the schedule by one round');
    await page.waitForTimeout(450);
    await page.locator('#rb-no').focus();
    for (let i = 0; i < 3; i++) await page.keyboard.press('Enter');
    t.eq(await logged(), 2, 'keys that follow at once are one press too');
    await page.waitForTimeout(450);
    await page.locator('#rb-ok').click();
    t.eq(await logged(), 3, 'a later press on the same day is logged');
    t.eq(await next(), 'अगला rebuild (2/4): 7 दिन बाद, 30 दिसंबर 2026', 'but a day counts for one round only');
  },
};

// A step opened from Today starts with its title, not in the middle of its text (X31).
const opened = [{ width: 390, height: 844 }, { width: 1280, height: 800 }].map((viewport) => ({
  name: `module-open-step-${viewport.width}`,
  viewport,
  async run(page, t) {
    const at = () => page.evaluate(() => {
      const row = document.querySelector('.step[data-open="1"] .step-h').getBoundingClientRect();
      const bar = getComputedStyle(document.querySelector('.topbar')).display === 'none' ? 0 : document.querySelector('.topbar').getBoundingClientRect().bottom;
      return { step: document.querySelector('.step[data-open="1"]').id, inside: row.top >= bar && row.top < innerHeight - 200, top: row.top };
    });
    await t.go('#today');
    const box = page.locator('.plan li', { has: page.locator('#td-p0m1-s1') });
    await box.getByRole('link', { name: 'यह step खोलिए' }).click();
    await page.locator('.step[data-open="1"]').waitFor();
    await page.waitForTimeout(300);
    const first = await at();
    t.ok(first.step === 'st-s1' && first.inside, `the title of the step is on the screen (${JSON.stringify(first)})`);
    await page.locator('#st-s5 .step-t').click();
    await t.go('#today');
    await t.go('#m-p0m1-steps');
    await page.waitForTimeout(300);
    const back = await at();
    t.ok(back.inside, `and so is that of the step that was open when the learner comes back (${JSON.stringify(back)})`);
  },
}));

// The way in from the first tab: the first step that is not done, not the one that was opened last.
const wayIn = {
  name: 'module-way-in',
  viewport: { width: 390, height: 844 },
  async run(page, t) {
    const steps = index.modules.p1m1.steps.map((s) => s[0]);
    const open = () => page.locator('.step[data-open="1"]').evaluateAll((all) => all.map((x) => x.id));
    const enter = async (name) => {
      await t.go('#m-p1m1-about');
      await page.getByRole('link', { name }).click();
      await page.locator('.steps').first().waitFor();
    };
    const tick = (ids) => page.evaluate(([id, list]) => import('./js/course.js').then((c) => list.forEach((s) => c.setStep(id, s, true))), ['p1m1', ids]);
    await t.go('#m-p1m1-steps');
    await page.locator('#st-s6 .step-t').click();
    await enter('पहला कदम खोलिए');
    t.eq(await open(), ['st-s1'], 'nothing is done: the first step, though another one was opened last');
    await tick(['s1', 's2', 's4']);
    await page.locator('#st-s6 .step-t').click();
    await enter('कदमों पर वापस चलिए');
    t.eq(await open(), ['st-s3'], 'later the first one that is not done');
    await page.waitForTimeout(300);
    const top = await page.locator('#st-s3').evaluate((el) => el.getBoundingClientRect().top);
    t.ok(top > 50 && top < 700, `which is on the screen (${top})`);
    await tick(steps);
    await enter('कदमों पर वापस चलिए');
    t.eq(await open(), [], 'when all are done none is opened');
  },
};

// After "हो गया" the list moves and another step stands under the pointer. The second click must not touch that one.
const doubled = [['p0m3', { width: 1280, height: 800 }], ['p0m2', { width: 390, height: 844 }]].map(([id, viewport]) => ({
  name: `module-double-click-${viewport.width}`,
  viewport,
  async run(page, t) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await t.go(`#m-${id}-steps`);
    const ticked = () => page.locator('.step .check').evaluateAll((all) => all.filter((x) => x.checked).map((x) => x.id.split('-').pop()));
    const all = index.modules[id].steps.map((s) => s[0]);
    const twice = async (box, gap, nth) => {
      await page.waitForTimeout(450);
      await box.scrollIntoViewIfNeeded();
      const b = await box.boundingBox();
      await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
      await page.waitForTimeout(gap);
      await page.mouse.down({ clickCount: nth });
      await page.mouse.up({ clickCount: nth });
    };
    for (const [i, sid] of all.entries()) {
      const row = page.locator('#st-' + sid);
      if (await row.getAttribute('data-open') !== '1') await row.locator('.step-t').click();
      await twice(i % 3 === 2 ? row.locator('.check') : row.locator('.finish'), i % 2 ? 120 : 30, i % 2 ? 1 : 2);
      t.eq(await ticked(), all.slice(0, i + 1), `a double click on the ${i % 3 === 2 ? 'box' : 'button'} of ${sid} ticks this step only`);
      if (i + 1 < all.length) t.eq(await page.locator('#st-' + all[i + 1]).getAttribute('data-open'), '1', `and leaves ${all[i + 1]} open`);
    }
    // Everything else in a step takes quick clicks, and so does the keyboard.
    const last = page.locator('#st-' + all.at(-1));
    await page.waitForTimeout(450);
    for (const want of ['1', '0', '1']) { await last.locator('.step-t').click(); t.eq(await last.getAttribute('data-open'), want, 'each quick click on a title counts'); }
    await last.locator('.check').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('Space');
    t.eq(await ticked(), all, 'two quick presses with the keyboard are two presses');
  },
}));

// "काम के बाद मिलाइए" is opened to compare the work with, and then the button below it is pressed.
const compare = {
  name: 'module-compare',
  async run(page, t) {
    await t.go('#m-p1m4-rebuild');
    const box = page.locator('details.pass');
    const isOpen = () => box.evaluate((d) => d.open);
    t.eq(await isOpen(), false, 'closed at first');
    await page.locator('#cp-how').click();
    await page.waitForTimeout(100);
    await page.locator('#cp-pass').click();
    t.eq([await isOpen(), await page.locator('#cp-pass').getAttribute('class')], [true, 'btn'], 'it stays open when the button is pressed');
    await page.locator('#cp-how').focus();
    await page.evaluate(() => import('./js/course.js').then((c) => c.addRebuild('p1m4', false, 'दूसरे tab से')));
    t.eq([await isOpen(), await focused(page)], [true, 'cp-how'], 'and when a change comes from elsewhere, which leaves the focus on its line');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(100);
    await page.locator('#cp-pass').click();
    t.eq(await isOpen(), false, 'closed by the learner it stays closed');
  },
};

// Rebuilding is work on paper as often as in a notebook, and concepts are read when a step asks for them.
const wording = {
  name: 'module-wording',
  async run(page, t) {
    await t.go('#m-p0m1-steps');
    t.eq(await page.locator('.stage .what').nth(3).innerText(), 'ख़ाली पन्ने या ख़ाली notebook से, बिना देखे और बिना AI के, दोबारा बनाइए।', 'the fourth stage names paper too');
    await t.go('#m-p0m1-concepts');
    t.ok((await visible(page)).includes('जब कोई कदम इनमें से किसी को पढ़ने को कहे, तब पढ़िए'), 'the concepts say when they are read');
    for (const route of ['#home', '#method']) {
      await t.go(route);
      const said = (await visible(page)).split('।').filter((s) => /[खख़]़?ाली notebook/.test(s) && !/पन्न|GPT|type|सबूत/.test(s));
      t.eq(said, [], `${route}: nothing says that a rebuild always needs a notebook`);
    }
  },
};

// A formula that is wider than its place shows at the edge that it goes on, only on the side where there is more.
const formulas = ['light', 'dark'].flatMap((colorScheme) => [320, 390].map((width) => ({
  name: `module-formula-${width}-${colorScheme}`,
  viewport: { width, height: 800 },
  async run(page, t) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    /** How far the colour at the two edges of a formula is from the one in its middle: [left, right]. */
    const edges = async (box) => {
      const shot = (await box.screenshot({ animations: 'disabled' })).toString('base64');
      return page.evaluate(async (data) => {
        const img = new Image();
        img.src = 'data:image/png;base64,' + data;
        await img.decode();
        const g = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }).getContext('2d');
        g.drawImage(img, 0, 0);
        const at = (x) => [...g.getImageData(x, 1, 1, 1).data]; // the top line has no part of the formula in it
        const mid = at(Math.round(img.width / 2));
        return [2, img.width - 3].map((x) => Math.max(...at(x).map((v, i) => Math.abs(v - mid[i]))));
      }, shot);
    };
    let wide = 0, narrow = 0;
    for (const route of ['#m-p1m4-math', '#m-p1m6-math', '#m-p1m6-concepts']) {
      await t.go(route);
      await page.locator('.katex-display').first().waitFor({ state: 'attached' });
      await page.locator('[aria-expanded="false"]', { hasText: 'हल दिखाइए' }).evaluateAll((all) => all.forEach((b) => b.click()));
      await page.evaluate(() => document.fonts.ready.then(() => null));
      for (const box of await page.locator('.katex-display').all()) {
        const more = await box.evaluate((el) => { el.scrollIntoView({ block: 'center', behavior: 'instant' }); return el.scrollWidth - el.clientWidth; });
        const [left, right] = await edges(box);
        if (more <= 1) { narrow++; t.ok(left < 3 && right < 3, `${route}: a formula that fits has plain edges (${left}, ${right})`); continue; }
        if (more < 30) continue; // almost all of it is there; the edge is only half drawn
        wide++;
        t.ok(left < 3 && right > 18, `${route}: at the start only the right edge says that there is more (${left}, ${right})`);
        await box.evaluate((el) => { el.scrollLeft = el.scrollWidth; });
        const [l, r] = await edges(box);
        t.ok(l > 18 && r < 3, `${route}: at the end only the left one (${l}, ${r})`);
      }
      if (route === '#m-p1m4-math') await t.shot(`module-formula-${width}-${colorScheme}`);
    }
    t.ok(wide > 1 && narrow > 1, `both kinds were seen (${wide} wide, ${narrow} narrow)`);
  },
})));

module.exports = [address, phone, labs, work, twice, ...opened, wayIn, ...doubled, compare, wording, ...formulas];
