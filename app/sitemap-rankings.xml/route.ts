/**
 * Homepage, national lists, tools and reference pages
 * GET /sitemap-rankings.xml
 */

import { allFamous, famousPath } from '@/lib/famous';
import { allRivers, riverPath } from '@/lib/rivers';
import { roadPath } from '@/lib/roads';
import { DIAGRAMS, famousImages, HUB_DIAGRAM, LIST_DIAGRAMS } from '@/lib/diagrams';
import { TYPE_PICTURE } from '@/lib/pictures';
import { allDrives, drivePath } from '@/lib/drives';
import { urlset } from '@/lib/sitemap';
import { ROW_SLUGS, TYPE_SLUGS, typeUrl } from '@/lib/type-data';

const TYPES = [...TYPE_SLUGS, ...ROW_SLUGS];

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
    ...TYPES.map(typeUrl),
    '/cities-with-the-most-bridges',
    '/national-bridge-inventory',
    '/methodology',
    '/about',
    '/contact',
  ], {
    '/longest-bridges': [LIST_DIAGRAMS.longest.src],
    '/longest-span-bridges': [LIST_DIAGRAMS.spans.src],
    '/tallest-bridges': [LIST_DIAGRAMS.tallest.src, LIST_DIAGRAMS.highest.src],
    '/types-of-bridges': [HUB_DIAGRAM.src, ...TYPES.map((t) => TYPE_PICTURE[t].src)],
    ...Object.fromEntries(TYPES.map((t) => [typeUrl(t), DIAGRAMS[t].map((x) => x.src)])),
    ...Object.fromEntries(allFamous().map((f) => [famousPath(f), famousImages(f.slug)])),
  });
}
