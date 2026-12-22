#!/usr/bin/env python3
"""Road crossings of the big rivers, in order from source to mouth: data/rivers/<slug>.json (what
lib/rivers.ts reads, with the drawing of the river's map) and data/meta/river-of.json (which
crossing each bridge page belongs to).
A record is on a river when item 6A names the main stem and the bridge stands within 6 miles of the
Natural Earth centre line, or when Wikidata says the named bridge crosses it. Side streams, overflow
bridges, ramps and flood plain spans are left out; twin spans and the records filed by the states on
the two banks are one crossing.
Run after build_state_lists.py:  python3 scripts/build_rivers.py <nbi zip> <geo src> <dir with the
Natural Earth river lines and us-atlas states-10m.json>"""
import collections
import csv
import json
import math
import os
import re
import sys

import networkx as nx
import shapefile
from shapely.geometry import LineString, Point, Polygon, box, shape
from shapely.ops import polylabel, unary_union

sys.path.insert(0, "scripts")
import nbi_common as C  # noqa: E402

ZIP, GEO, NE = sys.argv[1:4]
K = 0.78  # lon squeeze for planar work at these latitudes
MI = 69.0

# slug: name, Natural Earth line, how item 6A writes it, states, source, mouth, count as river when only the name stands there
RIVERS = {
    "mississippi": ("Mississippi River", "Mississippi", r"MISS(?:ISSIPPI|\.)?", None, (47.24, -95.2), (29.15, -89.25), True),
    "missouri": ("Missouri River", "Missouri", r"(?:MISSOURI|MO\.?)", None, (45.93, -111.5), (38.81, -90.12), True),
    "ohio": ("Ohio River", "Ohio", r"OHIO", None, (40.44, -80.02), (36.98, -89.13), False),
    "colorado": ("Colorado River", "Colorado", r"(?:COLORADO|COLO\.?)", ["CO", "UT", "AZ", "NV", "CA"], (40.47, -105.83), (32.5, -114.8), False),
    "columbia": ("Columbia River", "Columbia", r"COLUMBIA", ["WA", "OR"], (49.0, -117.63), (46.25, -124.05), True),
    "delaware": ("Delaware River", "Delaware", r"(?:DELAWARE|DEL\.?)", ["NY", "PA", "NJ", "DE"], (41.94, -75.28), (39.35, -75.5), True),
    "hudson": ("Hudson River", "Hudson", r"HUDSON", ["NY", "NJ"], (44.1, -74.05), (40.7, -74.02), False),
    "potomac": ("Potomac River", "Potomac", r"POTOMAC", ["MD", "WV", "VA", "DC"], (39.53, -78.6), (38.0, -76.3), True),
    "susquehanna": ("Susquehanna River", "Susquehanna", r"(?:SUSQ[A-Z.]*)", ["NY", "PA", "MD"], (42.7, -74.92), (39.54, -76.08), True),
    "tennessee": ("Tennessee River", "Tennessee", r"(?:TENNESSEE|TENN\.?|TN\.?)", ["TN", "AL", "MS", "KY"], (35.96, -83.85), (37.07, -88.56), True),
    "connecticut": ("Connecticut River", "Connecticut", r"(?:CONNECTICUT|CONN\.?|CT\.?)", ["NH", "VT", "MA", "CT"], (45.25, -71.2), (41.27, -72.33), True),
    "willamette": ("Willamette River", "Willamette", r"WILLAMETTE", ["OR"], (44.02, -123.02), (45.65, -122.76), True),
}
CURATED = json.load(open("data/curated/rivers.json"))
# the tidal reach, where Natural Earth stops: points down the channel to the mouth
TAIL = {
    "hudson": [(41.25, -73.97), (41.18, -73.93), (41.071, -73.882), (40.95, -73.91), (40.852, -73.953), (40.76, -74.008), (40.70, -74.02)],
    "delaware": [(40.012, -75.043), (39.985, -75.067), (39.953, -75.134), (39.905, -75.13), (39.87, -75.21), (39.828, -75.373), (39.689, -75.519), (39.55, -75.55), (39.35, -75.45)],
    "potomac": [(38.79, -77.038), (38.70, -77.05), (38.65, -77.13), (38.57, -77.21), (38.49, -77.29), (38.38, -77.29), (38.335, -77.25), (38.40, -77.12), (38.44, -77.03), (38.363, -76.99), (38.27, -76.95), (38.22, -76.80), (38.16, -76.62), (38.08, -76.46), (38.02, -76.33)],
    "columbia": [(46.19, -123.40), (46.21, -123.863), (46.25, -124.05)],
    "connecticut": [(41.317, -72.349), (41.272, -72.334)],
    # a tidal strait, from Long Island Sound to the harbor
    "east": [(40.80, -73.77), (40.8005, -73.7934), (40.8014, -73.8293), (40.797, -73.862), (40.800, -73.900), (40.789, -73.914), (40.7796, -73.9267), (40.7638, -73.9466), (40.7569, -73.9545), (40.735, -73.967), (40.7137, -73.9722), (40.7075, -73.9908), (40.7058, -73.9964), (40.700, -74.012)],
}

