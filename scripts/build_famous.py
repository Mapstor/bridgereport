#!/usr/bin/env python3
"""The best-known bridges as whole bridges. Reads data/curated/famous.json (who they are, with the
figures their owners publish) and writes what the inventory holds of each:
  data/famous.json          one entry per bridge, best known first (Wikipedia language editions of its
                            Wikidata item); see lib/famous.ts
  data/ship-room.json       [id, name, clearance ft, states] of other big spans with room for ships
  data/meta/famous-of.json  {record id: page slug} for the records that live on that page instead of
                            their own (twins, levels, the other bank's record)
Runs after build_near.py:  python3 scripts/build_famous.py <nbi zip> <geo sources> [<extra columns zip>]"""
import csv
import io
import json
import re
import sys
import zipfile

sys.path.insert(0, "scripts")
import nbi_common as C  # noqa: E402

ZIP, GEO = sys.argv[1], sys.argv[2].rstrip("/") + "/"
CUR = json.load(open("data/curated/famous.json", encoding="utf-8"))
recs = [b for b in C.load_records(ZIP) if b["lat"] is not None]
by_id = {b["id"]: b for b in recs}
names, _ = C.load_names()
pages = set(json.load(open("data/meta/page-ids.json")))
city_of = json.load(open("data/meta/city-of.json"))
wiki = json.load(open("data/meta/bridge-names.json"))

# item 39, clearance over the water, where ships pass (item 38 is 1). 99.9 and 999.9 mean "not measured"
nav = {}
if len(sys.argv) > 3:
    z = zipfile.ZipFile(sys.argv[3])
    with z.open(z.infolist()[0]) as f:
        for r in csv.DictReader(io.TextIOWrapper(f, encoding="utf-8", errors="replace"), quotechar="'"):
            st = C.P.FIPS_TO_STATE.get(r["STATE_CODE_001"].zfill(2))
            try:
                v = float(r["NAV_VERT_CLR_MT_039"] or 0) * 3.28084
            except ValueError:
                continue
            if r["NAVIGATION_038"] == "1" and 30 < v < 235:
                nav[f"{st}-{r['STRUCTURE_NUMBER_008'].strip()}"] = round(v)

# language editions, Wikidata item and English article by position and name
items = []
article = {r["item"]: r["article"] for r in csv.DictReader(open(GEO + "wd_enwiki.csv", encoding="utf-8"))}
for r in csv.DictReader(open(GEO + "wd_bridges.csv", encoding="utf-8")):
    m = re.match(r"Point\(([-\d.]+) ([-\d.]+)\)", r["coord"])
    if m and r["links"]:
        items.append((float(m.group(2)), float(m.group(1)), r["label"], int(r["links"]), r["item"]))
STOP = {"BRIDGE", "BRIDGES", "MEMORIAL", "THE", "OF", "STREET", "SAINT", "RIVER", "GOVERNOR", "JR"}
bare = lambda t: set(C.words(re.sub(r"[()]", " ", t))) - STOP  # noqa: E731


def known_as(e, lat, lon, feet):
    if e.get("item"):  # tied by hand: a namesake stands nearer, or the item has no position
        row = next(((n, i.rsplit("/", 1)[1], (article.get(i) or "").rsplit("/", 1)[-1]) for _, _, _, n, i in items if i.endswith("/" + e["item"])), (0, e["item"], ""))
        return (e.get("langs") or row[0], row[1], e.get("wiki") or row[2])
    best = None
    for la, lo, label, links, item in items:
        if abs(la - lat) < 0.3 and abs(lo - lon) < 0.4 and C.miles(lat, lon, la, lo) < 1.5 + feet / 5280:
            v = bare(label)
            if any(v and (v <= bare(n) or bare(n) <= v) for n in [e["name"], *e.get("aka", [])] if bare(n)) and (not best or links > best[0]):
                best = (links, item.rsplit("/", 1)[1], (article.get(item) or "").rsplit("/", 1)[-1])
    return best


