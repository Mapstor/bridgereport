#!/usr/bin/env python3
"""Rebuild the rankings that used to cover only bridges with full records (about 500 ft
and longer) from the whole National Bridge Inventory as served by BTS NTAD (the 2025
release, data as of 2025-06-20, 624,193 records):

  most_trafficked.json   500 highest average daily traffic (ADT 999999 is a placeholder, skipped)
  oldest_bridges.json    500 oldest by year built
  historic_bridges.json  500 oldest of the bridges listed on the National Register (item 37 = 1)
  worst_condition.json   every bridge whose lowest of deck/super/sub/culvert is 0-3
  worst_condition_stats.json, rankings_meta.json

Two stages: run on the zip from scripts/fetch_nbi_ntad.py, it writes nbi_candidates.json.gz
(every record any list could use) and then the lists; run on that .json.gz, it rebuilds the
lists without refetching. Fetch with
  NBI_EXTRA=FACILITY_CARRIED_007,FEATURES_DESC_006A,LOCATION_009,COUNTY_CODE_003,YEAR_BUILT_027,
            ADT_029,YEAR_ADT_030,HISTORY_037,TRAFFIC_LANES_ON_028A,OPEN_CLOSED_POSTED_041,DECK_COND_058,SUPERSTRUCTURE_COND_059,
            SUBSTRUCTURE_COND_060,CULVERT_COND_062,STRUCTURE_KIND_043A,STRUCTURE_TYPE_043B
Record ids are STATE-STRUCTURE_NUMBER, as in the rest of the site. Run from the repo root.
"""
import csv
import glob
import gzip
import html
import io
import json
import os
import sys
import zipfile
from datetime import date

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fix_nbi_units_coords import FIPS_TO_STATE, fnum, parse_dms  # noqa: E402
import nbi_common as C  # noqa: E402

MATERIAL = {"1": "Concrete", "2": "Concrete Continuous", "3": "Steel", "4": "Steel Continuous", "5": "Prestressed Concrete",
            "6": "Prestressed Concrete Continuous", "7": "Wood or Timber", "8": "Masonry", "9": "Aluminum/Wrought Iron/Cast Iron", "0": "Other"}
DESIGN = {"01": "Slab", "02": "Stringer/Multi-beam or Girder", "03": "Girder and Floorbeam", "04": "Tee Beam", "05": "Box Beam - Multiple",
          "06": "Box Beam - Single/Spread", "07": "Frame", "08": "Orthotropic", "09": "Truss - Deck", "10": "Truss - Thru", "11": "Arch - Deck",
          "12": "Arch - Thru", "13": "Suspension", "14": "Cable-Stayed", "15": "Movable - Lift", "16": "Movable - Bascule", "17": "Movable - Swing",
          "18": "Tunnel", "19": "Culvert", "20": "Mixed Types", "21": "Segmental Box Girder", "22": "Channel Beam", "00": "Other"}
FT = 3.28084


def rating(v):
    v = (v or "").strip()
    return int(v) if v.isdigit() and len(v) == 1 else None


