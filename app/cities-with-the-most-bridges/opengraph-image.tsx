import { readFileSync } from 'fs';
import { join } from 'path';
import { formatNumber } from '@/lib/data';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'Cities with the most bridges in the United States';
export const size = cardSize;
export const contentType = 'image/png';

export default function Card() {
  const rows = JSON.parse(readFileSync(join(process.cwd(), 'data', 'top-cities.json'), 'utf-8')) as [string, string, string, number, number, number][];
  return shareCard({
    where: 'National Bridge Inventory 2025',
    title: 'Cities with the most bridges',
    sub: 'Every highway bridge inside the city limits',
    stats: rows.slice(0, 4).map((r, i) => ({ label: r[2], value: formatNumber(r[5]), red: i === 0 })),
  });
}
