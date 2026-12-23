// Every route opens, in both themes, on a phone and on a laptop.
const ROUTES = ['#home', '#today', '#roadmap', '#review', '#labs', '#resources', '#glossary', '#method', '#tools', '#journal', '#prefs', '#search'];
const SIZES = [{ width: 390, height: 844 }, { width: 1280, height: 800 }];

module.exports = {
  name: 'boot',
  async run(page, t) {
    await t.go('#m-p1m1');
    const tabs = await page.$$eval('.mtabs a', (links) => links.map((a) => a.getAttribute('href')));
    t.ok(tabs.length > 1, 'the module page links to its tabs');

    for (const size of SIZES) {
      await page.setViewportSize(size);
      for (const theme of ['light', 'dark']) {
        await page.evaluate((name) => document.documentElement.setAttribute('data-theme', name), theme);
        for (const route of [...ROUTES, '#m-p1m1', ...tabs, '#m-p2m1', '#lab-first-model']) {
          const where = `${route.slice(1)}-${size.width}-${theme}`;
          await t.go(route);
          t.ok(!(await page.$('#boot')), `${where}: booted`);
          t.ok(await page.$('#main h1'), `${where}: has a title`);
          await t.shot(where);
        }
      }
    }
  },
};
