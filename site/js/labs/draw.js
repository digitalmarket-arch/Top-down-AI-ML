// Drawing parts that several labs share: the marks of two groups of points, and the line of the legend.
// Group 1 is always a marigold dot with a dark edge, group 0 a blue square: shape and colour both tell them apart.
import { h } from '../core.js';

export function mark(g, c, group, x, y) {
  g.beginPath();
  if (group) g.arc(x, y, 5.5, 0, 7); else g.rect(x - 5, y - 5, 10, 10);
  g.fillStyle = group ? c.genda : c.neel;
  g.strokeStyle = group ? c.ink : c.surface;
  g.lineWidth = 1.5;
  g.fill();
  g.stroke();
}

/** A legend: `items` are [name of the mark in labs.css, text]. */
export const legend = (items) => h('ul', { class: 'lab-legend' }, items.map(([kind, text]) => h('li', null, h('i', { 'data-kind': kind }), text)));
