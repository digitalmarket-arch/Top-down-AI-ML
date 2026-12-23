#!/usr/bin/env node
// Lists the resources used by the given phases whose link nobody has checked yet.
// A record in tools/authoring/resource-fixes.json settles a resource when it has a `checked` date
// (a real day, YYYY-MM-DD, from December 2026 on and not in the future), or an empty `url` with a `note` saying why the link was left out.
// It also fails when site/data/resources.json was not rebuilt after a record or a source address changed.
// Usage: node tools/check-resources-checked.mjs [--root <dir>] <phase id> [...]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
let root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = args.indexOf('--root');
if (at >= 0) root = path.resolve(args.splice(at, 2)[1] || '.');
if (!args.length) {
  console.log('Usage: node tools/check-resources-checked.mjs <phase id> [...]   (for example: p0 p1)');
  process.exit(1);
}

const fail = (m) => { console.log('ERROR ' + m); process.exit(1); };
const read = (p) => {
  try { return JSON.parse(fs.readFileSync(path.join(root, p), 'utf8')); } catch (e) { return fail(`${p}: ${e.message}`); }
};

const phases = new Map(read('site/data/index.json').phases.map((p) => [p.id, p]));
const registry = read('site/data/resources.json');
const fixesFile = 'tools/authoring/resource-fixes.json';
const fixes = fs.existsSync(path.join(root, fixesFile)) ? read(fixesFile) : {};
const hiDir = 'tools/authoring/resources.hi';
// The source entry of a resource, as in tools/build-index.mjs: the Hinglish one, else the raw one.
const source = new Map(read('tools/authoring/resources.raw.json').map((r) => [r.id, { url: r.url }]));
for (const f of fs.readdirSync(path.join(root, hiDir)).filter((x) => x.endsWith('.json'))) {
  for (const r of read(`${hiDir}/${f}`)) source.set(r.id, r);
}

const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
if (!isObject(fixes)) fail(`${fixesFile}: the file must hold one object, { "<resource id>": { ... } }`);

const unknown = args.filter((id) => !phases.has(id));
if (unknown.length) fail(`unknown phase id: ${unknown.join(', ')} (known: ${[...phases.keys()].join(', ')})`);

// Spaces and everything that leaves no mark on the screen: control and zero-width characters, fillers, the empty Braille cell.
const BLANK = /[\s\p{C}\p{Default_Ignorable_Code_Point}\u2800]/u;
const isAddress = (v) => {
  if (typeof v !== 'string' || BLANK.test(v)) return false;
  // The host is read from the text itself, since new URL() repairs typing errors ("https:///x" becomes the host x).
  const host = /^https:\/\/((?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)(?:[/?#:]|$)/i.exec(v)?.[1];
  try { return !!host && new URL(v).hostname === host.toLowerCase(); } catch { return false; }
};
// "Today" is taken in the time zone that is furthest ahead (UTC+14), so a date written in India is never "in the future".
const today = new Date(Date.now() + 14 * 3600e3).toISOString().slice(0, 10);
const FIRST_DAY = '2026-12-01';   // no link was checked before this month
const isDay = (v) => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v) || v < FIRST_DAY || v > today) return false;
  const d = new Date(v + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};

// The link rule of the website design, B3: a record's `url` wins over the source entry's; then some addresses are dropped.
const urlFits = (id, rec, shown) => {
  const src = source.get(id) || {};
  const url = rec.url ?? src.url ?? '';
  const dropped = !url.startsWith('https://') || url.includes('classcentral.com') || (!!src.urlConcern && !rec.checked);
  return shown === url || (dropped && shown === '');
};

const entries = new Map(registry.map((r) => [r.id, r]));
const errors = [];
for (const [id, rec] of Object.entries(fixes)) {
  const entry = entries.get(id);
  if (!entry) errors.push(`${id}: ${fixesFile} has a record, but the id is not in the registry`);
  if (!isObject(rec)) { errors.push(`${id}: the record must be an object`); continue; }
  if ('url' in rec && rec.url !== '' && !isAddress(rec.url)) {
    errors.push(`${id}: url is not a usable address; it must start with https://, have a host with a dot in it, and hold no spaces or invisible characters (${JSON.stringify(rec.url)})`);
    continue;
  }
  if (/classcentral\.com/i.test(rec.url ?? '')) {
    errors.push(`${id}: url is on classcentral.com, a catalogue page that the site never links to; write the resource's own address, or "" and a note`);
    continue;
  }
  if (!entry) continue;
  const stale = [];
  if (!urlFits(id, rec, entry.url ?? '')) stale.push('url');
  if (JSON.stringify(rec.checked ?? '') !== JSON.stringify(entry.checked ?? '')) stale.push('checked');
  if (stale.length) errors.push(`${id}: ${stale.join(' and ')} in site/data/resources.json differs from ${fixesFile} and the source entry; run node tools/build-index.mjs`);
}
if (errors.length) fail(errors.join('\nERROR '));

// A note says something when a letter or a digit is left after the characters nobody can see (U+3164 counts as a letter).
const isNote = (v) => typeof v === 'string' && /[\p{L}\p{N}]/u.test(v.replace(new RegExp(BLANK, 'gu'), ''));
// An address that is empty needs a note, whether the record or the registry left it empty.
const settled = (r) => {
  const rec = fixes[r.id];
  if (!rec || ('checked' in rec && !isDay(rec.checked))) return false;
  return (rec.url ?? r.url) ? 'checked' in rec : isNote(rec.note);
};
const mods = new Set(args.flatMap((id) => phases.get(id).mods));
const used = registry.filter((r) => r.mods.some((m) => mods.has(m)));
const open = used.filter((r) => !settled(r)).sort((a, b) => (a.id < b.id ? -1 : 1));

for (const r of open) {
  const url = fixes[r.id]?.url ?? r.url;
  console.log(`  ${r.id}  ${url || 'search: ' + r.search}`);
  const doubt = source.get(r.id)?.urlConcern;
  if (doubt) console.log(`      doubt: ${doubt}`);
}
if (open.length) console.log(`FAIL ${open.length} resources of ${args.join(' ')} are not checked (${used.length} used)`);
else console.log(`ok   all ${used.length} resources of ${args.join(' ')} are checked`);
process.exit(open.length ? 1 : 0);
