import { getBridgeRanking, formatNumber } from '@/lib/data';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'The busiest bridges in the United States';
export const size = cardSize;
export const contentType = 'image/png';

export default function Card() {
  const b = getBridgeRanking('most_trafficked');
  return shareCard({
    where: 'National Bridge Inventory 2025',
    title: 'Busiest bridges in the US',
    sub: 'Vehicles a day, all 50 states',
    stats: [
      { label: 'Bridges listed', value: String(b.length) },
      { label: 'In California', value: String(b.filter((x) => x.state === 'CA').length), red: true },
      { label: 'Least on the list', value: `${formatNumber(b[b.length - 1].adt ?? 0)} a day` },
    ],
  });
}
