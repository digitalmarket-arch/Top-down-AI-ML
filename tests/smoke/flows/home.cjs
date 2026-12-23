// The start page and its dialog, and the lines of the roadmap that speak of the pace.
const fs = require('fs');
const path = require('path');
const index = () => JSON.parse(fs.readFileSync(path.join(__dirname, '../../../site/data/index.json'), 'utf8'));
const serve = (page, edit) => page.route('**/data/index.json', (route) => { const ix = index(); edit(ix); return route.fulfill({ json: ix }); });
const rows = (page, sel) => page.$$eval(sel, (all) => new Set(all.map((el) => Math.round(el.getBoundingClientRect().top))).size);
const headline = (page) => page.$eval('.hero h1', (el) => { const cs = getComputedStyle(el); return (el.getBoundingClientRect().height - parseFloat(cs.paddingTop)) / parseFloat(cs.lineHeight); });
const lastLine = (page) => page.$eval('#main .page > :last-child', (el) => el.textContent);
const pressed = (page, name) => page.$$eval(`[aria-labelledby="${name}-l"] [aria-pressed="true"]`, (all) => all.map((b) => b.id));
const START = 'आज से शुरू कीजिए';

const home = {
  name: 'home',
  async run(page, t) {
    await t.go('#home');
    for (const width of [1041, 1200, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      t.ok(await headline(page) < 2.6, `V19: the headline has two lines at ${width} px`);
    }
    // What the learner sees first: the two buttons beside the lab, and on a phone above it, all without scrolling.
    for (const [width, height] of [[360, 740], [390, 844], [768, 1024], [1041, 800], [1200, 800], [1280, 800]]) {
      await page.setViewportSize({ width, height });
      const seen = await page.$$eval('.hero .btn', (all) => all.slice(0, 2).map((b) => b.getBoundingClientRect().bottom));
      t.ok(seen.every((bottom) => bottom < height - 60), `both buttons are on the first screen at ${width} px`);
      if (width >= 390) t.eq(await rows(page, '.hero .row > .btn'), 1, `side by side at ${width} px`);
      await page.waitForSelector('.hero-lab .lab-names li');
      t.ok(await page.$$eval('.hero-lab .lab-names li', (all) => all.every((li) => li.getBoundingClientRect().height < 60)), `every made-up name of the lab is on one line at ${width} px`);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    t.eq(await rows(page, '[aria-labelledby="pace-min-l"] button'), 1, 'the five daily times stand in one row on a phone');
    await page.setViewportSize({ width: 1280, height: 800 });
    // V9, V12
    t.ok(await page.$eval('#pace-days-5', (b) => b.parentElement.getBoundingClientRect().width < b.closest('.field').getBoundingClientRect().width - 40), 'V9: a row of choices is as wide as its choices');
    t.eq(await page.$eval('#main ul.md', (el) => { const cs = getComputedStyle(el); return [parseFloat(cs.paddingLeft) > 20, parseFloat(cs.marginBottom) > 10]; }), [true, true], 'V12: a list of its own is spaced like one inside a text');
    // X20
    const ix = index();
    const date = new Intl.DateTimeFormat('hi-IN-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(ix.built));
    t.eq(await lastLine(page), `अभी ${ix.totals.modules} में से ${ix.totals.ready} modules और ${ix.labs.length} में से ${ix.labs.filter((l) => l.ready).length} labs इस site पर हैं; बाक़ी phase-दर-phase जुड़ रहे हैं। पिछला update: ${date}`, 'X20: the last line counts modules and labs');
    await t.shot('home-1280');
  },
};

// X29
/** What is wrong with the rows of choices that start with `ids`: [] when every row is full, its cells are equal and each inner line is drawn once. */
const untidy = (page, ids) => page.evaluate((all) => all.flatMap((id) => {
  const group = document.getElementById(id).parentElement;
  const rows = [];
  for (const b of group.children) { const r = b.getBoundingClientRect(); const row = rows.find((x) => Math.abs(x[0].top - r.top) < 2); const cs = getComputedStyle(b); const cell = { top: r.top, left: r.left, right: r.right, width: r.width, line: [parseFloat(cs.borderRightWidth), parseFloat(cs.borderBottomWidth)] }; if (row) row.push(cell); else rows.push([cell]); }
  const box = group.getBoundingClientRect();
  const bad = [];
  const near = (a, b) => Math.abs(a - b) < 1.5;
  rows.forEach((row, i) => {
    if (!near(row[0].left, box.left + 2) || !near(row[row.length - 1].right, box.right - 2)) bad.push(`${id}: row ${i + 1} is not full`);
    if (rows.length > 1 && (row.length < 2 || !row.every((c) => near(c.width, row[0].width)))) bad.push(`${id}: row ${i + 1} has unequal cells or only one: ${row.map((c) => Math.round(c.width))}`);
    if (!row.every((c, k) => (c.line[0] > 0) === (k < row.length - 1) && (c.line[1] > 0) === (i < rows.length - 1))) bad.push(`${id}: a line is missing or stray in row ${i + 1}`);
  });
  if (box.right > group.parentElement.getBoundingClientRect().right + 1) bad.push(`${id}: wider than its column`);
  return bad;
}), ids);
const choices = {
  name: 'home-choices',
  async run(page, t) {
    const three = (name) => [[30, 'min'], [5, 'days'], [0, 'wk']].map(([v, k]) => `${name}-${k}-${v}`);
    const settle = () => page.evaluate(() => new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done))); }));
    for (const [width, reducedMotion] of [[320, 'reduce'], [360, 'reduce'], [320], [360], [390], [768], [901], [1041]]) {
      await page.emulateMedia({ reducedMotion: reducedMotion || 'no-preference' }); // app.css gives every property a transition there
      await page.setViewportSize({ width, height: 800 });
      await t.go('#home');
      await settle();
      t.eq(await untidy(page, three('pace')), [], `the calculator at ${width} px`);
      await page.getByRole('button', { name: START }).click();
      await settle();
      t.eq(await untidy(page, three('ob')), [], `the dialog at ${width} px`);
      await t.shot(`home-choices-${width}`);
      await page.keyboard.press('Escape');
      await t.go('#prefs');
      await settle();
      t.eq(await untidy(page, [...three('pf'), 'pf-theme-auto']), [], `Settings at ${width} px`);
      await t.go('#journal');
      await settle();
      t.eq(await untidy(page, ['jn-k-note']), [], `the diary at ${width} px`);
    }
    await page.setViewportSize({ width: 320, height: 800 });
    await t.go('#home');
    await settle();
    t.eq(await rows(page, '[aria-labelledby="pace-min-l"] button'), 2, 'five choices take two rows on the smallest phone');
    await page.setViewportSize({ width: 1280, height: 800 });
    await settle();
    t.eq([await rows(page, '[aria-labelledby="pace-min-l"] button'), await untidy(page, three('pace'))], [1, []], 'and one row again when the window gets wider');
  },
};

