import 'server-only';
import { readFileSync } from 'fs';
import { join } from 'path';

// City pages: data/cities/{ST}.json from scripts/build_cities.py. A bridge belongs to the 2024
// Census place whose boundary holds its recorded position.

/** [id, road, crossing, location, year built, lowest rating, vehicles a day, length ft, lat, lon, status] */
export type CityBridge = [string, string, string, string, number | null, number | null, number | null, number | null, number, number, string];

export interface City {
  state: string;
  fips: string;
  slug: string;
  name: string;
  kind: string | null;
  pop: number | null;
  land: number;
  lat: number;
  lon: number;
  total: number;
  good: number;
  fair: number;
  poor: number;
  goodPct: number;
  fairPct: number;
  poorPct: number;
  materials: Record<string, number>;
  owners: Record<string, number>;
  avgAdt: number;
  totalDailyCrossings: number;
  avgYearBuilt: number;
  oldestYear: number;
  newestYear: number;
  avgLengthFt: number;
  ratingDistribution: Record<string, number>;
  /** the bridges people mean by "the bridges of X", best known first; parallel spans together */
  major: string[][];
  bridges: CityBridge[];
  /** well-known bridges of this city whose recorded position falls on the other bank */
  also?: CityBridge[];
  /** boundary rings, simplified, [lon, lat] */
  outline: [number, number][][];
}

/** a page with fewer bridges than this is not offered to search engines */
export const CITY_INDEX_MIN = 5;

const cache = new Map<string, Record<string, City> | null>();

function load(st: string): Record<string, City> | null {
  const key = st.toUpperCase();
  if (cache.has(key)) return cache.get(key) ?? null;
  let out: Record<string, City> | null = null;
  if (/^[A-Z]{2}$/.test(key)) {
    try {
      out = JSON.parse(readFileSync(join(process.cwd(), 'data', 'cities', `${key}.json`), 'utf-8'));
      for (const [fips, c] of Object.entries(out ?? {})) {
        c.state = key;
        c.fips = fips;
      }
    } catch {}
  }
  cache.set(key, out);
  return out;
}

/** cities of a state, most bridges first */
export function citiesOf(state: string): City[] {
  return Object.values(load(state) ?? {}).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
}

export function cityBySlug(state: string, slug: string): City | null {
  return Object.values(load(state) ?? {}).find((c) => c.slug === slug) ?? null;
}

export function cityByFips(state: string, fips: string | null | undefined): City | null {
  return fips ? load(state)?.[fips] ?? null : null;
}

export const cityPath = (c: Pick<City, 'state' | 'slug'>) => `/city/${c.state.toLowerCase()}/${c.slug}`;

export const cityIndexed = (c: City) => c.total >= CITY_INDEX_MIN;

let moves: { to: Record<string, Record<string, string>>; gone: Record<string, string[]> } | null = null;

let placeOf: Record<string, string> | null = null;
/** the city a bridge stands in, for pages built ahead of time (the map covers every record, 4 MB) */
export function cityOf(id: string): City | null {
  if (!placeOf) {
    try {
      placeOf = JSON.parse(readFileSync(join(process.cwd(), 'data', 'meta', 'city-of.json'), 'utf-8')) as Record<string, string>;
    } catch {
      placeOf = {};
    }
  }
  return cityByFips(id.slice(0, 2), placeOf[id]);
}

/** where an address used before 2026-12-21 leads now: "houston-city" → /city/tx/houston, or the
 *  state's page when no bridge stands inside the place's limits */
export function movedCity(state: string, slug: string): string | null {
  if (!moves) {
    const read = (f: string) => {
      try {
        return JSON.parse(readFileSync(join(process.cwd(), 'data', 'meta', f), 'utf-8'));
      } catch {
        return {};
      }
    };
    moves = { to: read('city-moves.json'), gone: read('city-gone.json') };
  }
  const ST = state.toUpperCase();
  const to = moves.to[ST]?.[slug];
  if (to) return `/city/${ST.toLowerCase()}/${to}`;
  return moves.gone[ST]?.includes(slug) ? `/state/${ST.toLowerCase()}` : null;
}

/** "Pittsburgh, Pennsylvania"; the two that need no state stay as they are */
export const cityFull = (c: Pick<City, 'name'>, stateName: string) => (/^(New York City|Washington, D\.C\.)$/.test(c.name) ? c.name : `${c.name}, ${stateName}`);

const miles = (a: City, b: City) => {
  const kx = 69.17 * Math.cos((a.lat * Math.PI) / 180);
  return Math.hypot((b.lat - a.lat) * 69.05, (b.lon - a.lon) * kx);
};

/** closest cities worth linking, by distance between centres */
export function nearbyCities(c: City, n = 10): { city: City; miles: number }[] {
  return Object.values(load(c.state) ?? {})
    .filter((o) => o.fips !== c.fips && cityIndexed(o))
    .map((o) => ({ city: o, miles: miles(c, o) }))
    .sort((a, b) => a.miles - b.miles)
    .slice(0, n);
}
