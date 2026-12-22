#!/usr/bin/env bash
# Names, cities and bridge records, in the order they depend on each other. Run from the repo root
# after refresh_nbi.sh, or on its own after changing data/curated.
#   scripts/build_site_data.sh <nbi zip> <checkout of branch ci/geo-sources> [<zip of branch ci/nbi-2025-extra>]
set -euo pipefail
ZIP="$1"; GEO="$2"; EXTRA="${3:-}"
TMP=$(mktemp -d); unzip -o -q "$GEO"/cb_*_us_place_500k.zip -d "$TMP"
python3 scripts/build_names.py "$GEO" "$ZIP" | tail -1
python3 scripts/build_covered.py "$ZIP" "$GEO" | tail -4 | cut -c1-200
python3 scripts/build_full_rankings.py "$ZIP" | tail -1  # again: the lists take names and corrected years
rm -f nbi_candidates.json.gz
rm -rf data/cities
python3 scripts/build_cities.py "$ZIP" "$TMP" "$(ls "$GEO"/sub-est*.csv | head -1)" | cut -c1-200
python3 scripts/build_records.py "$ZIP"
python3 scripts/build_state_lists.py "$ZIP" | tail -1
python3 scripts/build_near.py "$ZIP" "$GEO" | tail -2 | cut -c1-120
# item 92A (fracture critical) is only in the extra columns: branch ci/nbi-2025-extra
[ -n "$EXTRA" ] && python3 scripts/build_topics.py "$ZIP" "$GEO" "$EXTRA" | tail -2 | cut -c1-200
rm -rf "$TMP"
