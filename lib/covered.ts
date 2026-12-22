import 'server-only';
import { readFileSync } from 'fs';
import { join } from 'path';
import { labels, readable } from './labels';
import { crossingName } from './nbi-names';
import { getCountyName, stateNameMap } from './data';

// Every covered bridge still standing that could be placed: data/covered.json from
// scripts/build_covered.py (Wikidata, the National Register, state lists and the inventory).

export interface Covered {
  key: string;
  /** inventory records, if it has any */
  ids: string[];
  name: string;
  states: string[];
  /** three digits, in the first state */
  county: string | null;
  countyName: string | null;
  lat: number | null;
  lon: number | null;
  year: number | null;
  ft: number | null;
  /** 1 open to cars, 2 filed but closed, 0 not in the road inventory */
  status: 0 | 1 | 2;
  listed: boolean;
  wiki: string | null;
  over: string | null;
}

type Row = [string, string[], string, string[], string | null, number | null, number | null, number | null, number | null, 0 | 1 | 2, 0 | 1, string | null, string | null, string?, string?];

/** a state with fewer than this has no page of its own; it stands in the national list */
export const COVERED_PAGE_MIN = 3;

let all: Covered[] | null = null;
export function allCovered(): Covered[] {
  if (!all) {
    const rows = JSON.parse(readFileSync(join(process.cwd(), 'data', 'covered.json'), 'utf-8')) as Row[];
    all = rows.map((r) => {
      let over = r[12];
      if (!over && r[14]) {
        over = labels(r[1][0], r[13] ?? null, r[14]).over || crossingName(r[14], r[3][0]);
        if (!readable(over)) over = null;
      }
      return { key: r[0], ids: r[1], name: r[2], states: r[3], county: r[4], countyName: r[4] ? getCountyName(r[3][0], r[4]) : null, lat: r[5], lon: r[6], year: r[7], ft: r[8], status: r[9], listed: r[10] === 1, wiki: r[11], over };
    });
  }
  return all;
}

let byId: Map<string, Covered> | null = null;
/** the covered bridge a record belongs to */
export const coveredRecord = (id: string): Covered | null => (byId ??= new Map(allCovered().flatMap((b) => b.ids.map((i) => [i, b] as const)))).get(id) ?? null;

export const coveredIn = (st: string): Covered[] => allCovered().filter((b) => b.states.includes(st.toUpperCase()));

export interface CoveredState {
  st: string;
  name: string;
  count: number;
  open: number;
  oldest: Covered | null;
  page: boolean;
}

export function coveredStates(): CoveredState[] {
  const names = stateNameMap();
  const by = new Map<string, Covered[]>();
  for (const b of allCovered()) for (const st of b.states) by.set(st, [...(by.get(st) ?? []), b]);
  return [...by]
    .map(([st, l]) => ({ st, name: names[st] ?? st, count: l.length, open: l.filter((b) => b.status === 1).length, oldest: byAge(l)[0] ?? null, page: l.length >= COVERED_PAGE_MIN }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** oldest first, only those with a year */
export const byAge = (l: Covered[]): Covered[] => l.filter((b) => b.year).sort((a, b) => a.year! - b.year! || a.name.localeCompare(b.name));

export const coveredPage = (st: string): boolean => coveredIn(st).length >= COVERED_PAGE_MIN;

/** "the Smolen–Gulf Bridge" */
export const theBridge = (b: Covered): string => (/^the /i.test(b.name) || /^(A\.M\. |Lord's|Turkey Jim's|Babb's|Bull's|[A-Z][\w.]*'s )/.test(b.name) ? b.name : `the ${b.name}`);

/** where the row leads: its record, else its line in the state's or the national list */
export const access = (b: Covered): string => (b.status === 1 ? 'Open' : b.status === 2 ? 'Closed' : '—');

export interface NearCity {
  city: string;
  lat: number;
  lon: number;
  rows: { b: Covered; miles: number }[];
}

let places: [string, string, number, number, number, string | null][] | null = null;
/** the biggest cities of a state that have covered bridges around them, with the three closest to each */
export function coveredNearCities(st: string): NearCity[] {
  places ??= JSON.parse(readFileSync(join(process.cwd(), 'data', 'near', 'places.json'), 'utf-8'));
  const far = (a: number, b: number, c: number, d: number) => Math.hypot((a - c) * 69.05, (b - d) * 69.17 * Math.cos((a * Math.PI) / 180));
  const at = allCovered().filter((b) => b.lat != null && b.lon != null);
  const out: NearCity[] = [];
  // cities of 50,000 and more; in a state without one near a covered bridge, the smaller ones
  for (const least of [50000, 15000]) {
    for (const [city, s, lat, lon, pop, slug] of places!) {
      if (s !== st.toUpperCase() || pop < least || out.length === 3) continue;
      if (slug && !slug.startsWith(city.toLowerCase().replace(/[^a-z]+/g, '-').slice(0, 4))) continue; // Brooklyn stands under New York City
      if (out.some((c) => far(c.lat, c.lon, lat, lon) < 25)) continue;
      const rows = at
        .map((b) => ({ b, miles: far(lat, lon, b.lat!, b.lon!) }))
        .filter((x) => x.miles <= 50)
        .sort((x, y) => x.miles - y.miles)
        .slice(0, 3);
      if (rows.length > (pop > 250000 ? 0 : 1)) out.push({ city, lat, lon, rows });
    }
    if (out.length > 1) break;
  }
  return out;
}