def plain(b):
    return [b["id"], b["facilityCarried"], b["featuresIntersected"], round(b["lengthFt"]) if b["lengthFt"] else None, b["yearBuilt"], b["adt"], b["adtYear"],
            b["lowestRating"], b["conditionCategory"], b["inspect"], b["status"], names.get(b["id"]), int(b["id"] in pages), b["lanesOn"]]


out, of = [], {}
for e in CUR["bridges"]:
    if e.get("out"):  # not in the inventory: everything comes from the curated file
        o = e["out"]
        w = known_as(e, o["lat"], o["lon"], 8000)
        out.append({
            "slug": e["slug"], "ids": [], "states": [o["state"]], "county": o["county"], "city": o["city"], "lat": o["lat"], "lon": o["lon"], "ft": None, "span": None,
            "design": o["design"], "material": o["material"], "years": [], "adt": None, "nav": None,
            "langs": w[0] if w else 0, "q": w[1] if w else None, "wiki": w[2] if w else None, "records": []})
        continue
    main = by_id[e["main"]]
    if e.get("whole") == "named":
        g = [b for b in recs if (names.get(b["id"]) or "").startswith(e["name"])]
    else:
        near = [b for b in recs if abs(b["lat"] - main["lat"]) < 0.45 and abs(b["lon"] - main["lon"]) < 0.45]
        g = next(x for x in C.crossings(near, names) if main in x)
    g = [main] + [b for b in g + [by_id[i] for i in e.get("also", [])] if b is not main]
    whole = (None if e.get("whole") == "named" else sum(b["lengthFt"] for b in g) if e.get("whole") == "sum"
             else C.whole_length(sorted(g, key=lambda b: -(b["lengthFt"] or 0))))
    span = C.main_span(g)
    adts = [b["adt"] for b in g if b["adt"] and C.P.plausible_adt(b)]
    w = known_as(e, main["lat"], main["lon"], whole or 30000)
    out.append({
        "slug": e["slug"], "ids": [b["id"] for b in g], "states": sorted({b["state"] for b in g}, key=lambda s: (s != main["state"], s)),
        "county": main["countyFips"], "city": city_of.get(main["id"]), "lat": round(main["lat"], 5), "lon": round(main["lon"], 5),
        "ft": whole and round(whole), "span": round(span["maxSpanFt"]) if span["maxSpanFt"] and not e.get("nospan") else None,
        "design": e.get("design") or span["designTypeName"], "material": e.get("material") or span["materialName"],
        "years": sorted({b["yearBuilt"] for b in g if b["yearBuilt"]}), "adt": max(adts) if adts else None,
        "nav": None if e.get("nonav") else max((nav[b["id"]] for b in g if b["id"] in nav), default=None),
        "langs": w[0] if w else 0, "q": w[1] if w else None, "wiki": w[2] if w else None, "records": [plain(b) for b in g]})
    if not e.get("keep"):
        of.update({b["id"]: e["slug"] for b in g if b["id"] in pages})
out.sort(key=lambda x: (-x["langs"], -(x["ft"] or 0)))
json.dump(out, open("data/famous.json", "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
json.dump(of, open("data/meta/famous-of.json", "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)

# room for ships: big spans outside the list with 175 ft or more filed (item 39)
GONE = {"MD-300000BCZ472010"}  # Francis Scott Key Bridge, collapsed March 26, 2024
taken = {i for x in out for i in x["ids"]} | GONE
ships = {}
for i, v in nav.items():
    b = by_id.get(i)
    if v >= 175 and b and (b["maxSpanFt"] or 0) >= 500 and i not in taken and i in pages and names.get(i):
        s = ships.setdefault(names[i], [i, names[i], 0, []])
        s[2] = max(s[2], v)
        s[3] = sorted({*s[3], b["state"]})
json.dump(sorted(ships.values(), key=lambda s: -s[2]), open("data/ship-room.json", "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)

print(len(out), "bridges,", len(of), "records on their pages;", [(x["slug"], x["langs"]) for x in out[:8]])
if "-v" in sys.argv:
    for x in out:
        print(x["slug"], x["langs"], x["wiki"], "|", x["ids"][:5], len(x["ids"]), "|", x["ft"], x["span"], x["design"], x["years"], x["adt"], "nav", x["nav"])
