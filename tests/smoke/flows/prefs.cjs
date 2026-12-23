// Settings: pace, cards, theme, the sync status, backup and import, erase everything, and the facts at the end (B6.7, B4).
const lines = (page) => page.locator('#main .pace-out b').allTextContents();
const months = (page) => page.locator('#main .pace-out li').evaluateAll((els) => els.map((li) => li.querySelector('small')?.textContent ?? null));
const pressed = (page, group) => page.locator(`[aria-labelledby="${group}-l"] button[aria-pressed="true"]`).allTextContents();
const focused = (page) => page.evaluate(() => document.activeElement.id);
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const theme = (page) => page.evaluate(() => document.documentElement.getAttribute('data-theme'));
const done = async (t, mod, step) => !!(((await t.store('prog-' + mod)) || {}).steps || {})[step]?.d;
const NO_FILE = 'यहाँ file नहीं बन सकी। Backup का text नीचे है; उसे copy कर लीजिए।';
const state = {
  'aisadhana:v1:doc:prog-p1m1': { u: 1000, steps: { s1: { u: 1000, d: 1, t: 1000, day: '2026-12-20' } } },
};
const backup = (docs) => JSON.stringify({ app: 'ai-sadhana', v: 1, at: '2026-12-23T06:00:00.000Z', docs });
const step = (u) => ({ u, steps: { s1: { u, d: 1, t: u, day: '2026-12-20' } } });
/** Paste into the import box, press the button and, when the question comes, say yes. */
async function paste(page, text, { asks = true } = {}) {
  await page.fill('#pf-text-in', text);
  await page.click('#pf-import');
  if (asks) await page.click('#cd-ok');
}

