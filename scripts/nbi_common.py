"""Shared by the scripts that read the raw inventory zip: parsed records with the site's cleaned
coordinates, names, and the grouping of records into crossings."""
import collections
import csv
import io
import json
import math
import os
import re
import sys
import zipfile

sys.path.insert(0, os.getcwd())
import process_nbi as P  # noqa: E402

csv.field_size_limit(10**9)


def load_records(zip_path):
    """every record of the release as parse_bridge dicts, coordinates from public/spatial-index.json
    (positions that failed the cleaning are None), plus inspect = (year, month) of item 90"""
    pos = {e[0]: (e[2], e[3]) for e in json.load(open("public/spatial-index.json"))}
    z = zipfile.ZipFile(zip_path)
    out = []
    with z.open(z.infolist()[0]) as f:
        rd = csv.reader(io.TextIOWrapper(f, encoding="utf-8", errors="replace"), quotechar="'")
        cm = P.detect_columns(next(rd))
        ii = cm["DATE_OF_INSPECT_090"]
        for row in rd:
            b = P.parse_bridge(row, cm)
            if not b:
                continue
            b["lat"], b["lon"] = pos.get(b["id"], (None, None))
            m = re.fullmatch(r"(\d{1,2})(\d\d)", row[ii].strip())  # MMYY, leading zero dropped
            b["inspect"] = None
            if m and 1 <= int(m.group(1)) <= 12:
                y = int(m.group(2))
                b["inspect"] = f"{2000 + y if y <= P.DATA_YEAR % 100 else 1900 + y}-{int(m.group(1)):02d}"
            out.append(b)
    return out


def load_names():
    """record id -> name, curated files first (same order as lib/names.ts)"""
    names = {}
    for f in ("longest-crossings", "longest-spans"):
        for c in json.load(open(f"data/curated/{f}.json"))["crossings"]:
            for i in (c.get("ids") or []) + (c.get("sectionIds") or []):
                names.setdefault(i, c["name"])
    for f in ("historic-names", "known-bridges"):
        for i, n in json.load(open(f"data/curated/{f}.json"))["names"].items():
            names.setdefault(i, n)
    curated = set(names)
    for i, v in json.load(open("data/meta/bridge-names.json")).items():
        names.setdefault(i, v["n"])
    return names, curated


def miles(a, b, c, d):
    r = math.radians
    h = math.sin(r(c - a) / 2) ** 2 + math.cos(r(a)) * math.cos(r(c)) * math.sin(r(d - b) / 2) ** 2
    return 3958.8 * 2 * math.asin(min(1, math.sqrt(h)))


ABBR = {"RIV": "RIVER", "RVR": "RIVER", "RV": "RIVER", "RIVR": "RIVER", "R": "RIVER", "CRK": "CREEK", "CK": "CREEK", "CR": "CREEK", "MISS": "MISSISSIPPI", "SUSQ": "SUSQUEHANNA",
        "ST": "SAINT", "N": "NORTH", "S": "SOUTH", "E": "EAST", "W": "WEST", "LK": "LAKE", "MT": "MOUNT", "FT": "FORT", "DEL": "DELAWARE", "OHO": "OHIO"}
WEAK = set("RIVER CREEK THE OF OVER AND AT ROAD STREET AVENUE RAILROAD RR US I SR A BR BRANCH NORTH SOUTH EAST WEST FORK RUN HWY HIGHWAY LAKE BAY".split())


def words(t):
    return [ABBR.get(x, x) for x in re.findall(r"[A-Z]+|\d+", re.sub(r"[’'.]", "", (t or "").upper()))]


def road(fac):
    """road text without its direction, to find the twin of a span"""
    return re.sub(r"[^A-Z0-9]", "", re.sub(r"\b(NB|SB|EB|WB|NBL|SBL|EBL|WBL|(NORTH|SOUTH|EAST|WEST)(BOUND)?|[NSEW]|[NSEW]/B|LT|RT|LEFT|RIGHT|LANES?|BOUND)\b", "", (fac or "").upper()))


def crossings(recs, names):
    """Group records that are one bridge to a traveller: parallel spans, the same bridge as filed by
    the state on each bank, sections of one named bridge. Returns lists, longest record first."""
    cell = collections.defaultdict(list)
    for n, b in enumerate(recs):
        if b["lat"] is not None:
            cell[(round(b["lat"] * 20), round(b["lon"] * 20))].append(n)  # about 3.5 mi
    parent = list(range(len(recs)))

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for (cy, cx), here in cell.items():
        around = [n for dy in (-1, 0, 1) for dx in (-1, 0, 1) for n in cell.get((cy + dy, cx + dx), ())]
        for i in here:
            a = recs[i]
            for j in around:
                if j <= i or find(i) == find(j):
                    continue
                b = recs[j]
                la, lb = a["lengthFt"] or 0, b["lengthFt"] or 0
                if not la or not lb:
                    continue
                d = miles(a["lat"], a["lon"], b["lat"], b["lon"]) * 5280
                na, nb = names.get(a["id"]), names.get(b["id"])
                wa, wb = set(words(a["featuresIntersected"])) - WEAK, set(words(b["featuresIntersected"])) - WEAK
                share = bool(wa & wb) or (not wa and not wb)
                near = d < 400 + 0.35 * max(la, lb)
                ratio = min(la, lb) / max(la, lb)
                same = False
                if na and na == nb and d < 1000 + 1.2 * max(la, lb):
                    same = share or near or ratio > 0.8
                elif na and nb and na != nb:
                    same = False
                elif a["state"] != b["state"]:
                    same = share and ratio > 0.93 and d < 1500 + 1.1 * max(la, lb) and abs((a["yearBuilt"] or 0) - (b["yearBuilt"] or 0)) <= 2
                else:
                    same = near and share and ratio > 0.7 and bool(road(a["facilityCarried"])) and road(a["facilityCarried"]) == road(b["facilityCarried"])
                if same:
                    parent[find(j)] = find(i)
    groups = collections.defaultdict(list)
    for n in range(len(recs)):
        groups[find(n)].append(recs[n])
    return [sorted(g, key=lambda b: -(b["lengthFt"] or 0)) for g in groups.values()]
