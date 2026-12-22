import 'server-only';
import { allFamous, type Famous } from './famous';
import type { Side } from './compare';

// What /compare-bridges and its card for other sites need to know about each famous bridge.

/** the road bridge of 1995 stands beside the one of 1929; London Bridge stood in London first */
const AGE: Record<string, string> = { 'navajo-bridge': 'road bridge built 1995', 'london-bridge': 'opened in Arizona in 1971' };
const stages = (y: number[]) => `built ${y.length > 1 ? `${y.slice(0, -1).join(', ')} and ${y[y.length - 1]}` : y[0]}`;

const side = (f: Famous): Side => ({
  slug: f.slug, name: f.call, ref: f.ref, place: f.place, kind: f.kind, ft: f.length.ft, miles: !!f.length.miles, lengthNote: f.length.note,
  span: f.span?.ft ?? null, tower: f.tower?.ft ?? null, towerNote: f.tower?.note ?? null, deck: f.deck?.ft ?? null, deckNote: f.deck?.note ?? null, above: f.deck?.above ?? null, under: f.under?.ft ?? null,
  year: AGE[f.slug] || (!f.opened && f.years.length > 1) ? null : f.year, built: AGE[f.slug] ?? (!f.opened && f.years.length > 1 ? stages(f.years) : null), opened: !!f.opened, adt: f.adt?.n ?? null, adtYear: f.adt?.year ?? null, foot: f.foot ? (f.foot.yes ? (f.foot.part ? 'part' : 'yes') : 'no') : null, parts: f.keep, floats: f.design === 'Floating',
});

let all: Side[] | null = null;
/** the famous bridges that still stand, best known first */
export const compareSides = (): Side[] => (all ??= allFamous().filter((f) => !f.gone).map(side));

/** the bridge people set each one beside: its neighbour, its rival or the record it chases */
const BESIDE: Record<string, string> = {
  'golden-gate-bridge': 'brooklyn-bridge', 'brooklyn-bridge': 'manhattan-bridge', 'manhattan-bridge': 'brooklyn-bridge', 'williamsburg-bridge': 'brooklyn-bridge', 'queensboro-bridge': 'brooklyn-bridge',
  'george-washington-bridge': 'brooklyn-bridge', 'mario-cuomo-bridge': 'george-washington-bridge', 'throgs-neck-bridge': 'bronx-whitestone-bridge', 'bronx-whitestone-bridge': 'throgs-neck-bridge',
  'robert-f-kennedy-bridge': 'bronx-whitestone-bridge', 'goethals-bridge': 'bayonne-bridge', 'pulaski-skyway': 'bayonne-bridge', 'benjamin-franklin-bridge': 'walt-whitman-bridge', 'walt-whitman-bridge': 'benjamin-franklin-bridge',
  'delaware-memorial-bridge': 'commodore-barry-bridge', 'commodore-barry-bridge': 'delaware-memorial-bridge', 'chesapeake-bay-bridge': 'chesapeake-bay-bridge-tunnel', 'chesapeake-bay-bridge-tunnel': 'chesapeake-bay-bridge',
  'ambassador-bridge': 'gordie-howe-international-bridge', 'gordie-howe-international-bridge': 'ambassador-bridge', 'sagamore-bridge': 'bourne-bridge', 'bourne-bridge': 'sagamore-bridge',
  'penobscot-narrows-bridge': 'zakim-bridge', 'zakim-bridge': 'penobscot-narrows-bridge', 'roebling-suspension-bridge': 'brooklyn-bridge', 'wheeling-suspension-bridge': 'roebling-suspension-bridge',
  'brent-spence-bridge': 'roebling-suspension-bridge', 'eads-bridge': 'brooklyn-bridge', 'sunshine-skyway-bridge': 'arthur-ravenel-jr-bridge', 'arthur-ravenel-jr-bridge': 'sunshine-skyway-bridge',
  'talmadge-memorial-bridge': 'arthur-ravenel-jr-bridge', 'dames-point-bridge': 'sunshine-skyway-bridge', 'buckman-bridge': 'dames-point-bridge', 'fred-hartman-bridge': 'sunshine-skyway-bridge',
  'seven-mile-bridge': 'lake-pontchartrain-causeway', 'lake-pontchartrain-causeway': 'manchac-swamp-bridge', 'manchac-swamp-bridge': 'lake-pontchartrain-causeway', 'atchafalaya-basin-bridge': 'manchac-swamp-bridge',
  'mid-bay-bridge': 'seven-mile-bridge', 'queen-isabella-causeway': 'seven-mile-bridge', 'new-river-gorge-bridge': 'royal-gorge-bridge', 'royal-gorge-bridge': 'new-river-gorge-bridge', 'hoover-dam-bridge': 'royal-gorge-bridge',
  'foresthill-bridge': 'new-river-gorge-bridge', 'rio-grande-gorge-bridge': 'royal-gorge-bridge', 'perrine-bridge': 'new-river-gorge-bridge', 'glen-canyon-dam-bridge': 'hoover-dam-bridge', 'navajo-bridge': 'glen-canyon-dam-bridge',
  'bixby-creek-bridge': 'cold-spring-canyon-arch-bridge', 'cold-spring-canyon-arch-bridge': 'bixby-creek-bridge', 'san-mateo-hayward-bridge': 'richmond-san-rafael-bridge', 'richmond-san-rafael-bridge': 'san-mateo-hayward-bridge',
  'dumbarton-bridge': 'san-mateo-hayward-bridge', 'vincent-thomas-bridge': 'long-beach-international-gateway', 'long-beach-international-gateway': 'vincent-thomas-bridge',
  'fremont-bridge': 'st-johns-bridge', 'st-johns-bridge': 'fremont-bridge', 'bridge-of-the-gods': 'astoria-megler-bridge', 'evergreen-point-floating-bridge': 'hood-canal-bridge', 'hood-canal-bridge': 'evergreen-point-floating-bridge',
};
/** a famous bridge and the one to hold it against; the Golden Gate where nothing nearer offers itself */
export function besidePair(slug: string): [Side, Side] | null {
  const by = (x: string) => compareSides().find((s) => s.slug === x);
  const [a, b] = [by(slug), by(BESIDE[slug] ?? 'golden-gate-bridge')];
  return a && b && a !== b ? [a, b] : null;
}

/** the pair the tool opens with */
export const FIRST_PAIR: [string, string] = ['golden-gate-bridge', 'brooklyn-bridge'];
