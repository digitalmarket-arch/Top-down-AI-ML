// The quiz tab of a module: the start, one attempt with feedback after every question, and the result.
// The attempt in progress lives in `session.quiz`, so another tab of the module or a new published version does not lose it.
import { h, clear, $, bus, session, dayKey, fmtDate, toast } from '../core.js';
import { quizAttempts, addQuizAttempt, quizDue, explainDraft, setExplain, setStep, saveEntry } from '../course.js';
import { peek } from '../store.js';
import { md, inline, codeBlock } from '../md.js';
import { parseNumber, gradeNumeric, normOutput, gradePredict, gradeExplain, optionOrder } from '../quizlogic.js';

const EXPLAIN_MAX = 4000;
const PASS = 0.7; // under this the concepts to read again are named before the repeat

/**
 * The attempt finished last: { mid, t, done, logged }. It lives as long as the open page and is not stored, so that a
 * learner who follows a link of the result can come back to it.
 */
let finished = null;

// ---------- text helpers ----------

/** Mini-markdown as plain text, for the diary, which shows entries as they were typed. */
const plain = (text) => String(text)
  .replace(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g, '$1').replace(/\[([^\]]+)\]\(res:[a-z0-9-]+\)/g, '$1')
  .replace(/\\times\b/g, '×').replace(/\\approx\b/g, '≈').replace(/\\cdot\b/g, '·').replace(/\\d?frac\{([^{}]+)\}\{([^{}]+)\}/g, '$1/$2')
  .replace(/\*\*(?=\S)(.+?)\*\*/g, '$1').replace(/```\w*\n?|[`$]/g, '');

/** An option is a button, so a glossary term or a link inside it becomes plain text. */
function optionText(text) {
  const el = inline(text, h('span'));
  for (const x of el.querySelectorAll('button, a')) x.replaceWith(x.textContent);
  return el;
}

const numberText = (n) => n.toLocaleString('en-IN', { maximumFractionDigits: 12, useGrouping: Math.abs(n) >= 10000 });
const withUnit = (q) => (q.unit === '₹' ? `₹${numberText(q.answer)}` : numberText(q.answer) + (q.unit ? ` ${q.unit}` : ''));

/** Why a typed answer cannot be checked yet, or '' when it can. */
function inputProblem(q, text) {
  if (!text.trim()) return 'पहले अपना जवाब लिखिए। पक्का न हो, तो भी अंदाज़ा लिखिए।';
  if (q.type !== 'numeric') return '';
  if (parseNumber(text) === null) return 'यहाँ एक ही संख्या लिखिए, अंकों में। जैसे 80, 0.25 या 1,50,000।';
  const word = (/लाख|करोड़|हज़ार|हजार/.exec(text.normalize('NFC')) || [])[0]; // "1.5 लाख" would be read as 1.5
  return word && !(q.unit || '').includes(word) ? 'पूरी संख्या अंकों में लिखिए। जैसे 1.5 लाख की जगह 1,50,000।' : '';
}

// ---------- which concepts a question belongs to ----------

/**
 * A question may name its concept (`concept: 'c5'`, as cards do). Where it does not, these are the module's concepts
 * whose term stands in the question; if none does, those in its right answer, its reason or its rubric.
 */
function conceptsOf(m, q) {
  if (q.concept) return m.concepts.filter((c) => c.id === q.concept);
  const words = (s) => ` ${plain(s).toLowerCase().replace(/[_-]+/g, ' ')} `;
  const named = (text) => m.concepts.filter((c) => new RegExp(`[^a-z0-9]${words(c.term.replace(/\s*\([^)]*\)$/, '')).trim().replace(/[^a-z0-9\u0900-\u097f ]/g, '\\$&')}(?:s|es)?[^a-z0-9]`).test(words(text)));
  const inQuestion = named(q.q);
  return inQuestion.length ? inQuestion : named([q.type === 'mcq' ? q.options[q.answer] : '', q.why || '', ...(q.rubric || [])].join(' '));
}

