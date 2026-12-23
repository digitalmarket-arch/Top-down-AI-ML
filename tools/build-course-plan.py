#!/usr/bin/env python3
"""Build docs/course-plan.md and docs/resources.md from the course data.

Sources (edit these, never the generated files):
  tools/authoring/briefs.json                 course design: phases, modules, hours, projects, concepts, resources
  tools/authoring/resources.raw.json          resource registry (English research record)
  tools/authoring/resources.hi/*.json         the same resources described in Hinglish (used when present)
  tools/authoring/resource-fixes.json         optional {id: {url, checked, note}}: the result of checking a link's address (website design, B3)
  tools/authoring/course-plan.template.md     the prose of the plan, with {{PLACEHOLDERS}}
  site/data/modules/<id>.json                 written modules (only their rebuild minutes are read here)

Run:  python3 tools/build-course-plan.py
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(ROOT, 'tools', 'authoring')

# ---- the time model. The website's forecast mirrors this (see the website design spec, "Time model"). ----
# All quantities are whole minutes and whole days, so the JavaScript version can match it exactly.
GAPS = [2, 7, 30, 90]  # days between a module's first pass and its 1st repeat, the 1st and 2nd repeat, and so on
QUIZ_GAP = 7           # the delayed quiz comes back once, after a week
QUIZ_REPEAT = 15       # minutes for the delayed quiz
DAILY_FIXED = 15       # every study day: 10 minutes of cards + 5 minutes of diary
WEEKLY_REVIEW = 30     # minutes, taken from the last study day of each week
REBUILD_CAP = 45       # minutes for one rebuild of a module that is not written yet (cap)
MIN_DAY = 10           # the least module work on a study day, however short the day is set
WEEKS_PER_MONTH = 4.345


def rebuild_estimate(hours):
    """Minutes for one rebuild of a module that has no file yet: 7.5 minutes per module hour, rounded up to 5, capped."""
    return min(REBUILD_CAP, 5 * -(-3 * hours // 2))


def day_budget(d, minutes, days, weekend_hours):
    """Minutes for module work on day d (day 0 is the first study day)."""
    w = d % 7
    if w >= days:
        return 0
    b = max(MIN_DAY, minutes - DAILY_FIXED)
    if w == days - 1:
        b = max(0, b + weekend_hours * 60 - WEEKLY_REVIEW)
    return b


def simulate(order, first_pass, rebuild, minutes, days, weekend_hours, existing=()):
    """Day-by-day plan: due repeats first (oldest first), then the next module's first pass.

    A module's rebuild comes back GAPS[0] days after its first pass ends, and each later round GAPS[k] days
    after the round before it was done. The delayed quiz comes back once, QUIZ_GAP days after the first pass.
    `existing` holds repeats that already exist, as (due day, minutes, module id, round).
    Returns ({module id: day its first pass finishes}, day the last repeat is done)."""
    due = []      # [due day, sequence, minutes left, module id, round]; round 0 is the delayed quiz
    finish = {}
    left = [first_pass[m] for m in order]
    i, d, seq, last = 0, 0, 0, 0
    for day, mins, mid, rnd in existing:   # repeats that already exist (the website passes the learner's real ones)
        seq += 1
        due.append([max(0, day), seq, mins, mid, rnd])
    while i < len(order) or due:
        b = day_budget(d, minutes, days, weekend_hours)
        if b:
            due.sort()
            later = []
            for item in due:
                if item[0] > d or not b:
                    break
                take = min(b, item[2])
                item[2] -= take
                b -= take
                last = d
                if item[2] == 0 and 0 < item[4] < len(GAPS):
                    seq += 1
                    later.append([d + GAPS[item[4]], seq, rebuild[item[3]], item[3], item[4] + 1])
            due = [x for x in due if x[2] > 0] + later
            while b and i < len(order):
                take = min(b, left[i])
                left[i] -= take
                b -= take
                last = d
                if left[i] == 0:
                    m = order[i]
                    finish[m] = d
                    due.append([d + GAPS[0], seq + 1, rebuild[m], m, 1])
                    due.append([d + QUIZ_GAP, seq + 2, QUIZ_REPEAT, m, 0])
                    seq += 2
                    i += 1
        d += 1
        if d > 40000:
            sys.exit('simulate: this pace never finishes')
    return finish, last


PACES = [  # key, label, minutes per day, days per week, extra weekend hours
    ('A', 'सिर्फ़ 1 घंटा रोज़', 60, 7, 0),
    ('B', '1 घंटा रोज़ + weekend पर 2 घंटे', 60, 7, 2),
    ('C', '1 घंटा रोज़ + weekend पर 4 घंटे', 60, 7, 4),
    ('D', '2 घंटे रोज़', 120, 7, 0),
]

KIND = {'project': 'Project', 'foundation': 'नींव', 'checkpoint': 'Checkpoint', 'sprint': 'Agency sprint'}
LANG = {'hinglish': 'Hinglish', 'hindi': 'Hindi', 'english': 'English', 'hindi-dub': 'English, Hindi audio के साथ', 'multi': 'कई भाषाएँ'}
COST = {'free': 'Free', 'freemium': 'कुछ हिस्सा paid', 'paid': 'Paid'}
CATS = [
    ('hinglish', 'Hinglish और Hindi के मुख्य स्रोत'),
    ('python', 'Python और data के औज़ार'),
    ('core', 'Machine learning और deep learning की रीढ़'),
    ('maths', 'गणित'),
    ('data', 'Datasets'),
    ('llm', 'Language models और LLM applications'),
    ('vision', 'Vision और image generation'),
    ('research', 'Research की गहराई'),
    ('tools', 'Tools, compute और AI tutors'),
    ('science', 'सीखने का विज्ञान'),
    ('community', 'Community और जवाबदेही'),
]
MATH_OVERRIDE = {  # learner-facing wording where the brief is written as a note to the module author
    'p0m3': ['छोटा diagnostic: भिन्न और प्रतिशत, ऋणात्मक संख्याएँ, सरल समीकरण हल करना, graph पढ़ना (ढलान), घात, और बुनियादी probability। जो हिस्सा कमज़ोर निकले, सिर्फ़ उसी की Khan Academy unit।'],
    'p2m5': ['Exponent और log (log गुणा को जोड़ में बदलता है); probability के नियम; sigmoid का derivative σ(1-σ); log loss को "आश्चर्य" की तरह समझना।'],
}


def load(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def learning_order(mods):
    """Phase modules in order; each sprint comes right after the module named in its `after`."""
    sprints = [m for m in mods if m['kind'] == 'sprint']
    out = []
    for m in mods:
        if m['kind'] == 'sprint':
            continue
        out.append(m)
        out.extend(s for s in sprints if s.get('after') == m['id'])
    missing = [s['id'] for s in sprints if s not in out]
    if missing:
        sys.exit(f'sprints with an unknown `after`: {missing}')
    return out


def fixture_cases(mod_ids, first_pass, rebuild):
    """Small scenarios for the website's own forecast: a learner part-way through, with repeats waiting."""
    def case(name, order, fp, minutes, days, weekend, existing):
        finish, end = simulate(order, fp, rebuild, minutes, days, weekend, existing)
        return {'name': name, 'order': order, 'firstPass': fp, 'minutes': minutes, 'days': days, 'weekend': weekend,
                'due': [{'day': d, 'minutes': m, 'id': i, 'round': r} for d, m, i, r in existing],
                'finish': finish, 'end': end}
    three = mod_ids[3:6]
    return [
        case('one repeat waiting, one short module', [mod_ids[1]], {mod_ids[1]: 60}, 60, 7, 0, [(0, 45, mod_ids[0], 4)]),
        case('overdue repeats and a module half done', three, {three[0]: 95, three[1]: first_pass[three[1]], three[2]: first_pass[three[2]]},
             60, 7, 2, [(-3, 25, mod_ids[0], 1), (0, 15, mod_ids[1], 0), (5, 25, mod_ids[2], 3)]),
        case('five days a week with a long weekend block', mod_ids[:4], {m: first_pass[m] for m in mod_ids[:4]}, 45, 5, 4, []),
        case('only repeats left', [], {}, 30, 6, 0, [(2, 45, mod_ids[10], 2), (2, 15, mod_ids[10], 0), (40, 45, mod_ids[9], 4)]),
    ]