// V8, V26
const onboarding = {
  name: 'home-onboarding',
  async run(page, t) {
    await page.emulateMedia({ reducedMotion: 'reduce' }); // no gliding: the scroll position is read below
    await t.go('#home');
    await page.click('#pace-min-90'); await page.click('#pace-days-5'); await page.click('#pace-wk-2');
    const start = page.getByRole('button', { name: START });
    await start.focus();
    await page.keyboard.press('Enter');
    const chosen = async () => [await pressed(page, 'ob-min'), await pressed(page, 'ob-days'), await pressed(page, 'ob-wk')].flat();
    t.eq(await chosen(), ['ob-min-90', 'ob-days-5', 'ob-wk-2'], 'before the first save the dialog starts from the calculator');

    const inside = () => page.evaluate(() => !!document.activeElement.closest('.dialog'));
    let kept = true;
    for (let i = 0; i < 22; i++) { await page.keyboard.press('Tab'); kept &&= await inside(); }
    for (let i = 0; i < 22; i++) { await page.keyboard.press('Shift+Tab'); kept &&= await inside(); }
    t.ok(kept, 'V26: Tab and Shift+Tab stay in the dialog');
    // The three parts of the date can be reached too.
    await page.focus('#ob-start');
    await page.keyboard.press('Tab');
    t.eq(await page.evaluate(() => document.activeElement.id), 'ob-start', 'Tab goes through the parts of the date');
    const y = await page.evaluate(() => window.scrollY);
    await page.mouse.move(20, 400);
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(150);
    t.eq(await page.evaluate(() => window.scrollY), y, 'the page behind does not scroll');
    await page.keyboard.press('Escape');
    t.eq([await page.locator('.dialog').count(), await start.evaluate((b) => b === document.activeElement), await page.evaluate(() => document.body.style.overflow)], [0, true, ''], 'Escape closes it, and the focus is on the button again');
    // X24
    await start.click();
    const h2 = await page.locator('.dialog h2').boundingBox();
    await page.mouse.move(h2.x + 40, h2.y + 25);
    await page.mouse.down();
    await page.mouse.move(8, 8);
    await page.mouse.up();
    t.eq(await page.locator('.dialog').count(), 1, 'letting go of the mouse outside does not close it');
    await page.mouse.click(8, 8);
    t.eq(await page.locator('.dialog').count(), 0, 'a click outside does');

    // Settings saved elsewhere while this page is open: they win over the calculator.
    await start.click();
    await page.click('#ob-min-45');
    await page.getByRole('button', { name: 'आज का काम देखिए' }).click();
    await page.waitForFunction(() => location.hash === '#today' && document.activeElement.id === 'main');
    const saved = (await t.store('meta')).settings;
    t.eq(Object.keys(saved).sort(), ['days', 'minutes', 'onboarded', 'start', 'weekend'], 'V8: only its own settings are saved, not the theme or the cards');
    t.eq([saved.minutes.v, saved.days.v, saved.weekend.v, saved.onboarded.v], [45, 5, 2, 1], 'as they were chosen');
    await t.go('#home');
    t.eq([await pressed(page, 'pace-min'), await pressed(page, 'pace-days'), await pressed(page, 'pace-wk')].flat(), ['pace-min-45', 'pace-days-5', 'pace-wk-2'], 'the calculator shows the saved pace, not the old guess');
    await page.click('#pace-min-120'); await page.click('#pace-days-7');
    await page.evaluate(() => import('./js/core.js').then((m) => m.bus.emit('onboard')));
    t.eq(await chosen(), ['ob-min-45', 'ob-days-5', 'ob-wk-2'], 'after that it starts from the saved settings');
  },
};

