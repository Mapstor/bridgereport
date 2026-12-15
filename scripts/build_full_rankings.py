#!/usr/bin/env python3
"""Rebuild the rankings that used to cover only bridges with full records (about 500 ft
and longer) from the whole 2024 National Bridge Inventory:

  most_trafficked.json   500 highest average daily traffic (ADT 999999 is a placeholder, skipped)
  oldest_bridges.json    500 oldest by year built
  historic_bridges.json  500 oldest of the bridges listed on the National Register (item 37 = 1)
  worst_condition.json   every bridge whose lowest of deck/super/sub/culvert is 0-3
  worst_condition_stats.json, rankings_meta.json

Input: the zip from scripts/fetch_nbi_ntad.py run with
  NBI_EXTRA=FACILITY_CARRIED_007,FEATURES_DESC_006A,LOCATION_009,COUNTY_CODE_003,YEAR_BUILT_027,
            ADT_029,YEAR_ADT_030,HISTORY_037,DECK_COND_058,SUPERSTRUCTURE_COND_059,
            SUBSTRUCTURE_COND_060,CULVERT_COND_062,STRUCTURE_KIND_043A,STRUCTURE_TYPE_043B
Record ids are STATE-STRUCTURE_NUMBER, as in the rest of the site. Run from the repo root.
"""
import csv
import glob
import io
import json
import os
import sys
import zipfile
from datetime import date

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fix_nbi_units_coords import FIPS_TO_STATE, fnum, parse_dms  # noqa: E402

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
            "facilityCarried": g(row, "FACILITY_CARRIED_007"),
            "featuresIntersected": g(row, "FEATURES_DESC_006A"),
            "location": g(row, "LOCATION_009"),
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
            "_hist": g(row, "HISTORY_037"),
            "_sn": sn,
        })
    print(f"{len(out):,} records")
    return out


def clean(b, extra=None):
    r = {k: v for k, v in b.items() if not k.startswith("_")}
    if extra:
        r.update(extra)
    return r


def main():
    recs = load(sys.argv[1])
    this_year = date.today().year

    traffic = sorted([b for b in recs if b["adt"] and 0 < b["adt"] < 999999], key=lambda b: -b["adt"])
    most = [clean(b) for b in traffic[:500]]

    dated = sorted([b for b in recs if b["yearBuilt"] and 1600 <= b["yearBuilt"] <= this_year], key=lambda b: (b["yearBuilt"], -(b["adt"] or 0)))
    oldest = [clean(b) for b in dated[:500]]

    register = [b for b in dated if b["_hist"] == "1"]
    historic = [clean(b, {"historical": "1", "historicalName": "On National Register of Historic Places", "structureNumber": b["_sn"]}) for b in register[:500]]

    worst_all = sorted([b for b in recs if b["lowestRating"] is not None and b["lowestRating"] <= 3], key=lambda b: (b["lowestRating"], -(b["adt"] or 0)))
    worst = [clean(b) for b in worst_all]
    counts = {f"rating{r}": sum(1 for b in worst_all if b["lowestRating"] == r) for r in range(4)}

    os.makedirs("data/rankings", exist_ok=True)
    dump = lambda name, obj: json.dump(obj, open(f"data/rankings/{name}.json", "w"), separators=(",", ":"))
    dump("most_trafficked", most)
    dump("oldest_bridges", oldest)
    dump("historic_bridges", historic)
    dump("worst_condition", worst)
    dump("worst_condition_stats", {"total": len(worst), **counts})
    meta = {
        "source": "FHWA National Bridge Inventory 2024, via BTS NTAD",
        "built": date.today().isoformat(),
        "records": len(recs),
        "historic_total": len(register),
        "with_adt": len(traffic),
        "dated": len(dated),
    }
    dump("rankings_meta", meta)
    print(json.dumps(meta))
    print("top traffic:", [(b["id"], b["adt"], b["facilityCarried"]) for b in most[:8]])
    print("oldest:", [(b["id"], b["yearBuilt"], b["facilityCarried"], b["featuresIntersected"]) for b in oldest[:12]])
    print("historic oldest:", [(b["id"], b["yearBuilt"], b["facilityCarried"]) for b in historic[:6]])
    print("worst:", len(worst), counts)


if __name__ == "__main__":
    main()