def weekly_work(minutes, days, weekend_hours):
    """Minutes a week left for module steps, repeat rebuilds and delayed quizzes."""
    return sum(day_budget(d, minutes, days, weekend_hours) for d in range(7))


def span(day):
    """A day number (0 = first study day) as a rough Hinglish duration."""
    weeks = (day + 1) / 7
    months = weeks / WEEKS_PER_MONTH
    if weeks < 9.5:
        w = max(1, round(weeks))
        return f'लगभग {w} हफ़्ता' if w == 1 else f'लगभग {w} हफ़्ते'
    if months < 11.75:
        whole, half = divmod(round(months * 2), 2)
        if not half:
            return f'लगभग {whole} महीने'
        return 'लगभग ढाई महीने' if whole == 2 else f'लगभग साढ़े {whole} महीने'
    years, rest = divmod(round(months), 12)
    if not years:
        return f'लगभग {rest} महीने'
    return f'लगभग {years} साल' + (f' {rest} महीना' if rest == 1 else f' {rest} महीने' if rest else '')


MONTHS_HI = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर']


def hdate(day):
    """'2026-12-23' as '23 दिसंबर 2026'."""
    y, m, d = (int(x) for x in day.split('-'))
    return f'{d} {MONTHS_HI[m - 1]} {y}'


