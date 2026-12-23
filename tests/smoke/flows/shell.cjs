// The frame around every page: boot, fonts, title and focus after a route change, theme, a new day, the error page.
const LIGHT_OR_DARK = (page) => page.evaluate(() => (getComputedStyle(document.documentElement).colorScheme.includes('dark') ? 'dark' : 'light'));
const h1 = (page) => page.$eval('#main h1', (el) => el.textContent.trim());
const focusId = (page) => page.evaluate(() => document.activeElement.id);
const noFonts = /fonts\.googleapis\.com/;

/** A stand-in for the search page, for what a view does at its first drawing. */
const searchPage = (page, body) => page.route('**/js/views/search.js', (route) => route.fulfill({ contentType: 'text/javascript; charset=utf-8', body: `import { h, clear } from '../core.js';\nexport function search(el) { ${body} }` }));

/** Contrast of two CSS colours, whatever way they are written. */
const contrast = (page, a, b) => page.evaluate((pair) => {
  const g = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const lum = (css) => {
    g.fillStyle = css;
    g.fillRect(0, 0, 1, 1);
    const [r, gr, bl] = [...g.getImageData(0, 0, 1, 1).data].map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * gr + 0.0722 * bl;
  };
  const [x, y] = pair.map(lum).sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}, [a, b]);

