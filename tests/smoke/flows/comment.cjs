// The line that offers a comment on the page: at the foot of every tab of a module, and in Settings. The platform shows
// it by taking `hidden` off its tag <claude-comment>.
const fs = require('fs');
const path = require('path');

const m = JSON.parse(fs.readFileSync(path.join(__dirname, '../../../site/data/modules/p1m1.json'), 'utf8'));
const TABS = ['about', 'steps', 'concepts', ...(m.math.length ? ['math'] : []), 'quiz', 'cards', 'rebuild', 'tutor'];
const TEXT = 'कुछ ग़लत दिखा, या कोई बात उलझी हुई लगी? उस जगह पर comment छोड़ दीजिए, ताकि उसे ठीक किया जा सके।';
const line = (page) => page.locator('.remark');

/** Stands in for the viewer: it offers comments, and counts the presses of the button inside its tag. */
const VIEWER = `
  window.__comments = 0;
  window.__offer = true;
  document.addEventListener('click', (e) => { if (e.target.closest('claude-comment')) window.__comments++; });
  new MutationObserver(() => { for (const el of document.querySelectorAll('claude-comment')) el.toggleAttribute('hidden', !window.__offer); })
    .observe(document, { childList: true, subtree: true });`;

module.exports = [{
  name: 'comment-none',
  async run(page, t) {
    for (const hash of [...TABS.map((k) => '#m-p1m1-' + k), '#prefs']) {
      await t.go(hash);
      t.eq([await line(page).count(), await line(page).isVisible()], [1, false], `${hash}: without the viewer the line is not to be seen`);
      t.ok(!(await page.locator('#main').innerText()).includes('comment छोड़ दीजिए'), `${hash}: nor any part of it`);
    }
  },
}, {
  name: 'comment',
  init: VIEWER,
  async run(page, t) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const k of TABS) {
      await t.go('#m-p1m1-' + k);
      t.eq((await line(page).innerText()).split(/\n+/).map((s) => s.trim()), [TEXT, 'Comment छोड़िए'], `${k}: the line and its button`);
      const [foot, end] = await page.evaluate(() => [document.querySelector('.remark').getBoundingClientRect().top, document.querySelector('.mbody').getBoundingClientRect().bottom]);
      t.ok(foot >= end, `${k}: it stands under the content`);
    }
    await t.go('#m-p1m1-concepts');
    await t.shot('comment-1280');
    for (const [width, scheme] of [[390, 'light'], [390, 'dark'], [320, 'light']]) {
      await page.setViewportSize({ width, height: 700 });
      await page.emulateMedia({ colorScheme: scheme });
      await t.shot(`comment-${width}-${scheme}`);
    }
    // 320 px, by keyboard: the last stop of the page, not cut off and not behind the bar at the bottom.
    t.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), '320 px: no sideways scroll');
    const sizes = await line(page).evaluate((el) => { const text = el.querySelector('p').getBoundingClientRect(); return [text.left >= 0, text.right <= window.innerWidth, text.width > 240]; });
    t.eq(sizes, [true, true, true], '320 px: the text has the width of the screen');
    await page.locator('.mbody').locator('a[href], button').last().focus();
    await page.keyboard.press('Tab');
    const at = await page.evaluate(() => {
      const r = document.activeElement.getBoundingClientRect();
      return [document.activeElement.textContent, r.top > document.querySelector('.topbar').getBoundingClientRect().bottom, r.bottom < document.querySelector('.tabs-bottom').getBoundingClientRect().top];
    });
    t.eq(at, ['Comment छोड़िए', true, true], 'the keyboard reaches the button, in view');
    await page.keyboard.press('Enter');
    t.eq(await page.evaluate(() => window.__comments), 1, 'and its press arrives at the tag');

    await t.go('#prefs');
    t.ok(await line(page).isVisible(), 'the same line in Settings');
    await t.shot('comment-prefs-320');
    await page.evaluate(() => { window.__offer = false; document.querySelector('claude-comment').setAttribute('hidden', ''); });
    t.ok(await line(page).isHidden(), 'when comments are no longer offered the whole line goes');
  },
}];
