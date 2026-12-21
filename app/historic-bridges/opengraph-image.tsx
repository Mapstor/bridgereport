import { getRankingsMeta, formatNumber } from '@/lib/data';
import { everyState } from '@/lib/state-lists';
import { stateNameMap } from '@/lib/data';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'Historic bridges in the United States by state';
export const size = cardSize;
export const contentType = 'image/png';

export default function Card() {
  const by = everyState(stateNameMap()).sort((a, b) => b.lists.register.count - a.lists.register.count);
  return shareCard({
    where: 'National Bridge Inventory 2025',
    title: 'Historic bridges in the US',
    sub: 'National Register of Historic Places, by state',
    design: 'Arch - Deck',
    stats: [
      { label: 'On the Register', value: formatNumber(getRankingsMeta()?.historic_total ?? 0), red: true },
      { label: by[0].name, value: String(by[0].lists.register.count) },
      { label: by[1].name, value: String(by[1].lists.register.count) },
    ],
  });
}
