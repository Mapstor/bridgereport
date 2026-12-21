import { nationalLongest } from '@/lib/state-lists';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'The 100 longest bridges in the United States';
export const size = cardSize;
export const contentType = 'image/png';

export default function Card() {
  const all = nationalLongest();
  return shareCard({
    where: 'National Bridge Inventory 2025',
    title: 'Longest bridges in the US',
    sub: all[0].title,
    stats: [
      { label: 'The longest', value: `${(all[0].lengthFt / 5280).toFixed(1)} mi`, red: true },
      { label: 'Over 3 miles', value: String(all.filter((b) => b.lengthFt >= 3 * 5280).length) },
      { label: 'Drawn to scale', value: String(all.length) },
    ],
  });
}
