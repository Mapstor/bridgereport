import { byHeight } from '@/lib/famous';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'Tallest and highest bridges in the United States';
export const size = cardSize;
export const contentType = 'image/png';

export default function Card() {
  const [tall, high] = [byHeight('tall'), byHeight('high')];
  return shareCard({
    where: 'United States',
    title: 'Tallest and highest bridges',
    sub: 'Towers and roads side by side, one scale',
    design: 'Suspension',
    stats: [
      { label: 'Golden Gate, tallest', value: `${tall[0].ft} ft`, red: true },
      { label: 'Royal Gorge, highest', value: `${high[0].ft} ft` },
      { label: 'Hoover Dam, highest road', value: `${high[1].ft} ft` },
    ],
  });
}
