import { river } from '@/lib/rivers';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'Road bridges over a river, in order';
export const size = cardSize;
export const contentType = 'image/png';

export default async function Card({ params }: { params: Promise<{ slug: string }> }) {
  const r = river((await params).slug)!;
  const long = [...r.rows].sort((a, b) => b.lengthFt - a.lengthFt)[0];
  const old = r.rows.filter((b) => b.year && (b.named || ![1800, 1850, 1900].includes(b.year))).sort((a, b) => a.year! - b.year!)[0];
  return shareCard({
    where: 'In order, source to mouth',
    title: `${r.name} bridges`,
    sub: `Longest: ${long.call}`,
    design: long.design,
    stats: [
      { label: 'Road crossings', value: String(r.rows.length), red: true },
      { label: 'The longest', value: long.lengthFt >= 5280 ? `${(long.lengthFt / 5280).toFixed(1)} mi` : `${Math.round(long.lengthFt).toLocaleString('en-US')} ft` },
      { label: 'The oldest', value: String(old.year) },
    ],
  });
}
