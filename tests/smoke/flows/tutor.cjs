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

// Streams two pieces, then waits; it rejects as soon as it is stopped, as the host does.
const STREAM = `
  return new Promise((yes, no) => {
    let text;
    const piece = (all) => { if (!opts.signal.aborted) { text = all; opts.onText({ text, delta: all }); } };
    setTimeout(() => piece('आधा'), 400);
    setTimeout(() => piece('आधा पूरा'), 1900);
    setTimeout(() => yes({ text: 'आधा पूरा', truncated: false }), 2500);
    opts.signal.addEventListener('abort', () => no({ code: 'cancelled', message: 'x', text }));
  });`;
const TRACEBACK = `मैंने learn.fine_tune(3) वाली cell चलाई और यह error आया:
---------------------------------------------------------------------------
NameError                                 Traceback (most recent call last)
Cell In[7], line 1
----> 1 learn = vision_learner(dls, resnet18, metrics=error_rate)
      2 learn.fine_tune(3)

File /opt/conda/lib/python3.10/site-packages/fastai/vision/learner.py:232, in vision_learner(dls, arch)
    230     n_out = get_c(dls)
--> 232 meta = model_meta.get(arch, _default_meta)
    233 model_args = {'init':init, 'custom_head':custom_head}

NameError: name 'dls' is not defined
मुझे लगता है कोई library छूट गई है।
इसका मतलब क्या है?`;
const focused = (page) => page.evaluate(() => document.activeElement.id || document.activeElement.className);
const OLDER_GONE = 'बातचीत लंबी हो गई थी, इसलिए उसका पुराना हिस्सा हटा दिया है। सवाल फिर पूछिए।';
const ALL_GONE = 'बातचीत लंबी हो गई थी, इसलिए वह पूरी हटा दी है। सवाल पिछले जवाब के बारे में हो, तो वह बात भी साथ लिखकर फिर पूछिए।';
const status = (page) => page.locator('.tutor [role="status"]').textContent();