const main = {
  name: 'prefs',
  state,
  async run(page, t) {
    await t.go('#prefs');
    await t.shot('prefs-1280-light');

    // Pace.
    t.eq(await page.locator('[aria-labelledby="pf-days-l"] button').allTextContents(), ['5 दिन', '6 दिन', '7 दिन'], 'the day control offers 5, 6 and 7');
    t.eq(await pressed(page, 'pf-min'), ['1 घंटा'], 'the saved pace is marked');
    const slow = await lines(page);
    t.eq(slow.length, 5, 'five milestones');
    await page.click('#pf-min-120');
    t.eq((await t.store('meta')).settings.minutes.v, 120, 'two hours a day are stored');
    t.eq(Object.keys((await t.store('meta')).settings), ['minutes'], 'and nothing that was not changed');
    t.ok((await lines(page)).every((x, i) => x !== slow[i]), 'every line of the pace changes');
    t.eq(await focused(page), 'pf-min-120', 'the focus stays on the control');
    const before = (await t.store('meta')).settings.minutes.u;
    await page.click('#pf-min-120');
    t.eq((await t.store('meta')).settings.minutes.u, before, 'choosing the same value again is not a change');

    await page.click('#pf-min-30');
    await page.click('#pf-days-5');
    t.ok((await page.locator('#main .pace').textContent()).includes('हफ़्ते में लगभग 1 घंटा।'), 'the hours of a week, also when it is one');
    await page.click('#pf-min-120');
    await page.click('#pf-days-7');

    const sooner = await months(page);
    t.eq(sooner.length, 5, 'five months');

    // Start date: only a whole date is stored; an emptied box shows the stored one again.
    await page.fill('#pf-start', '2027-06-01');
    t.eq((await t.store('meta')).settings.start.v, '2027-06-01', 'the start date is stored');
    const later = await months(page);
    t.ok(later.length === 5 && later.every((x) => / 20\d\d$/.test(x)), `every duration has its month and year: ${later}`);
    t.ok(later.every((x, i) => x !== sooner[i]), 'and a later start moves all of them');
    await page.fill('#pf-start', '');
    await page.locator('#pf-start').blur();
    t.eq([await page.inputValue('#pf-start'), (await t.store('meta')).settings.start.v], ['2027-06-01', '2027-06-01'], 'an empty date is not stored');
    await page.fill('#pf-start', '0002-06-01');
    t.eq((await t.store('meta')).settings.start.v, '2027-06-01', 'nor is a year that is still being typed');
    await page.locator('#pf-start').blur();

    // New cards.
    t.eq(await page.inputValue('#pf-cards'), '6', 'six new cards a day at first');
    t.eq(await page.locator('#pf-cards option').count(), 21, 'from 0 to 20');
    t.eq((await page.locator('#pf-cards option').allTextContents()).slice(0, 3), ['नए cards नहीं', '1 card', '2 cards'], 'one card is no plural');
    await page.selectOption('#pf-cards', '0');
    t.eq((await t.store('meta')).settings.newCards.v, 0, 'no new cards is a number too');

    // Theme.
    await page.click('#pf-theme-dark');
    t.eq(await theme(page), 'dark', 'the dark theme is on');
    await t.shot('prefs-1280-dark');
    await page.click('#pf-theme-auto');
    t.eq(await theme(page), null, 'auto leaves it to the device');
    await page.click('#pf-theme-dark');

    // A setting changed in another tab shows here, and a half-typed import text and the focus stay.
    await page.locator('#pf-text-in').pressSequentially('{"app"');
    await page.evaluate(() => import('./js/course.js').then((c) => c.setSettings({ days: 5, theme: 'light' })));
    t.eq([await pressed(page, 'pf-days'), await pressed(page, 'pf-theme'), await theme(page)], [['5 दिन'], ['उजला'], 'light'], 'a change from elsewhere is drawn and applied');
    t.eq([await page.inputValue('#pf-text-in'), await focused(page)], ['{"app"', 'pf-text-in'], 'without touching what is being typed');

    // Backup as text: the test page has no `downloads` capability.
    t.eq(await page.locator('#pf-text-out').count(), 0, 'no backup text before it is asked for');
    await page.click('#pf-export');
    const out = page.locator('#pf-text-out');
    await out.waitFor();
    t.ok(await out.evaluate((x) => x.readOnly), 'the text area is read-only');
    t.eq(await page.locator('#pf-export-said').textContent(), NO_FILE, 'and the page says why there is a text and no file');
    t.eq(await focused(page), 'pf-export', 'the focus stays on the button');
    const text = await out.inputValue();
    t.ok(text.includes('"app":"ai-sadhana"'), 'it holds the backup');
    t.eq(JSON.parse(text).docs['prog-p1m1'].steps.s1.d, 1, 'with the ticked step');
    t.eq(await page.getByRole('button', { name: 'Copy', exact: true }).count(), 1, 'and has a Copy button');
    await page.evaluate(() => { navigator.clipboard.writeText = async (x) => { window.__copied = x; }; });
    await page.click('#pf-copy');
    t.eq([await page.evaluate(() => window.__copied), await focused(page)], [text, 'pf-copy'], 'which copies all of it');
    await t.shot('prefs-backup-text');

    // Import.
    const said = page.locator('#pf-import-said');
    await page.fill('#pf-text-in', '');
    await page.click('#pf-import');
    t.eq([await page.getByRole('dialog').count(), await focused(page)], [0, 'pf-text-in'], 'an empty box leads back to the box');
    await paste(page, '{"x":1}', { asks: false });
    t.eq(await said.textContent(), 'यह AI साधना का backup नहीं लगता।', 'another file is refused');
    await paste(page, '"app"', { asks: false });
    t.eq(await said.textContent(), 'यह AI साधना का backup नहीं लगता।', 'so is a bare word');
    await paste(page, text.slice(0, -20), { asks: false });
    t.ok((await said.textContent()).startsWith('यह text पूरा नहीं है'), 'a text that was cut off is named as such');
    t.eq(await page.inputValue('#pf-text-in'), text.slice(0, -20), 'and stays in the box');
    await page.fill('#pf-text-in', text);
    await page.click('#pf-import');
    await page.click('#cd-no');
    t.eq([await said.textContent(), await page.inputValue('#pf-text-in')], ['', text], 'a no leaves everything as it is');
    await paste(page, text);
    t.eq(await said.textContent(), 'इस backup में कुछ नया नहीं था।', 'the same data brings nothing new');

    // Erase everything.
    await page.click('#pf-reset');
    t.ok(await page.locator('#cd-ok').isDisabled(), 'the confirm button waits for the word');
    await page.fill('#cd-word', 'मिटा');
    t.ok(await page.locator('#cd-ok').isDisabled(), 'half the word is not enough');
    await page.click('#cd-no');
    t.ok(await done(t, 'p1m1', 's1'), 'a no erases nothing');
    await page.evaluate(() => import('./js/core.js').then((m) => { m.session.tutor = { turns: [1] }; }));
    await page.click('#pf-reset');
    await page.fill('#cd-word', 'मिटाओ');
    await page.click('#cd-ok');
    t.eq(await done(t, 'p1m1', 's1'), false, 'the step is no longer ticked');
    const meta = await t.store('meta');
    t.ok(meta.reset.at > 0, 'the time of the reset is stored');
    t.ok(!(meta.settings || {}).minutes, 'the pace is gone');
    t.eq([await pressed(page, 'pf-min'), await pressed(page, 'pf-theme'), await theme(page), await page.inputValue('#pf-cards')], [['1 घंटा'], ['अपने आप'], null, '6'], 'the page shows the settings of a new learner');
    t.eq(await page.evaluate(() => import('./js/core.js').then((m) => Object.keys(m.session))), [], 'the open quiz and the tutor talk are gone too');

    // The backup brings it all back, now from a file.
    await page.setInputFiles('#pf-file', { name: 'ai-sadhana-backup-2026-12-23.json', mimeType: 'application/json', buffer: Buffer.from('\uFEFF' + text) });
    t.ok(/यह backup \d{1,2} \S+ \d{4} का है।/.test(await page.getByRole('dialog').textContent()), 'the question says from which day the backup is');
    await page.click('#cd-ok');
    await said.locator('p').waitFor();
    t.eq(Object.keys(JSON.parse(text).docs).sort(), ['meta', 'prog-p1m1'], 'the backup holds two documents');
    t.eq(await said.textContent(), 'Backup वापस आ गया। आपके data के 2 हिस्से पढ़े गए।', 'the message counts them in words a learner knows');
    await paste(page, backup({ 'prog-p1m2': step(Date.now()) }));
    t.eq(await said.textContent(), 'Backup वापस आ गया। आपके data का 1 हिस्सा पढ़ा गया।', 'also when it is one');
    t.ok(await done(t, 'p1m1', 's1'), 'the step is ticked again');
    t.eq([await pressed(page, 'pf-min'), await theme(page)], [['2 घंटे'], 'light'], 'and the settings are back');

    // The last block.
    t.eq(await page.locator('claude-share').count(), 1, 'one Share control');
    t.ok((await page.locator('#main').textContent()).includes('ग़लती दिखे तो Claude की chat में module का नाम और ग़लती लिखकर बताइए।'), 'where to report a mistake');
    t.eq(await page.locator('#main a[href^="mailto:"]').count(), 0, 'no mail link');
    t.ok(!(await page.locator('#main').textContent()).match(/undefined|NaN|Invalid/), 'no broken value on the page');
  },
};

