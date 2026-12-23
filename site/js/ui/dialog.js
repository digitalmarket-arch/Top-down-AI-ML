// Boxes over the page. `openModal` is what all of them share; `confirmDialog` is the in-page replacement for
// confirm(), which does nothing inside the host page.
import { h, $$ } from '../core.js';

/**
 * Put `box` over the page and keep the keyboard in it. Returns the function that closes it.
 * Escape, a press on the scrim around it and a route change close it as well. Closing gives the focus back to where
 * it was and lets the page scroll again. `first` gets the focus, else the first link or button; `onClose` runs once.
 */
export function openModal(box, { first, onClose } = {}) {
  const opener = document.activeElement;
  const { overflow } = document.body.style;
  let open = true;
  let down = null; // what the mouse or finger was pressed on, and where it was let go
  let up = null;

  const close = () => {
    if (!open) return;
    open = false;
    document.removeEventListener('keydown', onKey, true);
    window.removeEventListener('hashchange', close);
    scrim.remove();
    document.body.style.overflow = overflow;
    // The control that opened the box is gone if the page was drawn again meanwhile.
    const back = opener && opener.isConnected ? opener : document.getElementById('main');
    if (back) back.focus({ preventScroll: true });
    if (onClose) onClose();
  };
  // A drag that starts in the box (selecting text) and ends outside it is a click on the scrim too, and must not close it.
  const scrim = h('div', { class: 'scrim', onpointerdown: (e) => { down = e.target; }, onpointerup: (e) => { up = e.target; },
    onclick: (e) => { if ([e.target, down, up].every((el) => el === scrim)) close(); } }, box);

  // On the document and in the capture phase, so that it works wherever the focus is and the page behind
  // does not act on the same Escape.
  function onKey(e) {
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
    if (e.key !== 'Tab') return;
    // Only at the two ends: in between the browser moves on by itself, also through the parts of a date.
    const stops = $$('a[href], button:not([disabled]), input, select, textarea', box);
    const at = stops.indexOf(document.activeElement);
    let next = null;
    if (e.shiftKey) { if (at <= 0) next = stops.at(-1); } else if (at < 0 || at === stops.length - 1) next = stops[0];
    if (next) { e.preventDefault(); next.focus(); }
  }

  document.addEventListener('keydown', onKey, true);
  window.addEventListener('hashchange', close);
  document.body.style.overflow = 'hidden';
  document.body.append(scrim);
  (first || box.querySelector('a[href], button')).focus();
  return close;
}

/**
 * Ask a yes-or-no question over the page. Resolves true only through the confirm button; Escape, a click
 * outside, the second button and a route change all resolve false.
 * `danger` marks something that cannot be undone. With `word`, the learner must type it first.
 */
export function confirmDialog({ title, body, okLabel = 'ठीक है', danger = false, word }) {
  return new Promise((resolve) => {
    let answer = false;
    const ok = h('button', { class: danger ? 'btn danger' : 'btn primary', type: 'button', id: 'cd-ok', text: okLabel, disabled: !!word, onclick: () => { answer = true; close(); } });
    const no = h('button', { class: 'btn quiet', type: 'button', id: 'cd-no', text: 'रहने दीजिए', onclick: () => close() });
    // Phone keyboards add a space after a word, so spaces around it do not count.
    const input = word ? h('input', { type: 'text', id: 'cd-word', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', oninput: () => { ok.disabled = input.value.trim() !== word; } }) : null;
    const dialog = h('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'cd-title', 'aria-describedby': 'cd-body', tabindex: '-1' },
      h('h2', { id: 'cd-title', text: title }),
      h('p', { id: 'cd-body' }, body),
      h('div', { class: 'form' },
        input ? h('label', { class: 'field' }, h('span', { text: `पक्का करने के लिए "${word}" लिखिए` }), input) : null,
        h('div', { class: 'row' }, ok, no)));
    const close = openModal(dialog, { first: input || (danger ? no : ok), onClose: () => resolve(answer) });
  });
}
