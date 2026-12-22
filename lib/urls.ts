// One place that builds page addresses, so links, canonicals, schema and sitemaps agree.
import folded from '@/data/meta/famous-of.json';

export const SITE = 'https://www.bridgereport.org';

/** records of the best-known bridges, which live on the bridge's own page (scripts/build_famous.py) */
const FAMOUS = folded as Record<string, string>;

/** /bridge/<state lower>/<STATE-id>, from the record id ("CA-52 0217K" → /bridge/ca/CA-52%200217K) */
export function bridgePath(id: string): string {
  if (FAMOUS[id]) return `/famous-bridges/${FAMOUS[id]}`;
  return `/bridge/${id.slice(0, 2).toLowerCase()}/${encodeURIComponent(id)}`;
}
