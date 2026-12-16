#!/usr/bin/env python3
"""Port of scripts/generate-spatial-index.ts: every bridge with a position, from data/counties,
as rows [id, state, lat, lon, facility, features, cond] in public/spatial-index.json
(cond 0 poor, 1 fair, 2 good, -1 unrated). Run from the repo root after process_nbi.py."""
import glob
import json
import os

COND = {"poor": 0, "fair": 1, "good": 2}


def trunc(s, n=30):
    s = s or "Unknown"
    return s if len(s) <= n else s[: n - 1] + "…"


rows, skipped = [], 0
for state in sorted(os.listdir("data/counties")):
    for f in sorted(glob.glob(f"data/counties/{state}/*.json")):
        for b in json.load(open(f)).get("bridges", []):
            if not b.get("lat") or not b.get("lon"):
                skipped += 1
                continue
            rows.append([b["id"], state, round(b["lat"], 4), round(b["lon"], 4), trunc(b.get("facilityCarried")),
                         trunc(b.get("featuresIntersected")), COND.get(b.get("conditionCategory"), -1)])
json.dump(rows, open("public/spatial-index.json", "w"), separators=(",", ":"), ensure_ascii=False)
print(f"spatial index: {len(rows):,} rows, {skipped:,} without a position")
