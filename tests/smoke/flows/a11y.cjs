// Can everyone read and use every page? axe-core looks at each page for what a machine can judge (contrast, names,
// roles, order of headings); the second flow uses the keyboard alone.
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

module.exports = SIZES.flatMap((size) => ['light', 'dark'].map((theme) => scan(size, theme)));
