import { getState, stateNameMap, formatNumber, formatPct } from '@/lib/data';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'The worst bridges of a state';
export const size = cardSize;
export const contentType = 'image/png';
export const revalidate = 86400;

export default async function Card({ params }: { params: Promise<{ state: string }> }) {
  const { state } = await params;
  const d = getState(state);
  return shareCard({
    where: 'National Bridge Inventory 2025',
    title: `Worst bridges in ${d ? stateNameMap()[d.state] ?? d.stateName : 'the US'}`,
    stats: d
      ? [
          { label: 'Rated poor', value: formatNumber(d.poor), red: d.poor > 0 },
          { label: 'Share', value: formatPct(d.poorPct) },
          { label: 'All bridges', value: formatNumber(d.total) },
        ]
      : [{ label: 'Bridges', value: '624,193' }],
  });
}
