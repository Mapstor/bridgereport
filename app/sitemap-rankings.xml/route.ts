/**
 * Homepage, national lists, tools and reference pages
 * GET /sitemap-rankings.xml
 */

import { allFamous, famousPath } from '@/lib/famous';
import { allRivers, riverPath } from '@/lib/rivers';
import { urlset } from '@/lib/sitemap';

// built once, at deploy
export const dynamic = 'force-static';

export async function GET() {
  return urlset([
    '',
    '/rankings',
    '/longest-bridges',
    '/longest-span-bridges',
    '/most-trafficked-bridges',
    '/worst-condition-bridges',
    '/oldest-bridges',
    '/historic-bridges',
    '/covered-bridges',
    '/bridges-near-me',
    '/famous-bridges',
    ...allFamous().map(famousPath),
    '/tallest-bridges',
    '/rivers',
    ...allRivers().map(riverPath),
    '/types-of-bridges',
    '/cities-with-the-most-bridges',
    '/national-bridge-inventory',
    '/methodology',
    '/about',
    '/contact',
  ]);
}
