// lab-tokenizer: one text counted three ways (what the eye sees, code points, bytes), then byte pair encoding
// (BPE) on its bytes, one merge at a time.

const FIRST_NEW = 256; // 0 to 255 are the bytes themselves

/** Old pair out, new id in: from left to right, without overlap. */
function merge(ids, [a, b], id) {
  const out = [];
  for (let i = 0; i < ids.length; i++) {
    if (ids[i] === a && ids[i + 1] === b) { out.push(id); i++; } else out.push(ids[i]);
  }
  return out;
}

export const model = {
  utf8: (text) => [...new TextEncoder().encode(text)],
  codePoints: (text) => Array.from(text, (ch) => ch.codePointAt(0)),

  /**
   * What the eye takes as one letter. Newer browsers keep a conjunct such as क्ष whole, older ones cut it after the
   * halant. The fallback, for a browser without Intl.Segmenter, keeps it whole; it does not know joined emoji.
   */
  graphemes(text, Segmenter = globalThis.Intl?.Segmenter) {
    if (Segmenter) return Array.from(new Segmenter('hi', { granularity: 'grapheme' }).segment(text), (s) => s.segment);
    return text.match(/[^](?:\u094d\u200d?[\u0915-\u0939\u0958-\u095f]|[\p{M}\u200c\u200d])*/gu) ?? [];
  },

  /** The pair of neighbours seen most often, or null when there is no pair. In a tie the pair that comes first wins. */
  nextPair(ids) {
    const seen = new Map();
    let best = null;
    for (let i = 0; i + 1 < ids.length; i++) {
      const key = `${ids[i]},${ids[i + 1]}`;
      if (!seen.has(key)) seen.set(key, { pair: [ids[i], ids[i + 1]], count: 0 });
      seen.get(key).count++;
    }
    for (const p of seen.values()) if (!best || p.count > best.count) best = p;
    return best;
  },

  /** `table` holds [left, right, new id] for every merge. */
  bpeTrain(ids, merges) {
    const table = [];
    while (table.length < merges) {
      const next = model.nextPair(ids);
      if (!next) break;
      const id = FIRST_NEW + table.length;
      ids = merge(ids, next.pair, id);
      table.push([...next.pair, id]);
    }
    return { ids, table };
  },

  /** The bytes behind one token. */
  bytesOf(id, table) {
    if (id < FIRST_NEW) return [id];
    const [a, b] = table[id - FIRST_NEW];
    return [...model.bytesOf(a, table), ...model.bytesOf(b, table)];
  },

  /** Bytes as a person can read them: whole characters as text, the bytes of a character that is cut as numbers. */
  pieces(bytes) {
    const out = [];
    for (let i = 0; i < bytes.length;) {
      const b = bytes[i];
      const len = b < 0x80 ? 1 : b < 0xc0 ? 0 : b < 0xe0 ? 2 : b < 0xf0 ? 3 : 4; // 0: not the first byte of a character
      if (!len || i + len > bytes.length) { out.push(b); i++; continue; }
      const ch = new TextDecoder().decode(new Uint8Array(bytes.slice(i, i + len)));
      if (typeof out.at(-1) === 'string') out[out.length - 1] += ch; else out.push(ch);
      i += len;
    }
    return out;
  },
  /** Is this token only a part of a character, or does it hold such a part? */
  partOf: (id, table) => model.pieces(model.bytesOf(id, table)).some((p) => typeof p === 'number'),
};

const SAMPLES = ['कि', 'क्षत्रिय', 'नमस्ते', 'AI', 'धर्मक्षेत्रे कुरुक्षेत्रे'];
const LONGEST = 60;   // characters in the box: about 180 bytes, still a readable row of tokens on a phone
const SPLIT_MAX = 12; // letters taken apart below the counts
const MERGES_MAX = 40;
const ROWS = 5;       // learned pairs in the table

/** What kind of sign a code point is, for the label above it. The first match counts. */
const KINDS = [
  [/\u094d/, 'हलंत'], [/\u0901/, 'चंद्रबिंदु'], [/\u0902/, 'अनुस्वार'], [/\u0903/, 'विसर्ग'], [/\u093c/, 'नुक़्ता'], [/\u093d/, 'अवग्रह'], [/[\u0964\u0965]/, 'दंड'],
  [/[\u0904-\u0914\u0960\u0961\u0972-\u0977]/, 'स्वर'], [/[\u0915-\u0939\u0958-\u095f\u0978-\u097f]/, 'व्यंजन'],
  [/[\u093a-\u094f\u0955-\u0957\u0962\u0963]/, 'मात्रा'], [/[A-Za-z]/, 'letter'], [/\p{N}/u, 'अंक'], [/\s/, 'space'], [/./su, 'चिह्न'],
];
const kindOf = (ch) => KINDS.find(([re]) => re.test(ch))[1];
/** A sign that needs a letter to sit on gets a dotted circle; a space gets a visible mark. */
const visible = (s) => (/^\p{M}/u.test(s) ? '◌' : '') + s.replace(/\s/g, '␣');