/** The sides of the focus ring of `sel` that are really painted: the colour in the middle of each side, read off a picture. */
async function ringSides(page, sel) {
  const box = await page.$eval(sel, (el) => { el.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const clip = { x: Math.floor(box.x) - 8, y: Math.floor(box.y) - 8, width: Math.ceil(box.w) + 17, height: Math.ceil(box.h) + 17 };
  const png = (await page.screenshot({ clip })).toString('base64');
  return page.evaluate(async ([data, r]) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + data;
    await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const at = (x, y) => [...g.getImageData(Math.round(x), Math.round(y), 1, 1).data].slice(0, 3);
    const probe = document.createElement('canvas').getContext('2d');
    probe.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--genda').trim();
    probe.fillRect(0, 0, 1, 1);
    const want = [...probe.getImageData(0, 0, 1, 1).data].slice(0, 3);
    const same = (p) => p.every((v, i) => Math.abs(v - want[i]) < 40);
    const out = 3; // the ring is 3 px wide and starts 2 px outside the button
    const [l, t, w, hh] = [r.x, r.y, r.w, r.h];
    return Object.entries({ left: at(l - out - 1, t + hh / 2), right: at(l + w + out, t + hh / 2), top: at(l + w / 2, t - out - 1), bottom: at(l + w / 2, t + hh + out) }).filter(([, p]) => same(p)).map(([k]) => k);
  }, [png, { x: box.x - clip.x, y: box.y - clip.y, w: box.w, h: box.h }]);
}

const shell = {
  name: 'shell',
  async run(page, t) {
    // V11
    await page.setViewportSize({ width: 320, height: 640 });
    await t.go('#home');
    t.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 320, 'the start page has no sideways scroll at 320 px');
    t.ok(await page.evaluate(() => document.body.scrollWidth) <= 320, 'nor is anything cut off there');
    await page.setViewportSize({ width: 1280, height: 800 });

    // V7
    for (const route of ['#roadmap', '#today', '#home', '#method']) {
      await t.go(route);
      t.eq(await page.title(), `${await h1(page)} | AI साधना`, `${route}: the window is named after the page`);
      t.eq(await focusId(page), 'main', `${route}: the focus is on the new page`);
    }
    t.eq(await page.$eval('#main', (el) => getComputedStyle(el).outlineStyle), 'none', 'without a ring around the whole page');
    await t.go('#m-p1m1-steps');
    await page.focus('.mtabs a:nth-child(3)');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('.mtabs a:nth-child(3)').getAttribute('aria-current') === 'true');
    t.eq(await page.evaluate(() => document.activeElement === document.querySelector('.mtabs a:nth-child(3)')), true, 'a tab inside the module is not a new page: the focus stays on the tab');

    // A new page that is asked for once more before its file has come is still a new page.
    let send;
    const waits = new Promise((done) => { send = done; });
    await page.route('**/data/modules/p1m2.json', async (route) => { await waits; await route.continue(); });
    await page.evaluate(() => { location.hash = '#m-p1m2'; });
    await page.waitForTimeout(50);
    await page.evaluate(() => { location.hash = '#m-p1m2-concepts'; });
    await page.waitForTimeout(50);
    send();
    await page.waitForSelector('#c-c1');
    t.eq([await focusId(page), await page.evaluate(() => window.scrollY)], ['main', 0], 'it opens at its top, with the focus on it');

    // V4: two renders of the same module on their way at once leave one listener, and none after the module is left.
    await t.go('#method');
    await page.evaluate(() => import('./js/core.js').then(({ bus }) => {
      const on = bus.on;
      window.__live = 0;
      window.__fired = 0;
      bus.on = (type, fn) => {
        if (type !== 'data') return on.call(bus, type, fn);
        window.__live++;
        const off = on.call(bus, type, (id) => { window.__fired++; fn(id); });
        return () => { window.__live--; off(); };
      };
    }));
    await page.evaluate(() => { location.hash = '#m-p1m1'; location.hash = '#m-p1m1-steps'; });
    await page.waitForSelector('#cb-p1m1-s1');
    await page.waitForTimeout(100);
    t.eq(await page.evaluate(() => window.__live), 1, 'one listener belongs to the open module');
    await t.go('#method');
    await page.evaluate(() => import('./js/course.js').then((m) => m.setStep('p1m1', 's1', true)));
    t.eq(await page.evaluate(() => [window.__live, window.__fired]), [0, 0], 'a tick after leaving reaches no listener of the module');

    // X21: a page whose file arrives after the learner has moved on.
    let arrive;
    const held = new Promise((done) => { arrive = done; });
    await page.route('**/data/modules/p1m3.json', async (route) => { await held; await route.continue(); });
    await page.evaluate(() => { location.hash = '#m-p1m3'; });
    await t.go('#roadmap');
    await page.evaluate(() => window.scrollTo({ top: 900, behavior: 'instant' }));
    await page.$eval('.mods a', (a) => a.focus({ preventScroll: true }));
    const before = await page.evaluate(() => [window.scrollY, document.title, document.activeElement.getAttribute('href')]);
    const came = page.waitForResponse('**/data/modules/p1m3.json');
    arrive();
    await came;
    await page.waitForTimeout(200);
    t.eq(await page.evaluate(() => [window.scrollY, document.title, document.activeElement.getAttribute('href')]), before, 'a late page touches neither scroll, title nor focus of the open one');
  },
};

const slowFonts = {
  name: 'shell-fonts',
  allow: [noFonts],
  async run(page, t) {
    const boots = async (label) => {
      await page.goto('/', { waitUntil: 'commit' });
      t.ok(await page.waitForSelector('#boot', { state: 'detached', timeout: 2000 }).then(() => true, () => false), label);
      t.ok((await h1(page)).length > 0, 'and the page is drawn');
    };
    await page.route('**/fonts.googleapis.com/**', (route) => route.abort());
    await boots('with the fonts host blocked the site is there within 2 seconds');
    await page.unroute('**/fonts.googleapis.com/**');
    await page.route('**/fonts.googleapis.com/**', (route) => { setTimeout(() => route.abort().catch(() => {}), 6000); });
    await boots('and with a fonts host that does not answer');
    const asked = await page.$$eval('link[href*="fonts.googleapis.com/css"]', (links) => links.map((l) => decodeURIComponent(l.getAttribute('href'))));
    t.eq(asked.length, 1, 'the fonts are asked for once');
    t.eq(asked[0].match(/family=[^:&]+/g), ['family=Anek+Devanagari', 'family=JetBrains+Mono'], 'only the two families that the site uses');
    t.ok(asked[0].endsWith('&display=swap'), 'and text does not wait for them');
  },
};

