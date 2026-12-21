import { formatNumber } from '@/lib/data';
import { nationalSpans } from '@/lib/state-lists';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'The longest suspension bridges and spans in the United States';
export const size = cardSize;
export const contentType = 'image/png';

export default function Card() {
  const all = nationalSpans();
  const ft = (n: number | null) => `${formatNumber(Math.round(n ?? 0))} ft`;
  return shareCard({
    where: 'National Bridge Inventory 2025',
    title: 'Longest suspension bridges in the US',
    sub: all[0].title,
    design: 'Suspension',
    stats: [
      { label: 'Main span', value: ft(all[0].maxSpanFt), red: true },
      { label: all[1].title.replace(' Bridge', ''), value: ft(all[1].maxSpanFt) },
      { label: all[2].title.replace(' Bridge', ''), value: ft(all[2].maxSpanFt) },
    ],
  });
}