export function mount(root, ctx) {
  const { h, clear } = ctx;
  let text = SAMPLES[1];
  let stages = []; // stages[k]: the ids after k merges, and the pair that would be merged next
  let table = [];

  /** Learn every merge that is worth learning: a pair seen only once saves nothing. */
  function learn() {
    const bytes = model.utf8(text);
    stages = [];
    for (;;) {
      const r = model.bpeTrain(bytes, stages.length);
      const next = model.nextPair(r.ids);
      stages.push({ ids: r.ids, next });
      table = r.table;
      if (!next || next.count < 2 || table.length === MERGES_MAX) return;
    }
  }

  // ---- one text, three counts ----
  const box = h('input', { type: 'text', id: 'ltk-text', value: text, maxlength: LONGEST, autocomplete: 'off', spellcheck: 'false', oninput: () => setText(box.value) });
  const samples = ctx.choice({ id: 'ltk-sample', label: 'या इनमें से चुनिए', options: SAMPLES.map((s, i) => [i, s]), value: 1, onchange: (i) => { box.value = SAMPLES[i]; setText(box.value); } });
  const letters = ctx.readout('दिखने वाले अक्षर');
  const points = ctx.readout('Code points');
  const bytes = ctx.readout('Bytes');
  const sum = ctx.caption('');
  const split = h('ul', { class: 'lab-split', 'aria-label': 'हर अक्षर के code points और bytes' });
  const more = ctx.caption('');

  function paintCounts() {
    const clusters = model.graphemes(text);
    const chars = [...text];
    const sizes = chars.map((ch) => model.utf8(ch).length);
    letters.set(String(clusters.length));
    points.set(String(chars.length));
    bytes.set(String(model.utf8(text).length));

    const parts = [4, 3, 2, 1].map((n) => [sizes.filter((v) => v === n).length, n]).filter(([count]) => count);
    sum.textContent = chars.length
      ? `Computer हर code point को bytes में रखता है। एक byte यानी 0 से 255 तक का एक number। UTF-8 नाम के नियम में Devanagari का हर code point 3 bytes लेता है और English का हर अक्षर 1। यहाँ ${parts.map(([count, n]) => `${count}\u00a0×\u00a0${n}`).join(' + ')} = ${model.utf8(text).length}\u00a0bytes।${/\s/.test(text) ? ' तीनों गिनतियों में space भी शामिल है।' : ''}`
      : 'ऊपर कोई शब्द लिखिए।';
    clear(split).append(...clusters.slice(0, SPLIT_MAX).map((cluster) => h('li', null,
      h('b', { text: visible(cluster) }),
      h('div', null, [...cluster].map((ch) => h('span', null,
        h('small', { text: kindOf(ch) }),
        h('i', { text: visible(ch) }),
        h('code', { text: 'U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0') }),
        h('span', { class: 'bytes' }, model.utf8(ch).map((b) => h('span', { text: String(b) })))))))));
    more.hidden = clusters.length <= SPLIT_MAX;
    more.textContent = `यहाँ पहले ${SPLIT_MAX} अक्षर खोलकर दिखाए हैं। ऊपर की गिनती पूरे text की है।`;
  }

  // ---- BPE ----
  const total = () => stages.length - 1;
  const howMany = ctx.slider({ id: 'ltk-merges', label: 'मिलाई हुई जोड़ियाँ:', min: 0, max: 1, value: 0, fmt: (v) => `${v}/${total()}`, oninput: () => paintBpe() });
  const step = ctx.button('अगली जोड़ी मिलाइए', () => { if (howMany.value < total()) { howMany.set(howMany.value + 1); paintBpe(); } }, { primary: true, id: 'ltk-next' });
  const tokens = ctx.readout('Tokens');
  const status = ctx.caption('');
  status.setAttribute('role', 'status');
  const row = h('div', { class: 'lab-toks', role: 'group', 'aria-label': 'Text के tokens' });
  const legend = ctx.caption('');
  const tbody = h('tbody');
  const learned = h('table', { class: 'lab-merges' },
    h('caption', { text: 'पहले अगली जोड़ी, फिर हाल में मिलाई हुई जोड़ियाँ' }),
    h('thead', null, h('tr', null, ['Token', 'जोड़ी', 'मिलकर', 'कितनी बार'].map((t) => h('th', { scope: 'col', text: t })))), tbody);

  const newIds = ctx.caption(`Bytes के number 0 से 255 तक हैं, इसलिए नए tokens के number ${FIRST_NEW} से शुरू होते हैं।`);

  const token = (id, fresh = false) => h('span', { class: 'lab-tok' + (fresh ? ' new' : '') },
    model.pieces(model.bytesOf(id, table)).map((p) => (typeof p === 'number' ? h('small', { text: String(p) }) : h('b', { text: visible(p) }))));

  function paintBpe() {
    const k = howMany.value;
    const { ids } = stages[k];
    const newest = k ? FIRST_NEW + k - 1 : null;
    tokens.set(String(ids.length));
    const ended = k === total();
    // A disabled button would drop the keyboard focus, so at the end it only stops working.
    step.setAttribute('aria-disabled', String(ended));
    status.textContent = !ids.length ? 'BPE के लिए ऊपर कुछ लिखिए।'
      : !total() ? 'इस text में कोई जोड़ी दोबारा नहीं आती, इसलिए BPE के पास सीखने को कुछ नहीं है। लंबा text लिखकर देखिए।'
        : !k ? 'अभी हर byte एक token है।'
          : `${stages[0].ids.length} tokens से घटकर ${ids.length} रह गए।`
            + (!ended ? '' : k < MERGES_MAX ? ' अब कोई जोड़ी दोबारा नहीं आती, इसलिए सीखने को कुछ नहीं बचा।' : ` यह lab ${MERGES_MAX} जोड़ियों पर रुक जाती है। असली tokenizer हज़ारों जोड़ियाँ सीखते हैं।`);
    clear(row).append(...ids.map((id) => token(id, id === newest)));
    row.hidden = legend.hidden = !ids.length;

    // The table: the pair whose turn it is, then the latest ones learned. Older ones come back with the slider.
    learned.hidden = newIds.hidden = !total();
    const line = (i) => {
      const [a, b, id] = table[i];
      return h('tr', null, h('th', { scope: 'row', text: i === k ? 'अगली' : String(id) }), h('td', null, token(a), ' ', token(b)), h('td', null, token(id, id === newest)), h('td', { text: String(stages[i].next.count) }));
    };
    const rows = table.map((_, i) => i).slice(Math.max(0, k - ROWS), k + 1).reverse();
    clear(tbody).append(...rows.map(line));
    const cut = [...ids, ...rows.flatMap((i) => table[i])].some((id) => model.partOf(id, table));
    legend.textContent = 'हर डिब्बा एक token है।' + (cut ? ' Number वाले डिब्बों में किसी अधूरे अक्षर के bytes हैं।' : '') + (k ? ' पीले डिब्बे अभी-अभी बने हैं।' : '');
  }

  function setText(value) {
    text = value;
    const i = SAMPLES.indexOf(text);
    samples.set(i < 0 ? null : i);
    learn();
    howMany.input.max = Math.max(1, total());
    howMany.input.disabled = total() === 0;
    howMany.set(0);
    paintCounts();
    paintBpe();
  }

  root.append(
    h('h3', { text: 'एक शब्द की तीन लंबाइयाँ' }),
    h('label', { class: 'field', for: 'ltk-text' }, h('span', { text: 'कोई शब्द लिखिए' }), box),
    samples.el,
    ctx.readouts(letters.el, points.el, bytes.el),
    ctx.caption('आँख मात्रा और हलंत को अक्षर के साथ जोड़कर एक अक्षर गिनती है। Unicode, यानी सब लिपियों के निशानों की सूची, हर व्यंजन, मात्रा और हलंत को अलग number देती है। उसी number को code point कहते हैं। Python का len() code points गिनता है।'),
    sum);
  // Older browsers cut a conjunct in two. Say so where it happens, so that the count does not look like a mistake.
  if (model.graphemes('क्ष').length > 1) root.append(ctx.caption('आपका browser क्ष जैसे संयुक्ताक्षर को दो अक्षर गिनता है। नए browser उसे एक गिनते हैं।'));
  root.append(split, more,
    h('h3', { class: 'lab-part', text: 'BPE: बार-बार साथ आने वाले टुकड़े जोड़ना' }),
    ctx.caption('Language model text को tokens में पढ़ता है, यानी छोटे टुकड़ों में। BPE (byte pair encoding) ये टुकड़े खुद सीखता है। वह bytes से शुरू करता है, सबसे ज़्यादा बार साथ आने वाली जोड़ी ढूँढता है और उसे मिलाकर एक नया token बनाता है। फिर यही दोहराता है।'),
    ctx.controls(step, howMany.el), ctx.readouts(tokens.el), status, row, legend, h('div', { class: 'lab-wide' }, learned), newIds,
    ctx.caption('ध्यान दीजिए: Devanagari के हर code point के bytes 224 164 या 224 165 से शुरू होते हैं। इसलिए BPE की पहली जोड़ियाँ सिर्फ़ टूटे अक्षर जोड़ने में लगती हैं।'),
    ctx.tryThis([
      '“कि” चुनिए। आँख को एक अक्षर दिखता है, पर Python में len("कि") का जवाब 2 है। ऊपर अक्षर के नीचे बने खानों में देखिए कि दूसरा code point कौन-सा है।',
      '“धर्मक्षेत्रे कुरुक्षेत्रे” चुनिए और जोड़ियाँ एक-एक करके मिलाइए। कितनी जोड़ियों के बाद पूरा “क्षेत्रे” एक token बन जाता है?',
      'पहले अंदाज़ा लगाकर लिखिए: “नमस्ते” और “namaste” में से किसमें ज़्यादा code points हैं और किसमें ज़्यादा bytes? अब दोनों लिखकर मिलाइए।',
    ]));
  setText(text);
}
