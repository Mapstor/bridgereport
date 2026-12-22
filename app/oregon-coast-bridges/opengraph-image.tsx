import { road } from '@/lib/roads';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'Oregon Coast bridges, in order';
export const size = cardSize;
export const contentType = 'image/png';

export default async function Card() {
  const { rows } = road('oregon-coast');
  const long = [...rows].sort((a, b) => b.lengthFt - a.lengthFt)[0];
  return shareCard({
    where: 'US 101, Astoria to Brookings',
    title: 'Oregon Coast bridges',
    sub: `Longest: ${long.call}`,
    design: long.design,
    stats: [
      { label: 'Bridges on the road', value: String(rows.length), red: true },
      { label: 'On the National Register', value: String(rows.filter((b) => b.register === 1).length) },
      { label: 'The longest', value: long.lengthFt >= 5280 ? `${(long.lengthFt / 5280).toFixed(1)} mi` : `${Math.round(long.lengthFt).toLocaleString('en-US')} ft` },
    ],
  });
}
