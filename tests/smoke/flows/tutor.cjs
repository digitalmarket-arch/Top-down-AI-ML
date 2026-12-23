// The tutor tab: rules and ready prompts everywhere, and the chat where the host lets the page ask Claude.
const fs = require('fs');
const path = require('path');
const m = JSON.parse(fs.readFileSync(path.join(__dirname, '../../../site/data/modules/p1m1.json'), 'utf8'));
const TAB = '#m-p1m1-tutor';
const Q = 'loss क्या है?';
const RULES = [
  'पहले 10 से 15 मिनट खुद कोशिश।',
  'AI से इशारा, समझ या जाँच माँगिए; पूरा हल नहीं।',
  'हर line खुद type कीजिए, paste नहीं।',
  'Code चलाने से पहले लिखिए कि क्या निकलेगा।',
  'Checkpoint, rebuild और एक हफ़्ते बाद वाला quiz AI के बिना।',
];

/** A host whose `sample` runs `body` (an async function body that sees input, opts, wait and n, the call's number). */
const host = (body, hot = '') => `
  window.__calls = [];
  window.claude = {
    use: async (name) => (name !== 'sample' ? null : async (input, opts) => {
      const n = window.__calls.push({ input: JSON.parse(JSON.stringify(input)), cache: opts.cache, tier: opts.modelTier, signal: opts.signal });
      const wait = (ms) => new Promise((done) => setTimeout(done, ms));
      ${body}
    }),
    ${hot}
  };`;
const fails = (error, before = '') => host(`${before} await wait(50); throw ${JSON.stringify(error)};`);

const ask = async (page, text = Q) => { await page.fill('#tu-input', text); await page.click('#tu-send'); };
const calls = (page) => page.evaluate(() => window.__calls.length);
const turns = (page) => page.evaluate(() => import('./js/core.js').then((c) => (c.session.tutor ? c.session.tutor.turns : [])));
const count = (page, sel) => page.locator(sel).count();
const says = (page, text) => page.locator('.tutor [role="status"]').getByText(text).waitFor();

/** One rejected call on a fresh page. `check` runs once the question has been asked. */
const rejected = (name, claude, check) => ({
  name: `tutor-${name}`,
  claude,
  async run(page, t) {
    await t.go(TAB);
    await ask(page);
    await check(page, t);
    await page.waitForTimeout(300);
    t.eq(await calls(page), 1, 'the page does not ask again by itself');
  },
});

