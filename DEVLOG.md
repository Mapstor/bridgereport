# DEVLOG — bridgereport.org
> Handoff file. Read §0–§5 and the last 10 entries of §6 before any work. Rules: devlog skill (.claude/skills/devlog/SKILL.md).

## §0 Resume here
_last update: 2026-12-23 · BRG-061_
- Step: frozen until 2027-03-22 (all pages in look D since 2026-12-15; on-page work of 2026-12-22 is live) · canvas https://claude.ai/artifact/68mYSCtbJbEdmwHyzbD36e (boards D + D-phone)
- Phase: live; finishing line crossed 2026-12-22: Search Console, Bing and IndexNow had the pages before BRG-059 (they were not told again about its changes; the sitemaps are read by themselves). No changes until the review of 2027-03-22, except toll prices and the weak-page decision in January (D-58)
- Last confirmed: BRG-059 ONPAGE (PR #28) — live 2026-12-22, seen in the owner's Chrome and in Google's live test
- In flight: BRG-061 WEAKPAGES — branch claude/weak-pages closes 51,007 bridge pages to Google (not to Bing); NOT merged, waits for the owner's yes
- Next action (all three are scheduled tasks of the chat): ask Google in Search Console to index ten pages (owner OK 2026-12-22): tried 2026-12-23, Chrome dropped out; the button was pressed for the Golden Gate page, its confirmation not seen, the other nine are open · 2026-12-28 GA4 check, read only (owner OK 2026-12-21): bot share after the firewall, clean-window date · 2027-01-04 toll prices, §5 [P1] Tolls (owner OK 2026-12-22 to start without a word from him) · weak pages: §5 [P2], the owner's answer to BRG-061 · 2027-03-22 review with Search Console, Bing and GA4 numbers
- Waiting on owner: makes the repository private himself (said 2026-12-22); from then on each browser check costs about 30 of the account's Actions minutes, so put changes into one run · reads /famous-bridges, /compare-bridges, /scariest-bridges, /us-bridge-statistics, /types-of-bridges/trestle and /types-of-bridges/viaduct (new since his review), then applies to Raptive about 2027-01-15 if GA4 is clean. Done: firewall CN/SG/HK deny 2026-12-21; the 30 review pages read 2026-12-17; mailbox confirmed 2026-12-16; Terms law = Slovenia 2026-12-16
- Open questions: the Actions job for bridge heights (§5 [P3]) was stopped by the permission check on 2026-12-22 and is not approved · the 2026 inventory comes in a new federal format (§5 [P2]): move to it in spring? · headshot for the About page (byline added in text, no photo yet)? · project folder / box / port on the Macs?

## §1 Site card
- Domain · status · Raptive: www.bridgereport.org · live · not live (components/ads gated by NEXT_PUBLIC_ADS_ENABLED; no ads served)
- Owner (pushes, runs account steps) · machine: Marko Visic · ?
- Author (byline · credentials · sameAs): ? (currently "BridgeReport.org")
- Repo origin · branch: github.com/Mapstor/bridgereport · main
- Project folder · box project · preview port: ? · ? · ?
- Stack · Node: Next.js 15 App Router, TypeScript, Tailwind 3, Leaflet/react-leaflet · Node 24.x on Vercel
- Commands: dev `npm run dev` · build `npm run build` (8 GB heap) · lint `npm run lint` · cross-browser smoke `tests/browser-check.mjs` (GitHub Actions on branch ci/browser-check, against production) · look D check `tests/lookd-check.mjs` (Actions on push to preview/**, dev server in the runner; shots force-pushed to branch ci/lookd-shots; quick local run with only Chrome: LOCAL_CHROME=/usr/bin/google-chrome ONLY=covered) · search plumbing `tests/seo-check.mjs <base> 5`
- Deploy: Vercel project bridgereport (prj_v0cY8tpfQvrUI3teOMpMg3dxJqIK), team marko-visics-projects, auto-deploy from main; previews SSO-protected
- Analytics / Search Console / Bing / Clarity: GA4 G-X717PR12L8 (property 531399892) · GSC URL-prefix https://www.bridgereport.org/ on moving.data.systems · Bing verified 2026-12-14 (meta tag; codes in app/layout.tsx + public/BingSiteAuth.xml), sitemap-index.xml submitted to Bing and GSC 2026-12-14 and again 2026-12-22 · IndexNow workflow indexnow.yml, 15,474 addresses accepted 2026-12-22 · Clarity project zsvcwas3lp, custom tags browser_lang / english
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
- D-21 · 2026-12-21, widened 2026-12-22 · Sitemaps name only pages worth a crawl: core, states, cities with 25+ bridges and 16,050 bridges (data/meta/sitemap-bridges.json, built by build_records.py) — Google had 2,220 of 37,400 addresses indexed. The bridges are chosen by what people look up, measured in Search Console. Share of pages with a click in three months: closed 0.9–2.7 %, rated 0–3 0.6–2.4 %, rated 4 with 10,000+ vehicles 1.8 %, against 0.05 % for good or fair ones without a name. In since BRG-059: every closed bridge, rated 0–3 from 100 vehicles a day, and pages people opened (data/curated/looked-up.json). The other pages stay live and linked
- D-22 · 2026-12-21 · Claude may merge its own SEO pull requests once the cross-browser check passes, then checks the live site (owner, question card)
- D-20 · 2026-12-21 · Firewall: custom rule "countries" denies CN, SG and HK (owner's portfolio standard, same as countyatlas); set in the Vercel dashboard because the Vercel connector has no firewall write access
- D-19 · 2026-12-21 · One URL per bridge: /bridge/<state lower>/<STATE-id>; ids without the state prefix, a lower-case prefix or an upper-case state segment 308 to it (they answered 200 with a self canonical, and Google sends visitors to them)
- D-18 · 2026-12-17 · GA4 and Clarity load only on www.bridgereport.org and bridgereport.org; lookd-check aborts analytics requests — localhost CI runs were counted as 848 US users (Dec 14–16) and production CI runs as more
- D-16 · 2026-12-16 · Terms governed by Slovenian law, court in Maribor, consumer protections of the user's country kept (owner's decision; operator is Moving Data Systems d.o.o.)
- D-17 · 2026-12-16 · Bridge pages of well-known bridges use the common name from data/curated (longest crossings, longest spans, historic names) in H1, title, schema and FAQ; the lede says how the inventory files it
- D-15 · 2026-12-16 · Bridge URLs survive releases (scripts/carry_pages.py): a bridge that had a page and is still in the inventory keeps it (data/meta/retained.json); one that left gets a 308 to its replacement when one is clear (new structure, same county + feature, same road or built in the last 10 years; data/meta/redirects.json), else 404
- D-23 · 2026-12-22 · Names come from Wikidata and GNIS, matched to records on evidence (build_names.py); data/curated wins. A covered bridge's name goes only to the record that is that bridge (nbi_common.covered_itself), never to the road bridge beside it
- D-24 · 2026-12-21 · Cities by position in Census place limits, not NBI item 4; clean slugs (/city/tx/houston), old ones 308; a page needs 2+ bridges, the sitemap 25+
- D-25 · 2026-12-21 · "Longest" counts whole crossings: twin spans, approaches and the same bridge filed by two states are one; the bridge over water leads over an elevated road. Records that lie end to end are joined in data/curated/sections.json (Louisiana Highway 1 added 2026-12-22, 8.0 miles, fifth longest: the state calls it one elevated highway)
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
- D-39 · 2026-12-22 · /scariest-bridges ranks bridges over water by height (40), length (30), few lanes (15) and narrow lanes (15); the weights are ours and stated on the page. Canyon bridges stay out (they are on /tallest-bridges, and D-36 holds); a bridge without a confirmed clearance is named as not ranked
- D-40 · 2026-12-22 · New York's parkway reference numbers read as the parkway (907M = Grand Central Parkway …, lib/nbi-names.ts PARKWAYS), confirmed by the location column of the same records (GCP, BRP, TSP …) and the county. Missouri's trailing N/S/E/W is the direction of travel and is dropped from street names
- D-41 · 2026-12-22 · City pages lead with the famous bridges and name them in the title where a city has well-known ones ("Bridges in Boston, MA: Zakim, Harvard, Tobin and 402 More"); 50 cities, the others keep "All N Mapped and Rated"
- D-42 · 2026-12-22 · A closed bridge says so in its title with the date of the inspection ("Closed as of Feb 2025"), never without the date: the inventory is of June 2025. A bridge on a road without a name goes by what it crosses ("Bridge over Floyd River")
- D-43 · 2026-12-22 · Site search is a plain GET form to /search (noindex, works without script); names, places, rivers, types and lists only, no record numbers (that is /national-bridge-inventory)
- D-44 · 2026-12-22 · Phones get 900 px maps (public/maps/<key>-s.webp, scripts/small_maps.py) and four preloaded fonts of 13 KB. Styles inside the page (experimental inlineCss) and synchronous decoding of the first map were measured and brought nothing
- D-45 · 2026-12-22 · State pages lead with the best-known bridges of the state (data/near/by-state.json: Wikipedia editions, Register, design, length, traffic), numbered on the map, and name two in the title ("Michigan Bridges: Mackinac, Ambassador and All 11,397") — state names with "bridges" are ~65,000 searches a month and people mean the famous ones
- D-46 · 2026-12-22 · Every bridge page in the sitemap has its own title, headline and description: the place is in each title, a name that several bridges carry (data/meta/shared-names.json) brings its place into the headline, twins say which one. Each page links the four sitemap bridges before and after it along a curve through the state, so no listed page is an orphan (935 were)
- D-47 · 2026-12-22 · Road pages exist for three roads people search by name (Overseas Highway, Oregon Coast, Big Sur). They list the bridges of that road in order of milepost, from the inventory; "42 bridges" in the Keys = bridges over water, twins and parts counted once. No page for a road without that demand
- D-48 · 2026-12-22 · Bridge pages stay in Vercel's edge cache for a day (a week stale) — they change only with a deploy, and a crawl of 13,000 pages should not wait for the server
- D-49 · 2026-12-22 · Names set by hand (known-bridges.json, 225 records added): only where the road, the water, the year or the length in the record agree with the bridge meant. Names in parentheses are the ones in daily use ("C. L. Schmitt (New Kensington) Bridge")
- D-50 · 2026-12-22 · Cards for other sites (/embed: state map, the hundred bridges, a search field); the code stands on the state pages, the statistics and the finder. The credit is a plain link with the site's name, no keywords, and the cards load no analytics
- D-51 · 2026-12-22 · Road and crossing texts are spelled out by rule (lib/nbi-names.ts): the states' own shorthand becomes what the sign says ("C3064" in Vermont = Town Highway 64, "ROUTE 340" in Virginia = US 340, "N405-N710 CONN" in California = I-405 North to I-710 North Connector), railroads get their names, a number no sign shows stays in brackets or goes. Every change was compared over all 68,919 distinct texts of the pages, by state; a text the rules cannot read gets a line in data/curated/record-text.json, never a guess
- D-52 · 2026-12-22 · "Which bridge goes where" tables on the pages of 35 cities (data/curated/city-ways.json, 22 tables): the bridges between two places or down a river in order, as people ask for them; ids checked against the inventory, the order against the positions. An entry may carry its own label ("id|label") and a year where the record has no page
- D-53 · 2026-12-22 · A city's bridges stand in the order people would name them: the famous list, then how widely known (articles, Register, design, length, traffic); four cities have their lead set by hand (city-ways.json "lead")
- D-54 · 2026-12-22 · /compare-bridges is one address for every pair: the pair sits behind the # (and in ?a=&b= of the card), so no thin page per pair arises. Drawn only from figures on file; what is schematic is said under the drawing (dashed towers = no height on file). No price, no ranking of our own on it
- D-55 · 2026-12-22 · A bridge on a state line is filed by both states and has two pages (249 bridges). One stands for it in search: the record inside a town, else the longer one; the other keeps its address for the state's lists, points to it with its canonical link and is not in the sitemap. Both show the two files side by side (lib/records.ts acrossOf; of twin spans the records most alike by direction, year and length go together, an old bridge never with its successor)
- D-56 · 2026-12-22 · Counties and positions that cannot be right are put right or dropped, never shown (scripts/build_filed_wrong.py → data/meta/filed-wrong.json): 128 counties, 291 positions of 624,193. No map is better than a wrong one
- D-57 · 2026-12-22 · The bridge drawings (11 PNG files, the elevations of the famous bridges, the comparison) may be used in class, in print and on other sites with a link (owner, 2026-12-22); maps and tables are not included. Terms #drawings leave the marking of the link (nofollow) to the other site: Google's spam policies count a link demanded by terms without that choice as link spam. The code for a picture holds one plain link with the site's name, never keywords
- D-58 · 2026-12-22 · The site is finished and left alone for three months, to 2027-03-22, except toll prices in January (owner, question card). The same evening he asked for all on-page work first ("we must fix all of these … just dont do anything risky"): BRG-059 is that work, the pause starts with its merge
- D-59 · 2026-12-22 · Each page has a drawn picture without words, 1600 × 900 (scripts/pictures → public/pictures, lib/pictures.ts): og:image and primaryImageOfPage. Google's image guidelines (March 2026) take the picture beside a result from these and want it representative, without text, 16:9. Text cards are left only on bridge and city pages, for shared links; robots.txt keeps them from Google, and primaryImageOfPage names the drawing of the bridge's type
- D-60 · 2026-12-22 · Structured data is written with lib/schema.ts only: people and organisations with type, name and @id, never a bare @id (Search Console listed 53 data sets as invalid because of it). tests/seo-check.mjs guards it, with the pictures, and that every question and answer in the markup stands on the page
- D-61 · 2026-12-22 · The ~27,000 good or fair record pages without a name are not set to noindex now: it cannot be undone quickly and the owner wants nothing risky. Decide in mid-January with fresh numbers (§5)
- D-62 · 2026-12-22 · Trestle and viaduct have pages though the inventory has no code for them: a timber trestle = wooden beam or slab bridge at least five times as long as its longest span; a viaduct = a record that calls itself one (scripts/build_trestles.py, data/curated/trestles.json, viaducts.json). Trestle 27,100 searches a month, viaduct 18,100
- D-63 · 2026-12-22 · Famous pages answer who designed it, who owns it, what it cost, how many workers died, why it is called so and its color only where an owner, a state agency or ASCE says so (fields by, owner, cost, died, named, color in data/curated/famous.json, each with its source). Deaths are stated plainly, as workers who died during construction
- D-12 · 2026-12-15 · Worst-condition list carries item 41 status; maps and the homepage table show only bridges still carrying traffic (A B D P R) — most rated 0–1 are closed (K) or bypassed by a temporary bridge (E)

## §3 Rejected — don't re-propose
- 2026-12-14 · Looks A, B, C as whole looks — owner took B's sheet with A's drive and C's map
- 2026-12-22 · A low-clearance bridge list for trucks — the inventory holds road bridges only; most low ones are railroad bridges over a road, so the list would mislead the people who need it

## §4 Gotchas & hard rules
- Data pipeline: scripts/refresh_nbi.sh <raw zip> <git ref of the previous data> (process_nbi.py → build_full_rankings.py → carry_pages.py → build_spatial_index.py → render_ink_maps.py), then scripts/build_site_data.sh <raw zip> <ci/geo-sources checkout> <ci/nbi-2025-extra zip> <river lines: ci/geo-sources rivers folder> (names → covered → rankings → cities → records → state lists → near → topics → rivers, ~10 min); the second alone after any change in data/curated. Superseded, do not run: fix_nbi_units_coords.py, fix_nbi_unmatched.py, filter-bridges.js, generate-covered-bridges.ts, generate-spatial-index.ts
- Route numbers in the federal file are padded with leading zeros only ("00080"): strip those and nothing else. After every data refresh run `python3 scripts/audit_records.py <NTAD text file>`: it holds every published field of every bridge page against the file with a reading of its own (the known differences are named at its top)
- process_nbi.py (fixed 2026-12-16): SSss seconds, metres not tenths, years ≤1800 kept, ADT 999999 out of averages, oldestYear by the material rule, newestYear ≤ NBI_YEAR; full pages = length ≥ 500 ft or covered (wood truss/arch)
- Fonts are our own since 2026-12-22: public/fonts/*.woff2 (Barlow 400/500/600, Barlow Condensed 600/700, cut to the characters the site uses with fonttools, OFL), declared in app/globals.css, cached for a year. A changed file needs a new name. A character outside the cut (see the unicodes list in BRG-043) falls back to Arial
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
- Item 51 (roadway width) and item 28A (lanes) are sums over both decks and both directions where one record covers them: use feet per lane, not the total (lib/scary.ts)
- lookd-check judges map pictures after scrolling to them (they load lazily) and must only look for text that a phone shows too (tables hide columns below 640 px)
- scripts/nbi_common.py POSITION_FIX holds hand-made positions: the Bourne Bridge was filed at the Sagamore's
- What a code means is said in lib/codes.ts only; scripts/audit_records.py prints codes no table explains. Item 20: every code but 3 is a toll (4 = New York Thruway, Sunshine Skyway); code 5 and creek bridges with code 1 are misfilings, ferry docks carry code 1. Owners 71–76 are military, NASA and the Washington airports
- Item 5D (route number) is filed differently by state: West Virginia partly times 100 (7700 = I-77), Colorado with a stretch letter, Hawaii's "US 19" is a state road. Show it only through routeText in lib/codes.ts
- Hundreds of SVG dots with an animation each keep a phone busy for over a second: draw them with components/look/dots.ts (plain markup, two dozen waves)
- Item 39 (clearance over water) is full of codes for "not measured" (999.9, 0.3, 30.5 on some big bridges); only 30–235 ft with navigation code 1 is used, and a wrong one is switched off with "nonav"

- IndexNow refuses a new key for some minutes (403 SiteVerificationNotCompleted), then takes it: start the workflow again
- Clarity project zsvcwas3lp: owner added mossmart doo as admin 2026-12-21, so the review works from the Chrome login
- Clarity masks digits in recordings and heatmaps (▫, ↔ where numbers are) — not a site bug
- Both levels of the George Washington Bridge are filed with the count of the whole bridge (NJ 306,177 and 288,046 in 2023): never add them. The busiest page did until 2026-12-22 (540,500)
- Rolling numbers: the digits of the wheels are CSS content (.reel), the number itself is text beside them. Never put wheel digits into the page: search engines read "0123456789" (BRG-059)
- Picture files: scripts/pictures/render.mjs draws public/pictures; scripts/render_diagrams.cjs draws public/diagrams from a local build (famous = the 74 scale drawings and data/meta/drawings.json with their heights; LISTS = the four list charts, whose heights stand in lib/diagrams.ts). Run them again after a change to a drawing, a list or a name
- A corrected span in data/curated/span-facts.json counts for the order of every list (build_state_lists.py reads it since 2026-12-22; before, the Queensboro Bridge with 1,182 ft was missing from the 100 longest spans)

## §5 Backlog (priority order)
- [Raptive] Owner human review, top pages (log date + URLs here): /, /longest-bridges, /bridges-near-me, /longest-span-bridges, /most-trafficked-bridges, /oldest-bridges, /historic-bridges, /worst-condition-bridges, /covered-bridges, /rankings, /methodology, /about, /state/tx, /state/ca, /state/pa, /state/ny, /state/la, /state/ia, /worst-bridges/ia, /worst-bridges/pa, /city/tx/houston-city, /city/ny/new-york-city, /covered-bridges/pa, /bridge/la/LA-625230123900732, /bridge/ny/NY-000000005521217, /bridge/ca/CA-27%200052, /bridge/pa/PA-000000000038406, /bridge/la/LA-022600000020407, /contact, /privacy
- [P1] Watch /longest-bridges after the new title of 2026-12-22 ("Longest Bridge in the US: The 100 Longest Bridges, Mapped"; most searches use the singular). Before it: 30,500 impressions, 151 clicks, position 5.1 in 28 days
- [P2] City tables and waffle: most listed bridges have no page (Fort Scott: 1 of 9); rows without one no longer highlight on hover; a real fix needs coordinates in data/cities to link each row to a map point
- [P1] New bot crawl in Clarity Dec 18–21: 7,194 sessions in 3 days, 1 s, 99% Chrome, US 2,331 + BR 500 + VN 427 + CO 342 + EC 313 — check GA4 (owner OK needed) and include in the firewall decision
- [P2] Weak pages (numbers of 2026-12-23, BRG-061): 73,633 bridge pages. 17,713 are of bridges in trouble (closed, rated 0–3 with 100+ vehicles, rated 4 with 1,000+): 199 opened from Google in three months. The other 56,000: 48 opened. Proposed to the owner: close the 51,007 that are neither in trouble nor in the sitemap to Google only, keep them for visitors, Bing and Copilot, delete nothing. Strengthen the bridges in trouble instead, together with the move to the new federal data (next line but one)
- [P2] Next in line for the sitemap: rated 4 with 1,000 to 10,000 vehicles (6,696 pages, 0.47 % opened); they stay open to Google
- [P2] Heights to confirm for the scariest and tallest lists: Newport (Pell), Delaware Memorial, Dames Point, Mario Cuomo, Bronx–Whitestone, Chesapeake Bay Bridge–Tunnel, Buckman, Hood Canal
- [P2] Pages with demand still to build: the Washington Bridge in Rhode Island ("washington bridges" 22,200 a month; needs the state's current closure news), US bridge collapses (390; needs sources), longest bridges in the world (22,200; needs sources)
- [P3] More inventory columns would help: deck type (item 107, open grating) for the scariest list, railings (36A); needs an Actions fetch and the owner's OK
- [P2] Portfolio: other sites using CARTO tiles likely watermarked
- [P2] Famous bridges without an owner's height or opening date yet (Seven Mile, Newport, Dames Point, Zakim, Astoria–Megler …): add when an owner's page is found; mdta.maryland.gov, ritba.org, maine.gov/dot, azdot.gov answer with a bot check
- [P1] Tolls: prices on the famous pages and a list of US toll bridges. The largest demand we do not answer: 54 toll terms = 89,050 searches a month in the US (Keyword Planner, 2026-12-22): Golden Gate 9,900 · George Washington 8,100 · Verrazzano, Bay Bridge 6,600 · Chesapeake Bay Bridge, Chesapeake Bay Bridge–Tunnel 3,600 · Mackinac, Whitestone, Mid-Bay, "toll bridges" 2,400 · Throgs Neck, RFK, Goethals, San Mateo, Tappan Zee, Bay Area bridge tolls 1,900 · Delaware Memorial, Tacoma Narrows, Dumbarton, Benicia, Hood River 1,600 · Mario Cuomo 1,300 · Richmond, Carquinez, Outerbridge, NYC bridge tolls 1,000 · Ambassador 880 · Sunshine Skyway, Brooklyn 720 (free) · Bayonne, Newport, Bridge of the Gods, Gordie Howe 590. Many change on January 1, so read each owner's toll page in the first week of January, with its date. The inventory names 626 toll bridge records but some are stale or misfiled (creek bridges in Kansas and Pennsylvania, ferry docks), so a list needs the owners' pages too
- [P2] Demand without a page of ours (Keyword Planner, US, 2026-12-22): longest bridges in the world 22,200 (needs sources). "bridges in manhattan" 74,000 means the Manhattan Bridge. Hardly searched, not worth a page: covered bridges near <city>, most single counties, "toll bridges in the us", length or size comparison, second longest bridge (50), widest bridge (70)
- [P2] The 2026 inventory: 2025 was the last year in the old format; from 2026 the federal data comes in the new one (SNBI), final by June 15 each year (FHWA page, updated 2026-09-02). process_nbi.py cannot read it. ARTBA already counts with it (41,142 poor). FHWA's data page of 2026-10-21 links the 2026 files. New in it: bridge name, posted limits with their dates and values, year and kind of work done (154 items a bridge, 54 of them new), so it is also the material for stronger pages of bridges in trouble; many fields hold stand-in codes until 2027. The files of 1992 to 2025 are free there too (a rating history per bridge). Propose the move to the owner in spring
- [P3] Some record pages in the sitemaps still show shorthand ("CN RR", "CTRL CH", "LK"; 719 of 13,124 on 2026-12-22): polish for lib/nbi-names.ts
- [P3] 2,237 of 15,718 bridge titles are wider than the 600 px a Google result shows (they lose the state at the end)
- [P3] bridgereports.com, the hobby site people mean by "bridge reports", sent visitors to a foreign streaming site on 2026-12-22 (seen once): our home title begins with "Bridge Reports"; nothing to do but watch that phrase
- [P3] A source for bridge heights beyond the famous ones: the FAA obstacle file; the Actions job for it was not run (needs the owner's OK)

## §6 Log (append-only, newest at bottom)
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
- Commit: 2049a810e, test fix 2da072027 (pushed: yes)

### 2026-12-22 · BRG-040 MERGE17 · chat (shell) + Actions · live
- What: PR #17 merged (d31a69417) on the owner's OK of 2026-12-21; Vercel dpl_39uCD8Uwd8QWih3nrNFw97E37uzF READY. The first preview run (50972030735) had 214/220: six misses on two pages, all in the test itself (map pictures judged before they were scrolled to; a table column phones hide on purpose), fixed in tests/lookd-check.mjs.
- Verified: preview run 50975686824 on 2da072027: 220/220, seo-check 0 failures, 8 warnings. Live, read through the Vercel connector: Golden Gate page, its old record address (308 to it), truss page, Lancaster County tour, /find, a diagram file, sitemap-rankings.xml (157 addresses, 11 pictures); no runtime errors in the hour. Production cross-browser run 50979493450: 220/220, seo-check 0 failures, 5 warnings.
- Unverified: a look in the owner's Chrome (not connected).
- Commit: d31a69417 (pushed: yes)

### 2026-12-22 · BRG-041 SEOWAVE7 · chat (shell) + Actions · done (branch)
- What: /us-bridge-statistics ("If America had 100 bridges", tables by decade, road, owner, traffic, length, material, CSV); /scariest-bridges (30 over water, measured, reorders by what scares you, each drawn to one scale); /search with a magnifier in the header and on the 404 page (spelling help); city pages: famous bridges first and in the title (Detroit's two to Canada too, though not in the inventory), opening years, drawings where four or more are measured, rivers, walking question, Pittsburgh's 446; /bridges-near-me names the same bridge first as the city page; every state's worst-bridges page lists its closed bridges and 50 instead of 25 open ones rated 0–3; record pages: H1 with "Bridge", closed ones dated in the title and drawn with barriers; road names spelled out on 3,604 bridge pages and in the city lists (Iowa "FM" and "Local", New York parkways, Missouri streets); sitemap 8,457 → 12,960 bridges (D-21)
- Files: app/{us-bridge-statistics,scariest-bridges,search}/*, app/{city,worst-bridges,bridge}/**, components/{ScaryList,SearchBox,Header}.tsx, components/look/{HundredBridges,BridgeElevation,TypeExtras}.tsx, lib/{stats,scary,search,city-rows,nbi-names,labels,bridge-text,records,names,state-lists}.ts, scripts/{build_stats,build_cities,build_records}.py, data/{stats.json,cities/*,meta/sitemap-bridges.json,curated/city-notes.json}, tests/*, next.config.ts
- Verified: tsc 0 errors, eslint 0 errors; production build; seo-check local 0 failures, 6 warnings (435 of 15,488 addresses + 137 linked); 390/1280/1700 px on 25 pages, no sideways scroll, no page errors; header at 8 widths from 360 to 1280; Chrome desktop and Android on the new pages; label changes compared old and new over all 548,773 distinct texts; unverified until the preview run: Firefox, Safari engine
- Policy pre-flight: no new page sets; two single pages and a search page
- Commit: 7016b7417 (pushed: yes)

### 2026-12-22 · BRG-042 MERGE18 · chat (shell) + Actions · live
- What: PR #18 merged (c4a80b5a3) on the owner's OK of 2026-12-21; Vercel dpl_CewP3inhaZWv8H81Q5mYm8UG8ago READY.
- Verified: preview run 50983893033 on 7016b7417: 250/250, seo-check 0 failures, 7 warnings. Live, read through the Vercel connector: scariest bridges, search with a misspelling, Boston, Iowa's closed bridges, a closed bridge, statistics; no runtime errors. Production cross-browser run 50988140695: 250/250, seo-check 0 failures, 4 warnings.
- Unverified: a look in the owner's Chrome (not connected).
- Commit: c4a80b5a3 (pushed: yes)

### 2026-12-22 · BRG-043 SPEED · chat (shell) + Actions · done (branch)
- What: fonts served from the site and cut to the characters in use (5 files, 64 KB instead of 6 files, 136 KB; the four of the first screen preloaded); phones get 900 px versions of the every-bridge maps (home: 118 KB instead of 353 KB); the map library's styles load only with a map; fonts, maps and drawings get cache headers
- Files: app/{globals.css,layout.tsx}, components/look/InkMap.tsx, components/{StateBridgeExplorer,near/FinderMap}.tsx, next.config.ts, scripts/{small_maps.py,build_site_data.sh}, public/fonts/*, public/maps/*-s.webp
- Verified: Lighthouse phone runs on the local production build, before → after: home 80 → 91 (largest paint 4.4 → 2.9 s, 665 → 360 KB), Pennsylvania 82 → 94 (3.9 → 2.6 s), Pittsburgh 93 → 95, a bridge page 91 → 95, longest 89 → 91; layout shift 0; accessibility, best practices and SEO 100 on every page type tried (map tiles are blocked in the shell). Pictures of three pages before and after: not one pixel differs. Preview cross-browser run 50991252605 (production build): 250/250, seo-check 0 failures, 7 warnings.
- Unicodes in the font cut: U+0020-7E, A0-FF, 131, 152-153, 2BC, 2C6, 2DA, 2DC, 2010-2015, 2018-201E, 2020-2022, 2026, 2030, 2032-2033, 2039-203A, 2044, 20AC, 2122, 2190-2193, 2212, 2215
- Commit: d70cacc6f (pushed: yes)

### 2026-12-22 · BRG-044 MERGE19 · chat (shell) + Actions · live
- What: PR #19 merged (17fb7d87c) on the owner's OK of 2026-12-21; Vercel dpl_BxkihM1ssEeTzCPRN88cei1zaoRU READY.
- Verified: preview run 50991252605 on d70cacc6f: 250/250, seo-check 0 failures, 7 warnings. Live, read through the Vercel connector: home and Pennsylvania use the site's own fonts and the small maps, no request to Google fonts, font files cached for a year; no runtime errors. Production cross-browser run 50995893887: 250/250, seo-check 0 failures, 4 warnings.
- Unverified: a look in the owner's Chrome (not connected).
- Commit: 17fb7d87c (pushed: yes)

### 2026-12-22 · BRG-045 SEOWAVE9 · chat (shell) + Actions · done (branch)
- What: state pages lead with the best-known bridges, numbered on a map, two of them in the title · city pages: which bridge goes where (35 cities), nearby well-known ones, better answers · every listed bridge page has its own title, headline and description, and links to its neighbours · river and state pages answer which bridges connect two states (lib/rivers.ts bordersOf), from the river tables · pages for the Florida Keys, the Oregon coast and Big Sur · cards other sites can embed, with the code on the page · 258 more bridge names · 17,434 of 68,919 road and crossing texts spelled out · city pages name their author in the structured data, list pages their picture · bridge pages kept in the edge cache for a day
- Files: app/{state,city,bridge,embed,florida-keys-bridges,oregon-coast-bridges,big-sur-bridges,worst-bridges}, lib/{nbi-names,labels,bridge-text,records,city-rows,city-ways,best-known,roads,hundred}.ts*, components/{EmbedBox,CopyCode,EmbedCard,RoadTable}.tsx, components/look/{RoadStrip,ArchRows}.tsx, scripts/{build_roads,build_state_lists,nbi_common}.py, data/curated/{known-bridges,city-ways,record-text,covered,sections,span-facts}.json, all built data, tests/lookd-check.mjs
- Verified on the local production build: crawl of all 20,663 pages: every one 200, no page without a link to it, deepest level 5, no equal descriptions, one pair of equal titles (Century Lane Bridge, filed by two districts), equal headlines only where two states file one bridge. seo-check 0 failures, 38 warnings (titles over 65 characters on twin records). Page check in local Chrome: city, card, road, bridge, state and river pages pass; map tiles cannot load in the shell. 20 page kinds and cities photographed at 390, 1280 and 1700 px: no sideways scroll, no page errors. tsc and eslint 0 errors.
- Added after that build and read on the dev server only: the two-state answers and the wording for the Virgin Islands.
- Unverified: Firefox and Safari until the preview run; a look in the owner's Chrome (not connected).
- Policy: three road pages, below the size that needs the six questions; each is a list of that road's own bridges with map, order and lengths. Searches not looked up again: Chrome not connected.
- Blocked: a push of branch ci/bridge-facts-job (would read the official pages of ~270 well-known bridges and the FAA obstacle file for heights) was refused by the session's safety check; not run, the owner decides.

### 2026-12-22 · BRG-046 MERGE20 · chat (shell) + Actions · live
- What: PR #20 merged (e129fcc39) on the owner's OK of 2026-12-21; Vercel dpl_G8Q6mno5WLMCgQfksMfYJF5dHDLV READY.
- Verified: preview run 51020009730 on 67fab2a78: 280/280 in Chrome, Firefox and Safari's engine, desktop and phone; seo-check 0 failures, 23 warnings. A crawl of the same commit on a local production build: 20,663 pages, all 200, none without a link to it. Live, read through the Vercel connector: Pittsburgh, Michigan, the Florida Keys, the Michigan card with its map, a North Carolina bridge, the Columbia River; no runtime errors. A second request for a bridge page came from the edge cache (preview build, x-vercel-cache HIT).
- Production cross-browser run 51026785580: result in the next entry.
- Unverified: a look in the owner's Chrome (not connected).
- Commit: e129fcc39 (pushed: yes)

### 2026-12-22 · BRG-047 SEOWAVE10 · chat (shell) + Actions · done (branch)
- What: a city's bridges stand in the order people would name them (fameOf in lib/near.ts: articles, Register, design, length, traffic), so Sacramento leads with the Tower Bridge and Milwaukee with the Hoan Bridge; four cities have their lead set by hand (data/curated/city-ways.json "lead": Miami, Miami Beach, New Orleans, St. Paul); 17 titles changed · covered-bridge state pages answer which covered bridges are closest to the state's big cities, from the positions · the finder page answers "what bridge am I on" and "which historic bridges are near me"
- Files: lib/{near,city-rows,city-ways,covered}.ts, app/{city,covered-bridges,bridges-near-me}/…, next.config.ts, data/curated/city-ways.json
- Verified: all 1,322 indexed city titles and the city lists of 25 states read before and after; tsc and eslint 0 errors; four pages photographed at 390, 1280 and 1700 px, no sideways scroll, no page errors.
- Unverified: Firefox and Safari until the preview run.

### 2026-12-22 · BRG-048 SEOWAVE11 · chat (shell) + Actions · done (branch)
- What: /compare-bridges: any two of the 73 standing famous bridges drawn over each other at one scale (first in ink, second in red pencil, the outline stretches from the old bridge to the new), the whole lengths with a car on each, a table with the differences, twelve pairs people ask about answered in sentences from the figures · its card for other sites (/embed/compare?a=…&b=…) with the code under the drawing, a share card with both bridges · linked from the footer, home, search and five lists · each of the 73 famous bridge pages is held against its neighbour or rival (lib/compare-sides.ts BESIDE) in the same drawing and sentences
- Files: app/{compare-bridges,embed/compare}/*, components/{CompareBridges,look/PairSheet}.tsx, lib/{compare,compare-sides,share-card,search}.ts(x), app/{page,famous-bridges,tallest-bridges,…}, components/Footer.tsx, tests/*, DESIGN.md
- Verified: tsc and eslint 0 errors; nine pairs of every bridge type photographed at 390 and 1280 px, the drawing on its way from one pair to the next, the card in a 640 and a 340 px frame; picking, swapping, the ready pairs, a pair in the address and the copied link tried in Chrome, no page errors, no sideways scroll. The sentences of all 73 pairs read; ages left out where a bridge was built in stages or stood elsewhere (Hood Canal, Manchac, Atchafalaya, Navajo, London Bridge). Lighthouse phone run on the local production build: 91, accessibility 100, layout shift 0.
- Unverified: Firefox and Safari until the preview run.

### 2026-12-22 · BRG-049 ROUTEFIX · chat (shell) + Actions · done (branch)
- What: P0, wrong since the start: the "Route" line of 10,089 bridge pages had lost its last zeros (I-80 as "Interstate 8", US 60 as "US Highway 6"); found by reading random pages. Fixed in process_nbi.py and in the one column of data/records · scripts/audit_records.py: all 73,754 records, 31 fields, positions and ratings held against the federal file; every other field agrees, the differences are the known ones (years and positions set by hand, impossible traffic counts left out) · about 450 names read better (county roads, interchanges, Arkansas and Missouri River, abandoned railroads, Wyoming county roads)
- Files: process_nbi.py, data/records/*.json, scripts/audit_records.py, lib/nbi-names.ts, tests/lookd-check.mjs
- Verified: the patch changes the route column and nothing else (cell by cell for NE, MO, PA; the other states by the script's own assertion); names compared before and after over 68,919 records; tsc and eslint 0 errors.
- Note: PR #21 (wave 10) merged 014c1fc6a, Vercel dpl_2CuNiq8TuhXuyEqvymjWbeygs5ze READY; preview run 51027055770 280/280, seo-check 0 failures; crawl of 20,663 pages all 200, none without a link; production run 51026785580 on wave 9: 280/280. Live: Sacramento, covered Pennsylvania and the finder read through the Vercel connector, no runtime errors.

### 2026-12-22 · BRG-050 SEOWAVE12 · chat (shell) + Actions · done (branch)
- What: 249 bridges that two states file have one page for search (D-55), with a table of both files (Nebraska scores the Burt County bridge 4, Iowa 6) · Georgia and Pennsylvania file border bridges under the county across the river (Betsy Ross and Walt Whitman as "Beaver County", Callicoon as "Potter County"): 128 counties and 291 positions with a mistyped digit put right or dropped (D-56) · a number that Virginia uses twice showed an I-81 culvert on the page of the North Landing swing bridge · doubled road prefixes
- Files: scripts/{build_filed_wrong.py,nbi_common.py,build_records.py,build_site_data.sh}, data/**, lib/{records,names,nbi-names}.ts, components/BridgeParts.tsx, app/{bridge,sitemap/bridges}/**, tests/*
- Verified: the rebuild changed 110 of 73,754 records, 108 of them on the list and two in Puerto Rico through their neighbours; the pairs agree both ways (498 records, 249 bridges), five that looked doubtful read by hand; a crawl of the local production build: 20,464 pages, all 200, none without a link, equal headlines down from 198 pairs to 26 (namesakes in other places); every state's totals counted afresh from the federal file: 53 of 53 agree; tsc and eslint 0 errors; two pages photographed at 390, 1280 and 1700 px.
- Unverified: Firefox and Safari until the preview run.

### 2026-12-22 · BRG-051 MERGE22 · chat (shell) + Actions · live
- What: PR #22 (waves BRG-048 and BRG-049) merged 97cefd626 on the owner's OK of 2026-12-21; Vercel dpl_9crTJrp119QKDRuGuSgiTjmH14L1 READY.
- Verified: preview run 51036736592 on 8e45d6f4a: 300/300 in Chrome, Firefox and Safari's engine, desktop and phone; seo-check 0 failures, 23 warnings. Live, read through the Vercel connector: /compare-bridges, its card, the Mackinac page, an I-80 bridge (now "Interstate 80"), the sitemap; no runtime errors.
- Unverified: a look in the owner's Chrome (not connected).
- Commit: 97cefd626 (pushed: yes)

### 2026-12-22 · BRG-052 MERGE23 · chat (shell) + Actions · live
- What: PR #23 (BRG-050) merged a05ad178e on the owner's OK of 2026-12-21; Vercel dpl_2CDQvrFArQfJnyHjcPSj2mkYNKbJ READY.
- Verified: preview run 51045496019 on 121d17175: 305/305 in Chrome, Firefox and Safari's engine, desktop and phone, seo-check 0 failures. Production run 51044695184 on wave 11: 300/300, 0 failures. Live through the Vercel connector: the Louisiana record of the Vicksburg Bridge points to Mississippi's, both show "One bridge, two states", Callicoon stands in Wayne County, sitemap LA leaves the second record out, no runtime errors.
- Unverified: a look in the owner's Chrome (not connected).
- Commit: a05ad178e (pushed: yes)

### 2026-12-22 · BRG-053 CODES · chat (shell) · done
- What: a check of every code table against the FHWA guide. Tolls coded 4 and 5 stood as "No" on 155 pages, the Sunshine Skyway among them; Tacoma Narrows said no toll though the newer bridge has one; owners 72–76 (Army, Navy, Air Force, NASA, Washington airports; 1,662 records) were "Unknown" and missing from the federal agencies (now 11,152, was 9,148); since this morning's route fix 267 West Virginia pages said "Interstate 7700". Owner, material, design, scour, register and route now in plain words from lib/codes.ts.
- Files: lib/codes.ts, lib/records.ts (roadsNamedIn), lib/famous.ts (tollAsFiled), process_nbi.py, scripts/{build_records,build_stats,audit_records}.py, data/{records,states,counties,cities,national,stats}, data/meta/all_codes.json, bridge/state/city/list pages.
- Verified: audit_records.py: toll and owner agree on all 73,755 records; city files differ from before in owners only; tsc and eslint clean; route line listed by state and read.
- Unverified: whether a filed toll is still charged (some ended after the inspection).

### 2026-12-22 · BRG-054 FASTDOTS · chat (shell) · done
- What: dot maps, the timeline and the river overview draw their dots as plain markup in at most 24 waves instead of hundreds of animated elements; links in hidden drawings of the height rows leave the tab order.
- Files: components/look/{dots.ts,DotMap,Timeline,InkMap,HeightRow}.tsx, look.module.css, app/rivers/page.tsx.
- Verified: Lighthouse phone, local production build, before → after: oldest 68 → 84, historic 72 → 87, covered 73 → 93, rivers 74 → 96, worst condition 65 → 78, most trafficked 84 → 89; HTML of /oldest-bridges 1,001 → 653 KB; 3,199 links of 13 list pages all answer 200; drawings looked at in Chrome.
- Unverified: the preview run in three browsers (next entry).

### 2026-12-22 · BRG-055 CUTNAMES · chat (shell) · done
- What: the inventory cuts roads at 18 characters and crossings at 24; 187 names on the pages ended in half a word ("Little Caney Branc", "Outfall Cana") and are finished where only one word fits (lib/nbi-names.ts uncut). Louisiana's owners and roads say parish.
- Verified: all changed names read in a before/after list; local production build, seo-check 0 failures.
- Unverified: the preview run in three browsers (next entry).

### 2026-12-22 · BRG-056 MERGE24 · chat (shell) + Actions · live
- What: PR #24 (BRG-053 to BRG-055) merged 38983f6f1 on the owner's OK of 2026-12-21; Vercel dpl_6KAQghE5xTVHMG3jtx4s86fSJSER READY. Ready for the finishing line: IndexNow key in public/, scripts/indexnow.mjs and a workflow started by hand (counts by default, sends only with "send"); nothing was sent.
- Verified: preview run 51055362392 on d618c96c5: 315/315, seo-check 0 failures; production run 51062418572: 315/315 in Chrome, Firefox and Safari's engine, desktop and phone, 0 failures. Crawl of the same build: 20,463 pages, all 200, none without a link. Live through the Vercel connector: Skyway and Tacoma tolls, a West Virginia I-77 page, the owner table (11,152 federal), /oldest-bridges 638 KB; no runtime errors. scripts/indexnow.mjs counts 15,474 addresses.
- Unverified: a look in the owner's Chrome (not connected); Google's reaction.
- Commit: 38983f6f1 (pushed: yes)

### 2026-12-22 · BRG-057 REUSE · chat (shell) + Chrome · done (branch)
- What: finishing line, on the owner's OK: sitemap-index.xml submitted again in Search Console ("submitted successfully", 32,603 pages known from it) and Bing ("processing"); IndexNow run 51071285298 sent 15,474 addresses (200 OK; the first try, 51070899041, got 403 for the new key) · the drawings may be used by others (D-57): a line under them, a code to copy for the 11 picture files, a paragraph in the terms, licence data for Google Images · Keyword Planner: 320 terms read (§5)
- Files: components/look/{FreeToUse,Diagrams,GreatBridge}.tsx, components/{CompareBridges,PageJsonLd}.tsx, app/terms/page.tsx, app/types-of-bridges/**, tests/lookd-check.mjs
- Verified: PR #25 merged 307fe0bc9, Vercel dpl_Gch5d7RdNhQEgNUPWG5fjxnYnfyJ READY; six pages looked at in the owner's Chrome (compare, truss, Tacoma Narrows, New York City, scariest, Pennsylvania). Reuse: local production build, seo-check 0 failures, changed pages at 390, 1280 and 1700 px, Chrome desktop and phone tests pass, the copied code pasted into a foreign page shows the picture and one link.
- Unverified: Firefox and Safari until the preview run; whether Google shows the licence badge.

### 2026-12-22 · BRG-058 MERGE26 · chat (shell) + Actions + Chrome · live
- What: PR #26 (BRG-057) merged 4e27b8f95 on the owner's OK of 2026-12-21; Vercel dpl_GbfLuM4eYowMkjFWbT3U4uWgSYm3 READY. The site is frozen from here (D-58).
- Verified: preview run 51074847085 on a48a7cfe0: 315/315 in Chrome, Firefox and Safari's engine, desktop and phone, seo-check 0 failures. Live in the owner's Chrome: the truss page with the code and the licence data, the terms paragraph, the Golden Gate page; no runtime errors in 24 h.
- Unverified: Google's reaction; whether it shows the licence badge.
- Commit: 4e27b8f95 (pushed: yes)

## §7 History & archive
- 2026-04 · 33 commits: initial build (Apr 6), sitemaps + JSON-LD @graph, GA4 + GSC verification, SEO bug waves, ISR for state/city pages, cities-index per state, OG images, security headers, /sitemap.xml removed (Apr 29)
- 2026-05 · 1 commit: city geo only when bridges cluster tightly (May 4)
- 2026-12 · 11 commits: BRG-001..BRG-005 (watermark/Clarity/sitemaps, NBI correction, near-me endpoint, browser CI, devlog)
- 2026-12-22 · BRG-001…BRG-020 → DEVLOG-ARCHIVE.md · look D designed, built and launched; NBI corrected and moved to the 2025 release; rankings from all records; prose and sourcing pass; Raptive readiness pass; the 30 review pages

### 2026-12-22 · BRG-059 ONPAGE · chat (shell) + Chrome · done (branch)
- What: on-page work after reading how Google sees the site. /longest-bridges: singular in the title, the ten longest one by one, "the biggest bridge, measured five ways", questions people type (where, second and third, which state, North America, over water, East Coast, world); Louisiana Highway 1 joined (8.0 miles, fifth). 74 famous pages: who designed it, cost, workers who died, name, color, owner, time to build, walking and driving time, two picture files each. New: /types-of-bridges/trestle and /viaduct. Finder: nearest bridge, drawbridges, closed bridges. New York City: bridges in Manhattan
- Pictures: 158 drawn pictures without words, 74 scale drawings, 4 list charts; the ones shown on pages are in the sitemap; 31 text-card routes gone. Structured data from one file (lib/schema.ts). Rolling digits out of the page text. Sitemap: 16,050 bridges (closed ones, low-rated ones, opened ones)
- Wrong before, right now: George Washington Bridge 540,500 vehicles a day (its two levels each carry the whole count: 306,177); Queensboro Bridge missing from the 100 longest spans (1,182 ft); Causeway's second span 1965 → opened 1969; the line under the main span cut off on every bridge drawing; Eads and Queensboro drawn as one span
- Content policy: six questions answered for the 74 famous pages (own drawings, inspection results, facts with their owner's page; one page per bridge); two new pages only, no template
- Files: lib/{schema,pictures,diagrams,page-meta,type-data,famous,famous-text}.ts, components/types/RowPage.tsx, components/look/*, app/**, data/curated/*, scripts/{build_trestles.py,build_records.py,build_state_lists.py,build_near.py,render_diagrams.cjs,pictures/*}, tests/*
- Verified: tsc 0 errors; production build; seo-check on it 0 failures (56 sitemaps, 18,402 addresses, 435 pages, 470 pictures, every question and answer in the markup found on its page); 16 page types at 390/1280/1700 without sideways scroll; titles of 15,718 bridge pages unique but one pair. Preview run 51149350943 on 854891760: 330/330 in Chrome, Firefox and Safari's engine, desktop and phone, seo-check 0 failures; its pictures of the new pages looked at. After it only the caption of the trestle drawing changed (local check)

### 2026-12-22 · BRG-060 MERGE28 · chat (shell) + Actions + Chrome · live
- What: PR #28 (BRG-059) merged 124837215 on the owner's standing OK of 2026-12-21; Vercel dpl_4nDF5dxEPMT6xXFxNjnHAfLkCAJ4 READY. The site is frozen from here (D-58)
- Verified on www in the owner's Chrome: /longest-bridges, /types-of-bridges/trestle and /viaduct, the Golden Gate page with both pictures, New York City, the finder and a bridge page built on request; all 165 list pages answer 200 with their own canonical, a picture and primaryImageOfPage; 175 pictures of the sitemap load
- Google's live test (Search Console, read only, nothing submitted): both new kinds of page "available to Google", rendered with fonts and drawing; /longest-bridges: breadcrumbs, data set and 3 pictures valid (the data set was one of the 53 invalid ones)
- Data: the road of the Powder Point Bridge spelled out (record-text.json)
- Scheduled in the chat: 2026-12-23 ten index requests (trestle and viaduct among them) · 2026-12-28 GA4 check · 2027-01-04 toll prices

### 2026-12-23 · BRG-061 WEAKPAGES · chat (shell) + Chrome · done (branch), waits for the owner
- What: his question: make the weak bridge pages stronger, or do something else with them? Answer: keep them for people, close them to Google, strengthen the bridges in trouble. Correction: "27,000 weak pages" (D-61) were only the good and fair ones; with the quiet poor ones it is 51,007
- Why not strengthen all: 23,135 good or fair bridges of 500 ft and longer have had a full page since April, 10 were opened from Google in three months; the 8,842 shorter ones with a short page until 2026-12-21: 13. No property lifts them (weight limit, one lane, headroom, walkway, before 1930, on the Register: all under 0.5 %). Bridges in trouble: full page 2.3 %, short page 1.0 %
- Search Console, read only: 4,460 pages indexed on Oct 4, 2,220 on Dec 18 (32,761 known but never visited, 2,409 visited and refused, most of them in July as short pages); 5,660 requests in 90 days, about 53 page visits a day, so 2.6 years for the weak pages alone. Of 136 indexed bridge pages in a sample 60 % are weak; of 143 refused ones 26 %
- Sources: Google's crawl budget guide (a noindex page is still visited; robots.txt for pages never to be read), core updates guide (deleting is the last resort), Mueller in Search Engine Journal 2026-07-17 (fewer pages kept when the systems doubt a site) and 2026-09-08 (more generated text on generated pages does not fix it)
- Files: lib/records.ts (lookedUp), app/bridge/[state]/[id]/page.tsx (googlebot noindex, robots index), tests/seo-check.mjs (guards both sides)
- Verified: tsc 0 errors, local production build, seo-check 0 failures, the rule on 360 random pages: 254 closed, 106 open, none wrong. Unverified: the preview run in three browsers; how Google reacts