const small = {
  name: 'prefs-320',
  state,
  viewport: { width: 320, height: 700 },
  async run(page, t) {
    await t.go('#prefs');
    await page.click('#pf-export');
    await page.locator('#pf-text-out').waitFor();
    t.ok(await noSideScroll(page), 'no sideways scroll at 320 px');
    await t.shot('prefs-320');
    await page.setViewportSize({ width: 390, height: 844 });
    await t.shot('prefs-390-light');
    await page.click('#pf-theme-dark');
    await t.shot('prefs-390-dark');
    await page.click('#pf-reset');
    await page.evaluate(() => window.scrollTo(0, 0));
    await t.shot('prefs-390-reset');
  },
};

const files = {
  name: 'prefs-files',
  state,
  // `use` answers a little later than the page is drawn, as a real host does.
  claude: `
    window.__saves = [];
    window.claude = { use: (n) => new Promise((ok) => setTimeout(ok, 400, n !== 'downloads' ? null : {
      save: (file) => { window.__saves.push(file); return window.__answer(); },
    })) };`,
  async run(page, t) {
    const answer = (code) => page.evaluate((c) => { window.__answer = () => new Promise((ok, no) => setTimeout(() => (c === 'saved' ? ok({ status: 'saved' }) : no(c && { code: c, message: 'x' })), 300)); }, code);
    const settled = () => page.waitForFunction(() => { const b = document.querySelector('#pf-export'); return !b || b.hidden || !b.disabled; });
    const said = page.locator('#pf-export-said');
    const out = page.locator('#pf-text-out');
    const press = async () => { await page.click('#pf-export'); t.ok(await page.locator('#pf-export').isDisabled(), 'the button waits for the answer'); await settled(); };

    // Pressed before the host has answered: it is still a file.
    await t.go('#prefs');
    await answer('saved');
    await press();
    const saves = await page.evaluate(() => window.__saves);
    t.eq(saves.length, 1, 'one file is offered');
    t.ok(/^ai-sadhana-backup-\d{4}-\d{2}-\d{2}\.json$/.test(saves[0].filename), 'with the date in its name');
    t.eq([JSON.parse(saves[0].data).app, JSON.parse(saves[0].data).docs['prog-p1m1'].steps.s1.d], ['ai-sadhana', 1], 'and the backup in it');
    t.eq(await said.textContent(), 'Backup की file save के लिए दे दी गई है। देख लीजिए कि वह आपके Downloads में है।', 'the page says that the file was handed over');
    t.eq([await out.count(), await focused(page)], [0, 'pf-export'], 'no text area, and the focus is back on the button');

    await answer('declined');
    await press();
    t.eq([await out.count(), await said.textContent()], [0, ''], 'a no from the learner needs no words');

    await answer('rate_limited');
    await press();
    t.eq([await out.count(), await said.textContent()], [0, 'थोड़ी देर बाद फिर कोशिश कीजिए।'], 'too many questions: later');

    await answer('unavailable');
    await press();
    t.ok((await out.inputValue()).includes('"app":"ai-sadhana"'), 'any other refusal: the text');
    t.eq(await said.textContent(), NO_FILE, 'and a line that says why');
    await answer(undefined);
    await press();
    t.eq([await out.count(), await said.textContent()], [1, NO_FILE], 'also one without a code');
    await answer('declined');
    await press();
    t.eq(await out.count(), 0, 'the next try takes the old text away');

    await answer('host_unavailable');
    await page.click('#pf-export');
    await out.waitFor();
    t.ok((await said.textContent()).startsWith('इस app में file save नहीं हो सकती'), 'an app that cannot save files');
    t.eq(await page.getByRole('button', { name: 'Copy', exact: true }).count(), 1, 'offers the text with a Copy button');
    t.ok(!(await page.locator('#pf-export').isVisible()), 'and no file again');
    t.ok(await page.evaluate(() => document.activeElement !== document.body), 'the focus is not lost');
    await t.shot('prefs-no-files');

    // The rest of the visit: still no file, but the backup can be had.
    const asked = await page.evaluate(() => window.__saves.length);
    await t.go('#roadmap');
    await t.go('#prefs');
    t.ok(!(await page.locator('#pf-export').isVisible()), 'nor after coming back');
    await page.click('#pf-show');
    t.ok((await out.inputValue()).includes('"app":"ai-sadhana"'), 'the text is one click away');
    t.eq(await page.evaluate(() => window.__saves.length), asked, 'and the app is not asked again');
  },
};

