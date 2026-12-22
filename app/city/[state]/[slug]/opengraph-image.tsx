import { formatNumber, formatPct, getStateName } from '@/lib/data';
import { cityBySlug } from '@/lib/cities';
import { majorBridges } from '@/lib/city-rows';
import { getRecord } from '@/lib/records';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'Highway bridges of a city, counted and rated';
export const size = cardSize;
export const contentType = 'image/png';
export const revalidate = 86400;

export default async function CityCard({ params }: { params: Promise<{ state: string; slug: string }> }) {
  const { state, slug } = await params;
  const c = cityBySlug(state, slug);
  if (!c) return shareCard({ where: 'United States', title: 'America’s highway bridges, rated', stats: [{ label: 'Bridges', value: '624,193' }] });
  const known = majorBridges(c).filter((m) => m.named);
  return shareCard({
    where: getStateName(c.state) ?? c.state,
    title: `Bridges in ${c.name}`,
    sub: known.length ? known.slice(0, 2).map((m) => m.name.replace(/^the /i, '')).join(', ') : undefined,
    design: known[0] ? (known[0].id ? getRecord(known[0].id)?.designTypeName : known[0].famous?.design) : null,
    stats: [
      { label: 'Highway bridges', value: formatNumber(c.total) },
      { label: 'Rated poor', value: formatNumber(c.poor), red: c.poor > 0 },
      { label: 'Rated good', value: formatPct(c.goodPct) },
      ...(c.avgYearBuilt ? [{ label: 'Average year built', value: String(c.avgYearBuilt) }] : []),
    ],
  });
}
