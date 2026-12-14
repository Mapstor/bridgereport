#!/usr/bin/env python3
"""Render the look D "every bridge" maps (DESIGN.md, InkMap).

For the nation (contiguous states) and each state: a base image with every mapped
bridge in the inventory as an ink dot, and a transparent layer with the bridges
rated poor in red. Points come from public/spatial-index.json
([id, state, lat, lon, facility, feature, cond] with cond 0 = poor, 1 = fair, 2 = good).

Writes public/maps/{us,xx}.webp + {us,xx}-poor.webp and data/geo/inkmaps.json
(projection parameters, so pages can place SVG marks on the same pixels).

Run from the repo root:  python3 scripts/render_ink_maps.py
Needs: pip install cairocffi pillow
"""
import json
import math
import os
from collections import defaultdict

import cairocffi as cairo
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "maps")
SCALE = 2  # image pixels per CSS pixel
INK = (0x17 / 255, 0x21 / 255, 0x2B / 255)
RED = (0xC6 / 255, 0x28 / 255, 0x28 / 255)

STATES = {
    "Alabama": "AL", "Alaska": "AK", "Arizona": "AZ", "Arkansas": "AR", "California": "CA", "Colorado": "CO",
    "Connecticut": "CT", "Delaware": "DE", "District of Columbia": "DC", "Florida": "FL", "Georgia": "GA",
    "Hawaii": "HI", "Idaho": "ID", "Illinois": "IL", "Indiana": "IN", "Iowa": "IA", "Kansas": "KS",
    "Kentucky": "KY", "Louisiana": "LA", "Maine": "ME", "Maryland": "MD", "Massachusetts": "MA",
    "Michigan": "MI", "Minnesota": "MN", "Mississippi": "MS", "Missouri": "MO", "Montana": "MT",
    "Nebraska": "NE", "Nevada": "NV", "New Hampshire": "NH", "New Jersey": "NJ", "New Mexico": "NM",
    "New York": "NY", "North Carolina": "NC", "North Dakota": "ND", "Ohio": "OH", "Oklahoma": "OK",
    "Oregon": "OR", "Pennsylvania": "PA", "Puerto Rico": "PR", "Rhode Island": "RI", "South Carolina": "SC",
    "South Dakota": "SD", "Tennessee": "TN", "Texas": "TX", "Utah": "UT", "Vermont": "VT", "Virginia": "VA",
    "Washington": "WA", "West Virginia": "WV", "Wisconsin": "WI", "Wyoming": "WY",
}

# Albers parameters: lon0, lat0, standard parallels
CONUS = (-96.0, 37.5, 29.5, 45.5)
PARAMS = {"AK": (-154.0, 50.0, 55.0, 65.0), "HI": (-157.0, 13.0, 8.0, 18.0), "PR": (-66.5, 18.0, 17.5, 18.5)}


def albers(params):
    lon0, lat0, p1, p2 = params
    r = math.pi / 180
    n = (math.sin(p1 * r) + math.sin(p2 * r)) / 2
    c = math.cos(p1 * r) ** 2 + 2 * n * math.sin(p1 * r)
    rho = lambda lat: math.sqrt(c - 2 * n * math.sin(lat * r)) / n
    rho0 = rho(lat0)

    def f(lon, lat):
        th = n * (lon - lon0) * r
        rh = rho(lat)
        return rh * math.sin(th), rho0 - rh * math.cos(th)

    return f


def fix_lon(ab, lon):
    return lon - 360 if ab == "AK" and lon > 0 else lon


