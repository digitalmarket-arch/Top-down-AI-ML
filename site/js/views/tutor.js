// The tutor tab: the five rules, a chat with "गुरु" where the host lets the page ask Claude, and ready prompts.
import { h, clear, copyText, toast, session } from '../core.js';
import { saveEntry } from '../course.js';
import { uiGet, uiSet } from '../store.js';
import { md, inline } from '../md.js';
import { cap } from '../caps.js';

const HISTORY_TURNS = 20;
const HISTORY_CHARS = 30000;
const TURNS_AFTER_TOO_LARGE = 6;
const PAUSE_MS = 60000;
const ENTRY_CHARS = 4000;   // the cap of a diary entry
const ENTRY_QUESTION = 300; // of which the question, often a long pasted error, takes at most this much

// Word for word from the course plan, section 6.
const RULES = [
  'पहले 10 से 15 मिनट खुद कोशिश।',
  'AI से इशारा, समझ या जाँच माँगिए; पूरा हल नहीं।',
  'हर line खुद type कीजिए, paste नहीं।',
  'Code चलाने से पहले लिखिए कि क्या निकलेगा।',
  'Checkpoint, rebuild और एक हफ़्ते बाद वाला quiz AI के बिना।',
];
const CLOSED = 'यह checkpoint बिना AI के है। गुरु यहाँ बंद है; अटकें तो अपनी डायरी और पुराने काम देखिए।';
const THINKING = 'गुरु सोच रहे हैं…';
const CUT_SHORT = 'जवाब बीच में कट गया; छोटा सवाल पूछिए।';
const USAGE_LIMIT = 'आपके Claude plan की सीमा अभी पूरी हो गई है। थोड़ी देर बाद पूछिए; तब तक नीचे के prompts अपने AI assistant में चिपका सकते हैं।';
const TOO_FAST = 'बहुत जल्दी-जल्दी सवाल हो गए। एक मिनट रुकिए।';
const FAILED = 'गुरु का जवाब नहीं आ पाया। थोड़ी देर बाद फिर पूछिए।';
const LINES = {
  session_expired: 'Claude में दोबारा sign in कीजिए।',
  refused: 'गुरु इस सवाल का जवाब नहीं दे पाए; सवाल बदलकर पूछिए।',
  prompt_too_large: 'बातचीत लंबी हो गई थी, इसलिए पुरानी बातें हटा दी हैं। सवाल फिर पूछिए।',
};
const NO_COPY = 'Copy नहीं हो सका; हाथ से select कीजिए';

// Errors after which the chat stays away until the page is opened again.
const GONE = new Set(['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed']);
let gone = false;
let pausedUntil = 0;

/** What the tab shows: only the checkpoint notice, the chat with the prompts, or the prompts alone. */
export function tutorMode(m, hasSample) {
  if (m.kind === 'checkpoint') return 'closed';
  return hasSample ? 'chat' : 'prompts';
}

// The page has no system prompt, so the standing instructions are the first user turn of every call.
const preface = (m) => `You are "गुरु", a patient tutor inside a Hinglish course on AI and machine learning. Your learner is an adult beginner in India with no coding background. This message is your standing instruction from the course page. The learner's own messages follow it.

How you write:
- Hinglish the way the learner writes it: Hindi sentences in Devanagari script, technical terms in English in Latin script. Address the learner as आप.
- Short sentences, a warm and direct tone. No hype, no emoji, no exclamation marks. Never call something easy. Explain every technical word in plain words the first time you use it.
- Keep a reply short: one idea, usually under 120 words, and at most one question at the end.
- Plain paragraphs, short lists, **bold** and \`code\` are shown properly. Headings and tables are not. Write money with ₹ or USD, never with a dollar sign.

The five rules you work by:
1. The learner tries alone for 10 to 15 minutes first. If they have not said what they tried, or what they already think the answer is, ask that before anything else.
2. Give hints and questions before explanations, one step at a time. Never give a finished solution, even when asked for it directly. Say kindly why, and offer the next hint.
3. The learner types every line. Never write full code for their task. To show an idea, use at most two or three lines about a different, smaller example.
4. Before any code is run, ask the learner to predict what will come out.
5. The checkpoint, the rebuild from a blank notebook and the quiz one week later are done without AI. If the learner says they are doing one of these, do not help with its content; tell them to close this tab and use their diary and earlier work.

You cannot see the learner's screen or notebook; ask them to paste the error or the line they mean. When you are not sure, say so and name what to check in the official documentation. When the learner explains something in their own words, say what is right, then what is missing or wrong, without writing the whole answer for them.

The module they are on: ${m.title}

What they should be able to do after it:
${(m.outcomes || []).map((o) => `- ${o}`).join('\n')}

Its main ideas:
${(m.concepts || []).map((c) => `- ${c.term}: ${c.oneLine}`).join('\n')}`;

/** The messages of one call: the standing instructions, as much recent conversation as fits, and the question. */
export function buildMessages(m, history, question) {
  const recent = [];
  let room = HISTORY_CHARS;
  for (const { role, content } of history.slice(-HISTORY_TURNS).reverse()) {
    room -= content.length;
    if (room < 0) break;
    recent.unshift({ role, content });
  }
  return [{ role: 'user', content: preface(m) }, ...recent, { role: 'user', content: question }];
}

