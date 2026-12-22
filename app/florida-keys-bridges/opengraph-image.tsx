import { road } from '@/lib/roads';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'Florida Keys bridges, in order';
export const size = cardSize;
export const contentType = 'image/png';

export default async function Card() {
  const { rows } = road('florida-keys');
  const long = [...rows].sort((a, b) => b.lengthFt - a.lengthFt)[0];
  return shareCard({
    where: 'US 1, mainland to Key West',
    title: 'Florida Keys bridges',
    sub: `Longest: ${long.call}`,
    design: long.design,
    stats: [
      { label: 'Bridges on the road', value: String(rows.length), red: true },
      { label: 'Miles of bridge', value: (rows.reduce((n, b) => n + b.lengthFt, 0) / 5280).toFixed(1) },
      { label: 'The longest', value: long.lengthFt >= 5280 ? `${(long.lengthFt / 5280).toFixed(1)} mi` : `${Math.round(long.lengthFt).toLocaleString('en-US')} ft` },
    ],
  });
}
