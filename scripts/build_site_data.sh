#!/usr/bin/env bash
# Names, cities and bridge records, in the order they depend on each other. Run from the repo root
# after refresh_nbi.sh, or on its own after changing data/curated.
#   scripts/build_site_data.sh <nbi zip> <checkout of branch ci/geo-sources> [<zip of branch ci/nbi-2025-extra>] [<map lines>]
set -euo pipefail
ZIP="$1"; GEO="$2"; EXTRA="${3:-}"; RIVERS="${4:-}"
TMP=$(mktemp -d); unzip -o -q "$GEO"/cb_*_us_place_500k.zip -d "$TMP"
# counties and positions that cannot be right: us-atlas counties-10m.json in the folder of the map lines; pip install shapely
[ -n "$RIVERS" ] && [ -f "$RIVERS/counties-10m.json" ] && python3 scripts/build_filed_wrong.py "$ZIP" "$RIVERS/counties-10m.json"
python3 scripts/build_names.py "$GEO" "$ZIP" | tail -1
python3 scripts/build_covered.py "$ZIP" "$GEO" | tail -4 | cut -c1-200
python3 scripts/build_full_rankings.py "$ZIP" | tail -1  # again: the lists take names and corrected years
rm -f nbi_candidates.json.gz
rm -rf data/cities
python3 scripts/build_cities.py "$ZIP" "$TMP" "$(ls "$GEO"/sub-est*.csv | head -1)" | cut -c1-200
python3 scripts/build_records.py "$ZIP"
python3 scripts/build_state_lists.py "$ZIP" | tail -1
python3 scripts/build_near.py "$ZIP" "$GEO" | tail -2 | cut -c1-120
python3 scripts/build_famous.py "$ZIP" "$GEO" ${EXTRA:+"$EXTRA"} | tail -1 | cut -c1-200
# item 92A (fracture critical) is only in the extra columns: branch ci/nbi-2025-extra
[ -n "$EXTRA" ] && python3 scripts/build_topics.py "$ZIP" "$GEO" "$EXTRA" | tail -2 | cut -c1-200
# national counts for /us-bridge-statistics
[ -n "$EXTRA" ] && python3 scripts/build_stats.py "$ZIP" "$EXTRA" | tail -1 | cut -c1-200
# the pages about one bridge type, and their dot maps (needs: pip install cairocffi pillow)
python3 scripts/build_types.py "$ZIP" "$GEO" | tail -1 | cut -c1-200
# trestles and viaducts, the two kinds that the inventory has no code for
python3 scripts/build_trestles.py "$ZIP" | tail -1 | cut -c1-200
# phone versions of the maps (render_ink_maps.py runs in refresh_nbi.sh, before this)
python3 scripts/small_maps.py
# roads people drive for their bridges (Florida Keys, Oregon coast, Big Sur)
[ -n "$RIVERS" ] && python3 scripts/build_roads.py "$ZIP" "$RIVERS" "$(ls "$TMP"/cb_*_us_place_500k.shp | head -1)" | tail -3
# river lines: ne_10m_rivers_* unzipped (branch ci/geo-sources) and us-atlas states-10m.json (npm) in one folder
[ -n "$RIVERS" ] && python3 scripts/build_rivers.py "$ZIP" "$GEO" "$RIVERS" | tail -1 | cut -c1-200
# covered bridge drives: counties-10m.json (npm us-atlas) and ne_10m_roads_north_america (github nvkelso/natural-earth-vector,
# 10m_cultural) in the same folder; pip install shapely pyshp
[ -n "$RIVERS" ] && [ -f "$RIVERS/counties-10m.json" ] && python3 scripts/build_covered_drives.py "$RIVERS/counties-10m.json" "$RIVERS/ne_10m_roads_north_america/ne_10m_roads_north_america.shp" "$RIVERS" | tail -1
rm -rf "$TMP"
