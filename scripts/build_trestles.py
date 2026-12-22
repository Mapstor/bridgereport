#!/usr/bin/env python3
"""Data of the trestle and the viaduct page: data/types/trestle.json and data/types/viaduct.json.
Run after build_types.py:  python3 scripts/build_trestles.py <nbi zip>

The inventory has a code for neither. A timber trestle is taken as a wooden beam or slab bridge at
least five times as long as its longest span: a row of short spans on bents. A viaduct is a record that
calls itself one, by its name or in the state's own text; data/curated/viaducts.json gives the longest
of them the name people use and says which records are something else."""
import collections
import json
import re
import statistics
import sys

sys.path.insert(0, "scripts")
import nbi_common as C  # noqa: E402

recs = C.load_records(sys.argv[1])
names, _ = C.load_names()
pages = set(json.load(open("data/meta/page-ids.json")))
row = C.rower(names, pages, json.load(open("data/meta/city-of.json")))
cur = json.load(open("data/curated/viaducts.json"))


def stats(bs):
    med = lambda k: round(statistics.median(v)) if (v := [b[k] for b in bs if b[k]]) else None  # noqa: E731
    cond = collections.Counter(b["conditionCategory"] for b in bs)
    st, bad = collections.Counter(b["state"] for b in bs), collections.Counter(b["state"] for b in bs if b["conditionCategory"] == "poor")
    dec = collections.Counter(min(b["yearBuilt"] // 10 * 10, 2020) for b in bs if b["yearBuilt"])
    return {"n": len(bs), "good": cond["good"], "fair": cond["fair"], "poor": cond["poor"], "closed": sum(b["status"] == "K" for b in bs), "span": med("maxSpanFt"), "length": med("lengthFt"),
            "year": med("yearBuilt"), "states": [[s, n, bad[s]] for s, n in st.most_common()], "decades": sorted(dec.items())}


def rows(bs, n=None):
    out = []
    for g in C.crossings(bs, names):
        r = row(g)
        r[7] = max(b["lengthFt"] or 0 for b in g)
        r.append(1 if r[0][0] in pages else 0)
        r.append(1 if all(b["status"] == "K" for b in g) else 2 if all(b["status"] == "G" for b in g) else 0)
        out.append(r)
    return sorted(out, key=lambda r: -r[7])[:n]


def dots(bs):
    return [[round(b["lat"], 3), round(b["lon"], 3), b["id"] if b["id"] in pages else b["state"]] for b in bs if b["lat"]]


def write(slug, d):
    json.dump(d, open(f"data/types/{slug}.json", "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
    print(slug, d["n"], "span", d["span"], "length", d["length"], "year", d["year"], f"poor {d['poor'] / d['n']:.1%}", d["states"][:5], [(r[0][0], r[1], round(r[7])) for r in d["longest"][:5]])


wood = [b for b in recs if b["material"] == "7"]
beams = [b for b in wood if b["designType"].zfill(2) in ("01", "02", "03") and b["maxSpanFt"] and b["lengthFt"]]
trestles = [b for b in beams if b["lengthFt"] >= 5 * b["maxSpanFt"] and b["maxSpanFt"] >= 6]
write("trestle", {**stats(trestles), "wood": len(wood), "beams": len(beams), "closedPosted": sum(b["status"] in "KPBR" for b in trestles), "longest": rows(trestles, 25), "dots": dots(trestles)})

says = re.compile(r"\bVIADUCTS?\b|\bVIAD\b|\bVIADT\b", re.I)
via = [b for b in recs if b["id"] not in cur["not"] and (says.search(names.get(b["id"]) or "") or b["id"] in cur["names"] or any(says.search(b[k] or "") for k in ("facilityCarried", "featuresIntersected", "location")))]
long = rows(via)
for r in long:
    r[1] = next((cur["names"][i] for i in r[0] if i in cur["names"]), r[1])
write("viaduct", {**stats(via), "longest": [r for r in long if r[1]][:30], "dots": dots(via)})
print("without a name among the longest:", [(r[0][0], r[2], r[3], round(r[7])) for r in long[:45] if not r[1]])
