#!/usr/bin/env node
// Checks that no published id has disappeared from the module files. The learner's ticks, card states and
// drafts are stored under these ids, so a published id never changes and is never reused (spec B3).
// Usage: node tools/check-ids.mjs [--modules <folder>] [--list <file>] [--write]
//   exit 1   a listed id is missing, or a file cannot be read
//   REWORDED the text under an id changed: confirm that it is still the same item, not a reused id
//   --write  save the present ids as the list; only at a publish, and refused while an id is missing
// The list maps each id to its text: "p1m1" to the module title, "p1m1/k3" to the front of card k3.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KINDS = { s: 'step', c: 'concept', k: 'card', q: 'quiz question' };

function fail(lines) {
  for (const l of lines) console.error(l);
  process.exit(1);
}

// An object from a JSON file; the error message names the file.
function readObject(file) {
  let value;
  try { value = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { throw new Error(`ERROR ${file}: ${e.message}`); }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`ERROR ${file}: must hold a JSON object`);
  return value;
}

function readList(file) {
  const list = readObject(file);
  for (const [id, text] of Object.entries(list)) if (typeof text !== 'string') throw new Error(`ERROR ${file}: the text of "${id}" must be a string`);
  return new Map(Object.entries(list));
}

// Every id of one module with its text. What else is wrong with a module is the business of validate.mjs, but in a
// list that is no list its ids would be missed: that is an error here.
function moduleIds(file) {
  const m = readObject(file);
  const id = path.basename(file, '.json');
  const ids = new Map([[id, oneLine(m.title)]]);
  const listOf = (of, name) => {
    if (of?.[name] && !Array.isArray(of[name])) throw new Error(`ERROR ${file}: "${name}" must be a list`);
    return of?.[name] || [];
  };
  const add = (items, text) => { for (const x of items) if (x?.id) ids.set(`${id}/${x.id}`, oneLine(text(x))); };
  for (const st of listOf(m, 'stages')) add(listOf(st, 'steps'), (s) => s.title);
  add(listOf(m, 'concepts'), (c) => c.term);
  add(listOf(m, 'cards'), (c) => c.front);
  add(listOf(m, 'quiz'), (q) => (q.code ? `${q.q} ${q.code}` : q.q)); // many predict questions share one prompt and differ in the code
  return ids;
}

function oneLine(s) { return String(s ?? '').replace(/\s+/g, ' ').trim(); }

function label(id) {
  const [mod, item] = id.split('/');
  return item ? `${mod} ${KINDS[item[0]] || 'item'} ${item}` : `module ${mod}`;
}

let opts;
try {
  opts = parseArgs({ options: { modules: { type: 'string' }, list: { type: 'string' }, write: { type: 'boolean' } } }).values;
} catch (e) {
  fail([`ERROR ${e.message}`]);
}
const dir = path.resolve(opts.modules ?? path.join(ROOT, 'site/data/modules'));
const listFile = path.resolve(opts.list ?? path.join(ROOT, 'tools/authoring/published-ids.json'));

const errors = [];
const attempt = (fn, fallback) => { try { return fn(); } catch (e) { errors.push(e.message.replace(/^(?!ERROR )/, 'ERROR ')); return fallback; } };
const list = attempt(() => readList(listFile), new Map());
const names = attempt(() => fs.readdirSync(dir), []).filter((f) => f.endsWith('.json'));
const now = new Map();
for (const f of names) for (const [id, text] of attempt(() => moduleIds(path.join(dir, f)), [])) now.set(id, text);
if (errors.length) fail(errors);

// A module without its file is one problem, not one per id.
const gone = new Set();
const missing = [];
for (const [id, text] of list) {
  if (now.has(id)) continue;
  const mod = id.split('/')[0];
  if (now.has(mod)) missing.push(`MISSING   ${label(id)}: "${text}"`);
  else if (!gone.has(mod)) {
    gone.add(mod);
    missing.push(`MISSING   ${label(mod)}: there is no ${mod}.json (its title was "${list.get(mod) ?? ''}")`);
  }
}
const reworded = [...list].filter(([id, text]) => now.has(id) && now.get(id) !== text);
const fresh = [...now.keys()].filter((id) => !list.has(id));

for (const l of missing) console.log(l);
for (const [id, text] of reworded) console.log(`REWORDED  ${label(id)}: still the same item?\n   old: ${text}\n   new: ${now.get(id)}`);
console.log(`${list.size} published ids: ${missing.length} missing, ${reworded.length} reworded, ${fresh.length} new`);

if (missing.length) {
  fail([`Put the missing ids back: published ids are never dropped.${opts.write ? ' The list was not written.' : ''}`]);
}
if (opts.write) {
  const order = new Intl.Collator('en', { numeric: true }); // s2 before s10
  const sorted = [...now].sort(([a], [b]) => order.compare(a, b));
  fs.writeFileSync(listFile, `${JSON.stringify(Object.fromEntries(sorted), null, 1)}\n`);
  console.log(`Wrote ${now.size} ids to ${listFile}`);
}
