#!/usr/bin/env python3
"""Give inventory records the names people use. The National Bridge Inventory carries only the
road and the feature crossed; names come from two open sources, matched by position and checked
against the record:
  - Wikidata (CC0): US bridges with coordinates, crossing, year and length
  - USGS Geographic Names Information System, archived 2021 national file (public domain)
Input: branch ci/geo-sources (fetched by the geo-sources workflow) and the raw inventory zip.
Output: data/meta/bridge-names.json  {record id: {n: name, s: "w"|"g", q: Wikidata id, l: number of Wikipedia editions, w: English Wikipedia title, a: places it is in}}
Curated names (data/curated, lib/names.ts) win over both. A name that cannot be tied to a record
with evidence (name, crossing, year or length) is left out.
  python3 scripts/build_names.py <geo-sources dir> <nbi zip>"""
import collections
import csv
import io
import json
import math
import re
import sys
import urllib.parse
import zipfile

import numpy as np
from scipy.spatial import cKDTree

sys.path[:0] = [".", "scripts"]
import nbi_common as C  # noqa: E402
import process_nbi as P  # noqa: E402

SRC, ZIP = sys.argv[1].rstrip("/") + "/", sys.argv[2]
csv.field_size_limit(10**9)
EARTH = 6371008.8

# --- inventory -------------------------------------------------------------------------------
pos = {e[0]: (e[2], e[3]) for e in json.load(open("public/spatial-index.json"))}
recs = []
z = zipfile.ZipFile(ZIP)
with z.open(z.infolist()[0]) as f:
    rd = csv.reader(io.TextIOWrapper(f, encoding="utf-8", errors="replace"), quotechar="'")
    cm = P.detect_columns(next(rd))
    for row in rd:
        b = P.parse_bridge(row, cm)
        if b and b["id"] in pos:
            recs.append((b["id"], b["facilityCarried"] or "", b["featuresIntersected"] or "", b["location"] or "", b["yearBuilt"], b["yearReconstructed"],
                         b["material"], b["lengthFt"] or 0, *pos[b["id"]], b["historical"], b["designType"]))
ID, FAC, FEA, LOC, YB, YR, MAT, LEN, LAT, LON, HIS, DES = range(12)
la = np.radians([r[LAT] for r in recs])
lo = np.radians([r[LON] for r in recs])
xyz = np.c_[np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)]
tree = cKDTree(xyz)


def near(lat, lon, metres):
    a, b = math.radians(lat), math.radians(lon)
    v = np.array([math.cos(a) * math.cos(b), math.cos(a) * math.sin(b), math.sin(a)])
    out = [(2 * EARTH * math.asin(min(1, float(np.linalg.norm(xyz[j] - v)) / 2)), j) for j in tree.query_ball_point(v, 2 * math.sin(metres / 2 / EARTH))]
    return sorted(out)


# --- words -----------------------------------------------------------------------------------
ABBR = {"RIV": "RIVER", "RVR": "RIVER", "RV": "RIVER", "RIVR": "RIVER", "R": "RIVER", "CRK": "CREEK", "CK": "CREEK", "CR": "CREEK", "BR": "BRIDGE", "BRG": "BRIDGE",
        "BRDG": "BRIDGE", "BRDGE": "BRIDGE", "MEM": "MEMORIAL", "MEML": "MEMORIAL", "ST": "STREET", "STR": "STREET", "SAINT": "STREET", "AVE": "AVENUE", "AV": "AVENUE",
        "BLVD": "BOULEVARD", "RD": "ROAD", "HWY": "HIGHWAY", "LK": "LAKE", "MT": "MOUNT", "FT": "FORT", "MISS": "MISSISSIPPI", "SUSQ": "SUSQUEHANNA",
        "N": "NORTH", "S": "SOUTH", "E": "EAST", "W": "WEST", "TWP": "TOWNSHIP", "CO": "COUNTY"}
