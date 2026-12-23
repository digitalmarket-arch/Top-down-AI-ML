// Drawing parts that several labs share: the marks of two groups of points, their legend, and a coloured square with
// straight lines on it. Group 1 is always a marigold dot with a dark edge, group 0 a blue square: shape and colour both
// tell them apart.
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

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/**
 * Colours `box` ({ x0, y0, x1, y1 } in pixels, y0 at the bottom) by the output of a sigmoid: marigold towards 1, blue
 * towards 0, paler the nearer to 0.5. `ps` holds (n + 1) × (n + 1) outputs on a grid, row by row from the top left corner.
 */
export function shade(g, c, box, ps, n) {
  const size = n + 1, one = rgb(c.genda), zero = rgb(c.neel);
  const small = Object.assign(document.createElement('canvas'), { width: size, height: size });
  const s = small.getContext('2d');
  const img = s.createImageData(size, size);
  ps.forEach((p, i) => { img.data.set(p > 0.5 ? one : zero, i * 4); img.data[i * 4 + 3] = 255 * 0.55 * Math.abs(2 * p - 1); });
  s.putImageData(img, 0, 0);
  // One pixel of the small picture belongs to each grid point, so it sticks out by half a step on every side.
  const w = box.x1 - box.x0, dx = w / n / 2, dy = (box.y0 - box.y1) / n / 2;
  g.save();
  g.beginPath(); g.rect(box.x0, box.y1, w, box.y0 - box.y1); g.clip();
  g.imageSmoothingEnabled = true;
  g.drawImage(small, box.x0 - dx, box.y1 - dy, w + 2 * dx, box.y0 - box.y1 + 2 * dy);
  g.restore();
}

/** Where the line w·x + b = 0 enters and leaves the square from (lo, lo) to (hi, hi): two points, or null. */
export function crossing([w1, w2], b, lo, hi) {
  const ends = [];
  const add = (x, y) => { if (x >= lo && x <= hi && y >= lo && y <= hi && !ends.some((e) => Math.hypot(e[0] - x, e[1] - y) < 1e-9)) ends.push([x, y]); };
  for (const edge of [lo, hi]) {
    if (w2) add(edge, -(w1 * edge + b) / w2);
    if (w1) add(-(w2 * edge + b) / w1, edge);
  }
  return ends.length < 2 ? null : ends.slice(0, 2);
}
