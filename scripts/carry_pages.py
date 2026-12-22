#!/usr/bin/env python3
"""Keep bridge addresses working across NBI releases: data/meta/redirects.json.

A bridge that stays in the inventory keeps its page (scripts/build_records.py). One that left gets
a permanent redirect to its replacement when there is a clear one: a structure that is new in this
release, in the same county, over the same feature, and either carrying the same road or built in
the last ten years. Others answer 404. Run from the repo root by refresh_nbi.sh, before
build_records.py rewrites the page list:

    python3 scripts/carry_pages.py <git ref of the previous release's data> <nbi zip>
"""
import collections
import json
import re
import subprocess
import sys

sys.path.insert(0, "scripts")
import nbi_common as C  # noqa: E402


def show(ref, path):
    try:
        return json.loads(subprocess.check_output(["git", "show", f"{ref}:{path}"], stderr=subprocess.DEVNULL))
    except subprocess.CalledProcessError:
        return None


def nz(s):
    return re.sub(r"[^A-Z0-9]", "", (s or "").upper())


ref, zip_path = sys.argv[1:3]
prev_pages = set(show(ref, "data/meta/page-ids.json") or [])
prev_index = {r[0] for r in show(ref, "public/spatial-index.json") or []}
now = {b["id"]: b for b in C.load_records(zip_path)}
gone = sorted(prev_pages - set(now))

prev = {}
for st in sorted({i[:2] for i in gone}):
    f = show(ref, f"data/records/{st}.json") or {"fields": [], "records": {}}
    for i, row in f["records"].items():
        prev[i] = dict(zip(f["fields"], row), state=st)

fresh = collections.defaultdict(list)
for b in now.values():
    if b["id"] not in prev_index:
        fresh[(b["state"], b["countyFips"], nz(b["featuresIntersected"]))].append(b)

# redirects from earlier releases stay while their target is still in the inventory
old = show(ref, "data/meta/redirects.json") or {}
redirects = {a: b for a, b in old.items() if b in now and a not in now}
for g in gone:
    o = prev.get(g)
    if not o:
        continue
    cands = fresh.get((o["state"], o.get("countyFips"), nz(o.get("featuresIntersected"))), [])
    same_road = [c for c in cands if nz(c["facilityCarried"]) == nz(o.get("facilityCarried"))]
    recent = [c for c in cands if (c.get("yearBuilt") or 0) >= C.P.DATA_YEAR - 10]
    pick = same_road if len(same_road) == 1 else (recent if not same_road and len(recent) == 1 else [])
    if pick:
        redirects[g] = pick[0]["id"]
# a chain of two releases becomes one hop
for a, b in list(redirects.items()):
    while b in redirects:
        b = redirects[b]
    redirects[a] = b
json.dump(redirects, open("data/meta/redirects.json", "w"), separators=(",", ":"), ensure_ascii=False, sort_keys=True)
print(f"pages at {ref}: {len(prev_pages):,}; left the inventory: {len(gone):,}; redirects: {len(redirects):,}")
