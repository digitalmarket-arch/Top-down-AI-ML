#!/usr/bin/env python3
"""Runs every `predict` quiz snippet in the given module files and compares the printed output with the
stated answer. Usage: python3 tools/check_quiz_code.py [file ...]  (no args: all modules)"""
import glob
import json
import os
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
files = sys.argv[1:] or sorted(glob.glob(os.path.join(ROOT, "site/data/modules/*.json")))
bad = 0
checked = 0
for f in files:
    try:
        m = json.load(open(f, encoding="utf-8"))
    except Exception as e:  # noqa: BLE001
        print(f"FAIL {f}: JSON does not parse: {e}")
        bad += 1
        continue
    for q in m.get("quiz", []):
        if q.get("type") != "predict":
            continue
        checked += 1
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "snippet.py")
            open(p, "w", encoding="utf-8").write(q.get("code", ""))
            try:
                r = subprocess.run([sys.executable, p], capture_output=True, text=True, timeout=20, cwd=d)
            except subprocess.TimeoutExpired:
                print(f"FAIL {m.get('id')} {q.get('id')}: timed out")
                bad += 1
                continue
        got = r.stdout.strip()
        want = str(q.get("answer", "")).strip()
        if r.returncode != 0 and not want.lower().startswith(("error", "traceback")):
            # A question may deliberately ask for an error; then the answer must name the exception type.
            last = (r.stderr.strip().splitlines() or [""])[-1]
            exc = last.split(":")[0]
            if exc and exc in want:
                continue
            print(f"FAIL {m.get('id')} {q.get('id')}: code raised {last!r} but answer is {want!r}")
            bad += 1
        elif r.returncode == 0 and got != want:
            print(f"FAIL {m.get('id')} {q.get('id')}: printed {got!r} but answer says {want!r}")
            bad += 1
print(f"{checked} predict snippets checked, {bad} failing")
sys.exit(1 if bad else 0)
