/**
 * State pages and the per-state lists under them
 * GET /sitemap-states.xml
 */

import { getAllStateAbbrs, getAllCoveredBridges, getState } from '@/lib/data';
import { urlset } from '@/lib/sitemap';
import { stateLists } from '@/lib/state-lists';

// built once, at deploy
export const dynamic = 'force-static';

export async function GET() {
  const states = getAllStateAbbrs();
  const covered = new Set(getAllCoveredBridges().byState.map((s) => s.state));
  return urlset(
    states.flatMap((st) => {
      const ab = st.toLowerCase();
      return [
        `/state/${ab}`,
        ...((getState(st)?.worstBridges.length ?? 0) > 0 ? [`/worst-bridges/${ab}`] : []),
        ...((stateLists(st)?.longest[0]?.lengthFt ?? 0) >= 500 ? [`/longest-bridges/${ab}`] : []),
        ...(covered.has(st) ? [`/covered-bridges/${ab}`] : []),
      ];
    })
  );
}
