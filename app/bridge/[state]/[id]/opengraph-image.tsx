import { formatNumber } from '@/lib/data';
import { getRecord } from '@/lib/records';
import { bridgeText } from '@/lib/bridge-text';
import { shareCard, cardSize } from '@/lib/share-card';

export const alt = 'Bridge inspection record';
export const size = cardSize;
export const contentType = 'image/png';
export const revalidate = 86400;

export default async function BridgeCard({ params }: { params: Promise<{ state: string; id: string }> }) {
  const { id } = await params;
  // Next writes this address with the id encoded twice (%2520)
  let raw = id;
  for (let i = 0; i < 3 && /%[0-9A-F]{2}/i.test(raw); i++) {
    try {
      raw = decodeURIComponent(raw);
    } catch {
      break;
    }
  }
  const b = getRecord(raw);
  if (!b) return shareCard({ where: 'United States', title: 'America’s highway bridges, rated', stats: [{ label: 'Bridges', value: '624,193' }] });
  const t = bridgeText(b);
  return shareCard({
    where: t.city ? `${t.city.name}, ${b.state}` : b.stateName,
    title: t.title,
    sub: t.known ? t.filed : t.county ?? undefined,
    design: b.designTypeName,
    stats: [
      ...(b.conditionCategory ? [{ label: 'Condition', value: b.conditionCategory[0].toUpperCase() + b.conditionCategory.slice(1), red: b.conditionCategory === 'poor' }] : []),
      ...(b.yearBuilt ? [{ label: 'Built', value: String(b.yearBuilt) }] : []),
      ...(b.lengthFt ? [{ label: 'Length', value: `${formatNumber(Math.round(b.lengthFt))} ft` }] : []),
      ...(b.adt ? [{ label: 'Vehicles a day', value: formatNumber(b.adt) }] : []),
    ],
  });
}