const missingFile = {
  name: 'shell-file',
  allow: [/js\/views\/quiz\.js/],
  async run(page, t) {
    await page.route('**/js/views/quiz.js', (route) => route.fulfill({ status: 404, body: 'not found' }));
    await page.goto('/');
    await page.waitForFunction(() => !document.getElementById('boot-msg').textContent.includes('खुल रहा है'), null, { timeout: 3000 }).catch(() => {});
    t.eq(await page.textContent('#boot-msg'), 'Site की एक file load नहीं हुई। Page दोबारा खोलकर देखिए।', 'a script file that is missing is said');
    t.eq(await page.$$eval('script', (all) => all.filter((s) => !s.src).length), 0, 'and no script stands in the page itself');
  },
};

const errorPage = {
  name: 'shell-error',
  allow: [/not today/],
  async run(page, t) {
    await searchPage(page, `if (!window.__ok) throw new Error('not today'); clear(el).append(h('h1', { text: 'खोजिए' }));`);
    await t.go('#search');
    t.eq(await h1(page), 'यह page खुल नहीं पाया।', 'V36: the error page');
    const text = await page.locator('#main').innerText();
    t.ok(text.includes('not today') && !text.includes('file load नहीं हुई'), 'names the error, not a cause it does not know');
    t.ok(text.startsWith('यह page खुल नहीं पाया।\n\nInternet चल रहा है या नहीं, देख लीजिए'), 'and what to look at first');
    await t.shot('shell-error');
    await page.evaluate(() => { window.__ok = true; });
    await page.locator('#main button').click();
    await page.waitForFunction(() => document.querySelector('#main h1').textContent === 'खोजिए');
    t.eq(await page.title(), 'खोजिए | AI साधना', 'the button opens the page');
    t.eq(await focusId(page), 'main', 'and the focus is on it');
  },
};

// X18
const ownFocus = {
  name: 'shell-own-focus',
  async run(page, t) {
    await searchPage(page, `const q = h('input', { type: 'search', id: 'q', 'aria-label': 'q' }); clear(el).append(h('h1', { text: 'खोजिए' }), q); q.focus();`);
    await t.go('#home');
    await t.go('#search');
    t.eq(await focusId(page), 'q', 'a view that puts the focus on its own box keeps it');
    await t.go('#roadmap');
    t.eq(await focusId(page), 'main', 'the next page starts at its top again');
  },
};

