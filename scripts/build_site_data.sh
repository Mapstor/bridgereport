#!/usr/bin/env bash
# Names, cities and bridge records, in the order they depend on each other. Run from the repo root
# after refresh_nbi.sh, or on its own after changing data/curated.
#   scripts/build_site_data.sh <nbi zip> <checkout of branch ci/geo-sources>
set -euo pipefail
ZIP="$1"; GEO="$2"
TMP=$(mktemp -d); unzip -o -q "$GEO"/cb_*_us_place_500k.zip -d "$TMP"
python3 scripts/build_names.py "$GEO" "$ZIP" | tail -1
python3 scripts/build_covered.py "$ZIP" "$GEO" | tail -3
rm -rf data/cities
python3 scripts/build_cities.py "$ZIP" "$TMP" "$(ls "$GEO"/sub-est*.csv | head -1)" | cut -c1-200
python3 scripts/build_records.py "$ZIP"
python3 scripts/build_state_lists.py "$ZIP" | tail -1
python3 scripts/build_near.py "$ZIP" "$GEO" | tail -2 | cut -c1-120
rm -rf "$TMP"
