#!/usr/bin/env python3
"""National figures for /us-bridge-statistics: data/stats.json.
  python3 scripts/build_stats.py <nbi zip> <extra zip>
Traffic follows the lane rule of the other lists (a count above 57,600 a lane is out)."""
import collections
import csv
import io
import json
import statistics
import sys
import zipfile

sys.path.insert(0, "scripts")
import nbi_common as C  # noqa: E402

R = C.load_records(sys.argv[1])
YEAR = C.P.DATA_YEAR
extra = {}
z = zipfile.ZipFile(sys.argv[2])
with z.open(z.namelist()[0]) as f:
    for r in csv.DictReader(io.TextIOWrapper(f, encoding="utf-8", errors="replace"), quotechar="'"):
        extra[r["STATE_CODE_001"].strip().zfill(2), r["STRUCTURE_NUMBER_008"].strip()] = (r["SERVICE_ON_042A"].strip(), r["SERVICE_UND_042B"].strip(), r["INSPECT_FREQ_MONTHS_091"].strip())

traffic = lambda b: b["adt"] if b["adt"] and b["adt"] < 999999 and (not b["lanesOn"] or b["adt"] <= 57600 * b["lanesOn"]) else 0  # noqa: E731
for b in R:
    b["t"] = traffic(b)
    b["x"] = extra.get((b["stateFips"], b["structureNumber"].strip()), ("", "", ""))
T = sum(b["t"] for b in R)


def row(bs):
    """[bridges, of them poor, closed, crossings a day, median year built, miles]"""
    y = [b["yearBuilt"] for b in bs if b["yearBuilt"]]
    return [len(bs), sum(b["conditionCategory"] == "poor" for b in bs), sum(b["status"] == "K" for b in bs), sum(b["t"] for b in bs), round(statistics.median(y)) if y else None, round(sum(b["lengthFt"] or 0 for b in bs) / 5280)]


def split(key, order=None):
    g = collections.defaultdict(list)
    for b in R:
        g[key(b)].append(b)
    ks = order or sorted(g, key=lambda k: -len(g[k]))
    return [[k, *row(g[k])] for k in ks if k is not None and k in g]


def owner(b):
    n = b["ownerName"] or ""
    if "Toll" in n:
        return "Toll authorities"
    if n in ("State Highway Agency", "State Park/Forest", "Other State"):
        return "States"
    if n == "County Highway Agency":
        return "Counties"
    if n in ("City/Municipal", "Town/Township", "Other Local"):
        return "Cities and towns"
    if b["owner"] == "60" or "62" <= b["owner"] <= "76":  # by code: names such as "TVA" say nothing of the government
        return "Federal agencies"
    return "Others and unknown"


def under(b):
    u = b["x"][1]
    return "water" if u in ("5", "6", "7", "8", "9") else "road" if u in ("1", "4") else "rail" if u == "2" else "other"


LEN = [("Under 50 feet", 0, 50), ("50 to 99 feet", 50, 100), ("100 to 499 feet", 100, 500), ("500 feet to a mile", 500, 5280), ("A mile and more", 5280, 1e9)]
ADT = [("Fewer than 100", 1, 100), ("100 to 999", 100, 1000), ("1,000 to 9,999", 1000, 10000), ("10,000 to 99,999", 10000, 100000), ("100,000 and more", 100000, 1e9)]
cls = lambda v, t: next((n for n, a, z in t if v is not None and a <= v < z), None)  # noqa: E731
area = collections.Counter()
over = collections.Counter()
for b in R:
    area[b["conditionCategory"]] += b["deckArea"] or 0
    over[b["conditionCategory"]] += b["t"]
