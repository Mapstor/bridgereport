import 'server-only';
import { labels, underName } from './labels';
import { commonName } from './names';
import type { RankingBridge } from '@/types';

/** one line of a national list: [id, title, road over crossing when a name stands above it, value, lowest rating] */
export type RecordRow = [string, string, string, string, number | null];

export function recordRows(bridges: RankingBridge[], value: (b: RankingBridge) => string): RecordRow[] {
  return bridges.map((b) => {
    const { road, over } = labels(b.id, b.facilityCarried, b.featuresIntersected);
    const filed = over ? `${road} over ${over}` : road;
    const name = commonName(b.id);
    return [b.id, name ?? filed, name ? underName(name, road, over) : '', value(b), b.lowestRating ?? null];
  });
}

/** how lists and drawings call a record: its name, else road over crossing */
export function recordTitle(b: { id: string; facilityCarried?: string | null; featuresIntersected?: string | null }): string {
  const { road, over } = labels(b.id, b.facilityCarried ?? null, b.featuresIntersected ?? null);
  return commonName(b.id) ?? (over ? `${road} over ${over}` : road);
}

/** the same inside a sentence: "the Theodore Roosevelt Bridge", "Piedmont Road over Peachtree Creek" */
export function recordRef(b: { id: string; facilityCarried?: string | null; featuresIntersected?: string | null }): string {
  const t = recordTitle(b);
  return commonName(b.id) && !/^(the |(I-|US )\d)/i.test(t) ? `the ${t}` : t;
}
