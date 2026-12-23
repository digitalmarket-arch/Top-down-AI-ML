// "Something is wrong here": the line that offers a comment on the page.
import { h } from '../core.js';

/**
 * The page is shown inside Claude's viewer, whose tag <claude-comment> drives the button in it and takes `hidden` off
 * itself where comments are offered. The stylesheet shows the line only then; anywhere else nothing of it is seen.
 */
export const commentLine = () => h('div', { class: 'remark' },
  h('p', { text: 'कुछ ग़लत दिखा, या कोई बात उलझी हुई लगी? उस जगह पर comment छोड़ दीजिए, ताकि उसे ठीक किया जा सके।' }),
  h('claude-comment', { hidden: true }, h('button', { class: 'btn small', type: 'button', text: 'Comment छोड़िए' })));
