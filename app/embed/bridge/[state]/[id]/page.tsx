import { notFound } from 'next/navigation';
import EmbedCard from '@/components/EmbedCard';
import { bridgeText } from '@/lib/bridge-text';
import { formatNumber } from '@/lib/data';
import { getRecord } from '@/lib/records';
import { bridgePath } from '@/lib/urls';

export const dynamic = 'force-dynamic';

export default async function BridgeEmbed({
  params,
  searchParams,
}: {
  params: Promise<{ state: string; id: string }>;
  searchParams: Promise<{ theme?: string; compact?: string }>;
}) {
  const { id } = await params;
  const { theme, compact } = await searchParams;
  let raw = id;
  try {
    raw = decodeURIComponent(id);
  } catch {}
  const b = getRecord(raw);
  if (!b) notFound();
  const t = bridgeText(b);
  return (
    <EmbedCard
      title={t.title}
      sub={[t.known ? t.filed : null, t.place].filter(Boolean).join(', ')}
      href={bridgePath(b.id)}
      compact={compact === 'true'}
      dark={theme === 'dark'}
      stats={[
        { label: 'Condition', value: b.conditionCategory ? `${b.conditionCategory[0].toUpperCase()}${b.conditionCategory.slice(1)}, ${b.lowestRating} of 9` : 'Not rated', red: b.conditionCategory === 'poor' },
        ...(b.yearBuilt ? [{ label: 'Built', value: String(b.yearBuilt) }] : []),
        ...(b.lengthFt ? [{ label: 'Length', value: `${formatNumber(Math.round(b.lengthFt))} ft` }] : []),
        ...(b.adt ? [{ label: 'Vehicles a day', value: formatNumber(b.adt) }] : []),
      ]}
    />
  );
}
