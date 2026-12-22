/**
 * State pages and the per-state lists under them
 * GET /sitemap-states.xml
 */

import { getAllStateAbbrs, getState } from '@/lib/data';
import { coveredPage } from '@/lib/covered';
import { urlset } from '@/lib/sitemap';
import { hasLongestPage } from '@/lib/state-lists';

// built once, at deploy
export const dynamic = 'force-static';

export async function GET() {
  const states = getAllStateAbbrs();
  return urlset(
    states.flatMap((st) => {
      const ab = st.toLowerCase();
      return [
        `/state/${ab}`,
        ...((getState(st)?.worstBridges.length ?? 0) > 0 ? [`/worst-bridges/${ab}`] : []),
        ...(hasLongestPage(st) ? [`/longest-bridges/${ab}`] : []),
        ...(coveredPage(st) ? [`/covered-bridges/${ab}`] : []),
      ];
    })
  );
}