const theme = {
  name: 'shell-theme',
  async run(page, t) {
    await t.go('#m-p1m1-steps');
    // V24
    const btn = page.locator('.rail [data-theme-btn]');
    t.eq(await btn.count(), 1, 'the rail holds a theme button');
    const icon = () => btn.locator('path').getAttribute('d');
    const [sun, name] = [await icon(), await btn.getAttribute('aria-label')];
    await btn.click();
    t.eq([await page.getAttribute('html', 'data-theme'), await LIGHT_OR_DARK(page)], ['dark', 'dark'], 'one press makes it dark');
    t.ok(await icon() !== sun && await btn.getAttribute('aria-label') !== name, 'its picture and its name follow');
    t.eq(await page.$$eval('[data-theme-btn] path', (all) => new Set(all.map((p) => p.getAttribute('d'))).size), 1, 'in the top bar of a phone too');

    // V23
    const tick = async () => { const c = await page.$eval('.check:checked', (el) => [getComputedStyle(el, '::after').borderLeftColor, getComputedStyle(el).backgroundColor]); return contrast(page, ...c); };
    const strings = () => page.evaluate(() => import('./js/md.js').then((m) => { const el = m.codeBlock('x = "a"', 'python'); document.getElementById('main').append(el); const out = [getComputedStyle(el.querySelector('.tok-s')).color, getComputedStyle(el.querySelector('pre')).backgroundColor]; el.remove(); return out; }));
    await page.locator('#cb-p1m1-s1').check();
    await page.waitForTimeout(100);
    for (const want of ['dark', 'light']) {
      t.eq(await LIGHT_OR_DARK(page), want, `the page is ${want}`);
      const tickRatio = await tick();
      t.ok(tickRatio >= 4.5, `${want}: the tick stands out from its box (${tickRatio.toFixed(2)})`);
      const stringRatio = await contrast(page, ...await strings());
      t.ok(stringRatio >= 4.5, `${want}: strings in code are readable (${stringRatio.toFixed(2)})`);
      await btn.click();
    }

    // X5
    await t.go('#m-p1m1-cards');
    for (const name of ['light', 'dark']) {
      await page.evaluate((v) => import('./js/course.js').then((m) => m.setSettings({ theme: v })), name);
      const [colour, opacity, box] = await page.$eval('#oc-front', (el) => { const p = getComputedStyle(el, '::placeholder'); return [p.color, p.opacity, getComputedStyle(el).backgroundColor]; });
      const ratio = await contrast(page, colour, box);
      t.ok(ratio >= 4.5 && opacity === '1', `${name}: the example text of a box is readable (${ratio.toFixed(2)})`);
    }

    // X4
    await page.emulateMedia({ reducedMotion: 'reduce' }); // no gliding, so that the picture is taken at rest
    await t.go('#home');
    for (const name of ['light', 'dark']) {
      await page.evaluate((v) => import('./js/course.js').then((m) => m.setSettings({ theme: v })), name);
      const ids = await page.$$eval('.pace .seg:first-of-type button', (all) => all.map((b) => b.id));
      await page.focus('#' + ids[0]);
      for (const key of ['Tab', 'Shift+Tab']) await page.keyboard.press(key); // the ring shows for the keyboard only
      for (const id of ids) {
        t.eq([await focusId(page), await ringSides(page, '#' + id)], [id, ['left', 'right', 'top', 'bottom']], `${name}: the whole focus ring of #${id} is visible`);
        await page.keyboard.press('Tab');
      }
    }
  },
};

const hostTheme = {
  name: 'shell-host-theme',
  async run(page, t) {
    const outside = (v) => page.evaluate((name) => new Promise((done) => { document.documentElement.setAttribute('data-theme', name); setTimeout(done, 50); }), v);
    const shown = () => page.getAttribute('html', 'data-theme');
    const choose = (v) => page.evaluate((name) => import('./js/course.js').then((m) => m.setSettings({ theme: name })), v);
    await t.go('#today');
    await outside('dark');
    await t.go('#roadmap');
    await choose('auto');
    t.eq([await shown(), await LIGHT_OR_DARK(page)], ['dark', 'dark'], 'X1: on auto the site follows the host while it is open, and keeps it');
    t.eq(await page.$eval('.rail [data-theme-btn]', (b) => b.getAttribute('aria-label')), 'उजला theme लगाइए', 'the theme button knows it');
    // X2: the same event as a setting that arrives from another device
    await page.evaluate(() => import('./js/store.js').then((m) => m.adopt('meta', { u: 9e12, settings: { theme: { u: 9e12, v: 'light' } } })));
    t.eq(await shown(), 'light', 'X2: a theme chosen on another device shows at once');
    await outside('dark');
    t.eq(await shown(), 'light', 'X1: a chosen theme is not changed by the host');
    await page.evaluate(() => import('./js/store.js').then((m) => m.adopt('meta', { u: 9.1e12, settings: { theme: { u: 9.1e12, v: 'auto' } } })));
    t.eq(await shown(), 'dark', 'back on auto it shows what the host asked for last');
  },
};

