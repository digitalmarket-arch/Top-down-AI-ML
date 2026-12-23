// A classic script, loaded ahead of app.js: when one of the site's script files does not arrive, no module runs at
// all, and without this the first text would stay on the screen for ever. (These errors do not bubble: capture.)
window.addEventListener('error', (e) => {
  const text = document.getElementById('boot-msg'); // only there until the site is drawn
  if (text && e.target instanceof HTMLScriptElement) text.textContent = 'Site की एक file load नहीं हुई। Page दोबारा खोलकर देखिए।';
}, true);
