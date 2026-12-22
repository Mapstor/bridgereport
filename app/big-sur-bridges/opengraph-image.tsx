import { road } from '@/lib/roads';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'Big Sur bridges, in order';
export const size = cardSize;
export const contentType = 'image/png';

export default async function Card() {
  const { rows } = road('big-sur');
  const long = [...rows].sort((a, b) => b.lengthFt - a.lengthFt)[0];
  return shareCard({
    where: 'Highway 1, Carmel to the county line',
    title: 'Big Sur bridges',
    sub: `Longest: ${long.call}`,
    design: long.design,
    stats: [
      { label: 'Bridges on the road', value: String(rows.length), red: true },
      { label: 'Concrete arches', value: String(rows.filter((b) => /^Arch/.test(b.design)).length) },
      { label: 'The longest', value: long.lengthFt >= 5280 ? `${(long.lengthFt / 5280).toFixed(1)} mi` : `${Math.round(long.lengthFt).toLocaleString('en-US')} ft` },
    ],
  });
}