/** One rejected call on a fresh page. `check` runs once the question has been asked. */
const rejected = (name, claude, check, question = Q) => ({
  name: `tutor-${name}`,
  claude,
  async run(page, t) {
    await t.go(TAB);
    await ask(page, question);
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
// The five codes after which the chat goes. One of them comes with some text, which must not take the question along.
...['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].map((code) => rejected(code.replace('_', '-'),
  fails(code === 'capability_removed' ? { code, text: 'नम' } : { code }), async (page, t) => {
    const asked = `${Q}\nNameError: name 'dls' is not defined`;
    const kept = () => page.locator('#tu-question .txt').textContent();
    await page.locator('#tu-paste').waitFor();
    t.eq(await count(page, '.chat, #tu-input, #tu-send'), 0, 'the chat is gone');
    t.eq(await count(page, '.prompts li'), m.tutorPrompts.length, 'the prompts stay');
    t.eq(await kept(), asked, 'the question stands under the line');
    t.eq(await focused(page), 'tu-paste', 'and the keyboard is not lost');
    await page.evaluate(() => { navigator.clipboard.writeText = async (s) => { window.__copied = s; }; });
    await page.locator('#tu-question').getByRole('button', { name: 'Copy' }).click();
    t.eq(await page.evaluate(() => window.__copied), asked, 'and can be copied as it was typed');
    if (code === 'not_granted') {
      for (const [width, theme] of [[390, 'light'], [1280, 'dark']]) {
        await page.setViewportSize({ width, height: 800 });
        await page.evaluate((name) => document.documentElement.setAttribute('data-theme', name), theme);
        await t.shot(`tutor-gone-${width}`);
      }
    }
    await t.go('#m-p1m1-steps');
    await t.go(TAB);
    await page.locator('#tu-paste').waitFor();
    t.eq([await count(page, '#tu-input'), await kept()], [0, asked], 'the chat stays away in this visit, and the question stays');
  }, `${Q}\nNameError: name 'dls' is not defined`)),
rejected('session-expired', fails({ code: 'session_expired' }), async (page, t) => {
  await says(page, 'Claude में दोबारा sign in कीजिए।');
  t.ok(await page.locator('#tu-send').isEnabled(), 'sending stays possible');
  t.eq(await page.inputValue('#tu-input'), Q, 'the question is back');
  t.eq(await count(page, '.msg'), 0, 'the pending pair is gone');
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
  t.eq(await status(page), OLDER_GONE, 'the line speaks of the older part only');
  t.eq((await turns(page)).map((x) => x.content), ['t4', 't5', 't6', 't7', 't8', 't9'], 'the last 6 messages are kept');
  t.eq(await count(page, '.msg'), 6, 'and shown');
  t.eq(await page.inputValue('#tu-input'), Q, 'the question is back');
}),
// Too large with nothing to blame but the question: nothing is removed, and nothing is said to be.
rejected('question-too-large', fails({ code: 'prompt_too_large' }), async (page, t) => {
  await says(page, 'सवाल बहुत लंबा है। Error का सिर्फ़ आख़िरी हिस्सा चिपकाकर फिर पूछिए।');
  t.ok(!(await status(page)).includes('हटा'), 'nothing is said to be removed');
  t.eq(await page.inputValue('#tu-input'), TRACEBACK, 'the question is back, to be shortened');
}, TRACEBACK),
{
  // Two short exchanges went before. First a question longer than they are, then one much shorter, asked until it fits.
  name: 'tutor-too-large-short-talk',
  claude: host(`await wait(50); throw { code: 'prompt_too_large' };`, `hot: { data: { session: { tutor: { mid: 'p1m1', turns: [{ role: 'user', content: 'पहला सवाल' }, { role: 'assistant', content: 'पहला जवाब' }, { role: 'user', content: 'दूसरा सवाल' }, { role: 'assistant', content: 'दूसरा जवाब' }] } } }, snapshot() {} },`),
  async run(page, t) {
    await t.go(TAB);
    await ask(page, TRACEBACK);
    await says(page, /^सवाल बहुत लंबा है/);
    t.eq((await turns(page)).length, 4, 'the conversation was not the reason, so it stays');
    await ask(page, 'क्यों?');
    await says(page, OLDER_GONE);
    t.eq((await turns(page)).map((x) => x.content), ['दूसरा सवाल', 'दूसरा जवाब'], 'the last answer, which the question is about, stays');
    t.eq(await count(page, '.msg'), 2, 'and is still there to copy');
    await t.shot('tutor-too-large');
    await page.click('#tu-send');
    await says(page, ALL_GONE);
    t.eq([(await turns(page)).length, await count(page, '.msg')], [0, 0], 'what is said to be removed is removed, so that the next try can work');
    t.eq(await page.inputValue('#tu-input'), 'क्यों?', 'the question is back');
  },
},
rejected('cut-off', fails({ code: 'boom', text: 'नम' }), async (page, t) => {
  await says(page, 'गुरु का जवाब नहीं आ पाया। थोड़ी देर बाद फिर पूछिए।');
  t.eq(await page.locator('.msg.ai').textContent(), 'नम', 'the partial reply stays');
  t.eq(await page.locator('.msg.ai + .row').getByText('अधूरा', { exact: true }).count(), 1, 'and is marked');
  await t.go('#m-p1m1-steps');
  await t.go(TAB);
  await page.locator('.msg.ai').waitFor();
  t.eq(await page.locator('.msg.ai + .row').getByText('अधूरा', { exact: true }).count(), 1, 'the mark is still there after a tab change');
}),
{
  name: 'tutor-keyboard',
  claude: host(STREAM),
  async run(page, t) {
    await t.go(TAB);
    await page.fill('#tu-input', Q);
    await page.focus('#tu-send');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    t.eq(await calls(page), 1, 'two presses ask once');
    t.ok(await page.locator('#tu-stop').isVisible(), 'and the call is still running');
    t.eq(await focused(page), 'msg ai muted', 'focus waits on the reply');
    await page.keyboard.press('Tab');
    t.eq(await focused(page), 'tu-stop', 'Stop is one Tab away');
    await page.locator('.msg.ai').filter({ hasText: 'आधा' }).waitFor();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    t.eq(await calls(page), 1, 'a second press on Stop does not ask again');
    t.eq(await page.locator('.msg').allTextContents(), [Q, 'आधा'], 'what was written stays');
    t.eq(await focused(page), 'msg ai', 'focus is on the reply again');

    // A key held down for a second. It is let go before the reply ends.
    await page.fill('#tu-input', 'दूसरा सवाल');
    await page.focus('#tu-send');
    for (let i = 0; i < 30; i++) { await page.keyboard.down('Enter'); await page.waitForTimeout(33); }
    await page.keyboard.up('Enter');
    t.eq(await calls(page), 2, 'a held Enter asks once');
    t.ok(await page.locator('#tu-stop').isVisible(), 'and that call is still running');
    t.eq(await page.inputValue('#tu-input'), '', 'and it types nothing into the box');
    await page.focus('#tu-stop');
    await page.locator('#tu-stop').waitFor({ state: 'hidden' });
    t.eq(await focused(page), 'msg ai', 'the keyboard is not lost when Stop goes away');

    // Stopped before any text.
    await page.fill('#tu-input', 'तीसरा सवाल');
    await page.focus('#tu-send');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    t.eq([await calls(page), await focused(page), await page.inputValue('#tu-input')], [3, 'tu-input', 'तीसरा सवाल'], 'a stopped question is back in the box, with the focus');
  },
}, {
  name: 'tutor-double-click',
  // An answer that never begins: with STREAM a slow machine could write the first text before the click on Stop.
  claude: host("return new Promise((yes, no) => opts.signal.addEventListener('abort', () => no({ code: 'cancelled', message: 'x' })));"),
  async run(page, t) {
    await t.go(TAB);
    await page.fill('#tu-input', Q);
    await page.dblclick('#tu-send');
    t.eq(await calls(page), 1, 'a double click asks once');
    // Wherever the page has moved to, the second click of a double click presses nothing.
    await page.locator('#tu-stop').dispatchEvent('click', { detail: 2 });
    await page.waitForTimeout(200);
    t.ok(await page.locator('#tu-stop').isVisible(), 'and does not stop the call');
    await page.locator('#tu-stop').click();
    await page.locator('#tu-stop').waitFor({ state: 'hidden' });
    t.eq(await page.inputValue('#tu-input'), Q, 'a single click does');
  },
}, {
  name: 'tutor-leave',
  claude: host(STREAM),
  async run(page, t) {
    await t.go(TAB);
    // Before the first text: the question comes back, with a line that says why.
    await ask(page);
    t.ok(await page.getByText('दूसरे tab या page पर जाने से जवाब रुक जाएगा।').isVisible(), 'the page says that leaving stops the answer');
    await t.go('#roadmap');
    await t.go(TAB);
    await page.locator('#tu-input').waitFor();
    t.eq(await status(page), 'आप दूसरे tab या page पर गए थे, इसलिए जवाब रुक गया। आपका सवाल नीचे box में है; चाहें तो फिर पूछिए।', 'why there is no reply');
    t.eq(await page.inputValue('#tu-input'), Q, 'the question is back');

    // In the middle of the reply.
    await page.click('#tu-send');
    t.eq(await status(page), '', 'the line goes with the next question');
    await page.locator('.msg.ai').filter({ hasText: 'आधा' }).waitFor();
    await t.go('#roadmap');
    await t.go(TAB);
    await page.locator('.msg.ai').waitFor();
    t.eq(await page.locator('.msg').allTextContents(), [Q, 'आधा'], 'what was written stays');
    t.eq(await page.locator('.msg-acts .chip').allTextContents(), ['अधूरा'], 'and is marked');
    t.eq(await status(page), 'आप दूसरे tab या page पर गए थे, इसलिए जवाब बीच में रुक गया।', 'and the page says why');
    await t.shot('tutor-left');
    await t.go('#m-p1m1-steps');
    await t.go(TAB);
    await page.locator('.msg.ai').waitFor();
    t.eq(await page.locator('.msg-acts .chip').allTextContents(), ['अधूरा'], 'the mark stays');
    t.eq(await status(page), '', 'the line was for one time');
    t.eq((await turns(page)).map((x) => [x.role, !!x.cut]), [['user', false], ['assistant', true]], 'the turn itself carries the mark');
    t.eq(await calls(page), 2, 'one call per click');
  },
}, {
  // A new version of the site reloads the open page in the middle of a conversation: the host hands the session back.
  name: 'tutor-new-version',
  claude: host(`return { text: 'पूरा', truncated: false };`, `hot: { data: { session: { tutor: { mid: 'p1m1', turns: [
    { role: 'user', content: 'क' }, { role: 'assistant', content: 'आधा', cut: true }, { role: 'user', content: 'ख' }, { role: 'assistant', content: 'पूरा' }] } } }, snapshot(fn) { window.__snap = fn; } },`),
  async run(page, t) {
    await t.go(TAB);
    await page.locator('.msg.ai').first().waitFor();
    t.eq(await page.locator('.msg-acts').evaluateAll((l) => l.map((x) => (x.querySelector('.chip') || {}).textContent || '')), ['अधूरा', ''], 'the reply that broke off is still marked, the other is not');
    await ask(page);
    await page.locator('.msg-acts').nth(2).waitFor();
    t.eq(await page.evaluate(() => window.__calls[0].input.slice(1).map((x) => Object.keys(x).join())), Array(5).fill('role,content'), 'the mark is not sent to the tutor');
    t.eq(await page.evaluate(() => window.__snap().session.tutor.turns.map((x) => !!x.cut)), [false, true, false, false, false, false], 'and is in the next snapshot');
  },
}, {
  // A pasted error is the main use of the tab: on a phone the reply has to be on the screen too.
  name: 'tutor-traceback',
  viewport: { width: 390, height: 800 },
  claude: host(`await wait(1200); return { text: 'पहले आप बताइए: कौन-सा नाम Python को नहीं मिला?\\n\\nवह cell इस बार चली थी या नहीं?', truncated: false };`),
  async run(page, t) {
    /** Is all of `sel` between the top bar and the bottom bar (which a wide screen does not have)? */
    const seen = (sel) => page.evaluate((s) => {
      const box = (q) => document.querySelector(q).getBoundingClientRect();
      const [el, top, bottom] = [s, '.topbar', '.tabs-bottom'].map(box);
      return el.height > 0 && el.top >= top.bottom && el.bottom <= (bottom.height ? bottom.top : innerHeight);
    }, sel);
    const still = () => page.waitForFunction(() => { const y = window.scrollY; const same = window.__y === y; window.__y = y; return same; }, null, { polling: 150 });
    for (const [width, height, text] of [[390, 800, TRACEBACK], [390, 800, Array(3).fill(TRACEBACK).join('\n')], [1280, 800, TRACEBACK]]) {
      const at = `${text.split('\n').length} lines at ${width}x${height}`;
      await page.setViewportSize({ width, height });
      await t.go('#roadmap');
      await page.evaluate(() => import('./js/core.js').then((c) => { delete c.session.tutor; }));
      await t.go(TAB);
      await page.fill('#tu-input', text);
      // As the learner has it: the button just above the bottom bar.
      await page.evaluate(() => window.scrollBy({ top: document.querySelector('#tu-send').getBoundingClientRect().bottom - (innerHeight - 110), behavior: 'instant' }));
      await page.click('#tu-send');
      await still();
      t.eq(await page.locator('.msg.ai').textContent(), 'गुरु सोच रहे हैं…', `${at}: still waiting`);
      for (const sel of ['.msg.me', '.msg.ai', '#tu-stop']) t.ok(await seen(sel), `${at}: ${sel} is on the screen while the tutor thinks`);
      await page.locator('.msg-acts').waitFor();
      t.ok(await seen('.msg.ai'), `${at}: the reply is on the screen`);
      t.eq(await page.locator('.msg.me').getAttribute('tabindex'), '0', `${at}: the keyboard can scroll the question`);
      await page.focus('.msg.me');
      await page.keyboard.press('End');
      await page.waitForFunction(() => { const q = document.querySelector('.msg.me'); return q.scrollTop > 0 && q.scrollTop + q.clientHeight >= q.scrollHeight - 1; });
      if (text === TRACEBACK) await t.shot(`tutor-traceback-${width}`);
    }
  },
},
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
