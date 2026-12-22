# DEVLOG — bridgereport.org
> Handoff file. Read §0–§5 and the last 10 entries of §6 before any work. Rules: devlog skill (.claude/skills/devlog/SKILL.md).

## §0 Resume here
_last update: 2026-12-22 · BRG-039_
- Step: all pages in look D, live 2026-12-15 (PR #4 + PR #5) · canvas https://claude.ai/artifact/68mYSCtbJbEdmwHyzbD36e (boards D + D-phone)
- Phase: live; SEO work in three waves (owner 2026-12-21: "everything … superb rankings")
- Last confirmed: BRG-037 — wave 4, bridges by river (PR #16) — live 2026-12-22
- In flight: BRG-038 SEOWAVE5 (famous and tallest bridges) and BRG-039 SEOWAVE6 (type pages, covered bridge tours), together on branch claude/seo-wave6: preview run, then merge and live check
- Next action: after the merge: bridge statistics page, floating bridges and viaducts, a search in the header, scariest bridges with a stated method · 2026-12-28 GA4 check (owner OK 2026-12-21, scheduled task): bot share after the firewall, clean-window date · resubmit in Search Console and Bing plus IndexNow only when the last wave is live (D-06)
- Waiting on owner (Raptive): apply about 2027-01-15 if GA4 is clean. Done: firewall CN/SG/HK deny 2026-12-21; owner read the 30 review pages 2026-12-17; mailbox confirmed 2026-12-16; Terms law = Slovenia 2026-12-16
- Open questions: headshot for the About page (byline added in text, no photo yet)? · project folder / box / port on the Macs?

## §1 Site card
- Domain · status · Raptive: www.bridgereport.org · live · not live (components/ads gated by NEXT_PUBLIC_ADS_ENABLED; no ads served)
- Owner (pushes, runs account steps) · machine: Marko Visic · ?
- Author (byline · credentials · sameAs): ? (currently "BridgeReport.org")
- Repo origin · branch: github.com/Mapstor/bridgereport · main
- Project folder · box project · preview port: ? · ? · ?
- Stack · Node: Next.js 15 App Router, TypeScript, Tailwind 3, Leaflet/react-leaflet · Node 24.x on Vercel
- Commands: dev `npm run dev` · build `npm run build` (8 GB heap) · lint `npm run lint` · cross-browser smoke `tests/browser-check.mjs` (GitHub Actions on branch ci/browser-check, against production) · look D check `tests/lookd-check.mjs` (Actions on push to preview/**, dev server in the runner; shots force-pushed to branch ci/lookd-shots; quick local run with only Chrome: LOCAL_CHROME=/usr/bin/google-chrome ONLY=covered) · search plumbing `tests/seo-check.mjs <base> 5`
- Deploy: Vercel project bridgereport (prj_v0cY8tpfQvrUI3teOMpMg3dxJqIK), team marko-visics-projects, auto-deploy from main; previews SSO-protected
- Analytics / Search Console / Bing / Clarity: GA4 G-X717PR12L8 (property 531399892) · GSC URL-prefix https://www.bridgereport.org/ on moving.data.systems · Bing verified 2026-12-14 (meta tag; codes in app/layout.tsx + public/BingSiteAuth.xml), sitemap-index.xml submitted to Bing and GSC 2026-12-14 · Clarity project zsvcwas3lp, custom tags browser_lang / english
- Data sources: FHWA NBI 2025 via BTS NTAD (branch ci/nbi-2025-raw; more columns — clearances, fracture critical, navigation — on ci/nbi-2025-extra) · Wikidata CC0, USGS GNIS 2021, Census places/population/ZIP gazetteer, NPS National Register, Natural Earth (branch ci/geo-sources) · covered bridge lists (ci/covered-sources, facts only)
- Key paths: app/ routes · components/look/* (look D kit) · lib/names.ts, lib/labels.ts, lib/record-rows.ts (what a bridge is called) · lib/cities.ts, lib/state-lists.ts, lib/covered.ts, lib/near.ts (finder), lib/bridge-types.ts · data/records (every bridge with a page), data/cities, data/state-lists, data/rankings, data/covered.json, data/curated (hand-checked facts with sources) · scripts/build_site_data.sh · lib/inkmap.ts + public/maps/*.webp · public/spatial-index.json (617,615 rows) · app/api/bridges/nearby
- Skills in repo: .claude/skills/devlog
- Design system: DESIGN.md · PRODUCT.md (look D, picked 2026-12-14)
- Other plans / ledgers: PROJECT_SPEC.md · CC_PROMPTS.md · NBI_FIX_REPORT.md
- Prompt code: BRG

## §2 Decisions in force
- D-01 · 2026-12-14 · Look D: B's elevation sheet + A's drive (car + rolling odometer) + C's dot map and Louisiana close-up — owner's pick on the canvas; replaces any older brief
- D-02 · 2026-12-14 · Homepage choropleth has no raster basemap — CARTO keyless tiles carry an "API KEY REQUIRED" watermark; the states carry the picture alone
- D-03 · 2026-12-14 · NBI corrections come from the BTS NTAD feature service — fhwa.dot.gov refuses GitHub Actions/cloud IPs. Corrected 2026-12-16: NTAD serves the 2025 release (data as of 2025-06-20, 624,193 records), not 2024
- D-04 · 2026-12-14 · Records missing from the source keep exact x10 dimensions but get null coordinates and leave the near-me index — a blank beats a point ~100 mi off
- D-05 · 2026-12-14 · Sitemap lastmod = CONTENT_LASTMOD in lib/lastmod.ts, bumped only on real content change — request-time "today" taught Google to ignore it
- D-06 · portfolio rule · Bing/GSC resubmission only at the site's finishing line (owner made an exception on 2026-12-14: verify + first sitemap-index submit now)
- D-07 · 2026-12-14 · Every-bridge maps are pre-rendered WebP (scripts/render_ink_maps.py), poor layer separate and swept in by CSS — 617K points can't be SVG or Leaflet markers
- D-08 · 2026-12-14 · Near Me links only bridges with a page (hasPage from the API) — most short bridges have no record page
- D-09 · 2026-12-14 · Ranking pages say what they cover instead of implying more than the data holds
- D-10 · 2026-12-15 · Traffic, oldest, historic and worst-condition lists come from all 624,193 NBI records (scripts/build_full_rankings.py via .github/workflows/nbi-rankings.yml); longest_span unchanged (every span ≥563 ft was already in it)
- D-11 · 2026-12-15 · Plausibility rules, stated on the pages: ADT 999999 out; ADT above 57,600 a lane (HCM base capacity 2,400/h × 24) out; year built before the material (steel/concrete <1870, prestressed <1940) out of oldest/historic
- D-13 · 2026-12-16 · Every page names the release it reads (DataSourceFooter release prop, TitleBlock source; default 2025)
- D-14 · 2026-12-16 · Whole site on the 2025 release (BTS NTAD, 624,193); Guam has no pages (did not submit 2025)
- D-21 · 2026-12-21 · Sitemaps name only pages worth a crawl: core, states, cities with 25+ bridges, about 5,900 bridges (data/meta/sitemap-bridges.json, built by build_page_ids.py) — Google fetched ~50 pages a day and had 2,220 of 37,400 addresses indexed; the other pages stay live and linked
- D-22 · 2026-12-21 · Claude may merge its own SEO pull requests once the cross-browser check passes, then checks the live site (owner, question card)
- D-20 · 2026-12-21 · Firewall: custom rule "countries" denies CN, SG and HK (owner's portfolio standard, same as countyatlas); set in the Vercel dashboard because the Vercel connector has no firewall write access
- D-19 · 2026-12-21 · One URL per bridge: /bridge/<state lower>/<STATE-id>; ids without the state prefix, a lower-case prefix or an upper-case state segment 308 to it (they answered 200 with a self canonical, and Google sends visitors to them)
- D-18 · 2026-12-17 · GA4 and Clarity load only on www.bridgereport.org and bridgereport.org; lookd-check aborts analytics requests — localhost CI runs were counted as 848 US users (Dec 14–16) and production CI runs as more
- D-16 · 2026-12-16 · Terms governed by Slovenian law, court in Maribor, consumer protections of the user's country kept (owner's decision; operator is Moving Data Systems d.o.o.)
- D-17 · 2026-12-16 · Bridge pages of well-known bridges use the common name from data/curated (longest crossings, longest spans, historic names) in H1, title, schema and FAQ; the lede says how the inventory files it
- D-15 · 2026-12-16 · Bridge URLs survive releases (scripts/carry_pages.py): a bridge that had a page and is still in the inventory keeps it (data/meta/retained.json); one that left gets a 308 to its replacement when one is clear (new structure, same county + feature, same road or built in the last 10 years; data/meta/redirects.json), else 404
- D-23 · 2026-12-22 · Names come from Wikidata and GNIS, matched to records on evidence (build_names.py); data/curated wins. A covered bridge's name goes only to the record that is that bridge (nbi_common.covered_itself), never to the road bridge beside it
- D-24 · 2026-12-21 · Cities by position in Census place limits, not NBI item 4; clean slugs (/city/tx/houston), old ones 308; a page needs 2+ bridges, the sitemap 25+
- D-25 · 2026-12-21 · "Longest" counts whole crossings: twin spans, approaches and the same bridge filed by two states are one; the bridge over water leads over an elevated road
- D-26 · 2026-12-21 · Main spans that are really totals or tunnels are dropped (plausible_span); a corrected span needs a source in data/curated/span-facts.json
- D-27 · 2026-12-21 · 1800, 1850 and 1900 are stand-ins for "unknown": out of the oldest lists unless the bridge is named or on the Register; impossible traffic counts are listed in rankings meta and never shown
- D-28 · 2026-12-22 · Covered bridges = Wikidata + National Register + state lists joined to the inventory (scripts/build_covered.py); the "timber truss" proxy is retired (it held about 65 uncovered bridges and missed 130)
- D-29 · 2026-12-21 · /rankings answers "number of bridges by state"; condition by state stays in its table
- D-30 · 2026-12-22 · A state gets a covered-bridge page from 3 bridges up; the others stand in the national list and their address 308s there
- D-31 · 2026-12-22 · Finder: "well known" ranks by Wikipedia editions, Register listing, design, length and distance; positions are rounded to 0.01° before they leave the browser, only a typed place goes into the address
- D-32 · 2026-12-22 · A year from a better source replaces the filed one everywhere (data/meta/years.json, from build_covered.py); the record page shows both
- D-33 · 2026-12-22 · River pages: only the twelve rivers people search for whose main channel has a line in Natural Earth; a crossing = one public road bridge over the main channel, twin spans and both banks' records merged, listed source to mouth. Hand corrections live in data/curated/rivers.json, each checked against record text, position and the state lines. East River has no line data, left out
- D-34 · 2026-12-22 · A record on one of the twelve rivers names that river on every page (lib/labels.ts reads data/meta/river-of.json), whatever the filed crossing says ("MISS R; RR; STRS")
- D-35 · 2026-12-22 · A famous bridge has one page, /famous-bridges/<slug>, for all its records (twins, decks, both banks); the record addresses 308 there through bridgePath. Owners' figures win over the inventory and every figure names its source; a height only appears when an owner, builder or public body publishes it. The list is curated (data/curated/famous.json), never generated from a pattern — why: the names carry most of the search demand (Brooklyn Bridge 673,000 a month) and a record page per deck split it
- D-36 · 2026-12-22 · High bridges: no imagery or wording about falling or jumping, and no walking access noted for gorge bridges except Bridge Day at New River Gorge
- D-37 · 2026-12-22 · Type pages count whole bridges (twins and both banks once) and add the ones the inventory misses (span-facts "unfiled": Ambassador, Gordie Howe, new Harbor Bridge); /types-of-bridges keeps counting records, for the shares
- D-38 · 2026-12-22 · A county gets a covered bridge tour from 5 bridges up. The order is the shortest straight line past all; no road distances or driving times are claimed. "Not in the road inventory" is not "closed to cars" (Cedar Bridge, Madison County)
- D-12 · 2026-12-15 · Worst-condition list carries item 41 status; maps and the homepage table show only bridges still carrying traffic (A B D P R) — most rated 0–1 are closed (K) or bypassed by a temporary bridge (E)

## §3 Rejected — don't re-propose
- 2026-12-14 · Looks A, B, C as whole looks — owner took B's sheet with A's drive and C's map

## §4 Gotchas & hard rules
- Data pipeline: scripts/refresh_nbi.sh <raw zip> <git ref of the previous data> (process_nbi.py → build_full_rankings.py → carry_pages.py → build_spatial_index.py → render_ink_maps.py), then scripts/build_site_data.sh <raw zip> <ci/geo-sources checkout> <ci/nbi-2025-extra zip> <river lines: ci/geo-sources rivers folder> (names → covered → rankings → cities → records → state lists → near → topics → rivers, ~10 min); the second alone after any change in data/curated. Superseded, do not run: fix_nbi_units_coords.py, fix_nbi_unmatched.py, filter-bridges.js, generate-covered-bridges.ts, generate-spatial-index.ts
- process_nbi.py (fixed 2026-12-16): SSss seconds, metres not tenths, years ≤1800 kept, ADT 999999 out of averages, oldestYear by the material rule, newestYear ≤ NBI_YEAR; full pages = length ≥ 500 ft or covered (wood truss/arch)
- next build fetches Google Fonts; where they are blocked, set NEXT_FONT_GOOGLE_MOCKED_RESPONSES to a file that serves npm Barlow files
- data/bridges is gone: a page reads data/records/<ST>.json; next.config.ts outputFileTracingIncludes must name every data file a route reads, or the page 500s on Vercel only
- Wikidata positions of small bridges can be 10+ miles off and a few hold a neighbour's; data/curated/covered.json "at" overrides them
- Never fetch public/spatial-index.json in the browser (44 MB) — use /api/bridges/nearby
- Rankings JSON are static top-N lists — after any data patch, re-sort and drop outliers (culverts, floating bridges)
- Vercel runtime logs keep 1 day on Pro; previews are SSO-protected, so CI browser checks run against production
- Load ratings are metric tonnes in NBI; bridge pages now say metric tons with US tons alongside
- Rankings: rebuild with `python3 scripts/build_full_rankings.py nbi_candidates.json.gz` (branch ci/nbi-candidates holds the file) then scripts/build_page_ids.py; a full refetch is the nbi-rankings workflow (push to data/full-rankings or dispatch)
- NTAD field names differ from the coding guide: lanes = TRAFFIC_LANES_ON_028A; a few states file HTML entities (&amp;) in text fields — the build unescapes
- NBI ADT tops stay suspect after the lane rule (I-80 Berkeley/Emeryville 531,000–550,000 on 10–14 lanes) — never headline the #1 count; the hero stays I-405 over Pico/Exposition
- Year built 1850 is filed far more than 1849/1851 (104 vs 9/3 inventory-wide) — treat round years as possibly estimated
- After any change to public/spatial-index.json re-run scripts/render_ink_maps.py; after any data change re-run scripts/build_page_ids.py
- WebKit refuses screenshots taller than 32,767 device px — cap full-page shots (tests/lookd-check.mjs does)

- lookd-check and local dev used to fire GA4/Clarity — keep the PROD_HOSTS gate in components/Analytics.tsx and the analytics route-abort in tests/lookd-check.mjs; any new test script must block analytics too

- robots.txt must never block /_next/ or /static/ (it did until 2026-12-21: Google could not load CSS or scripts). tests/seo-check.mjs guards this, sitemap addresses, canonicals and redirects; it runs inside lookd-check
- Links use components/Link.tsx (no viewport prefetch), never next/link directly: prefetch made thousands of ?_rsc= requests
- Page addresses come from lib/urls.ts bridgePath(record.id)
- scripts/build_famous.py runs inside build_site_data.sh and takes about 3 minutes; it reads data/curated/famous.json for "out" (not in the inventory), "design", "nospan", "nonav" (the filed value is wrong or misleading), while wording, closures ("now") and owners' figures are read at build time by lib/famous.ts and need no rebuild of the data
- A closure on a famous page goes stale: Vincent Thomas says "closed until March 2028" (read 2026-12-22), Key Bridge "open by 2030", Gordie Howe's toll is of July 2026
- data/curated/span-facts.json corrects lists everywhere: "fixes" (span), "designs", "opened" (year), "unfiled"; data/curated/type-notes.json only the type pages. After a change run build_topics, build_types and the state lists, or build_site_data.sh
- The covered bridge tours need two public files outside the repo, in the river lines folder: counties-10m.json (npm us-atlas) and ne_10m_roads_north_america.* (github nvkelso/natural-earth-vector, 10m_cultural)
- scripts/nbi_common.py POSITION_FIX holds hand-made positions: the Bourne Bridge was filed at the Sagamore's
- Item 39 (clearance over water) is full of codes for "not measured" (999.9, 0.3, 30.5 on some big bridges); only 30–235 ft with navigation code 1 is used, and a wrong one is switched off with "nonav"

- Clarity project zsvcwas3lp: owner added mossmart doo as admin 2026-12-21, so the review works from the Chrome login
- Clarity masks digits in recordings and heatmaps (▫, ↔ where numbers are) — not a site bug

## §5 Backlog (priority order)
- [Raptive] Owner human review, top pages (log date + URLs here): /, /longest-bridges, /bridges-near-me, /longest-span-bridges, /most-trafficked-bridges, /oldest-bridges, /historic-bridges, /worst-condition-bridges, /covered-bridges, /rankings, /methodology, /about, /state/tx, /state/ca, /state/pa, /state/ny, /state/la, /state/ia, /worst-bridges/ia, /worst-bridges/pa, /city/tx/houston-city, /city/ny/new-york-city, /covered-bridges/pa, /bridge/la/LA-625230123900732, /bridge/ny/NY-000000005521217, /bridge/ca/CA-27%200052, /bridge/pa/PA-000000000038406, /bridge/la/LA-022600000020407, /contact, /privacy
- [Raptive risk] ~45,000 minimal bridge pages (record table only) are indexable, not in sitemaps; if review or GSC shows thin-content trouble, noindex them (keep follow)
- [P2] Bridge pages: show the inspection date (item 90 is fetched, not yet published)
- [P3] Embed widgets (/embed/*) still in the old look
- [P1] Watch /longest-bridges CTR after the new title (was 46.6K impressions, 0.3% CTR, pos 7)
- [P2] City tables and waffle: most listed bridges have no page (Fort Scott: 1 of 9); rows without one no longer highlight on hover; a real fix needs coordinates in data/cities to link each row to a map point
- [P1] New bot crawl in Clarity Dec 18–21: 7,194 sessions in 3 days, 1 s, 99% Chrome, US 2,331 + BR 500 + VN 427 + CO 342 + EC 313 — check GA4 (owner OK needed) and include in the firewall decision
- [P2] Portfolio: other sites using CARTO tiles likely watermarked
- [P2] Famous bridges without an owner's height or opening date yet (Seven Mile, Newport, Dames Point, Zakim, Astoria–Megler …): add when an owner's page is found; mdta.maryland.gov, ritba.org, maine.gov/dot, azdot.gov answer with a bot check
- [P3] A source for bridge heights beyond the famous ones: the FAA obstacle file; the Actions job for it was not run (needs the owner's OK)

## §6 Log (append-only, newest at bottom)
### 2026-12-14 · BRG-001 WAVE1 · chat (shell) · live
- What: homepage map without CARTO basemap, states GeoJSON self-hosted, map built once; OSM tile host; Clarity tag; new Bing code; /sitemap.xml → /sitemap-index.xml; fixed sitemap lastmod; Clarity privacy disclosure
- Files: app/layout.tsx, components/Clarity.tsx, components/NationalBridgeMap.tsx, components/*Map.tsx, next.config.ts, lib/lastmod.ts, app/sitemap*, app/privacy/page.tsx, public/geo/us-states.json, public/BingSiteAuth.xml
- Verified: tsc --noEmit 0; local render; preview checked in Chrome (no watermark, clarity loaded, 2 msvalidate metas, sitemap redirect)
- Commit: PR #1 merged 705c30c, production READY
### 2026-12-14 · BRG-002 NBIFIX · chat (shell) + Actions · live
- What: corrected coordinates (SSss seconds) and dimensions/ratings (no extra /10) in all data files from BTS NTAD; length averages recomputed; culverts out of longest list, floating bridges out of longest-span; pass 2 for 2,935 unmatched ids; /api/bridges/nearby replaces 44 MB browser download; /longest-bridges ranges and legend in miles
- Files: scripts/fix_nbi_units_coords.py, scripts/fetch_nbi_ntad.py, scripts/fix_nbi_unmatched.py, .github/workflows/nbi-fix.yml, data/**, public/spatial-index.json, app/api/bridges/nearby/route.ts, app/bridges-near-me/page.tsx, app/longest-bridges/page.tsx, components/LongestBridgesMap.tsx, components/StateBridgeMap.tsx, NBI_FIX_REPORT.md
- Verified: median length ratio 10.000; Seven Mile 35,868 ft at 24.699,-81.169; Mackinac span 3,801 ft; Causeway 127,269 ft; nearby API returns FL-900101 first; preview checked in Chrome
- Commit: PR #2 merged 8d9d080, production READY
### 2026-12-14 · BRG-003 BROWSERS · Actions · done
- What: Playwright smoke check of production: 6 pages × Chromium/Firefox/WebKit desktop, iPhone 13, Pixel 7
- Files: tests/browser-check.mjs, .github/workflows/browser-check.yml (branch ci/browser-check)
- Verified: 30/30 passed (status 200, expected text, no sideways overflow, no CARTO requests, Clarity loaded, nearby API)
- Notes: real macOS Safari not run; WebKit on Linux only
### 2026-12-14 · BRG-004 LOOKS · chat · done
- What: three looks of /longest-bridges (A guide sign, B elevation sheet, C dot map) on the canvas; owner picked B + A's drive + C's map; built D and D-phone
- Verified: renders at 390/1280/1700 with real fonts; Play checked in owner's Chrome for A, B, C, D
- Notes: canvas https://claude.ai/artifact/68mYSCtbJbEdmwHyzbD36e
### 2026-12-14 · BRG-005 DEVLOG · chat (shell) · done
- What: DEVLOG.md bootstrap, CLAUDE.md DEVLOG block, devlog skill in repo, DESIGN.md + PRODUCT.md for look D
- Files: DEVLOG.md, CLAUDE.md, .claude/skills/devlog/SKILL.md, DESIGN.md, PRODUCT.md
- Verified: docs only; no build-affecting change
- Notes: Impeccable not available in this session; DESIGN.md written by hand from the canvas

### 2026-12-14 · BRG-006 LOOKD-PAGE1 · chat (shell) · done (preview)
- What: /longest-bridges rebuilt in look D (drive hero, to-scale rows, build-time SVG dot map with 481 linked dots, SE Louisiana close-up, state bars, notes, schedule, all-records table); site header/footer, ranking table and data-source block restyled; Barlow fonts via next/font; new title/description for CTR
- Files: app/longest-bridges/page.tsx, components/look/*, lib/albers.ts, data/curated/longest-crossings.json, data/geo/se-louisiana-land.json, app/layout.tsx, tailwind.config.ts, app/globals.css, components/Header.tsx, components/Footer.tsx, components/RankingTable.tsx, components/DataSourceFooter.tsx
- Verified: tsc --noEmit 0; local render 1280/390 no sideways overflow, no page errors, 481 map links; Vercel preview in owner's Chrome at 1512 px: Barlow fonts loaded, drive runs to 24.1, map dots enter on scroll, title set, Clarity loaded; phone width checked locally only (owner's Chrome window would not resize); Safari/Firefox on this page unverified (previews are SSO-protected)
- Notes: old intro prose with unsourced figures (40,000 vehicles/day, 1969, 18 mi, 17.6 mi) replaced by an inventory-method section; Leaflet map and BridgeLengthComparison no longer used on this page
### 2026-12-14 · BRG-007 LOOKD-TEN · chat (shell) + Actions · done (preview)
- What: ten more pages in look D by GSC impressions: /bridges-near-me, /state/[abbr], /bridge/[state]/[id], /worst-bridges/[state], /longest-span-bridges, /, /methodology, /covered-bridges, /most-trafficked-bridges, /historic-bridges. Every-bridge ink maps (617K dots, poor swept in red), Counter odometer, bridge elevation by structure type with the drive (span mode on longest spans), live traffic tally, year-built timeline, range-ring plan; condition palette sitewide (good ink, fair grey, poor red)
- Integrity fixes on the way: fabricated 5-year bridge trend removed (page + methodology section); county good/fair bars built from state-wide estimates removed; invented Near Me example users and stale national figures removed; Near Me privacy line corrected (rounded position is sent to the server); deck area labelled sq m; load ratings in metric tons; FAQ schema text = visible text; ranking pages state the 500-ft scope; covered = timber truss/arch proxy stated
- Function: Near Me linked ~60% of results to 404s; /api/bridges/nearby now flags hasPage from data/meta/page-ids.json and the page links only those; Puerto Rico accepted; GU/VI empty bridge sitemaps dropped from the index
- Files: app/{page,state/[abbr]/page,bridge/[state]/[id]/page,worst-bridges/[state]/page,longest-span-bridges/page,most-trafficked-bridges/page,historic-bridges/page,covered-bridges/page,methodology/page,bridges-near-me/page,sitemap-index.xml/route,api/bridges/nearby/route}.tsx/ts, components/look/*, lib/inkmap.ts, lib/albers.ts, scripts/render_ink_maps.py, scripts/build_page_ids.py, public/maps/*, data/geo/inkmaps.json, data/meta/page-ids.json, data/curated/{longest-spans,historic-names}.json, tests/lookd-check.mjs, .github/workflows/lookd-check.yml
- Verified: tsc --noEmit 0 (excluding .next dev artefacts); local renders 1280/390, no sideways overflow, no page errors; preview bridgereport-mhid9knlm in owner's Chrome (fonts, sweep + counter, drive, span drive, live tally, pop-in, timeline, Near Me by map click); Actions lookd-check 60/60: 12 pages × Chromium/Firefox/WebKit desktop, iPhone 13 WebKit, Pixel 7 (status, H1 text, 1 h1, no overflow, ink-map images, no page errors); iPhone shots reviewed. Unverified: real iOS Safari device, Near Me geolocation in his Chrome (map click used)
- Commit: b469b15 and later on preview/longest-bridges-look-d (pushed: yes, not merged)
### 2026-12-14 · BRG-008 BING-GSC · chat (owner's Chrome) · done
- What: owner OK'd doing it now. Bing Webmaster: site verified (meta tag 57C4…), sitemap-index.xml submitted (Bing had discovered it via robots.txt, 33.4K URLs). GSC: sitemap-index.xml submitted; showed "Couldn't fetch" right after submit (fetch check from Chrome: index 200 application/xml, 55 child sitemaps 200)
- Verified: Bing success panel + sitemap list; GSC sitemap row added; recheck GSC status on 2026-12-18 with the Clarity review

### 2026-12-14 · BRG-009 MERGE4 · chat (shell) · live
- What: owner approved the ten-page preview; PR #4 merged (251ace3); production build READY; live pages checked in owner's Chrome
- Verified: lookd-check workflow_dispatch against https://www.bridgereport.org 60/60 (run 49319534317); 16 URLs fetched 200 in Chrome incl. /maps/*.webp and the nearby API (hasPage flag present)
### 2026-12-14 · BRG-010 LOOKD-REST · chat (shell) + Actions · done (preview)
- What: look D on city pages (one square per bridge, lowest-rated first), /rankings (choropleth inking worst first), /oldest-bridges (timeline), /worst-condition-bridges (national ink map, the 223 in black), /covered-bridges/[state] (state map), /about (rewritten), /contact, /privacy, /terms, 404 pages; ConditionBadge without pills; ExpandableSection, PaginatedRankingTable, CountyBridgeTable restyled
- Integrity: About's invented team, multi-year trend and 178M-trips claims removed; byline Marko Visic + company + LinkedIn added (portfolio standard); /rankings per-state generated paragraphs (stale 7.5%, guessed causes) removed; oldest-list era guesses removed; city prose guesses removed; privacy says Near Me sends a rounded position
- Function: city and state bridge lists linked every bridge, most of which have no page (Houston sample 9/40 404); lib/pages.ts + hasPage in /api/bridges/state and /api/cities make lists link only real pages
- Verified: tsc 0 (excluding .next); local renders 1280/390, no sideways overflow or page errors; Actions lookd-check 110/110 (22 pages × Chromium/Firefox/WebKit desktop, iPhone 13, Pixel 7) and iPhone shots reviewed; timeline made sideways-scrollable on phones after the review (labels were ~5 px)
- Commit: preview/look-d-rest (pushed: yes)

### 2026-12-15 · BRG-011 MERGE5 · chat (shell) · live
- What: owner approved the rest; PR #5 merged (aba756b); production build READY
- Verified: lookd-check workflow_dispatch against https://www.bridgereport.org 110/110 (run 49514240407: 22 pages × Chromium/Firefox/WebKit desktop, iPhone 13, Pixel 7); in owner's Chrome 14 URLs 200 (404 page 404), Houston city links 30/30 resolve, Barlow loaded, Clarity loaded, no sideways scroll

### 2026-12-15 · BRG-012 FULLRANK · chat (shell) + Actions · done (preview)
- What: traffic, oldest, historic and worst-condition lists rebuilt from all 624,193 NBI records (were the ~500 ft+ subset); D-10..D-12; pages rewritten from the data (generateMetadata), decade-binned Timeline opening at the right end on phones, worst page with item 41 status (table, top-25 rated 0, 607 black dots = rated 0–2 still carrying traffic), homepage table = lowest-rated still carrying traffic; curated names Frankford Avenue Bridge (1697) and Choate Bridge (1764), sourced in historic-names.json
- Numbers: traffic floor 246,848, CA 422/500 (LA 302), 50 lane-rule drops; oldest 1697–1879, 185 material drops; historic 500 oldest of 1,898 (1697–1902), 43 drops; worst 9,522 (0: 764, 1: 431, 2: 1,209, 3: 7,118), of 2,404 rated 0–2: 1,589 closed, 208 temporary bridge, 607 carrying
- Files: scripts/{fetch_nbi_ntad,build_full_rankings}.py, .github/workflows/nbi-rankings.yml, data/rankings/*, data/meta/page-ids.json, data/curated/historic-names.json, app/{page,most-trafficked-bridges/page,oldest-bridges/page,historic-bridges/page,worst-condition-bridges/page}.tsx, components/look/Timeline.tsx, components/{RankingTable,PaginatedRankingTable}.tsx, lib/data.ts, types/index.ts, tests/lookd-check.mjs
- Verified: nbi-rankings run 49530677033 (fetch + build) ok; tsc 0 (excluding .next); local renders 390/1280/1700 of the four pages, no sideways overflow or page errors; /api/rankings/worst_condition paging ok (9,522); minimal pages for PA-000000000038406 and MA-I010022PQMUNNBI 200; lookd-check run 49533652301 on preview/full-rankings 110/110 (Chromium/Firefox/WebKit desktop, iPhone 13, Pixel 7); iPhone shots of oldest/historic reviewed (Barlow, timeline opens at the bulk)
- Commit: data/full-rankings (pushed: yes), PR to main; not merged
- Notes: unverified: page copy has had no anti-slop pass yet; I-80 Berkeley counts (531–550K) kept as filed

### 2026-12-16 · BRG-013 MERGE7 · chat (shell) · live
- What: owner approved; PR #7 merged (51de748); Vercel production build READY
- Verified: lookd-check workflow_dispatch on https://www.bridgereport.org 110/110 (run 49763557843); in owner's Chrome the four pages show the new H1s, /api/rankings/worst_condition pages through 9,522, 38/38 sampled bridge links on /worst-condition-bridges return 200, Barlow + Clarity load, no sideways scroll

### 2026-12-16 · BRG-014 PROSE-SOURCING · chat (shell) · done (branch)
- Found: NTAD = 2025 release (FHWA ascii2025: 624,193; FHWA has no 2026 data as of 2026-12-16) — the new lists and the Dec 14 corrections said 2024; methodology held unsourced or wrong claims (300,000+ short bridges, federal-lands exclusion, G/F/P "2016", SD pre-2018 "deck geometry", 48-month intervals "need FHWA approval", "apples-to-apples historical years", 2–4 week update promise, "fixed-width" delimited file); disclaimer said SD "does not mean ... likely to collapse"; homepage said oldest bridge 1801
- Fixed: methodology rewritten from primary sources (23 CFR 650.305/650.311, 23 CFR 490.409/SD 2018, FHWA highway history, FHWA ascii2025, BTS NTAD); release labels on the four list pages, minimal bridge pages, footer (release prop); About; corrections note; homepage/state oldest year from the oldest list; StateBars thousands separators
- Anti-slop: rescore of rendered body prose incl. page heads, 20 URLs: 21 tells before (methodology 8, about 2 TitleBlock placeholders) → 3 after (2 TitleBlock placeholders exempt, 1 literal "elevated"); 1 -ing rider fixed on state pages
- Verified: tsc 0; number/link guard: every number/href change is an intended factual correction (methodology, labels), none from style edits; FAQ guard: JSON-LD = visible on /state/pa, /state/tx, two bridge pages; renders of /methodology at 390/1280/1700 and / at 390, no sideways scroll or page errors; lookd-check run 49767620748 on preview/prose-pass 110/110
- Commit: claude/prose-pass (pushed: yes), PR #8; not merged

### 2026-12-16 · BRG-015 MERGE8 · chat (shell) · live
- What: owner approved; PR #8 merged (b06a957); production READY; in owner's Chrome /methodology Silver Bridge text, / oldest 1697, /state/pa oldest 1697, list-page footers 2025 all live; lookd-check on production dispatched (run 49770940082)

### 2026-12-16 · BRG-016 NBI2025 · chat (shell) + Actions · done (branch)
- What: whole site rebuilt from the 2025 release: raw fields fetched by nbi-2025-raw workflow (run 49770858770, 624,193 rows); process_nbi.py parser fixes; new scripts refresh_nbi.sh, carry_pages.py, build_spatial_index.py; covered list now from process_nbi (419); Guam pages removed; 2024 → 2025 in copy, metadata, OG images, embeds; Methodology/About describe one release
- Numbers: 624,193 bridges (was 623,218), poor 41,685 = 6.7% (was 42,080 = 6.8%), oldest 1697, newest 2025; full pages 24,955 (was 24,817); page ids 70,080 (was 67,341); spatial index 622,772 rows
- URLs: of 67,341 old page ids, 4,960 left the lists: 2,833 kept as minimal pages + 18 full, 2,109 left the inventory → 841 308 redirects to replacements (782 replacements given a page), 1,268 404; 146 city pages gone
- Verified: tsc 0; national lists identical to PR #7 (worst stats equal, list files unchanged); curated longest crossings and spans all present with the same lengths; dev renders /, /state/pa, a retained page, /worst-condition-bridges at 390/1280 with no sideways scroll or page errors; /bridge/in/IN-1200059 308 → IN-1200182; /state/gu 404; Vercel preview (dpl_HttRrXAHtoGyRj6Cipko7RmeYD5D) READY and checked in owner's Chrome: retained page 200, redirect, nearby API, counts; lookd-check run 49775462347 on preview/nbi-2025 110/110
- Commit: data/nbi-2025 (pushed: yes), PR #9; not merged

### 2026-12-16 · BRG-017 MERGE9 · chat (shell) · live
- What: owner approved ("u can merge yourself"); PR #9 merged 904c78b; Vercel production READY; in owner's Chrome: home 624,193 / 41,685, /state/pa, /state/gu 404, retained AZ page 200, Houston 2,428, oldest 1697, IN-1200059 → IN-1200182; 55 child sitemaps, 33,449 URLs; lookd-check on production dispatched (run 49797544925)

### 2026-12-16 · BRG-018 RAPTIVE · chat (shell) · done (branch)
- Readiness pass: production = main (904c78b); single GA4 (G-X717PR12L8, 1 config call, no GTM) + Clarity; no fabrications found (grep: experts, testimonials, surveys, report cards); outbound methodology refs live (FHWA nbi, Coding Guide page, eCFR 650/490, NTAD hub, FHWA history); embed routes noindex; favicon + apple icon; custom 404; mobile covered by lookd-check (iPhone 13, Pixel 7)
- Fixed: Privacy named ad partners, ad cookies, share buttons and a US operator that do not exist → now GA4, Clarity, Vercel, OpenStreetMap tiles, no ads, controller Moving Data Systems d.o.o., EEA rights; Terms listed county pages, historical trends and search that do not exist and claimed open bridges are "determined safe" → removed, operator named; About: Person schema (alumniOf, hasCredential, knowsAbout, sameAs), rel="me" LinkedIn, "How this site is made" (AI-assisted drafting, figures from records, sources checked, Marko approves pages); app/manifest.ts
- Verified: tsc 0; dev renders /about /privacy /terms at 390/1280, no sideways scroll or page errors; /manifest.webmanifest and /icon 200; lookd-check run 49798365993 on preview/raptive-ready 110/110; production after PR #9: lookd-check run 49797544925 110/110
- Not changed (owner): Terms governing law (Delaware, AAA arbitration)
- Commit: claude/raptive-ready (pushed: yes), PR #10; not merged (auto mode needs the owner's OK per PR)

### 2026-12-16 · BRG-019 MERGE10 · chat (shell) · live
- What: owner approved; PR #10 merged b6ac805 (privacy/terms/about/manifest)

### 2026-12-16 · BRG-020 READ30 · chat (shell) · done (branch)
- What: Terms → Slovenian law, Maribor court, no arbitration/class waiver/jury clauses; Claude read the 30 review pages (prose of each, built HTML) and fixed: famous bridge pages showed only the filed road name (Golden Gate = "U.S. HIGHWAY 101 over GOLDEN GATE-SAN FRAN BAY", Verrazzano = "RTE I278 over 907C…") → common names (lib/names.ts); design names read "movable - bascule", "arch - deck", "truss - thru" → bascule, deck arch, through truss; metric lengths without separators (38791.6 m) → 38,791.6 m; "1 have no usable coordinates" → has; home card "495 longest" → 500, covered card claimed the inventory lists covered bridges → timber truss/arch wording, "Inspectors file a record" → States; longest-span lede "inventory has 500 bridges with spans ≥ 520 ft" → the 500 longest are all ≥ 520 ft
- Verified: tsc 0; FAQ guard JSON-LD = visible on 5 bridge pages; Googlebot head title "Golden Gate Bridge (U.S. HIGHWAY 101) | California"; unverified: cross-browser CI (pending)

### 2026-12-16 · BRG-021 TWINTITLE · chat (shell) · done (branch)
- What: named bridges with twin records (GW Bridge upper/lower level, I-10 Twin Span EB/WB, 8 pairs) got identical titles → title "<common name>, NBI record <structure no.> | <state>"; lede ends with the record number; breadcrumb uses the common name
- Verified: tsc 0; 8 duplicate (name, facility) pairs found by script, titles now unique by record; Golden Gate rendered at 390/1280/1700, no sideways scroll; unverified: cross-browser CI (pending)

### 2026-12-16 · BRG-022 MERGE11 · chat (shell) · live
- What: owner approved; PR #11 merged 8c0ab10 (Slovenian Terms, common names on named bridges, read-through fixes)
- Verified: Vercel dpl_HHm3pSQKJnMBznKcQZDi9RicXbRA READY on www; Chrome on www: Golden Gate, GW Bridge (both records), Causeway titles/H1/breadcrumb = common name, twin titles unique, home "500 longest" + "States file a record", Terms Slovenia + Maribor, no US clauses, longest-span lede, 2,742.3 m; production lookd-check run 49816531003 110/110

### 2026-12-17 · BRG-023 REVIEW30 · chat · done
- What: owner (Marko Visic) read the 30 review pages himself on 2026-12-17 (list: /home/claude/nbi/bridgereport-review-30.txt, same as §5 review-30). Raptive human-review evidence. Claude's own read is BRG-020
- Verified: owner's answer in chat 2026-12-17 ("I read them today")

### 2026-12-17 · BRG-024 GAGATE · chat (shell) · done (branch)
- What: GA4 28 days (Nov 19–Dec 16, read-only, owner OK): 3,875 users; 848 on hostname localhost (our CI, 0 engaged sessions); www only: US 1,773 (58.6%), China 533 + Singapore 430 (31.8%, ~1–3% engagement, 0s), UK 13, Canada 11. Nov 19–30 US was 39.6% with CN+SG 47.8%; Dec 1–13 US 60.4%, CN+SG 32.1%. Fix: components/Analytics.tsx + Clarity.tsx load only on PROD_HOSTS; tests/lookd-check.mjs aborts googletagmanager/google-analytics/clarity.ms
- Verified: tsc 0; puppeteer: localhost → no gtag, no clarity, no requests; www.bridgereport.org mapped to the dev server → gtag.js + 1 config call + clarity tag; unverified: Vercel preview hostname (proxy refused), CI run pending

### 2026-12-18 · BRG-025 CLARITYACCESS · chat (scheduled check-in) · blocked
- What: 10:07 check-in: Chrome unreachable (2 tries); 15:07 retry: Chrome reachable, Clarity signed in as "mossmart doo" → project zsvcwas3lp "doesn't exist or you don't have permissions"; not in that login's 25 projects. Review not done. PR #1 and #2 confirmed merged and live
- Verified: Clarity /projects list read in owner's Chrome; unblocks when the owner signs in to the account that owns zsvcwas3lp, or adds mossmart doo to the project's team

### 2026-12-21 · BRG-026 CLARITYFIX · chat (shell) · done (branch)
- What: Clarity review, last 3 days (Dec 18–21), US + english=yes: 2,330 sessions, ~62 from search engines are people, the rest a 1-second crawl. Friction: 12 dead-click sessions, 7 quick backs, 1 excessive scroll, 0 rage clicks, 0 JS errors. Dead clicks: the " over …" half of bridge names in row headers (Near Me iPhone, city/state tables), rows with no page, header figure and condition bar (desktop). Fixes: " over …" inside the link in 6 tables (home, state, city, worst-condition, worst-bridges/[state], bridges-near-me); bridge URLs without the state prefix 308 to the prefixed one (were 200 duplicates, D-19); /longest-bridges title and descriptions said 495, now the data count (500)
- Verified: tsc 0; local: /bridge/oh/4805860, /bridge/OH/OH-4805860, /bridge/oh/oh-4805860 → 308 /bridge/oh/OH-4805860; unknown id 404; IN-1200059 replacement redirect intact; longest title "500 Ranked"; city page 390/1280 rendered, no sideways scroll; unverified: CI run pending

### 2026-12-21 · BRG-027 FIREWALL · chat (owner's Chrome) · live
- What: owner: "do rule for china, singapur, hong kong like i have for many other repos". Template from countyatlas (rule "countries", deny HK/SG/CN). Connector write → 403, so added in the Vercel dashboard and published
- Verified: get_firewall_config bridgereport active: rule_countries_pihzYj, geo_country inc [HK, SG, CN], deny, firewallEnabled true

### 2026-12-21 · BRG-028 CLICKFIX · chat (shell) · done (branch)
- What: rest of the Clarity findings: Poor part of the condition bar links to /worst-bridges/<st> (state), /worst-condition-bridges (home), #lowest-rated (city, only when poor > 0); sortable city table: whole row opens the record when it has a page, no hover on rows without one; state header map: a click off the ringed bridges scrolls to the searchable map (#find), plus a caption link
- Verified: tsc 0; puppeteer 390 px: /state/ks and / have the poor links, Fort Scott (0 poor) none, NYC 2 + anchor; tapping the condition cell of the linked row opened /bridge/ks/KS-999906900060091; 8 plain rows without hover; 1280 px: click on the Kansas map → #find at top; /state/ks rendered 390/1280/1700, no sideways scroll; unverified: CI run pending

### 2026-12-21 · BRG-029 MERGE12 · chat (shell + owner's Chrome) · live
- What: owner approved ("1 aprrove"); PR #12 merged a18bc16. Owner OK'd a GA4 check in a week ("2 ok") → scheduled 2026-12-28 10:07
- Verified: Vercel dpl_2Y8Xk5h6L2wNJWgHbneiWLKprfjL READY on www; Chrome on www: gtag once (1 config), Clarity loaded; /bridge/oh/4805860, /bridge/OH/OH-4805860, /bridge/tn/79S82080003 end on the prefixed URL; IN-1200059 → IN-1200182; /longest-bridges "500 Ranked"; /state/ks poor links + #find; NYC #lowest-rated + "over" inside the row link; production lookd-check run 50825201093 110/110

### 2026-12-21 · BRG-030 SEOPLUMB · chat · done
- What: Search plumbing after reading Search Console, Bing and Keyword Planner. Bridge sitemaps list canonical addresses (since PR #12 all 24,973 were 308s) and only pages worth a crawl (7,039 addresses, was 33,449); covered-state, methodology, about and contact added. robots.txt no longer blocks /_next/ and /static/; share-card images closed to Googlebot/Bingbot. Canonical and redirects from the record id (underscore, FIPS and stateless forms 308). No inherited homepage canonical on 404s. Metadata always in <head>. Schema: Person author, real logo, Dataset on list pages, honest dateModified (was "today"), false SearchAction removed. Footer links all states and lists. New icon and logo.
- Files: app/sitemap*, app/robots.txt, app/bridge/*, app/layout.tsx, lib/{urls,sitemap,states}.ts, components/{Link,Footer,RankingJsonLd,Breadcrumbs}.tsx, scripts/build_page_ids.py, tests/seo-check.mjs, next.config.ts
- Verified: tsc clean; tests/seo-check.mjs on the dev server: 56 sitemaps, 7,039 addresses, 127 pages, 0 failures; check_robots.py OK; footer rendered at 390/1280/1700
- Commit: this commit (pushed: yes)
- Notes: findings are in the summary of BRG-031 (Search Console: 1,630 clicks, 141K impressions in 3 months; 21 external links)

### 2026-12-21 · BRG-031 SEOREAD · chat (owner's Chrome) · done
- What: read-only look at Search Console (90 days: 1,630 clicks, 141K impressions, position 8.1; 2,220 of ~37,400 addresses indexed, ~50 fetches a day, 21 external links), Bing (1,500 clicks; 32,900 Copilot citations) and Keyword Planner
- Notes: biggest page /longest-bridges 73.8K impressions, 0.4% CTR. Demand a month (US): bridges near me 27,100 · covered bridges near me 22,200 · longest bridge in america 18,100 · types of bridges 14,800 · longest by state 11,610 · covered by state 11,780 · national bridge inventory 9,900 · tallest 4,400 + highest 880 · rivers ~14,000 · cities with the most bridges 720 and rising. Low clearance (260) and fracture critical (40) are not worth a page
### 2026-12-22 · BRG-032 SEOWAVE2 · chat (shell) + Actions · done (branch)
- What: readable names for 6,556 records; cities by position with clean addresses; full records for every page; whole crossings; /longest-bridges/[state] (51); longest, spans, busiest, oldest, historic, worst, rankings, home, state and city pages rebuilt around the questions people search, with by-state tables and FAQ; light search map (state pages sent up to 9.9 MB); 12 share cards; covered list corrected; ~46 unused components and two API routes removed
- Files: app/**, components/look/*, components/{RecordList,StatesTable,CrossingTable}.tsx, lib/{names,labels,record-rows,page-meta,state-lists,cities,record-text}.ts, scripts/build_*.py, scripts/nbi_common.py, data/{records,cities,state-lists,covered.json,curated,rankings,meta}, tests/*
- Verified: tsc 0 errors; production build; seo-check 0 failures; widths 390/1280/1700 on 23 page types, no sideways scroll or page errors; Actions run 50917313130: 125/130, the 5 misses one wrong expectation (/rankings sorted by poor share starts with the Virgin Islands, not Iowa), fixed; run 50923805822 after the covered list was corrected: 125/130, the misses the old covered count of Pennsylvania in the test (74, now 139), fixed
- Notes: policy pre-flight for the 51 longest-by-state and the city pages answered in chat (own data slice, a map and table per page, no text varied by name only)

### 2026-12-22 · BRG-033 MERGE14 · chat (shell + owner's Chrome) · live
- What: wave 2 live: PR #14 merged 94701a3 after run 50927298975 (130/130) under the owner's standing OK (D-22)
- Verified: Vercel dpl_9zYvHRoYsQZkpoMF13JoCaVH8T1i READY on www; Chrome on www: home, longest (US, LA), spans, historic, covered, /state/tx, Houston, no console errors; /state/TX and /city/tx/houston-city end on the clean address with one Location header; no runtime errors; production run 50931302538: seo-check 0 failures, 130/130

### 2026-12-22 · BRG-034 SEOWAVE3 · chat (shell) + Actions · done (branch)
- What: every covered bridge still standing (819: 489 in the inventory, 330 from the open lists) with 25 state pages; the finder (city, ZIP, position, map press) on /bridges-near-me, /covered-bridges and /historic-bridges, a plain place box on the home and 404 pages; /bridges-near-me server-rendered; new pages /types-of-bridges, /cities-with-the-most-bridges, /national-bridge-inventory (lookup, items, posted/closed/fracture critical by state); CSV downloads under /data; 89 more hand-checked names (river bridges); 114 covered bridges with a sourced year instead of a wrong filed one (Corbin 1845 → 1994); links to the new pages from home, footer, lists, city, state and bridge pages
- Files: app/{bridges-near-me,covered-bridges,types-of-bridges,cities-with-the-most-bridges,national-bridge-inventory,data,api/near,api/places}, components/near/*, components/{CoveredTable,CoveredJsonLd,PageJsonLd,BridgeLookup}.tsx, lib/{covered,near,near-types,bridge-types,ratings}.ts, scripts/{build_covered,build_near,build_topics,build_full_rankings,nbi_common}.py, data/{covered,types,top-cities,inventory}.json, data/near/**, data/meta/years.json, tests/*
- Verified: tsc 0 errors; production build; seo-check 0 failures (56 sitemaps, 10,961 addresses, 301 pages); widths 390/1280/1700 on 12 page types, no sideways scroll or page errors; new flows in local Chrome (desktop, Pixel 7); unverified until the preview run: Firefox, Safari engine
- Policy pre-flight (25 covered state pages): 1 data slice = that state's bridges, each with position, year, length, Register listing and whether cars may cross, joined from four sources; 2 insight = which can be driven, which are for walkers, which "covered" records are not covered at all; 3 answers "covered bridges in <state>" in full (list by county, map, CSV); 4 every row from Wikidata, the National Register, state lists or the inventory, conflicts settled in data/curated/covered.json; 5 one page per state with 3+ bridges, the rest stand in the national list; 6 map, finder, county table

### 2026-12-22 · BRG-035 MERGE15 · chat (shell + owner's Chrome) · live
- What: wave 3 live: PR #15 merged 6cd32416f after run 50935369950 (155/155, seo-check 0 failures), under the owner's standing OK (D-22)
- Verified: Vercel dpl_7FooCg8ASji9UdtRLgxNCUMddDo1 READY on www; Chrome on www: covered bridges (US, PA), near me with ?place=Harrisburg (list, plan, map tiles), types, cities, NBI lookup; /covered-bridges/nj and /state/TX end on the right address; CSVs 200; no console or runtime errors. Production run 50939564485 started, result in the next entry

### 2026-12-22 · BRG-036 SEOWAVE4 · chat (shell) + Actions · done (branch)
- What: /rivers and 12 river pages (Mississippi 136 crossings, Susquehanna 83, Missouri 77, Colorado 77, Ohio 66, Connecticut 61, Tennessee 42, Delaware 38, Hudson 33, Willamette 29, Columbia 23, Potomac 18): the river drawn from its line with a dot per bridge, every road crossing in order with length, year, traffic, condition and state, longest/oldest/busiest answered; bridge pages say "No. 115 of 136" with the next bridge up- and downstream; links from footer, home, longest list and state pages; road names spelled out for MN, OR, PA, MO, KY, CO, AZ (~30,000 labels); 103 records now name the river they cross; Port Jervis bridge county corrected (COUNTY_FIX)
- Files: scripts/{build_rivers,nbi_common}.py, scripts/build_site_data.sh, data/rivers/*, data/curated/rivers.json, data/meta/river-of.json, app/rivers/**, lib/{rivers,labels,nbi-names,state-lists}.ts, components/{RiverTable,look/RiverMap}.tsx, tests/*
- Verified: tsc 0 errors; production build; seo-check 0 failures; widths 390/1280/1700 on river, bridge and state pages, no sideways scroll or page errors; every crossing tested against the state lines (us-atlas 10m); unverified until the preview run: Firefox, Safari engine
- Policy pre-flight (12 river pages): 1 data slice = that river's road bridges in channel order, joined from both banks' records, no other page has it; 2 insight = the order, the gaps, which bank each belongs to, which are closed, poor, oldest, busiest; 3 answers "how many bridges cross the <river>" and "bridges over the <river>" in full; 4 every figure from the 2025 inventory, names from Wikidata/GNIS or hand-checked; 5 one page per river, twelve in all, no page per question; 6 a drawn river map and a ribbon table

### 2026-12-22 · BRG-037 MERGE16 · chat (shell + owner's Chrome) · live
- What: PR #16 merged (dc76a5b00) on the owner's standing OK; Vercel dpl_GiVZXNL2ftuSosjVLJaTxknefFPe READY; /rivers and the Mississippi page looked at in his Chrome.
- Verified: production browser run 50946250789: 175/175; seo-check 0 failures, 4 warnings. No console errors.
- Commit: dc76a5b00 (pushed: yes)

### 2026-12-22 · BRG-038 SEOWAVE5 · chat (shell + owner's Chrome) · done (branch)
- What: 74 famous bridges, one page each (/famous-bridges/<slug>): owner's length, towers, span, opening, toll, walking, closure notes, a drawing to scale with the Statue of Liberty, last inspection, rank by height, span and length, neighbours, questions; hub /famous-bridges with eight drawn at one scale; /tallest-bridges (10 tallest by towers, 10 highest by road, 23 with 175 ft or more for ships). 120 record pages fold into them (308). Four stand outside the working inventory: Gordie Howe, Ambassador, Royal Gorge; Key Bridge collapsed.
- Data: figures read on about 80 owners' and public pages, 2026-12-22 (data/curated/famous.json); Bourne Bridge position fixed; ship clearances from item 39.
- Links: footer, home, state pages, longest, spans, types, oldest, busiest, rivers; sitemap-rankings; folded records left out of the bridge sitemaps.
- Policy pre-flight (google-ai-content-policy, 74 pages): 1 unique data: owner's figures beside the inventory's and the last inspection; 2 not commodity: to-scale drawings, ranks, closures; 3 intent: how long, tall, old, open, walkable, each answered by name; 4 every figure carries its source, gaps stay gaps; 5 no variants, fewer addresses than before (120 records → 74); 6 drawing, map, comparison. Passed.
- Verified: tsc and eslint clean; production build; seo-check local: 0 failures, 6 warnings (447 addresses); 390/1280/1700 px on 20 pages, no sideways scroll; cross-browser preview run 50959736806 on a dev server: 192/195, then 194/195; every page passed in one try or the other, the four misses were time-outs on four different pages. No merge on that; the branch goes live with BRG-039's run.
- Commit: 45ded752b (pushed: yes)

### 2026-12-22 · BRG-039 SEOWAVE6 · chat (shell) + Actions · done (branch)
- What: 8 pages, one per bridge type (/types-of-bridges/suspension, cable-stayed, truss, arch, cantilever, beam, drawbridge, swing): numbered parts drawing with the load running through it, how it works, advantages, US map, longest to scale, all of them (or the 25 longest), decades, questions; truss page: 12 patterns with solved member forces; beam page: 9 cross-sections; drawbridge page: three ways to open, animated, all 746 by state. 44 covered bridge driving tours (/covered-bridges/<state>/<county>, counties with 5+): county map with roads, rivers, towns, stops numbered in the shortest order, Google Maps links, distances. /find: the inventory lookup works before the script loads. Menu: Famous, Types. 11 picture files of the drawings with the parts named (public/diagrams, scripts/render_diagrams.cjs), on the pages, in the structured data and the sitemap, for image search and for printing.
- Fixed: seven bridges showed the filed year instead of the opening year (Verrazzano 1961 → 1964 …; span-facts "opened"); Bayonne arch 1,675 ft everywhere (Port Authority); Parkersburg–Belpre and St. Croix filed under a wrong design on one bank; Tuscarora Club Bridge lost its wrong map mark; "open to cars" now says it comes from the road inventory; CI checks a production build, a time-out gets one second try and is counted.
- Files: app/types-of-bridges/[type], app/covered-bridges/[state]/[county], app/find, components/{types/content,DriveList}.tsx, components/look/{TypeParts,TypeExtras,DriveMap}.tsx, lib/{type-data,drives}.ts, scripts/{build_types,build_covered_drives,solve_trusses}.py, data/types/*, data/covered-drives.json, data/curated/{type-notes,trusses,span-facts,covered}.json, tests/*, .github/workflows/lookd-check.yml
- Policy pre-flight, 8 type pages: 1 data = every US bridge of that type with span, age, traffic, rating; 2 insight = solved truss forces, shares poor, which are missing from the inventory; 3 "what is a … bridge", parts, how it works, longest, how many; 4 counts from the inventory, mechanics in our own words, no dates without a source; 5 eight subjects, no variants; 6 animated drawings, maps, scale. Passed.
- Policy pre-flight, 44 county tours: 1 data = that county's covered bridges in an order worked out for it, hop lengths, nearest towns; 2 insight = the route, closest pair, longest hop, which carry cars; 3 "covered bridges in <county>", map and tour; 4 lists as in BRG-034, positions tested against county lines; 5 only counties with 5+, the rest stay in the state page; 6 drawn map and Maps links. Passed.
- Verified: tsc 0 errors, eslint 0 errors; production build; seo-check local 0 failures, 7 warnings (435 addresses + 125 linked); 390/1280/1700 px on all 8 type pages, 8 county tours, hub, covered pages, home, lookup: no sideways scroll, no page errors; menu at 768/1023/1024/1280; text of all types and tours read; unverified until the preview run: Firefox, Safari engine
- Commit: see the next entry

## §7 History & archive
- 2026-04 · 33 commits: initial build (Apr 6), sitemaps + JSON-LD @graph, GA4 + GSC verification, SEO bug waves, ISR for state/city pages, cities-index per state, OG images, security headers, /sitemap.xml removed (Apr 29)
- 2026-05 · 1 commit: city geo only when bridges cluster tightly (May 4)
- 2026-12 · 11 commits: BRG-001..BRG-005 (watermark/Clarity/sitemaps, NBI correction, near-me endpoint, browser CI, devlog)
