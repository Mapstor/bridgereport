import { getNational, getWorstConditionStats, formatNumber } from '@/lib/data';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'The worst bridges in America';
export const size = cardSize;
export const contentType = 'image/png';

export default function Card() {
  const s = getWorstConditionStats();
  return shareCard({
    where: 'National Bridge Inventory 2025',
    title: 'Worst bridges in America',
    sub: 'Every US bridge rated 0 to 3',
    stats: [
      { label: 'Rated 0 to 3', value: formatNumber(s.total), red: true },
      { label: 'Rated 0, failed', value: formatNumber(s.rating0) },
      { label: 'All rated poor', value: formatNumber(getNational()?.poor ?? 0) },
    ],
  });
}