// The question of the host is still open when the learner leaves Settings.
const running = {
  name: 'prefs-files-late',
  state,
  claude: `
    window.__saves = 0;
    window.claude = { use: async (n) => (n !== 'downloads' ? null : { save: () => { window.__saves++; return new Promise((ok, no) => { window.__end = (code) => (code ? no({ code }) : ok({ status: 'saved' })); }); } }) };`,
  async run(page, t) {
    const said = page.locator('#pf-export-said');
    const button = page.locator('#pf-export');
    const end = (code) => page.evaluate((c) => window.__end(c), code);
    await t.go('#prefs');
    await button.click();
    await t.go('#roadmap');
    await t.go('#prefs');
    t.ok(await button.isDisabled(), 'back in Settings, the button still waits');
    await page.locator('#pf-text-in').focus();
    await end();
    await page.waitForFunction(() => !document.querySelector('#pf-export').disabled);
    t.ok((await said.textContent()).startsWith('Backup की file save के लिए दे दी गई है।'), 'the page that is open now says how it ended');
    t.eq(await focused(page), 'pf-text-in', 'and leaves the focus where it is');

    // It ends while another page is open: Settings says so when it is opened again, once.
    await button.click();
    await t.go('#roadmap');
    await end('rate_limited');
    await t.go('#prefs');
    t.eq([await button.isDisabled(), await said.textContent()], [false, 'थोड़ी देर बाद फिर कोशिश कीजिए।'], 'an answer that came meanwhile is not lost');
    await t.go('#roadmap');
    await t.go('#prefs');
    t.eq(await said.textContent(), '', 'nor repeated');

    await button.click();
    await t.go('#roadmap');
    await t.go('#prefs');
    await end('host_unavailable');
    await page.locator('#pf-text-out').waitFor();
    t.ok((await said.textContent()).startsWith('इस app में file save नहीं हो सकती।'), 'a late "no files here" is shown');
    t.eq([await button.isVisible(), await page.locator('#pf-show').isVisible()], [false, true], 'and the text is offered in its place');
    t.eq(await page.evaluate(() => window.__saves), 3, 'the host was asked once for every press');
  },
};

