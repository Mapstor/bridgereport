import { allRivers } from '@/lib/rivers';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'Road bridges over the big rivers of the United States';
export const size = cardSize;
export const contentType = 'image/png';

export default function Card() {
  const r = allRivers();
  return shareCard({
    where: 'In order, source to mouth',
    title: 'Bridges by river',
    sub: 'Mississippi, Ohio, Missouri, Delaware, Hudson and more',
    design: 'Truss - Thru',
    stats: [
      { label: 'Rivers', value: String(r.length) },
      { label: 'Road crossings', value: String(r.reduce((n, x) => n + x.rows.length, 0)), red: true },
      { label: 'On the Mississippi', value: String(r.find((x) => x.key === 'mississippi')!.rows.length) },
    ],
  });
}
