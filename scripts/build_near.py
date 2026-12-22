#!/usr/bin/env python3
"""Files behind the bridge finder (app/api/near, app/api/search). Runs last in build_site_data.sh.
  data/near/cells/{lat}_{lon}.json.gz  every bridge with a position, one file per square degree:
      [id, lat, lon, road, crossing, condition 0 poor 1 fair 2 good -1 unrated, year built, length ft, has a page]
  data/near/known.json                 one row per crossing that is well known (1), on the National
      Register (2) or covered (4): [id or c-key, name, road, crossing, lat, lon, kinds, weight, year, length ft, condition, has a page, state]
  data/near/by-state.json              the best-known crossings of each state, [weight, row of the state lists],
      best known first; one between two states is in both, from its own state's record
  data/near/places.json, zips.json     [name, state, lat, lon, population, city page slug] and ZIP centres
  python3 scripts/build_near.py <nbi zip> <checkout of branch ci/geo-sources>"""
import collections
import csv
import glob
import gzip
import io
import json
import math
import os
import re
import shutil
import sys
import zipfile

sys.path.insert(0, "scripts")
import nbi_common as C  # noqa: E402

ZIP, GEO = sys.argv[1], sys.argv[2].rstrip("/") + "/"
COND = {"poor": 0, "fair": 1, "good": 2}
dump = lambda d, p: json.dump(d, open(p, "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)  # noqa: E731

recs = [b for b in C.load_records(ZIP) if b["lat"] is not None]
names, curated = C.load_names()
pages = set(json.load(open("data/meta/page-ids.json")))
wiki = {i: v for i, v in json.load(open("data/meta/bridge-names.json")).items() if v["s"] == "w"}
covered = json.load(open("data/covered.json"))
roofed = {i: c for c in covered for i in c[1]}
cond = lambda b: COND.get(b["conditionCategory"], -1)  # noqa: E731
year = lambda b: None if b["yearBuilt"] and C.stand_in_year(b["id"], b["yearBuilt"], b["historical"] == "1", names) else b["yearBuilt"]  # noqa: E731
feet = lambda b: round(b["lengthFt"]) if b["lengthFt"] else None  # noqa: E731

shutil.rmtree("data/near", ignore_errors=True)
os.makedirs("data/near/cells")
cells = collections.defaultdict(list)
for b in recs:
    cells[(math.floor(b["lat"]), math.floor(b["lon"]))].append(
        [b["id"], round(b["lat"], 4), round(b["lon"], 4), b["facilityCarried"], b["featuresIntersected"], cond(b), year(b), feet(b), int(b["id"] in pages)])
for (la, lo), rows in cells.items():
    with open(f"data/near/cells/{la}_{lo}.json.gz", "wb") as f, gzip.GzipFile("", "wb", 9, f, mtime=0) as z:  # no time stamp: same data, same bytes
        z.write(json.dumps(rows, separators=(",", ":"), ensure_ascii=False).encode())
print(len(recs), "bridges in", len(cells), "cells,", sum(os.path.getsize(p) for p in glob.glob("data/near/cells/*")) // 1024, "KB")


# how widely a bridge is written about: Wikipedia editions of its Wikidata item. Names set by hand carry
# no item, so theirs is looked up by position and name.
item_grid = collections.defaultdict(list)
for r in csv.DictReader(open(GEO + "wd_bridges.csv", encoding="utf-8")):
    m = re.match(r"Point\(([-\d.]+) ([-\d.]+)\)", r["coord"])
    if m and r["links"]:
        la, lo = float(m.group(2)), float(m.group(1))
        item_grid[round(la * 10), round(lo * 10)].append((la, lo, r["label"], int(r["links"])))
STOP = {"BRIDGE", "BRIDGES", "MEMORIAL", "THE", "OF", "STREET", "SAINT", "RIVER"}
bare = lambda t: set(C.words(re.sub(r"[()]", " ", t))) - STOP  # noqa: E731


def editions(g):
    n = max((wiki.get(x["id"], {}).get("l", 0) for x in g), default=0)
    name = next((names[x["id"]] for x in g if x["id"] in names), None)
    if n or not name:
        return n
    b, best = g[0], 0
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            for la, lo, label, links in item_grid.get((round(b["lat"] * 10) + dy, round(b["lon"] * 10) + dx), ()):
                w, v = bare(name), bare(label)
                if w and v and (w <= v or v <= w) and C.miles(b["lat"], b["lon"], la, lo) < 0.4 + (g[0]["lengthFt"] or 0) / 5280:
                    best = max(best, links)
    return best


SIGHT = ("Suspension", "Cable-Stayed", "Arch - Thru", "Arch - Deck", "Truss - Thru", "Movable - Bascule", "Movable - Lift", "Movable - Swing")


def weight(g, listed):
    """how likely people nearby would name it: written about, listed, a sight, long, busy"""
    adt = max((x["adt"] or 0 for x in g if not x["adt"] or C.P.plausible_adt(x)), default=0)
    return (3 * math.log2(1 + editions(g)) + 2 * any(x["id"] in curated for x in g) + 2.5 * listed + 1.5 * (g[0]["designTypeName"] in SIGHT)
            + min(g[0]["lengthFt"] or 0, 10000) / 2500 + min(adt, 150000) / 100000)


known = []
row = C.rower(names, pages, json.load(open("data/meta/city-of.json")))
by_state = collections.defaultdict(list)
for g in C.crossings([b for b in recs if b["id"] in names or b["historical"] == "1" or b["id"] in roofed], names):
    b = next((x for x in g if x["id"] in curated), None) or next((x for x in g if x["id"] in names), g[0])
    ids = [x["id"] for x in g]
    name = names.get(b["id"])
    famous = bool(name) and (any(i in curated or wiki.get(i, {}).get("w") for i in ids) or (g[0]["lengthFt"] or 0) >= 2500)
    cov = next((roofed[i] for i in ids if i in roofed), None)
    # a listing filed on an unnamed bridge of recent years is the old bridge's
    listed = any(x["historical"] == "1" and (name or (x["yearBuilt"] or 0) < 1980) for x in g)
    kinds = famous + 2 * (listed or bool(cov and cov[10])) + 4 * bool(cov)
    if not kinds:
        continue
    known.append([b["id"], cov[2] if cov else name, b["facilityCarried"], b["featuresIntersected"], round(b["lat"], 4), round(b["lon"], 4), kinds, round(weight(g, listed), 1),
                  cov[7] if cov else year(b), feet(g[0]), min((c for c in map(cond, g) if c >= 0), default=-1), int(b["id"] in pages), b["state"]])
    if famous:
        for st in {x["state"] for x in g}:
            own = sorted(g, key=lambda x: (x["state"] != st, x["id"] not in pages, -(x["lengthFt"] or 0)))
            if own[0]["id"] in pages:
                by_state[st].append((round(weight(g, listed), 1), row(own)))
for c in covered:
    if not c[1] and c[5] is not None:
        known.append([f"c-{c[0]}", c[2], None, c[12], round(c[5], 4), round(c[6], 4), 4 + 2 * c[10], 3 + 1.5 * bool(c[11]), c[7], None, -1, 0, c[3][0]])
known.sort(key=lambda k: -k[7])
dump(known, "data/near/known.json")
# names that more than one bridge carries, well known or not: their pages say in the headline where they stand
carried = collections.Counter(k[1] for k in known if k[1])
every = collections.Counter(n for g in C.crossings([b for b in recs if b["id"] in names and b["id"] in pages], names) for n in {names[x["id"]] for x in g})
dump(sorted({n for n, c in [*carried.items(), *every.items()] if c > 1}), "data/meta/shared-names.json")
dump({st: sorted(l, key=lambda x: (-x[0], x[1][0][0]))[:24] for st, l in sorted(by_state.items())}, "data/near/by-state.json")
print(len(known), "known:", sum(k[6] & 1 for k in known), "famous,", sum(bool(k[6] & 2) for k in known), "on the Register,", sum(bool(k[6] & 4) for k in known), "covered")


def table(f):
    z = zipfile.ZipFile(f)
    return csv.DictReader(io.TextIOWrapper(z.open(z.namelist()[0]), encoding="utf-8-sig"), delimiter="|")


pop = {}
for r in csv.DictReader(open(glob.glob(GEO + "sub-est*.csv")[0], encoding="latin-1")):
    if r["SUMLEV"] in ("162", "170"):
        col = max(k for k in r if k.startswith("POPESTIMATE"))
        pop[r["STATE"] + (r["PLACE"] if r["SUMLEV"] == "162" else r["CONCIT"])] = int(r[col])
slug = {}
shown = {}
for f in glob.glob("data/cities/*.json"):
    st = os.path.basename(f)[:2]
    for fips, c in json.load(open(f)).items():
        slug[st, fips], shown[st, fips] = c["slug"], (c["name"], c["pop"])
places = []
for r in table(glob.glob(GEO + "*_Gaz_place_national.zip")[0]):
    st, fips = r["USPS"], r["GEOID"][2:]
    n = re.sub(r"\s+(CDP|city|town|village|borough|municipality|comunidad|zona urbana|corporation|urban county|metro township|city and borough|(metropolitan|metro|consolidated|unified) government.*)$", "", re.sub(r"\s*\((balance|[^)]*Count(y|ies)[^)]*)\)", "", r["NAME"])).strip()
    name, p = shown.get((st, fips), (n, None))
    places.append([name, st, round(float(r["INTPTLAT"]), 3), round(float(r["INTPTLONG"].strip()), 3), p or pop.get(r["GEOID"], 0), slug.get((st, fips))])
# boroughs people type, which are not Census places (2020 census counts)
for n, la, lo, p in (("Manhattan", 40.783, -73.966, 1694251), ("Brooklyn", 40.65, -73.95, 2736074), ("Queens", 40.728, -73.795, 2405464), ("The Bronx", 40.845, -73.865, 1472654), ("Staten Island", 40.579, -74.151, 495747)):
    places.append([n, "NY", la, lo, p, "new-york-city"])
places.sort(key=lambda p: -p[4])
dump(places, "data/near/places.json")
zips = {r["GEOID"]: [round(float(r["INTPTLAT"]), 3), round(float(r["INTPTLONG"].strip()), 3)] for r in table(glob.glob(GEO + "*_Gaz_zcta_national.zip")[0])}
dump(zips, "data/near/zips.json")
print(len(places), "places,", sum(p[5] is not None for p in places), "with a page;", len(zips), "ZIP codes;", places[:3])
