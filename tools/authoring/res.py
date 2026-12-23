#!/usr/bin/env python3
"""Print full registry entries. Usage: python3 tools/authoring/res.py <id> [<id> ...]"""
import json, os, sys
here = os.path.dirname(os.path.abspath(__file__))
reg = {r["id"]: r for r in json.load(open(os.path.join(here, "resources.raw.json"), encoding="utf-8"))}
for i in sys.argv[1:]:
    print(json.dumps(reg.get(i, {"id": i, "error": "not in registry"}), ensure_ascii=False, indent=1))
