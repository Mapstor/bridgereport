import { getState, stateNameMap, formatNumber } from '@/lib/data';
import { longestIn, stateLists } from '@/lib/state-lists';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'The longest bridges of a state';
export const size = cardSize;
export const contentType = 'image/png';
export const revalidate = 86400;

export default async function Card({ params }: { params: Promise<{ state: string }> }) {
  const { state } = await params;
  const ST = state.toUpperCase();
  const lists = stateLists(ST);
  const name = stateNameMap()[ST] ?? 'the US';
  const lead = lists?.longest.length ? longestIn(lists.longest).lead : null;
  return shareCard({
    where: 'National Bridge Inventory 2025',
    title: `Longest bridges in ${name}`,
    sub: lead?.title,
    design: lead?.design,
    stats: lead
      ? [
          { label: 'Length', value: lead.lengthFt >= 5280 ? `${(lead.lengthFt / 5280).toFixed(1)} mi` : `${formatNumber(Math.round(lead.lengthFt))} ft`, red: true },
          { label: 'Longest span', value: lead.maxSpanFt ? `${formatNumber(Math.round(lead.maxSpanFt))} ft` : 'on file' },
          { label: 'Built', value: String(lead.year ?? 'unknown') },
          { label: `Bridges in ${ST}`, value: formatNumber(getState(ST)?.total ?? 0) },
        ]
      : [{ label: 'Bridges', value: '624,193' }],
  });
}
