import 'server-only';
import { readFileSync } from 'fs';
import { join } from 'path';
import { labels } from './labels';
import { getCountyName } from './data';
import { cityByFips } from './cities';

// Per-state lists from scripts/build_state_lists.py: one row per crossing, parallel spans and the
// two banks' records of one bridge together.

type Raw = [string[], string | null, string, string, string, string | null, number[], number, number | null, number | null, number | null, number | null, number | null, string, number];

export interface Crossing {
  id: string;
  /** records that make up the crossing */
  ids: string[];
  /** the name people use, else road over crossing */
  title: string;
  named: boolean;
  road: string;
  over: string;
  /** "Metairie" or "Jefferson Parish" */
  where: string | null;
  county: string | null;
  built: string;
  year: number | null;
  lengthFt: number;
  maxSpanFt: number | null;
  adt: number | null;
  rating: number | null;
  lat: number | null;
  lon: number | null;
  design: string;
  water: boolean;
}

export interface CountyRow {
  fips: string;
  name: string;
  total: number;
  poor: number;
  poorPct: number;
  avgAdt: number | null;
}

export interface StateLists {
  longest: Crossing[];
  busiest: Crossing[];
  oldest: Crossing[];
  counties: CountyRow[];
}

const WATER = /\b(RIVER|RIV|RVR|RIVS?|RV|R|CREEK|CRK|CR|CK|BAYOU|BAY|LAKE|LK|CANAL|HARBOR|HBR|SOUND|INLET|CHANNEL|CHAN|STRAITS?|SLOUGH|PASS|ICWW|WATERWAY|SPILLWAY|SWAMP|FLOODWAY|FLDWAY|RESERVOIR|RESRVR|RES|RESV|NARROWS|KILL|LAGOON|HUDSON|MISSISSIPPI|DELAWARE|OCEAN|GULF|COVE|BASIN|POND|BRANCH|FORK|DAM|MARSH|WASH|ARROYO)\b/;
let waterIds: Set<string> | null = null;

function isWater(r: Raw): boolean {
  if (!waterIds) waterIds = new Set(JSON.parse(readFileSync(join(process.cwd(), 'data', 'curated', 'over-water.json'), 'utf-8')).ids as string[]);
  return r[0].some((i) => waterIds!.has(i)) || WATER.test(r[3].toUpperCase().replace(/[.,;/&@-]/g, ' '));
}

const cache = new Map<string, StateLists | null>();

export function stateLists(state: string): StateLists | null {
  const ST = state.toUpperCase();
  if (cache.has(ST)) return cache.get(ST) ?? null;
  let out: StateLists | null = null;
  if (/^[A-Z]{2}$/.test(ST)) {
    try {
      const j = JSON.parse(readFileSync(join(process.cwd(), 'data', 'state-lists', `${ST}.json`), 'utf-8')) as {
        longest: Raw[];
        busiest: Raw[];
        oldest: Raw[];
        counties: [string, number, number, number, number | null][];
      };
      const row = (r: Raw): Crossing => {
        const twins = r[0].length > 1;
        const text = labels(r[0][0], r[2], r[3]);
        const road = text.road.replace(twins ? / (north|south|east|west)bound\b/ : /$^/, '');
        const over = text.over;
        const county = getCountyName(ST, r[4]);
        return {
          id: r[0][0],
          ids: r[0],
          title: r[1] ?? (over ? `${road} over ${over}` : road),
          named: !!r[1],
          road,
          over,
          where: cityByFips(ST, r[5])?.name ?? county,
          county,
          built: r[6].length > 1 ? `${r[6][0]}, ${r[6][r[6].length - 1]}` : String(r[6][0] ?? '—'),
          year: r[6][0] ?? null,
          lengthFt: r[7],
          maxSpanFt: r[8],
          adt: r[9],
          rating: r[10],
          lat: r[11],
          lon: r[12],
          design: r[13],
          water: isWater(r),
        };
      };
      out = {
        longest: j.longest.map(row),
        busiest: j.busiest.map(row),
        oldest: j.oldest.map(row),
        counties: j.counties.map(([fips, total, poor, poorPct, avgAdt]) => ({ fips, name: getCountyName(ST, fips) ?? `County ${fips}`, total, poor, poorPct, avgAdt })),
      };
    } catch {}
  }
  cache.set(ST, out);
  return out;
}

/** "24.1 miles" from half a mile up, else "1,210 feet" */
export function lengthPhrase(ft: number): string {
  const mi = ft / 5280;
  return mi >= 1 ? `${mi.toFixed(1)} miles` : `${Math.round(ft).toLocaleString('en-US')} feet`;
}
