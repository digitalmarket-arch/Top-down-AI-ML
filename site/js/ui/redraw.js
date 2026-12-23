// Redrawing a page while someone is using it.

/**
 * Run `draw`, which replaces the content of `root`, and give the focus back to the control with the same id. When there
 * is none any more, the focus goes to `fallback`, a selector for something in `root` that is always there.
 */
export function keepFocus(root, draw, fallback = '') {
  const at = document.activeElement;
  const held = !!at && root.contains(at);
  draw();
  if (!held || at.isConnected) return;
  const next = (at.id && document.getElementById(at.id)) || (fallback && root.querySelector(fallback));
  if (next) next.focus({ preventScroll: true });
}

export const TWICE = 400; // ms: a second press this soon belongs to a double click

/**
 * For places where another control stands under the pointer after a press: the second click of a double click must not
 * press that one too. It starts from a press on `first` (by default any control in `root`); while it lasts, no control
 * in `root` takes a click. Phones may report every tap as a first click, so the time counts as well as the number of
 * the click. A click made with the keyboard has the number 0 and always counts. Returns the function that ends it.
 */
export function onePress(root, first = 'a, button, input, label') {
  let at = -Infinity; // time of the last press that belongs to a guarded one
  let running = false; // the clicks of this place began with a guarded press
  let relayed = null; // a click on a label is followed at once by one on its control: the same press
  const guard = (e) => {
    const control = e.detail ? e.target.closest('a, button, input, label') : null;
    if (!control) return;
    if (control === relayed) { relayed = null; return; }
    const again = running && (e.detail > 1 || e.timeStamp - at < TWICE);
    running = again || control.matches(first);
    if (running) at = e.timeStamp;
    if (again) { e.preventDefault(); e.stopPropagation(); } else relayed = control.control || null;
  };
  root.addEventListener('click', guard, true);
  return () => root.removeEventListener('click', guard, true);
}

const typingIn = (root) => { const at = document.activeElement; return !!at && root.contains(at) && at.matches('textarea, input[type="text"]'); };

/**
 * For changes that can come at any moment, from another tab or device. `ask()` redraws `root` at once, except while
 * a text box in it has the focus or a button is held down; then it redraws as soon as that is over. Without the
 * second half, a press that ends the typing would hit a button that is just being replaced, and be lost.
 * `fallback` is the one of keepFocus.
 */
export function redrawer(root, draw, fallback) {
  let waiting = false, down = false;
  const settle = () => {
    if (!waiting || down || typingIn(root)) return;
    waiting = false;
    keepFocus(root, draw, fallback);
  };
  const later = () => setTimeout(settle); // after the click that belongs to this press
  const press = () => { down = true; };
  const release = () => { down = false; later(); };
  const on = [[root, 'focusout', later], [document, 'pointerdown', press], [document, 'pointerup', release], [document, 'pointercancel', release]];
  for (const [el, type, fn] of on) el.addEventListener(type, fn, true);
  return {
    ask() { waiting = true; settle(); },
    stop() { waiting = false; for (const [el, type, fn] of on) el.removeEventListener(type, fn, true); },
  };
}