recs = [r for r in C.load_records(ZIP) if r["lat"] is not None and r["designType"] != "19"]
names, _ = C.load_names()
pages = set(json.load(open("data/meta/page-ids.json")))
city_of = json.load(open("data/meta/city-of.json"))
row = C.rower(names, pages, city_of)
by_id = {r["id"]: r for r in recs}
q = lambda u: u.rsplit("/", 1)[1]  # noqa: E731

crosses = collections.defaultdict(set)
for r in csv.DictReader(open(f"{GEO}/wd_crosses.csv")):
    crosses[r["crossesLabel"]].add(q(r["item"]))
of_item = collections.defaultdict(list)
for i, v in json.load(open("data/meta/bridge-names.json")).items():
    if v.get("q"):
        of_item[v["q"]].append(i)


def lines_of(name):
    out = []
    for n, d in enumerate(("ne_10m_rivers_lake_centerlines", "ne_10m_rivers_north_america")):
        for s in shapefile.Reader(f"{NE}/{d}/{d}.shp", encoding="utf-8").iterShapeRecords():
            if s.shape.shapeType == 0 or not s.shape.points or (s.record.as_dict().get("name") or "").strip() != name:
                continue
            g = shape(s.shape.__geo_interface__)
            x0, y0, x1, y1 = g.bounds
            if x1 < -125 or x0 > -66 or y1 < 24 or y0 > 50:
                continue
            out.append((n, g))
    return [g for n, g in out if n == 0] or [g for _, g in out]


def course(name, src, mouth):
    """the river as one line from source to mouth"""
    segs = [s for g in lines_of(name) for s in ([g] if g.geom_type == "LineString" else g.geoms)]
    G = nx.Graph()
    key = lambda p: (round(p[0], 3), round(p[1], 3))  # noqa: E731
    for s in segs:
        c = list(s.coords)
        a, b = key(c[0]), key(c[-1])
        if a == b:
            continue
        ln = sum(math.hypot((c[i + 1][0] - c[i][0]) * K, c[i + 1][1] - c[i][1]) for i in range(len(c) - 1))
        if not G.has_edge(a, b) or G[a][b]["w"] > ln:
            G.add_edge(a, b, w=ln, c=c)
    comps = [list(c) for c in nx.connected_components(G)]
    while len(comps) > 1:  # lakes split the line
        best = min(((math.hypot((p[0] - o[0]) * K, p[1] - o[1]), p, o, j) for p in comps[0] for j in range(1, len(comps)) for o in comps[j]), key=lambda x: x[0])
        G.add_edge(best[1], best[2], w=best[0], c=[best[1], best[2]])
        comps[0] += comps.pop(best[3])
    near = lambda pt: min(G.nodes, key=lambda n: math.hypot((n[0] - pt[1]) * K, n[1] - pt[0]))  # noqa: E731
    path = nx.shortest_path(G, near(src), near(mouth), weight="w")
    pts = []
    for a, b in zip(path, path[1:]):
        c = G[a][b]["c"]
        c = c if key(c[0]) == a else c[::-1]
        pts += c if not pts else c[1:]
    # the line may start on a branch upstream or across a border: begin where the river does
    far = lambda p: math.hypot((p[0] - src[1]) * K, p[1] - src[0])  # noqa: E731
    return pts[min(range(len(pts)), key=lambda i: far(pts[i])):]


def with_tail(slug, pts):
    """cut the line where it comes nearest the hand-drawn tidal reach and go on along that"""
    tail = [(x, y) for y, x in TAIL.get(slug, ())]
    if not tail:
        return pts
    far = lambda p: math.hypot((p[0] - tail[0][0]) * K, p[1] - tail[0][1])  # noqa: E731
    n = min(range(len(pts)), key=lambda i: far(pts[i]))
    return pts[:n + 1] + tail


