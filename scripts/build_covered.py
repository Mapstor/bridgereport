#!/usr/bin/env python3
"""Every covered bridge still standing that can be told apart: data/covered.json, for /covered-bridges,
its state pages and the finder, and data/rankings/covered_bridges.json (the ones the inventory files).

The inventory has no field for a roof and leaves out bridges closed to cars, so the list starts from
Wikidata's covered bridges, joined to the inventory by position and name, with the National Register
listing of each. data/curated/covered.json holds what the open data gets wrong.
  python3 scripts/build_covered.py <nbi zip> <checkout of branch ci/geo-sources>
Runs after build_names.py. Row: [key, record ids, name, states, county FIPS, lat, lon, year,
length ft, status, National Register 0/1, Wikipedia article, what it crosses, road and crossing as
filed]. status: 1 open to cars, 2 in the inventory but closed, 0 not in the road inventory (walkers
only, private, a park)."""
import collections
import csv
import glob
import json
import math
import re
import sys

import numpy as np
import openpyxl
from scipy.spatial import cKDTree

sys.path.insert(0, "scripts")
import nbi_common as C  # noqa: E402

GEO = sys.argv[2].rstrip("/") + "/"
fix = json.load(open("data/curated/covered.json"))
q = lambda u: u.rsplit("/", 1)[1]  # noqa: E731
rows = lambda f: list(csv.DictReader(open(GEO + f, encoding="utf-8")))  # noqa: E731
second = lambda f: {q(list(r.values())[0]): list(r.values())[1] for r in rows(f)}  # noqa: E731
year4 = lambda t: int(t[:4]) if t and re.match(r"1[789]\d\d|20[012]\d", t[:4]) else None  # noqa: E731
COVERED, GONE = "Q1825472", {"Q56556915", "Q111050392"}  # covered bridge; demolished or destroyed, collapsed
TRUSS = {"09", "10", "11", "12"}
miles = lambda a, b, c, d: math.hypot((a - c) * 69, (b - d) * 53)  # noqa: E731

recs = C.load_records(sys.argv[1], as_filed=True)
by_id = {r["id"]: r for r in recs}
names, _ = C.load_names()
matched = {}  # item -> records the name matcher tied to it
for i, v in json.load(open("data/meta/bridge-names.json")).items():
    if v.get("q"):
        matched.setdefault(v["q"], []).append(i)

types = collections.defaultdict(set)
for r in rows("wd_types.csv"):
    types[q(r["item"])].add(q(r["type"]))
dissolved, article, register = second("wd_dissolved.csv"), second("wd_enwiki.csv"), second("wd_nrhp.csv")
kept = second("wd_state_of_conservation.csv")
sheet = openpyxl.load_workbook(glob.glob(GEO + "nps_national-register-listed*.xlsx")[0], read_only=True).worksheets[0]
listed = {str(r[0]).lstrip("0") for r in sheet.iter_rows(min_row=2, max_col=1, values_only=True)}
register = {k for k, ref in register.items() if ref.lstrip("0") in listed}  # delisted ones out
years = collections.defaultdict(list)
for f in ("wd_inception.csv", "wd_opened.csv"):
    for k, v in second(f).items():
        if year4(v):
            years[k].append(year4(v))
county_no = {(k[:2], n.lower()): k[3:] for k, n in json.load(open("data/meta/fips_counties.json")).items()}
admin = collections.defaultdict(set)
for r in rows("wd_admin.csv"):
    admin[q(r["item"])].add(r["admLabel"])
crosses = {q(r["item"]): r["crossesLabel"] for r in rows("wd_crosses.csv")}
items = {}
for r in rows("wd_bridges.csv"):
    k, m = q(r["item"]), re.match(r"Point\(([-\d.]+) ([-\d.]+)\)", r["coord"])
    if m and (COVERED in types[k] or k in fix["also"]) and k not in dissolved and q(kept.get(k, "x/x")) not in GONE and k not in fix["drop"]:
        items.setdefault(k, (r["label"], *fix["at"].get(k, (float(m.group(2)), float(m.group(1))))))


def itself(rid, k):
    r = by_id[rid]
    return C.covered_itself(rid, r["material"], r["historical"], r["yearBuilt"], years[k], fix)


# records: first the matcher's, then a timber truss at the spot
record = {k: [i for i in matched.get(k, []) if i in by_id and i not in fix["add"] and i not in fix["same"] and itself(i, k)] for k in items}
for rid, k in fix["same"].items():
    record[k].append(rid)
taken = {i for l in record.values() for i in l} | set(fix["add"])
timber = [r for r in recs if r["material"] == "7" and r["designType"] in TRUSS and r["lat"] is not None]
tree = cKDTree(np.c_[[r["lat"] for r in timber], [r["lon"] * 0.77 for r in timber]])
near = []
for k, (_, la, lo) in items.items():
    d, i = tree.query([la, lo * 0.77])
    if not record[k] and d * 69 < 0.35:
        near.append((d, k, timber[i]["id"]))
for d, k, rid in sorted(near):
    if rid not in taken:
        record[k].append(rid)
        taken.add(rid)
# the same bridge as filed from the other bank or for the other direction
owner = {i: k for k, l in record.items() for i in l}
for g in C.crossings([r for r in timber if r["id"] in names], names):
    k = next((owner[r["id"]] for r in g if r["id"] in owner), None)
    for r in g:
        if k and r["id"] not in taken:
            record[k].append(r["id"])
            taken.add(r["id"])

