#!/usr/bin/env python3
"""List every bridge id that has a page on the site (a full record in data/bridges, or a
minimal record in a state list or national ranking), so Bridges Near Me links only to pages
that exist. Writes data/meta/page-ids.json, and data/meta/sitemap-bridges.json: the bridge
pages worth a crawl (national rankings, covered bridges, each state's busiest bridges, its
lowest-rated and its busiest poor ones). Google fetched about 50 pages a day in late 2026, so
the sitemaps name a few thousand bridges, not all 70,000. Run from the repo root after any
data change."""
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

picked = {}


def pick(bridges):
    for b in bridges:
        if b["id"] in ids:
            picked.setdefault(b["id"][:2], set()).add(b["id"])


for name in ("longest_bridges", "longest_span", "most_trafficked", "oldest_bridges", "historic_bridges"):
    pick(json.load(open(f"data/rankings/{name}.json")))
pick(json.load(open("data/rankings/covered_bridges.json"))["bridges"])
for f in glob.glob("data/states/*.json"):
    d = json.load(open(f))
    pick(d.get("mostTrafficked") or [])
    worst = d.get("worstBridges") or []
    pick(worst[:25])
    pick(sorted(worst, key=lambda b: -(b.get("adt") or 0))[:40])
json.dump({k: sorted(v) for k, v in sorted(picked.items())}, open("data/meta/sitemap-bridges.json", "w"), separators=(",", ":"))
print(sum(map(len, picked.values())), "bridge pages in the sitemaps")
