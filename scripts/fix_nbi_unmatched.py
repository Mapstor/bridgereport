#!/usr/bin/env python3
"""Second pass after fix_nbi_units_coords.py: records the 2024 NTAD service did not
have (ids not found) keep the old values. Their dimensions are fixed exactly (x10);
their coordinates can't be recovered, so they are cleared (null) instead of left wrong,
and their rows are dropped from the spatial index used by Bridges Near Me.
Compares each file with the commit before the correction (git REF in argv[1])."""
import json, glob, subprocess, sys
REF = sys.argv[1]
DIM = ["lengthFt", "lengthM", "maxSpanFt", "maxSpanM", "deckWidthFt", "deckWidthM", "roadwayWidthM", "operatingRating", "inventoryRating"]

def old(path):
    r = subprocess.run(["git", "show", f"{REF}:{path}"], capture_output=True, text=True)
    return json.loads(r.stdout) if r.returncode == 0 and r.stdout else None

def index_old(o, acc):
    if isinstance(o, dict):
        if isinstance(o.get("id"), str):
            acc.setdefault(o["id"], o)
        for v in o.values(): index_old(v, acc)
    elif isinstance(o, list):
        for v in o: index_old(v, acc)

fixed = 0
unmatched_ids = set()
def walk(o, olds):
    global fixed
    if isinstance(o, dict):
        bid = o.get("id")
        if isinstance(bid, str) and bid in olds and ("lat" in o or "lengthFt" in o):
            ob = olds[bid]
            same = o.get("lat") == ob.get("lat") and o.get("lengthFt") == ob.get("lengthFt") and (o.get("lat") is not None or o.get("lengthFt") is not None)
            if same:
                for k in DIM:
                    if o.get(k):
                        o[k] = round(o[k] * 10, 1)
                if "lat" in o: o["lat"] = None
                if "lon" in o: o["lon"] = None
                fixed += 1
                unmatched_ids.add(bid)
        for v in o.values(): walk(v, olds)
    elif isinstance(o, list):
        for v in o: walk(v, olds)

for f in sorted(glob.glob("data/**/*.json", recursive=True)):
    o = old(f)
    if o is None: continue
    olds = {}; index_old(o, olds)
    d = json.load(open(f)); before = fixed
    walk(d, olds)
    if fixed != before:
        json.dump(d, open(f, "w"), separators=(",", ":"), ensure_ascii=False)

sp_old = {r[0]: r for r in old("public/spatial-index.json")}
sp = json.load(open("public/spatial-index.json"))
keep = [r for r in sp if not (r[0] in sp_old and sp_old[r[0]][2] == r[2] and sp_old[r[0]][3] == r[3])]
print(f"records fixed x10 and coordinates cleared: {fixed} ({len(unmatched_ids)} ids)")
print(f"spatial index: {len(sp):,} -> {len(keep):,} rows (dropped {len(sp)-len(keep):,} with uncorrectable coordinates)")
json.dump(keep, open("public/spatial-index.json", "w"), separators=(",", ":"), ensure_ascii=False)
with open("NBI_FIX_REPORT.md", "a") as fh:
    fh.write(f"\n## Second pass (records missing from the 2024 service)\n\n- Records fixed x10, coordinates cleared: {fixed} ({len(unmatched_ids)} ids)\n- Spatial index rows dropped: {len(sp)-len(keep):,} of {len(sp):,}\n")
