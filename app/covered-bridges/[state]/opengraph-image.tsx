import { getStateName } from '@/lib/data';
import { byAge, coveredIn } from '@/lib/covered';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'Covered bridges of a state';
export const size = cardSize;
export const contentType = 'image/png';
export const revalidate = 86400;

export default async function Card({ params }: { params: Promise<{ state: string }> }) {
  const { state } = await params;
  const l = coveredIn(state);
  const oldest = byAge(l)[0];
  return shareCard({
    where: 'All that still stand, mapped',
    title: `Covered bridges in ${getStateName(state.toUpperCase()) ?? 'the US'}`,
    sub: oldest ? `Oldest: ${oldest.name}` : undefined,
    design: 'Truss - Thru',
    stats: [
      { label: 'Still standing', value: String(l.length), red: true },
      { label: 'Open to cars', value: String(l.filter((b) => b.status === 1).length) },
      ...(oldest ? [{ label: 'The oldest', value: String(oldest.year) }] : []),
    ],
  });
}
