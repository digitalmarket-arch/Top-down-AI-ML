// The module quiz: a whole attempt, the delayed repeat, a question with code, and an attempt that outlives a new version.
const fs = require('fs');
const path = require('path');

const m = JSON.parse(fs.readFileSync(path.join(__dirname, '../../../site/data/modules/p1m1.json'), 'utf8'));
const total = m.quiz.length;
const mcqs = m.quiz.filter((q) => q.type === 'mcq');
const firstMcq = mcqs[0];
const firstNumeric = m.quiz.find((q) => q.type === 'numeric');
const firstExplain = m.quiz.find((q) => q.type === 'explain');
const quizStep = m.stages.flatMap((s) => s.steps).find((s) => s.type === 'quiz').id;

const at = (q) => `.q[data-q="${q.id}"]`;
const mainText = (page) => page.locator('#main').innerText();
const session = (page) => page.evaluate(() => import('./js/core.js').then((c) => JSON.parse(JSON.stringify(c.session))));
const daysAgo = (n) => { // a study day starts at 3 a.m., as in dayKey()
  const d = new Date(Date.now() - 3 * 3600e3);
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const attempts = (...list) => {
  const quiz = {};
  for (const a of list) { const t = Date.now() - a.ago * 864e5; quiz[t] = { u: t, day: daysAgo(a.ago), score: total - a.wrong.length, total, wrong: a.wrong }; }
  return { 'aisadhana:v1:doc:prog-p1m1': { u: Date.now(), quiz } };
};

/** Answer one question and check it. `right: false` gives a wrong answer. */
async function answer(page, q, right = true) {
  const box = page.locator(at(q));
  if (q.type === 'mcq') await box.locator(`.opt[data-i="${right ? q.answer : (q.answer + 1) % q.options.length}"]`).click();
  else if (q.type === 'explain') {
    await box.locator('textarea').fill('मेरे शब्दों में जवाब।');
    await box.getByRole('button', { name: 'नमूना जवाब देखिए' }).click();
    if (right) for (const c of await box.locator('.rubric .check').all()) await c.check();
  } else {
    await box.locator('input, textarea').fill(right ? String(q.answer) : '-12345');
    await box.getByRole('button', { name: 'जाँचिए' }).click();
  }
}

module.exports = [{
  name: 'quiz',
  async run(page, t) {
    await page.emulateMedia({ reducedMotion: 'reduce' }); // no gliding scroll to wait for
    await t.go('#m-p1m1-quiz');
    const why = firstMcq.why.slice(0, 40);
    t.ok(!(await mainText(page)).includes(why), 'the intro does not show a reason');
    t.eq(await page.locator('.q').count(), 0, 'no question before the start');
    await t.shot('quiz-intro');
    await page.click('#qz-start');
    t.eq(await page.locator('.q').count(), total, 'every question is there');

    // Nothing that gives an answer away is in the page before its question is checked.
    const html = await page.locator('#main').textContent();
    for (const q of m.quiz) for (const [what, text] of [['why', q.why], ['model', q.model], ...(q.rubric || []).map((r) => ['rubric', r])]) {
      const part = text && text.split(/[`$*]/).sort((a, b) => b.length - a.length)[0]; // the longest piece without markup
      if (text) t.ok(!html.includes(part), `${q.id}: its ${what} is not in the page yet`);
    }
    t.eq(await page.locator(`${at(firstMcq)} .opt`).evaluateAll((l) => l.map((x) => +x.dataset.i)), [0, 1, 2, 3], 'the first attempt shows the options as written');
    t.ok(await page.locator('#qz-finish').isDisabled(), 'the end is locked');

    // What cannot be read as an answer is asked for again, not marked wrong.
    const num = page.locator(at(firstNumeric));
    for (const [text, about] of [['', 'nothing'], ['अस्सी', 'a word'], ['80 से 20', 'two numbers'], ['1.5 लाख', 'a number in lakh'],
      ...['1.5 lakh', '2 lakhs', '3 lac', '3 LACS', '2 crore', '2 Crores', '2 cr', '5 hazar', '5 hazaar', '5 thousand', '1 million', '80k', '80K'].map((x) => [x, x])]) {
      await num.locator('input').fill(text);
      await num.getByRole('button', { name: 'जाँचिए' }).click();
      t.ok(await num.locator('.hint').innerText(), `${about}: says what to type`);
      t.eq(await num.locator('.why').count(), 0, `${about}: not checked`);
    }

    // An explanation: a cap, a draft, and nothing opens before something is written.
    const exp = page.locator(at(firstExplain));
    await exp.getByRole('button', { name: 'नमूना जवाब देखिए' }).click();
    t.eq(await exp.locator('.rubric').count(), 0, 'an empty explanation does not open the model answer');
    await exp.locator('textarea').fill('क'.repeat(4001));
    t.eq((await exp.locator('textarea').inputValue()).length, 4000, 'the box holds 4,000 characters');
    t.eq((await t.store('prog-p1m1')).explain[firstExplain.id].text.length, 4000, 'the draft is saved with 4,000 characters');

    // The rubric by keyboard: Tab leads to a point, a ring shows which one, Space ticks it.
    await exp.locator('textarea').fill('मेरे शब्दों में जवाब।');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    const ring = () => page.evaluate(() => { const c = getComputedStyle(document.activeElement); return [document.activeElement.className, document.activeElement.checked, c.outlineStyle, c.outlineWidth]; });
    t.eq(await ring(), ['check', false, 'solid', '3px'], 'the focused rubric box has a ring');
    await page.keyboard.press('Space');
    t.eq(await ring(), ['check', true, 'solid', '3px'], 'and keeps it when it is ticked');
    for (const c of await exp.locator('.rubric .check').all()) await c.check();

    // Everything right but the first multiple-choice question. The number is typed in Hindi digits.
    for (const q of m.quiz) {
      if (q === firstNumeric || q === firstExplain) continue;
      await answer(page, q, q !== firstMcq);
      t.eq(await page.evaluate(() => !!document.activeElement.closest('.why')), true, `${q.id}: focus is on the feedback`);
    }
    t.eq(await page.locator(`${at(firstMcq)} .opt[data-s="wrong"]`).getAttribute('data-i'), String((firstMcq.answer + 1) % 4), 'the chosen option is marked wrong');
    t.eq(await page.locator(`${at(firstMcq)} .opt[data-s="right"]`).getAttribute('data-i'), String(firstMcq.answer), 'the right option is marked');
    t.eq(await page.locator(`${at(firstMcq)} .opt:not([disabled])`).count(), 0, 'the options are locked');
    t.eq(await page.locator(`${at(firstMcq)} .why`).getAttribute('data-ok'), '0', 'the feedback says wrong');
    t.ok((await page.locator(at(firstMcq)).innerText()).includes(why), 'the reason appears');
    t.ok(await page.locator('#qz-finish').isDisabled(), 'one question is still open');
    await num.locator('input').fill(String(firstNumeric.answer).replace(/\d/g, (d) => '०१२३४५६७८९'[d]) + ' ' + firstNumeric.unit);
    await page.keyboard.press('Enter');
    t.eq(await num.locator('.why').getAttribute('data-ok'), '1', 'Hindi digits with a unit word are right, and Enter checks');
    await t.shot('quiz-checked');

    await page.click('#qz-finish');
    const score = await page.locator('.score').innerText();
    t.ok(score.includes(String(total - 1)) && score.includes(String(total)), `the score is ${total - 1} of ${total}: ${score}`);
    t.eq(await page.evaluate(() => !!document.activeElement.closest('.score')), true, 'focus is on the score');
    t.ok((await mainText(page)).includes(why), 'the missed question comes with its reason');
    const saved = await t.store('prog-p1m1');
    t.eq(Object.values(saved.quiz).map(({ u, day, ...a }) => a), [{ score: total - 1, total, wrong: [firstMcq.id] }], 'one attempt is saved, flat');
    t.eq(Object.values(saved.quiz)[0].day, daysAgo(0), 'with today as its day');
    t.eq(saved.steps[quizStep].d, 1, 'the quiz step is ticked');
    t.eq((await session(page)).quiz, undefined, 'the attempt in progress is over');

    // One entry in the error log for the missed question.
    await page.click('#qz-log');
    const journal = Object.values((await t.store('journal-' + daysAgo(0).slice(0, 7))).entries);
    t.eq(journal.map((e) => [e.kind, e.mod]), [['error', 'p1m1']], 'one error entry');
    t.ok(journal[0].text.includes('का क्या मतलब है') && journal[0].cause.includes(firstMcq.options[firstMcq.answer]), 'it names the question and the right answer');
    t.eq(await page.locator('#qz-log').count(), 0, 'it cannot be written twice');
    const said = page.locator('.score ~ .row [role="status"]');
    t.eq([await said.innerText(), await page.locator('.toast').count()], ['Error log में लिख दिया।', 0], 'the row says so, and no toast covers it');
    t.eq(await page.evaluate(() => document.activeElement.getAttribute('href')), '#journal', 'focus is on the link that took its place');
    t.eq(await page.locator('#qz-next').count(), 0, 'with a mistake left there is no line on what comes next');
    await t.shot('quiz-result');

    // The link of a missed question ends at its concept.
    t.eq(await page.locator('.missed a[data-concept]').first().getAttribute('href'), `#m-p1m1-concepts-${firstMcq.concept}`, 'the link is the address of the concept');
    await page.locator('.missed a[data-concept]').first().click();
    await page.waitForFunction((id) => { const c = document.querySelector(`.concept[id="c-${id}"]`); return c && Math.abs(c.getBoundingClientRect().top) < 120; }, firstMcq.concept);
    t.ok(true, 'the concept of the first missed question is at the top of the screen');

    // Coming back brings the result again, and nothing is saved a second time.
    await page.goBack();
    await page.waitForSelector('.score');
    t.eq(await page.locator('.score').innerText(), score, 'the result is still there after its concept was read');
    t.ok((await page.locator('.missed').innerText()).includes(why), 'with the missed question and its reason');
    t.eq([await page.locator('#qz-log').count(), await page.locator('.row a[href="#journal"]').count()], [0, 1], 'the error log is known to be written');
    t.eq(Object.keys((await t.store('prog-p1m1')).quiz).length, 1, 'still one attempt');

    await page.reload();
    await t.go('#m-p1m1-quiz');
    t.eq(await page.locator('.attempts li').count(), 1, 'the intro lists one earlier attempt');
    t.ok((await page.locator('.attempts li').innerText()).includes(`${total - 1}/${total}`), 'with its score');
    t.eq(await page.locator('.quiz-intro .note').count(), 0, 'no repeat is due on the same day');

    // A second attempt: other order, an empty box, and it survives a look at another tab.
    await page.click('#qz-start');
    const order = await page.locator(`${at(firstMcq)} .opt`).evaluateAll((l) => l.map((x) => +x.dataset.i));
    t.ok(order.join() !== '0,1,2,3', 'the options of a second attempt are mixed');
    t.eq([...order].sort(), [0, 1, 2, 3], 'and all there');
    t.eq(await page.locator(`${at(firstExplain)} textarea`).inputValue(), '', 'the explanation of the last attempt is not shown');
    await page.locator(`${at(firstExplain)} textarea`).fill('नया जवाब');
    await answer(page, mcqs[0]);
    await answer(page, mcqs[1], false);
    await t.go('#m-p1m1-steps');
    await t.go('#m-p1m1-quiz');
    t.eq(await page.locator('.q .why').count(), 2, 'both questions are still checked');
    t.eq(await page.locator(`${at(mcqs[0])} .why`).getAttribute('data-ok'), '1', 'the first as right');
    t.eq(await page.locator(`${at(mcqs[1])} .why`).getAttribute('data-ok'), '0', 'the second as wrong');
    t.eq(await page.locator(`${at(firstMcq)} .opt`).evaluateAll((l) => l.map((x) => +x.dataset.i)), order, 'in the same order');
    t.eq(await page.locator(`${at(firstExplain)} textarea`).inputValue(), 'नया जवाब', 'the draft of this attempt is back');
    t.eq((await session(page)).quiz.mid, 'p1m1', 'it is kept in session.quiz');
  },
}, {
  // The repeat a week later, and a result under 70%.
  name: 'quiz-repeat',
  state: attempts({ ago: 8, wrong: [firstMcq.id] }),
  viewport: { width: 390, height: 844 },
  async run(page, t) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await t.go('#m-p1m1-quiz');
    t.eq(await page.locator('.quiz-intro .note').count(), 1, 'the repeat is announced');
    await t.shot('quiz-due');
    await page.click('#qz-start');
    for (const q of m.quiz) await answer(page, q, q.type !== 'mcq');
    const reads = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    t.eq(reads, 0, 'no sideways scroll on a phone');
    await page.click('#qz-finish');
    t.eq((await page.locator('.score b').innerText()).trim(), `${total - mcqs.length}/${total}`, 'the score');
    t.eq(await page.locator('.missed').count(), mcqs.length, 'every missed question is listed');
    t.ok(await page.locator('#qz-read a[data-concept]').count() > 1, 'under 70% the concepts to read again are named');
    const kept = Object.values((await t.store('prog-p1m1')).quiz);
    t.eq(kept.length, 2, 'two attempts are kept');
    await t.shot('quiz-under-70');
    // Reading first and writing the error log afterwards is the natural order: the result waits for it.
    await page.locator('#qz-read a[data-concept]').first().click();
    await page.waitForSelector('.concept');
    await t.go('#today');
    await t.go('#m-p1m1-quiz');
    t.eq([await page.locator('.score').count(), await page.locator('.missed').count(), await page.locator('#qz-log').count()], [1, mcqs.length, 1], 'the result, its missed questions and the log button are back');
    await page.click('#qz-log');
    t.eq(Object.values((await t.store('journal-' + daysAgo(0).slice(0, 7))).entries).length, mcqs.length, 'one entry for each missed question');
    await page.click('#qz-again');
    t.eq(await page.locator('.q').count(), total, 'a new attempt starts');
    t.eq((await session(page)).quiz, { mid: 'p1m1', n: 2, done: {} }, 'as attempt number 2, counted from 0');
    await t.go('#m-p1m1-cards');
    await page.reload();
    await t.go('#m-p1m1-quiz');
    t.eq(await page.locator('.quiz-intro .note').count(), 0, 'the repeat is done');
    t.eq(await page.locator('.score').count(), 0, 'and a new start of the page begins with the intro');
  },
}, {
  // The kept result gives way to the intro when it no longer says what is true.
  name: 'quiz-result-over',
  async run(page, t) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.clock.install();
    const pass = async () => { for (const q of m.quiz) await answer(page, q, q !== firstMcq); await page.click('#qz-finish'); };
    const back = async () => { await t.go('#m-p1m1-steps'); await t.go('#m-p1m1-quiz'); return [await page.locator('.score').count(), await page.locator('.quiz-intro .note').count()]; };
    await t.go('#m-p1m1-quiz');
    await page.click('#qz-start');
    await pass();
    t.eq(await back(), [1, 0], 'the result is kept');
    await page.clock.fastForward(7 * 864e5);
    t.eq(await back(), [0, 1], 'a week later the page is still open: the repeat is announced instead');
    await page.click('#qz-start');
    await pass();
    t.eq(await back(), [1, 0], 'the result of the repeat is kept');
    await page.evaluate(() => import('./js/store.js').then((s) => s.wipeAll()));
    t.eq(await back(), [0, 0], 'after everything was erased the quiz starts from nothing');
  },
}, {
  // No module file has a question with code yet that this flow could rely on, so one is put into the answer of the server.
  name: 'quiz-code',
  async run(page, t) {
    const predict = { id: 'q90', type: 'predict', q: 'यह code क्या छापेगा?', code: 'nums = [3, 5]\nfor n in nums:\n    print(n * 2)', answer: '6\n10', why: '`print` हर चक्कर में एक line छापता है: $3 \\times 2 = 6$, फिर $5 \\times 2 = 10$, यानी $100\\%$।' };
    const twin = { ...predict, id: 'q91', answer: '[6, 10]', code: 'print([n * 2 for n in [3, 5]])' };
    await page.route('**/data/modules/p1m1.json', (r) => r.fulfill({ json: { ...m, quiz: [predict, twin, ...m.quiz.slice(0, 1)] } }));
    await t.go('#m-p1m1-quiz');
    await page.click('#qz-start');
    t.eq(await page.locator(`${at(predict)} .codewrap pre`).innerText(), predict.code, 'the code is set as code');
    await page.locator(`${at(predict)} textarea`).fill('6 \n10\n');
    await page.locator(at(predict)).getByRole('button', { name: 'जाँचिए' }).click();
    t.eq(await page.locator(`${at(predict)} .why`).getAttribute('data-ok'), '1', 'two printed lines, with a space nobody sees');
    await page.waitForSelector(`${at(predict)} .why .katex`);
    t.ok(true, 'maths in the reason is drawn');
    await page.locator(`${at(twin)} textarea`).fill('[6,10]');
    await page.locator(at(twin)).getByRole('button', { name: 'जाँचिए' }).click();
    t.eq(await page.locator(`${at(twin)} .why`).getAttribute('data-ok'), '0', 'a missing space is a different output');
    t.ok((await page.locator(`${at(twin)} .why`).innerText()).includes('[6, 10]'), 'the right output is shown');
    await t.shot('quiz-code');
    await answer(page, firstMcq);
    await page.click('#qz-finish');
    t.eq(await page.locator('#qz-read a').getAttribute('href'), '#m-p1m1-concepts', 'under 70% with no known concept: the whole concepts tab');
    await page.click('#qz-log');
    const [entry] = Object.values((await t.store('journal-' + daysAgo(0).slice(0, 7))).entries);
    t.ok(entry.text.includes(twin.code) && entry.text.includes('[6,10]'), 'the error log has the code and the answer given');
    t.ok(entry.cause.includes('[6, 10]') && entry.cause.includes('3 × 2 = 6') && entry.cause.includes('यानी 100%') && !/[$`\\]/.test(entry.cause), 'and the reason as plain text');

    // One missed question has a concept, the other has none: the short list says that it is not everything.
    await page.click('#qz-again');
    t.eq(await page.locator('.q[data-q]').count(), 3, 'a new attempt takes the place of the result');
    await answer(page, predict);
    await answer(page, twin, false);
    await answer(page, firstMcq, false);
    await page.click('#qz-finish');
    const reads = (where) => page.locator(`${where} a`).evaluateAll((l) => l.map((a) => a.dataset.concept || a.textContent));
    const both = [firstMcq.concept, 'इस module के बाक़ी concepts'];
    t.eq(await reads('#qz-read'), both, 'under 70%: the known concept and the rest of the tab');
    await t.shot('quiz-some-concepts');
    await page.reload();
    await t.go('#m-p1m1-quiz');
    t.eq(await reads('.quiz-intro'), both, 'the intro names the same');
  },
}, {
  // A new version was published in the middle of an attempt: the host hands the session back.
  name: 'quiz-new-version',
  claude: `window.claude = { use: () => Promise.resolve(null), hot: { data: { hash: '#m-p1m1-quiz', session: { quiz: { mid: 'p1m1', n: 1, done: {
    ${firstMcq.id}: { v: ${firstMcq.answer}, ok: true }, q999: { v: 1, ok: true } } } } }, snapshot(fn) { window.__snap = fn; } } };`,
  async run(page, t) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await t.go('#m-p1m1-quiz');
    t.eq(await page.locator('.q .why').count(), 1, 'the checked question is still checked; one that no longer exists is ignored');
    for (const q of m.quiz.slice(1)) await answer(page, q);
    await page.click('#qz-finish');
    t.eq((await page.locator('.score b').innerText()).trim(), `${total}/${total}`, 'the score counts the questions of this version');
    t.eq(await page.locator('.missed, #qz-log').count(), 0, 'nothing missed, nothing to log');
    t.eq(await page.locator('#qz-next').innerText(), 'Quiz वाले कदम पर tick लग गया है। अब बाक़ी कदम देखिए।', 'the way on is named');
    t.eq(await page.locator('#qz-next a').getAttribute('href'), '#m-p1m1-steps', 'and linked');
    await t.shot('quiz-all-right');
    // The same with nothing left to do in the module.
    const all = m.stages.flatMap((s) => s.steps).map((s) => s.id);
    await page.evaluate((ids) => import('./js/course.js').then((c) => ids.forEach((id) => c.setStep('p1m1', id, true))), all);
    await t.go('#m-p1m1-about');
    await t.go('#m-p1m1-quiz');
    t.eq(await page.locator('#qz-next').innerText(), 'Quiz वाले कदम पर tick लग गया है। इस module के सारे कदम पूरे हो गए; अब आज का काम देखिए।', 'no step is left');
    t.eq(await page.locator('#qz-next a').getAttribute('href'), '#today', 'and the link leads on');
    t.eq(await page.evaluate(() => window.__snap().session.quiz), undefined, 'the next snapshot has no attempt');
  },
}, {
  // Two explanations: the count of ticks, the reminder beside the end button, and a missed one on the result page.
  name: 'quiz-explain',
  viewport: { width: 390, height: 844 },
  async run(page, t) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const [a, b] = m.quiz.filter((q) => q.type === 'explain');
    const [na, nb] = [a, b].map((q) => m.quiz.indexOf(q) + 1);
    const verdict = (q) => page.locator(`${at(q)} .verdict`).innerText();
    const left = page.locator('#qz-unticked');
    await t.go('#m-p1m1-quiz');
    await page.click('#qz-start');
    t.ok(await left.isHidden(), 'nothing to remind of before an explanation is opened');
    for (const q of m.quiz) if (q !== a && q !== b) await answer(page, q);
    await answer(page, a, false);
    t.eq(await verdict(a), 'अभी कोई tick नहीं लगा। आधी से ज़्यादा बातें आ जाएँ, तो जवाब सही गिना जाता है।', 'no tick yet');
    t.eq(await left.innerText(), `सवाल ${na} में tick लगाना बाक़ी है। बिना tick के वह ग़लत गिना जाएगा।`, 'one question without a tick');
    await answer(page, b, false);
    t.eq(await left.innerText(), `सवाल ${na} और ${nb} में tick लगाना बाक़ी है। बिना tick के वे ग़लत गिने जाएँगे।`, 'two questions without a tick');
    await t.shot('quiz-unticked');
    await t.go('#m-p1m1-steps');
    await t.go('#m-p1m1-quiz');
    t.eq(await left.isVisible(), true, 'the line is there again after a tab change');
    // The count is read aloud whenever it is written: a tick that leaves it as it was must not write it again.
    await page.evaluate(() => {
      window.__counts = [];
      const line = document.querySelector('.qend [aria-live]');
      new MutationObserver(() => window.__counts.push(line.textContent)).observe(line, { childList: true, characterData: true, subtree: true });
    });
    await page.locator(`${at(a)} .check`).first().check();
    t.eq(await page.evaluate(() => window.__counts), [], 'the count of checked questions is not said again after a tick');
    t.eq(await verdict(a), `${a.rubric.length} में से 1 बात आई। आधी से ज़्यादा बातें आ जाएँ, तो जवाब सही गिना जाता है।`, 'one point');
    t.eq(await left.innerText(), `सवाल ${nb} में tick लगाना बाक़ी है। बिना tick के वह ग़लत गिना जाएगा।`, 'only the other one is left');
    await page.locator(`${at(a)} .check`).nth(1).check();
    t.ok((await verdict(a)).startsWith(`${a.rubric.length} में से 2 बातें आईं। `), 'two points');
    for (const c of await page.locator(`${at(b)} .check`).all()) await c.check();
    t.ok(await left.isHidden(), 'the line goes when every explanation has a tick');
    for (const c of await page.locator(`${at(b)} .check`).all()) await c.uncheck();
    t.ok(await left.isVisible() && await page.locator('#qz-finish').isEnabled(), 'the button works all the same');
    await page.click('#qz-finish');

    const missed = page.locator('.missed').last();
    const text = await missed.innerText();
    t.ok(text.includes('आपका जवाब: मेरे शब्दों में जवाब।'), 'the missed explanation shows what the learner wrote');
    t.eq(await missed.locator('h3').innerText(), 'एक अच्छा जवाब ऐसा हो सकता है', 'and a good answer under the heading used before');
    const piece = b.model.split(/[`$*\n[\]]/).sort((x, y) => y.length - x.length)[0].trim();
    t.ok(text.includes(piece), 'with its text');
    t.eq(await missed.locator('ul').first().locator('li').count(), b.rubric.length, 'and every point that was left out');
    await t.shot('quiz-missed-explain');
  },
}, {
  // The account's copy arrives while the intro is open, in the middle of a press on the start button.
  name: 'quiz-intro-sync',
  async run(page, t) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await t.go('#m-p1m1-quiz');
    const saved = attempts({ ago: 8, wrong: [firstMcq.id] })['aisadhana:v1:doc:prog-p1m1'];
    await page.evaluate(() => { window.__start = document.getElementById('qz-start'); window.__start.focus(); });
    await page.hover('#qz-start');
    await page.mouse.down();
    await page.evaluate((doc) => import('./js/store.js').then((s) => s.adopt('prog-p1m1', doc)), saved);
    t.eq([await page.locator('.attempts li').count(), await page.locator('.quiz-intro .note').count()], [1, 1], 'the earlier attempt and the repeat show');
    t.eq(await page.locator('#qz-start').innerText(), 'Quiz फिर से शुरू कीजिए', 'and the button says so');
    t.eq(await page.evaluate(() => [window.__start === document.getElementById('qz-start'), document.activeElement === window.__start]), [true, true], 'it is the same button, and keeps the focus');
    await page.mouse.up();
    await page.locator('.q').first().waitFor();
    t.eq((await session(page)).quiz.n, 1, 'the press that was under way starts the attempt, as the second one');
  },
}, {
  // On a narrow screen used with a keyboard, no control of a question or of the result takes the focus behind one of the two bars.
  name: 'quiz-keyboard-narrow',
  viewport: { width: 390, height: 640 },
  async run(page, t) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await t.go('#m-p1m1-quiz');
    await page.click('#qz-start');
    let ids = []; // the controls that the last run came past
    const hidden = async (key) => {
      const bad = [];
      const seen = new Set();
      ids = [];
      for (let i = 0; i < 60; i++) {
        await page.keyboard.press(key);
        const at = await page.evaluate(() => {
          const el = document.activeElement;
          if (!el.closest('#main .mbody')) return null;
          const bar = (s) => document.querySelector(s).getBoundingClientRect();
          const r = el.getBoundingClientRect();
          return { q: (el.closest('.q') || { dataset: {} }).dataset.q || 'end', what: el.id || el.textContent.slice(0, 20) || el.tagName, top: Math.round(r.top - bar('.topbar').bottom), bottom: Math.round(bar('.tabs-bottom').top - r.bottom) };
        });
        if (!at) break;
        seen.add(at.q);
        ids.push(at.what);
        if (at.top < 0 || at.bottom < 0) bad.push(at);
      }
      return [seen.size, bad];
    };
    t.eq(await hidden('Tab'), [total, []], 'every question, going down');
    await page.locator(`${at(m.quiz[total - 1])} button`).last().focus();
    const [, up] = await hidden('Shift+Tab');
    t.eq(up, [], 'and going up');

    // The result page of the same attempt, at the sizes where its two buttons used to go under the bar.
    for (const q of m.quiz) await answer(page, q, q !== firstMcq);
    await page.click('#qz-finish');
    for (const [width, height] of [[390, 640], [320, 568], [844, 390]]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await page.locator('.score').evaluate((el) => el.focus({ preventScroll: true }));
      const [, bad] = await hidden('Tab');
      t.ok(ids.includes('qz-log') && ids.includes('qz-again'), `${width}x${height}: the keyboard comes past both buttons of the result`);
      t.eq(bad, [], `${width}x${height}: and nothing on the result page is behind a bar`);
    }
  },
}];