/** A link to the concepts tab that also scrolls to the concept once the tab is drawn (a route cannot name it). */
function conceptLink(m, c) {
  const go = (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return; // opened somewhere else
    const drawn = new MutationObserver(() => {
      drawn.disconnect();
      requestAnimationFrame(() => { const el = document.getElementById(`c-${c.id}`); if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' }); });
    });
    drawn.observe($('#main'), { childList: true });
  };
  return h('a', { href: `#m-${m.id}-concepts`, 'data-concept': c.id, text: c.term, onclick: go });
}
const conceptLinks = (m, questions) => {
  const found = new Set(questions.flatMap((q) => conceptsOf(m, q)));
  return m.concepts.filter((c) => found.has(c)).map((c, i) => [i ? ', ' : '', conceptLink(m, c)]);
};
/** What to read again after these questions went wrong: their concepts, and the whole tab for those whose concept is not known. */
const toRead = (m, questions) => {
  const links = conceptLinks(m, questions);
  const tab = (text) => h('a', { href: `#m-${m.id}-concepts`, text });
  if (!links.length) return tab('इस module के concepts');
  return questions.every((q) => conceptsOf(m, q).length) ? links : [links, ' और ', tab('इस module के बाक़ी concepts')];
};

// ---------- the view ----------

export function renderQuiz(body, m) {
  let onIntro = false;
  const attempt = () => (session.quiz && session.quiz.mid === m.id ? session.quiz : null);
  /** The kept result, unless its attempt has been erased since or the quiz is due again. */
  const result = () => {
    const due = quizDue(m.id);
    const stands = finished && finished.mid === m.id && quizAttempts(m.id).some((a) => a.t === finished.t) && !(due && due.due <= dayKey());
    return stands ? finished : null;
  };

  /** After the learner's own action: put the focus and the screen on what that action brought. */
  const show = (el, block = 'nearest') => { el.focus({ preventScroll: true }); el.scrollIntoView({ block }); };

  function start() {
    finished = null;
    session.quiz = { mid: m.id, n: quizAttempts(m.id).length, done: {} };
    drawQuestions();
    show($('.q', body), 'start');
  }

  // ---------- before an attempt ----------
  function drawIntro() {
    onIntro = true;
    const past = quizAttempts(m.id).reverse();
    const due = quizDue(m.id);
    const last = past.length ? m.quiz.filter((q) => (past[0].wrong || []).includes(q.id)) : [];
    clear(body).append(h('div', { class: 'quiz-intro' },
      due && due.due <= dayKey() ? h('div', { class: 'note' }, h('b', { text: 'इस quiz को दोहराने का दिन आ गया है। ' }), 'पहली बार के एक हफ़्ते बाद दोबारा करने से पता चलता है कि कौन-सी बात सच में याद रही।') : null,
      h('h2', { text: `${m.quiz.length} सवाल` }),
      h('p', null, h('b', { text: 'पहले बिना notes और बिना AI के।' }), ' याद करने की कोशिश से ही बात टिकती है, चाहे जवाब ग़लत निकले।'),
      h('p', { class: 'muted', text: 'हर सवाल को वहीं जाँचिए और कारण पढ़िए। जाँचने के बाद जवाब बदला नहीं जा सकता। आख़िर में नतीजा दिखेगा।' }),
      h('p', null, h('button', { class: 'btn primary', type: 'button', id: 'qz-start', text: past.length ? 'Quiz फिर से शुरू कीजिए' : 'Quiz शुरू कीजिए', onclick: start })),
      past.length ? h('section', null,
        h('h3', { class: 'sub', text: 'पहले के नतीजे' }),
        h('ul', { class: 'attempts num' }, past.map((a) => h('li', { text: `${fmtDate(a.day || dayKey(a.t))}: ${a.score}/${a.total}` }))),
        last.length ? h('p', { class: 'small' }, 'पिछली बार इनसे जुड़े सवालों में चूक हुई थी: ', toRead(m, last)) : null,
        due && due.due > dayKey() ? h('p', { class: 'small muted', text: `यही quiz ${fmtDate(due.due)} को Revision में लौटेगा।` }) : null) : null));
  }

  // ---------- an attempt ----------
  const checked = () => m.quiz.filter((q) => attempt().done[q.id]).length;

  function drawQuestions() {
    onIntro = false;
    const finish = h('button', { class: 'btn primary', type: 'button', id: 'qz-finish', text: 'नतीजा देखिए', onclick: complete });
    const count = h('p', { class: 'muted num', 'aria-live': 'polite' });
    const update = () => {
      const n = checked();
      finish.disabled = n < m.quiz.length;
      count.textContent = n < m.quiz.length ? `${n}/${m.quiz.length} सवाल जाँचे। सब जाँचने पर नतीजा खुलेगा।` : 'सारे सवाल जाँच लिए।';
    };
    clear(body).append(
      h('div', { class: 'qlist' }, m.quiz.map((q, i) => question(q, i, update))),
      h('div', { class: 'row qend' }, finish, count));
    update();
  }

  /** One question. It is drawn once open and, when it has been checked, once more with its feedback. */
  function question(q, i, update) {
    const el = h('article', { class: 'q', 'data-q': q.id, tabindex: '-1', 'aria-labelledby': `qn-${q.id}` });
    const draw = () => clear(el).append(...questionHead(q, i, `qn-${q.id}`), ...PARTS[q.type](q, attempt().done[q.id], check));
    const check = (result) => {
      attempt().done[q.id] = result;
      draw();
      update();
      show($('.why', el));
    };
    draw();
    return el;
  }
  const questionHead = (q, i, id) => [
    h('p', { class: 'qn', id, text: `सवाल ${i + 1}/${m.quiz.length}` }),
    md(q.q, 'qt md'),
    ...(q.code ? [codeBlock(q.code, 'python')] : [])];

  // Each type draws its open state (`d` is undefined) and its checked state (`d` is what was saved for it).
  const PARTS = { mcq, numeric: typed, predict: typed, explain };

  function mcq(q, d, check) {
    const options = optionOrder(q.options.length, attempt().n).map((k, i) => {
      const right = k === q.answer;
      const chosen = d && d.v === k;
      const state = d && (right ? 'right' : chosen ? 'wrong' : null);
      return h('button', { class: 'opt', type: 'button', 'data-i': k, 'data-s': state || null, disabled: !!d, onclick: () => check({ v: k, ok: right }) },
        h('span', { class: 'l', 'aria-hidden': state ? 'true' : null, text: state ? (right ? '✓' : '✗') : 'ABCDEFGH'[i] }),
        h('span', null, optionText(q.options[k]), state ? h('small', { text: right ? (chosen ? 'आपका जवाब, सही' : 'सही जवाब') : 'आपका जवाब' }) : null));
    });
    return [h('div', { class: 'opts', role: 'group', 'aria-label': 'विकल्प' }, options), d ? feedback(q, d) : null].filter(Boolean);
  }

  /** A checked answer as it was typed; printed output starts on its own line, so that its lines stay under each other. */
  const TYPED = { explain: 'txt', numeric: 'txt mono', predict: 'txt mono out' };
  const mine = (q, d) => h('p', { class: 'mine' }, h('span', { class: 'muted', text: 'आपका जवाब: ' }), h('span', { class: TYPED[q.type], text: q.type === 'predict' ? normOutput(d.v) : d.v.trim() }));

  function typed(q, d, check) {
    if (d) return [mine(q, d), feedback(q, d)];
    const numeric = q.type === 'numeric';
    const props = { id: `qz-${q.id}`, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false' };
    const input = numeric ? h('input', { type: 'text', maxlength: '60', ...props }) : h('textarea', { rows: '3', maxlength: '1000', ...props });
    const hint = h('p', { class: 'hint', role: 'status' });
    const submit = (e) => {
      e.preventDefault();
      const problem = inputProblem(q, input.value);
      hint.textContent = problem;
      if (problem) { input.focus(); return; }
      check({ v: input.value, ok: (numeric ? gradeNumeric : gradePredict)(q, input.value) });
    };
    return [
      h('form', { class: 'ans', onsubmit: submit },
        h('label', { for: input.id, text: numeric ? 'आपका जवाब' : 'आपका अंदाज़ा: output जैसा छपेगा, ठीक वैसा लिखिए' }),
        h('div', { class: 'ans-row' }, q.unit === '₹' ? h('span', { text: '₹' }) : null, input, q.unit && q.unit !== '₹' ? h('span', { text: q.unit }) : null, h('button', { class: 'btn', type: 'submit', text: 'जाँचिए' }))),
      hint];
  }

  function explain(q, d, check) {
    if (d) return [mine(q, d), selfCheck(q, d)];
    const hint = h('p', { class: 'hint', role: 'status' });
    const box = h('textarea', { id: `qz-${q.id}`, rows: '6', maxlength: String(EXPLAIN_MAX), value: draft(q), oninput: () => {
      const cut = box.value.length > EXPLAIN_MAX; // `maxlength` holds back typing and pasting, but not every tool that fills a field
      if (cut) box.value = box.value.slice(0, EXPLAIN_MAX);
      hint.textContent = box.value.length >= EXPLAIN_MAX ? 'यहाँ 4,000 अक्षर तक ही लिखे जा सकते हैं।' : '';
      setExplain(m.id, q.id, box.value);
    } });
    const open = () => {
      if (!box.value.trim()) { hint.textContent = 'पहले अपने शब्दों में लिखिए, चाहे अधूरा ही हो। उसके बाद मिलाने से फ़र्क़ दिखता है।'; box.focus(); return; }
      check({ v: box.value, ticks: [], ok: false });
    };
    return [
      h('div', { class: 'ans' }, h('label', { for: box.id, text: 'अपने शब्दों में लिखिए' }), box),
      hint,
      h('p', { class: 'after' }, h('button', { class: 'btn', type: 'button', text: 'Model जवाब देखिए', onclick: open }))];
  }
  /** The text of this attempt. What was written for an earlier attempt stays hidden: reading it would answer the question. */
  function draft(q) {
    const saved = (peek('prog-' + m.id) || {}).explain;
    const last = quizAttempts(m.id).at(-1);
    return saved && saved[q.id] && last && saved[q.id].u <= last.t ? '' : explainDraft(m.id, q.id);
  }

  /** The learner marks an explanation: rubric points to tick, then an answer that covers them all. */
  function selfCheck(q, d) {
    const verdict = h('p', { class: 'verdict', 'aria-live': 'polite' });
    const el = h('div', { class: 'why', tabindex: '-1' });
    const judge = () => {
      d.ok = gradeExplain(q, d.ticks);
      if (d.ok) el.dataset.ok = '1'; else delete el.dataset.ok; // too few ticks is not a mistake yet
      verdict.textContent = `${q.rubric.length} में से ${d.ticks.length} बातें आईं। ${d.ok ? 'यह जवाब सही गिना जाएगा।' : 'आधी से ज़्यादा आ जाएँ, तो जवाब सही गिना जाता है।'}`;
    };
    judge();
    el.append(
      h('p', { class: 'lead', text: 'अपना जवाब दोबारा पढ़िए। इनमें से जो बातें उसमें हैं, सिर्फ़ उन पर tick लगाइए।' }),
      h('ul', { class: 'rubric' }, q.rubric.map((point, k) => h('li', null,
        h('input', { type: 'checkbox', class: 'check', id: `qz-${q.id}-${k}`, checked: d.ticks.includes(k), onchange: (e) => {
          d.ticks = e.target.checked ? [...d.ticks, k] : d.ticks.filter((x) => x !== k);
          judge();
        } }),
        inline(point, h('label', { for: `qz-${q.id}-${k}` }))))),
      verdict,
      h('h3', { text: 'एक अच्छा जवाब ऐसा हो सकता है' }),
      md(q.model));
    return el;
  }

  const feedback = (q, d) => h('div', { class: 'why', 'data-ok': d.ok ? '1' : '0', tabindex: '-1' },
    h('p', { class: 'verdict', text: d.ok ? 'सही।' : q.type === 'numeric' ? `सही नहीं। सही जवाब: ${withUnit(q)}` : 'सही नहीं।' }),
    !d.ok && q.type === 'predict' ? rightOutput(q, d) : null,
    md(q.why));
  const rightOutput = (q, d) => {
    const bare = (s) => normOutput(s).replace(/\s/g, '');
    return [h('p', { class: 'lead', text: bare(d.v) === bare(q.answer) ? 'फ़र्क़ सिर्फ़ खाली जगह का है, पर output में वह भी गिनी जाती है। सही output यह है:' : 'सही output यह है:' }), codeBlock(q.answer, 'text')];
  };

  // ---------- after an attempt ----------
  const missedIn = (done) => m.quiz.filter((q) => !done[q.id].ok);

  /** The end of an attempt: save it once, then show it. */
  function complete() {
    const { done } = attempt();
    const wrong = missedIn(done).map((q) => q.id);
    const step = m.stages.flatMap((s) => s.steps).find((s) => s.type === 'quiz');
    delete session.quiz;
    addQuizAttempt(m.id, { score: m.quiz.length - wrong.length, total: m.quiz.length, wrong });
    if (step) setStep(m.id, step.id, true);
    finished = { mid: m.id, t: quizAttempts(m.id).at(-1).t, done, logged: false };
    drawResult();
    show($('.score', body), 'center');
  }

  /** Draws `finished` and saves nothing: it runs again when the learner comes back to the result. */
  function drawResult() {
    const { done } = finished;
    const missed = missedIn(done);
    const total = m.quiz.length;
    const score = total - missed.length;
    const due = quizDue(m.id);
    const top = h('div', { class: 'score', tabindex: '-1' },
      h('b', { text: `${score}/${total}` }),
      h('span', { text: missed.length ? `${total} में से ${score} जवाब सही। ${missed.length === 1 ? 'जहाँ चूक हुई, उसका' : `${missed.length} में चूक हुई; हर एक का`} सही जवाब और कारण नीचे है।` : 'सारे जवाब सही।' }));
    clear(body).append(...[top,
      score / total < PASS ? h('div', { class: 'note', id: 'qz-read' }, h('b', { text: 'Quiz दोहराने से पहले फिर से पढ़िए: ' }), toRead(m, missed)) : null,
      due ? h('p', { class: 'muted', text: `यही quiz ${fmtDate(due.due)} को Revision में लौटेगा, ताकि पता चले कि क्या याद रहा।` }) : null,
      h('div', { class: 'row' },
        missed.length ? logButton(missed) : null,
        h('button', { class: 'btn quiet', type: 'button', id: 'qz-again', text: 'फिर से कीजिए', onclick: start })),
      missed.length ? h('section', { class: 'sec' }, h('h2', { text: 'जहाँ चूक हुई' }), h('div', { class: 'qlist' }, missed.map((q) => missedQuestion(q, done[q.id])))) : null].filter(Boolean));
  }

  function missedQuestion(q, d) {
    const pair = (label, value) => h('p', { class: 'mine' }, h('span', { class: 'muted', text: `${label}: ` }), value);
    const answers = {
      mcq: () => [pair('आपका जवाब', optionText(q.options[d.v])), pair('सही जवाब', optionText(q.options[q.answer]))],
      numeric: () => [mine(q, d), pair('सही जवाब', withUnit(q))],
      predict: () => [mine(q, d), rightOutput(q, d)],
      explain: () => [h('p', { class: 'lead', text: 'ये बातें छूटीं:' }), h('ul', { class: 'md' }, leftOut(q, d).map((r) => inline(r, h('li'))))],
    };
    return h('article', { class: 'q missed' }, questionHead(q, m.quiz.indexOf(q)), answers[q.type](), q.why ? md(q.why) : null,
      h('p', { class: 'read' }, 'फिर से पढ़िए: ', toRead(m, [q])));
  }
  const leftOut = (q, d) => q.rubric.filter((_, k) => !d.ticks.includes(k));

  /** Writes the missed questions to the error log, once: after that it is a link to them. */
  function logButton(missed) {
    const link = h('a', { class: 'btn', href: '#journal', text: 'डायरी में error log देखिए' });
    if (finished.logged) return link;
    const button = h('button', { class: 'btn primary', type: 'button', id: 'qz-log', text: missed.length === 1 ? 'इसे error log में लिखिए' : `ये ${missed.length} ग़लतियाँ error log में लिखिए`, onclick: () => {
      for (const q of missed) saveEntry(logEntry(q, finished.done[q.id]));
      finished.logged = true;
      toast('Error log में लिख दिया।');
      button.replaceWith(link);
      link.focus({ preventScroll: true });
    } });
    return button;
  }
  /** The three fields of an `error` entry: what went wrong, what is right and why, what to do next time. */
  function logEntry(q, d) {
    const mine = q.type === 'mcq' ? `\nमेरा जवाब: ${plain(q.options[d.v])}` : q.type === 'explain' ? '' : `\nमेरा जवाब: ${d.v.trim()}`;
    const right = { mcq: () => `सही जवाब: ${plain(q.options[q.answer])}`, numeric: () => `सही जवाब: ${withUnit(q)}`, predict: () => `सही output:\n${q.answer}`, explain: () => `मेरे जवाब में ये बातें छूटीं:\n${leftOut(q, d).map((r) => `- ${plain(r)}`).join('\n')}` }[q.type]();
    const read = conceptsOf(m, q).map((c) => c.term).join(', ');
    return {
      kind: 'error', mod: m.id,
      text: `Quiz: ${plain(q.q)}${q.code ? `\n${q.code}` : ''}${mine}`,
      cause: right + (q.why ? `\n${plain(q.why)}` : ''),
      fix: read ? `यह concept फिर से पढ़ना है: ${read}` : '',
    };
  }

  if (attempt()) drawQuestions(); else if (result()) drawResult(); else drawIntro();
  // Only the intro shows saved data; an attempt or a result is never redrawn under the learner's hands.
  return bus.on('data', (id) => { if (onIntro && (id === '*' || id === 'prog-' + m.id)) drawIntro(); });
}