RIV = r"\s*(?:RIVER|RIV\.?|RVR\.?|RV\.?|R\.?)(?![A-Z0-9])"
SIDE = re.compile(r"\b(?:TRIB[A-Z.]*|TR|UNT|BRANCH|BR\.?|FORK|FK\.?|FRK|PRONG|LITTLE|LITT|LTL|LIT|OLD|UPPER|CREEK TO|DITCH TO|FLOOD[A-Z ]*|N OF|S OF|[NSEW] ?F|MIDDLE|M)\b")
AFTER = re.compile(r"^.*\b(?:TRIB[A-Z.]*|OVERFLOW|O.?FLOW|OFLOW|OV[A-Z]*FL[A-Z]*|OVFL[A-Z]*|OVR[A-Z]*|RELIEF|REL|SLOUGH|SLU|CHUTE|BACK ?WATER|CANAL|DIVERSION|DITCH|DRAIN|LEVEE|TRAIL|ROAD|RD|ST|DRIVE|DR|BLVD|PKWY|VALLEY|LINE|TOWPATH|FLOOD ?PLAIN|BOTTOMS?|SWAMP|LAGOON|LAKE|BRANCH|FORK|FERRY|DRY BED|OUTLET|LOCKS)\b")


def names_river(text, full, bare, slug):
    for seg in re.split(r"[&,/;+()]|\s{2,}|\bAND\b|\bUNDER\b| - ", text.upper().replace("_", " ")):
        seg = seg.strip()
        m = full.search(seg)
        if m:
            before = seg[:m.start()]
            north = slug == "susquehanna" and re.search(r"\bN(ORTH|O)?\.? ?B", before)
            if not (SIDE.search(before) and not north) and not AFTER.search(seg[m.end():]):
                return True
        elif bare and bare.match(seg):
            return True
    return False


def route(fac):
    """route number the way both banks would write it: 'WB I-680' and 'I680' -> 680"""
    t = re.sub(r"\([^)]*\)", " ", (fac or "").upper())
    m = re.search(r"\b(?:I|IR|IS|FAI|IH|INTERSTATE|US|USH|USR|USHWY|SR|SH|STH|MN|MO|WV|KY|OH|IA|IL|ILL|LA|N|S|NH|VT|PA|NY|CO|CR|CSAH|ND HIGHWAY|SD|TN|AL|KS|NE|OR|WA|MA|CT|HWY|HIGHWAY|ROUTE|RTE)[ .\-]*0*(\d{1,4})", t)
    if m:
        return m.group(1)
    m = re.search(r"\b0*(\d{1,3})\b", t)
    return m.group(1) if m else None


def mi(a, b):
    return C.miles(a["lat"], a["lon"], b["lat"], b["lon"])


def one_crossing(ga, gb):
    """second pass, with the river as context: every record here is over the same river, so records that
    stand side by side or touch are one crossing"""
    a, b = ga[0], gb[0]
    na = {names[x["id"]] for x in ga if x["id"] in names}
    nb = {names[x["id"]] for x in gb if x["id"] in names}
    if na and nb and not na & nb:
        return False
    if na & nb:
        return min(mi(x, y) for x in ga for y in gb) < 0.5 + max(ga[0]["lengthFt"] or 0, gb[0]["lengthFt"] or 0) / 5280
    la, lb = a["lengthFt"] or 0, b["lengthFt"] or 0
    d = min(mi(x, y) for x in ga for y in gb)
    reach = max(la, lb) / 5280
    ratio = min(la, lb) / max(la, lb) if max(la, lb) else 0
    ra, rb = {route(x["facilityCarried"]) for x in ga} - {None}, {route(x["facilityCarried"]) for x in gb} - {None}
    if ra & rb:
        return d < 0.12 + 0.6 * reach
    if a["state"] != b["state"]:
        return d < 0.25 + 0.8 * reach and ratio > 0.85 and abs((a["yearBuilt"] or 0) - (b["yearBuilt"] or 0)) <= 3
    fa, fb = C.road(a["facilityCarried"]), C.road(b["facilityCarried"])
    return bool(fa) and fa == fb and d < 0.12 + 0.5 * reach