COMMON = set("""BRIDGE BRIDGES COVERED MEMORIAL THE OF OVER AT AND RIVER CREEK ROAD STREET AVENUE LANE DRIVE HIGHWAY ROUTE STATE COUNTY US I SR CR RR RAILROAD NO NUMBER OLD NEW
VETERANS TOWNSHIP CITY RUN BRANCH FORK LAKE A IN ON NB SB EB WB NORTH SOUTH EAST WEST BAY CANAL INTERSTATE BOULEVARD MILL TRUSS ARCH STONE VIADUCT EXPRESSWAY PARKWAY FREEWAY
SWAMP BAYOU ISLAND CHANNEL LITTLE BIG WAY HISTORICAL HISTORIC""".split())


def words(t):
    t = re.sub(r"[’'.]", "", re.sub(r"[’']S\b", "S", (t or "").upper()))
    return [ABBR.get(x, x) for x in re.findall(r"[A-Z]+|\d+", t)]


def key(t):
    return {x for x in words(t) if x not in COMMON and (len(x) > 2 or x.isdigit())}


def place(loc):
    """location text, unless it only measures the way from somewhere else ("1.2 MI SSE PEACE BRIDGE")"""
    return "" if re.search(r"\b(MI|MILES?|KM|M|FT|FEET|YDS?|BLKS?|BLOCKS?|NEAR|FROM|FR|JCT|JCTN|INT|INTER|N OF|S OF|E OF|W OF|NORTH OF|SOUTH OF|EAST OF|WEST OF|ADJACENT)\b", loc.upper()) else loc


def ramp(r):
    return bool(re.search(r"\bRAMPS?\b", f"{r[FAC]} {r[FEA]}"))


# --- Wikidata --------------------------------------------------------------------------------
def table(name):
    return list(csv.DictReader(open(SRC + name, encoding="utf-8")))


qid = lambda u: u.rsplit("/", 1)[1]  # noqa: E731
wd = {}
STATE_WORDS = {v.lower() for v in P.STATE_NAMES.values()}


def label(t):
    """"Glasgow Bridge, Missouri" and "Third Avenue Bridge (Columbus)" without the place"""
    t = re.sub(r"\s*\([^)]*\)$", "", t or "").strip()
    bits = t.split(", ")
    return bits[0] if len(bits) > 1 and bits[-1].lower() in STATE_WORDS else t


for r in table("wd_bridges.csv"):
    d = wd.setdefault(qid(r["item"]), {"name": r["label"], "links": int(r["links"] or 0), "types": set(), "cross": set(), "years": set(), "len": None, "gone": False, "wiki": None})
    m = re.match(r"Point\(([-\d.]+) ([-\d.]+)\)", r["coord"] or "")
    if m and "lat" not in d:
        d["lon"], d["lat"] = float(m.group(1)), float(m.group(2))
for r in table("wd_types.csv"):
    wd[qid(r["item"])]["types"].add(r["typeLabel"])
for r in table("wd_crosses.csv"):
    wd[qid(r["item"])]["cross"].add(r["crossesLabel"])
for t in ("wd_inception.csv", "wd_opened.csv"):
    for r in table(t):
        m = re.match(r"(\d{4})", r["v"])
        if m:
            wd[qid(r["item"])]["years"].add(int(m.group(1)))
for r in table("wd_length.csv"):
    wd[qid(r["item"])]["len"] = float(r["m"])
for t in ("wd_dissolved.csv", "wd_closed.csv"):
    for r in table(t):
        wd[qid(r["item"])]["gone"] = True
for r in table("wd_state_of_conservation.csv"):
    if qid(r["v"]) in ("Q56556915", "Q111050392"):  # demolished or destroyed, collapsed
        wd[qid(r["item"])]["gone"] = True
for r in table("wd_admin.csv"):
    wd[qid(r["item"])].setdefault("adm", set()).add(r["admLabel"])
for r in table("wd_enwiki.csv"):
    wd[qid(r["item"])]["wiki"] = urllib.parse.unquote(r["article"].rsplit("/wiki/", 1)[1]).replace("_", " ")

NOT_ROAD = {"railway bridge", "footbridge", "pipeline bridge", "boardwalk", "navigable aqueduct", "bicycle bridge", "tram bridge", "railway viaduct", "walkway", "skyway", "aqueduct",
            "pedestrian walkway", "high-speed railway bridge", "destroyed building or structure"}
ROAD = {"road bridge", "highway bridge", "toll bridge", "road-rail bridge", "overpass", "drawbridge"}


