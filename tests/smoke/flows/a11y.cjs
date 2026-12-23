// Can everyone read and use every page? axe-core looks at each page for what a machine can judge (contrast, names,
// roles, order of headings). The last two flows walk through every page with Tab and back with Shift+Tab: each control
// is reached, shows its ring and is not covered by a bar. Dialogs have their own flow (dialog.cjs).
const path = require('path');
const AXE = require.resolve('axe-core/axe.min.js', { paths: [path.join(__dirname, '../../../tools')] });
const ROUTES = ['#home', '#today', '#roadmap', '#review', '#labs', '#resources', '#glossary', '#method', '#tools', '#journal', '#prefs', '#search'];
const SIZES = [{ width: 390, height: 844 }, { width: 1280, height: 800 }];

/** Serious and critical faults of what is on the page now, one line each. */
const faults = (page) => page.evaluate(async () => {
  const { violations } = await window.axe.run(document, { resultTypes: ['violations'] });
  return violations.filter((v) => ['serious', 'critical'].includes(v.impact)).flatMap((v) => v.nodes.slice(0, 3).map((n) => {
    const why = (n.any[0] || n.all[0] || n.none[0] || {}).message || v.help;
    return `${v.id} at ${n.target.join(' ')}: ${why}`.replace(/\s+/g, ' ').slice(0, 320);
  }));
});

const scan = (size, theme) => ({
  name: `a11y-${size.width}-${theme}`,
  viewport: size,
  async run(page, t) {
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: theme }); // a colour in the middle of a fade is no fault
    await t.go('#m-p1m1');
    await page.addScriptTag({ path: AXE });
    const tabs = await page.$$eval('.mtabs a', (links) => links.map((a) => a.getAttribute('href')));
    const seen = new Map(); // fault -> the pages that have it: a fault of the frame stands on all of them
    for (const route of [...ROUTES, '#m-p1m1', ...tabs, '#m-p2m1', '#lab-first-model']) {
      await t.go(route);
      await page.evaluate((name) => { document.documentElement.setAttribute('data-theme', name); document.querySelectorAll('#main details').forEach((d) => { d.open = true; }); }, theme);
      await page.waitForTimeout(150);
      const found = await faults(page);
      t.ok(Array.isArray(found), `${route}: looked at`);
      for (const f of found) seen.set(f, [...(seen.get(f) || []), route]);
    }
    for (const [fault, on] of seen) t.ok(false, `${fault} (on ${on.length > 3 ? `${on.length} pages, ${on[0]} first` : on.join(', ')})`);
  },
});

/** Start a walk: remember the controls of the page that a keyboard must reach. */
const begin = (page, back) => page.evaluate((atEnd) => {
  const stops = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex="0"]';
  const shown = (el) => el.tabIndex >= 0 && el.checkVisibility({ visibilityProperty: true });
  window.__walk = { all: [...document.querySelectorAll(stops)].filter((el) => el.closest('#main') && shown(el)), met: new Set() };
  // Tab goes on from where the focus was last, so put that place before everything, or behind it.
  const first = document.createElement('i');
  first.tabIndex = -1;
  if (atEnd) document.body.append(first); else document.body.prepend(first);
  first.focus();
  first.remove();
}, back);
/** What is wrong with the place where the focus stands now ('' if nothing), or null when it has left the page. */
const look = (page) => page.evaluate(async () => {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  const name = `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${typeof el.className === 'string' && el.className ? '.' + el.className.split(' ')[0] : ''} "${(el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24)}"`;
  const again = window.__walk.met.has(el);
  window.__walk.met.add(el);
  if (again) return el.type === 'date' ? '' : `${name} takes the focus twice`; // a date has a stop each for day, month and year
  const cs = getComputedStyle(el);
  const typed = el.matches('textarea, select, input:not([type="range"], [type="checkbox"], [type="radio"])');
  const probe = document.createElement('i');
  probe.style.color = 'var(--neel)';
  document.body.append(probe);
  const neel = getComputedStyle(probe).color;
  probe.remove();
  const ringed = () => (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2) || (typed && cs.borderTopColor === neel);
  // Even with reduced motion a colour needs a frame to change.
  if (!ringed()) await new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); });
  const ring = ringed() || (el.type === 'date' && !el.matches(':focus')); // on its calendar button the browser draws the ring
  // The middle of each line of the control must be what one sees there: not under a bar, not outside the window.
  const covered = [...el.getClientRects()].filter((r) => r.width > 1 && r.height > 1 && r.height < innerHeight / 2).some((r) => {
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !hit || !(el.contains(hit) || hit.contains(el) || (hit.closest('label') && hit.closest('label').contains(el)));
  });
  return [ring ? '' : `${name} shows no ring`, covered ? `${name} is hidden or covered` : ''].filter(Boolean).join('; ');
});

const walk = (size) => ({
  name: `a11y-keyboard-${size.width}`,
  viewport: { ...size, height: size.width === 390 ? 640 : size.height }, // a low window, as with a keyboard on the screen
  async run(page, t) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const route of [...ROUTES, '#m-p1m1', '#m-p1m1-steps', '#m-p1m1-concepts', '#m-p1m1-math', '#m-p1m1-quiz', '#m-p1m1-cards', '#m-p1m1-rebuild', '#m-p1m1-tutor', '#m-p2m1', '#lab-first-model']) {
      await t.go(route);
      const wrong = [];
      for (const key of ['Tab', 'Shift+Tab']) {
        await begin(page, key !== 'Tab');
        for (let i = 0; i < 900; i++) {
          await page.keyboard.press(key);
          const saw = await look(page);
          if (saw === null) break;
          if (saw) wrong.push(`${key}: ${saw}`);
          if (i % 100 === 99) t.ok(true, 'the walk goes on'); // a long list takes longer than the runner waits for a sign of life
        }
        const missed = await page.evaluate(() => {
          const { all, met } = window.__walk;
          const group = (el) => el.type === 'radio' && all.some((o) => o.name === el.name && met.has(o)); // one stop for a group
          return all.filter((el) => el.isConnected && !met.has(el) && !group(el)).map((el) => `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''} "${el.textContent.trim().slice(0, 24)}"`);
        });
        if (missed.length) wrong.push(`${key} never reaches ${missed.length}: ${missed.slice(0, 4).join(', ')}`);
      }
      t.eq([...new Set(wrong)].slice(0, 12), [], `${route} by keyboard`);
    }
  },
});

module.exports = [...SIZES.flatMap((size) => ['light', 'dark'].map((theme) => scan(size, theme))), ...SIZES.map(walk)];
