# DEVLOG — bridgereport.org
> Handoff file. Read §0–§5 and the last 10 entries of §6 before any work. Rules: devlog skill (.claude/skills/devlog/SKILL.md).

## §0 Resume here
_last update: 2026-12-14 · BRG-006_
- Step: one page approved 2026-12-14 → building ten pages · canvas https://claude.ai/artifact/68mYSCtbJbEdmwHyzbD36e (boards D + D-phone)
- Phase: live; data-correction and Clarity wave live; redesign in look D starting
- Last confirmed: BRG-002 NBIFIX — NBI coordinates/dimensions corrected + Near Me endpoint — live (8d9d080); BRG-003 BROWSERS — 30/30 on production — done
- In flight: BRG-007 LOOKD-TEN on branch preview/longest-bridges-look-d — ten pages by GSC impressions: /bridges-near-me, /state/[abbr] (done), /bridge/[state]/[id] (done), /worst-bridges/[state], /longest-span-bridges, /, /methodology, /covered-bridges, /most-trafficked-bridges, /historic-bridges. Owner approved page 1 (/longest-bridges) 2026-12-14; show him the ten on a preview before merging
- Next action: finish BRG-007 pages, cross-browser check on the preview build, show owner
- Waiting on owner: none
- Open questions: author byline (site credits "BridgeReport.org", portfolio standard is Marko Visic)? · Raptive application timing? · project folder / box / port on the Macs?

