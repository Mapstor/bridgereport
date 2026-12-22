import { stateNameMap } from '@/lib/data';
import { byAge } from '@/lib/covered';
import { driveOf } from '@/lib/drives';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'The covered bridges of a county, on one drive';
export const size = cardSize;
export const contentType = 'image/png';
export const revalidate = 86400;

export default async function Card({ params }: { params: Promise<{ state: string; county: string }> }) {
  const { state, county } = await params;
  const d = driveOf(state, county);
  const l = d ? [...d.stops, ...d.unplaced] : [];
  const oldest = byAge(l)[0];
  return shareCard({
    where: d ? stateNameMap()[d.st] : 'Covered bridges',
    title: d ? `Covered bridges of ${d.name}` : 'Covered bridges',
    sub: 'On one map, in driving order',
    design: 'Truss - Thru',
    stats: [
      { label: 'Bridges', value: String(l.length), red: true },
      { label: 'Open to cars', value: String(l.filter((b) => b.status === 1).length) },
      ...(oldest ? [{ label: 'The oldest', value: String(oldest.year) }] : []),
    ],
  });
}