def load(zip_path):
    z = zipfile.ZipFile(zip_path)
    name = sorted([n for n in z.namelist() if n.lower().endswith((".txt", ".csv"))], key=lambda n: z.getinfo(n).file_size)[-1]
    reader = csv.reader(io.TextIOWrapper(z.open(name), encoding="utf-8", errors="replace", newline=""), delimiter=",", quotechar="'")
    header = [h.strip().strip("'").upper() for h in next(reader)]
    col = {h: i for i, h in enumerate(header)}

    def g(row, n):
        i = col.get(n)
        return row[i].strip().strip("'") if i is not None and i < len(row) else ""

    state_names = {}
    for f in glob.glob("data/states/*.json"):
        d = json.load(open(f))
        state_names[d["state"]] = d["stateName"]

    out = []
    for row in reader:
        st = FIPS_TO_STATE.get(g(row, "STATE_CODE_001").zfill(2))
        sn = g(row, "STRUCTURE_NUMBER_008")
        if not st or not sn:
            continue
        lat = parse_dms(g(row, "LAT_016"), 2)
        lon = parse_dms(g(row, "LONG_017"), 3)
        conds = [rating(g(row, n)) for n in ("DECK_COND_058", "SUPERSTRUCTURE_COND_059", "SUBSTRUCTURE_COND_060", "CULVERT_COND_062")]
        conds = [c for c in conds if c is not None]
        low = min(conds) if conds else None
        length = fnum(g(row, "STRUCTURE_LEN_MT_049"))
        span = fnum(g(row, "MAX_SPAN_LEN_MT_048"))
        yb = g(row, "YEAR_BUILT_027")
        adt = g(row, "ADT_029")
        out.append({
            "id": f"{st}-{sn}",
            "state": st,
            "stateName": state_names.get(st, st),
            "countyFips": g(row, "COUNTY_CODE_003").zfill(3),
            "facilityCarried": html.unescape(g(row, "FACILITY_CARRIED_007")),
            "featuresIntersected": html.unescape(g(row, "FEATURES_DESC_006A")),
            "location": html.unescape(g(row, "LOCATION_009")),
            "lat": round(lat, 6) if lat else None,
            "lon": (round(lon, 6) if st == "GU" else round(-lon, 6)) if lon else None,
            "lowestRating": low,
            "yearBuilt": int(yb) if yb.isdigit() and int(yb) > 0 else None,
            "adt": int(adt) if adt.isdigit() else None,
            "conditionCategory": None if low is None else "good" if low >= 7 else "fair" if low >= 5 else "poor",
            "structurallyDeficient": low is not None and low <= 4,
            "materialName": MATERIAL.get(g(row, "STRUCTURE_KIND_043A"), "Unknown"),
            "designTypeName": DESIGN.get(g(row, "STRUCTURE_TYPE_043B").zfill(2), "Unknown"),
            "lengthFt": round(length * FT, 1) if length else None,
            "maxSpanFt": round(span * FT, 1) if span else None,
            "lanes": int(g(row, "TRAFFIC_LANES_ON_028A")) if g(row, "TRAFFIC_LANES_ON_028A").isdigit() else None,
            "_open": g(row, "OPEN_CLOSED_POSTED_041").upper(),
            "_hist": g(row, "HISTORY_037"),
            "_sn": sn,
        })
    print(f"{len(out):,} records")
    return out


def clean(b, extra=None):
    r = {k: v for k, v in b.items() if not k.startswith("_") and k != "lanes"}
    # item 41: A open, B open (posting recommended), D open on temporary shoring, E temporary
    # bridge carries the traffic while this one is closed, G not yet open, K closed, P/R posted
    if b.get("_open"):
        r["status"] = b["_open"]
    if extra:
        r.update(extra)
    return r


# A lane at capacity carries about 2,400 vehicles an hour (Highway Capacity Manual base
# capacity for a freeway lane); 24 hours of that is 57,600. A record whose daily count is
# higher than that per lane on the structure cannot be a count of that bridge's traffic.
LANE_DAY_MAX = 2400 * 24
# Year built earlier than the material came into bridge use: the record most likely carries
# an earlier crossing's date. Steel and concrete highway bridges begin in the 1870s,
# prestressed concrete in the US in 1950 (Walnut Lane Bridge, Philadelphia); the bounds leave margin.
MATERIAL_FROM = {"Steel": 1870, "Steel Continuous": 1870, "Concrete": 1870, "Concrete Continuous": 1870,
                 "Prestressed Concrete": 1940, "Prestressed Concrete Continuous": 1940}


def plausible_year(b):
    start = MATERIAL_FROM.get(b["materialName"])
    return start is None or b["yearBuilt"] >= start


def candidates(recs):
    """Every record any list could use, so the lists can be rebuilt without refetching."""
    this_year = date.today().year
    keep = {}
    for b in sorted([b for b in recs if b["adt"] and 0 < b["adt"] < 999999], key=lambda b: -b["adt"])[:6000]:
        keep[b["id"]] = b
    for b in sorted([b for b in recs if b["yearBuilt"] and 1600 <= b["yearBuilt"] <= this_year], key=lambda b: b["yearBuilt"])[:6000]:
        keep[b["id"]] = b
    for b in recs:
        if b["_hist"] == "1" or (b["lowestRating"] is not None and b["lowestRating"] <= 3):
            keep[b["id"]] = b
    years = {}
    for b in recs:
        if b["yearBuilt"]:
            years[b["yearBuilt"]] = years.get(b["yearBuilt"], 0) + 1
    return {"records": len(recs), "historic_total": sum(1 for b in recs if b["_hist"] == "1"),
            "with_adt": sum(1 for b in recs if b["adt"] and 0 < b["adt"] < 999999),
            "year_counts": years, "bridges": list(keep.values())}


