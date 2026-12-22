/**
 * City pages worth a crawl: 25 bridges or more, or 5 or more with one people know by name
 * GET /sitemap-cities.xml
 */

import { getAllStateAbbrs } from '@/lib/data';
import { citiesOf, cityPath, cityIndexed } from '@/lib/cities';
import { urlset } from '@/lib/sitemap';

const MIN_BRIDGES = 25;

// built once, at deploy
export const dynamic = 'force-static';

export async function GET() {
  return urlset(
    getAllStateAbbrs()
      .flatMap((st) => citiesOf(st))
      .filter((c) => c.total >= MIN_BRIDGES || (cityIndexed(c) && c.major.length > 0))
      .map(cityPath)
  );
}