// sync.js with its state in the hands of the test.
const STUB = `
  import { bus } from './core.js';
  let now = { s: 'local', p: null };
  window.__retries = 0;
  window.__sync = (s, p = null) => { now = { s, p }; bus.emit('sync'); };
  export const initSync = () => {};
  export const status = () => now.s;
  export const problem = () => now.p;
  window.__starts = true;
  export const retry = () => { window.__retries++; return window.__starts; };`;
const sync = {
  name: 'prefs-sync',
  state,
  async run(page, t) {
    await page.route('**/js/sync.js', (route) => route.fulfill({ contentType: 'text/javascript; charset=utf-8', body: STUB }));
    await t.go('#prefs');
    const box = page.locator('#pf-sync');
    const words = page.locator('#pf-sync-now');
    const line = page.locator('#pf-sync-problem');
    const retry = page.locator('#pf-retry');
    const set = (s, p) => page.evaluate(([a, b]) => window.__sync(a, b), [s, p || null]);
    const seen = async () => [await box.getAttribute('data-s'), await words.textContent(), await line.textContent(), await retry.isVisible()];
    t.eq(await seen(), ['local', 'सिर्फ़ इस browser में सहेजा जा रहा है', '', false], 'local');

    // Half a text in the import box, with the focus in it, through every state.
    await page.locator('#pf-text-in').pressSequentially('{"app":');
    await set('saving');
    t.eq(await seen(), ['saving', 'सहेजा जा रहा है', '', false], 'saving');
    await set('synced');
    t.eq(await seen(), ['synced', 'सहेजा गया', '', false], 'synced');
    await t.shot('prefs-synced');
    const big = (name) => `${name} इतना बड़ा हो गया है कि account में नहीं सहेजा जा सकता। वह इस browser में है; backup ले लीजिए।`;
    const title = await page.evaluate(() => import('./js/course.js').then((c) => c.mod('p1m1').title));
    for (const [p, text] of [
      [{ kind: 'unreachable', retry: true }, 'Account से अभी जुड़ नहीं पा रहे। आपका काम इस browser में सुरक्षित है; जुड़ते ही account में चला जाएगा।'],
      [{ kind: 'full', retry: true }, 'Account का database भर गया है। नया काम सिर्फ़ इस browser में है; backup ले लीजिए।'],
      [{ kind: 'stopped', retry: true }, 'Sync रुक गया है। आपका काम इस browser में सहेजा जा रहा है; backup ले लीजिए और page दोबारा खोलकर देखिए।'],
      [{ kind: 'stopped', doc: 'prog-p1m1', retry: false }, 'Sync रुक गया है। आपका काम इस browser में सहेजा जा रहा है; backup ले लीजिए और page दोबारा खोलकर देखिए।'],
      [{ kind: 'too-big', doc: 'journal-2026-12', retry: true }, big('डायरी का दिसंबर 2026 वाला हिस्सा')],
      [{ kind: 'too-big', doc: 'journal-2026-12' }, big('डायरी का दिसंबर 2026 वाला हिस्सा')],
      [{ kind: 'too-big', doc: 'own-cards-2026-11' }, big('आपके बनाए cards का नवंबर 2026 वाला हिस्सा')],
      [{ kind: 'too-big', doc: 'prog-p1m1' }, big(`Module "${title}" का data`)],
      [{ kind: 'too-big', doc: 'srs-p1m1' }, big(`Module "${title}" का data`)],
      [{ kind: 'too-big', doc: 'act-2026' }, big('रोज़ के काम का 2026 वाला हिसाब')],
    ]) {
      await set('error', p);
      t.eq(await seen(), ['error', 'Sync रुका है', text, !!p.retry], `error, ${p.kind} ${p.doc || ''} ${p.retry ? 'with something to try again' : ''}`);
    }
    t.eq([await page.inputValue('#pf-text-in'), await focused(page)], ['{"app":', 'pf-text-in'], 'the half-typed text and the focus have stayed');
    await t.shot('prefs-sync-error');

    // Retry, by keyboard: the button goes away under the focus when it has worked.
    await set('error', { kind: 'unreachable', retry: true });
    await retry.focus();
    await page.keyboard.press('Enter');
    t.eq(await page.evaluate(() => window.__retries), 1, 'the button calls retry()');
    const toasts = page.locator('#toasts');
    t.ok((await toasts.textContent()).includes('दोबारा कोशिश हो रही है।'), 'and says that a try has started');
    await page.waitForFunction(() => !document.querySelector('#toasts').childElementCount);
    await page.evaluate(() => { window.__starts = false; });
    await page.keyboard.press('Enter');
    t.eq(await toasts.textContent(), 'अभी यहाँ से नई कोशिश नहीं हो सकती। थोड़ी देर बाद page दोबारा खोलकर देखिए।', 'but not when none has');
    await set('error', { kind: 'unreachable', retry: true });
    t.eq(await focused(page), 'pf-retry', 'the focus stays on the button while it is there');
    await set('saving');
    t.eq(await focused(page), 'pf-sync-now', 'and goes to the status when it is not');

    // Nothing is drawn after the view was left.
    await t.go('#roadmap');
    await set('synced');
    await t.go('#prefs');
    t.eq((await seen())[0], 'synced', 'coming back shows the state of now');
  },
};

