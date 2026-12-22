#!/usr/bin/env python3
"""Records whose county or position cannot be right, in data/meta/filed-wrong.json (read by nbi_common.py).
  county    Georgia, Pennsylvania and a few others file the county across the river, by its number:
            Philadelphia's Betsy Ross Bridge as Beaver County, because Camden County, New Jersey, is 007
            too. Such a record goes to the nearest county of its own state. Connecticut's are read from
            the position. HAND holds the ones settled by the record's own text.
  position  more than 20 miles from the county it is filed in: a mistyped digit. No map is better than a wrong one.
  python3 scripts/build_filed_wrong.py <nbi zip> <counties-10m.json of us-atlas>      (pip install shapely)"""
import csv
import io
import json
import sys
import zipfile

import numpy as np
import shapely
from shapely.geometry import MultiPolygon, Polygon
from shapely.strtree import STRtree

sys.path.insert(0, ".")
import process_nbi as P  # noqa: E402

csv.field_size_limit(10 ** 9)
MILE = 69.0  # a degree, roughly: distances here only sort near from far
HAND = {
    "VA-000051580-00036": "550", "VA-000000000001818": "550", "VA-000000000001826": "550",  # Dismal Swamp, Deep Creek, North Landing: Chesapeake
    "VA-000000000020352": "710", "VA-000000000031380": "710",  # Hampton Roads Bridge-Tunnel, south approach: Norfolk
    "VA-000000000020753": "800",  # Monitor-Merrimac, south approach: Suffolk
    "DE-000000001495034": "003",  # US 13 over the canal, the St. Georges Bridge: New Castle County
    "IL-032392500000000": "063",  # "6 mi NE Morris": Grundy County
    "TN-5570461P0000000": "037",  # Natchez Trace, northern terminus: Davidson County
    "OK-321580000000000": "005",  # US 69: Atoka County
    "WA-087472000000000": "073", "WA-087452000000000": "073",  # Diablo Dam and Newhalem: Whatcom County
    "WY-1570019P0000000": "029", "WY-1570021P0000000": "029",  # Canyon and Tower in Yellowstone: Park County
    "MT-011504000000046": "045",  # "18.6 mi SW from Utica": Judith Basin County
    "NE-U142500300P": "153", "NE-U142500305P": "153",  # Lincoln's water works on the Platte: Sarpy County
    "NM-DAPTRABLI007832": "035",  # US 54 overpass: Otero County
    "MO-13677": "189", "MO-13679": "189", "MO-29319": "189",  # Lambert airport: St. Louis County, not the city
    "TX-210310AA0223001": "061", "TX-210310AA0223002": "061",  # beside SH 4 at the Port of Brownsville: Cameron County
    "MD-200000BC6510010": "005",  # Warren Road over Gunpowder Falls: Baltimore County, not the city
}
DROP = ["CA-050854000001001", "NC-000000000190001", "NC-000000001910210", "PA-000000000068406", "PR-010482", "MD-300000BCW553010"]  # the text names another place
MOVE = {"NC-000000001890005": (36.1943, -81.745), "NC-000000001910218": (35.5703, -77.8792),  # 81 44 42.100 and 77 52 45.100 without the leading zero
        "NM-000000000009788": (35.3221, -106.5563), "MD-100000070025010": (39.4596, -75.8705)}  # US 550 at Bernalillo, MD 213 at the Bohemia River: 39 for 35, 35 for 39

topo = json.load(open(sys.argv[2]))
(sx, sy), (tx, ty) = topo["transform"]["scale"], topo["transform"]["translate"]
arcs = []
for a in topo["arcs"]:
    x = y = 0
    line = []
    for dx, dy in a:
        x, y = x + dx, y + dy
        line.append((x * sx + tx, y * sy + ty))
    arcs.append(line)


def ring(ids):
    out = []
    for i in ids:
        a = arcs[i] if i >= 0 else arcs[~i][::-1]
        out += a[1:] if out else a
    return out


codes, shapes = [], []
for g in topo["objects"]["counties"]["geometries"]:
    polys = [g["arcs"]] if g["type"] == "Polygon" else g["arcs"]
    rings = [[ring(r) for r in p] for p in polys]
    shapes.append(MultiPolygon([Polygon(r[0], [h for h in r[1:] if len(h) > 3]) for r in rings if len(r[0]) > 3]).buffer(0))
    codes.append(str(g["id"]).zfill(5))
at = {c: i for i, c in enumerate(codes)}
tree = STRtree(shapes)
area = np.array(shapes, dtype=object)

pos = {e[0]: (e[2], e[3]) for e in json.load(open("public/spatial-index.json"))}
rows, seen = [], set()
z = zipfile.ZipFile(sys.argv[1])
with z.open(z.infolist()[0]) as f:
    rd = csv.reader(io.TextIOWrapper(f, encoding="utf-8", errors="replace"), quotechar="'")
    cm = P.detect_columns(next(rd))
    for row in rd:
        b = P.parse_bridge(row, cm)
        if b and b["id"] not in seen and pos.get(b["id"], (None, None))[0] is not None:  # a number filed twice: the first counts
            seen.add(b["id"])
            rows.append((b["id"], row[cm["STATE_CODE_001"]].zfill(2) + str(b["countyFips"]).zfill(3), *pos[b["id"]]))
points = shapely.points(np.array([r[3] for r in rows]), np.array([r[2] for r in rows]))
filed = np.array([at.get(r[1], -1) for r in rows])
known = filed >= 0  # Alaska's new census areas are not in the outlines
far = np.zeros(len(rows))
far[known] = shapely.distance(points[known], area[filed[known]]) * MILE

county, position = dict(HAND), {i: None for i in DROP}
position.update({i: list(p) for i, p in MOVE.items()})
for i in np.where(far > 5)[0]:
    bid, code, _, _ = rows[i]
    if bid in county or bid in position or bid.startswith("AK"):
        continue
    pt, st = points[i], code[:2]
    around = tree.query(pt.buffer(0.3))
    own = sorted((shapes[j].distance(pt) * MILE, codes[j]) for j in around if codes[j][:2] == st)
    across = [codes[j] for j in around if codes[j][:2] != st and codes[j][2:] == code[2:] and shapes[j].distance(pt) * MILE < 3.5]
    near = own[0][1][2:] if own and own[0][0] < 3.5 else None
    if near and (across or bid.startswith("CT") or (code == "51199" and own[0][0] < 0.2)):  # York County for Hampton and Newport News
        county[bid] = near
    elif far[i] > 20:
        position[bid] = None
json.dump({"county": dict(sorted(county.items())), "position": dict(sorted(position.items()))}, open("data/meta/filed-wrong.json", "w"), separators=(",", ":"))
print(len(county), "records in another county than filed,", len(position), "positions dropped or put right")
