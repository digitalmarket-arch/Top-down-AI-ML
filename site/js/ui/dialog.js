// The in-page replacement for confirm(), which does nothing inside the host page.
import { h, $$ } from '../core.js';

/**
 * Ask a yes-or-no question over the page. Resolves true only through the confirm button; Escape, a click
 * outside, the second button and a route change all resolve false.
 * `danger` marks something that cannot be undone. With `word`, the learner must type it first.
 */
export function confirmDialog({ title, body, okLabel = 'ठीक है', danger = false, word }) {
  return new Promise((resolve) => {
    const opener = document.activeElement;
    const { overflow } = document.body.style;

    const done = (answer) => {
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('hashchange', cancel);
      scrim.remove();
      document.body.style.overflow = overflow;
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
      resolve(answer);
    };
    const cancel = () => done(false);

    const ok = h('button', { class: danger ? 'btn danger' : 'btn primary', type: 'button', id: 'cd-ok', text: okLabel, disabled: !!word, onclick: () => done(true) });
    const no = h('button', { class: 'btn quiet', type: 'button', id: 'cd-no', text: 'रहने दीजिए', onclick: cancel });
    // Phone keyboards add a space after a word, so spaces around it do not count.
    const input = word ? h('input', { type: 'text', id: 'cd-word', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', oninput: () => { ok.disabled = input.value.trim() !== word; } }) : null;
    const dialog = h('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'cd-title', 'aria-describedby': 'cd-body', tabindex: '-1' },
      h('h2', { id: 'cd-title', text: title }),
      h('p', { id: 'cd-body' }, body),
      h('div', { class: 'form' },
        input ? h('label', { class: 'field' }, h('span', { text: `पक्का करने के लिए "${word}" लिखिए` }), input) : null,
        h('div', { class: 'row' }, ok, no)));
    const scrim = h('div', { class: 'scrim', onclick: (e) => { if (e.target === scrim) cancel(); } }, dialog);

    // On the document and in the capture phase, so that it works wherever the focus is and the page behind
    // does not act on the same Escape.
    function onKey(e) {
      if (e.key === 'Escape') { e.stopPropagation(); cancel(); }
      if (e.key !== 'Tab') return;
      const stops = $$('a[href], button:not([disabled]), input', dialog);
      const at = stops.indexOf(document.activeElement);
      const next = e.shiftKey ? (at <= 0 ? stops.length - 1 : at - 1) : (at + 1) % stops.length;
      e.preventDefault();
      stops[next].focus();
    }

    document.addEventListener('keydown', onKey, true);
    window.addEventListener('hashchange', cancel);
    document.body.style.overflow = 'hidden';
    document.body.append(scrim);
    (input || (danger ? no : ok)).focus();
  });
}
