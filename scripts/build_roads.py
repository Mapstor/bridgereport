#!/usr/bin/env python3
"""Roads people drive for their bridges, in the order they come: data/roads/<key>.json, read by
lib/roads.ts for /florida-keys-bridges, /oregon-coast-bridges and /big-sur-bridges.
  rows: a row of the state lists (nbi_common.rower) + [0..1 along the road, mile marker, name of our own,
        condition, has a page, x, y, closed, National Register 1 listed 2 eligible, group]
  map:  land, the road's line and its length, 1132 units wide
Run after build_state_lists.py:
  python3 scripts/build_roads.py <nbi zip> <dir with us-atlas states-10m.json> <Census places .shp>"""
import collections
import json
import math
import os
import re
import sys

import shapefile
from shapely.geometry import LineString, Point, Polygon, box, shape
from shapely.ops import substring, unary_union

sys.path.insert(0, "scripts")
import nbi_common as C  # noqa: E402

ZIP, ATLAS, PLACES = sys.argv[1:4]
W = 1132
recs = [r for r in C.load_records(ZIP) if r["lat"] is not None]
names, _ = C.load_names()
pages = set(json.load(open("data/meta/page-ids.json")))
row = C.rower(names, pages, json.load(open("data/meta/city-of.json")))


# ---- which records, their mile and their order -------------------------------------------------
def keys(r):
    """US 1 in Monroe County over water. Out: the two deer crossings and the overpass at the naval base,
    which cross no water, the ramps at Jewfish Creek, and a culvert-sized slab on the mainland"""
    if r["state"] != "FL" or r["countyFips"] != "087" or not re.match(r"US ?-?1\b|SR-5", r["facilityCarried"]):
        return None
    if re.search(r"DEER|NAVAL BASE|MANATEE", r["featuresIntersected"]) or "RAMP" in r["location"] or "FRNTG" in r["facilityCarried"]:
        return None
    m = re.search(r"M\.?M\.? ?([\d.]+)(?:-([\d.]+))?", r["location"])
    return (float(m[1]) + float(m[2])) / 2 if m[2] else float(m[1])


def coast(r):
    """Oregon writes the highway (009) and the milepost in hundredths into the structure number"""
    m = re.match(r"OR-\w{5,6} ?009 ?0?(\d{4,5})$", r["id"])
    return int(m[1]) / 100 if m and "101" in r["facilityCarried"] and r["countyFips"] in COUNTY and r["lon"] < -123.6 else None


def sur(r):
    """California writes the postmile into the location; it counts from the county line north"""
    m = re.match(r"05-MON-001-R?([\d.]+)", r["location"])
    return float(m[1]) if m and r["state"] == "CA" and float(m[1]) < 73 else None


ROADS = {
    "florida-keys": {"mile": keys, "down": True, "start": (25.3095, -80.4470), "end": (24.5552, -81.8035), "via": [(25.2364, -80.4335), (25.0814, -80.4537), (25.0117, -80.5147)], "land": "keys"},
    "oregon-coast": {"mile": coast, "down": False, "start": None, "end": (41.9981, -124.2112), "via": [], "land": ("Oregon", "Washington", "California")},
    "big-sur": {"mile": sur, "down": True, "start": (36.5552, -121.9233), "end": (35.7975, -121.3475), "via": [], "land": ("California",)},
}
COUNTY = {"007": "north", "057": "north", "041": "central", "039": "central", "019": "south", "011": "south", "015": "south"}


def group(key, mile, r):
    if key == "florida-keys":
        return "upper" if mile > 74 else "middle" if mile > 40 else "lower"
    if key == "oregon-coast":
        return COUNTY[r["countyFips"]]
    return "north" if mile > 54 else "valley" if mile > 28 else "south"


# ---- drawing -----------------------------------------------------------------------------------
def albers(lat1, lat2, lon0, lat0):
    r = math.radians
    n = (math.sin(r(lat1)) + math.sin(r(lat2))) / 2
    c = math.cos(r(lat1)) ** 2 + 2 * n * math.sin(r(lat1))
    rho = lambda la: math.sqrt(c - 2 * n * math.sin(r(la))) / n  # noqa: E731
    r0 = rho(lat0)
    return lambda lo, la: (rho(la) * math.sin(n * r(lo - lon0)), rho(la) * math.cos(n * r(lo - lon0)) - r0)


