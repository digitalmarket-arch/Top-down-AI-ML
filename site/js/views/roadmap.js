// Roadmap: every phase is a "word" hanging from its headline bar; the bar fills as the phase is done.
import { h, clear, bus, fmtHours, fmtMonth, fmtSpan, reduceMotion } from '../core.js';
import { course, KIND, mod, progress, phaseProgress, overall, forecast, settings, weeklyMinutes } from '../course.js';

export function roadmap(el) {
  let first = true;
  const draw = () => {
    const ix = course.index;
    const s = settings();
    const fc = forecast(s);
    const all = overall();
    const animate = first && !reduceMotion();
    const phases = ix.phases.map((ph) => {
      const pp = phaseProgress(ph.id);
      const sec = h('section', { class: 'phase', id: 'ph-' + ph.id, style: { '--p': animate ? '0' : String(pp.p) } },
        h('div', { class: 'fill' }),
        h('div', { class: 'phase-info' },
          h('div', { class: 'n', text: `Phase ${ph.n}` }),
          h('h2', { text: ph.title }),
          h('p', { text: ph.goal }),
          h('p', null, h('b', { text: 'सबूत: ' }), ph.proof),
          h('p', { class: 'eta', text: pp.p >= 1 ? 'पूरा हो चुका' : `${fmtHours(ph.hours)}। इस रफ़्तार से ${fmtMonth(fc.phases[ph.id].day)} तक।` })),
        h('ul', { class: 'mods' }, ph.mods.map((id) => {
          const m = mod(id);
          const pr = progress(id);
          return h('li', null, h('a', { class: 'mod', href: '#m-' + id, 'data-s': pr.status },
            h('span', { class: 'id' }, h('span', { text: id }), h('span', null, m.kind !== 'project' ? h('span', { class: 'kind', text: KIND[m.kind] + '  ' }) : null, `${m.hours} घं`)),
            h('b', { text: m.title }),
            pr.status === 'doing' ? h('span', { class: 'small muted', text: `${pr.done}/${pr.total} steps` }) : null,
            m.ready ? null : h('span', { class: 'small muted pending', text: 'content जुड़ रहा है' })));
        })));
      if (animate) requestAnimationFrame(() => requestAnimationFrame(() => sec.style.setProperty('--p', String(pp.p))));
      return sec;
    });
    const page = h('div', { class: 'page' },
      h('div', { class: 'head', style: { '--p': String(all.p) } }, h('div', { class: 'fill' }),
        h('h1', { text: 'शून्य से अपने GPT तक, और उसके आगे' }),
        h('p', { class: 'lede', text: `${ix.totals.modules} modules, ${ix.totals.hours} घंटे। पहले पाँच phases (${ix.totals.coreHours} घंटे) आपको अपने हाथ से GPT बनाने तक ले जाते हैं; बाक़ी तीन agency, vision और research की दिशा में हैं।` }),
        h('ul', { class: 'meta' },
          h('li', null, 'आपकी रफ़्तार: ', h('b', { text: `हफ़्ते में ${fmtHours(Math.round((weeklyMinutes(s) / 60) * 10) / 10)} नया काम` })),
          h('li', null, 'बचा हुआ पूरा रास्ता: ', h('b', { text: fmtSpan(fc.end.weeks) })),
          h('li', null, h('a', { href: '#prefs', text: 'रफ़्तार बदलिए' })))),
      phases);
    clear(el).append(page);
    first = false;
  };
  draw();
  return bus.on('data', draw);
}
