import 'server-only';
import { readFileSync } from 'fs';
import { join } from 'path';
import { crossing, refTo, type Crossing, type Raw } from './state-lists';

// Road crossings of twelve big rivers, in order down the channel: data/rivers/<key>.json from
// scripts/build_rivers.py.

export interface RiverCrossing extends Crossing {
  /** place in the order, from 1 */
  no: number;
  /** how far down the river's course, 0..1 */
  at: number;
  states: string[];
  cond: 'good' | 'fair' | 'poor' | null;
  /** every record of it is filed as closed to traffic */
  closed: boolean;
  /** has a record page */
  page: boolean;
  /** on the river's map */
  x: number;
  y: number;
  /** "Eads Bridge", or "US 2 at Bemidji" for a bridge with no name of its own */
  call: string;
}

export interface RiverMap {
  w: number;
  h: number;
  /** state outlines, one path */
  land: string;
  labels: [string, number, number][];
  course: string;
  len: number;
  /** units to a mile (roads) */
  mile?: number;
}

export interface River {
  key: string;
  slug: string;
  /** "Mississippi River" */
  name: string;
  /** "Mississippi" */
  short: string;
  /** inventory records the crossings are filed under */
  records: number;
  rows: RiverCrossing[];
  map: RiverMap;
  /** the course as longitude, latitude */
  line: [number, number][];
}

type RiverRaw = [...Raw, number, string[], 'good' | 'fair' | 'poor' | null, 0 | 1, number, number, 0 | 1];

export const RIVER_KEYS = ['mississippi', 'missouri', 'ohio', 'colorado', 'columbia', 'tennessee', 'susquehanna', 'connecticut', 'delaware', 'hudson', 'potomac', 'willamette'];

const cache = new Map<string, River | null>();

/** "Mississippi River bridges" page, by its address or key */
export function river(slug: string): River | null {
  const key = slug.replace(/-river$/, '');
  if (!cache.has(key)) {
    let r: River | null = null;
    if (RIVER_KEYS.includes(key)) {
      const j = JSON.parse(readFileSync(join(process.cwd(), 'data', 'rivers', `${key}.json`), 'utf-8')) as { name: string; records: number; map: RiverMap; rows: RiverRaw[]; line: [number, number][] };
      r = {
        ...j,
        key,
        slug: `${key}-river`,
        short: j.name.replace(/ River$/, ''),
        rows: j.rows.map((x, i) => {
          const b = crossing(x.slice(0, 15) as unknown as Raw);
          const [at, states, cond, page, px, py, closed] = x.slice(15) as [number, string[], RiverCrossing['cond'], 0 | 1, number, number, 0 | 1];
          const road = b.road.replace(/ (north|south|east|west)bound$/, '');
          const call = b.named ? b.title : b.where ? `${road}${/ (County|Parish|Borough)$/.test(b.where) ? ', ' : ' at '}${b.where}` : road;
          return { ...b, road, no: i + 1, at, states, cond, closed: closed === 1, page: page === 1, x: px, y: py, call };
        }),
      };
    }
    cache.set(key, r);
  }
  return cache.get(key) ?? null;
}

/** the crossing in a sentence about its river: "the Eads Bridge", "the US 11 bridge at Williamsport" */
export const say = (b: RiverCrossing): string => (b.named ? refTo(b) : `the ${b.road} bridge${b.where ? `${/ (County|Parish|Borough)$/.test(b.where) ? ' in ' : ' at '}${b.where}` : ''}`);

export const allRivers = (): River[] => RIVER_KEYS.map((k) => river(k)!);
export const riverPath = (r: { slug: string }) => `/rivers/${r.slug}`;

let of: Record<string, [string, number]> | null = null;
/** the river crossing a record belongs to */
export function riverOf(id: string): { river: River; b: RiverCrossing } | null {
  of ??= JSON.parse(readFileSync(join(process.cwd(), 'data', 'meta', 'river-of.json'), 'utf-8')) as Record<string, [string, number]>;
  const hit = of[id];
  const r = hit && river(hit[0]);
  return r ? { river: r, b: r.rows[hit[1]] } : null;
}

export interface Reach {
  states: string[];
  rows: RiverCrossing[];
}

/** The order cut where the river changes banks: "Minnesota", "Minnesota and Wisconsin", "Wisconsin
 *  and Iowa". A bridge only one bank filed stays with the pair it stands among. */
export function reaches(rows: RiverCrossing[]): Reach[] {
  const out: Reach[] = [];
  const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));
  rows.forEach((b, i) => {
    const cur = out[out.length - 1];
    const within = cur && b.states.every((x) => cur.states.includes(x));
    if (cur && (same(b.states, cur.states) || (within && rows.slice(i + 1, i + 5).some((n) => same(n.states, cur.states))))) cur.rows.push(b);
    else out.push({ states: b.states, rows: [b] });
  });
  return out;
}
