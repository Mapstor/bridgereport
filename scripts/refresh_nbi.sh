#!/usr/bin/env bash
# Rebuild every data file of the site from one NBI release. Run from the repo root.
#   scripts/refresh_nbi.sh <raw zip from fetch_nbi_ntad.py> <git ref of the previous release's data> <checkout of branch ci/geo-sources>
# The zip comes from the nbi-2025-raw workflow (branch ci/nbi-2025-raw); for a new release,
# copy that workflow and set NBI_YEAR. See DEVLOG §4 before running.
set -euo pipefail
ZIP="$1"; PREV="$2"; GEO="$3"
export NBI_YEAR="${NBI_YEAR:-2025}"
TMP=$(mktemp -d); unzip -o -q "$ZIP" -d "$TMP"; RAW=$(find "$TMP" -maxdepth 1 \( -name "*.txt" -o -name "*.csv" \) | head -1)
ln -sf "$RAW" nbi_raw.csv
rm -rf data/counties
python3 process_nbi.py | grep -v "Processed"
python3 scripts/build_full_rankings.py "$ZIP" | grep -v "^adt "
python3 scripts/build_spatial_index.py
python3 scripts/carry_pages.py "$PREV" "$ZIP"
python3 scripts/render_ink_maps.py | tail -1
scripts/build_site_data.sh "$ZIP" "$GEO"
rm -rf "$TMP" nbi_raw.csv nbi_candidates.json.gz
