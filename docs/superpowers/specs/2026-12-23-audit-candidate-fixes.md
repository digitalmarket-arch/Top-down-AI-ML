# Candidate fixes from the audit of the existing site code

The audit of 23 December 2026 tried each of these replacements on a scratch copy of `site/` and re-ran its
browser checks: every route still rendered with no errors. They are exact text replacements against the code as
committed with this file. They are offered to the builder as a starting point; the rule each one serves is in the
design document, section B14, and the plan's order (test first) still applies. A replacement whose old text is no
longer found has already been overtaken by other work: skip it.

**Do not apply numbers 5, 6, 7, 8, 21 and 22** (`site/js/core.js` and `site/js/course.js`). They are superseded by
the patch files `2026-12-23-validated-fixes-site.patch` and `2026-12-23-validated-fixes-extra.patch`, which fix
the same defects, were run against the automated tests, and are applied first (Task 2 of the build plan). Number
22 in particular gives a different answer from the rule of D09. They stay in this list only as a record.

## 1. `site/js/views/today.js`

Replace:

```
saveEntry({ kind: 'note', text, mod: steps[0] ? steps[0].mid : cur }); ta.value = ''; uiSet('draft:diary', ''); toast('डायरी में सहेज लिया।');
```

with:

```
uiSet('draft:diary', ''); ta.value = ''; saveEntry({ kind: 'note', text, mod: steps[0] ? steps[0].mid : cur }); toast('डायरी में सहेज लिया।');
```

## 2. `site/js/views/today.js`

Replace:

```
if (e.target.checked) toast('Step पूरा। अगला step नीचे जुड़ गया।');
```

with:

```
if (e.target.checked) toast('Step पूरा हुआ।');
```

## 3. `site/js/views/module.js`

Replace:

```
const add = (ok) => { addRebuild(id, ok, note.value.trim()); uiSet('draft:rb:' + id, ''); toast(ok ? 'Rebuild दर्ज हुआ। अगला अपने दिन पर Revision में आएगा।' : 'दर्ज हुआ। जहाँ अटके वही अगली बार का निशाना है।'); };
```

with:

```
const add = (ok) => { const text = note.value.trim(); uiSet('draft:rb:' + id, ''); addRebuild(id, ok, text); toast(!ok ? 'दर्ज हुआ। जहाँ अटके वही अगली बार का निशाना है।' : rebuildDue(id) ? 'Rebuild दर्ज हुआ। अगला अपने दिन पर Revision में आएगा।' : 'Rebuild दर्ज हुआ।'); };
```

## 4. `site/js/app.js`

Replace:

```
  if (typeof restoreY === 'number') window.scrollTo(0, restoreY);
  else if (!sameView) window.scrollTo(0, 0);

```

with:

```
  if (typeof restoreY === 'number') window.scrollTo({ top: restoreY, left: 0, behavior: 'instant' });
  else if (!sameView) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  else { const strip = main.querySelector('.mtabs'); if (strip && strip.getBoundingClientRect().top < 0) strip.scrollIntoView({ block: 'start', behavior: 'instant' }); }

```

## 5. `site/js/core.js`

Replace:

```
  return r ? `${hrs} घंटे ${r} मिनट` : `${hrs} ${hrs === 1 ? 'घंटा' : 'घंटे'}`;
```

with:

```
  const hw = hrs === 1 ? 'घंटा' : 'घंटे';
  return r ? `${hrs} ${hw} ${r} मिनट` : `${hrs} ${hw}`;
```

## 6. `site/js/course.js`

Replace:

```
for (const id of ph.mods) { const pr = progress(id); minDone += pr.minDone; minTotal += mod(id).hours * 60; }
```

with:

```
for (const id of ph.mods) { const pr = progress(id); const t = mod(id).hours * 60; minDone += pr.p * t; minTotal += t; }
```

## 7. `site/js/course.js`

Replace:

```
    minDone += pr.minDone; minTotal += t;
    if (/^p[0-4]$/.test(mod(id).phase)) { coreDone += pr.minDone; coreTotal += t; }
```

with:

```
    minDone += pr.p * t; minTotal += t;
    if (/^p[0-4]$/.test(mod(id).phase)) { coreDone += pr.p * t; coreTotal += t; }
```

## 8. `site/js/course.js`

Replace:

```
    cum += mod(id).hours * 60 - Math.min(pr.minDone, mod(id).hours * 60);
```

with:

```
    cum += (1 - pr.p) * mod(id).hours * 60;
```

## 9. `site/js/md.js`

Replace:

