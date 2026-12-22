import { formatNumber } from '@/lib/data';
import { shareCard, cardSize } from '@/lib/share-card';
import { share, TYPE_SLUGS, typeData, type TypeSlug } from '@/lib/type-data';
import { TYPES } from '@/components/types/content';

export const alt = 'One type of bridge, drawn, mapped and counted';
export const size = cardSize;
export const contentType = 'image/png';
export const revalidate = 86400;

const DESIGN: Record<TypeSlug, string> = { suspension: 'Suspension', 'cable-stayed': 'Cable-Stayed', truss: 'Truss - Thru', arch: 'Arch - Deck', cantilever: 'Truss - Thru', beam: 'Stringer/Multi-beam or Girder', drawbridge: 'Movable - Lift', swing: 'Movable - Swing' };

export default async function Card({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  const slug = (TYPE_SLUGS as readonly string[]).includes(type) ? (type as TypeSlug) : 'suspension';
  const d = typeData(slug);
  const top = d.longest[0];
  return shareCard({
    where: 'How it works, drawn',
    title: TYPES[slug].plural,
    sub: `Longest span: ${top.title}, ${formatNumber(Math.round(top.maxSpanFt ?? 0))} feet`,
    design: DESIGN[slug],
    stats: [
      { label: 'In the US', value: formatNumber(d.m), red: true },
      { label: 'Rated poor', value: share(d.poor, d.n) },
      { label: 'Half built before', value: String(d.year) },
    ],
  });
}
