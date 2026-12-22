import { shareCard, cardSize } from '@/lib/share-card';
import { scaryBridges } from '@/lib/scary';

export const alt = 'The scariest bridges in America, ranked by height, length and lanes';
export const size = cardSize;
export const contentType = 'image/png';

export default function Card() {
  const [a] = scaryBridges().rows;
  return shareCard({
    where: 'United States',
    title: 'Scariest bridges in America',
    sub: `No. 1: the ${a.name}`,
    stats: [
      { label: 'Above the water', value: `${Math.round(a.ft)} ft`, red: true },
      { label: 'Length', value: `${a.miles.toFixed(1)} miles` },
      { label: 'Lanes', value: String(a.lanes) },
      { label: 'Of 100 points', value: String(Math.round(a.points.all)) },
    ],
  });
}
