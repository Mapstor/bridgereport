#!/usr/bin/env python3
"""A drive past every covered bridge of a county: data/covered-drives.json, for the counties with five
or more (app/covered-bridges/[state]/[county]).

Run after build_covered.py and build_near.py:
  python3 scripts/build_covered_drives.py <us-atlas counties-10m.json> <ne_10m_roads_north_america.shp> <folder with the ne_10m_rivers_* shapes>
Needs: pip install shapely pyshp

Per county: the bridges in the order that makes the shortest line past all of them (nearest neighbour
from every start, then 2-opt and moving single stops), the miles between stops as the crow flies, and
what the map needs: the county line, numbered roads, rivers, the larger towns. Outlines are the Census
Bureau's (us-atlas), roads and rivers Natural Earth's, both public domain."""
import collections
import glob
import json
import math
import re
import sys
import unicodedata

import shapefile
from shapely.geometry import LineString, MultiLineString, Point, Polygon, box, shape
from shapely.ops import linemerge, unary_union

sys.path.insert(0, "scripts")
from nbi_common import miles  # noqa: E402

COUNTIES, ROADS, RIVERS = sys.argv[1], sys.argv[2], sys.argv[3].rstrip("/")
MIN = 5
WIDE = (1180, 700)  # as components/look/DriveMap.tsx draws it; the phone's map takes the county's own shape

rows = json.load(open("data/covered.json"))
places = [[re.sub(r"^.*\((.+)\)$", r"\1", p[0]), *p[1:]] for p in json.load(open("data/near/places.json"))]  # "Matamoras (New Matamoras)"
names = json.load(open("data/meta/fips_counties.json"))
topo = json.load(open(COUNTIES))
sx, sy = topo["transform"]["scale"]
tx, ty = topo["transform"]["translate"]
arcs = []
for a in topo["arcs"]:
    x = y = 0
    pts = []
    for dx, dy in a:
        x += dx
        y += dy
        pts.append((x * sx + tx, y * sy + ty))
    arcs.append(pts)


def ring(ids):
    out = []
    for i in ids:
        p = arcs[i] if i >= 0 else arcs[~i][::-1]
        out += p if not out else p[1:]
    return out


FIPS = {"AL": "01", "AK": "02", "AZ": "04", "AR": "05", "CA": "06", "CO": "08", "CT": "09", "DE": "10", "FL": "12", "GA": "13", "ID": "16", "IL": "17", "IN": "18", "IA": "19", "KS": "20", "KY": "21", "LA": "22", "ME": "23", "MD": "24", "MA": "25", "MI": "26", "MN": "27", "MS": "28", "MO": "29", "MT": "30", "NE": "31", "NV": "32", "NH": "33", "NJ": "34", "NM": "35", "NY": "36", "NC": "37", "ND": "38", "OH": "39", "OK": "40", "OR": "41", "PA": "42", "RI": "44", "SC": "45", "SD": "46", "TN": "47", "TX": "48", "UT": "49", "VT": "50", "VA": "51", "WA": "53", "WV": "54", "WI": "55", "WY": "56"}
geom = {}
for g in topo["objects"]["counties"]["geometries"]:
    polys = [g["arcs"]] if g["type"] == "Polygon" else g.get("arcs", [])
    if polys:
        geom[g["id"]] = unary_union([Polygon(ring(p[0]), [ring(h) for h in p[1:] if len(ring(h)) > 3]).buffer(0) for p in polys if len(ring(p[0])) > 3])


def drive(pts):
    """indices in visiting order, the shortest open line found"""
    n = len(pts)
    d = [[miles(*pts[i], *pts[j]) for j in range(n)] for i in range(n)]
    length = lambda o: sum(d[a][b] for a, b in zip(o, o[1:]))  # noqa: E731
    best = None
    for s in range(n):
        o, left = [s], set(range(n)) - {s}
        while left:
            k = min(left, key=lambda j: d[o[-1]][j])
            o.append(k)
            left.remove(k)
        better = True
        while better:
            better = False
            for i in range(n - 1):  # turn a stretch round
                for j in range(i + 1, n):
                    t = o[:i] + o[i : j + 1][::-1] + o[j + 1 :]
                    if length(t) < length(o) - 1e-9:
                        o, better = t, True
            for i in range(n):  # move one stop elsewhere
                for j in range(n):
                    t = o[:i] + o[i + 1 :]
                    t = t[:j] + [o[i]] + t[j:]
                    if length(t) < length(o) - 1e-9:
                        o, better = t, True
        if best is None or length(o) < length(best) - 1e-9:
            best = o
    return best, [round(d[a][b], 1) for a, b in zip(best, best[1:])]


DIR = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"]


def nearest(lat, lon):
    """[town, miles, direction from it], or None when there is none within 12 miles"""
    t = min((p for p in places if abs(p[2] - lat) < 0.2 and abs(p[3] - lon) < 0.27 and p[4]), key=lambda p: miles(lat, lon, p[2], p[3]), default=None)
    if not t or (m := miles(lat, lon, t[2], t[3])) > 12:
        return None
    a = math.degrees(math.atan2((lon - t[3]) * math.cos(math.radians(lat)), lat - t[2])) % 360
    return [t[0], t[1], round(m, 1), DIR[round(a / 45) % 8]]


r3 = lambda pts: [[round(x, 3), round(y, 3)] for x, y in pts]  # noqa: E731


def lines(g):
    if g.is_empty:
        return []
    if g.geom_type == "LineString":
        return [g]
    return [x for x in getattr(g, "geoms", []) if x.geom_type == "LineString"]


