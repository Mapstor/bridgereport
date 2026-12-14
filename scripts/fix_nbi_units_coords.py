#!/usr/bin/env python3
"""
Correct two parsing bugs in the committed NBI data (found in the Dec 2026 audit).

1) Coordinates. LAT_016 / LONG_017 are DDMMSSss / DDDMMSSss: the seconds carry
   two implied decimals. process_nbi.py read "SSss" as whole seconds, so a
   bridge at 30°17'52.77" was stored as 30 + 17/60 + 5277/3600 = 31.749.
   Every point on the site is off by up to ~1.6 degrees. The stored values
   can't be reversed, so the true values come from the raw file.

2) Dimensions. In the delimited file STRUCTURE_LEN_MT_049, MAX_SPAN_LEN_MT_048,
   DECK_WIDTH_MT_052 and ROADWAY_WIDTH_MT_051 are already metres with a decimal
   point; process_nbi.py divided them by 10 again (Seven Mile Bridge came out
   at 3,587 ft instead of ~35,870 ft; average bridge length 15 ft, below the
   NBI's own 20 ft minimum). Same /10 on OPERATING_RATING_064 and
   INVENTORY_RATING_066.

Usage: python3 scripts/fix_nbi_units_coords.py <nbi_delimited.zip>
Rewrites data/**/*.json and public/spatial-index.json in place, writes
NBI_FIX_REPORT.md, and exits non-zero if the sanity checks fail.
"""
import csv
import glob
import io
import json
import os
import statistics
import sys
import zipfile
from collections import defaultdict

csv.field_size_limit(10_000_000)

FIPS_TO_STATE = {
    "01": "AL", "02": "AK", "04": "AZ", "05": "AR", "06": "CA", "08": "CO", "09": "CT",
    "10": "DE", "11": "DC", "12": "FL", "13": "GA", "15": "HI", "16": "ID", "17": "IL",
    "18": "IN", "19": "IA", "20": "KS", "21": "KY", "22": "LA", "23": "ME", "24": "MD",
    "25": "MA", "26": "MI", "27": "MN", "28": "MS", "29": "MO", "30": "MT", "31": "NE",
    "32": "NV", "33": "NH", "34": "NJ", "35": "NM", "36": "NY", "37": "NC", "38": "ND",
    "39": "OH", "40": "OK", "41": "OR", "42": "PA", "44": "RI", "45": "SC", "46": "SD",
    "47": "TN", "48": "TX", "49": "UT", "50": "VT", "51": "VA", "53": "WA", "54": "WV",
    "55": "WI", "56": "WY", "66": "GU", "72": "PR", "78": "VI",
}
FT = 3.28084


def fnum(s):
    try:
        v = float(str(s).strip().strip("'"))
        return v
    except ValueError:
        return 0.0


def parse_dms(raw, deg_digits):
    """DDMMSSss (lat) or DDDMMSSss (lon) -> decimal degrees, or None."""
    s = str(raw).strip().strip("'")
    if "." in s:
        whole, frac = s.split(".", 1)
        if frac.strip("0"):
            return None  # not the format we expect
        s = whole
    if not s.isdigit():
        return None
    s = s.zfill(deg_digits + 6)
    d = int(s[:deg_digits])
    m = int(s[deg_digits:deg_digits + 2])
    sec = int(s[deg_digits + 2:deg_digits + 4]) + int(s[deg_digits + 4:deg_digits + 6]) / 100
    if d == 0 or m >= 60 or sec >= 60:
        return None
    return d + m / 60 + sec / 3600


