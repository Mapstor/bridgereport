import { CompareCard } from '@/components/CompareBridges';
import { compareSides, FIRST_PAIR } from '@/lib/compare-sides';

export const dynamic = 'force-static';

// Two bridges on one sheet, for other sites: /embed/compare?a=mackinac-bridge&b=brooklyn-bridge (the
// card reads the pair itself, so that one built page serves them all). The code is on /compare-bridges.
export default function CompareEmbed() {
  return <CompareCard sides={compareSides()} first={FIRST_PAIR} />;
}
