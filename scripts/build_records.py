#!/usr/bin/env python3
"""One full record for every bridge that has a page, in data/records/{ST}.json. Until 2026-12-21
only bridges of 500 ft and longer had one (data/bridges, 25,000 files); the other 45,000 pages
showed a stub from a list. Which bridges have a page is decided here and nowhere else.
Also writes data/meta/page-ids.json, data/meta/sitemap-bridges.json (the pages worth a crawl) and
the state ranks shown on the pages.
Run after build_names.py and build_cities.py:
  python3 scripts/build_records.py <nbi zip>"""
import collections
import glob
import json
import os
import sys

sys.path.insert(0, "scripts")
import nbi_common as C  # noqa: E402

FIELDS = ["countyFips", "location", "featuresIntersected", "facilityCarried", "lat", "lon", "routePrefix", "routeNumber", "owner", "yearBuilt", "yearReconstructed", "material",
          "designType", "lanesOn", "lanesUnder", "maxSpanM", "lengthM", "deckWidthM", "roadwayWidthM", "adt", "adtYear", "truckPct", "futureAdt", "deckCondition",
          "superstructureCondition", "substructureCondition", "culvertCondition", "channelCondition", "lowestRating", "operatingRating", "inventoryRating", "toll", "historical",
          "scourCritical", "detourKm", "status", "deckArea", "inspect", "city", "rankLength", "rankAdt", "yearFiled"]

recs = C.load_records(sys.argv[1])
names, curated = C.load_names()
wiki = json.load(open("data/meta/bridge-names.json"))
city_of = json.load(open("data/meta/city-of.json"))
live = {b["id"] for b in recs}

# which bridges get a page: every one that had a page (addresses stay alive while the bridge is in
# the inventory), every one on a list, 500 ft and longer, covered, with a name, or standing in for
# one that left (data/meta/redirects.json from carry_pages.py)
ids = set(json.load(open("data/meta/page-ids.json"))) if os.path.exists("data/meta/page-ids.json") else set()
gone = ids - live
ids |= set(names)
for f in glob.glob("data/states/*.json"):
    d = json.load(open(f))
    for key in ("worstBridges", "mostTrafficked"):
        ids.update(b["id"] for b in d.get(key) or [])
for f in glob.glob("data/rankings/*.json"):
    d = json.load(open(f))
    for b in (d.get("bridges") if isinstance(d, dict) else d) or []:
        if isinstance(b, dict) and "id" in b:
            ids.add(b["id"])
ids.update(b["id"] for b in recs if (b["lengthFt"] or 0) >= C.P.PAGE_MIN_FT or C.P.is_covered(b))
if os.path.exists("data/meta/redirects.json"):
    ids.update(json.load(open("data/meta/redirects.json")).values())
print(len(gone), "ids no longer in the inventory dropped")
ids &= live

# rank inside the state: length (all structures) and plausible traffic counts
by_state = collections.defaultdict(list)
for b in recs:
    by_state[b["state"]].append(b)
for bs in by_state.values():
    for key, out, ok in (("lengthFt", "rankLength", lambda b: b["lengthFt"] and b["designType"] != "19"), ("adt", "rankAdt", lambda b: b["adt"] and C.P.plausible_adt(b))):
        for n, b in enumerate(sorted((b for b in bs if ok(b)), key=lambda b: -b[key])[:100]):
            b[out] = n + 1

os.makedirs("data/records", exist_ok=True)
total = 0
for st, bs in by_state.items():
    rows = {}
    for b in bs:
        if b["id"] not in ids or b["id"] in rows:  # a number filed twice: the first counts
            continue
        b["city"] = city_of.get(b["id"])
        if b["adt"] and not C.P.plausible_adt(b):
            b["adt"] = None
        for k in ("lat", "lon"):
            b[k] = round(b[k], 5) if b[k] is not None else None
        v = [b.get(k) for k in FIELDS]
        while v and v[-1] is None:
            v.pop()
        rows[b["id"]] = v
    if rows:
        json.dump({"fields": FIELDS, "records": dict(sorted(rows.items()))}, open(f"data/records/{st}.json", "w"), separators=(",", ":"), ensure_ascii=False)
        total += len(rows)
json.dump(sorted(ids), open("data/meta/page-ids.json", "w"), separators=(",", ":"))
print(total, "records with a page")

# pages worth a crawl: national lists, well-known bridges, covered bridges, each state's longest,
# its lowest-rated and its busiest poor ones, and what people look up by name: serious ratings,
# closures and busy poor bridges. Measured in Search Console 2026-12-21, share of pages with any
# impression: rated 0-3 with 300+ vehicles a day 3.8 %, closed with 300+ 4.7 %, rated 4 with
# 10,000+ 3.0 %, state's 40 longest 1.9 %; the state's 10 busiest had none and left the list.
# Widened 2026-12-22 on the share of pages with a click in three months, for pages then outside the
# sitemap: closed 0.92 %, rated 0-3 with 100 to 300 vehicles 0.56 % (both in now); rated 4 with 1,000
# to 10,000 vehicles 0.43 % (6,725 pages, left for the January numbers); the rest under 0.25 %
def looked_up(b):
    r, adt = b["lowestRating"], b["adt"] or 0
    return (r is not None and r <= 3 and adt >= 100) or b["status"] == "K" or (r == 4 and adt >= 10000)


picked = collections.defaultdict(set)
for f in ("longest_bridges", "longest_span", "most_trafficked", "oldest_bridges", "historic_bridges"):
    for b in json.load(open(f"data/rankings/{f}.json")):
        picked[b["id"][:2]].add(b["id"])
for b in json.load(open("data/rankings/covered_bridges.json"))["bridges"]:
    picked[b["id"][:2]].add(b["id"])
for i in names:
    if i in curated or wiki.get(i, {}).get("w"):
        picked[i[:2]].add(i)
for i in json.load(open("data/curated/looked-up.json"))["ids"]:  # opened from a search result
    picked[i[:2]].add(i)
for st, bs in by_state.items():
    poor = sorted((b for b in bs if b["conditionCategory"] == "poor"), key=lambda b: b["lowestRating"])
    for part in (sorted((b for b in bs if b.get("rankLength", 999) <= 40), key=lambda b: b["rankLength"]), [b for b in bs if looked_up(b)], poor[:25],
                 sorted(poor, key=lambda b: -(b["adt"] or 0))[:40]):
        picked[st].update(b["id"] for b in part)
json.dump({k: sorted(v & ids) for k, v in sorted(picked.items())}, open("data/meta/sitemap-bridges.json", "w"), separators=(",", ":"))
print(sum(len(v & ids) for v in picked.values()), "bridge pages in the sitemaps")