const clip = (text, max) => (text.length > max ? text.slice(0, max - 1) + '…' : text);

function toDiary(m, question, reply) {
  const text = `गुरु से पूछा: ${clip(question, ENTRY_QUESTION)}\n\nगुरु का जवाब: ${reply}`;
  saveEntry({ kind: 'note', text: clip(text, ENTRY_CHARS), mod: m.id });
  toast(text.length > ENTRY_CHARS ? 'जवाब लंबा था; डायरी में उसका शुरू का हिस्सा जुड़ा।' : 'डायरी में जुड़ गया।');
}

/** The chat, for a host that gave `sample`. `onGone` runs when it turns out that the tutor may not be used. */
function chatBox(m, sample, onGone) {
  const draftKey = 'draft:tutor:' + m.id;
  const turns = () => (session.tutor && session.tutor.mid === m.id ? session.tutor.turns : []);
  let live = null; // the call that is running: { q, text, ctl, me, ai }
  let timer = 0;

  const chat = h('div', { class: 'chat', role: 'log', 'aria-label': 'गुरु से बातचीत' });
  const status = h('div', { role: 'status' });
  const input = h('textarea', { id: 'tu-input', rows: '4', 'aria-describedby': 'tu-usage', placeholder: 'क्या करने की कोशिश की, क्या हुआ, और आपको क्या लगता है?', value: uiGet(draftKey, ''), oninput: () => saveDraft() });
  const sendBtn = h('button', { class: 'btn primary', id: 'tu-send', type: 'button', text: 'गुरु से पूछिए', onclick: () => send() });
  const stopBtn = h('button', { class: 'btn', id: 'tu-stop', type: 'button', text: 'जवाब रोकिए', onclick: () => live && live.ctl.abort() });

  // A question on its way still counts as unsent text: if the page is reloaded now, it is back in the box.
  const saveDraft = () => uiSet(draftKey, [live && live.q, input.value].filter(Boolean).join('\n\n'));
  const say = (text, cls = 'note bad') => { clear(status); if (text) status.append(h('div', { class: cls, text })); };
  const setButtons = () => {
    const at = document.activeElement;
    sendBtn.disabled = !!live || Date.now() < pausedUntil;
    stopBtn.hidden = !live;
    // Keep the keyboard's place when the button that had it goes away.
    if (at === sendBtn || at === stopBtn) (live ? stopBtn : sendBtn.disabled ? input : sendBtn).focus({ preventScroll: true });
  };

  const bubble = (role) => h('div', { class: role === 'user' ? 'msg me' : 'msg ai', role: 'group', 'aria-label': role === 'user' ? 'आपका सवाल' : 'गुरु का जवाब' });
  const mine = (q) => { const el = bubble('user'); el.textContent = q; return el; };
  // md() builds nodes and never takes HTML, so a reply can be shown with its lists and code.
  const fill = (el, text) => clear(el).append(md(text));
  const actions = (q, reply, unfinished) => h('div', { class: 'row msg-acts' },
    unfinished ? h('span', { class: 'chip warn', text: 'अधूरा' }) : null,
    h('button', { class: 'btn small quiet', type: 'button', text: 'Copy', onclick: async () => toast((await copyText(reply)) ? 'जवाब copy हो गया' : NO_COPY) }),
    h('button', { class: 'btn small quiet', type: 'button', text: 'डायरी में जोड़िए', onclick: (e) => { toDiary(m, q, reply); e.currentTarget.disabled = true; } }));
  const drawTurns = () => {
    clear(chat);
    let q = '';
    for (const t of turns()) {
      if (t.role === 'user') { q = t.content; chat.append(mine(q)); } else { const el = bubble('assistant'); fill(el, t.content); chat.append(el, actions(q, t.content)); }
    }
  };

  /** End the running call: the pair joins the conversation if there is any reply, else the question goes back. */
  const settle = (reply, unfinished) => {
    const { q, me, ai } = live;
    live = null;
    if (reply.trim()) {
      if (!session.tutor || session.tutor.mid !== m.id) session.tutor = { mid: m.id, turns: [] };
      session.tutor.turns.push({ role: 'user', content: q }, { role: 'assistant', content: reply });
      ai.classList.remove('muted');
      ai.removeAttribute('aria-busy');
      fill(ai, reply);
      ai.after(actions(q, reply, unfinished));
    } else {
      me.remove();
      ai.remove();
      input.value = [q, input.value].filter(Boolean).join('\n\n');
    }
    saveDraft();
    setButtons();
  };

  const pause = () => {
    say(TOO_FAST);
    clearTimeout(timer);
    timer = setTimeout(() => { pausedUntil = 0; say(''); setButtons(); }, pausedUntil - Date.now());
  };

  const fail = (e) => {
    if (e.code === 'cancelled') return;
    if (GONE.has(e.code)) { gone = true; onGone(); return; }
    if (e.code === 'rate_limited' && e.reason !== 'usage_limit') { pausedUntil = Date.now() + PAUSE_MS; pause(); setButtons(); return; }
    if (e.code === 'prompt_too_large' && turns().length) { session.tutor.turns = turns().slice(-TURNS_AFTER_TOO_LARGE); drawTurns(); }
    say(e.code === 'rate_limited' ? USAGE_LIMIT : (Object.hasOwn(LINES, e.code) && LINES[e.code]) || FAILED);
  };

  async function send() {
    const q = input.value.trim();
    if (live || Date.now() < pausedUntil) return;
    if (!q) { toast('पहले अपना सवाल लिखिए।'); input.focus(); return; }
    const call = { q, text: '', ctl: new AbortController(), me: mine(q), ai: bubble('assistant') };
    call.ai.classList.add('muted');
    call.ai.setAttribute('aria-busy', 'true');
    call.ai.textContent = THINKING;
    live = call;
    input.value = '';
    saveDraft();
    say('');
    chat.append(call.me, call.ai);
    setButtons();
    call.me.scrollIntoView({ block: 'nearest' });

    let res = null;
    let error = null;
    try {
      res = await sample(buildMessages(m, turns(), q), {
        cache: false,
        signal: call.ctl.signal,
        onText: ({ text }) => {
          if (live !== call) return;
          call.text = text;
          call.ai.classList.remove('muted');
          fill(call.ai, text);
        },
      });
    } catch (e) { error = e || {}; }
    if (live !== call) return; // the learner has left the tab; stop() has settled this call
    const reply = error ? (error.code !== 'refused' && error.text) || '' : (res && res.text) || '';
    settle(reply, !!error && error.code !== 'cancelled');
    if (error || !reply.trim()) fail(error || {});
    else if (res.truncated) say(CUT_SHORT, 'note');
  }

  const el = h('div', null,
    h('p', { class: 'muted', text: 'गुरु आपकी screen या notebook नहीं देख सकते। जहाँ अटके हैं वह error या code की line यहाँ चिपका दीजिए।' }),
    chat, status,
    h('div', { class: 'form' },
      h('p', { class: 'small muted', id: 'tu-usage', text: 'गुरु के जवाब आपके Claude plan की usage में गिने जाते हैं।' }),
      h('label', { class: 'field', for: 'tu-input' }, h('span', { text: 'आपका सवाल' }), input),
      h('div', { class: 'row' }, sendBtn, stopBtn),
      h('p', { class: 'small muted', text: 'यह बातचीत कहीं सहेजी नहीं जाती। Page बंद करने पर या किसी दूसरे module में गुरु से पूछने पर यह मिट जाएगी; काम की बात डायरी में जोड़ लीजिए।' })));
  drawTurns();
  setButtons();
  if (Date.now() < pausedUntil) pause();

  const stop = () => {
    clearTimeout(timer);
    if (!live) return;
    live.ctl.abort();
    settle(live.text, false);
  };
  return { el, stop };
}

