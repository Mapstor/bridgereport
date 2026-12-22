/**
 * Homepage, national lists, tools and reference pages
 * GET /sitemap-rankings.xml
 */

import { allFamous, famousPath } from '@/lib/famous';
import { allRivers, riverPath } from '@/lib/rivers';
import { roadPath } from '@/lib/roads';
import { DIAGRAMS, HUB_DIAGRAM } from '@/lib/diagrams';
import { allDrives, drivePath } from '@/lib/drives';
import { urlset } from '@/lib/sitemap';
import { TYPE_SLUGS, typeUrl } from '@/lib/type-data';

// built once, at deploy
export const dynamic = 'force-static';

export async function GET() {
  return urlset([
    '',
    '/rankings',
    '/us-bridge-statistics',
    '/longest-bridges',
    '/longest-span-bridges',
    '/most-trafficked-bridges',
    '/worst-condition-bridges',
    '/oldest-bridges',
    '/historic-bridges',
    '/covered-bridges',
    ...allDrives().map(drivePath),
    '/bridges-near-me',
    '/famous-bridges',
    ...allFamous().map(famousPath),
    '/compare-bridges',
    '/tallest-bridges',
    '/scariest-bridges',
    '/rivers',
    ...allRivers().map(riverPath),
    roadPath('florida-keys'),
    roadPath('oregon-coast'),
    roadPath('big-sur'),
    '/types-of-bridges',
    ...TYPE_SLUGS.map(typeUrl),
    '/cities-with-the-most-bridges',
    '/national-bridge-inventory',
    '/methodology',
    '/about',
    '/contact',
  ], { '/types-of-bridges': [HUB_DIAGRAM.src], ...Object.fromEntries(TYPE_SLUGS.map((t) => [typeUrl(t), DIAGRAMS[t].map((x) => x.src)])) });
}
