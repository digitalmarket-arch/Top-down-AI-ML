#!/usr/bin/env python3
"""Print registry entries whole. Usage: python3 tools/authoring/res.py <id> [<id> ...]

`later` holds what the link check found after the research: the present address, the English note of the check and the
Hinglish cost note and caveat that the learner reads. Where it differs from the fields above it, `later` is right.
"""
import glob, json, os, sys
here = os.path.dirname(os.path.abspath(__file__))
load = lambda name: json.load(open(os.path.join(here, name), encoding="utf-8"))
reg = {r["id"]: r for r in load("resources.raw.json")}
fixes = load("resource-fixes.json")
hindi = {r["id"]: r for f in sorted(glob.glob(os.path.join(here, "resources.hi", "*.json"))) for r in load(f)}
for i in sys.argv[1:]:
    if i not in reg:
        print(json.dumps({"id": i, "error": "not in registry"}))
        continue
    shown = {k: hindi[i][k] for k in ("costNote", "caveat") if hindi.get(i, {}).get(k)}
    print(json.dumps({**reg[i], "later": {**fixes.get(i, {}), **shown}}, ensure_ascii=False, indent=1))