def build(c):
    recs = c["bridges"]
    better = C.sourced_years()
    for b in recs:  # a few states file HTML entities (&amp;) in text fields
        if b["id"] in better:
            b["yearBuilt"] = better[b["id"]]
        for k in ("facilityCarried", "featuresIntersected", "location"):
            b[k] = html.unescape(b[k] or "")
    this_year = date.today().year

    traffic = sorted([b for b in recs if b["adt"] and 0 < b["adt"] < 999999], key=lambda b: -b["adt"])
    over_lanes = [b for b in traffic if b["lanes"] and b["adt"] / b["lanes"] > LANE_DAY_MAX]
    bad = {b["id"] for b in over_lanes}
    most = [clean(b) for b in traffic if b["id"] not in bad][:500]
    floor = most[-1]["adt"]
    dropped_traffic = [b for b in over_lanes if b["adt"] >= floor]

    dated = sorted([b for b in recs if b["yearBuilt"] and 1600 <= b["yearBuilt"] <= this_year], key=lambda b: (b["yearBuilt"], -(b["adt"] or 0)))
    names, _ = C.load_names()
    rounded = [b for b in dated if plausible_year(b) and C.stand_in_year(b["id"], b["yearBuilt"], b["_hist"] == "1", names)]
    out = {b["id"] for b in rounded}
    ok_dated = [b for b in dated if plausible_year(b) and b["id"] not in out]
    oldest = [clean(b) for b in ok_dated[:500]]
    last_year = oldest[-1]["yearBuilt"]
    dropped_old = [b for b in dated if not plausible_year(b) and b["yearBuilt"] <= last_year]

    register = [b for b in dated if b["_hist"] == "1"]
    ok_register = [b for b in register if plausible_year(b)]
    historic = [clean(b, {"historical": "1", "historicalName": "On National Register of Historic Places", "structureNumber": b["_sn"]}) for b in ok_register[:500]]
    dropped_hist = [b for b in register if not plausible_year(b) and b["yearBuilt"] <= historic[-1]["yearBuilt"]]

    worst_all = sorted([b for b in recs if b["lowestRating"] is not None and b["lowestRating"] <= 3], key=lambda b: (b["lowestRating"], -(b["adt"] or 0)))
    worst = [clean(b) for b in worst_all]
    counts = {f"rating{r}": sum(1 for b in worst_all if b["lowestRating"] == r) for r in range(4)}
    def by(codes):
        return [sum(1 for b in worst_all if b["lowestRating"] == r and b["_open"] in codes) for r in range(4)]
    status = {"closed": by("K"), "temporary": by("E"), "carrying": by("ABDPR")}

    os.makedirs("data/rankings", exist_ok=True)
    dump = lambda name, obj: json.dump(obj, open(f"data/rankings/{name}.json", "w"), separators=(",", ":"))
    dump("most_trafficked", most)
    dump("oldest_bridges", oldest)
    dump("historic_bridges", historic)
    dump("worst_condition", worst)
    dump("worst_condition_stats", {"total": len(worst), **counts, **status})
    yc = c["year_counts"]
    meta = {
        "source": "FHWA National Bridge Inventory 2025 release, via BTS NTAD (data as of 2025-06-20)",
        "records": c["records"],
        "with_adt": c["with_adt"],
        "traffic_lane_day_max": LANE_DAY_MAX,
        "traffic_dropped": len(dropped_traffic),
        "traffic_implausible": [b["id"] for b in over_lanes],
        "traffic_dropped_examples": [[b["id"], b["adt"], b["lanes"], b["facilityCarried"]] for b in dropped_traffic[:12]],
        "historic_total": c["historic_total"],
        "historic_dropped": len(dropped_hist),
        "oldest_dropped": len(dropped_old),
        "oldest_dropped_by_material": {m: sum(1 for b in dropped_old if b["materialName"] == m) for m in sorted({b["materialName"] for b in dropped_old})},
        # how round years pile up, and how many the oldest list leaves out for it
        "year_counts": {str(y): yc.get(str(y), yc.get(y, 0)) for y in (1799, 1800, 1801, 1849, 1850, 1851, 1899, 1900, 1901)},
        "oldest_round": sum(1 for b in rounded if b["yearBuilt"] <= last_year),
    }
    dump("rankings_meta", meta)
    print(json.dumps(meta)[:3000])
    for b in traffic[:60]:
        print("adt", b["adt"], b["lanes"], round(b["adt"] / b["lanes"]) if b["lanes"] else None, b["state"], b["facilityCarried"][:24], "|", b["featuresIntersected"][:24])
    print("traffic floor", floor, "worst", len(worst), counts, status)


def main():
    src = sys.argv[1]
    if src.endswith(".zip"):
        c = candidates(load(src))
        with gzip.open("nbi_candidates.json.gz", "wt") as fh:
            json.dump(c, fh, separators=(",", ":"))
        print(f"{len(c['bridges']):,} candidate records written")
    else:
        c = json.load(gzip.open(src, "rt"))
    build(c)


if __name__ == "__main__":
    main()
