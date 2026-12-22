#!/usr/bin/env python3
"""City data from positions: every record with usable coordinates is placed in the 2024 Census
place (city, town, village, borough or CDP) whose boundary holds it. The inventory's own place
code (item 4) is blank or partial in many states: it gave Washington 3 bridges, Lexington 6 and
Chicago, Oklahoma City and Indianapolis none.
A bridge of 500 ft or more that starts outside but reaches a city counts for that city too.
Writes data/cities/{ST}.json and data/meta/city-of.json (record id -> place FIPS).
  python3 scripts/build_cities.py <nbi zip> <dir with cb_2024_us_place_500k.shp> <sub-est2025.csv>"""
import collections
import csv
import json
import math
import os
import re
import sys

import numpy as np
import shapefile
import shapely
from shapely.geometry import shape

sys.path.insert(0, "scripts")
import nbi_common as C  # noqa: E402

ZIP, PLACES, POP = sys.argv[1:4]
MIN_NEW = 5  # places that never had a page need this many bridges

DISPLAY = {"NY-51000": "New York City", "TN-52006": "Nashville", "KY-48006": "Louisville", "IN-36003": "Indianapolis", "KY-46027": "Lexington", "GA-04204": "Augusta",
           "GA-03440": "Athens", "GA-49008": "Macon", "ID-08830": "Boise", "HI-71550": "Honolulu", "CA-65042": "Ventura", "MT-11397": "Butte", "MT-01675": "Anaconda",
           "DC-50000": "Washington, D.C.", "CT-47515": "Milford", "TN-32742": "Hartsville", "UT-67000": "Salt Lake City"}


def clean(name):
    n = re.sub(r"\s*\((balance|[^)]*Count(y|ies)[^)]*)\)", "", name)
    n = re.sub(r"\s+(metropolitan|metro|consolidated|unified) government.*$|\s+urban county$|\s+(consolidated )?city and borough$|\s+zona urbana$|\s+comunidad$", "", n)
    return n.strip()


def slug(t):
    t = t.replace("ñ", "n").replace("á", "a").replace("é", "e").replace("í", "i").replace("ó", "o").replace("ú", "u").replace("ü", "u").replace("Ñ", "N")
    return re.sub(r"^-+|-+$", "", re.sub(r"[^a-z0-9]+", "-", re.sub(r"[’'.]", "", t.lower())))


recs = C.load_records(ZIP)
names, curated = C.load_names()
print(len(recs), "records")
wiki = {i: v for i, v in json.load(open("data/meta/bridge-names.json")).items() if v["s"] == "w"}

rd = shapefile.Reader(os.path.join(PLACES, "cb_2024_us_place_500k.shp"), encoding="utf-8")
place = []
for sr in rd.iterShapeRecords():
    r = sr.record
    place.append({"st": r["STUSPS"], "fips": r["PLACEFP"], "name": r["NAME"], "lsad": r["NAMELSAD"], "land": round(r["ALAND"] / 2589988.11, 1), "geom": shape(sr.shape.__geo_interface__)})
# the 2024 file splits Louisville into its old city and the rest of the merged city-county
old = next(p for p in place if (p["st"], p["fips"]) == ("KY", "48000"))
lou = next(p for p in place if (p["st"], p["fips"]) == ("KY", "48006"))
lou["geom"], lou["land"] = shapely.union(lou["geom"], old["geom"]), round(lou["land"] + old["land"], 1)
place.remove(old)
tree = shapely.STRtree([p["geom"] for p in place])
have = [n for n, b in enumerate(recs) if b["lat"] is not None]
pts = shapely.points([recs[n]["lon"] for n in have], [recs[n]["lat"] for n in have])
of = {}
for k, g in zip(*tree.query(pts, predicate="within")):
    if place[g]["st"] == recs[have[k]]["state"]:
        of[have[k]] = int(g)
inside = len(of)
# long bridges that reach a city from outside it
for k, n in enumerate(have):
    b = recs[n]
    if n in of or (b["lengthFt"] or 0) < 500:
        continue
    reach = 0.6 * b["lengthFt"] * 0.3048 / 111000
    best = None
    for g in tree.query(pts[k].buffer(reach * 1.4)):
        if place[g]["st"] != b["state"]:
            continue
        d = place[g]["geom"].distance(pts[k]) * (0.5 + 0.5 * np.cos(np.radians(b["lat"])))
        if d <= reach and (best is None or d < best[0]):
            best = (d, int(g))
    if best:
        of[n] = best[1]
