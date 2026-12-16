#!/usr/bin/env python3
"""Keep bridge page URLs working across NBI releases.

Run from the repo root after process_nbi.py and build_full_rankings.py, before
build_page_ids.py:

    python3 scripts/carry_pages.py <previous-git-ref> <raw delimited file>

- A bridge that had a page at <previous-git-ref> and is still in the inventory, but is on no
  list now (repaired, shorter after a correction), keeps its page: a minimal record from the
  current release goes to data/meta/retained.json.
- A bridge that left the inventory gets a permanent redirect (data/meta/redirects.json) to its
  replacement when there is a clear one: a structure that is new in this release, in the same
  county, over the same feature, and either carrying the same road or built in the last ten
  years. The replacement gets a retained record if it has no page. Others answer 404.
"""
import csv
import glob
import json
import os
import re
import subprocess
import sys
from collections import defaultdict

sys.path.insert(0, os.getcwd())
from process_nbi import detect_columns, parse_bridge  # noqa: E402

KEEP = ("id", "state", "stateName", "countyFips", "facilityCarried", "featuresIntersected", "location", "lat", "lon",
        "yearBuilt", "adt", "lowestRating", "conditionCategory", "structurallyDeficient", "materialName",
        "designTypeName", "lengthFt", "maxSpanFt", "status", "historical", "historicalName")


def show(ref, path):
    try:
        return json.loads(subprocess.check_output(["git", "show", f"{ref}:{path}"], stderr=subprocess.DEVNULL))
    except subprocess.CalledProcessError:
        return None


def ls(ref, path):
    out = subprocess.check_output(["git", "ls-tree", "-r", "--name-only", ref, path]).decode()
    return [l for l in out.split("\n") if l.endswith(".json")]


def nz(s):
    return re.sub(r"[^A-Z0-9]", "", (s or "").upper())


def current_page_ids():
    ids = set(json.load(open(f))["id"] for f in glob.glob("data/bridges/*/*.json"))
    for f in glob.glob("data/states/*.json"):
        d = json.load(open(f))
        for key in ("worstBridges", "mostTrafficked"):
            ids.update(b["id"] for b in d.get(key) or [])
    for f in glob.glob("data/rankings/*.json"):
        d = json.load(open(f))
        items = d.get("bridges") if isinstance(d, dict) else d
        if isinstance(items, list):
            ids.update(b["id"] for b in items if isinstance(b, dict) and "id" in b)
    return ids


def main():
    ref, raw = sys.argv[1], sys.argv[2]
    prev_pages = set(show(ref, "data/meta/page-ids.json") or [])
    prev_index = set(r[0] for r in (show(ref, "public/spatial-index.json") or []))
    year = max(int(os.environ.get("NBI_YEAR", "2025")), 1)

    # current release, parsed exactly as the site parses it
    now = {}
    with open(raw, encoding="utf-8", errors="replace") as f:
        reader = csv.reader(f, delimiter=",", quotechar="'")
        cols = detect_columns(next(reader))
        for row in reader:
            b = parse_bridge(row, cols)
            if b:
                now[b["id"]] = b
    pages = current_page_ids()
    lost = prev_pages - pages
    still = sorted(i for i in lost if i in now)
    gone = sorted(i for i in lost if i not in now)

    # previous records of the bridges that left: state lists, national lists, full files
    prev = {}
    for p in ls(ref, "data/states"):
        d = show(ref, p) or {}
        for b in (d.get("worstBridges") or []) + (d.get("mostTrafficked") or []):
            prev.setdefault(b["id"], b)
    for p in ls(ref, "data/rankings"):
        d = show(ref, p)
        items = d.get("bridges") if isinstance(d, dict) else d
        for b in items or []:
            if isinstance(b, dict) and "id" in b:
                prev.setdefault(b["id"], b)
    gone_set = set(gone)
    for p in ls(ref, "data/bridges"):
        st, fn = p.split("/")[-2:]
        if f"{st}-{fn[:-5]}" in gone_set:
            d = show(ref, p)
            if d:
                prev.setdefault(d["id"], d)
    # full files whose file name differs from the id (spaces, slashes) are matched by id
    missing = [g for g in gone if g not in prev]
    if missing:
        names = {p.split("/")[-2] + "-" + p.split("/")[-1][:-5]: p for p in ls(ref, "data/bridges")}
        for g in missing:
            p = names.get(g.replace(" ", "_").replace("/", "_"))
            if p:
                d = show(ref, p)
                if d:
                    prev[g] = d

    new_by_crossing = defaultdict(list)
    for b in now.values():
        if b["id"] not in prev_index:
            new_by_crossing[(b["state"], b["countyFips"], nz(b["featuresIntersected"]))].append(b)

    # a bridge that had a full record keeps a full record while it stays in the inventory
    prev_full = set(ls(ref, "data/bridges"))
    full_kept = 0
    for i in still:
        st, sn = i.split("-", 1)
        path = f"data/bridges/{st}/{sn.replace('/', '_').replace(chr(92), '_').replace(' ', '_')}.json"
        if path in prev_full:
            os.makedirs(os.path.dirname(path), exist_ok=True)
            json.dump(now[i], open(path, "w"), separators=(",", ":"), ensure_ascii=False)
            full_kept += 1
    still = [i for i in still if i not in pages and not os.path.exists(
        f"data/bridges/{i.split('-', 1)[0]}/{i.split('-', 1)[1].replace('/', '_').replace(chr(92), '_').replace(' ', '_')}.json")]

    redirects, retained_ids = {}, set(still)
    for g in gone:
        o = prev.get(g)
        if not o:
            continue
        cands = new_by_crossing.get((o["state"], (o.get("countyFips") or "").zfill(3), nz(o.get("featuresIntersected"))), [])
        same_road = [c for c in cands if nz(c["facilityCarried"]) == nz(o.get("facilityCarried"))]
        recent = [c for c in cands if (c.get("yearBuilt") or 0) >= year - 10]
        pick = same_road if len(same_road) == 1 else (recent if not same_road and len(recent) == 1 else [])
        if pick:
            redirects[g] = pick[0]["id"]
            if pick[0]["id"] not in pages:
                retained_ids.add(pick[0]["id"])

    retained = [{k: now[i].get(k) for k in KEEP} for i in sorted(retained_ids)]
    json.dump(retained, open("data/meta/retained.json", "w"), separators=(",", ":"), ensure_ascii=False)
    json.dump(redirects, open("data/meta/redirects.json", "w"), separators=(",", ":"), ensure_ascii=False, sort_keys=True)
    print(f"pages at {ref}: {len(prev_pages):,}; now: {len(pages):,}; lost: {len(lost):,}")
    print(f"  still in the inventory: full records kept {full_kept:,}, minimal pages kept {len(still):,}")
    print(f"  left the inventory: {len(gone):,} (previous record found for {sum(1 for g in gone if g in prev):,}); "
          f"redirected to a replacement: {len(redirects):,}; 404: {len(gone) - len(redirects):,}")
    print(f"  replacements given a page: {len(retained_ids) - len(still):,}")


if __name__ == "__main__":
    main()
