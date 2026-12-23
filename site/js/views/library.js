// Placeholder until the real view is built.
import { h, clear } from '../core.js';
import { course } from '../course.js';

const soon = (el, title) => {
  clear(el).append(h('div', { class: 'page' }, h('div', { class: 'head' }, h('h1', { text: title })), h('p', { class: 'empty', text: 'यह हिस्सा अभी बन रहा है।' })));
};

export const resources = (el) => soon(el, 'Resources');
export const glossary = (el) => soon(el, 'शब्दकोश');
export const labs = (el) => soon(el, 'Labs');
export const labView = (el, route) => soon(el, course.index.labs.find((l) => l.id === route.id).title);