# a bridge filed by the states on both banks reaches the city on its own state's side, wherever along
# it the point was taken (Louisville's Ohio River bridges are filed at mid-river or beyond)
at = {b["id"]: n for n, b in enumerate(recs)}
index_of = {n: k for k, n in enumerate(have)}
long_ones = [b for b in recs if (b["lengthFt"] or 0) >= 500 and b["lat"] is not None]
for gr in C.crossings(long_ones, names):
    if len({b["state"] for b in gr}) < 2:
        continue
    for b in gr:
        n = at[b["id"]]
        if n in of:
            continue
        reach = (1.1 * b["lengthFt"] * 0.3048 + 150) / 111000
        best = None
        for g in tree.query(pts[index_of[n]].buffer(reach * 1.4)):
            if place[g]["st"] == b["state"]:
                d = place[g]["geom"].distance(pts[index_of[n]]) * (0.5 + 0.5 * np.cos(np.radians(b["lat"])))
                if d <= reach and (best is None or d < best[0]):
                    best = (d, int(g))
        if best:
            of[n] = best[1]
print(inside, "records inside a place,", len(of) - inside, "long bridges reaching one")

pop, state_pop = {}, {}  # Census estimates for July 1, 2025
FIPS_ST = {v: k for k, v in C.P.FIPS_TO_STATE.items()}
for r in csv.DictReader(open(POP, encoding="latin-1")):
    if r["SUMLEV"] in ("162", "170", "172") and r["PLACE"] != "00000":
        pop[(r["STATE"].zfill(2), r["PLACE"])] = int(r["POPESTIMATE2025"])
    elif r["SUMLEV"] == "040":
        state_pop[C.P.FIPS_TO_STATE[r["STATE"].zfill(2)]] = int(r["POPESTIMATE2025"])
json.dump(dict(sorted(state_pop.items())), open("data/meta/state-population.json", "w"), separators=(",", ":"))
by = collections.defaultdict(list)
for n, g in of.items():
    by[g].append(recs[n])

# addresses published so far: /city/<st>/<slug of the Census name with its suffix>
old_names = json.load(open("data/meta/fips_places.json"))
old_slug = lambda n: re.sub(r"^-+|-+$", "", re.sub(r"[^a-z0-9]+", "-", n.lower()))  # noqa: E731
old_pages = set(json.load(open("data/meta/old-city-pages.json")))  # "TX-35000"

# a well-known bridge stands in every city Wikidata places it in, also when the inventory's point
# falls on the other bank (Ravenel Bridge: Mount Pleasant and Charleston); counts stay by position
rec_no = {b["id"]: n for n, b in enumerate(recs)}
by_name = collections.defaultdict(list)
for g, p in enumerate(place):
    by_name[(DISPLAY.get(f"{p['st']}-{p['fips']}") or clean(p["name"])).lower()].append(g)
    if p["fips"] == "51000" and p["st"] == "NY":
        for boro in ("Manhattan", "Brooklyn", "Queens", "The Bronx", "Staten Island"):
            by_name[boro.lower()].append(g)
also = collections.defaultdict(list)
for i, v in wiki.items():
    n = rec_no.get(i)
    if n is None or recs[n]["lat"] is None:
        continue
    pt = shapely.Point(recs[n]["lon"], recs[n]["lat"])
    for a in v.get("a", ()):
        for g in by_name.get(re.sub(r"^City of ", "", a).lower(), ()):
            if of.get(n) != g and place[g]["geom"].distance(pt) * 95000 < (recs[n]["lengthFt"] or 0) * 0.3048 + 1200:
                also[g].append(recs[n])

# and a long bridge known by name also belongs to the city at its other end (Wikidata often says only the state)
for n, b in enumerate(recs):
    if b["lat"] is None or not 1500 <= (b["lengthFt"] or 0) <= 30000 or not (b["id"] in curated or wiki.get(b["id"], {}).get("l", 0) >= 3):
        continue
    pt = shapely.Point(b["lon"], b["lat"])
    reach = (0.6 * b["lengthFt"] * 0.3048 + 300) / 111000
    for g in tree.query(pt.buffer(reach * 1.4)):
        g = int(g)
        if place[g]["st"] != b["state"] or of.get(n) == g or any(x is b for x in also[g]):
            continue
        if place[g]["geom"].distance(pt) * (0.5 + 0.5 * np.cos(np.radians(b["lat"]))) <= reach:
            also[g].append(b)

