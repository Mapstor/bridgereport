import { famous, heightText, longText, recordOf } from '@/lib/famous';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'A famous bridge in numbers';
export const size = cardSize;
export const contentType = 'image/png';

export default async function Card({ params }: { params: Promise<{ slug: string }> }) {
  const f = famous((await params).slug)!;
  const b = recordOf(f);
  const high = heightText(f);
  return shareCard({
    where: f.place,
    title: f.call,
    sub: `Over ${f.over}`,
    design: f.design ?? '',
    stats: [
      { label: 'Length', value: longText(f.length).replace(' feet', ' ft').replace(' miles', ' mi'), red: true },
      ...(high ? [high] : []),
      ...(f.year ? [{ label: f.opened ? 'Opened' : 'Built', value: String(f.year) }] : []),
      ...(!f.keep && b.lowestRating != null ? [{ label: 'Last rating', value: `${b.lowestRating} of 9` }] : []),
    ].slice(0, 4),
  });
}