def rings_of(feature):
    g = feature["geometry"]
    polys = [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
    return [p[0] for p in polys]


def render(key, rings, points, params, max_w, max_h, pad, dot, poor_dot, ab=None, sc=SCALE):
    proj = albers(params)
    fl = (lambda lon: fix_lon(ab, lon)) if ab else (lambda lon: lon)
    xy_rings = [[proj(fl(lon), lat) for lon, lat in ring] for ring in rings]
    xs = [x for r in xy_rings for x, _ in r]
    ys = [y for r in xy_rings for _, y in r]
    minx, maxx, miny, maxy = min(xs), max(xs), min(ys), max(ys)
    s = min((max_w - 2 * pad) / (maxx - minx), (max_h - 2 * pad) / (maxy - miny))
    w = math.ceil((maxx - minx) * s + 2 * pad)
    h = math.ceil((maxy - miny) * s + 2 * pad)
    to_px = lambda x, y: ((pad + (x - minx) * s) * sc, (pad + (maxy - y) * s) * sc)

    def surface():
        surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, round(w * sc), round(h * sc))
        return surf, cairo.Context(surf)

    def outline(ctx):
        for r in xy_rings:
            for i, (x, y) in enumerate(r):
                px, py = to_px(x, y)
                (ctx.move_to if i == 0 else ctx.line_to)(px, py)
            ctx.close_path()

    # base: white land, ink outline, every non-poor bridge as an ink dot
    surf, ctx = surface()
    outline(ctx)
    ctx.set_source_rgb(1, 1, 1)
    ctx.fill_preserve()
    ctx.set_source_rgb(*INK)
    ctx.set_line_width(1.4 * sc)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    ctx.stroke()
    ctx.set_source_rgba(*INK, dot[1])
    rd = dot[0] * sc
    n_all = n_poor = 0
    poor = []
    for lat, lon, cond in points:
        px, py = to_px(*proj(fl(lon), lat))
        n_all += 1
        if cond == 0:
            poor.append((px, py))
            continue
        ctx.new_sub_path()
        ctx.arc(px, py, rd, 0, 2 * math.pi)
    ctx.fill()
    save(surf, os.path.join(OUT, f"{key}.webp"), 78)

    # poor layer: red dots on transparent
    surf, ctx = surface()
    ctx.set_antialias(cairo.ANTIALIAS_NONE)  # hard-edged dots in one colour compress well losslessly
    ctx.set_source_rgba(*RED, poor_dot[1])
    rp = poor_dot[0] * sc
    for px, py in poor:
        ctx.new_sub_path()
        ctx.arc(px, py, rp, 0, 2 * math.pi)
        n_poor += 1
    ctx.fill()
    save(surf, os.path.join(OUT, f"{key}-poor.webp"), None)

    lon0, lat0, p1, p2 = params
    return {
        "w": w, "h": h, "pad": pad, "s": round(s, 6), "minx": round(minx, 9), "maxy": round(maxy, 9),
        "lon0": lon0, "lat0": lat0, "p1": p1, "p2": p2, "mapped": n_all, "poor": n_poor, "scale": sc,
    }


def save(surf, path, quality):
    # cairo stores premultiplied BGRA; Pillow's "RGBa" mode is premultiplied, so convert out of it
    img = Image.frombuffer("RGBa", (surf.get_width(), surf.get_height()), bytes(surf.get_data()), "raw", "BGRa", 0, 1)
    img = img.convert("RGBA")
    if quality is None:
        img.save(path, "WEBP", lossless=True, method=4)
    else:
        img.save(path, "WEBP", quality=quality, method=4)


def main():
    os.makedirs(OUT, exist_ok=True)
    geo = json.load(open(os.path.join(ROOT, "public", "geo", "us-states.json")))
    sp = json.load(open(os.path.join(ROOT, "public", "spatial-index.json")))
    by_state = defaultdict(list)
    for r in sp:
        by_state[r[1]].append((r[2], r[3], r[6]))

    meta = {}
    conus_rings, conus_pts = [], []
    for f in geo["features"]:
        ab = STATES[f["properties"]["name"]]
        rings = rings_of(f)
        meta[ab] = render(ab.lower(), rings, by_state[ab], PARAMS.get(ab, CONUS), 1180, 620, 14, (0.85, 0.42), (1.5, 0.92), ab)
        if ab not in ("AK", "HI", "PR"):
            conus_rings += rings
            conus_pts += by_state[ab]
        print(ab, meta[ab]["w"], meta[ab]["h"], meta[ab]["mapped"], meta[ab]["poor"], flush=True)
    meta["US"] = render("us", conus_rings, conus_pts, CONUS, 1180, 760, 8, (0.5, 0.32), (0.9, 0.9), sc=1.5)
    print("US", meta["US"])
    with open(os.path.join(ROOT, "data", "geo", "inkmaps.json"), "w") as fh:
        json.dump(meta, fh, separators=(",", ":"))


if __name__ == "__main__":
    main()
