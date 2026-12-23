#!/usr/bin/env node
// Lists the resources used by the given phases whose link nobody has checked yet.
// A record in tools/authoring/resource-fixes.json settles a resource when it has a `checked` date
// (YYYY-MM-DD), or an empty `url` with a `note` saying why the link was left out.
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

const unknown = args.filter((id) => !phases.has(id));
if (unknown.length) fail(`unknown phase id: ${unknown.join(', ')} (known: ${[...phases.keys()].join(', ')})`);

const ids = new Set(registry.map((r) => r.id));
const errors = [];
for (const [id, rec] of Object.entries(fixes)) {
  if (!ids.has(id)) errors.push(`${id}: ${fixesFile} has a record, but the id is not in the registry`);
  if (!rec || typeof rec !== 'object') errors.push(`${id}: the record must be an object`);
  else if ('url' in rec && rec.url !== '' && !String(rec.url).startsWith('https://')) errors.push(`${id}: url does not start with https:// (${rec.url})`);
}
if (errors.length) fail(errors.join('\nERROR '));

const settled = (rec) => !!rec && (/^\d{4}-\d{2}-\d{2}$/.test(rec.checked) || (rec.url === '' && !!String(rec.note || '').trim()));
const mods = new Set(args.flatMap((id) => phases.get(id).mods));
const used = registry.filter((r) => r.mods.some((m) => mods.has(m)));
const open = used.filter((r) => !settled(fixes[r.id])).sort((a, b) => (a.id < b.id ? -1 : 1));

for (const r of open) {
  const url = fixes[r.id]?.url ?? r.url;
  console.log(`  ${r.id}  ${url || 'search: ' + r.search}`);
  if (doubt.has(r.id)) console.log(`      doubt: ${doubt.get(r.id)}`);
}
if (open.length) console.log(`FAIL ${open.length} resources of ${args.join(' ')} are not checked (${used.length} used)`);
else console.log(`ok   all ${used.length} resources of ${args.join(' ')} are checked`);
process.exit(open.length ? 1 : 0);