async function erase(page) {
  await page.click('#pf-reset');
  await page.fill('#cd-word', 'मिटाओ');
  await page.click('#cd-ok');
}
/** Is all of it in the window, below the top bar and above the bottom bar of a phone? */
const inView = (page, sel) => page.waitForFunction((x) => {
  const edge = (y, side) => { const e = document.querySelector(y); const r = e && e.getBoundingClientRect(); return r && r.height ? r[side] : null; };
  const r = document.querySelector(x).getBoundingClientRect();
  return r.height > 0 && r.top >= (edge('.topbar', 'bottom') ?? 0) && r.bottom <= (edge('.tabs-bottom', 'top') ?? window.innerHeight);
}, sel, { timeout: 2000 }).then(() => true, () => false);

const blocked = {
  name: 'prefs-blocked',
  state,
  init: `Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };`,
  async run(page, t) {
    await page.route('**/js/sync.js', (route) => route.fulfill({ contentType: 'text/javascript; charset=utf-8', body: STUB }));
    await t.go('#prefs');
    t.eq(await page.locator('#pf-sync-now').textContent(), 'अभी कहीं भी सहेजा नहीं जा रहा', 'a browser that keeps nothing is named as such');
    await page.click('#pf-min-90');
    t.eq(await pressed(page, 'pf-min'), ['1.5 घंटे'], 'the page works all the same');
    await page.evaluate(() => window.__sync('error', { kind: 'unreachable' }));
    t.ok(!(await page.locator('#main').textContent()).includes('सुरक्षित है'), 'and no line says that the work is safe in it');
    const lede = page.locator('#main .lede');
    t.ok(/तुरंत लागू हो जाता है, पर अभी सहेजा नहीं जा रहा/.test(await lede.textContent()), 'nor does the first line');

    // Import and erase work in the open page only, and say so where the learner is looking.
    const said = page.locator('#pf-import-said');
    const text = backup({ 'prog-p1m2': step(Date.now()) });
    await paste(page, text);
    t.ok((await said.textContent()).includes('सहेज नहीं पाया'), 'an import that was not stored is not reported as done');
    t.ok(await inView(page, '#pf-import-said'), 'in view');
    t.eq(await page.inputValue('#pf-text-in'), text, 'and its text stays in the box');
    await t.shot('prefs-blocked-import');
    await paste(page, text);
    t.ok((await said.textContent()).includes('सहेज नहीं पाया'), 'also when the open page has it already');
    await erase(page);
    t.ok((await page.locator('#pf-reset-said').textContent()).includes('सहेज नहीं पाया'), 'an erase that was not stored neither');
    t.ok(await inView(page, '#pf-reset-said'), 'in view');
    t.eq(await said.textContent(), '', 'and the answer of the import before it is gone');
    t.ok(!(await page.locator('#toasts').textContent()).includes('सब मिटा दिया गया'), 'and no toast says otherwise');
    t.ok(await done(t, 'p1m1', 's1'), 'the old progress is indeed still stored');
    await t.shot('prefs-blocked-erase');

    // With the account behind it nothing is lost.
    await page.evaluate(() => window.__sync('synced'));
    t.eq(await page.locator('#pf-sync-now').textContent(), 'सहेजा गया', 'unless the account has it');
    t.ok((await lede.textContent()).endsWith('हर बदलाव तुरंत लागू हो जाता है।'), 'the first line is true again, and promises nothing about storing');
    await paste(page, text);
    t.ok((await said.textContent()).startsWith('Backup वापस आ गया।'), 'an import is safe there');
    await erase(page);
    t.eq([await page.locator('#pf-reset-said').textContent(), (await page.locator('#toasts').textContent()).includes('सब मिटा दिया गया')], ['', true], 'and so is an erase');
  },
};

