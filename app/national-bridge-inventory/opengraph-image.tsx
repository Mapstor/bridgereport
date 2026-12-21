import { formatNumber, getNational } from '@/lib/data';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'National Bridge Inventory: look up any US bridge';
export const size = cardSize;
export const contentType = 'image/png';

export default function Card() {
  const n = getNational();
  return shareCard({
    where: '2025 release',
    title: 'National Bridge Inventory',
    sub: 'Look up any US highway bridge',
    stats: [
      { label: 'Bridges', value: formatNumber(n?.total ?? 0) },
      { label: 'Good', value: formatNumber(n?.good ?? 0) },
      { label: 'Fair', value: formatNumber(n?.fair ?? 0) },
      { label: 'Poor', value: formatNumber(n?.poor ?? 0), red: true },
    ],
  });
}
