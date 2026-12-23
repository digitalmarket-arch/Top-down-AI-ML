// The in-page confirm dialog, and h() with a value on a <select> (defect V35).
const open = (page, opts) => page.evaluate((o) => import('./js/ui/dialog.js').then((m) => { window.__d = m.confirmDialog(o); }), opts);
const answer = (page) => page.evaluate(() => Promise.race([window.__d, new Promise((done) => { setTimeout(() => done('no answer'), 1000); })]));
const focusedHref = (page) => page.evaluate(() => document.activeElement.getAttribute('href'));

module.exports = {
  name: 'dialog',
  async run(page, t) {
    await t.go('#home');
    const opener = '#main a[href="#roadmap"]';
    await page.focus(opener);

    // With a word to type.
    await open(page, { title: 'सारी progress मिटाएँ?', body: 'यह वापस नहीं आएगी।', okLabel: 'मिटा दीजिए', danger: true, word: 'मिटाओ' });
    const box = page.getByRole('dialog', { name: 'सारी progress मिटाएँ?' });
    const ok = box.getByRole('button', { name: 'मिटा दीजिए' });
    t.eq(await page.locator('.scrim > .dialog[role="dialog"][aria-modal="true"]').count(), 1, 'the dialog has the agreed markup');
    t.ok(await ok.isDisabled(), 'the confirm button waits for the word');
    await box.locator('input').fill('मिटा');
    t.ok(await ok.isDisabled(), 'a part of the word is not enough');
    await box.locator('input').fill('मिटाओ');
    t.ok(await ok.isEnabled(), 'the word enables the confirm button');
    await box.locator('input').fill('मिटाओ ');
    t.ok(await ok.isEnabled(), 'the space a phone keyboard adds does no harm');
    await t.shot('dialog-word');
    await box.locator('input').fill('मिटाओ नहीं');
    t.ok(await ok.isDisabled(), 'any other text disables it again');
    await page.keyboard.press('Escape');
    t.eq(await answer(page), false, 'Escape answers no');
    t.eq(await page.locator('.scrim').count(), 0, 'the dialog is gone after Escape');
    t.eq(await focusedHref(page), '#roadmap', 'focus is back on the opener after Escape');

    // X24: text selected in the word field, the mouse let go outside; and the other way round.
    await open(page, { title: 'सारी progress मिटाएँ?', body: 'यह वापस नहीं आएगी।', word: 'मिटाओ' });
    const field = await box.locator('input').boundingBox();
    const drag = async (from, to) => { await page.mouse.move(...from); await page.mouse.down(); await page.mouse.move(...to); await page.mouse.up(); };
    await drag([field.x + 30, field.y + 10], [5, 5]);
    t.eq(await page.locator('.dialog').count(), 1, 'a drag out of the dialog does not close it');
    await drag([5, 5], [field.x + 30, field.y + 10]);
    t.eq(await page.locator('.dialog').count(), 1, 'nor does a drag into it');
    const y = await page.evaluate(() => window.scrollY);
    await page.mouse.move(5, 400);
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(150);
    t.eq(await page.evaluate(() => window.scrollY), y, 'the page behind does not scroll');
    await page.keyboard.press('Escape');
    t.eq(await answer(page), false, 'and Escape still answers no');

    // Without a word: the button says yes, and Tab stays inside.
    await open(page, { title: 'यह entry हटाएँ?', body: 'डायरी से यह entry हट जाएगी।', okLabel: 'हटा दीजिए' });
    for (const key of ['Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab']) {
      await page.keyboard.press(key);
      t.ok(await page.evaluate(() => !!document.activeElement.closest('.dialog')), `focus stays inside after ${key}`);
    }
    await page.locator('.dialog h2').click();
    await page.keyboard.press('Tab');
    t.ok(await page.evaluate(() => !!document.activeElement.closest('.dialog button')), 'a click on the text does not let Tab out');
    await t.shot('dialog-plain');
    await page.getByRole('button', { name: 'हटा दीजिए' }).click();
    t.eq(await answer(page), true, 'the confirm button answers yes');
    t.eq(await focusedHref(page), '#roadmap', 'focus is back on the opener after the button');

    // The other ways out.
    await open(page, { title: 'x', body: 'y' });
    await page.mouse.click(5, 5);
    t.eq(await answer(page), false, 'a click on the scrim answers no');
    await open(page, { title: 'x', body: 'y' });
    await page.getByRole('button', { name: 'रहने दीजिए' }).click();
    t.eq(await answer(page), false, 'the second button answers no');
    await open(page, { title: 'x', body: 'y' });
    await t.go('#roadmap');
    t.eq(await answer(page), false, 'leaving the page answers no');
    t.eq(await page.locator('.scrim').count(), 0, 'no dialog is left over another page');
    t.eq(await page.evaluate(() => document.body.style.overflow), '', 'the page scrolls again');

    // V35
    const picked = await page.evaluate(() => import('./js/core.js').then(({ h }) => h('select', { value: 'b' }, h('option', { value: 'a', text: 'A' }), h('option', { value: 'b', text: 'B' })).value));
    t.eq(picked, 'b', 'h() selects the option named by value');
  },
};
