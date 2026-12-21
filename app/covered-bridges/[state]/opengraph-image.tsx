import { getCoveredBridgesForState, getStateName } from '@/lib/data';
import { recordTitle } from '@/lib/record-rows';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'Covered bridges of a state';
export const size = cardSize;
export const contentType = 'image/png';
export const revalidate = 86400;

export default async function Card({ params }: { params: Promise<{ state: string }> }) {
  const { state } = await params;
  const b = getCoveredBridgesForState(state.toUpperCase());
  const oldest = b.filter((x) => x.yearBuilt).sort((x, y) => (x.yearBuilt ?? 0) - (y.yearBuilt ?? 0))[0];
  return shareCard({
    where: 'National Bridge Inventory 2025',
    title: `Covered bridges in ${getStateName(state.toUpperCase()) ?? 'the US'}`,
    sub: oldest ? recordTitle(oldest) : undefined,
    design: 'Truss - Thru',
    stats: [
      { label: 'On public roads', value: String(b.length), red: true },
      ...(oldest ? [{ label: 'The oldest', value: String(oldest.yearBuilt) }] : []),
    ],
  });
}