const onboardingLate = {
  name: 'home-onboarding-late',
  async run(page, t) {
    await t.go('#home');
    await page.click('#pace-min-120');
    await page.evaluate(() => import('./js/store.js').then((m) => m.adopt('meta', { u: 5, settings: { onboarded: { u: 5, v: 1 }, minutes: { u: 5, v: 30 }, days: { u: 5, v: 6 } } })));
    await page.getByRole('button', { name: START }).click();
    t.eq([await pressed(page, 'ob-min'), await pressed(page, 'ob-days')].flat(), ['ob-min-30', 'ob-days-6'], 'settings that arrive from another device while the page is open win over the calculator');
  },
};

const solo = {
  name: 'home-solo',
  async run(page, t) {
    await serve(page, (ix) => { for (const l of ix.labs) l.ready = false; });
    await t.go('#home');
    t.eq([await page.locator('.hero.solo').count(), await page.locator('.hero-lab').count()], [1, 0], 'V20: without a lab there is no empty column for it');
    t.ok(await headline(page) < 2.6, 'and the headline has two lines');
    t.eq((await lastLine(page)).includes('17 में से 0 labs'), true, 'the last line counts what is there');
    await t.shot('home-solo');
  },
};

const complete = {
  name: 'home-complete',
  async run(page, t) {
    await serve(page, (ix) => { ix.totals.ready = ix.totals.modules; for (const l of ix.labs) if (l.id !== 'lab-first-model') l.ready = true; ix.built = '2027-05-04'; });
    await t.go('#home');
    t.eq(await lastLine(page), 'पिछला update: 4 मई 2027', 'when everything is there the last line names only the date');
  },
};

const roadmap = {
  name: 'home-roadmap',
  async run(page, t) {
    await t.go('#roadmap');
    const text = await page.locator('#main .head').innerText();
    t.ok(/हफ़्ते में [\d.]+ (घंटा|घंटे) modules का काम/.test(text), 'X10: the weekly hours are named for what they hold');
    t.ok(!text.includes('नया काम'), 'and not called new work');
    const gap = await page.$eval('.mod .kind', (el) => { const r = document.createRange(); r.selectNodeContents(el.nextSibling); return r.getBoundingClientRect().left - el.getBoundingClientRect().right; });
    t.ok(gap >= 4, `V31: a gap between the kind and the hours (${gap}px)`);
  },
};

module.exports = [home, choices, onboarding, onboardingLate, solo, complete, roadmap];
