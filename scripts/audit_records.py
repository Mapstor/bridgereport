#!/usr/bin/env python3
"""Holds every published field of every bridge page (data/records/*.json) against the federal file,
with a reading of its own: nothing here comes from process_nbi.py except the state codes, so a slip
there shows up. Run after every refresh; anything printed under "differs" needs a reason.
  python3 scripts/audit_records.py <NTAD text file>
Known reasons: years, positions and a county set right by hand (scripts/nbi_common.py, the covered
bridge sources), HTML entities unescaped, inspections dated 2093-2099 read as 1993-1999, one number
filed twice in Virginia (VA-000000000001826)."""
import collections
import csv
import glob
import html
import json
import sys

sys.path.insert(0, ".")
from process_nbi import FIPS_TO_STATE  # noqa: E402

csv.field_size_limit(10 ** 9)
NUMBERS = {"yearBuilt": "YEAR_BUILT_027", "yearReconstructed": "YEAR_RECONSTRUCTED_106", "lengthM": "STRUCTURE_LEN_MT_049", "maxSpanM": "MAX_SPAN_LEN_MT_048",
           "deckWidthM": "DECK_WIDTH_MT_052", "roadwayWidthM": "ROADWAY_WIDTH_MT_051", "lanesOn": "TRAFFIC_LANES_ON_028A", "lanesUnder": "TRAFFIC_LANES_UND_028B",
           "adt": "ADT_029", "adtYear": "YEAR_ADT_030", "truckPct": "PERCENT_ADT_TRUCK_109", "futureAdt": "FUTURE_ADT_114", "operatingRating": "OPERATING_RATING_064",
           "inventoryRating": "INVENTORY_RATING_066", "detourKm": "DETOUR_KILOS_019", "deckArea": "DECK_AREA"}
CODES = {"deckCondition": "DECK_COND_058", "superstructureCondition": "SUPERSTRUCTURE_COND_059", "substructureCondition": "SUBSTRUCTURE_COND_060",
         "culvertCondition": "CULVERT_COND_062", "channelCondition": "CHANNEL_COND_061", "scourCritical": "SCOUR_CRITICAL_113", "status": "OPEN_CLOSED_POSTED_041",
         "historical": "HISTORY_037", "owner": "OWNER_022", "material": "STRUCTURE_KIND_043A", "designType": "STRUCTURE_TYPE_043B", "routePrefix": "ROUTE_PREFIX_005B",
         "routeNumber": "ROUTE_NUMBER_005D", "facilityCarried": "FACILITY_CARRIED_007", "featuresIntersected": "FEATURES_DESC_006A", "location": "LOCATION_009",
         "countyFips": "COUNTY_CODE_003"}
PADDED = {"owner", "material", "designType", "routePrefix", "routeNumber", "countyFips"}  # leading zeros are padding
RATED = ("DECK_COND_058", "SUPERSTRUCTURE_COND_059", "SUBSTRUCTURE_COND_060", "CULVERT_COND_062")

# every code needs its meaning on the pages: tolls coded 4 and 5 stood there as "No", Army and Air Force
# bridges as "Unknown" until 2026-12-22. The words for tolls, scour, status and registers are in lib/.
_codes = json.load(open("data/meta/all_codes.json"))
TABLES = {"owner": (_codes["owners"], "OWNER_022", 2), "material": (_codes["materials"], "STRUCTURE_KIND_043A", 1), "design": (_codes["designs"], "STRUCTURE_TYPE_043B", 2),
          "route prefix": (_codes["routePrefix"], "ROUTE_PREFIX_005B", 1), "register": (set("12345"), "HISTORY_037", 1), "status": (set("ABDEGKPR"), "OPEN_CLOSED_POSTED_041", 1),
          "scour": (set("NUT0123456789"), "SCOUR_CRITICAL_113", 1), "toll": (set("12345"), "TOLL_020", 1)}
unknown = {name: collections.Counter() for name in TABLES}

rows, fields = {}, []
for path in glob.glob("data/records/*.json"):
    d = json.load(open(path, encoding="utf-8"))
    fields = d["fields"]
    rows.update(d["records"])
at = {f: i for i, f in enumerate(fields)}
same, empty, differs, shown = (collections.Counter() for _ in range(4))
examples = collections.defaultdict(list)


def number(text):
    try:
        return float(text)
    except ValueError:
        return None


def degrees(text):
    text = text.strip()
    if not text.isdigit() or int(text) == 0:
        return None
    text = text.zfill(9)
    return int(text[:3]) + int(text[3:5]) / 60 + int(text[5:]) / 100 / 3600


def hold(key, field, ours, theirs, close=0.051):
    if ours in (None, "") and theirs in (None, "", 0, "N", "0"):
        empty[field] += 1  # left out because the file says nothing, zero or "not applicable"
    elif ours == theirs or (isinstance(ours, (int, float)) and isinstance(theirs, float) and abs(ours - theirs) <= close):
        same[field] += 1
    else:
        differs[field] += 1
        if len(examples[field]) < 5:
            examples[field].append((key, ours, theirs))


with open(sys.argv[1], encoding="latin-1", newline="") as fh:
    for r in csv.DictReader(fh, quoting=csv.QUOTE_NONE):
        st = FIPS_TO_STATE[r["STATE_CODE_001"].zfill(2)]
        key = f"{st if isinstance(st, str) else st[0]}-{r['STRUCTURE_NUMBER_008'].strip()}"
        v = rows.get(key)
        if v is None:
            continue
        shown["records"] += 1

        def ours(f):
            return v[at[f]] if at[f] < len(v) else None

        for f, col in NUMBERS.items():
            hold(key, f, ours(f), number(r[col]))
        for f, col in CODES.items():
            a, b = ours(f), r[col].strip()
            a = "" if a is None else str(a)
            if f in PADDED:
                a, b = a.lstrip("0"), b.lstrip("0")
            hold(key, f, a, html.unescape(b))
        seen = r["DATE_OF_INSPECT_090"].strip().zfill(4)
        hold(key, "inspect", ours("inspect"), f"20{seen[2:]}-{seen[:2]}" if seen.strip("0") else None)
        hold(key, "toll", ours("toll"), int(r["TOLL_020"]) if r["TOLL_020"].strip() in ("1", "2", "3", "4", "5") else None)
        for name, (table, col, width) in TABLES.items():
            code = html.unescape(r[col].strip())
            if code and code.zfill(width) not in table:
                unknown[name][code] += 1
        scores = [int(r[c]) for c in RATED if r[c].strip().isdigit()]
        hold(key, "lowestRating", ours("lowestRating"), min(scores) if scores else None)
        lat, lon = degrees(r["LAT_016"]), degrees(r["LONG_017"])
        if lat and lon and ours("lat") is not None:
            hold(key, "position", round(ours("lat"), 3), round(lat, 3), 0.0011)
            hold(key, "position", round(abs(ours("lon")), 3), round(lon, 3), 0.0011)

print(shown["records"], "records held against the file")
for name, c in unknown.items():
    if c:
        print(f"codes of {name} that no table explains:", dict(c))
for f in sorted(set(same) | set(differs)):
    print(f"{f:26} same {same[f]:6}  left out {empty[f]:6}  differs {differs[f]:4}", *examples[f][:3] if differs[f] else [])