placed = [r for r in recs if r["lat"] is not None]
all_tree = cKDTree(np.c_[[r["lat"] for r in placed], [r["lon"] * 0.77 for r in placed]])


def tidy(n):
    n = re.sub(r",? (Oregon|Ohio|Pennsylvania|Vermont|Indiana)$|\s*\([^)]*\)$", "", n).replace(" - ", "–").strip()
    n = re.sub(r" (No\. ?)?\d+-\d+-\w+$", "", n)
    return re.sub(r"\bCovered bridge\b", "Covered Bridge", n)


CLOSED = ("K", "E", "G")
out = []
for k, (label, la, lo) in items.items():
    r = [by_id[i] for i in record[k]]
    home = r[0] if r else placed[all_tree.query([la, lo * 0.77])[1]]
    main = next((x for x in r if x["lengthFt"]), None)
    county = home["countyFips"]
    if not r:  # the nearest road bridge may stand across the county line
        county = next((county_no[home["state"], a.lower()] for a in sorted(admin[k]) if (home["state"], a.lower()) in county_no), county)
    county = fix["county"].get(k, county)
    lat, lon = (r[0]["lat"], r[0]["lon"]) if r and r[0]["lat"] is not None else (la, lo)
    lat, lon = (None, None) if k in fix["unplaced"] else (round(lat, 5), round(lon, 5))
    built = [x["yearBuilt"] for x in r if x["yearBuilt"] and not C.stand_in_year(x["id"], x["yearBuilt"], x["historical"] == "1", names)]
    out.append([k, record[k], fix["names"].get(k, tidy(label)), sorted({x["state"] for x in r} or {home["state"]}), county, lat, lon,
                fix["years"][k] if k in fix["years"] else min(built) if built else min(years[k]) if years[k] else None, main["lengthFt"] if main else None,
                0 if not r else 2 if all(x["status"] in CLOSED for x in r) else 1, int(k in register or any(x["historical"] == "1" for x in r)),
                article.get(k, "").rsplit("/wiki/", 1)[-1] or None, crosses[k] if k in crosses and not re.match(r"Q\d+$", crosses[k]) else None,
                *((r[0]["facilityCarried"], r[0]["featuresIntersected"]) if r else ())])
for i, n in fix["add"].items():
    x = by_id[i]
    out.append([i, [i], n, [x["state"]], x["countyFips"], round(x["lat"], 5), round(x["lon"], 5), fix["years"].get(i, x["yearBuilt"]), x["lengthFt"], 2 if x["status"] in CLOSED else 1,
                int(x["historical"] == "1"), None, None, x["facilityCarried"], x["featuresIntersected"]])
for n, st, county, la, lo, year, over in fix["more"]:
    out.append([re.sub(r"[^a-z0-9]+", "-", n.lower()).strip("-"), [], n, [st], county, la, lo, year, None, 0, 0, None, over])

out.sort(key=lambda b: (b[3][0], b[2]))
for n, a in enumerate(out):
    for b in out[n + 1:n + 400]:
        if set(a[1]) & set(b[1]):
            print("shares a record:", a[0], a[2], "|", b[0], b[2])
        elif a[5] and b[5] and miles(a[5], a[6], b[5], b[6]) < 0.03:
            print("same spot:", a[0], a[2], a[1], "|", b[0], b[2], b[1])
json.dump(out, open("data/covered.json", "w"), separators=(",", ":"), ensure_ascii=False)

# years that differ from the filed ones, for the records, the oldest and the historic lists
better = {i: b[7] for b in out if b[7] for i in b[1] if by_id[i]["yearBuilt"] and abs(by_id[i]["yearBuilt"] - b[7]) >= 2}
json.dump(better, open("data/meta/years.json", "w"), separators=(",", ":"))
print(len(better), "records with a better year than the filed one")

F = ("id", "structureNumber", "state", "stateName", "countyFips", "facilityCarried", "featuresIntersected", "location", "yearBuilt", "lengthFt", "maxSpanFt", "conditionCategory",
     "lowestRating", "historical", "historicalName", "lat", "lon", "designTypeName", "adt")
filed = [{**{f: by_id[b[1][0]][f] for f in F}, "yearBuilt": b[7]} for b in out if b[1]]
filed.sort(key=lambda b: (b["yearBuilt"] is None, b["yearBuilt"] or 0))
n = collections.Counter(b["state"] for b in filed)
json.dump({"total": len(filed), "byState": [{"state": s, "stateName": C.P.STATE_NAMES[s], "count": c} for s, c in n.most_common()], "bridges": filed},
          open("data/rankings/covered_bridges.json", "w"), separators=(",", ":"), ensure_ascii=False)

by = collections.Counter(s for b in out for s in b[3])
print(len(out), "covered bridges;", sum(b[9] == 1 for b in out), "open to cars,", sum(b[9] == 2 for b in out), "closed,", sum(b[9] == 0 for b in out), "not in the inventory;",
      sum(b[10] for b in out), "on the Register; no year", sum(b[7] is None for b in out), "; no position", sum(b[5] is None for b in out))
print(by.most_common())
print("in the inventory by state", n.most_common(12))
