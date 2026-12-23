// Redrawing a page while someone is using it.

/** Run `draw`, which replaces the content of `root`, and give the focus back to the control with the same id. */
export function keepFocus(root, draw) {
  const at = document.activeElement;
  const id = at && root.contains(at) ? at.id : '';
  draw();
  if (!id || at.isConnected) return;
  const same = document.getElementById(id);
  if (same) same.focus({ preventScroll: true });
}

const typingIn = (root) => { const at = document.activeElement; return !!at && root.contains(at) && at.matches('textarea, input[type="text"]'); };

/**
 * For changes that can come at any moment, from another tab or device. `ask()` redraws `root` at once, except while
 * a text box in it has the focus or a button is held down; then it redraws as soon as that is over. Without the
 * second half, a press that ends the typing would hit a button that is just being replaced, and be lost.
 */
export function redrawer(root, draw) {
  let waiting = false, down = false;
  const settle = () => {
    if (!waiting || down || typingIn(root)) return;
    waiting = false;
    keepFocus(root, draw);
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
