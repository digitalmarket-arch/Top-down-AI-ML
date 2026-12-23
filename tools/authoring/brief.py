#!/usr/bin/env python3
"""Print everything a writer needs to know about one module.
Usage: python3 tools/authoring/brief.py <module-id> [<module-id> ...]"""
import json, os, sys
here = os.path.dirname(os.path.abspath(__file__))
b = json.load(open(os.path.join(here, "briefs.json"), encoding="utf-8"))
mods = b["modules"]
phases = {p["id"]: p for p in b["phases"]}
labs = {l["id"]: l for l in b["labs"]}
# learning order: sprints are slotted in after their `after` module
order = [m for m in mods if m["phase"] != "s"]
for s in [m for m in mods if m["phase"] == "s"]:
    i = next(k for k, m in enumerate(order) if m["id"] == s["after"])
    order.insert(i + 1, s)
ids = [m["id"] for m in order]
if len(sys.argv) < 2:
    print("course:", json.dumps(b["course"], ensure_ascii=False, indent=1))
    for m in order:
        print(f"{m['id']:6} {m['hours']:3}h {m['kind']:10} {m['title']}")
    sys.exit(0)
for mid in sys.argv[1:]:
    if mid not in ids:
        print(f"unknown module id {mid}")
        continue
    i = ids.index(mid)
    m = order[i]
    print("=" * 78)
    print(f"MODULE {mid}  (position {i + 1} of {len(order)} in learning order)")
    print("=" * 78)
    print("course:", json.dumps(b["course"], ensure_ascii=False, indent=1))
    print("phase:", json.dumps(phases[m["phase"]], ensure_ascii=False, indent=1))
    print("brief:", json.dumps(m, ensure_ascii=False, indent=1))
    print("labs available to this module:")
    for l in m["labs"]:
        print("  ", json.dumps(labs[l], ensure_ascii=False))
    if m["phase"] == "s":
        pre = [m["after"]]
    else:
        prev = [p["id"] for p in order[:i] if p["phase"] != "s"]
        pre = prev[-1:]
    print("prereq to use (exactly this):", json.dumps(pre, ensure_ascii=False))
    print("\nALREADY TAUGHT before this module (id, hours, title, concept terms):")
    for p in order[:i]:
        print(f"  {p['id']:6} {p['hours']:3}h {p['title']} :: {', '.join(p['concepts'])}")
    print("\nCOMES AFTER this module (do not teach these in depth; you may point forward by id):")
    for p in order[i + 1:i + 7]:
        print(f"  {p['id']:6} {p['hours']:3}h {p['title']} :: {', '.join(p['concepts'])}")
    print("\nlearner's experience so far (hours of course done before this module):", sum(p["hours"] for p in order[:i]))