def merge(groups, joins):
    groups = list(groups)
    for ids in joins:
        part = [g for g in groups if any(x["id"] in ids for x in g)]
        if len(part) > 1:
            groups = [g for g in groups if g not in part] + [sorted((x for g in part for x in g), key=lambda b: (b["id"] != ids[0], -(b["lengthFt"] or 0)))]
    again = True
    while again:
        again = False
        for i in range(len(groups)):
            for j in range(i + 1, len(groups)):
                if abs(groups[i][0]["lat"] - groups[j][0]["lat"]) < 0.05 and abs(groups[i][0]["lon"] - groups[j][0]["lon"]) < 0.06 and one_crossing(groups[i], groups[j]):
                    groups[i] = sorted(groups[i] + groups[j], key=lambda b: -(b["lengthFt"] or 0))
                    del groups[j]
                    again = True
                    break
            if again:
                break
    return groups


# ---- the map of one river: Albers on the region, 1132 x 560 units ----
W, H = 1132, 560


def states_topo():
    j = json.load(open(f"{NE}/states-10m.json"))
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

    res = {}
    for g in j["objects"]["states"]["geometries"]:
        polys = [g["arcs"]] if g["type"] == "Polygon" else g["arcs"]
        res[g["properties"]["name"]] = [ring(p[0]) for p in polys]
    return res


STATES = states_topo()


def albers(lat1, lat2, lon0, lat0):
    r = math.radians
    n = (math.sin(r(lat1)) + math.sin(r(lat2))) / 2
    c = math.cos(r(lat1)) ** 2 + 2 * n * math.sin(r(lat1))
    rho = lambda la: math.sqrt(c - 2 * n * math.sin(r(la))) / n  # noqa: E731
    r0 = rho(lat0)
    return lambda lo, la: (rho(la) * math.sin(n * r(lo - lon0)), rho(la) * math.cos(n * r(lo - lon0)) - r0)


def path(pts, close=False):
    return "M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in pts) + ("Z" if close else "")


def draw(pts):
    """land, state names and the river's course in one frame, and where a point of the course falls"""
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    la0, la1 = min(ys), max(ys)
    prj = albers(la0 + (la1 - la0) / 6, la1 - (la1 - la0) / 6 + 0.01, (min(xs) + max(xs)) / 2, (la0 + la1) / 2)
    raw = [prj(x, y) for x, y in pts]
    x0, x1, y0, y1 = min(p[0] for p in raw), max(p[0] for p in raw), min(p[1] for p in raw), max(p[1] for p in raw)
    k = min((W - 130) / (x1 - x0), (H - 70) / (y1 - y0))
    dx, dy = W / 2 - k * (x0 + x1) / 2, H / 2 - k * (y0 + y1) / 2
    to = lambda lo, la: tuple(v * k + d for v, d in zip(prj(lo, la), (dx, dy)))  # noqa: E731
    frame, inner = box(-30, -30, W + 30, H + 30), box(14, 22, W - 14, H - 14)
    course_ = LineString([to(x, y) for x, y in pts])
    wet = course_.buffer(17)
    land, labels = [], []
    for name, rings in STATES.items():
        parts = []
        for r in rings:
            if not (min(p[0] for p in r) < max(xs) + 25 and max(p[0] for p in r) > min(xs) - 25 and min(p[0] for p in r) < -60):
                continue
            g = Polygon([to(x, y) for x, y in r]).buffer(0).intersection(frame)
            for q_ in getattr(g, "geoms", [g]):
                if q_.geom_type == "Polygon" and q_.area > 3:
                    parts.append(q_)
        for q_ in parts:
            s = q_.simplify(0.45)
            if s.geom_type == "Polygon" and len(s.exterior.coords) > 3:
                land.append(path(list(s.exterior.coords)[:-1], True))
        if parts:
            free = unary_union(parts).intersection(inner).difference(wet)
            free = max(getattr(free, "geoms", [free]), key=lambda g: g.area) if not free.is_empty else None
            if free is not None and free.geom_type == "Polygon" and free.area > 5200:
                at_ = polylabel(free, 3)
                room = at_.distance(free.exterior)
                if room > 6 + 3.2 * len(name) * 0.62:
                    labels.append([name, round(at_.x), round(at_.y)])
    return {"w": W, "h": H, "land": "".join(land), "labels": labels, "course": path(course_.simplify(0.35).coords), "len": round(course_.length)}, course_


