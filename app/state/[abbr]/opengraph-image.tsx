import { getState, formatNumber, formatPct } from '@/lib/data';
import { stateLists } from '@/lib/state-lists';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'Highway bridges of a state, counted and rated';
export const size = cardSize;
export const contentType = 'image/png';
export const revalidate = 86400;

export default async function StateCard({ params }: { params: Promise<{ abbr: string }> }) {
  const { abbr } = await params;
  const s = getState(abbr);
  if (!s) return shareCard({ where: 'United States', title: 'America’s highway bridges, rated', stats: [{ label: 'Bridges', value: '624,193' }] });
  const known = stateLists(s.state)?.longest.find((b) => b.named);
  return shareCard({
    where: 'National Bridge Inventory 2025',
    title: `Bridges in ${s.stateName}`,
    sub: known ? known.title.replace(/^the /i, '') : undefined,
    design: known?.design,
    stats: [
      { label: 'Highway bridges', value: formatNumber(s.total) },
      { label: 'Rated poor', value: formatNumber(s.poor), red: s.poor > 0 },
      { label: 'Share poor', value: formatPct(s.poorPct) },
      { label: 'Average year built', value: String(s.avgYearBuilt) },
    ],
  });
}
