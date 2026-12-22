#!/usr/bin/env python3
"""Data of the pages about one bridge type: data/types/<slug>.json and the dot maps
public/maps/type-<slug>.webp of the types with thousands of bridges.
Run after build_topics.py:  python3 scripts/build_types.py <nbi zip> <geo sources>
Needs for the maps: pip install cairocffi pillow

A file holds: n (records), m (bridges, twins and both banks' records merged; only where every one is
listed), good/fair/poor/closed, median span and length, states and decades, and rows as
nbi_common.rower writes them (lib/state-lists.ts reads them): all, longest, oldest."""
import collections
import csv
import json
import os
import statistics
import sys

sys.path.insert(0, "scripts")
import nbi_common as C  # noqa: E402

recs = C.load_records(sys.argv[1])
GEO = sys.argv[2].rstrip("/") + "/"
names, _ = C.load_names()
pages = set(json.load(open("data/meta/page-ids.json")))
row = C.rower(names, pages, json.load(open("data/meta/city-of.json")))
facts = json.load(open("data/curated/span-facts.json"))
wiki = json.load(open("data/meta/bridge-names.json"))
famous = json.load(open("data/famous.json"))
notes = json.load(open("data/curated/type-notes.json"))
by_id = {b["id"]: b for b in recs}
design = lambda b: facts["designs"].get(b["id"]) or b["designTypeName"]  # noqa: E731
os.makedirs("data/types", exist_ok=True)

BEAM = ["Stringer/Multi-beam or Girder", "Slab", "Box Beam - Multiple", "Tee Beam", "Channel Beam", "Box Beam - Single/Spread", "Girder and Floorbeam", "Segmental Box Girder", "Orthotropic"]
MOVABLE = ["Movable - Bascule", "Movable - Lift", "Movable - Swing"]
TYPES = {  # slug: (designs, list every one)
    "suspension": (["Suspension"], True),
    "cable-stayed": (["Cable-Stayed"], True),
    "truss": (["Truss - Thru", "Truss - Deck"], False),
    "arch": (["Arch - Deck", "Arch - Thru"], False),
    "beam": (BEAM, False),
    "drawbridge": (MOVABLE, True),
    "swing": (["Movable - Swing"], True),
}
fixed = lambda b: facts["fixes"].get(b["id"], {}).get("ft") or b["maxSpanFt"] or 0  # noqa: E731


def rows_of(bs, n=None, key=None):
    """whole bridges as rows, the first n by key"""
    if n:
        bs = sorted(bs, key=key)[: n * 5]
    out = []
    for g in C.crossings(bs, names):
        r = row(g)
        # the corrected span counts for the whole bridge, as in lib/state-lists.ts; else the longest filed one
        right = [facts["fixes"][b["id"]]["ft"] for b in g if "ft" in facts["fixes"].get(b["id"], {})]
        r[8] = None if any(b["id"] in notes["no-span"] for b in g) else right[0] if right else max(fixed(b) for b in g) or None
        r[13] = design(max(g, key=fixed))
        r.append(1 if r[0][0] in pages else 0)
        r.append(1 if all(b["status"] == "K" for b in g) else 2 if all(b["status"] == "G" for b in g) else 0)  # closed; not yet open when filed
        out.append(r)
    return out


