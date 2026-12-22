# DESIGN — bridgereport.org (look D)

Picked by the owner on 2026-12-14 from three looks on the design canvas
(https://claude.ai/artifact/68mYSCtbJbEdmwHyzbD36e, boards "D" and "D, phone"):
B's engineering elevation sheet as the page, A's drive (car crossing the deck while a
red odometer rolls up the length) as the one moving moment, and C's dot map of the
long bridges plus the southeast Louisiana close-up. The canvas boards are the reference;
this file is the rulebook for building every page in that look.

## Idea
A bridge drawing sheet: ink on white, a faint drafting grid behind the hero, a red-pencil
dimension for the one number the page answers, a title block at the foot. Everything
comes from the subject (elevations, stationing, schedules, general notes), never from a
web style.

## Color
| Token | Hex | Use |
|---|---|---|
| ink | #17212b | text, deck, piers, rules |
| red pencil | #c62828 | the page's answer, dimension lines, the record holder, "Poor" |
| ink-2 | #3b4652 | secondary text |
| ink-3 | #4b5866 | labels in the title block |
| grid | #eef2f6 | 24 px drafting grid behind the hero only |
| water | #e3ecf2 | water band in elevations, close-up sea (#dbe7f0) |
| wave | #a9bfcd | ripple strokes |
| rule | #d9e0e7 / #c9d2db | row and table lines |
| panel | #f5f7f9 | "General notes" band |
| land | #eef2f6 | map land, white state lines |

Dots on maps: ink at 42% opacity; records that belong to the page's highlight in red at 95%.
Text contrast stays at 4.5:1 or better (ink-2 on white passes; red pencil on white 5.6:1).

## Type
- Barlow Condensed 600/700: headings, numbers, the odometer, dimensions, table header, title block values.
- Barlow 400/500/600: body, captions, table body.
- Numbers use tabular figures. H1 60 px desktop / 36 px phone, line-height 1.02. Body 18–20 px.
- The page's answer is a full-sentence H1 ("The longest bridge in the United States is … 24.1 miles end to end.").

## Layout
- Full-width bands, centred 1180 px container, 24 px side padding; 2 px ink rules between major bands.
- Order for a ranking page: H1 + one-line context → hero elevation with the answer → to-scale rows → map + close-up + state bars → general notes → schedule table → title-block footer.
- Tables are plain `<table>` (thead/tbody, scope attributes), wrapped in `overflow-x:auto` with min-width 760 px.
- Phone (max-width 860 px): H1 36 px, odometer 64 px, two-column blocks stack, title block 2×2, and the hero swaps to the phone elevation (viewBox 400×190: shorter deck, bigger car, ticks at 0 / middle / end). SVG text inside wide drawings hides on phones; the HTML labels carry it.

## Components
- **Elevation hero**: deck (7 px ink), piers every 9 units, water band with drifting ripples, abutments, stationing ticks in miles, shore labels under the drawing. Red dimension line with extension lines and arrowheads.
- **The drive** (the one moment): a side-view car crosses the deck in 6 s linear after 0.8 s; the red dimension line draws behind it; the odometer wheels (tens / ones / tenths) roll to the answer; the end arrowhead and the feet figure appear at the end.
- **To-scale rows**: name + state, value in Barlow Condensed (red for #1), a 3 px deck bar with 1-in-7 px pier ticks, width = value / max. Rows grow from the left as they scroll into view.
- **Dot map**: Albers USA (contiguous), states #eef2f6 with white lines, dots sized 1.4 + 1.55·√miles; dots drop in by rank (shortest first) as the map scrolls into view; one labelled leader to the record holder. AK, HI and PR noted in the caption when not drawn.
- **Close-up**: Natural Earth 10 m land on water, the record crossing drawn as a red line between its NBI end coordinates, shore-town labels.
- **Bridge profiles** (/scariest-bridges): one row per bridge at one scale, length across, heights ten times enlarged, a dashed red line for the height; the red dots of the first ten rows cross at one speed.
- **Two bridges on one sheet** (/compare-bridges): the first in ink, the second in red pencil over it, one scale both ways; picking another bridge stretches the outline from the old one to the new (one second of script, off with reduced motion). Roads without a tower height are measured from the water up; dashed towers have no height on file.
- **A hundred bridges** (/us-bridge-statistics): 100 small bridges, the share a fact covers turns red; radio buttons and CSS, no script.
- **Closed bridge**: striped barriers at both ends of the elevation and no car.
- **Numbered map** (state pages): the list beside it and the map share numbers; ink circles with white numerals on the every-bridge map, the map stays in view on wide screens while the list scrolls.
- **Road strip** (/florida-keys-bridges): the road as one line by mile marker, every bridge a thick bar in its true length, the car drives it once.
- **Arches to scale** (/big-sur-bridges): the concrete arches drawn at one scale from length and main span, one above the other.
- **Road map** (road pages): the river map's frame with the road as the line, bridges as dashes across it and the car beside it.
- **Cards for other sites** (/embed): 2 px ink frame, title, picture, figures, source line; no header, no footer, no analytics.
- **State bars**: 3 px ink line per state with a pale offset line beneath; the highlighted state in red.
- **General notes**: list in two columns, no numerals (most notes begin with a figure), key figure in Barlow Condensed.
- **Title block footer**: Drawing · Source · Scale · Sheet.

## Motion
- CSS and SVG only. No libraries, no extra JavaScript, nothing that moves layout or delays the H1.
- One clear moment per page (the drive); quiet background motion (water ripples).
- Scroll-driven entrances (map dots, rows) only inside `@supports (animation-timeline: view())` and `prefers-reduced-motion: no-preference`; without support they render in their final state.
- `prefers-reduced-motion: reduce` shows every end state at once.

## Never
Cream pages with serif headlines, near-black with one neon, grids of identical rounded cards, gradient washes, small capital labels above headings, emoji, arrows after link text, text under 4.5:1, links without underlines.

## Ads
None drawn while the site is not on Raptive. When it is: in-content slots between bands, a sidebar slot beside the to-scale rows on desktop, the sticky footer on phones; white ad boxes sit fine on this white page.
