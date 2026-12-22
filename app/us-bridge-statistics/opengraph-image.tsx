import { formatNumber } from '@/lib/data';
import { shareCard, cardSize } from '@/lib/share-card';
import { usStats } from '@/lib/stats';

export const alt = 'US bridge statistics 2025';
export const size = cardSize;
export const contentType = 'image/png';

export default function Card() {
  const d = usStats();
  return shareCard({
    where: 'National Bridge Inventory 2025',
    title: 'US bridge statistics',
    sub: 'How many, how old, how safe',
    stats: [
      { label: 'Bridges', value: formatNumber(d.total) },
      { label: 'In poor condition', value: `${((100 * d.poor) / d.total).toFixed(1)}%`, red: true },
      { label: 'Average age', value: `${d.age} years` },
      { label: 'Crossings a day', value: `${(d.crossings / 1e9).toFixed(1)} bn` },
    ],
  });
}