def states():
    j = json.load(open(f"{ATLAS}/states-10m.json"))
    (sx, sy), (tx, ty) = j["transform"]["scale"], j["transform"]["translate"]
    arcs = []
    for a in j["arcs"]:
        x = y = 0
        pts = []
        for dx, dy in a:
            x, y = x + dx, y + dy
            pts.append((x * sx + tx, y * sy + ty))
        arcs.append(pts)

    def ring(ids):
        o = []
        for i in ids:
            a = arcs[i] if i >= 0 else arcs[~i][::-1]
            o += a if not o else a[1:]
        return o

    return {g["properties"]["name"]: [ring(p[0]) for p in ([g["arcs"]] if g["type"] == "Polygon" else g["arcs"])] for g in j["objects"]["states"]["geometries"]}


STATES = states()
path = lambda pts, close=False: "M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in pts) + ("Z" if close else "")  # noqa: E731


def shapes(g, tol=0.5, least=2.5):
    out = []
    for q in getattr(g, "geoms", [g]):
        if q.geom_type == "Polygon" and q.area > least:
            s = q.simplify(tol)
            if s.geom_type == "Polygon" and len(s.exterior.coords) > 3:
                out.append(path(list(s.exterior.coords)[:-1], True))
    return "".join(out)


def build(key, cfg):
    hit = [(cfg["mile"](r), r) for r in recs]
    hit = [(m, r) for m, r in hit if m is not None]
    mile = {r["id"]: m for m, r in hit}
    sign = -1 if cfg["down"] else 1
    # in the Keys one mile marker and one crossing are one bridge, however its two halves are written
    at_mile = collections.defaultdict(list)
    for g in C.crossings([r for _, r in hit], names):
        # Oregon gives the parts of one bridge one number and a letter: 07949A to 07949F
        at_mile[(round(mile[g[0]["id"]], 1), g[0]["featuresIntersected"].strip().upper()) if key == "florida-keys" else g[0]["id"][:8] if key == "oregon-coast" else g[0]["id"]] += g
    groups = list(at_mile.values())
    groups.sort(key=lambda g: sign * sum(mile[x["id"]] for x in g) / len(g))
    # the road's line runs through its bridges
    pts = [(sum(x["lon"] for x in g) / len(g), sum(x["lat"] for x in g) / len(g), sign * mile[g[0]["id"]]) for g in groups]
    if key == "florida-keys":
        pts += [(-80.4537, 25.0814, -98.4), (-80.5147, 25.0117, -91.9), (-80.4335, 25.2364, -113)]
        pts.sort(key=lambda p: p[2])
    line = [(x, y) for x, y, _ in pts]
    if cfg["start"]:
        line.insert(0, cfg["start"][::-1])
    line.append(cfg["end"][::-1])
    xs, ys = [p[0] for p in line], [p[1] for p in line]
    la0, la1 = min(ys), max(ys)
    prj = albers(la0 + (la1 - la0) / 6, la1 - (la1 - la0) / 6 + 0.01, (min(xs) + max(xs)) / 2, (la0 + la1) / 2)
    raw = [prj(x, y) for x, y in line]
    x0, x1, y0, y1 = min(p[0] for p in raw), max(p[0] for p in raw), min(p[1] for p in raw), max(p[1] for p in raw)
    H = 640 if key == "florida-keys" else 620
    k = min((W - 110) / (x1 - x0), (H - 90) / (y1 - y0))
    dx, dy = W / 2 - k * (x0 + x1) / 2, H / 2 - k * (y0 + y1) / 2
    to = lambda lo, la: tuple(v * k + d for v, d in zip(prj(lo, la), (dx, dy)))  # noqa: E731
    frame = box(-30, -30, W + 30, H + 30)
    course = LineString([to(x, y) for x, y in line])
    per_mile = k / 3958.8  # units per mile on the ground
    labels = []
    if cfg["land"] == "keys":
        # the bigger islands from the Census place outlines, the small ones between as the road's own
        # strip of land; the bridges are left open
        isles = []
        rd = shapefile.Reader(PLACES)
        f = [x[0] for x in rd.fields[1:]]
        for s in rd.iterShapeRecords():
            r = dict(zip(f, s.record))
            a, b, c, d = s.shape.bbox
            if r["STATEFP"] == "12" and a > -81.95 and c < -80.2 and b > 24.4 and d < 25.36:
                g = shape(s.shape.__geo_interface__)
                isles += [Polygon([to(*p[:2]) for p in q.exterior.coords]).buffer(0) for q in getattr(g, "geoms", [g])]
        spans = []
        for g in groups:
            at = course.project(Point(to(g[0]["lon"], g[0]["lat"])))
            half = max(x["lengthFt"] for x in g) / 5280 * per_mile / 2
            spans.append((at - half, at + half))
        edge, strip = course.project(Point(to(groups[0][0]["lon"], groups[0][0]["lat"]))), []
        for a, b in sorted(spans):
            if a - edge > 1.2:
                strip.append(substring(course, edge, a).buffer(4.2))
            edge = max(edge, b)
        strip.append(substring(course, edge, course.length).buffer(4.2))
        open_ = unary_union([substring(course, a, b).buffer(3.4, cap_style=2) for a, b in spans if b - a > 4])
        main = [Polygon([to(x, y) for x, y in r]).buffer(0) for r in STATES["Florida"] if max(p[1] for p in r) > 26]
        land = shapes(unary_union([g for g in main if not g.is_empty]).intersection(frame)) + shapes(unary_union(isles + strip).difference(open_).intersection(frame), 0.3, 1.2)
        labels = [["Everglades", *map(round, to(-80.78, 25.33))], ["Florida Bay", *map(round, to(-80.86, 25.02))], ["Gulf of Mexico", *map(round, to(-81.45, 24.93))], ["Atlantic Ocean", *map(round, to(-80.5, 24.66))]]
    else:
        land = ""
        for name in cfg["land"]:
            polys = [Polygon([to(x, y) for x, y in r]).buffer(0) for r in STATES[name]]
            land += shapes(unary_union(polys).intersection(frame))
        ocean = to(sum(xs) / len(xs) - (3.3 if key == "oregon-coast" else 0.62), sum(ys) / len(ys))
        labels = [["Pacific Ocean", round(ocean[0]), round(ocean[1])]]
        if key == "oregon-coast":
            labels += [["Oregon", *map(round, to(-121.2, 44.1))], ["Washington", *map(round, to(-121.6, 46.6))]]
        else:
            labels += [["California", *map(round, to(-120.75, 36.25))]]
    rows = []
    for g in groups:
        r = row(sorted(g, key=lambda x: (x["id"] not in pages, -(x["lengthFt"] or 0))))
        m = max(mile[x["id"]] for x in g) if cfg["down"] else min(mile[x["id"]] for x in g)
        at = course.project(Point(to(g[0]["lon"], g[0]["lat"])), normalized=True)
        x, y = course.interpolate(at, normalized=True).coords[0]
        cond = "poor" if any(b["conditionCategory"] == "poor" for b in g) else "good" if all(b["conditionCategory"] == "good" for b in g) else "fair" if any(b["conditionCategory"] for b in g) else None
        reg = 1 if any(b["historical"] == "1" for b in g) else 2 if any(b["historical"] == "2" for b in g) else 0
        rows.append(r + [round(at, 4), m, cond, int(r[0][0] in pages), round(x, 1), round(y, 1), int(all(b["status"] == "K" for b in g)), reg, group(key, m, g[0])])
    line_ = course.simplify(0.3)
    out = {"records": len(hit), "rows": rows, "map": {"w": W, "h": H, "land": land, "labels": labels, "course": path(line_.coords), "len": round(line_.length, 1), "mile": round(per_mile, 3)}}
    os.makedirs("data/roads", exist_ok=True)
    json.dump(out, open(f"data/roads/{key}.json", "w"), separators=(",", ":"), ensure_ascii=False)
    print(f"## {key}: {len(rows)} crossings, {len(hit)} records, {os.path.getsize(f'data/roads/{key}.json') // 1024} KB")
    return rows


only = sys.argv[4:]
for key, cfg in ROADS.items():
    if only and key not in only:
        continue
    rs = build(key, cfg)
    if only:
        for i, r in enumerate(rs):
            print(f"{i + 1:3} {r[16]:7.2f} {r[1] or '-'} | {r[2]} | {r[3]} | {round(r[7])} ft {r[6]} {r[13]} | {r[17]} reg{r[22]} {r[23]} x{len(r[0])}")
