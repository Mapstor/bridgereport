#!/usr/bin/env python3
"""Longest, busiest and oldest crossings, longest spans, National Register bridges and every county
of each state: data/state-lists/{ST}.json, for the state pages, /longest-bridges/{st} and the
"in every state" tables on the national lists. A crossing is one row whether it is filed once,
as two parallel spans, by the states on both banks, or as sections end to end.
Also data/crossings.json, the 100 longest in the country, for /longest-bridges, and
data/spans.json, the 100 longest main spans, for /longest-span-bridges.
Run after build_records.py:  python3 scripts/build_state_lists.py <nbi zip>"""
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
section_ids = {i for _, lines in C.load_sections() for line in lines for i in line}
by_state = collections.defaultdict(list)
for b in recs:
    by_state[b["state"]].append(b)

NOT_A_BRIDGE = ("18", "19")  # tunnels and culverts


def main_span(g):
    """the record whose design and main span people know the bridge by"""
    ok = [b for b in g if C.plausible_span(b)]
    return max(ok or g, key=lambda b: b["maxSpanFt"] or 0)


def row(g):
    """[ids, name, road, crossing, county, place FIPS, years, length ft, longest span ft, vehicles a day, lowest rating, lat, lon, design, records end to end]"""
    first = next((b for b in g if b["id"] in pages), g[0])
    years = sorted({b["yearBuilt"] for b in g if b["yearBuilt"]})
    adts = [b["adt"] for b in g if b["adt"] and C.P.plausible_adt(b)]
    rates = [b["lowestRating"] for b in g if b["lowestRating"] is not None]
    pos = next(((b["lat"], b["lon"]) for b in [first, *g] if b["lat"] is not None), (None, None))
    span = main_span(g)
    parts = [len(line) for _, lines in C.load_sections() for line in lines if first["id"] in line]
    return [[first["id"], *[b["id"] for b in g if b is not first]], next((names[b["id"]] for b in g if b["id"] in names), None), first["facilityCarried"], first["featuresIntersected"],
            first["countyFips"], city_of.get(first["id"]), years, C.whole_length(g), span["maxSpanFt"] or None, max(adts) if adts else None,
            min(rates) if rates else None, *[round(p, 4) if p is not None else None for p in pos], span["designTypeName"], parts[0] if parts else 0]


def longest(bs, n, keep):
    pool = sorted((b for b in bs if b["lengthFt"] and b["designType"] not in NOT_A_BRIDGE), key=lambda b: -b["lengthFt"])[:n]
    have = {b["id"] for b in pool}
    pool += [b for b in bs if b["id"] in section_ids and b["id"] not in have]
    rows = sorted((row(g) for g in C.crossings(pool, names)), key=lambda r: -r[7])
    return [r for r in rows if r[0][0] in pages][:keep]


def spans(bs, n, keep):
    """crossings by main span, longest first; a beam coded by one bank counts when the other bank files the arch it is"""
    pool = sorted((b for b in bs if b["maxSpanFt"] and b["designType"] not in NOT_A_BRIDGE), key=lambda b: -b["maxSpanFt"])[:n]
    groups = [g for g in C.crossings(pool, names) if any(C.plausible_span(b) for b in g)]
    rows = sorted((row(g) for g in groups), key=lambda r: -(r[8] or 0))
    return [r for r in rows if r[0][0] in pages][:keep]


os.makedirs("data/state-lists", exist_ok=True)
for st, bs in sorted(by_state.items()):
    if not os.path.exists(f"data/states/{st}.json"):
        continue
    long_rows = longest(bs, 450, 100)
    busy = sorted((b for b in bs if b["adt"] and C.P.plausible_adt(b) and b["id"] in pages), key=lambda b: -b["adt"])[:60]
    busiest = sorted((row(g) for g in C.crossings(busy, names)), key=lambda r: -(r[9] or 0))[:10]
    aged = sorted((b for b in bs if C.P.plausible_year(b["yearBuilt"], b["material"]) and b["id"] in pages and not C.stand_in_year(b["id"], b["yearBuilt"], b["historical"] == "1", names)),
                  key=lambda b: b["yearBuilt"])[:30]
    oldest = sorted((row(g) for g in C.crossings(aged, names)), key=lambda r: r[6][0])[:10]
    span_rows = spans(bs, 60, 5)
    # item 37: 1 on the National Register, 2 eligible for it
    reg = [b for b in bs if b["historical"] == "1"]
    reg_dated = sorted((b for b in reg if C.P.plausible_year(b["yearBuilt"], b["material"]) and b["id"] in pages), key=lambda b: b["yearBuilt"])[:30]
    register = {"count": len(reg), "eligible": sum(1 for b in bs if b["historical"] == "2"),
                "oldest": sorted((row(g) for g in C.crossings(reg_dated, names)), key=lambda r: r[6][0])[:5]}
    county = collections.defaultdict(list)
    for b in bs:
        county[b["countyFips"]].append(b)
    counties = []
    for f, cb in county.items():
        adts = [b["adt"] for b in cb if b["adt"] and b["adt"] < 999999]
        poor = sum(1 for b in cb if b["conditionCategory"] == "poor")
        counties.append([f, len(cb), poor, round(poor / len(cb) * 100, 1), round(sum(adts) / len(adts)) if adts else None])
    counties.sort(key=lambda c: -c[1])
    json.dump({"longest": long_rows, "busiest": busiest, "oldest": oldest, "spans": span_rows, "register": register, "counties": counties}, open(f"data/state-lists/{st}.json", "w"), separators=(",", ":"), ensure_ascii=False)
    print(st, len(long_rows), "longest:", (long_rows[0][1] or long_rows[0][2] + " / " + long_rows[0][3]) if long_rows else None, round(long_rows[0][7]) if long_rows else "", "|", len(counties), "counties")

wide = spans(recs, 420, 100)
json.dump(wide, open("data/spans.json", "w"), separators=(",", ":"), ensure_ascii=False)
for i, r in enumerate(wide[:60]):
    print(i + 1, r[0][0][:2], r[1] or f"{r[2]} / {r[3]}", r[8], r[13], len(r[0]), "records")
nation = longest(recs, 900, 100)
json.dump(nation, open("data/crossings.json", "w"), separators=(",", ":"), ensure_ascii=False)
for i, r in enumerate(nation[:30]):
    print(i + 1, r[0][0][:2], r[1] or f"{r[2]} / {r[3]}", r[7], round(r[7] / 5280, 2), "mi", len(r[0]), "records", f"({r[14]} end to end)" if r[14] else "")
