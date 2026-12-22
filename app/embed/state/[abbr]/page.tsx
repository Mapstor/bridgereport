import { notFound } from 'next/navigation';
import EmbedCard from '@/components/EmbedCard';
import { getState, formatNumber, formatPct } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function StateEmbed({
  params,
  searchParams,
}: {
  params: Promise<{ abbr: string }>;
  searchParams: Promise<{ theme?: string; compact?: string }>;
}) {
  const { abbr } = await params;
  const { theme, compact } = await searchParams;
  const s = getState(abbr);
  if (!s) notFound();
  return (
    <EmbedCard
      title={`${s.stateName}: ${formatNumber(s.total)} highway bridges`}
      href={`/state/${s.state.toLowerCase()}`}
      compact={compact === 'true'}
      dark={theme === 'dark'}
      stats={[
        { label: 'Rated poor', value: `${formatNumber(s.poor)} (${formatPct(s.poorPct)})`, red: s.poor > 0 },
        { label: 'Rated good', value: formatPct(s.goodPct) },
        { label: 'Average year built', value: String(s.avgYearBuilt) },
        { label: 'Vehicle crossings a day', value: formatNumber(s.totalDailyCrossings) },
      ]}
    />
  );
}