module.exports = [{
  name: 'tutor',
  async run(page, t) {
    await t.go(TAB);
    t.eq(await page.locator('.contract li').allTextContents(), RULES, 'the five rules');
    t.eq(await count(page, '.prompts li'), m.tutorPrompts.length, 'every ready prompt is there');
    t.eq(await page.locator('.prompts li').getByRole('button', { name: 'Copy' }).count(), m.tutorPrompts.length, 'each prompt has a Copy button');
    await page.locator('#tu-paste').waitFor();
    t.eq(await count(page, '#tu-input'), 0, 'no chat without the capability');
    await page.evaluate(() => { navigator.clipboard.writeText = async (s) => { window.__copied = s; }; });
    await page.locator('.prompts li button').nth(3).click();
    t.eq(await page.evaluate(() => window.__copied), m.tutorPrompts[3], 'Copy takes the prompt as it was written');
    for (const width of [390, 1280]) {
      for (const theme of ['light', 'dark']) {
        await page.setViewportSize({ width, height: 800 });
        await page.evaluate((name) => document.documentElement.setAttribute('data-theme', name), theme);
        await t.shot(`tutor-prompts-${width}-${theme}`);
      }
    }
  },
}, {
  name: 'tutor-checkpoint',
  claude: host('throw { code: "boom" };'),
  async run(page, t) {
    await page.route('**/data/modules/p1m1.json', (route) => route.fulfill({ json: { ...m, kind: 'checkpoint' } }));
    await t.go(TAB);
    t.eq(await page.locator('.mbody').textContent(), 'यह checkpoint बिना AI के है। गुरु यहाँ बंद है; अटकें तो अपनी डायरी और पुराने काम देखिए।', 'a checkpoint shows only the notice');
    await t.shot('tutor-checkpoint');
  },
}, {
  name: 'tutor-chat',
  claude: host(`
    await wait(300);
    opts.onText({ text: 'नम', delta: 'नम' });
    await wait(300);
    opts.onText({ text: 'नमस्ते', delta: 'स्ते' });
    return { text: 'नमस्ते', truncated: false };`),
  async run(page, t) {
    await t.go(TAB);
    const usage = page.getByText('गुरु के जवाब आपके Claude plan की usage में गिने जाते हैं।', { exact: true });
    await page.locator('#tu-input').waitFor();
    t.ok((await usage.boundingBox()).y < (await page.locator('#tu-input').boundingBox()).y, 'the usage line stands above the box');
    await page.click('#tu-send');
    t.eq(await calls(page), 0, 'an empty question is not sent');
    t.ok(await page.locator('#tu-stop').isHidden(), 'nothing to stop yet');

    await ask(page);
    t.eq(await page.locator('.msg.me').textContent(), Q, 'the question is in the chat');
    t.eq(await page.locator('.msg.ai').textContent(), 'गुरु सोच रहे हैं…', 'the wait has a line');
    t.ok(await page.locator('#tu-stop').isVisible(), 'the answer can be stopped');
    t.eq(await page.inputValue('#tu-input'), '', 'the box is free for the next question');
    await page.waitForFunction(() => document.querySelector('.msg.ai').textContent === 'नम');
    await page.waitForFunction(() => document.querySelector('.msg.ai').textContent === 'नमस्ते');
    await page.locator('#tu-send:enabled').waitFor();
    t.eq(await page.locator('.msg.ai').textContent(), 'नमस्ते', 'the whole text is set, not added');
    const call = await page.evaluate(() => { const [c] = window.__calls; return { role: c.input[0].role, last: c.input.at(-1), cache: c.cache, tier: c.tier || 'default' }; });
    t.eq(call, { role: 'user', last: { role: 'user', content: Q }, cache: false, tier: 'default' }, 'what the host was asked');
    t.eq(await turns(page), [{ role: 'user', content: Q }, { role: 'assistant', content: 'नमस्ते' }], 'the pair joined the conversation');

    await page.getByRole('button', { name: 'डायरी में जोड़िए' }).click();
    const diary = await page.evaluate(() => import('./js/course.js').then((c) => c.journalEntries().map(({ kind, mod, text }) => ({ kind, mod, text }))));
    t.eq(diary, [{ kind: 'note', mod: 'p1m1', text: `गुरु से पूछा: ${Q}\n\nगुरु का जवाब: नमस्ते` }], 'the reply went to the diary');

    await page.fill('#tu-input', 'अधूरा सवाल');
    await t.go('#m-p1m1-steps');
    await t.go(TAB);
    await page.locator('.msg.ai').waitFor();
    t.eq(await page.locator('.msg').allTextContents(), [Q, 'नमस्ते'], 'the conversation is still there after a tab change');
    t.eq(await page.inputValue('#tu-input'), 'अधूरा सवाल', 'and so is the unsent question');

    // Leaving while the tutor thinks: the call is stopped and the question is not lost.
    await ask(page, 'दूसरा सवाल');
    await t.go('#m-p1m1-steps');
    t.ok(await page.evaluate(() => window.__calls[1].signal.aborted), 'leaving the tab stops the call');
    t.ok(await page.evaluate(() => window.__calls[1].signal !== window.__calls[0].signal), 'each call has its own signal');
    await t.go(TAB);
    await page.locator('#tu-input').waitFor();
    t.eq(await page.inputValue('#tu-input'), 'दूसरा सवाल', 'the question is back in the box');
    t.eq((await turns(page)).length, 2, 'no half pair in the conversation');
    t.eq(await page.evaluate(() => window.__calls[1].input.length), 4, 'the second call carried the conversation');
    t.eq(await calls(page), 2, 'one call per click');
  },
},
rejected('too-fast', fails({ code: 'rate_limited', message: 'x' }), async (page, t) => {
  await says(page, 'बहुत जल्दी-जल्दी सवाल हो गए। एक मिनट रुकिए।');
  t.ok(await page.locator('#tu-send').isDisabled(), 'sending rests for a minute');
  t.eq(await count(page, '.msg'), 0, 'the pending pair is gone');
  t.eq(await page.evaluate(() => document.activeElement.id), 'tu-input', 'the keyboard is not lost with the button');
  t.eq(await page.inputValue('#tu-input'), Q, 'the question is back');
  await t.go('#m-p1m1-steps');
  await t.go(TAB);
  await page.locator('#tu-send').waitFor();
  t.ok(await page.locator('#tu-send').isDisabled(), 'a tab change does not end the minute');
}), {
  name: 'tutor-minute-over',
  claude: fails({ code: 'rate_limited', message: 'x' }),
  async run(page, t) {
    await page.clock.install();
    await t.go(TAB);
    await ask(page);
    await page.clock.runFor(1000);
    t.ok(await page.locator('#tu-send').isDisabled(), 'sending rests');
    await page.clock.runFor(60000);
    t.ok(await page.locator('#tu-send').isEnabled(), 'sending is back after a minute');
    t.eq(await page.locator('.tutor [role="status"]').textContent(), '', 'and the line is gone');
    t.eq(await calls(page), 1, 'the page does not ask again by itself');
  },
},
rejected('usage-limit', fails({ code: 'rate_limited', reason: 'usage_limit' }), async (page, t) => {
  await says(page, /^आपके Claude plan की सीमा/);
  t.ok(await page.locator('#tu-send').isEnabled(), 'sending stays possible');
  t.eq(await page.inputValue('#tu-input'), Q, 'the question is back');
}),
rejected('not-granted', fails({ code: 'not_granted' }), async (page, t) => {
  await page.locator('#tu-paste').waitFor();
  t.eq(await count(page, '.chat, #tu-input, #tu-send'), 0, 'the chat is gone');
  t.eq(await count(page, '.prompts li'), m.tutorPrompts.length, 'the prompts stay');
  await t.go('#m-p1m1-steps');
  await t.go(TAB);
  await page.locator('#tu-paste').waitFor();
  t.eq(await count(page, '#tu-input'), 0, 'and it stays away in this visit');
}),
rejected('refused', fails({ code: 'refused' }, `opts.onText({ text: 'नम', delta: 'नम' });`), async (page, t) => {
  await says(page, 'गुरु इस सवाल का जवाब नहीं दे पाए; सवाल बदलकर पूछिए।');
  t.eq(await page.locator('.msg.ai').filter({ hasText: 'नम' }).count(), 0, 'the withdrawn text is gone');
  t.eq(await page.inputValue('#tu-input'), Q, 'the question is back');
}),
rejected('stop', host(`
  opts.onText({ text: 'नम', delta: 'नम' });
  return new Promise((_, no) => opts.signal.addEventListener('abort', () => no({ code: 'cancelled', message: 'x', text: 'नम' })));`), async (page, t) => {
  await page.locator('.msg.ai').filter({ hasText: 'नम' }).waitFor();
  await page.click('#tu-stop');
  await page.locator('#tu-send:enabled').waitFor();
  t.eq(await page.locator('.msg.ai').textContent(), 'नम', 'what was written stays');
  t.eq(await page.locator('.tutor [role="status"]').textContent(), '', 'no error line');
  t.eq((await turns(page)).length, 2, 'the pair joined the conversation');
}),
rejected('truncated', host(`return { text: 'नम', truncated: true };`), async (page, t) => {
  await says(page, 'जवाब बीच में कट गया; छोटा सवाल पूछिए।');
  t.eq(await page.locator('.msg.ai').textContent(), 'नम', 'the reply stays');
}),
rejected('too-large', host(`await wait(50); throw { code: 'prompt_too_large' };`, `hot: { data: { session: { tutor: { mid: 'p1m1', turns: Array.from({ length: 10 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: 't' + i })) } } }, snapshot() {} },`), async (page, t) => {
  t.eq(await page.evaluate(() => window.__calls[0].input.length), 12, 'the tab opened with the 10 turns');
  await says(page, /^बातचीत लंबी हो गई थी/);
  t.eq((await turns(page)).map((x) => x.content), ['t4', 't5', 't6', 't7', 't8', 't9'], 'the last 6 messages are kept');
  t.eq(await count(page, '.msg'), 6, 'and shown');
  t.eq(await page.inputValue('#tu-input'), Q, 'the question is back');
}),
rejected('cut-off', fails({ code: 'boom', text: 'नम' }), async (page, t) => {
  await says(page, 'गुरु का जवाब नहीं आ पाया। थोड़ी देर बाद फिर पूछिए।');
  t.eq(await page.locator('.msg.ai').textContent(), 'नम', 'the partial reply stays');
  t.eq(await page.locator('.msg.ai + .row').getByText('अधूरा', { exact: true }).count(), 1, 'and is marked');
}),
{
  // A reply of a real length, to look at; the flow checks that nothing sticks out.
  name: 'tutor-long',
  claude: host(`return { truncated: false, text: ${JSON.stringify("Error की आख़िरी line सबसे काम की होती है: `NameError: name 'dls' is not defined`। मतलब Python को `dls` नाम की कोई चीज़ नहीं मिली।\n\nदो बातें देखिए:\n\n- `dls = ...` वाली cell ऊपर है या नीचे?\n- वह cell इस बार **चली** थी या नहीं?\n\nएक छोटी मिसाल:\n\n```python\nprint(total)      # यहाँ error आएगा, क्योंकि total अभी बना नहीं है और यह line काफ़ी लंबी है\ntotal = 5\n```\n\nआपको क्या लगता है, आपकी notebook में इनमें से कौन-सी बात हुई?")} };`),
  async run(page, t) {
    await t.go(TAB);
    await ask(page, "मैंने fine_tune वाली cell चलाई और यह error आया:\nNameError: name 'dls' is not defined\n" + 'x'.repeat(120) + '\nमुझे लगता है कि कोई library छूट गई है।');
    await page.locator('.msg-acts').waitFor();
    await page.fill('#tu-input', 'वह cell नीचे थी। मैं पहले उसे चलाकर देखता/देखती हूँ।');
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      t.ok(await page.evaluate(() => [...document.querySelectorAll('.tutor *')].filter((el) => !el.closest('pre')).every((el) => el.getBoundingClientRect().right <= document.documentElement.clientWidth + 1)), `nothing sticks out at ${width} px`);
      for (const theme of ['light', 'dark']) {
        await page.evaluate((name) => document.documentElement.setAttribute('data-theme', name), theme);
        await t.shot(`tutor-chat-${width}-${theme}`);
      }
    }
  },
}];
