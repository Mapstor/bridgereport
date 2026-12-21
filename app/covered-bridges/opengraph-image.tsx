import { allCovered, coveredStates } from '@/lib/covered';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'Covered bridges of the United States by state';
export const size = cardSize;
export const contentType = 'image/png';

export default function Card() {
  return shareCard({
    where: 'All that still stand, mapped',
    title: 'Covered bridges near you',
    sub: 'And in every state',
    design: 'Truss - Thru',
    stats: [
      { label: 'Still standing', value: String(allCovered().length), red: true },
      ...coveredStates()
        .slice(0, 3)
        .map((x) => ({ label: x.name, value: String(x.count) })),
    ],
  });
}