// The browser's space runs out for real while the page is open.
const full = {
  name: 'prefs-full',
  state: { 'aisadhana:v1:doc:prog-p1m1': { ...state['aisadhana:v1:doc:prog-p1m1'], explain: { q1: { u: 1000, text: 'x'.repeat(2000) } } } },
  async run(page, t) {
    await t.go('#prefs');
    await page.evaluate(() => { let n = 1 << 20; for (let i = 0; n >= 1;) { try { localStorage.setItem('fill' + i, 'x'.repeat(n)); i++; } catch { n = Math.floor(n / 2); } } });
    const cards = Object.fromEntries(Array.from({ length: 50 }, (_, i) => ['k' + i, { u: 5000, front: 'x'.repeat(200) }]));
    await paste(page, backup({ 'own-cards-2026-12': { u: 5000, cards } }));
    t.ok((await page.locator('#pf-import-said').textContent()).includes('सहेज नहीं पाया'), 'a backup that found no room is not reported as restored');
    t.eq(await t.store('own-cards-2026-12'), null, 'it is indeed not stored');
    t.eq(await page.locator('#pf-sync').getAttribute('data-s'), 'error', 'the sync block says the same');
    // Erasing makes room, so this time it is stored, and the page says so everywhere.
    await erase(page);
    t.ok((await page.locator('#toasts').textContent()).includes('सब मिटा दिया गया'), 'the erase is stored');
    t.eq([await done(t, 'p1m1', 's1'), await page.locator('#pf-reset-said').textContent()], [false, ''], 'and only that is said');
    t.eq(await page.locator('#pf-sync').getAttribute('data-s'), 'local', 'the browser keeps the data again');
  },
};

