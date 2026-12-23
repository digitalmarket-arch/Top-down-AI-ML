// The address of one concept: #m-<module>-concepts-<concept id> (spec B6.9).
module.exports = [{
  name: 'concept-link',
  async run(page, t) {
    const at = (id) => page.evaluate((x) => {
      const el = document.getElementById(`c-${x}`);
      return { top: Math.round(el.getBoundingClientRect().top), focus: el.contains(document.activeElement) && document.activeElement.tagName };
    }, id);
    const near = (p) => p.top >= 0 && p.top <= 90;

    await t.go('#m-p1m1-concepts-c5');
    let p = await at('c5');
    t.ok(near(p), `opened directly: the concept is at the top of the screen (${p.top}px)`);
    t.eq(p.focus, 'H3', 'and its heading has the focus');

    await t.go('#m-p1m1-concepts-c2');
    p = await at('c2');
    t.ok(near(p), `from another concept of the same module (${p.top}px)`);

    await t.go('#today');
    await t.go('#m-p1m1-concepts-c3');
    p = await at('c3');
    t.ok(near(p), `from another page (${p.top}px)`);

    await t.go('#m-p1m1-concepts-c99');
    t.ok(await page.locator('.concept').count() > 2, 'an unknown concept opens the tab');

    await page.setViewportSize({ width: 390, height: 844 });
    await t.go('#m-p1m1-concepts-c4');
    p = await at('c4');
    const bar = await page.locator('.topbar').evaluate((el) => el.getBoundingClientRect().bottom);
    t.ok(p.top >= bar - 1 && p.top <= bar + 40, `on a phone it stands just under the top bar (${p.top}px, bar ends at ${bar}px)`);
  },
}];