def hours_text(h):
    return f'{h:g} घंटे'


def main():
    briefs = load(os.path.join(A, 'briefs.json'))
    mods = briefs['modules']
    by_id = {m['id']: m for m in mods}
    order = learning_order(mods)
    phases = [p for p in briefs['phases'] if p['id'] != 's']
    labs = {l['id']: l for l in briefs['labs']}

    raw = {e['id']: e for e in load(os.path.join(A, 'resources.raw.json'))}
    hi = {}
    for f in sorted(glob.glob(os.path.join(A, 'resources.hi', '*.json'))):
        for e in load(f):
            hi[e['id']] = e
    fixes_path = os.path.join(A, 'resource-fixes.json')
    fixes = load(fixes_path) if os.path.exists(fixes_path) else {}

    used_in = {}
    for m in order:
        for rid in m['resources']:
            if rid not in raw:
                sys.exit(f"{m['id']}: unknown resource id {rid}")
            used_in.setdefault(rid, []).append(m['id'])
    # A written module can lead to more than its brief planned: count what its steps and concepts really use.
    for m in order:
        p = os.path.join(ROOT, 'site', 'data', 'modules', m['id'] + '.json')
        if not os.path.exists(p):
            continue
        mod = load(p)
        # the same places as tools/build-index.mjs: links in the text, steps, concepts, maths
        found = re.findall(r'\(res:([a-z0-9-]+)\)', json.dumps(mod))
        found += [s.get('res') for st in mod['stages'] for s in st['steps']]
        found += [d.get('res') for c in mod['concepts'] for d in c.get('deep', [])] + [x.get('res') for x in mod['math']]
        for rid in found:
            if rid and m['id'] not in used_in.setdefault(rid, []):
                used_in[rid].append(m['id'])

    def rebuild_min(m):
        p = os.path.join(ROOT, 'site', 'data', 'modules', m['id'] + '.json')
        if os.path.exists(p):
            return load(p)['rebuild']['minutes']
        return rebuild_estimate(m['hours'])

    mod_ids = [m['id'] for m in order]
    first_pass = {m['id']: m['hours'] * 60 for m in order}
    rebuild = {m['id']: rebuild_min(m) for m in order}
    runs = {pc[0]: simulate(mod_ids, first_pass, rebuild, *pc[2:]) for pc in PACES}

    # ---- milestones: the last module of each phase, with any sprint that follows it ----
    cum, hours_at = 0, {}
    for m in order:
        cum += m['hours']
        hours_at[m['id']] = cum
    last_of = {}
    for p in phases:
        i = max(k for k, m in enumerate(order) if m['phase'] == p['id'])
        while i + 1 < len(order) and order[i + 1]['kind'] == 'sprint':
            i += 1
        last_of[p['id']] = order[i]['id']
    total_hours, core_hours = hours_at[mod_ids[-1]], hours_at[last_of['p4']]
    repeat_minutes = sum(len(GAPS) * rebuild[i] + QUIZ_REPEAT for i in mod_ids)

    def eta(mid, pace_key):
        return span(runs[pace_key][0][mid])

    milestone_label = {
        'p0': 'औज़ार, सीखने का system और पहला agency sprint',
        'p1': 'खाली notebook से अपना image classifier, और काम भर का Python',
        'p2': 'Data, classical ML और हाथ से gradient descent',
        'p3': 'Neural network अंदर से: backprop, PyTorch, CNN',
        'p4': 'अपना GPT, खाली notebook से',
        'p5': 'Agency के लिए AI: RAG, evals, fine-tuning, agents',
        'p6': 'Vision और image generation',
        'p7': 'Research की गहराई (पूरा course)',
    }
    tl = ['| पड़ाव | जुड़ते हुए घंटे (पहली बार सीखने के) | ' + ' | '.join(p[1] for p in PACES) + ' |',
          '|---|---|' + '---|' * len(PACES)]
    for p in phases:
        mid = last_of[p['id']]
        name = f"Phase {p['n']} तक: {milestone_label[p['id']]}"
        if p['id'] == 'p4':
            name = f'**{name}**'
        tl.append(f'| {name} | {hours_at[mid]:g} | ' + ' | '.join(eta(mid, pc[0]) for pc in PACES) + ' |')
    timeline = '\n'.join(tl)

    # ---- the first modules, week by week ----
    fw = ['| Module | घंटे | ' + ' | '.join(f'{pc[1]}: पूरा होगा' for pc in PACES[:2]) + ' |', '|---|---|---|---|']
    for m in order[:6]:
        cells = ' | '.join(f"हफ़्ता {runs[pc[0]][0][m['id']] // 7 + 1}" for pc in PACES[:2])
        fw.append(f"| `{m['id']}` {m['title']} | {m['hours']:g} | {cells} |")
    first_weeks = '\n'.join(fw)

    # ---- resource helpers ----
    def res_url(rid):
        e = hi.get(rid) or {}
        fx = fixes.get(rid) or {}
        # One rule, shared with tools/build-index.mjs (website design, B3): a fix record's `url` wins, also when it is
        # empty; an address in doubt (`urlConcern`) is shown only once a fix record carries the date it was checked.
        url = fx['url'] if 'url' in fx else (e.get('url') or raw[rid].get('url') or '')
        if not url.startswith('https://') or 'classcentral.com' in url or (e.get('urlConcern') and not fx.get('checked')):
            return ''
        return url

    def res_checked(rid):
        """What is known about a resource's link, in the same three steps the website shows."""
        day = (fixes.get(rid) or {}).get('checked') or ''
        if day:
            return f'Link का पता जाँचा गया: {hdate(day)}'
        return 'Search में दिखा था; link का पता अभी जाँचा नहीं गया' if raw[rid]['verified_by_search'] else 'Link अभी जाँचा नहीं गया'

    def res_lang(rid):
        if rid in hi:
            return LANG.get(hi[rid]['lang'], hi[rid]['lang'])
        s = raw[rid]['lang_en']
        if s.startswith('Hinglish'):
            return 'Hinglish'
        if s.startswith('Hindi'):
            return 'Hindi'
        if 'Hindi audio' in s:
            return 'English, Hindi audio के साथ'
        return 'English' if s.startswith('English') else s

    def res_cost(rid):
        if rid in hi:
            return COST.get(hi[rid]['cost'], hi[rid]['cost'])
        s = raw[rid]['cost_en']
        return 'Free' if s.startswith('Free') else 'कुछ हिस्सा paid' if 'free' in s.lower() else 'Paid'

    def res_short(rid):
        e = raw[rid]
        by = re.split(r' \(| / |;', e['by'])[0].strip()
        if len(by) > 44:
            by = by[:44].rsplit(',', 1)[0] + ' और साथी'
        tags = [res_lang(rid)]
        if res_cost(rid) != 'Free':
            tags.append(res_cost(rid))
        return f"{e['title']} [{by}; {', '.join(tags)}]"

    # ---- roadmap ----
    seq = {m['id']: i + 1 for i, m in enumerate(order)}
    road = []
    for p in phases:
        pm = [m for m in order if m['phase'] == p['id'] or (m['kind'] == 'sprint' and by_id[m['after']]['phase'] == p['id'])]
        own_hours = sum(m['hours'] for m in pm if m['kind'] != 'sprint')
        mid = last_of[p['id']]
        road.append(f"### Phase {p['n']}: {p['title']} ({p['sub']})\n")
        road.append(f"**लक्ष्य:** {p['goal']}\n")
        road.append(f"**सबूत (phase के आख़िर में आपके हाथ में):** {p['proof']}\n")
        road.append(f"**समय:** इस phase के {own_hours:g} घंटे। शुरू से यहाँ तक कुल {hours_at[mid]:g} घंटे: \"{PACES[1][1]}\" पर {eta(mid, 'B')}, \"{PACES[0][1]}\" पर {eta(mid, 'A')}।\n")
        road.append('| क्रम | Module | घंटे | प्रकार |\n|---|---|---|---|')
        for m in pm:
            road.append(f"| {seq[m['id']]} | `{m['id']}` {m['title']} | {m['hours']:g} | {KIND[m['kind']]} |")
        road.append('')
        for m in pm:
            road.append(f"**`{m['id']}` {m['title']}**\n")
            road.append(f"- क्या बनेगा: {m['project']}")
            road.append(f"- Concepts: {', '.join(m['concepts'])}")
            rs = m['resources']
            shown = '; '.join(res_short(r) for r in rs[:4])
            more = f'; और {len(rs) - 4} (पूरी सूची `docs/resources.md` में)' if len(rs) > 4 else ''
            road.append(f'- मुख्य resources: {shown}{more}')
            math = MATH_OVERRIDE.get(m['id'], m.get('math') or [])
            if math:
                road.append(f"- गणित: {' '.join(math)}")
            if m.get('labs'):
                road.append(f"- Website की labs: {', '.join(labs[x]['title'] for x in m['labs'])}")
            road.append('')
    roadmap = '\n'.join(road).rstrip()

    # ---- docs/resources.md ----
    n_hi = sum(1 for rid in raw if rid in hi)
    out = ['<!-- Generated by tools/build-course-plan.py. Edit the sources named in that file, not this one. -->',
           '# AI साधना: resources की पूरी सूची', '',
           f'इस course में {len(raw)} resources चुनकर रखे गए हैं; इनमें से {len(used_in)} किसी न किसी module में सीधे इस्तेमाल होते हैं, बाक़ी वैकल्पिक या आगे पढ़ने के लिए हैं। चुनने का तरीका और "क्या नहीं चुना" `docs/course-plan.md` में है।', '',
           '**कैसे पढ़ें**', '',
           '- **दर्जा S** = course की रीढ़; **A** = मज़बूत सहारा; **B** = वैकल्पिक या ख़ास ज़रूरत के लिए।',
           '- **Link का पता जाँचा गया** का मतलब है कि लिखी हुई तारीख़ को web search में यही पता उसी नाम और लेखक के साथ दिखा था; हर page खोलकर नहीं देखा गया। कोई link न खुले तो resource का नाम search कीजिए।',
           '- **Search में दिखा था** का मतलब है कि resource और उसकी जानकारी दिसंबर 2026 की web search में दिखी थी, पर link का पता मिलाना बाक़ी है। **Link अभी जाँचा नहीं गया** का मतलब है कि link याद से लिखा गया है।',
           '- क़ीमतें और free सीमाएँ बदलती रहती हैं। पैसे देने से पहले हमेशा official page देखिए।', '']
    if n_hi < len(raw):
        out += [f'> अभी {len(raw)} में से {n_hi} resources का विवरण Hinglish में है; बाक़ी का विवरण फ़िलहाल English में है।', '']
    for cat, title in CATS:
        ids = [rid for rid, e in raw.items() if e['cat'] == cat]
        if not ids:
            continue
        out += [f'## {title} ({len(ids)})', '']
        for rid in sorted(ids, key=lambda r: ('SAB'.index(raw[r]['tier']), raw[r]['title'].lower())):
            e, h_ = raw[rid], hi.get(rid)
            url = res_url(rid)
            name = f"[{e['title']}]({url})" if url else e['title']
            out.append(f"**{name}**, {e['by']}")
            cost = res_cost(rid)
            note = (h_ or {}).get('costNote') or ''
            if note:
                cost += f' ({note})'
            mods_txt = ', '.join(used_in.get(rid, [])) or 'वैकल्पिक'
            out.append(f"- भाषा: {res_lang(rid)}। खर्च: {cost}। दर्जा: {e['tier']}। Modules: {mods_txt}। {res_checked(rid)}।")
            if not url:
                out.append(f"- Link: पक्का link नहीं मिला; ऐसे खोजिए: {(h_ or {}).get('search') or e['title'] + ' ' + e['by']}")
            if h_:
                out.append(f"- क्या है: {h_['what']}")
                out.append(f"- कैसे इस्तेमाल करें: {h_['use']}")
                if h_.get('caveat'):
                    out.append(f"- ध्यान रखें: {h_['caveat']}")
            else:
                out.append(f"- What it is: {e['covers_en']}")
                out.append(f"- How to use it: {e['use_en']}")
                if e.get('caveats_en'):
                    out.append(f"- Watch out: {e['caveats_en']}")
            out.append('')
    os.makedirs(os.path.join(ROOT, 'docs'), exist_ok=True)
    with open(os.path.join(ROOT, 'docs', 'resources.md'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(out).rstrip() + '\n')

    # ---- docs/course-plan.md ----
    kinds = {k: sum(1 for m in mods if m['kind'] == k) for k in KIND}
    langs = {}
    for rid in raw:
        langs[res_lang(rid)] = langs.get(res_lang(rid), 0) + 1
    wa, wb = weekly_work(*PACES[0][2:]), weekly_work(*PACES[1][2:])
    core, final = last_of['p4'], mod_ids[-1]
    values = {
        'TIMELINE': timeline,
        'FIRST_WEEKS': first_weeks,
        'ROADMAP': roadmap,
        'N_MODULES': len(mods), 'N_PHASES': len(phases), 'N_SPRINTS': kinds['sprint'], 'N_PROJECTS': kinds['project'],
        'N_CHECKPOINTS': kinds['checkpoint'], 'N_FOUNDATIONS': kinds['foundation'], 'N_LABS': len(labs),
        'N_CHECKED': sum(1 for rid in raw if (fixes.get(rid) or {}).get('checked')),
        'N_UNVERIFIED': sum(1 for rid, e in raw.items() if not e['verified_by_search'] and not (fixes.get(rid) or {}).get('checked')),
        'H_TOTAL': f'{total_hours:g}', 'H_CORE': f'{core_hours:g}',
        'H_EXTRA_TOTAL': f'{round(repeat_minutes / 60 / 5) * 5:g}',
        'PCT_EXTRA': f'{round(repeat_minutes / 60 / total_hours * 100):g}',
        'WORK_A': f'{wa / 60:g}', 'WORK_B': f'{wb / 60:g}',
        'CORE_A': eta(core, 'A'), 'CORE_B': eta(core, 'B'), 'CORE_C': eta(core, 'C'), 'CORE_D': eta(core, 'D'),
        'ALL_A': eta(final, 'A'), 'ALL_B': eta(final, 'B'), 'ALL_C': eta(final, 'C'), 'ALL_D': eta(final, 'D'),
        'P1_A': eta(last_of['p1'], 'A'), 'P1_B': eta(last_of['p1'], 'B'),
        'P1M1_A': eta('p1m1', 'A'), 'P1M1_B': eta('p1m1', 'B'),
        'P0_HOURS': f"{sum(m['hours'] for m in mods if m['phase'] == 'p0'):g}",
        'N_RES': len(raw), 'N_RES_USED': len(used_in),
        'N_RES_HINGLISH': langs.get('Hinglish', 0) + langs.get('Hindi', 0) + langs.get('English, Hindi audio के साथ', 0),
        'N_RES_FREE': sum(1 for rid in raw if res_cost(rid) == 'Free'),
        'REBUILD_MIN': min(rebuild.values()), 'REBUILD_MAX': max(rebuild.values()),
        'QUIZ_REPEAT': QUIZ_REPEAT, 'WEEKLY_REVIEW': WEEKLY_REVIEW, 'DAILY_FIXED': DAILY_FIXED,
        'N_WRITTEN': len(glob.glob(os.path.join(ROOT, 'site', 'data', 'modules', '*.json'))),
    }
    # the same numbers, for the website's forecast test
    ref = {
        'note': 'Generated by tools/build-course-plan.py. A fresh learner; day 0 is the first study day. The website forecast must reproduce these day numbers.',
        'model': {'gaps': GAPS, 'quizGap': QUIZ_GAP, 'quizMinutes': QUIZ_REPEAT, 'dailyFixed': DAILY_FIXED, 'weeklyReview': WEEKLY_REVIEW, 'rebuildCap': REBUILD_CAP, 'minDay': MIN_DAY},
        'order': mod_ids,
        'firstPass': first_pass,
        'rebuild': rebuild,
        'paces': [{'key': pc[0], 'minutes': pc[2], 'days': pc[3], 'weekend': pc[4], 'weeklyMinutes': weekly_work(*pc[2:]),
                   'finish': runs[pc[0]][0], 'end': runs[pc[0]][1]} for pc in PACES],
        'cases': fixture_cases(mod_ids, first_pass, rebuild),
    }
    os.makedirs(os.path.join(ROOT, 'tests', 'fixtures'), exist_ok=True)
    with open(os.path.join(ROOT, 'tests', 'fixtures', 'forecast-reference.json'), 'w', encoding='utf-8') as f:
        json.dump(ref, f, ensure_ascii=False, indent=1)
        f.write('\n')
    tpl = open(os.path.join(A, 'course-plan.template.md'), encoding='utf-8').read()
    text = re.sub(r'\{\{([A-Z0-9_]+)\}\}', lambda m: str(values[m.group(1)]) if m.group(1) in values else sys.exit(f'unknown placeholder {m.group(0)}'), tpl)
    with open(os.path.join(ROOT, 'docs', 'course-plan.md'), 'w', encoding='utf-8') as f:
        f.write('<!-- Generated by tools/build-course-plan.py from tools/authoring/course-plan.template.md and the course data. Edit those, not this file. -->\n' + text.rstrip() + '\n')

    print(f'course-plan.md: {len(mods)} modules, {total_hours:g} h first pass + {repeat_minutes / 60:.0f} h of repeats; '
          f'own GPT after {core_hours:g} h: {values["CORE_A"]} / {values["CORE_B"]} / {values["CORE_C"]} / {values["CORE_D"]}')
    for pc in PACES:
        fin, end = runs[pc[0]]
        print(f"  pace {pc[0]} ({weekly_work(*pc[2:])} min/week): p1m1 day {fin['p1m1']}, phase ends " + ', '.join(f"{k} {fin[v]}" for k, v in last_of.items()) + f', all repeats done day {end}')
    print(f'resources.md: {len(raw)} resources, {n_hi} described in Hinglish, {len(used_in)} used by modules')
    print('values:', {k: v for k, v in values.items() if k not in ('TIMELINE', 'ROADMAP', 'FIRST_WEEKS')})


if __name__ == '__main__':
    main()
