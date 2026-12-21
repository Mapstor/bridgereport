#!/usr/bin/env python3
"""Per-state lists for the state pages and /longest-bridges/{st}: longest crossings (parallel spans
and the two banks' records of one bridge as one row), busiest, oldest, every county.
Writes data/state-lists/{ST}.json. Run after build_records.py.
  python3 scripts/build_state_lists.py <nbi zip>"""
import collections
import json
import os
import sys

sys.path.insert(0, "scripts")
import nbi_common as C  # noqa: E402

recs = C.load_records(sys.argv[1])
names, _ = C.load_names()
pages = set(json.load(open("data/meta/page-ids.json")))
city_of = json.load(open("data/meta/city-of.json"))
by_state = collections.defaultdict(list)
for b in recs:
    by_state[b["state"]].append(b)


def row(g):
    """[ids, name, road, crossing, county, place FIPS, years, length ft, longest span ft, vehicles a day, lowest rating, lat, lon, design]"""
    first = next((b for b in g if b["id"] in pages), g[0])
    years = sorted({b["yearBuilt"] for b in g if b["yearBuilt"]})
    adts = [b["adt"] for b in g if b["adt"] and C.P.plausible_adt(b)]
    rates = [b["lowestRating"] for b in g if b["lowestRating"] is not None]
    pos = next(((b["lat"], b["lon"]) for b in [first, *g] if b["lat"] is not None), (None, None))
    return [[first["id"], *[b["id"] for b in g if b is not first]], next((names[b["id"]] for b in g if b["id"] in names), None), first["facilityCarried"], first["featuresIntersected"],
            first["countyFips"], city_of.get(first["id"]), years, max(b["lengthFt"] or 0 for b in g), max(b["maxSpanFt"] or 0 for b in g) or None, max(adts) if adts else None,
            min(rates) if rates else None, *[round(p, 4) if p is not None else None for p in pos], first["designTypeName"]]


os.makedirs("data/state-lists", exist_ok=True)
for st, bs in sorted(by_state.items()):
    if not os.path.exists(f"data/states/{st}.json"):
        continue
    # length: tunnels, culverts and records without a page stay out
    long_ones = sorted((b for b in bs if b["lengthFt"] and b["designType"] not in ("18", "19")), key=lambda b: -b["lengthFt"])[:450]
    groups = [[b for b in g] for g in C.crossings(long_ones, names)]
    longest = sorted((row(g) for g in groups), key=lambda r: -r[7])
    longest = [r for r in longest if r[0][0] in pages][:100]
    busy = sorted((b for b in bs if b["adt"] and C.P.plausible_adt(b) and b["id"] in pages), key=lambda b: -b["adt"])[:60]
    busiest = sorted((row(g) for g in C.crossings(busy, names)), key=lambda r: -(r[9] or 0))[:10]
    aged = sorted((b for b in bs if C.P.plausible_year(b["yearBuilt"], b["material"]) and b["id"] in pages), key=lambda b: b["yearBuilt"])[:30]
    oldest = sorted((row(g) for g in C.crossings(aged, names)), key=lambda r: r[6][0])[:10]
    county = collections.defaultdict(list)
    for b in bs:
        county[b["countyFips"]].append(b)
    counties = []
    for f, cb in county.items():
        adts = [b["adt"] for b in cb if b["adt"] and b["adt"] < 999999]
        poor = sum(1 for b in cb if b["conditionCategory"] == "poor")
        counties.append([f, len(cb), poor, round(poor / len(cb) * 100, 1), round(sum(adts) / len(adts)) if adts else None])
    counties.sort(key=lambda c: -c[1])
    json.dump({"longest": longest, "busiest": busiest, "oldest": oldest, "counties": counties}, open(f"data/state-lists/{st}.json", "w"), separators=(",", ":"), ensure_ascii=False)
    print(st, len(longest), "longest:", (longest[0][1] or longest[0][2] + " / " + longest[0][3]) if longest else None, round(longest[0][7]) if longest else "", "|", len(counties), "counties")