road = shapefile.Reader(ROADS, encoding="latin-1")
water = [shapefile.Reader(p, encoding="utf-8") for p in glob.glob(f"{RIVERS}/ne_10m_rivers_*/*.shp")]
slugify = lambda t: re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFKD", t).encode("ascii", "ignore").decode().lower()).strip("-")  # noqa: E731

by = collections.defaultdict(list)
back = {v: k for k, v in FIPS.items()}
for r in rows:
    if r[4] and r[5] is not None:
        by[(r[3][0], r[4])].append(r)
        for st in r[3][1:]:  # a bridge between two states belongs to the county on the other bank as well
            d, i = min((g.distance(Point(r[6], r[5])), i) for i, g in geom.items() if back.get(i[:2]) == st)
            if d < 0.02:
                by[(st, i[2:])].append(r)
                print("on both banks:", r[2], r[3], names.get(f"{st}-{i[2:]}"))
out = []
for (st, co), l in sorted(by.items(), key=lambda kv: (-len(kv[1]), kv[0])):
    if len(l) < MIN:
        continue
    name = names.get(f"{st}-{co}") or names.get(st, {}).get(co)
    poly = geom[FIPS[st] + co]
    far = [r[2] for r in l if poly.distance(Point(r[6], r[5])) > 0.03]  # about two miles outside its own county
    if far:
        print("not in the county, left out:", name, st, far)
        l = [r for r in l if r[2] not in far]
        if len(l) < MIN:
            continue
    pts = [(r[5], r[6]) for r in l]
    order, legs = drive(pts)
    # start at the end nearest to the largest town within the county
    towns = sorted((p for p in places if p[1] == st and p[4] and poly.buffer(0.01).contains(Point(p[3], p[2]))), key=lambda p: -p[4])
    if towns:
        ends = [miles(*pts[order[k]], towns[0][2], towns[0][3]) for k in (0, -1)]
        if ends[1] < ends[0]:
            order, legs = order[::-1], legs[::-1]
    # the wide map and the phone's show the county with a margin, filled out to their own shape
    x0, y0, x1, y1 = unary_union([poly, *[Point(b, a) for a, b in pts]]).bounds
    k = math.cos(math.radians((y0 + y1) / 2))
    frames = []
    for W, H in (WIDE, (400, min(500, max(270, 400 * (y1 - y0) / ((x1 - x0) * k))))):
        w, h, cx, cy = (x1 - x0) * k * 1.1, (y1 - y0) * 1.1, (x0 + x1) / 2, (y0 + y1) / 2
        w, h = max(w, h * W / H), max(h, w * H / W)
        frames.append([round(v, 3) for v in (cx - w / 2 / k, cy - h / 2, cx + w / 2 / k, cy + h / 2)])
    frame = unary_union([box(*f) for f in frames]).envelope
    px = (frames[0][2] - frames[0][0]) / 1000  # about a pixel on the wide map
    roads = collections.defaultdict(list)
    for sr in road.iterShapeRecords(bbox=frame.bounds):
        if not sr.shape.points:
            continue
        d = sr.record.as_dict()
        if d["type"] in ("Ferry Route", "Track") or d["class"] in ("Ferry",):
            continue
        num = (d["number"] or "").strip()
        pre = (d["prefix"] or "").strip()
        label = f"I-{num}" if pre == "I" and num else f"US {num}" if pre == "US" and num else num if num else ""
        rank = 1 if d["class"] == "Interstate" or d["type"] in ("Freeway", "Tollway") else 2 if d["class"] == "Federal" or d["type"] == "Primary" else 3
        for g in lines(shape(sr.shape.__geo_interface__).intersection(frame)):
            roads[(label, rank)].append(g)
    rd = []
    for (label, rank), gs in roads.items():
        m = linemerge(MultiLineString(gs)) if len(gs) > 1 else gs[0]
        for g in lines(m):
            g = g.simplify(px)
            if g.length > px * 12:
                rd.append([label, rank, r3(g.coords)])
    rv = {}
    for w in water:
        for sr in w.iterShapeRecords(bbox=frame.bounds):
            if not sr.shape.points:
                continue
            nm = sr.record.as_dict().get("name") or ""
            if nm and not re.search(r"\b(River|Creek|Canal|Fork|Branch|Brook|Kill|Bayou|Run|Rio|Lake|Reservoir|Slough|Stream)\b", nm):
                nm += " River"
            g = shape(sr.shape.__geo_interface__).intersection(frame)
            for q in lines(g):
                if q.length > 0.02:
                    rv.setdefault(nm, []).append(q)
    rivers = []
    for nm, gs in rv.items():
        keep = []
        for g in sorted(gs, key=lambda g: -g.length):  # the two sets overlap: keep a line once
            if not any(g.within(k.buffer(0.02)) for k in keep):
                keep.append(g)
        rivers += [[nm, r3(g.simplify(px).coords)] for g in keep]
    outline = [r3(p.exterior.simplify(min(px, 0.0014)).coords) for p in (poly.geoms if hasattr(poly, "geoms") else [poly]) if p.area > poly.area * 0.02]
    out.append({"st": st, "fips": co, "name": name, "slug": slugify(name), "stops": [l[i][0] for i in order], "legs": legs, "frames": frames, "near": [nearest(*pts[i]) for i in order], "outline": outline, "roads": sorted(rd, key=lambda x: -x[1]), "rivers": rivers,
                "towns": [[p[0], p[2], p[3], p[4]] for p in towns[:9]]})
    print(f"{name}, {st}: {len(l)} bridges, {sum(legs):.0f} mi, first {l[order[0]][2]}; {len(rd)} roads, {len(rivers)} rivers, towns {[t[0] for t in towns[:4]]}")
json.dump(out, open("data/covered-drives.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(len(out), "counties", round(len(json.dumps(out)) / 1024), "KB")
