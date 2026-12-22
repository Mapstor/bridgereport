#!/usr/bin/env python3
"""Data of the topic pages: data/types.json (every design the inventory knows, counted, with its
longest spans) and data/rivers.json (road bridges over the big rivers, source to mouth).
Run after build_state_lists.py:  python3 scripts/build_topics.py <nbi zip> <checkout of branch ci/geo-sources>"""
import collections
import csv
import glob
import io
import json
import re
import statistics
import sys
import zipfile

sys.path.insert(0, "scripts")
import nbi_common as C  # noqa: E402

recs = C.load_records(sys.argv[1])
names, _ = C.load_names()
pages = set(json.load(open("data/meta/page-ids.json")))
row = C.rower(names, pages, json.load(open("data/meta/city-of.json")))
dump = lambda d, p: json.dump(d, open(p, "w"), separators=(",", ":"), ensure_ascii=False)  # noqa: E731

# --- types of bridges ------------------------------------------------------------------------
PERIODS = [(0, 1899), (1900, 1929), (1930, 1949), (1950, 1969), (1970, 1989), (1990, 2009), (2010, C.P.DATA_YEAR)]
facts = json.load(open("data/curated/span-facts.json"))
design = lambda b: facts["designs"].get(b["id"]) or b["designTypeName"]  # noqa: E731
by = collections.defaultdict(list)
for b in recs:
    by[design(b)].append(b)
types = {}
for d, bs in sorted(by.items(), key=lambda kv: -len(kv[1])):
    med = lambda k: round(statistics.median(v)) if (v := [b[k] for b in bs if b[k]]) else None  # noqa: E731, B023
    pool = sorted((b for b in bs if C.plausible_span(b)), key=lambda b: -(facts["fixes"].get(b["id"], {}).get("ft") or b["maxSpanFt"]))[:40]
    top = [row(g) for g in C.crossings(pool, names)]
    span = lambda r: max((facts["fixes"][i]["ft"] for i in r[0] if i in facts["fixes"]), default=r[8] or 0)  # noqa: E731
    top = sorted((r for r in top if r[0][0] in pages), key=lambda r: -span(r))[:5]
    states = collections.Counter(b["state"] for b in bs)
    years = [b["yearBuilt"] for b in bs if b["yearBuilt"]]
    types[d] = {"n": len(bs), "poor": sum(b["conditionCategory"] == "poor" for b in bs), "length": med("lengthFt"), "span": med("maxSpanFt"), "year": round(statistics.mean(years)) if years else None,
                "states": states.most_common(3), "periods": [sum(a <= y <= z for y in years) for a, z in PERIODS], "top": top}
dump({"total": len(recs), "periods": PERIODS, "types": types}, "data/types.json")
for d, v in types.items():
    print(f"{v['n']:7} {d:32} median length {v['length']} span {v['span']} poor {v['poor'] / v['n']:.1%} |", "; ".join(f"{r[1] or (r[2] or '') + ' / ' + (r[3] or '')} {r[8]}" for r in v["top"][:3]))

# --- cities with the most bridges --------------------------------------------------------------
WATER = re.compile(r"\b(RIVER|RIV|RVR|RV|R|CREEK|CRK|CR|CK|BAYOU|BYU|BAY|LAKE|LK|CANAL|CHANNEL|CHNL|SLOUGH|HARBOR|INLET|RUN|BRANCH|BR|BROOK|STREAM|WASH|ARROYO|DITCH|GULLY|GULCH|FORK|SOUND|STRAIT|NARROWS|POND|LAGOON|DRAIN|DRAINAGE|FLOODWAY|OVERFLOW|SWAMP|WATERWAY|ICW|ICWW|TRIB|TRIBUTARY|KILL|BASIN)\b")
at = {b["id"]: b for b in recs}
rows = []
for f in sorted(glob.glob("data/cities/*.json")):
    st = f[-7:-5]
    for fips, c in json.load(open(f)).items():
        if c["total"] < 60:
            continue
        bs = [at[b[0]] for b in c["bridges"] if b[0] in at]
        spans = [b for b in bs if b["designType"] != "19"]
        rows.append([st, c["slug"], c["name"], c["pop"], c["land"], c["total"], len(spans), sum(bool(WATER.search((b["featuresIntersected"] or "").upper().replace(".", " "))) for b in spans), c["poor"],
                     sum((b["lengthFt"] or 0) >= 500 for b in spans), c["lat"], c["lon"]])
rows.sort(key=lambda r: -r[5])
dump(rows, "data/top-cities.json")  # [state, slug, name, people, square miles, all, without culverts, of those over water, poor, 500 ft or longer, lat, lon]
print(len(rows), "cities"); [print(r) for r in rows[:12]]
print("water:", [(r[2], r[7]) for r in sorted(rows, key=lambda r: -r[7])[:10]])
big = [r for r in rows if (r[3] or 0) >= 100000]
print("per 10,000:", [(r[2], round(r[5] / r[3] * 1e4, 1)) for r in sorted(big, key=lambda r: -r[5] / r[3])[:10]])
print("per sq mi:", [(r[2], round(r[5] / r[4], 1)) for r in sorted(big, key=lambda r: -r[5] / r[4])[:10]])

# --- what the inventory says as a whole ----------------------------------------------------------
# argument 3: the zip on branch ci/nbi-2025-extra (item 92A, clearances), optional
if len(sys.argv) > 3:
    z = zipfile.ZipFile(sys.argv[3])
    flagged = collections.Counter()
    with z.open(z.infolist()[0]) as f:
        for r in csv.DictReader(io.TextIOWrapper(f, encoding="utf-8", errors="replace"), quotechar="'"):
            if r["FRACTURE_092A"][:1].upper() == "Y":  # "Y24": yes, inspected every 24 months
                flagged[C.P.FIPS_TO_STATE.get(r["STATE_CODE_001"], "")] += 1
    status, st_status, inspected = collections.Counter(), collections.defaultdict(collections.Counter), collections.Counter()
    for b in recs:
        status[(b["status"] or "").upper()] += 1
        st_status[b["state"]][(b["status"] or "").upper()] += 1
        if b["inspect"]:
            inspected[b["inspect"][:4]] += 1
    dump({"status": status, "flagged": sum(flagged.values()), "inspected": dict(sorted(inspected.items())),
          "states": {s: [sum(c.values()), c["P"], c["K"], flagged[s]] for s, c in sorted(st_status.items())}}, "data/inventory.json")
    print("status", status.most_common(), "| flagged 92A", sum(flagged.values()), "| inspected", inspected.most_common(5))
