// A row of choices (.seg).

/**
 * Keep the choices of `group` tidy: when they do not fit in one row, they stand in full rows of equal cells.
 * How many go in a row is written into data-grid; app.css draws it. Measured and not guessed from the width of the
 * window, because the room depends on the column and the need on the words, the font and the learner's text size.
 */
export function tidy(group) {
  const fit = () => {
    const all = [...group.children];
    if (!group.isConnected || all.length < 2) return;
    delete group.dataset.grid;
    if (all[all.length - 1].offsetTop === all[0].offsetTop) return;
    group.dataset.grid = all.length < 4 ? 'row' : all.length === 4 ? '2' : '3';
  };
  queueMicrotask(fit); // by then the view has put it on the page, and nothing has been painted yet
  new ResizeObserver(() => requestAnimationFrame(fit)).observe(group);
  return group;
}
