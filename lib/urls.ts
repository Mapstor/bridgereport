// One place that builds page addresses, so links, canonicals, schema and sitemaps agree.
export const SITE = 'https://www.bridgereport.org';

/** /bridge/<state lower>/<STATE-id>, from the record id ("CA-52 0217K" → /bridge/ca/CA-52%200217K) */
export function bridgePath(id: string): string {
  return `/bridge/${id.slice(0, 2).toLowerCase()}/${encodeURIComponent(id)}`;
}
