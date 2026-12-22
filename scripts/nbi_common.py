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


# records filed under another county than the one they stand in (position checked on the map)
COUNTY_FIX = {"NY-4870001P0000000": "105"}  # Roebling's Delaware Aqueduct: Sullivan County, not Suffolk
# records filed with a neighbour's position
POSITION_FIX = {"MA-CEPNEDMA2510001": (41.7477, -70.5895),  # Bourne Bridge, filed where the Sagamore Bridge stands
                "DC-0054": (38.8769, -76.9779)}  # John Philip Sousa Bridge, latitude filed as 38 58 for 38 52


# more of both, found by scripts/build_filed_wrong.py: border bridges filed under the county across the
# river, positions with a mistyped digit (None: no position is better than a wrong one)
if os.path.exists("data/meta/filed-wrong.json"):
    _wrong = json.load(open("data/meta/filed-wrong.json"))
    COUNTY_FIX = {**_wrong["county"], **COUNTY_FIX}
    POSITION_FIX = {**{k: tuple(v) if v else (None, None) for k, v in _wrong["position"].items()}, **POSITION_FIX}


def sourced_years():
    """record id -> year built from a better source than the inventory (data/meta/years.json, written by build_covered.py)"""
    return json.load(open("data/meta/years.json")) if os.path.exists("data/meta/years.json") else {}


def load_records(zip_path, as_filed=False):
    """every record of the release as parse_bridge dicts, coordinates from public/spatial-index.json
    (positions that failed the cleaning are None), plus inspect = (year, month) of item 90.
    A year known better from another source replaces the filed one, which moves to yearFiled."""
    pos = {e[0]: (e[2], e[3]) for e in json.load(open("public/spatial-index.json"))}
    better = {} if as_filed else sourced_years()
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
            b["lat"], b["lon"] = POSITION_FIX.get(b["id"]) or pos.get(b["id"], (None, None))
            if b["id"] in COUNTY_FIX:
                b["countyFips"] = COUNTY_FIX[b["id"]]
            if b["id"] in better:
                b["yearFiled"], b["yearBuilt"] = b["yearBuilt"], better[b["id"]]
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
    curated = {i for i, n in names.items() if n}
    for i, v in json.load(open("data/meta/bridge-names.json")).items():
        names.setdefault(i, v["n"])
    return {i: n for i, n in names.items() if n}, curated


def load_sections():
    """crossings filed as consecutive records: [(name, [line of ids, ...])]"""
    return [(c["name"], c["lines"]) for c in json.load(open("data/curated/sections.json"))["crossings"]]


_lines = None


def whole_length(group):
    """length of a crossing in feet: the longest record, or the sum of its sections"""
    global _lines
    if _lines is None:
        _lines = {i: lines for _, lines in load_sections() for line in lines for i in line}
    longest = max(b["lengthFt"] or 0 for b in group)
    by = {b["id"]: b["lengthFt"] or 0 for b in group}
    for b in group:
        if b["id"] in _lines:
            longest = max([longest] + [sum(by.get(i, 0) for i in line) for line in _lines[b["id"]]])
    return round(longest, 1)


BEAMS = {"01", "02", "03", "04", "05", "06", "07", "08", "21", "22"}
BIG_WATER = re.compile(r"\b(RIV|RIVER|RVR|RV|R|CANAL|BAY|RESERVOIR|LAKE|CHANNEL|ICWW|SOUND|STRAITS?|HARBOR|INLET|WATERWAY|PASS(AGE)?|HUDSON|MISS|MISSISSIPPI)\b")
BEAM_SPAN_MAX = 760  # ft; the longest US girder spans are about 750 (Houston Ship Channel, San Mateo)


def plausible_span(b):
    """A main span the bridge's own design can have. States now and then file the total length, or a
    tunnel's, as the main span: a 1,409-ft "slab", a floating bridge as one span."""
    span, length, d = b["maxSpanFt"] or 0, b["lengthFt"] or 0, b["designType"]
    if not span or d in ("18", "19"):
        return False
    r = span / length if length else 1
    if d == "00" and r >= 0.98:  # floating bridges
        return False
    if span < 300:
        return True
    if d in BEAMS:
        return d != "01" and span <= BEAM_SPAN_MAX and r <= 0.6 and bool(BIG_WATER.search((b["featuresIntersected"] or "").upper().replace(".", " ")))
    if d in ("09", "10") and span > 700:  # Montana's Koocanusa Bridge: 2,382 of 2,437 ft
        return r < 0.9
    return True


# The coding guide asks for a best estimate when nobody knows the year, and estimates pile up on
# round ones: 12 bridges say 1800 (1 says 1801), 104 say 1850 (3 say 1851), 2,977 say 1900 (65 say 1899).
ROUND_YEARS = {1800, 1850, 1900}


def stand_in_year(b_id, year, on_register, names):
    """a round year that nothing else backs up: no name, not on the National Register"""
    return year in ROUND_YEARS and not on_register and b_id not in names


def miles(a, b, c, d):
    r = math.radians
    h = math.sin(r(c - a) / 2) ** 2 + math.cos(r(a)) * math.cos(r(c)) * math.sin(r(d - b) / 2) ** 2
    return 3958.8 * 2 * math.asin(min(1, math.sqrt(h)))


