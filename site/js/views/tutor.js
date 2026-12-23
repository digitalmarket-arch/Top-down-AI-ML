// Placeholder until the real view is built.
import { h, clear } from '../core.js';

const soon = (el, title) => {
  clear(el).append(h('div', { class: 'page' }, h('div', { class: 'head' }, h('h1', { text: title })), h('p', { class: 'empty', text: 'यह हिस्सा अभी बन रहा है।' })));
};

export const renderTutor = (body) => soon(body, 'गुरु से पूछो');
