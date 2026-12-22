import { getBridgeRanking } from '@/lib/data';
import { recordTitle } from '@/lib/record-rows';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'The oldest bridges in America';
export const size = cardSize;
export const contentType = 'image/png';

export default function Card() {
  const [a, b] = getBridgeRanking('oldest_bridges');
  return shareCard({
    where: 'National Bridge Inventory 2025',
    title: 'Oldest bridges in America',
    sub: recordTitle(a),
    design: 'Arch - Deck',
    stats: [
      { label: 'Built', value: String(a.yearBuilt), red: true },
      { label: recordTitle(b), value: String(b.yearBuilt) },
      { label: 'Listed', value: '500' },
    ],
  });
}