def usable(d):
    if "lat" not in d or not d["name"] or re.match(r"Q\d+$", d["name"]) or d["gone"] or "destroyed building or structure" in d["types"]:
        return False
    if d["types"] & NOT_ROAD and not d["types"] & ROAD and "covered bridge" not in d["types"]:
        return False
    if re.search(r"pedestrian|railroad|railway|footbridge|pipeline|trestle|tunnel|\brail\b|skywalk|interchange|aqueduct", d["name"], re.I) and not d["types"] & ROAD:
        return False
    return bool(key(d["name"])) or "Bridge" in d["name"]


def covered(d):
    return "covered bridge" in d["types"] or "covered bridge" in d["name"].lower()


FIX = json.load(open("data/curated/covered.json"))


def itself(d, j):
    r = recs[j]
    return C.covered_itself(r[ID], r[MAT], r[HIS], r[YB], d["years"], FIX)


def score(d, dist, j):
    r = recs[j]
    s, why = 0.0, set()
    k = key(d["name"])
    if k and k <= key(f"{r[FAC]} {r[FEA]} {place(r[LOC])}"):
        s += 4 if k & key(f"{r[FAC]} {place(r[LOC])}") else 2
        why.add("name")
    if d["cross"]:
        have = set(words(r[FEA]))
        if any((key(c) or set(words(c))) <= have for c in d["cross"]):
            s += 2
            why.add("cross")
        else:
            s -= 1
    built = [y for y in (r[YB], r[YR]) if y]
    if d["years"] and built:
        gap = min(abs(a - b) for a in d["years"] for b in built)
        if gap <= 2:
            s += 2
            why.add("year")
        elif gap > 12 and "name" not in why:
            s -= 3
            why.add("-year")
    if d["len"] and r[LEN]:
        q = r[LEN] * 0.3048 / d["len"]
        if 0.9 < q < 1.1:
            s += 2
            why.add("len")
        elif q < 0.3:
            s -= 1
    if covered(d):
        if r[MAT] == "7":
            s += 2
            why.add("wood")
        elif dist > 70:
            s -= 4
            why.add("-wood")
    if ramp(r) and "ramp" not in d["name"].lower():
        s -= 3
    return s - dist / 400, why


def candidates(lat, lon):
    # the inventory gives one end or the middle of a bridge, so long bridges get more room
    return [(dist, j) for dist, j in near(lat, lon, 1600) if dist <= 160 + 0.62 * recs[j][LEN] * 0.3048]


def road(fac):
    """road text without its direction, to find the twin of a span"""
    return re.sub(r"[^A-Z0-9]", "", re.sub(r"\b(NB|SB|EB|WB|NBL|SBL|EBL|WBL|(NORTH|SOUTH|EAST|WEST)(BOUND)?|[NSEW]|[NSEW]/B|LT|RT|LEFT|RIGHT|LANES?|BOUND)\b", "", fac.upper()))


def twins(j):
    """records of the same crossing: same road and feature, side by side, about as long"""
    r = recs[j]
    out = [j]
    for dist, k in near(r[LAT], r[LON], 90 + 0.1 * r[LEN] * 0.3048):
        o = recs[k]
        if k != j and road(o[FAC]) == road(r[FAC]) and set(words(o[FEA])) & (key(r[FEA]) or set(words(r[FEA]))) and r[LEN] and 0.8 < o[LEN] / r[LEN] < 1.25:
            out.append(k)
    return out


def counterparts(j):
    """the same bridge as filed by the state on the other bank"""
    r = recs[j]
    out = []
    for dist, k in near(r[LAT], r[LON], 400 + 0.8 * r[LEN] * 0.3048):
        o = recs[k]
        if o[ID][:2] != r[ID][:2] and r[LEN] and 0.93 < o[LEN] / r[LEN] < 1.07 and abs((o[YB] or 0) - (r[YB] or 0)) <= 2 and key(r[FEA]) & key(o[FEA]):
            out.append(k)
    return out


