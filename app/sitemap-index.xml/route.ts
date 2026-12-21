/**
 * Sitemap index: core pages, states, cities and one bridge sitemap per state
 * GET /sitemap-index.xml
 */

import { getAllStateAbbrs, getSitemapBridgeIds } from '@/lib/data';
import { sitemapIndex } from '@/lib/sitemap';

// built once, at deploy
export const dynamic = 'force-static';

export async function GET() {
  const bridges = getAllStateAbbrs()
    .filter((st) => getSitemapBridgeIds(st).length > 0)
    .map((st) => `/sitemap/bridges/${st.toLowerCase()}`);
  return sitemapIndex(['/sitemap-rankings.xml', '/sitemap-states.xml', '/sitemap-cities.xml', ...bridges]);
}