def load_raw(zip_path):
    z = zipfile.ZipFile(zip_path)
    names = [n for n in z.namelist() if n.lower().endswith((".txt", ".csv"))]
    names.sort(key=lambda n: z.getinfo(n).file_size, reverse=True)
    print("zip members:", names[:5])
    fh = io.TextIOWrapper(z.open(names[0]), encoding="utf-8", errors="replace", newline="")
    reader = csv.reader(fh, delimiter=",", quotechar="'")
    header = [h.strip().strip("'").strip('"').upper() for h in next(reader)]
    col = {h: i for i, h in enumerate(header)}

    def g(row, name):
        i = col.get(name)
        return row[i].strip().strip("'") if i is not None and i < len(row) else ""

    need = ["STATE_CODE_001", "STRUCTURE_NUMBER_008", "LAT_016", "LONG_017",
            "STRUCTURE_LEN_MT_049", "MAX_SPAN_LEN_MT_048", "DECK_WIDTH_MT_052",
            "ROADWAY_WIDTH_MT_051", "OPERATING_RATING_064", "INVENTORY_RATING_066",
            "PLACE_CODE_004"]
    missing = [n for n in need if n not in col]
    if missing:
        sys.exit(f"raw file is missing columns {missing}; header starts {header[:12]}")

    raw = {}
    samples = []
    for row in reader:
        st = FIPS_TO_STATE.get(g(row, "STATE_CODE_001").zfill(2))
        sn = g(row, "STRUCTURE_NUMBER_008")
        if not st or not sn:
            continue
        lat = parse_dms(g(row, "LAT_016"), 2)
        lon = parse_dms(g(row, "LONG_017"), 3)
        rec = {
            "lat": round(lat, 6) if lat else None,
            "lon": (round(lon, 6) if st == "GU" else round(-lon, 6)) if lon else None,  # Guam is east
            "len": fnum(g(row, "STRUCTURE_LEN_MT_049")),
            "span": fnum(g(row, "MAX_SPAN_LEN_MT_048")),
            "deckw": fnum(g(row, "DECK_WIDTH_MT_052")),
            "roadw": fnum(g(row, "ROADWAY_WIDTH_MT_051")),
            "op": fnum(g(row, "OPERATING_RATING_064")),
            "inv": fnum(g(row, "INVENTORY_RATING_066")),
            "place": g(row, "PLACE_CODE_004").zfill(5),
        }
        raw[f"{st}-{sn}"] = rec
        if len(samples) < 3:
            samples.append({n: g(row, n) for n in need})
    print("raw sample rows:", json.dumps(samples, indent=1))
    return raw


def r1(v):
    return round(v, 1) if v and v > 0 else None


def patch_record(r, src):
    """Overwrite the affected fields of one bridge dict in place. Returns True if changed."""
    before = json.dumps(r, sort_keys=True)
    if "lat" in r:
        r["lat"] = src["lat"]
    if "lon" in r:
        r["lon"] = src["lon"]
    if "lengthM" in r:
        r["lengthM"] = r1(src["len"])
    if "lengthFt" in r:
        r["lengthFt"] = r1(src["len"] * FT)
    if "maxSpanM" in r:
        r["maxSpanM"] = r1(src["span"])
    if "maxSpanFt" in r:
        r["maxSpanFt"] = r1(src["span"] * FT)
    if "deckWidthM" in r:
        r["deckWidthM"] = r1(src["deckw"])
    if "deckWidthFt" in r:
        r["deckWidthFt"] = r1(src["deckw"] * FT)
    if "roadwayWidthM" in r:
        r["roadwayWidthM"] = r1(src["roadw"])
    if "operatingRating" in r:
        r["operatingRating"] = r1(src["op"])
    if "inventoryRating" in r:
        r["inventoryRating"] = r1(src["inv"])
    return json.dumps(r, sort_keys=True) != before


def walk(obj, raw, stats):
    if isinstance(obj, dict):
        bid = obj.get("id")
        if isinstance(bid, str) and bid in raw and ("lat" in obj or "lengthFt" in obj):
            old = (obj.get("lat"), obj.get("lon"), obj.get("lengthFt"))
            if patch_record(obj, raw[bid]):
                stats["patched"] += 1
            if old[2] and obj.get("lengthFt"):
                stats["ratios"].append(obj["lengthFt"] / old[2])
            if old[0] is not None and obj.get("lat") is not None:
                stats["dlat"].append(abs(obj["lat"] - old[0]))
        elif isinstance(bid, str) and "lat" in obj and bid not in raw:
            stats["unmatched"] += 1
        for v in obj.values():
            walk(v, raw, stats)
    elif isinstance(obj, list):
        for v in obj:
            walk(v, raw, stats)