out, river_of = {}, {}
only = set(sys.argv[4:])
for slug, (disp, line, pat, states, src, mouth, alone) in RIVERS.items():
    if only and slug not in only:
        continue
    cur = CURATED.get(slug, {})
    pts = with_tail(slug, course(line, src, mouth)) if line else [(x, y) for y, x in TAIL[slug]]
    ln = LineString([(x * K, y) for x, y in pts])
    full = re.compile(r"(?<![A-Z])" + pat + RIV) if pat else re.compile(r"(?!)")
    bare = re.compile(r"^(?:OVER |THE |ACROSS )?" + pat + r"(?: [NSEW]\.?B?)?$") if alone else None
    known = {i for k in crosses[disp] for i in of_item.get(k, ())}
    add, drop = set(cur.get("add", ())), set(cur.get("drop", ()))
    hit = []
    for r in recs:
        if (states and r["state"] not in states and r["id"] not in add) or r["id"] in drop:
            continue
        sure = r["id"] in known or r["id"] in add
        if not sure and (re.search(r"\bRAMP\b", (r["facilityCarried"] or "").upper()) or not names_river(r["featuresIntersected"] or "", full, bare, slug)):
            continue
        d = ln.distance(Point(r["lon"] * K, r["lat"])) * MI
        if d > (6 if not sure else 15):
            continue
        hit.append(r)
    groups = [(ln.project(Point(g[0]["lon"] * K, g[0]["lat"])) / ln.length, g) for g in merge(C.crossings(hit, names), cur.get("join", ()))]
    groups.sort(key=lambda x: x[0])
    size = [(g[0]["lengthFt"] or 0) for _, g in groups]
    keep, left = [], []
    for i, (at, g) in enumerate(groups):
        around = sorted(size[max(0, i - 6):i] + size[i + 1:i + 7])
        med = around[len(around) // 2] if around else 0
        small = size[i] < 0.18 * med and size[i] < 900 and not any(x["id"] in known or x["id"] in add for x in g)
        (left if small else keep).append((at, g))
    art, course_ = draw(pts)
    rows = []
    for at, g in keep:
        r = row(g)
        sts = []
        for x in g:
            if x["state"] not in sts:
                sts.append(x["state"])
        spot = course_.interpolate(at, normalized=True)
        rows.append(r + [round(at, 4), cur.get("states", {}).get(r[0][0], sts), "poor" if any(x["conditionCategory"] == "poor" for x in g) else "good" if all(x["conditionCategory"] == "good" for x in g) else "fair" if any(x["conditionCategory"] for x in g) else None, 1 if r[0][0] in pages else 0, round(spot.x, 1), round(spot.y, 1), 1 if all(x["status"] == "K" for x in g) else 0])
    simple = LineString(pts).simplify(0.01)
    out[slug] = {"name": disp, "records": sum(len(r[0]) for r in rows), "map": art, "rows": rows, "line": [[round(x, 3), round(y, 3)] for x, y in simple.coords]}
    for n, r in enumerate(rows):
        for i in r[0]:
            river_of.setdefault(i, [slug, n])
    print(f"## {disp}: {len(rows)} crossings, {out[slug]['records']} records, line {len(simple.coords)} points")
    if only:
        for n, r in enumerate(rows):
            print(f"  {n + 1:3} {r[15]:.3f} {'/'.join(r[16])} {r[1] or '-'} | {r[2]} | {r[3]} | {round(r[7])} ft {r[6]} x{len(r[0])} {r[0][0] if not r[1] else ''}")
    if only:
        have = {i for r in rows for i in r[0]} | {x["id"] for _, g in left for x in g}
        for r in recs:
            if r["id"] in have or (r["lengthFt"] or 0) < 500 or (states and r["state"] not in states):
                continue
            if ln.distance(Point(r["lon"] * K, r["lat"])) * MI < 1.6 and (r["id"] in names or re.search(r"\bR(?:IVER|IV|VR|V)?\b", (r["featuresIntersected"] or "").upper())):
                print(f"       ? {r['id']} {names.get(r['id'], '-')} | {r['facilityCarried']} | {r['featuresIntersected']} | {round(r['lengthFt'])} ft {r['yearBuilt']}")
    for at, g in left:
        b = g[0]
        print(f"     left out {at:.3f} {b['id']} {names.get(b['id'], '-')} | {b['facilityCarried']} | {b['featuresIntersected']} | {b['lengthFt']} ft")

if not only:
    os.makedirs("data/rivers", exist_ok=True)
    for slug, v in out.items():
        json.dump(v, open(f"data/rivers/{slug}.json", "w"), separators=(",", ":"), ensure_ascii=False)
    json.dump(river_of, open("data/meta/river-of.json", "w"), separators=(",", ":"))
    print(sum(len(v["rows"]) for v in out.values()), "crossings on", len(out), "rivers;", {s: round(os.path.getsize(f"data/rivers/{s}.json") / 1024) for s in out}, "KB")
