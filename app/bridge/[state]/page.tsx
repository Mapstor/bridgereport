import { notFound, permanentRedirect } from 'next/navigation';
import { getBridgeRedirect, getState } from '@/lib/data';
import { getRecord } from '@/lib/records';
import { bridgePath } from '@/lib/urls';

export const dynamic = 'force-dynamic';

// /bridge/FL-064054 (old links without the state segment) goes to the record,
// /bridge/fl to the state's page. There is no page at this level.
export default async function BridgeStateRedirect({ params }: { params: Promise<{ state: string }> }) {
  const { state } = await params;
  let raw = state;
  try {
    raw = decodeURIComponent(state);
  } catch {}
  if (/^[A-Za-z]{2}$/.test(raw) && getState(raw)) permanentRedirect(`/state/${raw.toLowerCase()}`);
  if (/^[A-Za-z]{2}-./.test(raw)) {
    const asked = `${raw.slice(0, 2).toUpperCase()}-${raw.slice(3)}`;
    const id = getRecord(asked)?.id ?? getBridgeRedirect(asked);
    if (id) permanentRedirect(bridgePath(id));
  }
  notFound();
}
