import { formatNumber } from '@/lib/data';
import { family } from '@/lib/bridge-types';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'Types of bridges, drawn and counted';
export const size = cardSize;
export const contentType = 'image/png';

export default function Card() {
  return shareCard({
    where: 'National Bridge Inventory 2025',
    title: 'Types of bridges',
    sub: 'Drawn, explained and counted',
    design: 'Suspension',
    stats: [
      { label: 'Beam', value: formatNumber(family('beam').n) },
      { label: 'Truss', value: formatNumber(family('truss').n) },
      { label: 'Arch', value: formatNumber(family('arch').n) },
      { label: 'Suspension', value: String(family('suspension').n), red: true },
    ],
  });
}