states = collections.defaultdict(dict)
for g, bs in by.items():
    p = place[g]
    key = f"{p['st']}-{p['fips']}"
    if len(bs) < MIN_NEW and key not in old_pages:
        continue
    extra = also.get(g, [])
    groups = C.crossings(bs + extra, names)

    def weight(gr):
        b = gr[0]
        ids = [x["id"] for x in gr]
        # length counts up to 4,000 ft, so a miles-long viaduct does not outrank the bridge people know
        w = min((b["lengthFt"] or 0) / 1000, 4) + (max((x["adt"] or 0) for x in gr if C.P.plausible_adt(x) or not x["adt"]) if any(C.P.plausible_adt(x) or not x["adt"] for x in gr) else 0) / 60000
        w += 1.5 * any(i in names for i in ids) + 5 * any(i in curated for i in ids)
        # fame: how many Wikipedia editions have an article on it
        return w + 2.2 * math.log2(1 + max((wiki.get(i, {}).get("l", 0) for i in ids), default=0))

    # the bridges people mean by "the bridges of X": named, or long over water
    major = [gr for gr in groups if (any(x["id"] in names for x in gr) and (gr[0]["lengthFt"] or 0) >= 60) or ((gr[0]["lengthFt"] or 0) >= 1000 and re.search(r"RIV|\bR\b|CREEK|CRK|BAY|LAKE|CANAL|HARBOR|SOUND|INLET|CHANNEL|STRAIT|SLOUGH|BAYOU", gr[0]["featuresIntersected"].upper()))]
    major.sort(key=weight, reverse=True)
    city = C.P.aggregate_stats(bs)
    for k in ("designTypes", "ageDistribution", "structurallyDeficient", "sdPct"):
        city.pop(k, None)
    c = p["geom"].representative_point()
    disp = DISPLAY.get(key) or clean(p["name"])
    city.update(name=disp, kind=p["lsad"][len(p["name"]):].strip() or None, pop=pop.get((FIPS_ST[p["st"]], p["fips"])), land=p["land"], lat=round(c.y, 4), lon=round(c.x, 4),
                major=[[x["id"] for x in gr] for gr in major[:30]],
                bridges=[[b["id"], b["facilityCarried"], b["featuresIntersected"], b["location"], b["yearBuilt"], b["lowestRating"], b["adt"] if C.P.plausible_adt(b) else None, b["lengthFt"],
                          round(b["lat"], 4), round(b["lon"], 4), b["status"]] for b in sorted(bs, key=lambda b: ((b["lowestRating"] if b["lowestRating"] is not None else 10), -(b["adt"] or 0)))])
    shown = {i for gr in city["major"] for i in gr}
    ex = [b for b in extra if b["id"] in shown]
    if ex:  # same columns as bridges
        city["also"] = [[b["id"], b["facilityCarried"], b["featuresIntersected"], b["location"], b["yearBuilt"], b["lowestRating"], b["adt"] if C.P.plausible_adt(b) else None, b["lengthFt"],
                         round(b["lat"], 4), round(b["lon"], 4), b["status"]] for b in ex]
    # outline for the plan drawing, simplified to about 1/250 of its size
    gm = p["geom"]
    size = max(gm.bounds[2] - gm.bounds[0], gm.bounds[3] - gm.bounds[1])
    parts = [q for q in (gm.geoms if gm.geom_type == "MultiPolygon" else [gm]) if q.area > gm.area * 0.004]
    outline = []
    for q in parts:
        s = q.simplify(size / 260)
        if s.is_empty or s.geom_type != "Polygon":
            continue
        outline.append([[round(x, 4), round(y, 4)] for x, y in s.exterior.coords])
    city["outline"] = outline
    states[p["st"]][p["fips"]] = city

# addresses: clean names, the place with more bridges keeps the plain one
out = {}
moved = collections.defaultdict(dict)
for st, cities in states.items():
    used = {}
    for f, c in sorted(cities.items(), key=lambda kv: -kv[1]["total"]):
        s = slug(c["name"])
        if s in used:
            s2 = slug(f"{c['name']} {c['kind'] or ''}")
            s = s2 if s2 not in used else f"{s}-{f}"
        used[s] = f
        c["slug"] = s
        raw = old_names.get(f"{st}-{f}")
        if raw and f"{st}-{f}" in old_pages and old_slug(raw) != s:
            moved[st][old_slug(raw)] = s
for st in moved:
    live = {c["slug"] for c in states[st].values()}
    moved[st] = {k: v for k, v in moved[st].items() if k not in live}
gone = [k for k in old_pages if k.split("-")[1] not in states.get(k[:2], {})]
os.makedirs("data/cities", exist_ok=True)
for st, cities in states.items():
    json.dump(cities, open(f"data/cities/{st}.json", "w"), separators=(",", ":"), ensure_ascii=False)
json.dump({k: dict(sorted(v.items())) for k, v in sorted(moved.items())}, open("data/meta/city-moves.json", "w"), separators=(",", ":"), ensure_ascii=False)
# old addresses whose place no longer holds a bridge go to the state's page
left = collections.defaultdict(list)
for k in gone:
    left[k[:2]].append(old_slug(old_names[k]))
json.dump({k: sorted(v) for k, v in sorted(left.items())}, open("data/meta/city-gone.json", "w"), separators=(",", ":"))
keep = {}
for n, g in of.items():
    p = place[g]
    if p["fips"] in states.get(p["st"], {}):
        keep[recs[n]["id"]] = p["fips"]
json.dump(keep, open("data/meta/city-of.json", "w"), separators=(",", ":"))
tot = sorted(((c["total"], st, c["name"], len(c["major"]), c["slug"]) for st, cs in states.items() for c in cs.values()), reverse=True)
print(len(tot), "city pages;", {k: sum(1 for t in tot if t[0] >= k) for k in (2, 5, 10, 25, 50, 100)}, ";", len(gone), "old pages left without a place")
print(tot[:45])
