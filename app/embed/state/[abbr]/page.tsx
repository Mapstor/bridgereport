import { notFound } from 'next/navigation';
import EmbedCard from '@/components/EmbedCard';
import InkMap from '@/components/look/InkMap';
import { getState, formatNumber, formatPct } from '@/lib/data';
import { getInkMap } from '@/lib/inkmap';

export const dynamic = 'force-dynamic';

// ?map=1 adds the map of every bridge in the state (the code offered on the state pages)
export default async function StateEmbed({
  params,
  searchParams,
}: {
  params: Promise<{ abbr: string }>;
  searchParams: Promise<{ theme?: string; compact?: string; map?: string }>;
}) {
  const { abbr } = await params;
  const { theme, compact, map } = await searchParams;
  const s = getState(abbr);
  if (!s) notFound();
  const m = map === '1' ? getInkMap(s.state) : null;
  return (
    <EmbedCard
      title={`${s.stateName}: ${formatNumber(s.total)} highway bridges`}
      sub={m && s.poor > 0 ? 'Every bridge as a dot; the red ones are rated poor' : null}
      href={`/state/${s.state.toLowerCase()}`}
      compact={compact === 'true'}
      dark={theme === 'dark' && !m}
      picture={m && <InkMap map={m} alt={`Map of the ${formatNumber(s.total)} bridges in ${s.stateName}`} showPoor={s.poor > 0} priority />}
      stats={[
        { label: 'Rated poor', value: `${formatNumber(s.poor)} (${formatPct(s.poorPct)})`, red: s.poor > 0 },
        { label: 'Rated good', value: formatPct(s.goodPct) },
        { label: 'Average year built', value: String(s.avgYearBuilt) },
        { label: 'Vehicle crossings a day', value: formatNumber(s.totalDailyCrossings) },
      ]}
    />
  );
}