// X3
const newDay = {
  name: 'shell-day',
  async run(page, t) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.clock.install({ time: new Date('2026-12-24T01:00:00') });
    await page.clock.pauseAt(new Date('2026-12-24T02:58:00'));
    await t.go('#today');
    const day = () => page.$eval('#main .lede', (el) => el.textContent.split('।')[0]);
    const evening = await day();
    t.ok(evening.includes('23'), 'before 3 at night it is still the day before');
    await page.focus('#td-diary');
    await page.clock.fastForward('05:00');
    await page.clock.runFor(100);
    t.eq([await day(), await focusId(page)], [evening, 'td-diary'], 'never while something is being written');
    await page.evaluate(() => { document.activeElement.blur(); window.scrollTo({ top: 120, behavior: 'instant' }); });
    await page.clock.runFor(61000);
    t.ok((await day()).includes('24'), 'after 3 the page shows the new day by itself');
    t.eq(await page.evaluate(() => window.scrollY), 120, 'at the same place of the page');

    // A phone that was asleep: the page becomes visible again.
    const see = (state) => page.evaluate((s) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => s }); document.dispatchEvent(new Event('visibilitychange')); }, state);
    await see('hidden');
    await page.clock.fastForward('24:00:00');
    t.ok((await day()).includes('24'), 'a hidden page is left alone');
    await see('visible');
    await page.clock.runFor(100);
    t.ok((await day()).includes('25'), 'and is right as soon as it is seen');
  },
};

// X3, "at the same place", with the page gliding as it does for most learners
const newDayPlace = {
  name: 'shell-day-place',
  async run(page, t) {
    const START = new Date('2026-12-24T01:00:00').getTime();
    const DAY = 24 * 3600e3;
    await page.clock.install({ time: START });
    const where = (sel) => page.evaluate((s) => Math.round(s ? document.querySelector(s).getBoundingClientRect().top : window.scrollY), sel);
    const near = (a, b) => Math.abs(a - b) <= 2;
    let night = 0;
    // The page is made ready without gliding: a glide still under way would move it on after it is put in its place.
    const gliding = (on) => page.emulateMedia({ reducedMotion: on ? 'no-preference' : 'reduce' });
    /**
     * Scroll until `sel` stands at `top` (without `sel`: to that scroll position), let the day change with gliding on,
     * and check that it still stands where it did.
     */
    const over = async (sel, top, label) => {
      await page.clock.pauseAt(START + night * DAY + 3600e3 * 1.9);
      await page.evaluate(([s, y]) => { document.activeElement.blur(); window.scrollTo({ top: s ? window.scrollY + document.querySelector(s).getBoundingClientRect().top - y : y, behavior: 'instant' }); document.querySelector('#main > *').dataset.mark = '1'; }, [sel, top]);
      await gliding(true);
      await page.waitForTimeout(100);
      const before = await where(sel);
      t.ok(near(before, top), `${label}: the page is at rest where the flow has put it (${before}px, not ${top}px)`);
      await page.clock.fastForward('10:00');
      await page.waitForFunction(() => !document.querySelector('#main > [data-mark]') && document.querySelector('#main .steps, #main .lab canvas'), null, { polling: 100 });
      for (let i = 0; i < 10; i++) { await page.clock.runFor(100); await page.waitForTimeout(40); } // time for a glide, and for the lab
      const after = await where(sel);
      t.ok(near(after, before), `${label} (from ${before}px to ${after}px)`);
      await gliding(false);
      await page.clock.resume();
      night++;
    };
    await gliding(false);
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await t.go('#m-p1m1-steps');
      await page.click('#st-s8 .step-t');
      await page.click('#st-s6 .step-t'); // the last one opened: the view goes there when it is drawn
      await over('#st-s12', 329, `${width} px: the steps stay where they are, not at the last opened one`);
      await over('#st-s6', -100, `${width} px: also in the middle of the open step`);
      await t.go('#lab-first-model');
      await page.waitForSelector('.lab canvas');
      await over('', 400, `${width} px: a lab page stays too, although its lab arrives later`);
    }
  },
};

