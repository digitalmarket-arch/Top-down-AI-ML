#!/usr/bin/env node
// Lists the resources used by the given phases whose link nobody has checked yet.
// A record in tools/authoring/resource-fixes.json settles a resource when it has a `checked` date
// (a real day, YYYY-MM-DD, not in the future), or an empty `url` with a `note` saying why the link was left out.
// It also fails when site/data/resources.json was not rebuilt after a record changed.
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
const doubt = new Map();
for (const f of fs.readdirSync(path.join(root, hiDir)).filter((x) => /^part.*\.json$/.test(x))) {
  for (const r of read(`${hiDir}/${f}`)) if (r.urlConcern) doubt.set(r.id, r.urlConcern);
}

const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
if (!isObject(fixes)) fail(`${fixesFile}: the file must hold one object, { "<resource id>": { ... } }`);

const unknown = args.filter((id) => !phases.has(id));
if (unknown.length) fail(`unknown phase id: ${unknown.join(', ')} (known: ${[...phases.keys()].join(', ')})`);

const isAddress = (v) => {
  if (typeof v !== 'string' || /\s/.test(v) || !v.startsWith('https://')) return false;
  try { return !!new URL(v).hostname; } catch { return false; }
};
// "Today" is taken in the time zone that is furthest ahead (UTC+14), so a date written in India is never "in the future".
const today = new Date(Date.now() + 14 * 3600e3).toISOString().slice(0, 10);
const isDay = (v) => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v) || v > today) return false;
  const d = new Date(v + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};

const entries = new Map(registry.map((r) => [r.id, r]));
const errors = [];
for (const [id, rec] of Object.entries(fixes)) {
  const entry = entries.get(id);
  if (!entry) errors.push(`${id}: ${fixesFile} has a record, but the id is not in the registry`);
  if (!isObject(rec)) { errors.push(`${id}: the record must be an object`); continue; }
  if ('url' in rec && rec.url !== '' && !isAddress(rec.url)) {
    errors.push(`${id}: url is not a usable address; it must start with https:// and have a host and no spaces (${JSON.stringify(rec.url)})`);
    continue;
  }
  if (!entry) continue;
  const stale = ['url', 'checked'].filter((k) => (k === 'checked' || k in rec) && JSON.stringify(rec[k] ?? '') !== JSON.stringify(entry[k] ?? ''));
  if (stale.length) errors.push(`${id}: ${stale.join(' and ')} in site/data/resources.json differs from ${fixesFile}; run node tools/build-index.mjs`);
}
if (errors.length) fail(errors.join('\nERROR '));

// An address that is empty needs a note, whether the record or the registry left it empty.
const settled = (r) => {
  const rec = fixes[r.id];
  if (!rec || ('checked' in rec && !isDay(rec.checked))) return false;
  return (rec.url ?? r.url) ? 'checked' in rec : typeof rec.note === 'string' && !!rec.note.trim();
};
const mods = new Set(args.flatMap((id) => phases.get(id).mods));
const used = registry.filter((r) => r.mods.some((m) => mods.has(m)));
const open = used.filter((r) => !settled(r)).sort((a, b) => (a.id < b.id ? -1 : 1));

for (const r of open) {
  const url = fixes[r.id]?.url ?? r.url;
  console.log(`  ${r.id}  ${url || 'search: ' + r.search}`);
  if (doubt.has(r.id)) console.log(`      doubt: ${doubt.get(r.id)}`);
}
if (open.length) console.log(`FAIL ${open.length} resources of ${args.join(' ')} are not checked (${used.length} used)`);
else console.log(`ok   all ${used.length} resources of ${args.join(' ')} are checked`);
process.exit(open.length ? 1 : 0);
