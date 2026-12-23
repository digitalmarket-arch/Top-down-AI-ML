// Where the page stands after a change of route or tab, and the glossary popover.
const scrollTo = (page, y) => page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);

module.exports = [{
  name: 'router',
  async run(page, t) {
    // V16
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await t.go('#m-p1m1-about');
      await page.evaluate(() => import('./js/store.js').then((m) => m.uiSet('open:p1m1', ''))); // no step opened yet: the steps would go back to it
      await scrollTo(page, 1e6);
      await page.getByRole('link', { name: 'पहला कदम खोलिए' }).evaluate((a) => a.click()); // without scrolling to it first
      await page.waitForSelector('.steps');
      await page.waitForTimeout(100);
      const [bar, top] = await page.evaluate(() => ['.topbar', '.mtabs'].map((s, i) => { const r = document.querySelector(s).getBoundingClientRect(); return Math.round(i ? r.top : r.bottom); }));
      t.ok(top >= bar && top < 200, `"पहला कदम खोलिए" shows the tabs and the start of the steps at ${width} px (${top}px, the top bar ends at ${bar}px)`);
    }

    // V17
    await t.go('#m-p1m1-concepts');
    await scrollTo(page, 3000);
    t.eq(await page.evaluate(() => window.scrollY), 3000, 'far down in the concepts');
    const y = await page.evaluate(() => new Promise((done) => {
      const main = document.getElementById('main');
      new MutationObserver((_, me) => { if (main.querySelector('.phase')) { me.disconnect(); requestAnimationFrame(() => requestAnimationFrame(() => done(window.scrollY))); } }).observe(main, { childList: true });
      location.hash = '#roadmap';
    }));
    t.eq(y, 0, 'another page starts at its top at once, without gliding there');

    // An address with a concept that the module does not have starts at the top like any other.
    await scrollTo(page, 900);
    await t.go('#m-p1m1-concepts-c99');
    t.eq(await page.evaluate(() => window.scrollY), 0, 'an unknown concept opens the page at its top');

    // X23, second half
    await t.go('#m-p1m1-concepts-c3');
    const at = () => page.$eval('#c-c3', (el) => Math.round(el.getBoundingClientRect().top));
    const first = await at();
    await page.evaluate(() => { const a = document.createElement('a'); a.href = '#m-p1m1-concepts-c3'; a.id = 'again'; a.textContent = 'c3'; document.querySelector('.rail').append(a); });
    await scrollTo(page, 0);
    await page.click('#again');
    await page.waitForFunction((want) => Math.abs(document.getElementById('c-c3').getBoundingClientRect().top - want) < 3, first, { timeout: 2000 }).catch(() => {});
    t.ok(Math.abs(await at() - first) < 3, 'a link to the open address goes to its concept once more');
  },
}, {
  // A press on the tab or menu entry that is open already does nothing: a redraw would end what is under way there.
  name: 'router-open-link',
  claude: `window.claude = { use: async (name) => (name !== 'sample' ? null : (input, opts) => new Promise((yes, no) => {
    window.__answer = 'running';
    opts.signal.addEventListener('abort', () => { window.__answer = 'stopped'; no({ code: 'cancelled', message: 'x' }); });
  })) };`,
  async run(page, t) {
    await t.go('#m-p1m1-tutor');
    await page.fill('#tu-input', 'loss क्या है?');
    await page.click('#tu-send');
    await page.waitForFunction(() => window.__answer === 'running');
    await page.click('.mtabs a[aria-current="true"]');
    await page.waitForTimeout(200);
    t.eq(await page.evaluate(() => window.__answer), 'running', 'a press on the open tab does not cut off an answer of गुरु');
    for (const route of ['#review', '#home']) {
      await t.go(route);
      await page.evaluate(() => { document.querySelector('#main > *').dataset.mark = '1'; });
      await page.click(`.rail a[href="${route}"]`);
      await page.waitForTimeout(200);
      t.eq(await page.locator('#main > [data-mark]').count(), 1, `${route}: a press on the open entry of the menu does not start the page again`);
    }
  },
}, {
  name: 'router-back',
  async run(page, t) {
    const y = () => page.evaluate(() => Math.round(window.scrollY));
    const rest = () => page.waitForTimeout(300); // the place is noted a moment after the scrolling stops
    const near = async (want, label) => { await rest(); const now = await y(); t.ok(Math.abs(now - want) <= 4, `${label}: ${now} px, wanted ${want} px`); };
    const ready = (sel) => page.waitForSelector(sel);

    await t.go('#m-p1m1-concepts');
    await scrollTo(page, 3000);
    await rest();
    await t.go('#roadmap');
    await near(0, 'a link opens a page at its top');
    await scrollTo(page, 700);
    await rest();
    await page.goBack();
    await ready('#c-c1');
    await near(3000, 'Back leads to the old place');
    await page.goForward();
    await ready('.phase');
    await near(700, 'and so does Forward');
    await t.go('#m-p1m1-concepts');
    await near(0, 'a link to a page seen before opens it at its top');

    // A tab of the same module, and a scroll right before the click that leads away.
    await scrollTo(page, 2000);
    await page.evaluate(() => { document.querySelector('.mtabs a[href="#m-p1m1-about"]').click(); });
    await ready('.mtabs a[aria-current="true"][href="#m-p1m1-about"]');
    await rest();
    await page.goBack();
    await ready('#c-c1');
    await near(2000, 'Back to another tab leads to the old place too');

    // The file of the page arrives late: its empty frame is not the place that the reader left.
    await page.route('**/data/modules/p1m1.json', async (route) => { await new Promise((done) => { setTimeout(done, 700); }); await route.continue(); });
    await page.reload();
    await ready('#c-c1');
    await near(2000, 'a reload keeps the place');
    await t.go('#roadmap');
    await page.reload();
    await ready('.phase');
    await page.goBack();
    await ready('#c-c1');
    await near(2000, 'Back to a page whose file is slow leads to the old place');
    await t.go('#roadmap');
    await page.reload();
    await ready('.phase');
    await scrollTo(page, 700); // so that the empty frame moves the page
    await rest();
    await page.goBack();
    await rest(); // away again before the file is there
    await page.goForward();
    await ready('.phase');
    await page.goBack();
    await ready('#c-c1');
    await near(2000, 'also when the reader left once more while it was on its way');

    // The steps come back with only the last opened one open, so the same number of pixels would be another step.
    await t.go('#m-p1m1-steps');
    const ids = await page.$$eval('.step', (all) => all.map((el) => el.id));
    for (const id of [ids[0], ids[1]]) if (await page.getAttribute('#' + id, 'data-open') !== '1') await page.click(`#${id} .step-t`);
    await rest();
    await page.evaluate((id) => document.getElementById(id).scrollIntoView({ block: 'start', behavior: 'instant' }), ids[1]);
    await page.evaluate(() => window.scrollBy({ top: 60, behavior: 'instant' })); // a little into it, not on the border of two
    await rest();
    const top = () => page.evaluate((id) => Math.round(document.getElementById(id).getBoundingClientRect().top), ids[1]);
    const [before, far] = [await top(), await y()];
    await t.go('#roadmap');
    await page.goBack();
    await ready('.steps');
    await rest();
    t.ok(Math.abs(await top() - before) <= 4, `Back to the steps shows the step that was being read: it began at ${before} px, now ${await top()} px`);
    t.ok(Math.abs(await y() - far) > 100, `although the page above it is shorter now (${far} px then, ${await y()} px now)`);
  },
}, {
  name: 'router-popover',
  async run(page, t) {
    await t.go('#m-p1m1-steps');
    // The text of the steps holds terms; which ones is the author's business, so one is put on the page here.
    const place = (src) => page.evaluate((text) => import('./js/md.js').then((m) => { document.querySelector('#probe')?.remove(); const el = m.md(text); el.id = 'probe'; document.querySelector('#main .page').prepend(el); window.scrollTo({ top: 0, behavior: 'instant' }); }), src);
    await place('यह शब्द [[Training]] है, और यह [[Neuron]] भी।');
    const term = page.locator('#probe button.term').first();
    const open = () => page.locator('.pop').count();
    t.eq(await term.getAttribute('aria-expanded'), 'false', 'a term says that it can open something');

    await term.click();
    t.eq([await open(), await term.getAttribute('aria-expanded')], [1, 'true'], 'a click opens the meaning');
    t.ok(await term.evaluate((b) => b.nextElementSibling?.classList.contains('pop')), 'right after the term');
    const [a, p] = [await term.boundingBox(), await page.locator('.pop').boundingBox()];
    t.ok(p.y >= a.y + a.height && p.y < a.y + a.height + 20 && p.x >= 0 && p.x + p.width <= 1280, 'just under it, inside the window');
    await t.shot('router-popover');
    await term.click();
    t.eq([await open(), await term.getAttribute('aria-expanded')], [0, 'false'], 'a second click closes it');

    // By keyboard
    await term.focus();
    await page.keyboard.press('Enter');
    t.eq(await open(), 1, 'Enter opens it');
    await page.keyboard.press('Tab');
    t.ok(await page.evaluate(() => document.activeElement.matches('.pop a')), 'the next Tab reaches its link');
    t.eq(await page.evaluate(() => document.activeElement.getAttribute('href')), '#m-p0m1-concepts-c2', 'X23: which leads to the concept itself');
    await page.keyboard.press('Escape');
    t.eq([await open(), await term.evaluate((b) => b === document.activeElement)], [0, true], 'Escape closes it, and the focus is on the term again');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    t.eq(await open(), 0, 'when the focus moves on, the meaning does not stay in the way');

    await term.click();
    await page.evaluate(() => { location.hash = '#m-p1m1-about'; });
    await page.waitForFunction(() => document.querySelector('.mtabs a[aria-current="true"]').getAttribute('href') === '#m-p1m1-about');
    t.eq(await open(), 0, 'V28: a change of address leaves none behind');

    // A term of a module that is not written yet: there is no concept to go to.
    await place('[[Softmax]]');
    await page.locator('#probe button.term').click();
    const href = await page.locator('.pop a').getAttribute('href').catch(() => null);
    t.ok(href && /^#m-[ps]\d(m\d+)?$/.test(href), `it leads to the module (${href})`);

    // On a phone, at the edge of the screen
    await page.setViewportSize({ width: 360, height: 740 });
    await place('एक छोटा वाक्य, जिसके आख़िर में यह शब्द [[Training]] आता है।');
    await page.locator('#probe button.term').click();
    const q = await page.locator('.pop').boundingBox();
    t.ok(q.x >= 0 && q.x + q.width <= 360, 'on a phone it stays inside the screen');
    t.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 360, 'and does not widen the page');
    await t.shot('router-popover-360');
  },
}, {
  name: 'router-ext-link',
  async run(page, t) {
    // X22: at every width the sign stands on the line of the last word.
    await t.go('#home');
    const apart = await page.evaluate(() => Promise.all([import('./js/md.js'), import('./js/course.js')]).then(async ([m, c]) => {
      await c.loadResources();
      const id = [...c.course.resMap.values()].find((r) => r.url).id;
      const box = document.createElement('div');
      document.querySelector('#main .page').append(box);
      const bad = [];
      for (const text of ['Neural network की पूरी playlist', 'पहला **पूरा भाग**', 'CodeWithHarry']) {
        box.replaceChildren(m.md(`इसे देखिए: [${text}](res:${id})`));
        for (let w = 120; w < 420; w += 3) {
          box.style.width = w + 'px';
          const sign = box.querySelector('a.reslink svg').getBoundingClientRect();
          const words = document.createRange();
          const walk = document.createTreeWalker(box.querySelector('a.reslink'), NodeFilter.SHOW_TEXT);
          let last = null;
          while (walk.nextNode()) if (walk.currentNode.data.trim()) last = walk.currentNode;
          words.setStart(last, last.data.trimEnd().length - 1);
          words.setEnd(last, last.data.trimEnd().length);
          const word = words.getBoundingClientRect();
          if (sign.top > word.bottom || sign.bottom < word.top) bad.push([text, w]);
        }
      }
      box.remove();
      return bad;
    }));
    t.eq(apart, [], 'the sign of an outside link never stands alone on a line');
  },
}];
