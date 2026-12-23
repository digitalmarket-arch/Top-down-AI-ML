#!/usr/bin/env node
// Validates the Hinglish resource entries in tools/authoring/resources.hi/*.json against the raw registry.
// Usage: node tools/validate-resources.mjs [file ...]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const raw = new Map(JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/authoring/resources.raw.json'), 'utf8')).map((r) => [r.id, r]));
const dir = path.join(ROOT, 'tools/authoring/resources.hi');
const files = process.argv.length > 2 ? process.argv.slice(2).map((f) => path.resolve(f)) : fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => path.join(dir, f));
const KIND = new Set(['video', 'playlist', 'course', 'book', 'article', 'paper', 'docs', 'tool', 'dataset', 'interactive', 'code', 'community', 'programme']);
const LANG = new Set(['hinglish', 'hindi', 'english', 'hindi-dub', 'multi']);
const COST = new Set(['free', 'freemium', 'paid']);
const LEVEL = new Set(['beginner', 'intermediate', 'advanced']);
const DEV = /[\u0900-\u097F]/g, LAT = /[A-Za-z]/g;
let bad = 0;
const seen = new Set();
for (const f of files) {
  const errs = [];
  let arr;
  try { arr = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { console.log(`FAIL ${f}: ${e.message}`); bad++; continue; }
  if (!Array.isArray(arr)) { console.log(`FAIL ${f}: not an array`); bad++; continue; }
  for (const r of arr) {
    const E = (m) => errs.push(`${r.id}: ${m}`);
    const src = raw.get(r.id);
    if (!src) { E('id is not in the raw registry'); continue; }
    if (seen.has(r.id)) E('duplicate id'); seen.add(r.id);
    if (r.title !== src.title) E('title must be copied unchanged');
    if (r.by !== src.by) E('by must be copied unchanged');
    if (r.url !== src.url && !r.urlConcern) E('url changed without urlConcern');
    if (!KIND.has(r.kind)) E(`kind "${r.kind}" is not valid`);
    if (!LANG.has(r.lang)) E(`lang "${r.lang}" is not valid`);
    if (!COST.has(r.cost)) E(`cost "${r.cost}" is not valid`);
    if (!LEVEL.has(r.level)) E(`level "${r.level}" is not valid`);
    if (!['S', 'A', 'B'].includes(r.tier) || r.tier !== src.tier) E('tier must be copied unchanged');
    if (!(r.hours === null || (typeof r.hours === 'number' && r.hours > 0 && r.hours < 2000))) E('hours must be a number or null');
    for (const k of ['what', 'use']) {
      if (typeof r[k] !== 'string' || r[k].length < 30) { E(`${k} is missing or too short`); continue; }
      if (r[k].length > 420) E(`${k} is longer than 420 characters`);
    }
    for (const k of ['what', 'use', 'caveat', 'costNote']) {
      const v = r[k];
      if (typeof v !== 'string') { E(`${k} must be a string (may be empty for caveat and costNote)`); continue; }
      if (/https?:\/\/|www\./.test(v)) E(`${k} contains a URL`);
      if (/\$/.test(v)) E(`${k} contains a dollar sign; write USD`);
      if (/[\u0000-\u001F]/.test(v)) E(`${k} contains a control character or line break`);
      const d = (v.match(DEV) || []).length, l = (v.match(LAT) || []).length;
      if (k !== 'costNote' && d + l > 60 && d / (d + l) < 0.35) E(`${k} is only ${Math.round((100 * d) / (d + l))}% Devanagari; write Hinglish`);
    }
    if (typeof r.search !== 'string' || r.search.length < 6) E('search (a fallback search phrase) is missing');
  }
  console.log(`${errs.length ? 'FAIL' : 'ok  '} ${path.relative(ROOT, f)} (${arr.length} entries, ${errs.length} errors)`);
  for (const e of errs) console.log('   ERROR ' + e);
  if (errs.length) bad++;
}
console.log(`${seen.size} of ${raw.size} resources have Hinglish entries`);
process.exit(bad ? 1 : 0);
