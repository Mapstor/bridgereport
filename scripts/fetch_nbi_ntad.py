#!/usr/bin/env python3
"""
Download the NBI fields the correction needs from the BTS NTAD feature service
(National Bridge Inventory as served now: the 2025 release, data as of June 20, 2025,
624,193 records; it was not the 2024 release, as this note first said) and write them as a delimited file inside a zip, in the same
shape as FHWA's delimited download, for scripts/fix_nbi_units_coords.py.

FHWA's own site refuses connections from GitHub's runners; BTS serves the
same records through ArcGIS Online.

Usage: python3 scripts/fetch_nbi_ntad.py out.zip
"""
import csv
import io
import json
import sys
import time
import urllib.parse
import urllib.request
import zipfile
from concurrent.futures import ThreadPoolExecutor

LAYER = "https://services.arcgis.com/xOi1kZaI0eWDREZv/arcgis/rest/services/NTAD_National_Bridge_Inventory/FeatureServer/0"
NEED = ["STATE_CODE_001", "STRUCTURE_NUMBER_008", "PLACE_CODE_004", "LAT_016", "LONG_017",
        "MAX_SPAN_LEN_MT_048", "STRUCTURE_LEN_MT_049", "DECK_WIDTH_MT_052",
        "ROADWAY_WIDTH_MT_051", "OPERATING_RATING_064", "INVENTORY_RATING_066"]
# More fields for other jobs (e.g. scripts/build_full_rankings.py): NBI_EXTRA=FIELD_A,FIELD_B
NEED += [f.strip().upper() for f in __import__("os").environ.get("NBI_EXTRA", "").split(",") if f.strip()]
NEED = list(dict.fromkeys(NEED))  # extras may repeat the base fields


def get(url, params, tries=6):
    q = url + "?" + urllib.parse.urlencode(params)
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(q, headers={"User-Agent": "bridgereport-data-fix"}), timeout=120) as r:
                d = json.load(r)
            if "error" in d:
                raise RuntimeError(d["error"])
            return d
        except Exception as e:  # noqa: BLE001
            if i == tries - 1:
                raise
            print("retry", i + 1, str(e)[:200])
            time.sleep(3 * (i + 1))


def main():
    out = sys.argv[1]
    info = get(LAYER, {"f": "json"})
    fields = {f["name"].upper(): f["name"] for f in info["fields"]}
    missing = [n for n in NEED if n not in fields]
    if missing:
        sys.exit(f"service lacks {missing}; it has {sorted(fields)}")
    page = min(int(info.get("maxRecordCount", 2000)), 2000)
    total = get(LAYER + "/query", {"where": "1=1", "returnCountOnly": "true", "f": "json"})["count"]
    oid = info.get("objectIdField", "OBJECTID")
    print(f"service: {info.get('name')} | records: {total:,} | page size: {page}")

    out_fields = ",".join(fields[n] for n in NEED)

    def fetch(offset):
        d = get(LAYER + "/query", {
            "where": "1=1", "outFields": out_fields, "returnGeometry": "false",
            "orderByFields": oid, "resultOffset": offset, "resultRecordCount": page, "f": "json",
        })
        return [f["attributes"] for f in d.get("features", [])]

    rows = []
    with ThreadPoolExecutor(max_workers=8) as ex:
        for i, chunk in enumerate(ex.map(fetch, range(0, total, page))):
            rows.extend(chunk)
            if i % 50 == 0:
                print(f"  {len(rows):,} / {total:,}")
    print(f"fetched {len(rows):,} rows")
    if len(rows) < 0.99 * total:
        sys.exit("FAIL: incomplete download")

    def cell(v):
        if v is None:
            return ""
        if isinstance(v, float) and v.is_integer() and False:
            return str(int(v))
        return str(v)

    buf = io.StringIO()
    w = csv.writer(buf, delimiter=",", quotechar="'")
    w.writerow(NEED)
    for a in rows:
        rec = []
        for n in NEED:
            v = a.get(fields[n])
            if n == "STATE_CODE_001" and v not in (None, ""):
                v = str(int(float(v))).zfill(2)
            rec.append(cell(v))
        w.writerow(rec)
    print("first rows:", buf.getvalue().splitlines()[:4])
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("NTAD_NBI_2024_selected_fields.txt", buf.getvalue())


if __name__ == "__main__":
    main()