def stats(bs):
    med = lambda k: round(statistics.median(v)) if (v := [b[k] for b in bs if b[k]]) else None  # noqa: E731
    cond = collections.Counter(b["conditionCategory"] for b in bs)
    st, bad = collections.Counter(b["state"] for b in bs), collections.Counter(b["state"] for b in bs if b["conditionCategory"] == "poor")
    dec = collections.Counter(min(b["yearBuilt"] // 10 * 10, 2020) for b in bs if b["yearBuilt"])
    return {"n": len(bs), "good": cond["good"], "fair": cond["fair"], "poor": cond["poor"], "closed": sum(b["status"] == "K" for b in bs), "span": med("maxSpanFt"), "length": med("lengthFt"),
            "year": round(statistics.median([b["yearBuilt"] for b in bs if b["yearBuilt"]])), "states": [[s, n, bad[s]] for s, n in st.most_common()], "decades": sorted(dec.items())}


def cantilevers():
    """The inventory has no code for a cantilever. Wikidata marks them; a record is tied by its name's
    item or, failing that, as the truss with the longest span within half a mile."""
    qs = {r["item"].rsplit("/", 1)[1] for r in csv.DictReader(open(GEO + "wd_types.csv", encoding="utf-8")) if r["typeLabel"] == "cantilever bridge"}
    gone = {r["item"].rsplit("/", 1)[1] for f in ("wd_closed.csv", "wd_dissolved.csv") for r in csv.DictReader(open(GEO + f, encoding="utf-8"))}
    of = collections.defaultdict(list)
    for i, v in wiki.items():
        if v and v.get("q") in qs:
            of[v["q"]].append(i)
    for x in famous:
        if x["q"] in qs and x["ids"]:
            of[x["q"]] = list(x["ids"])
    extra = {}
    for r in csv.DictReader(open(GEO + "wd_bridges.csv", encoding="utf-8")):
        q = r["item"].rsplit("/", 1)[1]
        if q in qs - gone and q not in of:
            lon, lat = map(float, r["coord"][6:-1].split())
            near = [b for b in recs if b["lat"] and abs(b["lat"] - lat) < 0.02 and abs(b["lon"] - lon) < 0.03 and "Truss" in design(b) and C.miles(lat, lon, b["lat"], b["lon"]) < 0.8 and fixed(b) >= 300]
            if near:
                extra[q] = r["label"]
                of[q] = [max(near, key=fixed)["id"]]
    out = [by_id[i] for q, ids in of.items() if q not in gone for i in ids if i in by_id and "Truss" in design(by_id[i]) and i not in notes["not-cantilever"]]
    return out, extra


def write(slug, bs, every, more=None):
    d = stats(bs)
    solid = [b for b in bs if (C.plausible_span(b) or b["id"] in facts["fixes"]) and "(collapsed" not in (names.get(b["id"]) or "") and b["id"] not in notes["no-span"]]
    if every:
        d["all"] = sorted(rows_of(bs), key=lambda r: -(r[8] or 0))
        d["m"] = len(d["all"])
    else:
        d["longest"] = sorted(rows_of(solid, 40, lambda b: -fixed(b)), key=lambda r: -(r[8] or 0))[:40]
        old = [b for b in bs if b["yearBuilt"] and b["yearBuilt"] >= 1690]
        d["oldest"] = sorted((r for r in rows_of(old, 40, lambda b: b["yearBuilt"]) if r[6]), key=lambda r: r[6][0])[:25]
    d["designs"] = {k: stats([b for b in bs if design(b) == k]) for k in dict.fromkeys(design(b) for b in bs)}
    for v in d["designs"].values():
        v["states"] = v["states"][:60] if every else v["states"][:3]
        v["decades"] = v["decades"] if every else []
    d.update(more or {})
    json.dump(d, open(f"data/types/{slug}.json", "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
    print(slug, d["n"], d.get("m"), "span", d["span"], "year", d["year"], f"poor {d['poor'] / d['n']:.1%}", d["states"][:4], "|", [(r[1] or r[2], round(r[8] or 0)) for r in (d.get("all") or d["longest"])[:4]])


for slug, (codes, every) in TYPES.items():
    write(slug, [b for b in recs if design(b) in codes and b["id"] not in notes["miscoded"]], every)
cant, extra = cantilevers()
write("cantilever", cant, True)
print("cantilevers tied by position:", extra)

# dot maps for the types too many to link one by one
import render_ink_maps as M  # noqa: E402

geo = json.load(open("public/geo/us-states.json"))
rings = [r for f in geo["features"] if M.STATES[f["properties"]["name"]] not in ("AK", "HI", "PR") for r in M.rings_of(f)]
for slug, size in (("truss", 1.5), ("arch", 1.5)):
    pts = [(b["lat"], b["lon"], {"poor": 0, "fair": 1}.get(b["conditionCategory"], 2)) for b in recs if design(b) in TYPES[slug][0] and b["lat"] and b["state"] not in ("AK", "HI", "PR", "GU", "VI")]
    print(M.render(f"type-{slug}", rings, pts, M.CONUS, 1180, 760, 8, (size, 0.75), (size, 0.95), sc=1.5)["mapped"], "dots", slug)
