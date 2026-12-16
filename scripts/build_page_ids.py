#!/usr/bin/env python3
"""List every bridge id that has a page on the site (a full record in data/bridges, or a
minimal record in a state list or national ranking), so Bridges Near Me links only to pages
that exist. Writes data/meta/page-ids.json. Run from the repo root after any data change."""
import glob
import json
import os

ids = set()
for f in glob.glob("data/bridges/*/*.json"):
    with open(f) as fh:
        ids.add(json.load(fh)["id"])
for f in glob.glob("data/states/*.json"):
    d = json.load(open(f))
    for key in ("worstBridges", "mostTrafficked"):
        ids.update(b["id"] for b in d.get(key) or [])
for f in glob.glob("data/rankings/*.json"):
    d = json.load(open(f))
    items = d.get("bridges") if isinstance(d, dict) else d
    if isinstance(items, list):
        ids.update(b["id"] for b in items if isinstance(b, dict) and "id" in b)
# bridges kept from an earlier release (scripts/carry_pages.py)
if os.path.exists("data/meta/retained.json"):
    ids.update(b["id"] for b in json.load(open("data/meta/retained.json")))
os.makedirs("data/meta", exist_ok=True)
json.dump(sorted(ids), open("data/meta/page-ids.json", "w"), separators=(",", ":"))
print(len(ids), "ids with pages")