def main():
    raw = load_raw(sys.argv[1])
    print(f"raw records: {len(raw):,}")

    # Averages recomputed exactly the way process_nbi.py did (mean of rounded ft over len > 0).
    lens_state, lens_place, lens_all = defaultdict(list), defaultdict(list), []
    for bid, rec in raw.items():
        if rec["len"] > 0:
            ft = round(rec["len"] * FT, 1)
            st = bid.split("-", 1)[0]
            lens_all.append(ft)
            lens_state[st].append(ft)
            lens_place[(st, rec["place"])].append(ft)

    def avg(xs):
        return round(sum(xs) / len(xs), 1) if xs else None

    stats = {"patched": 0, "unmatched": 0, "ratios": [], "dlat": []}
    files = sorted(glob.glob("data/**/*.json", recursive=True))
    for f in files:
        with open(f) as fh:
            d = json.load(fh)
        walk(d, raw, stats)
        rel = os.path.relpath(f, "data")
        if rel == "national.json":
            d["avgLengthFt"] = avg(lens_all)
        elif rel.startswith("states/") and isinstance(d, dict) and "avgLengthFt" in d:
            d["avgLengthFt"] = avg(lens_state.get(d.get("state"), []))
        elif rel.startswith("cities-index/") and isinstance(d, dict):
            st = os.path.basename(f)[:-5]
            for place, city in d.items():
                if isinstance(city, dict) and "avgLengthFt" in city:
                    a = avg(lens_place.get((st, place), []))
                    if a is not None:
                        city["avgLengthFt"] = a
        if rel.startswith("states/") and isinstance(d, dict) and isinstance(d.get("mostTrafficked"), list):
            # 999999 is an NBI placeholder, not a traffic count
            d["mostTrafficked"] = [b for b in d["mostTrafficked"] if (b.get("adt") or 0) < 999999]
        if rel == "rankings/longest_bridges.json":
            d = [b for b in d if b.get("designTypeName") != "Culvert"]
            d.sort(key=lambda b: b.get("lengthFt") or 0, reverse=True)
        if rel == "rankings/longest_span.json":
            # Floating bridges are coded as one span equal to the whole length.
            def floating(b):
                return (b.get("lengthFt") and b.get("maxSpanFt")
                        and b["maxSpanFt"] >= 0.98 * b["lengthFt"]
                        and b.get("designTypeName") in ("Other", "Box Beam - Multiple"))
            d = [b for b in d if not floating(b)]
            d.sort(key=lambda b: b.get("maxSpanFt") or 0, reverse=True)
        with open(f, "w") as fh:
            json.dump(d, fh, separators=(",", ":"), ensure_ascii=False)

    # Spatial index rows: [id, state, lat, lon, facility, features, cond]
    sp_path = "public/spatial-index.json"
    sp = json.load(open(sp_path))
    sp_fixed = sp_missing = 0
    for row in sp:
        src = raw.get(row[0])
        if src and src["lat"] is not None and src["lon"] is not None:
            row[2], row[3] = round(src["lat"], 4), round(src["lon"], 4)
            sp_fixed += 1
        else:
            sp_missing += 1
    json.dump(sp, open(sp_path, "w"), separators=(",", ":"), ensure_ascii=False)

    med_ratio = statistics.median(stats["ratios"]) if stats["ratios"] else 0
    moved = stats["dlat"]
    known = {}
    for bid in ["FL-900101", "MI-000000000002456", "LA-625230123900732", "CA-34 0003", "FL-150189"]:
        if bid in raw:
            r = raw[bid]
            known[bid] = {"lat": r["lat"], "lon": r["lon"], "lengthFt": r1(r["len"] * FT), "maxSpanFt": r1(r["span"] * FT)}

    report = [
        "# NBI data correction report",
        "",
        f"- Raw records read: {len(raw):,}",
        f"- Bridge records patched in data/: {stats['patched']:,} (unmatched ids: {stats['unmatched']:,})",
        f"- Spatial index rows corrected: {sp_fixed:,} (no raw coordinates: {sp_missing:,})",
        f"- Median new/old length ratio: {med_ratio:.3f} (expected 10.0)",
        f"- Latitude shift: median {statistics.median(moved):.4f}°, max {max(moved):.4f}°" if moved else "- Latitude shift: n/a",
        f"- National average length: {avg(lens_all)} ft",
        "",
        "## Known bridges after correction",
        "```json",
        json.dumps(known, indent=1),
        "```",
    ]
    open("NBI_FIX_REPORT.md", "w").write("\n".join(report) + "\n")
    print("\n".join(report))

    if not (9.8 <= med_ratio <= 10.2):
        sys.exit("FAIL: length ratio is not ~10, parsing assumption is wrong; nothing should be committed")
    if stats["patched"] < 20000:
        sys.exit("FAIL: too few records matched")


if __name__ == "__main__":
    main()