names, stats = {}, collections.Counter()
direct = []  # (record, entry): spread to twins and the other bank's record once every direct match is placed
for q, d in sorted(wd.items(), key=lambda kv: -kv[1]["links"]):
    if q in FIX["drop"]:
        d["gone"] = True
    if not usable(d):
        stats["wikidata not a road bridge, gone or without a position"] += 1
        continue
    c = [(dist, j) for dist, j in candidates(d["lat"], d["lon"]) if not covered(d) or itself(d, j)]
    if not c:
        stats["wikidata: no record near"] += 1
        continue
    ranked = sorted(((*score(d, dist, j), dist, j) for dist, j in c), key=lambda x: -x[0])
    s, why, dist, j = ranked[0]
    alone = sum(1 for x in ranked if x[0] > s - 1) == 1
    good = {w for w in why if w[0] != "-"}
    bad = why - good
    ok = s >= 2.6 or (s >= 1.4 and alone and "cross" in why) or (dist <= 60 and good and not bad and alone) or (covered(d) and dist <= 70 and alone and "-year" not in bad)
    if not ok:
        stats["wikidata: evidence too thin"] += 1
        continue
    entry = {"n": label(d["name"]), "s": "w", "q": q, "l": d["links"], **({"w": d["wiki"]} if d["wiki"] else {}),
             **({"a": sorted(d["adm"])} if d.get("adm") else {})}
    if recs[j][ID] not in names:
        names[recs[j][ID]] = entry
        direct.append((j, entry))
    stats["wikidata matched"] += 1


def spread():
    for j, entry in direct:
        roof = "q" in entry and covered(wd[entry["q"]])
        for k in twins(j) + counterparts(j):
            if not roof or itself(wd[entry["q"]], k):
                names.setdefault(recs[k][ID], entry)
    direct.clear()


spread()

roofed = [(d["lat"], d["lon"], d) for d in wd.values() if "lat" in d and covered(d) and not d["gone"]]
rtree = cKDTree(np.c_[[a * 69 for a, _, _ in roofed], [b * 53 for _, b, _ in roofed]])


def beside_covered(j):
    """the road bridge next to a covered bridge that is still there: the name belongs to the other one"""
    return any(not itself(roofed[i][2], j) for i in rtree.query_ball_point([recs[j][LAT] * 69, recs[j][LON] * 53], 0.12))


# --- GNIS ------------------------------------------------------------------------------------
for line in open(next(__import__("pathlib").Path(SRC).glob("gnis_bridge_NationalFile*")), encoding="utf-8").read().split("\n")[1:]:
    x = line.split("|")
    if len(x) < 11 or "(historical)" in x[1] or not float(x[9] or 0):
        continue
    name, lat, lon = x[1], float(x[9]), float(x[10])
    if re.search(r"railroad|railway|trestle|foot ?bridge|pedestrian|pipeline|tunnel|aqueduct|natural|\bbridges\b|number|\bno\b", name, re.I) or not {w for w in key(name) if not w.isdigit()}:
        stats["gnis skipped"] += 1
        continue
    c = near(lat, lon, 600)
    k = key(name)
    named = [(dist, j) for dist, j in c if k <= key(f"{recs[j][FAC]} {recs[j][FEA]} {place(recs[j][LOC])}") and not ramp(recs[j])]
    close = [(dist, j) for dist, j in c if dist <= 100 + 0.5 * recs[j][LEN] * 0.3048]
    pick = None
    if named:
        pick = named[0][1]
    elif close and close[0][0] <= 130:
        j = close[0][1]
        others = [o for dist, o in c if dist <= 300 and set(words(recs[o][FEA])) != set(words(recs[j][FEA]))]
        if not others:
            pick = j
    if pick is None or ramp(recs[pick]) or beside_covered(pick) or ("covered" in name.lower() and (recs[pick][MAT] != "7" or recs[pick][DES] not in ("09", "10", "11", "12") or recs[pick][ID] in FIX["notfiled"])):
        stats["gnis: no certain record"] += 1
        continue
    if recs[pick][ID] in names:
        stats["gnis: already named"] += 1
        continue
    names[recs[pick][ID]] = {"n": name, "s": "g"}
    direct.append((pick, names[recs[pick][ID]]))
    stats["gnis matched"] += 1
spread()

json.dump(dict(sorted(names.items())), open("data/meta/bridge-names.json", "w"), separators=(",", ":"), ensure_ascii=False)
for k, v in stats.most_common():
    print(f"{v:6} {k}")
print(len(names), "records named,", sum(1 for v in names.values() if v["s"] == "w"), "from Wikidata")
