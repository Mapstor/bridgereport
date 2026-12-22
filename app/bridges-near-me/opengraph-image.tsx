import { getNational, formatNumber } from '@/lib/data';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'Bridges near me';
export const size = cardSize;
export const contentType = 'image/png';

export default function Card() {
  return shareCard({
    where: 'National Bridge Inventory 2025',
    title: 'Bridges near me',
    sub: 'Famous, covered, historic, and the 50 closest',
    stats: [
      { label: 'US highway bridges', value: formatNumber(getNational()?.total ?? 0) },
      { label: 'Shown around you', value: '50', red: true },
    ],
  });
}