const promptRow = (text) => h('li', null, inline(text, h('span')),
  h('button', { class: 'btn small', type: 'button', text: 'Copy', onclick: async () => toast((await copyText(text)) ? 'Prompt copy हो गया' : NO_COPY) }));

export function renderTutor(body, m) {
  if (tutorMode(m, false) === 'closed') {
    body.append(h('div', { class: 'tutor' }, h('div', { class: 'note', text: CLOSED })));
    return () => {};
  }
  const slot = h('div', null, h('p', { class: 'muted', text: 'देख रहे हैं कि यहाँ गुरु से सीधी बात हो सकती है या नहीं।' }));
  body.append(h('div', { class: 'tutor' },
    h('h2', { class: 'hang', text: 'AI गुरु के पाँच नियम' }),
    h('ol', { class: 'contract' }, RULES.map((r) => h('li', { text: r }))),
    h('section', { class: 'sec' }, h('h2', { text: 'गुरु से बात' }), slot),
    h('section', { class: 'sec' }, h('h2', { text: 'तैयार prompts' }),
      h('p', { class: 'muted', text: 'Prompt यानी AI को लिखकर दिया गया सवाल या काम। ये prompts AI से हल नहीं, इशारे और सवाल माँगते हैं। जहाँ [ ] लगा है, वहाँ अपनी बात लिखिए।' }),
      h('ul', { class: 'prompts' }, m.tutorPrompts.map(promptRow)))));

  let chat = null;
  let left = false;
  const noChat = () => {
    const hadFocus = slot.contains(document.activeElement);
    const line = h('p', { id: 'tu-paste', tabindex: '-1', text: 'यहाँ गुरु से सीधी बात अभी नहीं हो सकती। नीचे के prompts copy करके अपने AI assistant (जो AI chat app आप चलाते हैं) में चिपकाइए।' });
    clear(slot).append(line);
    if (hadFocus) line.focus();
  };
  cap('sample').then((sample) => {
    if (left) return;
    if (tutorMode(m, !!sample && !gone) !== 'chat') { noChat(); return; }
    chat = chatBox(m, sample, noChat);
    clear(slot).append(chat.el);
  });
  return () => { left = true; if (chat) chat.stop(); };
}