ABBR = {"RIV": "RIVER", "RVR": "RIVER", "RV": "RIVER", "RIVR": "RIVER", "R": "RIVER", "CRK": "CREEK", "CK": "CREEK", "CR": "CREEK", "MISS": "MISSISSIPPI", "SUSQ": "SUSQUEHANNA",
        "ST": "SAINT", "N": "NORTH", "S": "SOUTH", "E": "EAST", "W": "WEST", "LK": "LAKE", "MT": "MOUNT", "FT": "FORT", "DEL": "DELAWARE", "OHO": "OHIO"}
WEAK = set("RIVER CREEK THE OF OVER AND AT ROAD STREET AVENUE RAILROAD RR US I SR A BR BRANCH NORTH SOUTH EAST WEST FORK RUN HWY HIGHWAY LAKE BAY".split())


def words(t):
    t = re.sub(r"\bB\.(?=[A-Z])", "BAYOU ", (t or "").upper())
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

    def join(i, j):
        parent[find(j)] = find(i)

    # sections of one bridge, and records with one name close enough to be the same bridge
    at = {b["id"]: n for n, b in enumerate(recs)}
    for _, lines in load_sections():
        here = [at[i] for line in lines for i in line if i in at]
        for n in here[1:]:
            join(here[0], n)
    called = collections.defaultdict(list)
    for n, b in enumerate(recs):
        if names.get(b["id"]):
            called[names[b["id"]]].append(n)

    def one_name(a, b):
        la, lb = a["lengthFt"] or 0, b["lengthFt"] or 0
        d = miles(a["lat"], a["lon"], b["lat"], b["lon"]) * 5280
        share = bool((set(words(a["featuresIntersected"])) - WEAK) & (set(words(b["featuresIntersected"])) - WEAK))
        return d < 1000 + 1.2 * max(la, lb) and (share or d < 400 + 0.35 * max(la, lb) or min(la, lb) / max(la, lb) > 0.8)

    for ns in called.values():
        for x, i in enumerate(ns):
            for j in ns[x + 1:]:
                a, b = recs[i], recs[j]
                if a["lat"] is not None and b["lat"] is not None and a["lengthFt"] and b["lengthFt"] and one_name(a, b):
                    join(i, j)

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
                na, nb = names.get(a["id"]), names.get(b["id"])
                if na and nb:  # same name was settled above
                    continue
                d = miles(a["lat"], a["lon"], b["lat"], b["lon"]) * 5280
                wa, wb = set(words(a["featuresIntersected"])) - WEAK, set(words(b["featuresIntersected"])) - WEAK
                share = bool(wa & wb) or (not wa and not wb)
                ratio = min(la, lb) / max(la, lb)
                years = abs((a["yearBuilt"] or 0) - (b["yearBuilt"] or 0))
                if a["state"] != b["state"]:
                    same = share and ratio > 0.93 and d < 1500 + 1.1 * max(la, lb) and years <= 2
                else:
                    ra = road(a["facilityCarried"])
                    same = share and bool(ra) and ra == road(b["facilityCarried"]) and (
                        (d < 400 + 0.35 * max(la, lb) and ratio > 0.7)
                        # long twins filed with positions at opposite ends
                        or (max(la, lb) >= 2000 and ratio > 0.98 and years <= 1 and d < 1500 + 1.2 * max(la, lb)))
                if same:
                    join(i, j)
    groups = collections.defaultdict(list)
    for n in range(len(recs)):
        groups[find(n)].append(recs[n])
    return [sorted(g, key=lambda b: -(b["lengthFt"] or 0)) for g in groups.values()]


def covered_itself(rid, material, historical, year, item_years, fix):
    """is this record the covered bridge, and not the road bridge that took its traffic beside it?
    Some covered bridges are filed in steel (beams were slid under the truss), so material alone does not tell."""
    if rid in fix["notfiled"]:
        return False
    if material == "7" or rid in fix["filed"] or historical == "1":
        return True
    if year and any(abs(y - year) <= 3 for y in item_years):
        return True
    return bool(year) and year < 1945 and material in ("0", "3", "4", "8", "9")


def main_span(g):
    """the record whose design and main span people know the bridge by"""
    ok = [b for b in g if plausible_span(b)]
    return max(ok or g, key=lambda b: b["maxSpanFt"] or 0)


def rower(names, pages, city_of):
    """what the list files hold of a crossing (lib/state-lists.ts reads it)"""
    def row(g):
        """[ids, name, road, crossing, county, place FIPS, years, length ft, longest span ft, vehicles a day, lowest rating, lat, lon, design, records end to end]"""
        first = next((b for b in g if b["id"] in pages), g[0])
        years = sorted({b["yearBuilt"] for b in g if b["yearBuilt"]})
        adts = [b["adt"] for b in g if b["adt"] and P.plausible_adt(b)]
        rates = [b["lowestRating"] for b in g if b["lowestRating"] is not None]
        pos = next(((b["lat"], b["lon"]) for b in [first, *g] if b["lat"] is not None), (None, None))
        span = main_span(g)
        parts = [len(line) for _, lines in load_sections() for line in lines if first["id"] in line]
        return [[first["id"], *[b["id"] for b in g if b is not first]], next((names[b["id"]] for b in g if b["id"] in names), None), first["facilityCarried"], first["featuresIntersected"],
                first["countyFips"], city_of.get(first["id"]), years, whole_length(g), span["maxSpanFt"] or None, max(adts) if adts else None,
                min(rates) if rates else None, *[round(p, 4) if p is not None else None for p in pos], span["designTypeName"], parts[0] if parts else 0]
    return row