// A backup edited by hand: a setting that cannot be chosen must not lock the learner out of the page that repairs it.
const damaged = {
  name: 'prefs-damaged',
  async run(page, t) {
    const bad = { minutes: 'abc', days: null, weekend: -4, newCards: 'x', theme: 'neon', start: 'garbage' };
    const u = Date.now();
    await t.go('#prefs');
    await paste(page, backup({ meta: { u, settings: Object.fromEntries(Object.entries(bad).map(([key, v]) => [key, { u, v }])) } }));
    t.eq((await t.store('meta')).settings.start.v, 'garbage', 'the damaged backup is in');
    for (const route of ['#today', '#prefs']) {
      await page.goto('about:blank');
      await t.go(route);
      t.ok(!(await page.locator('#main').textContent()).includes('यह page खुल नहीं पाया'), `${route} opens after a reload`);
    }
    t.eq([await pressed(page, 'pf-min'), await pressed(page, 'pf-days'), await pressed(page, 'pf-wk'), await pressed(page, 'pf-theme'), await page.inputValue('#pf-cards')], [['1 घंटा'], ['7 दिन'], ['नहीं'], ['अपने आप'], '6'], 'the usual values stand in for the bad ones');
    await page.click('#pf-min-90');
    t.eq((await t.store('meta')).settings.minutes.v, 90, 'and a new choice replaces the bad one');
  },
};

// A phone: the answer to a chosen file must not stay hidden below the button or behind the bottom bar.
const phone = {
  name: 'prefs-phone',
  state,
  viewport: { width: 390, height: 664 },
  async run(page, t) {
    await t.go('#prefs');
    const said = page.locator('#pf-import-said');
    const choose = async (text) => {
      await page.locator('#pf-pick').evaluate((x) => window.scrollTo({ top: x.getBoundingClientRect().top + window.scrollY - window.innerHeight / 2, behavior: 'instant' }));
      await page.setInputFiles('#pf-file', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(text) });
    };
    await choose('{"x":1}');
    await said.locator('p').waitFor();
    t.ok(await inView(page, '#pf-import-said'), 'the answer to a wrong file is in view');
    await choose(backup({ 'prog-p1m2': step(5000) }));
    await page.click('#cd-ok');
    await said.locator('p.info').waitFor();
    t.ok((await said.textContent()).startsWith('Backup वापस आ गया।'), 'a good file is restored');
    t.ok(await inView(page, '#pf-import-said'), 'and that is in view too');
    await page.setViewportSize({ width: 320, height: 568 });
    await choose('{');
    await said.locator('p.bad').waitFor();
    t.ok(await inView(page, '#pf-import-said'), 'also on the smallest phone, with the longest answer');
  },
};

module.exports = [main, small, files, running, sync, blocked, full, damaged, phone];
