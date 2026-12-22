import { getNational, formatNumber, formatPct } from '@/lib/data';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'BridgeReport.org: every US highway bridge in the National Bridge Inventory, rated';
export const size = cardSize;
export const contentType = 'image/png';

export default function HomeCard() {
  const n = getNational();
  return shareCard({
    where: 'National Bridge Inventory 2025',
    title: 'Every US highway bridge, rated',
    sub: 'By state, city and bridge',
    design: 'Suspension',
    stats: n
      ? [
          { label: 'Highway bridges', value: formatNumber(n.total) },
          { label: 'Rated poor', value: formatNumber(n.poor), red: true },
          { label: 'Share poor', value: formatPct(n.poorPct) },
          { label: 'Average year built', value: String(n.avgYearBuilt) },
        ]
      : [],
  });
}
