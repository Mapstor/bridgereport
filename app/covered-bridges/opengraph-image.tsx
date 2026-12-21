import { getAllCoveredBridges } from '@/lib/data';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'Covered bridges in America by state';
export const size = cardSize;
export const contentType = 'image/png';

export default function Card() {
  const { total, byState } = getAllCoveredBridges();
  return shareCard({
    where: 'National Bridge Inventory 2025',
    title: 'Covered bridges in America',
    sub: 'On public roads, by state',
    design: 'Truss - Thru',
    stats: [
      { label: 'On public roads', value: String(total), red: true },
      ...byState.slice(0, 3).map((s) => ({ label: s.stateName, value: String(s.count) })),
    ],
  });
}
