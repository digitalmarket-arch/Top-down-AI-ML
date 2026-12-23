// The page inside its host: what a new published version hands back, and the capability wrapper.
const caps = (page, name, ms) => page.evaluate(([n, limit]) => import('./js/caps.js').then((m) => m.cap(n, limit)), [name, ms]);

module.exports = [{
  name: 'host',
  claude: `
    window.__asked = [];
    window.claude = {
      use: (n) => {
        window.__asked.push(n);
        if (n === 'slow') return new Promise(() => {});
        if (n === 'late') return new Promise((done) => setTimeout(() => done({ late: 1 }), 300));
        if (n === 'refused') return Promise.reject(new Error('no'));
        return Promise.resolve(n === 'x' ? { ok: 1 } : null);
      },
      hot: { data: { session: { quiz: { mid: 'p1m1', n: 1, done: {} } } }, snapshot(fn) { window.__snap = fn; } },
    };`,
  async run(page, t) {
    await t.go('#home');
    t.eq(await page.evaluate(() => import('./js/core.js').then((m) => m.session.quiz.mid)), 'p1m1', 'session comes back from the snapshot');
    t.eq(await page.evaluate(() => window.__snap().session.quiz.mid), 'p1m1', 'the next snapshot carries session');
    t.eq(await page.evaluate(() => Object.keys(window.__snap()).sort()), ['hash', 'session', 'ui', 'y'], 'the snapshot has its four parts');

    t.eq(await caps(page, 'x'), { ok: 1 }, 'cap() gives the capability');
    t.eq(await caps(page, 'db'), null, 'cap() gives null when the host has none');
    t.eq(await caps(page, 'refused'), null, 'cap() gives null when the host refuses');
    t.eq(await caps(page, 'slow', 50), null, 'cap() gives null after the wait');
    t.eq(await caps(page, 'late', 50), null, 'a late capability is not waited for');
    t.eq(await page.evaluate(() => import('./js/caps.js').then((m) => m.cap('late', Infinity))), { late: 1 }, 'cap(name, Infinity) still gets it');
    t.eq(await page.evaluate(() => window.__asked.filter((n) => n === 'late').length), 1, 'the host is asked once per name');
  },
}, {
  name: 'host-none',
  async run(page, t) {
    await t.go('#home');
    t.eq(await page.evaluate(() => typeof window.claude), 'undefined', 'there is no host');
    t.eq(await caps(page, 'db'), null, 'cap() gives null without a host');
  },
}];
