#!/usr/bin/env bash
# Rebuild every data file of the site from one NBI release. Run from the repo root.
#   scripts/refresh_nbi.sh <raw zip from fetch_nbi_ntad.py> <git ref of the previous release's data>
# The zip comes from the nbi-2025-raw workflow (branch ci/nbi-2025-raw); for a new release,
# copy that workflow and set NBI_YEAR. See DEVLOG §4 before running.
set -euo pipefail
ZIP="$1"; PREV="$2"
export NBI_YEAR="${NBI_YEAR:-2025}"
TMP=$(mktemp -d); unzip -o -q "$ZIP" -d "$TMP"; RAW=$(find "$TMP" -maxdepth 1 \( -name "*.txt" -o -name "*.csv" \) | head -1)
ln -sf "$RAW" nbi_raw.csv
rm -rf data/bridges data/counties data/cities
python3 process_nbi.py | grep -v "Processed"
python3 scripts/build_full_rankings.py "$ZIP" | grep -v "^adt "
python3 scripts/carry_pages.py "$PREV" nbi_raw.csv
python3 scripts/build_spatial_index.py
for f in data/cities-index/*.json; do s=$(basename "$f" .json); [ -f "data/states/$s.json" ] || rm -v "$f"; done
node scripts/build-cities-index.js | tail -1
python3 scripts/render_ink_maps.py | tail -1
python3 scripts/build_page_ids.py
rm -f nbi_candidates.json.gz