A = sum(area.values())
Y = [b["yearBuilt"] for b in R if b["yearBuilt"]]
status = collections.Counter(b["status"].upper() for b in R)
freq = collections.Counter(b["x"][2] for b in R)
assert sum(b["x"][1] == "" for b in R) < 100, "the extra columns do not match the records"
cond = collections.Counter(b["conditionCategory"] for b in R)
top = sorted((b["t"] for b in R if b["t"]), reverse=True)
out = {
    "year": YEAR, "total": len(R), "good": cond["good"], "fair": cond["fair"], "poor": cond["poor"],
    "miles": round(sum(b["lengthFt"] or 0 for b in R) / 5280), "medianFt": round(statistics.median(b["lengthFt"] for b in R if b["lengthFt"])),
    "deckSqMi": round(A / 2589988.11), "area": {k: round(100 * area[k] / A, 1) for k in ("good", "fair", "poor")},
    "crossings": T, "crossed": {k: round(100 * over[k] / T, 1) for k in ("good", "fair", "poor")}, "overPoor": over["poor"], "trucks": round(sum(b["t"] * (b["truckPct"] or 0) / 100 for b in R)),
    "top1": round(100 * sum(top[: len(top) // 100]) / T), "medianAdt": round(statistics.median(top)),
    "age": round(YEAR - statistics.mean(Y)), "medianYear": round(statistics.median(Y)), "over50": sum(y <= YEAR - 50 for y in Y), "over100": sum(y <= YEAR - 100 for y in Y), "since2015": sum(y >= 2015 for y in Y), "perYear": round(sum(YEAR - 11 <= y <= YEAR - 2 for y in Y) / 10), "rebuilt": sum(1 for b in R if b["yearReconstructed"]),
    "poorOpen": sum(1 for b in R if b["conditionCategory"] == "poor" and b["status"] not in ("K", "E", "G")), "status": status,
    "posted": status["P"], "closed": status["K"], "toll": sum(b["toll"] == 1 for b in R), "tollRoad": sum(b["toll"] in (2, 4) for b in R), "oneLane": sum(b["lanesOn"] == 1 for b in R),
    "walk": sum(b["x"][0] == "5" for b in R), "under": collections.Counter(under(b) for b in R), "register": sum(b["historical"] == "1" for b in R),
    "scour": sum(b["scourCritical"] in ("0", "1", "2", "3") for b in R), "freq": {k: freq[k] for k in ("12", "24", "48")}, "poor12": round(100 * sum(b["x"][2] == "12" and b["conditionCategory"] == "poor" for b in R) / freq["12"]),
    "interstate60s": sum(b["routePrefixName"] == "Interstate" and b["yearBuilt"] is not None and 1960 <= b["yearBuilt"] < 1970 for b in R),
    "span1000": sum((b["maxSpanFt"] or 0) >= 1000 for b in R),
    "decades": [[d, *row([b for b in R if b["yearBuilt"] and (d <= b["yearBuilt"] < d + 10 or (d == 1890 and b["yearBuilt"] < 1900))])] for d in range(1890, 2030, 10)],
    "owners": split(owner, ["States", "Counties", "Cities and towns", "Toll authorities", "Federal agencies", "Others and unknown"]),
    "roads": split(lambda b: {"Interstate": "Interstates", "US Highway": "US highways", "State Highway": "State highways", "County Road": "County roads", "City Street": "City streets"}.get(b["routePrefixName"], "Other roads"), ["Interstates", "US highways", "State highways", "County roads", "City streets", "Other roads"]),
    "materials": split(lambda b: {"Prestressed Concrete": "Prestressed concrete", "Wood/Timber": "Wood", "Masonry": "Stone and brick"}.get(b["materialGroup"], b["materialGroup"] if b["materialGroup"] in ("Concrete", "Steel") else "Other")),
    "lengths": split(lambda b: cls(b["lengthFt"], LEN), [x[0] for x in LEN]),
    "volumes": split(lambda b: cls(b["t"], ADT), [x[0] for x in ADT]),
}
json.dump(out, open("data/stats.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
for k, v in out.items():
    print(k, v if len(str(v)) < 260 else str(v)[:900])
