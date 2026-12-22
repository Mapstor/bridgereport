import 'server-only';
import { readFileSync } from 'fs';
import { join } from 'path';
import { crossing, type Raw } from './state-lists';
import type { RiverCrossing, RiverMap } from './rivers';

// Roads people drive for their bridges, in the order they come: data/roads/<key>.json from
// scripts/build_roads.py.

export type RoadKey = 'florida-keys' | 'oregon-coast' | 'big-sur';

export interface RoadBridge extends RiverCrossing {
  /** mile marker or milepost, as the state writes it into the record */
  mile: number;
  /** National Register of Historic Places: 1 listed, 2 found eligible */
  register: 0 | 1 | 2;
  /** stretch of the road it stands on */
  group: string;
}

export interface Road {
  key: RoadKey;
  path: string;
  /** "Overseas Highway" */
  name: string;
  records: number;
  rows: RoadBridge[];
  map: RiverMap;
}

const ROADS: Record<RoadKey, { path: string; name: string }> = {
  'florida-keys': { path: '/florida-keys-bridges', name: 'Overseas Highway' },
  'oregon-coast': { path: '/oregon-coast-bridges', name: 'Oregon Coast Highway' },
  'big-sur': { path: '/big-sur-bridges', name: 'Big Sur coast highway' },
};
export const roadPath = (key: RoadKey) => ROADS[key].path;
/** the state each runs through, for the links on its page */
export const ROAD_OF_STATE: Record<string, { key: RoadKey; label: string }> = {
  FL: { key: 'florida-keys', label: 'Florida Keys bridges' },
  OR: { key: 'oregon-coast', label: 'Oregon Coast bridges' },
  CA: { key: 'big-sur', label: 'Big Sur bridges' },
};

type RoadRaw = [...Raw, number, number, 'good' | 'fair' | 'poor' | null, 0 | 1, number, number, 0 | 1, 0 | 1 | 2, string];

const cache = new Map<RoadKey, Road>();

export function road(key: RoadKey): Road {
  let r = cache.get(key);
  if (!r) {
    const j = JSON.parse(readFileSync(join(process.cwd(), 'data', 'roads', `${key}.json`), 'utf-8')) as { records: number; map: RiverMap; rows: RoadRaw[] };
    r = {
      ...ROADS[key],
      key,
      records: j.records,
      map: j.map,
      rows: j.rows.map((x, i) => {
        const b = crossing(x.slice(0, 15) as unknown as Raw);
        const [at, mile, cond, page, px, py, closed, register, group] = x.slice(15) as [number, number, RoadBridge['cond'], 0 | 1, number, number, 0 | 1, 0 | 1 | 2, string];
        // a bridge without a name of its own goes by what it crosses
        const call = b.named ? b.title : /hillside|bluff|half viaduct/i.test(b.over) ? 'Hillside viaduct' : b.over || b.road;
        return { ...b, no: i + 1, at, mile, states: [b.id.slice(0, 2)], cond, page: page === 1, x: px, y: py, closed: closed === 1, register, group, call };
      }),
    };
    cache.set(key, r);
  }
  return r;
}

/** the road a record stands on, and its place on it */
let of: Map<string, { key: RoadKey; b: RoadBridge }> | null = null;
export function roadOf(id: string): { key: RoadKey; b: RoadBridge } | null {
  of ??= new Map((Object.keys(ROADS) as RoadKey[]).flatMap((key) => road(key).rows.flatMap((b) => b.ids.map((i) => [i, { key, b }] as const))));
  return of.get(id) ?? null;
}

/** where a bridge stands on its road, in a sentence */
export function onRoad({ key, b }: { key: RoadKey; b: RoadBridge }): string {
  const n = road(key).rows.length;
  if (key === 'florida-keys') return `It stands at mile marker ${Number(b.mile.toFixed(1))} of the Overseas Highway, one of ${n} bridges on the way to Key West.`;
  if (key === 'oregon-coast') return `It stands at milepost ${b.mile.toFixed(1)} of US 101, one of ${n} bridges on the Oregon coast.`;
  return `It stands at postmile ${b.mile.toFixed(2)} of Highway 1, one of ${n} bridges along Big Sur.`;
}