// The bars of the narrow layout lie over the page: what the keyboard reaches must not stop behind them.
const covered = {
  name: 'shell-focus',
  async run(page, t) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const [width, height, route, key] of [[320, 640, '#home', 'Tab'], [390, 844, '#home', 'Tab'], [390, 844, '#home', 'Shift+Tab'], [390, 844, '#roadmap', 'Tab'], [390, 844, '#roadmap', 'Shift+Tab']]) {
      await page.setViewportSize({ width, height });
      await t.go(route);
      if (route === '#home') await page.waitForSelector('.hero-lab button');
      const n = await page.evaluate((back) => {
        const all = [...document.querySelectorAll('#main a, #main button')].filter((el) => el.getClientRects().length);
        all[back ? all.length - 1 : 0].focus();
        return all.length;
      }, key !== 'Tab');
      const behind = [];
      for (let i = 1; i < n; i++) {
        await page.keyboard.press(key);
        const bad = await page.evaluate(() => {
          const el = document.activeElement;
          if (!el.closest('#main') || el.id === 'main') return '';
          const r = el.getBoundingClientRect();
          const [top, bottom] = [document.querySelector('.topbar').getBoundingClientRect().bottom, document.querySelector('.tabs-bottom').getBoundingClientRect().top];
          return r.top < top || r.bottom > bottom ? `${el.id || el.textContent.slice(0, 20)}: ${Math.round(r.top)} to ${Math.round(r.bottom)}, free ${top} to ${Math.round(bottom)}` : '';
        });
        if (bad) behind.push(bad);
      }
      t.ok(n > 15, `${route} has controls to go through (${n})`);
      t.eq(behind, [], `${route} at ${width} px with ${key}: no focused control is behind a bar`);
    }
  },
};

// X25: the "और" sheet of the narrow layout
const more = {
  name: 'shell-more',
  viewport: { width: 390, height: 844 },
  async run(page, t) {
    await t.go('#roadmap');
    await page.evaluate(() => window.scrollTo({ top: 400, behavior: 'instant' }));
    const btn = page.locator('.tabs-bottom [data-nav="more"]');
    const open = async () => { await btn.focus(); await page.keyboard.press('Enter'); };
    const inside = () => page.evaluate(() => !!document.activeElement.closest('.sheet'));
    const back = () => page.evaluate(() => [document.querySelectorAll('.sheet').length, document.activeElement.dataset.nav, document.body.style.overflow]);
    await open();
    t.eq(await page.locator('.sheet[role="dialog"][aria-modal="true"]').count(), 1, 'the sheet is a dialog');
    const links = page.locator('.sheet a');
    t.ok(await links.first().evaluate((a) => a === document.activeElement), 'the focus is on its first link');
    await page.keyboard.press('Shift+Tab');
    t.ok(await links.last().evaluate((a) => a === document.activeElement), 'Shift+Tab goes round to the last');
    await page.keyboard.press('Tab');
    t.ok(await inside(), 'and Tab stays inside');
    const y = await page.evaluate(() => window.scrollY);
    await page.mouse.move(200, 150);
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(150);
    t.eq(await page.evaluate(() => window.scrollY), y, 'the page behind does not scroll');
    await t.shot('shell-more');
    await page.keyboard.press('Escape');
    t.eq(await back(), [0, 'more', ''], 'Escape closes it and gives the focus back');
    await open();
    await page.mouse.click(200, 60);
    t.eq(await back(), [0, 'more', ''], 'so does a tap outside');
    await open();
    await page.locator('.sheet a[href="#method"]').click();
    await page.waitForFunction(() => document.title.startsWith('सीखने का तरीका'));
    t.eq([await page.locator('.scrim').count(), await focusId(page)], [0, 'main'], 'a link opens its page and closes the sheet');
  },
};

module.exports = [shell, slowFonts, missingFile, errorPage, ownFocus, theme, hostTheme, newDay, newDayPlace, covered, more];