## §1 Site card
- Domain · status · Raptive: www.bridgereport.org · live · not live (components/ads gated by NEXT_PUBLIC_ADS_ENABLED; no ads served)
- Owner (pushes, runs account steps) · machine: Marko Visic · ?
- Author (byline · credentials · sameAs): ? (currently "BridgeReport.org")
- Repo origin · branch: github.com/Mapstor/bridgereport · main
- Project folder · box project · preview port: ? · ? · ?
- Stack · Node: Next.js 15 App Router, TypeScript, Tailwind 3, Leaflet/react-leaflet, Recharts · Node 24.x on Vercel
- Commands: dev `npm run dev` · build `npm run build` (prebuild builds data/cities-index; 8 GB heap) · lint `npm run lint` · cross-browser smoke `tests/browser-check.mjs` (GitHub Actions on branch ci/browser-check, against production)
- Deploy: Vercel project bridgereport (prj_v0cY8tpfQvrUI3teOMpMg3dxJqIK), team marko-visics-projects, auto-deploy from main; previews SSO-protected
- Analytics / Search Console / Bing / Clarity: GA4 G-X717PR12L8 (property 531399892) · GSC URL-prefix https://www.bridgereport.org/ on moving.data.systems · Bing site added, not verified (codes in app/layout.tsx + public/BingSiteAuth.xml) · Clarity project zsvcwas3lp, custom tags browser_lang / english
- Data sources: FHWA NBI 2024 (process_nbi.py → data/); corrections from BTS NTAD NBI feature service (as of 2024-06-27): scripts/fix_nbi_units_coords.py, scripts/fix_nbi_unmatched.py, NBI_FIX_REPORT.md
- Key paths: app/ routes · components/*Map.tsx (Leaflet) · lib/data.ts · data/ (bridges, states, rankings, cities-index, national.json) · public/spatial-index.json (617,615 rows) · app/api/bridges/nearby · scripts/
- Skills in repo: .claude/skills/devlog
- Design system: DESIGN.md · PRODUCT.md (look D, picked 2026-12-14)
- Other plans / ledgers: PROJECT_SPEC.md · CC_PROMPTS.md · NBI_FIX_REPORT.md
- Prompt code: BRG

## §2 Decisions in force
- D-01 · 2026-12-14 · Look D: B's elevation sheet + A's drive (car + rolling odometer) + C's dot map and Louisiana close-up — owner's pick on the canvas; replaces any older brief
- D-02 · 2026-12-14 · Homepage choropleth has no raster basemap — CARTO keyless tiles carry an "API KEY REQUIRED" watermark; the states carry the picture alone
- D-03 · 2026-12-14 · NBI corrections come from the BTS NTAD feature service — fhwa.dot.gov refuses GitHub Actions/cloud IPs; same 2024-06-27 release
- D-04 · 2026-12-14 · Records missing from the source keep exact x10 dimensions but get null coordinates and leave the near-me index — a blank beats a point ~100 mi off
- D-05 · 2026-12-14 · Sitemap lastmod = CONTENT_LASTMOD in lib/lastmod.ts, bumped only on real content change — request-time "today" taught Google to ignore it
- D-06 · portfolio rule · Bing/GSC resubmission only at the site's finishing line

## §3 Rejected — don't re-propose
- 2026-12-14 · Looks A, B, C as whole looks — owner took B's sheet with A's drive and C's map

## §4 Gotchas & hard rules
- process_nbi.py still reads LAT_016/LONG_017 seconds as whole seconds (they are SSss) and divides *_MT_* lengths/widths and load ratings by 10 (already metres) — fix both before any NBI refresh
- scripts/filter-bridges.js MIN_LENGTH_FT = 50 was applied to the 10x-too-small lengths: data/bridges holds bridges of ~500 ft and up — re-running on corrected data needs 500, or ~all 623K bridges get files
- vercel.json buildCommand `next build` skips npm prebuild — data/cities-index must stay committed
- Never fetch public/spatial-index.json in the browser (44 MB) — use /api/bridges/nearby
- Rankings JSON are static top-N lists — after any data patch, re-sort and drop outliers (culverts, floating bridges)
- Vercel runtime logs keep 1 day on Pro; previews are SSO-protected, so CI browser checks run against production
- Load ratings are metric tonnes in NBI; pages say "tons"

## §5 Backlog (priority order)
- [P1] Build look D: /longest-bridges on preview → ten pages → the rest
- [P1] /longest-bridges title/meta for CTR (US: 46.6K impressions, 0.3% CTR, pos 7; AI Overview answers the query)
- [P1] Clarity review of US English sessions (check-in scheduled 2026-12-18)
- [P1] Fix process_nbi.py parsers (§4) before the next NBI refresh
- [P1] Finishing line: Bing Verify + GSC submit sitemap-index.xml (old /sitemap.xml now 308s to it)
- [P2] Bot traffic: Singapore 56% and China 6% of GA4 users (0 s engagement) — WAF challenge or GA4 filter
- [P2] "tons" → metric tons on bridge pages; /longest-bridges <title> still says "Top 500" (list is 495)
- [P2] Verify page-copy claims against primary sources (e.g. "over 40,000 vehicles daily" on /longest-bridges)
- [P2] Author identity per raptive-ready (byline, About, Person schema)
- [P2] Portfolio: other sites using CARTO tiles likely watermarked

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

## §7 History & archive
- 2026-04 · 33 commits: initial build (Apr 6), sitemaps + JSON-LD @graph, GA4 + GSC verification, SEO bug waves, ISR for state/city pages, cities-index per state, OG images, security headers, /sitemap.xml removed (Apr 29)
- 2026-05 · 1 commit: city geo only when bridges cluster tightly (May 4)
- 2026-12 · 11 commits: BRG-001..BRG-005 (watermark/Clarity/sitemaps, NBI correction, near-me endpoint, browser CI, devlog)
### 2026-12-14 · BRG-006 LOOKD-PAGE1 · chat (shell) · done (preview)
- What: /longest-bridges rebuilt in look D (drive hero, to-scale rows, build-time SVG dot map with 481 linked dots, SE Louisiana close-up, state bars, notes, schedule, all-records table); site header/footer, ranking table and data-source block restyled; Barlow fonts via next/font; new title/description for CTR
- Files: app/longest-bridges/page.tsx, components/look/*, lib/albers.ts, data/curated/longest-crossings.json, data/geo/se-louisiana-land.json, app/layout.tsx, tailwind.config.ts, app/globals.css, components/Header.tsx, components/Footer.tsx, components/RankingTable.tsx, components/DataSourceFooter.tsx
- Verified: tsc --noEmit 0; local render 1280/390 no sideways overflow, no page errors, 481 map links; Vercel preview in owner's Chrome at 1512 px: Barlow fonts loaded, drive runs to 24.1, map dots enter on scroll, title set, Clarity loaded; phone width checked locally only (owner's Chrome window would not resize); Safari/Firefox on this page unverified (previews are SSO-protected)
- Notes: old intro prose with unsourced figures (40,000 vehicles/day, 1969, 18 mi, 17.6 mi) replaced by an inventory-method section; Leaflet map and BridgeLengthComparison no longer used on this page