```
  setTimeout(() => { document.addEventListener('pointerdown', outside, true); document.addEventListener('keydown', onKey, true); }, 0);
```

with:

```
  setTimeout(() => { document.addEventListener('pointerdown', outside, true); document.addEventListener('keydown', onKey, true); }, 0);
  window.addEventListener('hashchange', closePop, { once: true });
```

## 10. `site/js/views/home.js`

Replace:

```
  const labSlot = h('div', { class: 'hero-lab' });

```

with:

```
  const lab = ix.labs.find((l) => l.id === 'lab-first-model');
  const labSlot = lab && lab.ready ? h('div', { class: 'hero-lab' }) : null;

```

## 11. `site/js/views/home.js`

Replace:

```
    h('section', { class: 'hero' },
```

with:

```
    h('section', { class: labSlot ? 'hero' : 'hero solo' },
```

## 12. `site/js/views/home.js`

Replace:

```
  const lab = ix.labs.find((l) => l.id === 'lab-first-model');
  let stop = null;
  if (lab && lab.ready) mountLab
```

with:

```
  let stop = null;
  if (labSlot) mountLab
```

## 13. `site/js/views/roadmap.js`

Replace:

```
h('span', { class: 'kind', text: KIND[m.kind] + '  ' })
```

with:

```
h('span', { class: 'kind', text: KIND[m.kind] })
```

## 14. `site/index.html`

Replace:

```
  --font-mono: "JetBrains Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
```

with:

```
  --font-mono: "JetBrains Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, "Anek Devanagari", "Noto Sans Devanagari", "Nirmala UI", monospace;
```

## 15. `site/css/app.css`

Replace:

```
.seg { display: inline-flex; flex-wrap: wrap; border: 2px solid var(--ink); border-radius: 4px; overflow: hidden; }
```

with:

```
.seg { display: inline-flex; flex-wrap: wrap; align-self: flex-start; border: 2px solid var(--ink); border-radius: 4px; overflow: hidden; }
```

## 16. `site/css/app.css`

Replace:

```
.hero h1 { font-weight: 800; font-size: clamp(40px, 6.6vw, 82px); line-height: 1.16; font-stretch: 118%; letter-spacing: -0.02em; }
```

with:

```
.hero h1 { font-weight: 800; font-size: clamp(40px, 6.6vw, 82px); line-height: 1.16; font-stretch: 118%; letter-spacing: -0.02em; padding-top: 0.2em; }
.hero.solo { grid-template-columns: 1fr; }
@media (min-width: 1041px) { .hero:not(.solo) h1 { font-size: clamp(44px, 4.4vw, 82px); } }
```

## 17. `site/css/app.css`

Replace:

```
.mod .kind { color: var(--neel); font-family: var(--font-body); font-weight: 600; }
```

with:

```
.mod .kind { color: var(--neel); font-family: var(--font-body); font-weight: 600; margin-right: 8px; }
```

## 18. `site/css/app.css`

Replace:

```
.step-b .resrow { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; margin: 6px 0 12px; padding: 10px 14px; background: var(--neel-soft); border-left: 4px solid var(--neel); font-size: 16px; line-height: 1.6; max-width: 70ch; }
```

with:

```
.resrow { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; font-size: 16px; line-height: 1.6; max-width: 70ch; }
.step-b .resrow { margin: 6px 0 12px; padding: 10px 14px; background: var(--neel-soft); border-left: 4px solid var(--neel); }
```

## 19. `site/css/app.css`

Replace:

```
.concept:first-child { border-top: 4px solid var(--ink); }
```

with:

```
.concept:first-of-type { border-top: 4px solid var(--ink); }
```

## 20. `site/index.html`

Replace:

```
<script type="module" src="js/app.js"></script>
```

with:

```
<script type="module" src="js/app.js" onerror="document.getElementById('boot-msg').textContent='Site की एक file load नहीं हुई। Page दोबारा खोलकर देखिए।'"></script>
```

## 21. `site/js/course.js`

Replace:

```
  const ok = rebuilds(mid).filter((r) => r.ok && r.day >= first);
```

with:

```
  const ok = rebuilds(mid).filter((r) => r.ok && r.day > first);
```

## 22. `site/js/course.js`

Replace:

```
  for (const mid of order()) { const m = mod(mid); if (m.ready && progress(mid).status !== 'done') return mid; }
  return order()[0];
```

with:

```
  let last = order()[0];
  for (const mid of order()) { const m = mod(mid); if (!m.ready) continue; if (progress(mid).status !== 'done') return mid; last = mid; }
  return last;
```

