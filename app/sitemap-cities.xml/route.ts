/**
 * City pages with enough bridges to be worth a crawl
 * GET /sitemap-cities.xml
 */

import { getAllCitySlugs, getCity } from '@/lib/data';
import { urlset } from '@/lib/sitemap';

const MIN_BRIDGES = 25;

// built once, at deploy
export const dynamic = 'force-static';

export async function GET() {
  return urlset(
    getAllCitySlugs()
      .filter((c) => (getCity(c.state, c.fips)?.total ?? 0) >= MIN_BRIDGES)
      .map((c) => `/city/${c.state}/${c.slug}`)
  );
}
