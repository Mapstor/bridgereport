import { getStateRanking, getNational, formatNumber } from '@/lib/data';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'Number of bridges by state';
export const size = cardSize;
export const contentType = 'image/png';

export default function Card() {
  const top = getStateRanking('worst_states').sort((a, b) => b.total - a.total);
  return shareCard({
    where: 'National Bridge Inventory 2025',
    title: 'Number of bridges by state',
    sub: `${formatNumber(getNational()?.total ?? 0)} highway bridges`,
    stats: top.slice(0, 4).map((s, i) => ({ label: s.stateName, value: formatNumber(s.total), red: i === 0 })),
  });
}
