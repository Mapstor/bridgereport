import { allFamous } from '@/lib/famous';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'Famous bridges in the United States';
export const size = cardSize;
export const contentType = 'image/png';

export default function Card() {
  const n = allFamous().length;
  return shareCard({
    where: 'Length, height, age and condition',
    title: 'Famous US bridges',
    sub: 'Drawn to scale, with their owners’ figures',
    design: 'Suspension',
    stats: [
      { label: 'Bridges', value: String(n), red: true },
      { label: 'Golden Gate', value: '746 ft tall' },
      { label: 'Brooklyn', value: 'opened 1883' },
    ],
  });
}
