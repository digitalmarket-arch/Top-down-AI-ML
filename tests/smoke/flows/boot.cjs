// Every route opens its own page, in both themes, on a phone and on a laptop.
// The router draws home for a route it does not know, so "a page is there" is not enough: no two pages may show the
// same title, and a module's tab must be the one that is marked.
const ROUTES = ['#home', '#today', '#roadmap', '#review', '#labs', '#resources', '#glossary', '#method', '#tools', '#journal', '#prefs', '#search'];
const SIZES = [{ width: 390, height: 844 }, { width: 1280, height: 800 }];

module.exports = {
  name: 'boot',
  async run(page, t) {
    await t.go('#m-p1m1');
    const tabs = await page.$$eval('.mtabs a', (links) => links.map((a) => a.getAttribute('href')));
    t.ok(tabs.length > 1, 'the module page links to its tabs');
    const titles = new Map(); // title -> the page it belongs to; the tabs of a module are one page

    for (const size of SIZES) {
      await page.setViewportSize(size);
      for (const theme of ['light', 'dark']) {
        await page.evaluate((name) => document.documentElement.setAttribute('data-theme', name), theme);
        for (const route of [...ROUTES, '#m-p1m1', ...tabs, '#m-p2m1', '#lab-first-model']) {
          const where = `${route.slice(1)}-${size.width}-${theme}`;
          await t.go(route);
          t.ok(!(await page.$('#boot')), `${where}: booted`);
          const title = await page.$eval('#main h1', (h1) => h1.textContent.trim()).catch(() => '');
          t.ok(title, `${where}: has a title`);
          const own = tabs.includes(route) ? '#m-p1m1' : route;
          if (title && !titles.has(title)) titles.set(title, own);
          if (title) t.eq(titles.get(title), own, `${where}: "${title}" is the title of this page only`);
          if (tabs.includes(route)) t.eq(await page.$$eval('.mtabs a[aria-current="true"]', (links) => links.map((a) => a.getAttribute('href'))), [route], `${where}: its tab is marked`);
          await t.shot(where);
        }
      }
    }
  },
};
